import type {
  Component,
  DraggableDroppableFn,
  Plugin,
} from 'grapesjs';
import type { ColumnLayoutSpec } from '../../blocks/layout';
import {
  COLUMN_ONLY_CHILD_TYPES,
  distributeEqually,
  getLayoutChildren,
  isType,
  normalizeRatios,
  setColumnWidth,
} from './helpers';
import { registerLayoutBlocks } from './registration';
import { registerLayoutDragEvents } from './drag-events';

/**
 * Owns structural transformations made while dropping blocks.
 *
 * Rule 1: primitive content dropped directly on mj-body is inserted as
 * mj-body > mj-section > mj-column > primitive. The dynamic block content
 * means the invalid intermediate tree never enters the project model.
 *
 * Rule 2: an inner-capable layout preset dropped on a top-level mj-column
 * replaces that column with an mj-group (shown as "Inner Layout") using the
 * preset's ratios. Existing content moves into the first inner column.
 */
export const layoutBehaviorPlugin: Plugin = (editor) => {
  const state = {
    activeBlockDrag: false,
    activeExistingContentDrag: false,
    activePrimitiveBlock: false,
    activeLayoutSpec: null as ColumnLayoutSpec | null,
    dropDirectlyOnBody: false,
    hoveredEmptySection: null as Component | null,
    hoveredColumn: null as Component | null,
    hoveredInnerLayout: null as Component | null,
    hoveredSection: null as Component | null,
    sectionInsertIndex: null as number | null,
    hoveringAnyColumn: false,
    draggedContent: undefined as Component | undefined,
    contentPlacement: undefined as { column: Component; before?: Component } | undefined,
    hoveringAnyGroup: false,
    hoveringAnySection: false,
    edgePlacement: null,
    edgeTarget: null as Component | null,
  };
  const primitiveTypes = new Set<string>();

  const canDragPrimitive: DraggableDroppableFn = (_source, target) => (
    target.is('mj-column')
    || target.is('mj-body')
    || state.hoveredEmptySection === target
  );

  const canDragLayoutPreset: DraggableDroppableFn = (_source, target) => {
    if (target.is('mj-body')) {
      return !state.hoveringAnyColumn && !state.hoveringAnyGroup && !state.hoveringAnySection;
    }
    if (target.is('mj-group')) return state.hoveredInnerLayout === target;
    if (target.is('mj-section')) {
      if (state.hoveredSection === target && hasDirectPrimitiveChildren(target)) return true;
      if (state.activeLayoutSpec?.kind === 'column') return state.hoveredSection === target;
      return (
        Boolean(state.activeLayoutSpec?.supportsInnerLayout)
        && state.hoveredColumn?.parent() === target
      );
    }
    return false;
  };

  const getSourceType = (source: Component): string => (
    source.get('type')
    || source.getEl()?.dataset.gjsType
    || String(source.get('tagName') ?? '')
  );

  const createEmptySectionMarkup = (): string => (`<mj-section background-color="#ffffff" padding-top="20px" padding-right="0px" padding-bottom="20px" padding-left="0px">
  <mj-column padding="0px"></mj-column>
</mj-section>`);

  const getFirstColumn = (section: Component | undefined): Component | null => (
    section?.components().find((child: Component) => child.is('mj-column')) ?? null
  );

  const wrapBodyDroppedPrimitive = (droppedComponent: Component | null | undefined): boolean => {
    if (!droppedComponent || !isPrimitiveComponent(droppedComponent)) return false;

    const body = droppedComponent.parent();
    if (!body?.is('mj-body')) return false;

    const insertAt = droppedComponent.index();
    const [newSection] = body.append<Component>(createEmptySectionMarkup(), { at: insertAt });
    const targetColumn = getFirstColumn(newSection);

    if (targetColumn) {
      droppedComponent.move(targetColumn, { at: 0 });
    }

    if (newSection) {
      configureSectionDroppable(newSection);
      targetColumn && configureColumnDroppable(targetColumn);
      editor.select(newSection);
    }

    return true;
  };

  const configureSectionDroppable = (section: Component) => {
    editor.UndoManager.skip(() => {
      section.set('droppable', (source: Component) => {
        if (state.activeBlockDrag) {
          if (state.activePrimitiveBlock) return state.hoveredEmptySection === section;
          if (state.activeLayoutSpec && state.hoveredSection === section && hasDirectPrimitiveChildren(section)) {
            return true;
          }
          if (state.activeLayoutSpec?.kind === 'column') return state.hoveredSection === section;
          return Boolean(
            state.activeLayoutSpec?.supportsInnerLayout
            && state.hoveredColumn?.parent() === section,
          );
        }

        const sourceType = getSourceType(source);
        return sourceType === 'mj-column'
          || sourceType === 'mj-group';
      });
    });
  };

  const configureColumnDroppable = (column: Component) => {
    editor.UndoManager.skip(() => {
      column.set('droppable', (source: Component) => (
        primitiveTypes.has(getSourceType(source))
      ));
    });
  };

  const configureExistingContent = (component: Component) => {
    if (!primitiveTypes.has(getSourceType(component))) return;

    editor.UndoManager.skip(() => {
      component.set('draggable', (_source: Component, target: Component) => (
        target.is('mj-column')
        || (state.activeExistingContentDrag && target.is('mj-body'))
      ));
    });
  };

  const isPrimitiveComponent = (component: Component): boolean => (
    primitiveTypes.has(getSourceType(component))
    || COLUMN_ONLY_CHILD_TYPES.has(getSourceType(component))
  );

  const hasDirectPrimitiveChildren = (container: Component): boolean => (
    container.components().some((child: Component) => isPrimitiveComponent(child))
  );

  const configureCreatedLayoutShell = (component: Component) => {
    if (isType(component, 'mj-section')) configureSectionDroppable(component);
    if (isType(component, 'mj-column')) configureColumnDroppable(component);
  };

  const wrapDirectPrimitiveChildrenInColumn = (section: Component): Component | null => {
    const directPrimitiveChildren = section.components().filter((child: Component) => (
      isPrimitiveComponent(child)
    ));

    if (!directPrimitiveChildren.length) return null;

    const insertAt = Math.min(...directPrimitiveChildren.map((child) => child.index()));
    const [column] = section.append<Component>({
      type: 'mj-column',
      tagName: 'mj-column',
      attributes: { padding: '0px' },
    }, { at: insertAt });

    if (!column) return null;

    configureCreatedLayoutShell(column);
    directPrimitiveChildren.forEach((child, index) => {
      child.move(column, { at: index });
    });

    return column;
  };

  const repairSectionForLayoutDrop = (
    section: Component,
    droppedColumn: Component,
    spec: ColumnLayoutSpec,
  ) => {
    wrapDirectPrimitiveChildrenInColumn(section);

    const targetCount = spec.kind === 'columns'
      ? spec.ratios.length
      : getLayoutChildren(section).length;

    while (getLayoutChildren(section).length < targetCount) {
      const [column] = section.append<Component>({
        type: 'mj-column',
        tagName: 'mj-column',
        attributes: { padding: '0px' },
      }, { at: droppedColumn.index() + 1 });

      if (column) configureCreatedLayoutShell(column);
    }

    const children = getLayoutChildren(section);

    if (spec.kind === 'columns' && children.length === spec.ratios.length) {
      const ratios = normalizeRatios(spec.ratios);
      children.forEach((child, index) => setColumnWidth(child, ratios[index]));
    } else {
      distributeEqually(section);
    }

    editor.select(droppedColumn);
  };



  registerLayoutBlocks(editor, {
    primitiveTypes,
    get activeBlockDrag() { return state.activeBlockDrag; },
    get activePrimitiveBlock() { return state.activePrimitiveBlock; },
    get activeLayoutSpec() { return state.activeLayoutSpec; },
    get activeExistingContentDrag() { return state.activeExistingContentDrag; },
    get hoveredEmptySection() { return state.hoveredEmptySection; },
    get hoveredColumn() { return state.hoveredColumn; },
    get hoveredInnerLayout() { return state.hoveredInnerLayout; },
    get hoveredSection() { return state.hoveredSection; },
    get dropDirectlyOnBody() { return state.dropDirectlyOnBody; },
    get hoveringAnyColumn() { return state.hoveringAnyColumn; },
    get hoveringAnyGroup() { return state.hoveringAnyGroup; },
    get hoveringAnySection() { return state.hoveringAnySection; },
    get edgePlacement() { return state.edgePlacement; },
    canDragPrimitive,
    canDragLayoutPreset,
    hasDirectPrimitiveChildren,
    configureSectionDroppable,
    configureColumnDroppable,
    configureExistingContent,
  });
  registerLayoutDragEvents(editor, state, {
    hasDirectPrimitiveChildren,
    wrapBodyDroppedPrimitive,
    repairSectionForLayoutDrop,
    configureSectionDroppable,
    configureColumnDroppable,
    configureExistingContent,
    isPrimitiveComponent,
  });
};


