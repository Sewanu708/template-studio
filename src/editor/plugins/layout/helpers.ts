import type { Component, ComponentDefinition, ContentType } from 'grapesjs';
export type { SorterDragEvent } from './types';

export const PRIMITIVE_BLOCK_PREFIX = 'primitive-';

export const BODY_CHILD_TYPES = new Set([
  'mj-section',
  'mj-wrapper',
  'mj-hero',
  'mj-raw',
]);

export const COLUMN_ONLY_CHILD_TYPES = new Set([
  'mj-accordion',
  'mj-button',
  'mj-carousel',
  'mj-divider',
  'mj-image',
  'mj-navbar',
  'mj-social',
  'mj-spacer',
  'mj-table',
  'mj-text',
]);

export function getComponentType(content: ContentType): string | null {
  if (typeof content !== 'string') return null;
  return content.trim().match(/^<([a-z][\w-]*)\b/i)?.[1]?.toLowerCase() ?? null;
}

export function wrapForBody(content: ContentType): ContentType {
  if (typeof content !== 'string') return content;
  return `<mj-section padding-top="20px" padding-right="0px" padding-bottom="20px" padding-left="0px">
  <mj-column padding="0px">
    ${content}
  </mj-column>
</mj-section>`;
}

export function wrapForSection(content: ContentType): ContentType {
  if (typeof content !== 'string') return content;
  return `<mj-column padding="0px">
  ${content}
</mj-column>`;
}

export function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

export function formatPercentage(value: number): string {
  return Number(value.toFixed(3)).toString();
}

export function normalizeRatios(ratios: number[]): number[] {
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0);
  if (total <= 0) return [];
  return ratios.map((ratio) => (ratio / total) * 100);
}

export function createInnerLayout(column: Component, ratios: number[]): ComponentDefinition {
  const width = column.getAttributes().width;
  const normalizedRatios = normalizeRatios(ratios);

  return {
    type: 'mj-group',
    tagName: 'mj-group',
    name: 'Inner Layout',
    attributes: typeof width === 'string' && width
      ? { width: escapeAttribute(width) }
      : {},
    components: normalizedRatios.map((ratio) => ({
      type: 'mj-column',
      tagName: 'mj-column',
      attributes: { width: `${formatPercentage(ratio)}%`, padding: '0px' },
    })),
  };
}

export function createColumnMarker(): string {
  return '<mj-column padding="0px"></mj-column>';
}

export function isType(component: Component | null | undefined, type: string): boolean {
  return Boolean(
    component?.is(type)
    || component?.get('type') === type
    || component?.get('tagName') === type,
  );
}

export function setColumnWidth(column: Component, ratio: number): void {
  column.addAttributes({ width: `${formatPercentage(ratio)}%` });
}

export function getLayoutChildren(container: Component): Component[] {
  return container.components().filter((component: Component) => (
    component.is('mj-column')
    || (container.is('mj-section') && component.is('mj-group'))
  ));
}

export function distributeEqually(container: Component): void {
  const children = getLayoutChildren(container);
  if (!children.length) return;

  const width = 100 / children.length;
  children.forEach((component) => setColumnWidth(component, width));
}

export function fillAvailableWidth(container: Component): void {
  const children = getLayoutChildren(container);
  if (!children.length) return;

  const currentWidths = children.map((component) => {
    const width = Number.parseFloat(String(component.getAttributes().width ?? ''));
    return Number.isFinite(width) && width > 0 ? width : null;
  });

  if (currentWidths.some((width) => width === null)) {
    distributeEqually(container);
    return;
  }

  const normalized = normalizeRatios(currentWidths as number[]);
  children.forEach((component, index) => setColumnWidth(component, normalized[index]));
}

export function addPresetColumns(
  innerLayout: Component,
  droppedColumn: Component,
  count: number,
): void {
  const insertAt = droppedColumn.index() + 1;

  for (let index = 1; index < count; index += 1) {
    innerLayout.append(createColumnMarker(), { at: insertAt + index - 1 });
  }

  innerLayout.set('name', 'Inner Layout');
  distributeEqually(innerLayout);
}
