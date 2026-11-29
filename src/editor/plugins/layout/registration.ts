import type { Block, Component, Editor } from 'grapesjs';
import { getLayoutSpec } from '../../blocks/layout';
import {
  BODY_CHILD_TYPES,
  createColumnMarker,
  createInnerLayout,
  getComponentType,
  PRIMITIVE_BLOCK_PREFIX,
  wrapForBody,
  wrapForSection,
} from './helpers';
import type { LayoutRegistrationContext } from './types';

const getSourceType = (source: Component): string => (
  source.get('type')
  || source.getEl()?.dataset.gjsType
  || String(source.get('tagName') ?? '')
);

export function registerLayoutBlocks(editor: Editor, context: LayoutRegistrationContext): void {
  editor.Blocks.getAll().forEach((block: Block) => {
    if (!block.getId().startsWith(PRIMITIVE_BLOCK_PREFIX)) return;

    const content = block.getContent();
    if (typeof content === 'function' || content === undefined) return;

    const componentType = getComponentType(content);
    if (!componentType) return;

    context.primitiveTypes.add(componentType);
    block.set({
      content: () => context.hoveredEmptySection
        ? wrapForSection(content)
        : context.dropDirectlyOnBody
          ? wrapForBody(content)
          : content,
      dragDef: { type: componentType, draggable: context.canDragPrimitive },
    });
  });

  editor.Blocks.getAll().forEach((block: Block) => {
    const spec = getLayoutSpec(block);
    if (!spec) return;

    const content = block.getContent();
    if (!content || typeof content === 'function') return;

    block.set({
      content: () => context.hoveredColumn
        ? createInnerLayout(context.hoveredColumn, spec.ratios)
        : context.hoveredInnerLayout
          ? createColumnMarker()
          : context.hoveredSection && (spec.kind === 'column' || context.hasDirectPrimitiveChildren(context.hoveredSection))
            ? createColumnMarker()
            : content,
      dragDef: { type: 'mj-column', draggable: context.canDragLayoutPreset },
    });
  });

  editor.onReady(() => {
    const body = editor.getWrapper()?.findType('mj-body')[0];
    if (!body) return;

    editor.getWrapper()?.findType('mj-section').forEach(context.configureSectionDroppable);
    editor.getWrapper()?.findType('mj-column').forEach(context.configureColumnDroppable);
    context.primitiveTypes.forEach((type) => {
      editor.getWrapper()?.findType(type).forEach(context.configureExistingContent);
    });

    editor.UndoManager.skip(() => {
      body.set('droppable', (source: Component) => {
        const sourceType = getSourceType(source);
        const hoveringStructure = context.hoveringAnyColumn
          || context.hoveringAnyGroup
          || context.hoveringAnySection;

        if (context.activePrimitiveBlock || context.activeLayoutSpec || context.edgePlacement) {
          return !hoveringStructure;
        }
        if (!sourceType) return false;
        return BODY_CHILD_TYPES.has(sourceType)
          ? !context.activeBlockDrag || !hoveringStructure
          : false;
      });
    });
  });
}

export { getSourceType };
