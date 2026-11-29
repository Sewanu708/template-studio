// -------------------------------------------------------------------------------------------------
// CANVAS VISUAL ARCHITECTURE & COLUMN RESIZING OVERVIEW
// -------------------------------------------------------------------------------------------------
//
// ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
// │ CANVAS VIEWPORT (iframe: canvasWindow / canvasDocument)                                     │
// │                                                                                             │
// │   [data-gjs-type="mjml"] (Centered container: 608px)                                        │
// │     └── [data-gjs-type="mj-body"]                                                           │
// │           └── [data-gjs-type="mj-section"] (Row Container: container / bounds)               │
// │                                                                                             │
// │   ┌─────────────────────────────────────────────────────────────────────────────────────┐   │
// │   │ DOM Table Structure: row.element = <td data-builder-row="inline">                  │   │
// │   │                                                                                     │   │
// │   │   ┌───────────────────────────┐      ::      ┌───────────────────────────┐          │   │
// │   │   │ Column 1 (Left Item)      │      ::      │ Column 2 (Right Item)     │          │   │
// │   │   │ [data-gjs-type="mj-column"]│     ::      │ [data-gjs-type="mj-column"]│          │   │
// │   │   │ width: 50%                │      ::      │ width: 50%                │          │   │
// │   │   │                           │      ::      │                           │          │   │
// │   │   └───────────────────────────┘      ::      └───────────────────────────┘          │   │
// │   │                                      ::                                             │   │
// │   └──────────────────────────────────────::─────────────────────────────────────────────┘   │
// │                                          ::                                                 │
// │   ┌──────────────────────────────────────::─────────────────────────────────────────────┐   │
// │   │ OVERLAY LAYER: overlay = <div class="builder-column-guides"> (pointer-events: none)  │   │
// │   │                                      ::                                             │   │
// │   │   [ Column 1 · 50% ]                 ::      [ Column 2 · 50% ]                     │   │
// │   │   (Pill Label: labels[0])            ::      (Pill Label: labels[1])                │   │
// │   │                                      ▼                                              │   │
// │   │                      HANDLE: <div class="builder-column-divider">                   │   │
// │   │                      - position: absolute; left: seamX; width: 16px;                │   │
// │   │                      - pointer-events: auto; cursor: col-resize;                    │   │
// │   │                      - Dragging moves delta X -> updates widths in real time         │   │
// │   │                      - Release commits GrapesJS model attributes ({ width: "xx%" }) │   │
// │   └─────────────────────────────────────────────────────────────────────────────────────┘   │
// └─────────────────────────────────────────────────────────────────────────────────────────────┘
// -------------------------------------------------------------------------------------------------

// Import Component and Plugin types from GrapesJS core library
import type { Component, Plugin } from 'grapesjs';
// Import width math calculations, boundary clamping, and width resolver from column-widths helper module
import { getColumnResizeBounds, resizeColumnPair, resolveColumnWidths } from '../layout/column-widths';

// Define a RowItem pairing a GrapesJS Component model with its rendered DOM HTMLElement in the canvas iframe
type RowItem = { component: Component; element: HTMLElement };
// Define a Row representing a collection of sibling columns inside a parent container
type Row = {
  items: RowItem[]; // Array of columns or groups in this row
  element: HTMLElement; // The parent wrapper element in the DOM (usually the table cell container)
  stack: boolean; // Flag indicating if columns are stacked vertically (e.g. mobile view)
};
// Define Guides state tracking the interactive overlay elements injected for the selected row
type Guides = {
  container: HTMLElement; // Root section or group container element bounding the row
  row: Row; // Active row metadata and components
  order: number[]; // Visual horizontal sort order of column items (left to right indices)
  overlay: HTMLElement; // Top-level wrapper <div> hosting labels and divider handles
  labels: HTMLElement[]; // Floating pill badges showing column number and width % (e.g. "Column 1 · 50%")
  handles: HTMLElement[]; // Draggable divider lines positioned between adjacent columns
};

// Set of component type identifiers that participate as columns in a row layout
const ROW_ITEM_TYPES = new Set(['mj-column', 'mj-group']);
// CSS custom property name used to dynamically inject calculated percentage widths into the DOM
const WIDTH_VAR = '--builder-column-width';

// Helper function to check if a component is a multi-column row container (section or inner layout group)
function isRow(component: Component) {
  // Returns true if the component is an mj-section or an mj-group
  return component.is('mj-section') || component.is('mj-group');
}

// Inspects a container component and extracts its visible child columns and layout mode
function getRow(container: Component, mobile: boolean): Row | undefined {
  // -----------------------------------------------------------------------------------------------
  // ITERATION 1: flatMap over child components of a section/group
  // Input: container.components().models = [
  //   Component { type: 'mj-column', ... },
  //   Component { type: 'mj-column', ... },
  //   Component { type: 'mj-text' } // non-column child
  // ]
  // Output items array:
  // [
  //   { component: Component(mj-column 1), element: <div data-gjs-type="mj-column"> },
  //   { component: Component(mj-column 2), element: <div data-gjs-type="mj-column"> }
  // ]
  // -----------------------------------------------------------------------------------------------
  const items = container.components().models.flatMap((component) => {
    // Retrieve the rendered HTML element for the child component
    const element = component.getEl();
    // Exclude disconnected elements or components that are not mj-column or mj-group
    if (!element?.isConnected || !ROW_ITEM_TYPES.has(component.get('type') ?? '')) return [];
    // Exclude hidden elements (display: none); otherwise return the component and element pair
    return component.getStyle().display === 'none' ? [] : [{ component, element }];
  });
  // Retrieve the common parent container in the DOM (the <td> wrapping the columns)
  const element = items[0]?.element.parentElement;
  // If no columns or parent element exist, return undefined
  if (!element) return;
  // Return the row structure; stack columns to 100% width if in mobile device mode for sections
  return { items, element, stack: mobile && container.is('mj-section') };
}

// Measures the net inner content width of a row element excluding padding
function getRowWidth(element: HTMLElement) {
  // Obtain the computed CSS styles for the row container element
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  // Calculate clientWidth minus left and right padding, ensuring result is never negative
  return Math.max(0, element.clientWidth
    - (parseFloat(style?.paddingLeft ?? '') || 0)
    - (parseFloat(style?.paddingRight ?? '') || 0));
}

// Applies real-time percentage widths to column DOM elements via CSS custom properties
function applyWidths(row: Row, widths: number[]) {
  // -----------------------------------------------------------------------------------------------
  // ITERATION 2: forEach over row.items applying widths
  // Input row.items: [ { element: col1 }, { element: col2 } ]
  // Input widths: [ 33.333, 66.667 ]
  // Each pass applies:
  //   Index 0 -> col1.style.setProperty('--builder-column-width', '33.333%')
  //   Index 1 -> col2.style.setProperty('--builder-column-width', '66.667%')
  // -----------------------------------------------------------------------------------------------
  row.items.forEach(({ element }, index) => {
    // Set width to 100% if stacked on mobile; otherwise set to the calculated column width percentage
    element.style.setProperty(WIDTH_VAR, `${row.stack ? 100 : widths[index]}%`);
  });
}

// Harmonizes drop zone heights across empty columns in a multi-column row so they match tall siblings
function stretchEmptyColumns(row: Row) {
  // Remove any previously set drop zone height CSS variable from the row container
  row.element.style.removeProperty('--builder-drop-zone-height');

  // Clear the previous measured height before recalculating the row. This keeps
  // a column from retaining a stale height after content is removed or moved.
  row.items.forEach(({ component, element }) => {
    if (component.components().length === 0) {
      element.style.removeProperty('min-height');
      element.removeAttribute('data-builder-auto-height');
    }
  });

  // Skip stretching if the row is stacked vertically on mobile or has fewer than 2 columns
  if (row.stack || row.items.length < 2) return;

  // -----------------------------------------------------------------------------------------------
  // ITERATION 3: map over row.items to find column pixel heights
  // Input row.items: [ { element: col1 (height: 240px) }, { element: col2 (empty, height: 60px) } ]
  // Mapped array of numbers: [ 240, 60 ]
  // Math.max(...[240, 60]) evaluates to: 240
  // -----------------------------------------------------------------------------------------------
  const height = Math.max(...row.items.map(({ element }) => element.offsetHeight));
  // Set the CSS variable --builder-drop-zone-height to the tallest column's pixel height
  row.element.style.setProperty('--builder-drop-zone-height', `${height}px`);

  // Apply the value directly to empty columns. MJML renders rows through table
  // wrappers, where relying only on inherited custom properties can leave the
  // empty column at its default drop-zone height.
  row.items.forEach(({ component, element }) => {
    if (component.components().length !== 0) return;
    element.style.setProperty('min-height', `${height}px`);
    element.setAttribute('data-builder-auto-height', 'true');
  });
}

// Resolves and normalizes column width percentages from MJML component width attributes
function resolveRow(row: Row, rowWidth: number) {
  // -----------------------------------------------------------------------------------------------
  // ITERATION 4: map over row.items to extract width attributes
  // Input row.items: [
  //   { component: col1 with attr width="40%" },
  //   { component: col2 with attr width="60%" }
  // ]
  // Output mapped array passed to resolveColumnWidths:
  //   [ "40%", "60%" ]
  // -----------------------------------------------------------------------------------------------
  return resolveColumnWidths(
    row.items.map(({ component }) => component.getAttributes().width),
    rowWidth,
  );
}

// Commits the finalized column width percentages into GrapesJS component models for persistence and undo
function saveWidths(row: Row, widths: number[], resized: number[]) {
  // -----------------------------------------------------------------------------------------------
  // ITERATION 5: for..of loop over resized column indices
  // Input resized: [ 0, 1 ] (indices of the two modified columns)
  // Input widths: [ 45, 55 ]
  // Loop execution:
  //   Pass 1 (index = 0) -> row.items[0].component.addAttributes({ width: "45%" })
  //   Pass 2 (index = 1) -> row.items[1].component.addAttributes({ width: "55%" })
  // -----------------------------------------------------------------------------------------------
  for (const index of resized) {
    // Add the width attribute formatted to up to 6 decimal places (e.g. "33.333333%") to the component model
    row.items[index].component.addAttributes({ width: `${+widths[index].toFixed(6)}%` });
  }
}

// Export the GrapesJS plugin function that orchestrates column resizing and visual guides on the canvas
export const columnResizePlugin: Plugin = (editor) => {
  // Stores active overlay elements (labels, handles, overlay container) currently shown on canvas
  let guides: Guides | undefined;
  // Animation frame request ID used for debouncing canvas synchronization passes
  let frame = 0;
  // Cached reference to the canvas iframe's Window object
  let canvasWindow: Window | undefined;
  // Cached reference to the canvas iframe's Document object
  let canvasDocument: Document | undefined;
  // Active drag state tracking active pointer capture, abort controller, and layout cancellation guards
  let drag: {
    stop: (commit: boolean) => void;
    cancelOnLayoutChange: () => boolean;
  } | undefined;

  // Removes the guides overlay from the DOM and resets the tracking reference
  const removeGuides = () => {
    // Remove the overlay DOM element if it exists
    guides?.overlay.remove();
    // Clear the active guides state variable
    guides = undefined;
  };

  // Repositions floating labels and divider handles to match current column bounding boxes
  const updateGuides = (current: Guides, widths: number[]) => {
    // Destructure components, DOM references, and layout collections from current guides
    const { container, row, order, labels, handles } = current;
    // Get the absolute bounding client rect of the section container
    const bounds = container.getBoundingClientRect();

    // ---------------------------------------------------------------------------------------------
    // ITERATION 6: map over row.items to retrieve DOMRects
    // Input row.items: [ { element: col1 }, { element: col2 } ]
    // Output rects array:
    // [
    //   DOMRect { left: 96, top: 76, width: 304, height: 280, right: 400, bottom: 356 },
    //   DOMRect { left: 400, top: 76, width: 304, height: 280, right: 704, bottom: 356 }
    // ]
    // ---------------------------------------------------------------------------------------------
    const rects = row.items.map(({ element }) => element.getBoundingClientRect());

    // ---------------------------------------------------------------------------------------------
    // ITERATION 7: forEach over order array to position labels & handles
    // Input order: [ 0, 1 ] (visual horizontal column order)
    // Pass 1: domIndex = 0, visualSlot = 0
    //   - label 0 positioned at left: (96 - 96 + 152) = 152px; text: "Column 1 · 50%"
    //   - handle 0 positioned at left: (400 + 400)/2 - 96 = 304px (exact vertical seam)
    // Pass 2: domIndex = 1, visualSlot = 1
    //   - label 1 positioned at left: (400 - 96 + 152) = 456px; text: "Column 2 · 50%"
    //   - handles[1] is undefined (no handle after the last column), returns early
    // ---------------------------------------------------------------------------------------------
    order.forEach((domIndex, visualSlot) => {
      // Bounding box of the current column
      const rect = rects[domIndex];
      // Rounded percentage width of the current column
      const width = Math.round(widths[domIndex]);
      // Reference to the floating pill label element for this column
      const label = labels[visualSlot];
      // Constrain label maximum width so it doesn't overflow small columns
      label.style.setProperty('--builder-column-label-width', `${Math.max(0, rect.width - 12)}px`);
      // Center the label horizontally relative to the column box
      label.style.left = `${rect.left - bounds.left + rect.width / 2}px`;
      // Position the label near the top of the column
      label.style.top = `${rect.top - bounds.top + 6}px`;
      // Set label text: "Column N" if stacked on mobile, or "Column N · X%" if side-by-side
      label.textContent = row.stack ? `Column ${visualSlot + 1}` : `Column ${visualSlot + 1} · ${width}%`;
      // Set tooltip title to match label text
      label.title = label.textContent;

      // Retrieve the interactive handle element situated after this column
      const handle = handles[visualSlot];
      // If there is no handle (e.g. for the last column in the row), exit iteration
      if (!handle) return;
      // Get the bounding box of the next adjacent column to the right on screen
      const nextDomIndex = order[visualSlot + 1];
      const next = rects[nextDomIndex];
      // Get the width of the next adjacent column to the right on screen
      const nextWidth = widths[nextDomIndex];
      // Compute minimum and maximum allowable width limits so columns cannot be shrunk to 0
      const { min, max } = getColumnResizeBounds(widths[domIndex], nextWidth);
      // Center the handle directly on the vertical seam between current and next column
      handle.style.left = `${(rect.right + next.left) / 2 - bounds.left}px`;
      // Align top edge of handle with the topmost boundary of the two columns
      handle.style.top = `${Math.min(rect.top, next.top) - bounds.top}px`;
      // Stretch handle height to cover the full height of the taller column
      handle.style.height = `${Math.max(rect.bottom, next.bottom) - Math.min(rect.top, next.top)}px`;
      // Set ARIA accessibility attributes for assistive technologies
      handle.setAttribute('aria-valuemin', String(Math.round(min)));
      handle.setAttribute('aria-valuemax', String(Math.round(max)));
      handle.setAttribute('aria-valuenow', String(width));
      handle.setAttribute('aria-valuetext', `${width}% left, ${Math.round(nextWidth)}% right`);
    });
  };

  // Checks whether the left and right columns are unlocked and allowed to be resized (not AI locked)
  const canResize = (row: Row, left: number, right: number) => (
    !row.items[left].component.get('builderAiLocked')
    && !row.items[right].component.get('builderAiLocked')
  );

  // Attaches pointer drag and keyboard interaction listeners to an interactive column divider handle
  const bindHandle = (current: Guides, handle: HTMLElement, left: number, right: number) => {
    // Destructure row metadata from the guides object
    const { row } = current;
    // Helper to calculate row dimensions and initial widths before starting a resize gesture
    const getResize = () => {
      // Get the container width in pixels
      const rowWidth = getRowWidth(row.element);
      // Abort if already dragging, row has no width, or columns are locked against modification
      if (drag || !rowWidth || !canResize(row, left, right)) return;
      // Resolve normalized widths and check if existing layout overflows 100%
      const { widths, overflows } = resolveRow(row, rowWidth);

      // -------------------------------------------------------------------------------------------
      // ITERATION 8: Conditional map to generate list of all indices if row overflows 100%
      // If widths: [ 60, 60 ] (overflows > 100%):
      //   resized = widths.map((_, i) => i) => [ 0, 1 ]
      // If widths: [ 50, 50 ] (valid):
      //   resized = [ left, right ] => [ 0, 1 ]
      // -------------------------------------------------------------------------------------------
      const resized = overflows ? widths.map((_, index) => index) : [left, right];
      // Return parameters needed to perform interactive resizing
      return { rowWidth, widths, resized };
    };

    // Listen for pointerdown to initiate divider drag gesture
    handle.addEventListener('pointerdown', (event) => {
      // Only respond to primary left mouse button or single touch contact
      if (event.button !== 0 || !event.isPrimary) return;
      // Fetch initial resize parameters; abort if invalid or locked
      const resize = getResize();
      if (!resize) return;
      // Prevent default text selection and stop event propagation to parent elements
      event.preventDefault();
      event.stopPropagation();
      // Focus the handle without scrolling the window
      handle.focus({ preventScroll: true });
      // Capture all subsequent pointer events to this handle until released
      handle.setPointerCapture(event.pointerId);

      // Extract initial row pixel width, base widths array, and affected column indices
      const { rowWidth, widths, resized } = resize;
      // Reference the document owning the canvas iframe
      const doc = handle.ownerDocument;
      // Create an AbortController to cleanly remove all drag listeners upon release or cancellation
      const controller = new AbortController();
      const { signal } = controller;
      // Store initial horizontal pointer coordinate
      const startX = event.clientX;
      // Clone the widths array to track real-time drag values
      let next = widths.slice();

      // Pointermove handler: computes drag offset and updates column widths in real time
      const update = (move: PointerEvent) => {
        // Convert horizontal pixel drag distance into percentage of total row width
        const delta = (move.clientX - startX) * 100 / rowWidth;
        // Compute adjusted widths for the left and right columns clamped to safety bounds
        [next[left], next[right]] = resizeColumnPair(widths[left], widths[right], delta);
        // Apply temporary widths directly to column DOM elements for smooth 60fps preview
        applyWidths(row, next);
        // Balance drop zone heights across sibling columns
        stretchEmptyColumns(row);
        // Update guide labels and handle positions to match new column widths
        updateGuides(current, next);
      };

      // Cleanup function to end dragging, remove listeners, and either commit or revert changes
      const stop = (commit: boolean) => {
        // Abort controller removes all attached move/up/cancel event listeners
        controller.abort();
        // Clear active drag state reference
        drag = undefined;
        // Remove resizing cursor CSS class from canvas body
        doc.body.classList.remove('builder-resizing-columns');
        // Remove active resizing styling from guide overlay
        current.overlay.classList.remove('builder-column-guides-resizing');
        // Release captured pointer
        if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
        // If committed with meaningful change (>= 0.001%), persist new widths to GrapesJS components
        if (commit && Math.abs(next[left] - widths[left]) >= 0.001) saveWidths(row, next, resized);
        // Otherwise revert column DOM widths to original baseline values
        else applyWidths(row, widths);
        // Trigger a fresh canvas guides alignment check
        scheduleSync();
      };

      // Register drag state with layout change guard to abort if external mutations occur mid-drag
      drag = {
        stop,
        cancelOnLayoutChange: () => !row.items.every(({ element }) => element.parentElement === row.element)
          || Math.abs(getRowWidth(row.element) - rowWidth) > 1
          || !canResize(row, left, right),
      };
      // Add resizing CSS class to canvas body to change cursor to col-resize
      doc.body.classList.add('builder-resizing-columns');
      // Add active styling to guides overlay
      current.overlay.classList.add('builder-column-guides-resizing');

      handle.addEventListener('pointermove', update, { signal });
      handle.addEventListener('pointerup', (up) => {
        update(up);
        stop(true);
      }, { signal });
      handle.addEventListener('pointercancel', () => stop(false), { signal });
      handle.addEventListener('lostpointercapture', () => stop(false), { signal });
      doc.defaultView?.addEventListener('blur', () => stop(false), { signal });
      doc.addEventListener('keydown', (key) => {
        if (key.key !== 'Escape') return;
        key.preventDefault();
        key.stopImmediatePropagation();
        stop(false);
      }, { signal, capture: true });
    });

    // Stop mousedown propagation so clicking a divider handle doesn't trigger GrapesJS block selection
    handle.addEventListener('mousedown', (event) => event.stopPropagation());
    handle.addEventListener('click', (event) => event.stopPropagation());

    // Keyboard accessibility: Allow resizing divider via Left/Right Arrow keys
    handle.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      const resize = getResize();
      if (!resize) return;
      const { widths, resized } = resize;
      const delta = (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 5 : 1);
      const [nextLeft, nextRight] = resizeColumnPair(widths[left], widths[right], delta);
      if (Math.abs(nextLeft - widths[left]) < 0.001) return;
      widths[left] = nextLeft;
      widths[right] = nextRight;
      saveWidths(row, widths, resized);
      scheduleSync();
    });
  };

  // Creates or updates the guides overlay, column labels, and divider handles for an active row
  const showGuides = (container: HTMLElement, row: Row, widths: number[]) => {
    // ---------------------------------------------------------------------------------------------
    // ITERATION 9: Initial mapping of row.items to indices array
    // Input row.items: [ { col1 }, { col2 }, { col3 } ]
    // Output order array: [ 0, 1, 2 ]
    // ---------------------------------------------------------------------------------------------
    const order = row.items.map((_, index) => index);

    // If not stacked on mobile, sort order array by visual horizontal left coordinate
    if (!row.stack) {
      // -------------------------------------------------------------------------------------------
      // ITERATION 10: Map row.items to their left pixel boundaries, then sort indices
      // Input row.items elements left positions: [ 400px, 96px ]
      // Output lefts array: [ 400, 96 ]
      // order.sort result (sorted ascending by left coordinate):
      //   order = [ 1, 0 ] (col2 is visually on the left of col1)
      // -------------------------------------------------------------------------------------------
      const lefts = row.items.map(({ element }) => element.getBoundingClientRect().left);
      order.sort((a, b) => lefts[a] - lefts[b]);
    }

    // Check if existing guides are invalid, disconnected, or represent a different row layout
    if (!guides || !guides.overlay.isConnected || guides.container !== container || guides.row.element !== row.element
      || guides.row.stack !== row.stack || guides.order.length !== order.length
      || order.some((index, i) => index !== guides?.order[i]
        || row.items[index].element !== guides.row.items[index].element)
      || guides.handles.some((handle, i) => (handle.tabIndex === 0)
        !== canResize(row, order[i], order[i + 1]))) {
      // Remove stale guides
      removeGuides();
      // Get document reference for creating DOM elements inside the canvas iframe
      const doc = container.ownerDocument;
      // Create top-level overlay wrapper <div>
      const overlay = doc.createElement('div');
      overlay.className = 'builder-column-guides';

      // -------------------------------------------------------------------------------------------
      // ITERATION 11: map over order to create <span> pill labels for each column
      // Input order: [ 0, 1 ]
      // Output labels array:
      //   [ <span class="builder-column-guide-label">, <span class="builder-column-guide-label"> ]
      // -------------------------------------------------------------------------------------------
      const labels = order.map(() => {
        const label = doc.createElement('span');
        label.className = 'builder-column-guide-label';
        overlay.append(label);
        return label;
      });

      // Construct the new Guides state object
      const current: Guides = { container, row, order, overlay, labels, handles: [] };

      // If columns are side-by-side (not stacked on mobile), create interactive divider handles between them
      if (!row.stack) {
        // -----------------------------------------------------------------------------------------
        // ITERATION 12: order.slice(0, -1).forEach to create divider handles at seams
        // Input order: [ 0, 1, 2 ] (3 columns)
        // order.slice(0, -1) results in: [ 0, 1 ] (2 seams between 3 columns)
        //   Pass 1 (left = 0, index = 0, right = 1) -> creates Handle 1 (seam between col 0 and 1)
        //   Pass 2 (left = 1, index = 1, right = 2) -> creates Handle 2 (seam between col 1 and 2)
        // Output current.handles:
        //   [ <div class="builder-column-divider">, <div class="builder-column-divider"> ]
        // -----------------------------------------------------------------------------------------
        order.slice(0, -1).forEach((left, index) => {
          const right = order[index + 1];
          // Create the divider handle element
          const handle = doc.createElement('div');
          handle.className = 'builder-column-divider';
          // If neither column is locked, configure handle for user interaction
          if (canResize(row, left, right)) {
            handle.tabIndex = 0;
            handle.role = 'separator';
            handle.setAttribute('aria-orientation', 'vertical');
            handle.setAttribute('aria-label', `Resize columns ${index + 1} and ${index + 2}`);
            handle.title = 'Drag or use the arrow keys to resize columns';
            // Attach pointer drag and keyboard handlers to the divider handle
            bindHandle(current, handle, left, right);
          }
          // Append handle into the overlay container
          overlay.append(handle);
          current.handles.push(handle);
        });
      }
      // Append the complete overlay into the section container element
      container.append(overlay);
      // Save reference to active guides
      guides = current;
    }
    // Update label positions and handle boundaries according to current widths
    updateGuides(guides, widths);
  };

  // Main synchronization pass: measures canvas rows, resolves column widths, and attaches guides
  const sync = () => {
    // Reset animation frame counter
    frame = 0;
    // If an active drag is in progress, check if layout changed externally and cancel if needed
    if (drag) {
      if (drag.cancelOnLayoutChange()) drag.stop(false);
      else return;
    }
    // Retrieve the root GrapesJS wrapper component
    const root = editor.getWrapper();
    if (!root) return;
    // Check if editor is currently in mobile viewport mode
    const mobile = editor.getDevice() === 'Mobile';
    // Find the closest parent row component for the currently selected component in GrapesJS
    let selected = editor.getSelected();
    while (selected && !isRow(selected)) selected = selected.parent();

    // Variable to hold the active row if selected by the user
    let active: { container: HTMLElement; row: Row; widths: number[] } | undefined;
    // Collection of all measured rows across the canvas
    const rows: Row[] = [];

    // ---------------------------------------------------------------------------------------------
    // ITERATION 13: for..of loop over all mj-section and mj-group components in canvas
    // Input array: [
    //   Component(mj-section 1 - single col),
    //   Component(mj-section 2 - two cols),
    //   Component(mj-group 1 - inner layout)
    // ]
    // Each pass measures the row width, resolves widths (e.g. [50, 50]), and adds to rows list:
    // Output rows array:
    // [
    //   Row { items: [col1], stack: false, ... },
    //   Row { items: [col2, col3], stack: false, ... }
    // ]
    // If the component matches selected (e.g. mj-section 2), sets active:
    //   active = { container: HTMLElement, row: Row, widths: [50, 50] }
    // ---------------------------------------------------------------------------------------------
    for (const component of [...root.findType('mj-section'), ...root.findType('mj-group')]) {
      // Extract Row structure for this component
      const row = getRow(component, mobile);
      const container = component.getEl();
      // Skip if row or rendered DOM container is missing
      if (!row || !container) continue;
      // Mark dataset attribute on parent row element ('stack' for mobile, 'inline' for desktop)
      row.element.dataset.builderRow = row.stack ? 'stack' : 'inline';
      // Measure row width in pixels
      const width = getRowWidth(row.element);
      if (!width) continue;
      // Resolve normalized percentage widths for each column
      const { widths } = resolveRow(row, width);
      // Apply percentage widths to column DOM elements via CSS variable
      applyWidths(row, widths);
      rows.push(row);
      // If this section/group is the currently selected item and has multiple columns, activate guides
      if (component === selected && row.items.length > 1) active = { container, row, widths };
    }

    // ---------------------------------------------------------------------------------------------
    // ITERATION 14: rows.reverse().forEach to stretch empty columns
    // Input rows: [ Row(outer section), Row(nested inner layout group) ]
    // rows.reverse() results in: [ Row(nested inner layout group), Row(outer section) ]
    // Measuring the nested inner rows FIRST ensures their heights settle before the parent section measures
    // ---------------------------------------------------------------------------------------------
    rows.reverse().forEach(stretchEmptyColumns);

    // If a multi-column row is active, display its resize guides and divider handles
    if (active) showGuides(active.container, active.row, active.widths);
    // Otherwise remove any previously displayed guides
    else removeGuides();
  };

  // Debounced scheduling of the sync pass using requestAnimationFrame to prevent layout thrashing
  function scheduleSync() {
    // If no frame is already queued, request an animation frame
    if (!frame) frame = requestAnimationFrame(sync);
  }

  // Binds resize and image load listeners to the canvas iframe window and document
  const bindCanvas = () => {
    // Retrieve current canvas window object
    const nextWindow = editor.Canvas.getWindow();
    // Rebind window resize listener if canvas window reference changed
    if (nextWindow !== canvasWindow) {
      canvasWindow?.removeEventListener('resize', scheduleSync);
      nextWindow?.addEventListener('resize', scheduleSync);
      canvasWindow = nextWindow;
    }
    // Rebind image load listener if canvas document reference changed
    const nextDocument = nextWindow?.document;
    if (nextDocument !== canvasDocument) {
      canvasDocument?.removeEventListener('load', onImageLoad, true);
      nextDocument?.addEventListener('load', onImageLoad, true);
      canvasDocument = nextDocument;
    }
    // Run an initial sync pass
    scheduleSync();
  };

  // Re-syncs layout when images finish loading inside the canvas iframe (as image dimensions affect layout)
  function onImageLoad(event: Event) {
    if ((event.target as Element | null)?.tagName === 'IMG') scheduleSync();
  }

  // Prevent default GrapesJS resize handles from appearing on columns (since we manage custom divider handles)
  editor.on('component:resize:init', (options) => {
    if (ROW_ITEM_TYPES.has(options.component.get('type') ?? '')) options.resizable = false;
  });
  // Initialize canvas bindings when editor is ready
  editor.onReady(bindCanvas);
  // Re-bind when canvas frame reloads its body
  editor.on('canvas:frame:load:body', bindCanvas);
  // Stop active divider drag if user switches devices or starts dragging blocks from inserter
  editor.on('device:select block:drag:start component:drag:start', () => {
    drag?.stop(false);
    scheduleSync();
  });
  // Schedule sync whenever components are selected, deselected, updated, added, removed, or canvas refreshed
  editor.on('component:selected component:deselected component:update component:add component:remove canvas:refresh', scheduleSync);
  // Clean up all global listeners, animation frames, and DOM overlays when editor is destroyed
  editor.on('destroy', () => {
    drag?.stop(false);
    cancelAnimationFrame(frame);
    canvasWindow?.removeEventListener('resize', scheduleSync);
    canvasDocument?.removeEventListener('load', onImageLoad, true);
    removeGuides();
  });
};
