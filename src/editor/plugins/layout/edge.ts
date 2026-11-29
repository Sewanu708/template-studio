import type { Block, Component, Editor } from 'grapesjs';
import { BODY_CHILD_TYPES, getComponentType } from './helpers';
import type { EdgePlacement, LayoutDragState } from './types';

export function updateEdgePlacement(editor: Editor, state: LayoutDragState, pointerY: number) {
  const body = editor.getWrapper()?.findType('mj-body')[0] ?? null;
  const sections = body
    ? body.components().filter((component: Component) => component.is('mj-section'))
    : [];
  let edgePlacement: EdgePlacement = null;
  let edgeTarget: Component | null = null;

  for (const candidate of sections) {
    const rect = candidate.getEl()?.getBoundingClientRect();
    if (!rect) continue;
    if (pointerY >= rect.top - 14 && pointerY <= rect.top + 14) {
      edgePlacement = 'before';
      edgeTarget = candidate;
      break;
    }
    if (pointerY >= rect.bottom - 14 && pointerY <= rect.bottom + 14) {
      edgePlacement = 'after';
      edgeTarget = candidate;
      break;
    }
  }

  const firstSection = sections[0];
  const lastSection = sections[sections.length - 1];
  if (!edgeTarget && firstSection) {
    const rect = firstSection.getEl()?.getBoundingClientRect();
    if (rect && pointerY < rect.top) {
      edgePlacement = 'before';
      edgeTarget = firstSection;
    }
  }
  if (!edgeTarget && lastSection) {
    const rect = lastSection.getEl()?.getBoundingClientRect();
    if (rect && pointerY > rect.bottom) {
      edgePlacement = 'after';
      edgeTarget = lastSection;
    }
  }

  editor.Canvas.getPlacerEl()?.classList.toggle('builder-edge-placement', edgePlacement !== null);
  state.edgePlacement = edgePlacement;
  state.edgeTarget = edgeTarget;

  sections.forEach((candidate) => {
    const element = candidate.getEl();
    if (!element) return;
    if (candidate === edgeTarget) {
      element.setAttribute('data-builder-insertion', edgePlacement === 'before' ? 'before' : 'after');
    } else {
      element.removeAttribute('data-builder-insertion');
    }
  });

  if (edgePlacement && edgeTarget && body) {
    state.hoveringAnyColumn = false;
    state.hoveringAnyGroup = false;
    state.hoveringAnySection = false;
    state.hoveredEmptySection = null;
    state.hoveredColumn = null;
    state.hoveredInnerLayout = null;
    state.hoveredSection = null;
    state.sectionInsertIndex = edgeTarget.index() + (edgePlacement === 'before' ? 0 : 1);
    state.dropDirectlyOnBody = true;
    state.contentPlacement = undefined;
    return { body, at: state.sectionInsertIndex };
  }
  return null;
}

export function clearEdgeIndicator(editor: Editor): void {
  editor.Canvas.getPlacerEl()?.classList.remove('builder-edge-placement');
  editor.Canvas.getBody()?.querySelectorAll('[data-builder-insertion]').forEach((element) => {
    element.removeAttribute('data-builder-insertion');
  });
}

export function bindEdgeDrop(
  editor: Editor,
  state: LayoutDragState,
  getBlock: () => Block | undefined,
  onDragOver: (event: Event) => void,
): void {
  let canvasDocument: Document | undefined;

  function handleDragOver(event: DragEvent) {
    onDragOver(event);
    if (getBlock() && state.edgePlacement) event.preventDefault();
  }

  function handleDrop(event: DragEvent) {
    const block = getBlock();
    if (!block) return;

    const placement = updateEdgePlacement(editor, state, event.clientY);
    if (!placement) return;

    const definition = block.getContent();
    const content = typeof definition === 'function' ? definition() : definition;
    if (typeof content !== 'string' || !BODY_CHILD_TYPES.has(getComponentType(content) ?? '')) return;

    event.preventDefault();
    event.stopPropagation();
    const opensPicker = state.activeLayoutSpec?.kind === 'columns';
    // Cancel the native sorter before inserting so it cannot insert a second copy.
    editor.Blocks.endDrag(true);
    const [inserted] = placement.body.append<Component>(content, { at: placement.at });
    if (!inserted) return;

    editor.select(inserted);
    if (opensPicker) {
      window.dispatchEvent(new CustomEvent('builder:layout:placement-resolved', {
        detail: { componentId: inserted.getId() },
      }));
    }
  }

  function handleDragLeave(event: DragEvent) {
    const root = canvasDocument?.documentElement;
    if (root && (event.target === root || event.clientY < 0
      || event.clientY >= root.clientHeight || event.clientX < 0
      || event.clientX >= root.clientWidth)) {
      clearEdgeIndicator(editor);
    }
  }

  function detach() {
    canvasDocument?.removeEventListener('dragover', handleDragOver, true);
    canvasDocument?.removeEventListener('drop', handleDrop, true);
    canvasDocument?.removeEventListener('dragleave', handleDragLeave, true);
    canvasDocument = undefined;
  }

  function attach() {
    const nextDocument = editor.Canvas.getDocument();
    if (!nextDocument || nextDocument === canvasDocument) return;
    detach();
    canvasDocument = nextDocument;
    canvasDocument.addEventListener('dragover', handleDragOver, true);
    canvasDocument.addEventListener('drop', handleDrop, true);
    canvasDocument.addEventListener('dragleave', handleDragLeave, true);
  }

  editor.onReady(attach);
  editor.on('canvas:frame:load:body', attach);
  editor.on('destroy', detach);
}
