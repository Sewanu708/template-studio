import type { Component, DraggableDroppableFn } from 'grapesjs';
import type { ColumnLayoutSpec } from '../../blocks/layout';

export type EdgePlacement = 'before' | 'after' | null;

export interface SorterDragEvent {
  targetModel?: Component | null;
}

export interface LayoutDragState {
  activeBlockDrag: boolean;
  activeExistingContentDrag: boolean;
  activePrimitiveBlock: boolean;
  activeLayoutSpec: ColumnLayoutSpec | null;
  dropDirectlyOnBody: boolean;
  hoveredEmptySection: Component | null;
  hoveredColumn: Component | null;
  hoveredInnerLayout: Component | null;
  hoveredSection: Component | null;
  sectionInsertIndex: number | null;
  hoveringAnyColumn: boolean;
  draggedContent: Component | undefined;
  contentPlacement: { column: Component; before?: Component } | undefined;
  hoveringAnyGroup: boolean;
  hoveringAnySection: boolean;
  edgePlacement: EdgePlacement;
  edgeTarget: Component | null;
}

export interface LayoutDragDependencies {
  hasDirectPrimitiveChildren: (container: Component) => boolean;
  wrapBodyDroppedPrimitive: (component: Component | null | undefined) => boolean;
  repairSectionForLayoutDrop: (
    section: Component,
    droppedColumn: Component,
    spec: ColumnLayoutSpec,
  ) => void;
  configureSectionDroppable: (section: Component) => void;
  configureColumnDroppable: (column: Component) => void;
  configureExistingContent: (component: Component) => void;
  isPrimitiveComponent: (component: Component) => boolean;
}

export interface LayoutRegistrationContext {
  primitiveTypes: Set<string>;
  activeBlockDrag: boolean;
  activePrimitiveBlock: boolean;
  activeLayoutSpec: ColumnLayoutSpec | null;
  activeExistingContentDrag: boolean;
  hoveredEmptySection: Component | null;
  hoveredColumn: Component | null;
  hoveredInnerLayout: Component | null;
  hoveredSection: Component | null;
  dropDirectlyOnBody: boolean;
  hoveringAnyColumn: boolean;
  hoveringAnyGroup: boolean;
  hoveringAnySection: boolean;
  edgePlacement: EdgePlacement;
  canDragPrimitive: DraggableDroppableFn;
  canDragLayoutPreset: DraggableDroppableFn;
  hasDirectPrimitiveChildren: (container: Component) => boolean;
  configureSectionDroppable: (section: Component) => void;
  configureColumnDroppable: (column: Component) => void;
  configureExistingContent: (component: Component) => void;
}
