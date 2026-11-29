import type { Block, Component, Editor } from 'grapesjs';
import { isVideoThumbnailAttrs } from '../../../services/assets/video-thumbnail';
import { getLayoutSpec } from '../../blocks/layout';
import {
  addPresetColumns,
  distributeEqually,
  fillAvailableWidth,
  PRIMITIVE_BLOCK_PREFIX,
} from './helpers';
import type {
  LayoutDragDependencies,
  LayoutDragState,
  SorterDragEvent,
} from './types';
import { bindEdgeDrop, clearEdgeIndicator, updateEdgePlacement } from './edge';

export function registerLayoutDragEvents(
  editor: Editor,
  state: LayoutDragState,
  deps: LayoutDragDependencies,
): void {
  let activeBlock: Block | undefined;
  editor.on('block:drag:start', (block) => {
    activeBlock = block;
    state.activeBlockDrag = true;
    state.draggedContent = undefined;
    state.activeExistingContentDrag = false;
    state.activePrimitiveBlock = block.getId().startsWith(PRIMITIVE_BLOCK_PREFIX);
    const layoutSpec = getLayoutSpec(block);
    state.activeLayoutSpec = layoutSpec;
    state.dropDirectlyOnBody = false;
    state.hoveredEmptySection = null;
    state.hoveredColumn = null;
    state.hoveredInnerLayout = null;
    state.hoveredSection = null;
    state.sectionInsertIndex = null;
    state.hoveringAnyColumn = false;
    state.contentPlacement = undefined;
    state.hoveringAnyGroup = false;
    state.hoveringAnySection = false;
    state.edgePlacement = null;
    state.edgeTarget = null;
  });

  editor.on('component:drag:start', ({ target }: { target?: Component }) => {
    if (!target || !deps.isPrimitiveComponent(target)) return;

    state.activeBlockDrag = false;
    state.activeExistingContentDrag = true;
    state.draggedContent = target;
    state.activePrimitiveBlock = true;
    state.activeLayoutSpec = null;
    state.dropDirectlyOnBody = false;
    state.hoveredEmptySection = null;
    state.hoveredColumn = null;
    state.hoveredInnerLayout = null;
    state.hoveredSection = null;
    state.sectionInsertIndex = null;
    state.hoveringAnyColumn = false;
    state.contentPlacement = undefined;
    state.hoveringAnyGroup = false;
    state.hoveringAnySection = false;
    state.edgePlacement = null;
    state.edgeTarget = null;
  });

  const handleCanvasDragOver = (event: Event) => {
    if (!state.activeBlockDrag && !state.activeExistingContentDrag) return;

    if (updateEdgePlacement(editor, state, (event as MouseEvent).clientY)) return;

    const target = event.target as HTMLElement | null;
    const columnElement = target?.closest<HTMLElement>('[data-gjs-type="mj-column"]');
    const groupElement = target?.closest<HTMLElement>('[data-gjs-type="mj-group"]');
    const sectionElement = target?.closest<HTMLElement>('[data-gjs-type="mj-section"]');
    const column = columnElement
      ? editor.Utils.helpers.getComponentModel(columnElement) ?? null
      : null;
    const group = groupElement
      ? editor.Utils.helpers.getComponentModel(groupElement) ?? null
      : null;
    const section = sectionElement
      ? editor.Utils.helpers.getComponentModel(sectionElement) ?? null
      : null;
    const columnParent = column?.parent() ?? null;

    state.hoveringAnyColumn = Boolean(column);
    if (state.activePrimitiveBlock) {
      state.contentPlacement = undefined;
      if (column) {
        const y = (event as MouseEvent).clientY;
        const before = column.components().find((child: Component) => {
          if (child === state.draggedContent) return false;
          const rect = child.getEl()?.getBoundingClientRect();
          return Boolean(rect?.height && y < rect.top + rect.height / 2);
        });
        state.contentPlacement = { column, before };
      }
    }
    state.hoveringAnyGroup = Boolean(group);
    state.hoveringAnySection = Boolean(section);
    state.hoveredEmptySection = (
      state.activePrimitiveBlock
      && section?.is('mj-section')
      && section.components().length === 0
    ) ? section : null;

    if (!state.activeLayoutSpec) return;

    state.hoveredColumn = (
      state.activeLayoutSpec.supportsInnerLayout
      && columnParent?.is('mj-section')
    ) ? column : null;
    state.hoveredInnerLayout = columnParent?.is('mj-group')
      ? columnParent
      : group?.is('mj-group')
        ? group
        : null;
    state.hoveredSection = state.activeLayoutSpec.kind === 'column'
      ? columnParent?.is('mj-section')
        ? columnParent
        : section?.is('mj-section')
          ? section
          : null
      : section?.is('mj-section') && deps.hasDirectPrimitiveChildren(section)
        ? section
        : null;
    state.sectionInsertIndex = null;

    if (state.hoveredSection) {
      if (column && columnParent === state.hoveredSection) {
        const rect = columnElement?.getBoundingClientRect();
        const { clientX, clientY } = event as MouseEvent;
        const stacked = columnElement?.parentElement?.dataset.builderRow === 'stack';
        const insertBefore = rect && (stacked
          ? clientY < rect.top + rect.height / 2
          : clientX < rect.left + rect.width / 2);
        state.sectionInsertIndex = column.index() + (insertBefore ? 0 : 1);
      } else {
        state.sectionInsertIndex = state.hoveredSection.components().length;
      }
    }
  };

  bindEdgeDrop(editor, state, () => activeBlock, handleCanvasDragOver);
  editor.on('canvas:dragover', (event: Event) => {
    if (event.type !== 'dragover') handleCanvasDragOver(event);
  });
  editor.onReady(() => {
    const attachCanvasListeners = () => {
      const canvasBody = editor.Canvas.getBody();
      canvasBody?.addEventListener('pointermove', handleCanvasDragOver);
      canvasBody?.addEventListener('mousemove', handleCanvasDragOver);
    };
    attachCanvasListeners();
    editor.on('canvas:frame:load:body', attachCanvasListeners);
  });

  editor.on('sorter:drag', ({ targetModel }: SorterDragEvent) => {
    if (!state.activePrimitiveBlock) return;
    state.dropDirectlyOnBody = state.edgePlacement !== null || targetModel?.is('mj-body') === true;
  });

  editor.on('canvas:drop', (_dataTransfer, dropped: Component | Component[]) => {
    const droppedComponent = Array.isArray(dropped) ? dropped[0] : dropped;
    if (state.edgePlacement && state.edgeTarget && state.sectionInsertIndex !== null && droppedComponent) {
      const body = editor.getWrapper()?.findType('mj-body')[0];
      if (body) {
        if (droppedComponent.parent() !== body) {
          droppedComponent.move(body, { at: state.sectionInsertIndex });
        } else if (droppedComponent.index() !== state.sectionInsertIndex) {
          const at = droppedComponent.index() < state.sectionInsertIndex
            ? state.sectionInsertIndex - 1
            : state.sectionInsertIndex;
          droppedComponent.move(body, { at: Math.max(0, at) });
        }
      }
    }

    if (state.activePrimitiveBlock && state.contentPlacement && droppedComponent) {
      const { column, before } = state.contentPlacement;
      if (droppedComponent.parent() === column && before !== droppedComponent) {
        const at = before?.parent() === column ? before.index() : column.components().length;
        droppedComponent.move(column, { at });
      }
    }

    // Placement is resolved only after the canvas accepts the drop. The UI
    // opens the dimension picker from this event, rather than interrupting
    // the drag before the user has chosen a valid destination.
    if (state.activeLayoutSpec?.kind === 'columns' && droppedComponent && typeof window !== 'undefined') {
      const placement = droppedComponent.is('mj-section') || droppedComponent.is('mj-group')
        ? droppedComponent
        : droppedComponent.parent();
      if (placement) {
        window.dispatchEvent(new CustomEvent('builder:layout:placement-resolved', {
          detail: { componentId: placement.getId() },
        }));
      }
    }

    const videoComponent = droppedComponent?.is('mj-image')
      ? droppedComponent
      : droppedComponent?.findType('mj-image')[0];
    const isDroppedVideoThumbnail = Boolean(
      state.activePrimitiveBlock
      && videoComponent
      && (
        activeBlock?.getId() === 'primitive-video'
        || isVideoThumbnailAttrs(videoComponent.getAttributes() as Record<string, string>)
      ),
    );

    if (deps.wrapBodyDroppedPrimitive(droppedComponent)) {
      if (isDroppedVideoThumbnail && videoComponent && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('builder:video:placement-resolved', {
          detail: { componentId: videoComponent.getId() },
        }));
      }
      return;
    }

    if (isDroppedVideoThumbnail && videoComponent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('builder:video:placement-resolved', {
        detail: { componentId: videoComponent.getId() },
      }));
    }

    if (!state.activeLayoutSpec) return;

    if (state.hoveredInnerLayout) {
      if (!droppedComponent?.is('mj-column')) return;
      if (droppedComponent.parent() !== state.hoveredInnerLayout) return;

      addPresetColumns(
        state.hoveredInnerLayout,
        droppedComponent,
        state.activeLayoutSpec.ratios.length,
      );
      editor.select(state.hoveredInnerLayout);
      return;
    }

    if (state.hoveredSection) {
      if (!droppedComponent?.is('mj-column')) return;
      if (droppedComponent.parent() !== state.hoveredSection) return;

      if (deps.hasDirectPrimitiveChildren(state.hoveredSection)) {
        deps.repairSectionForLayoutDrop(state.hoveredSection, droppedComponent, state.activeLayoutSpec);
        return;
      }

      if (state.sectionInsertIndex !== null && droppedComponent.index() !== state.sectionInsertIndex) {
        const moveAt = droppedComponent.index() < state.sectionInsertIndex
          ? state.sectionInsertIndex + 1
          : state.sectionInsertIndex;
        droppedComponent.move(state.hoveredSection, { at: moveAt });
      }

      distributeEqually(state.hoveredSection);
      editor.select(droppedComponent);
      return;
    }

    if (!state.hoveredColumn) return;

    const innerLayout = droppedComponent;
    const originalColumn = state.hoveredColumn;
    const section = originalColumn.parent();

    if (!innerLayout?.is('mj-group') || !section?.is('mj-section')) return;
    if (innerLayout.parent() !== section) return;

    const originalIndex = originalColumn.index();
    const firstInnerColumn = innerLayout.components().at(0);
    if (!firstInnerColumn?.is('mj-column')) return;

    innerLayout.set('name', 'Inner Layout');

    [...originalColumn.components().models].forEach((component, index) => {
      component.move(firstInnerColumn, { at: index });
    });

    originalColumn.remove({ action: 'component:move' });
    innerLayout.move(section, { at: originalIndex });
    editor.select(innerLayout);
  });

  editor.on('component:remove:before', (component: Component) => {
    if (!component.is('mj-column') && !component.is('mj-group')) return;

    const container = component.parent();
    if (!container?.is('mj-section') && !container?.is('mj-group')) return;

    queueMicrotask(() => fillAvailableWidth(container));
  });

  editor.on('component:add', (component: Component) => {
    if (component.is('mj-section')) deps.configureSectionDroppable(component);
    if (component.is('mj-column')) deps.configureColumnDroppable(component);
    deps.configureExistingContent(component);
  });

  const resetDragState = () => {
    state.activeBlockDrag = false;
    state.activeExistingContentDrag = false;
    state.activePrimitiveBlock = false;
    state.activeLayoutSpec = null;
    state.dropDirectlyOnBody = false;
    state.hoveredEmptySection = null;
    state.hoveredColumn = null;
    state.hoveredInnerLayout = null;
    state.hoveredSection = null;
    state.sectionInsertIndex = null;
    state.hoveringAnyColumn = false;
    state.hoveringAnyGroup = false;
    state.hoveringAnySection = false;
    state.edgePlacement = null;
    state.edgeTarget = null;
    clearEdgeIndicator(editor);
    state.draggedContent = undefined;
    state.contentPlacement = undefined;
  };

  editor.on('block:drag:stop', () => {
    activeBlock = undefined;
    resetDragState();
  });
  editor.on('component:drag:end', resetDragState);
  editor.on('canvas:dragend', () => {
    if (!state.activeBlockDrag) resetDragState();
  });
}

