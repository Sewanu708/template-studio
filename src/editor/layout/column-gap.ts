import type { Component } from 'grapesjs';

export const SECTION_COLUMN_GAP_FIELD = '__column-gap';
const SECTION_COLUMN_GAP_PROPERTY = 'builderColumnGap';
const COLUMN_BASE_PADDING_PROPERTY = 'builderBasePadding';

interface SpacingSides {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

export function getSectionColumnGapValue(section: Component): string {
  const storedGap = section.get(SECTION_COLUMN_GAP_PROPERTY);
  if (typeof storedGap === 'string' && storedGap) return storedGap;

  const columns = getDirectColumns(section);
  if (columns.length < 2) return '0px';

  const firstColumnSides = getColumnPaddingSides(columns[0]);
  const secondColumnSides = getColumnPaddingSides(columns[1]);
  const gap = parsePx(firstColumnSides.right) + parsePx(secondColumnSides.left);

  return `${formatPx(gap)}px`;
}

export function applySectionColumnGap(section: Component, nextGap: string): void {
  const columns = getDirectColumns(section);
  if (!columns.length) return;

  const gap = Math.max(0, parsePx(nextGap));
  const halfGap = gap / 2;
  const formattedGap = `${formatPx(gap)}px`;

  section.set(SECTION_COLUMN_GAP_PROPERTY, formattedGap);

  columns.forEach((column, index) => {
    const currentSides = getBaseColumnPadding(column);
    const isFirst = index === 0;
    const isLast = index === columns.length - 1;

    column.removeAttributes('padding');
    column.addAttributes({
      'padding-top': currentSides.top,
      'padding-right': isLast
        ? currentSides.right
        : addPaddingGap(currentSides.right, halfGap),
      'padding-bottom': currentSides.bottom,
      'padding-left': isFirst
        ? currentSides.left
        : addPaddingGap(currentSides.left, halfGap),
    });
  });

  section.view?.render();
  columns.forEach((column) => column.view?.render());
}

function getDirectColumns(section: Component): Component[] {
  return section.components().filter((child: Component) => child.is('mj-column'));
}

function getColumnPaddingSides(column: Component): SpacingSides {
  const attrs = column.getAttributes() as Record<string, string>;
  const shorthandSides = parseSpacingSides(attrs.padding || '0px');

  return {
    top: formatSpacingPart(attrs['padding-top'] ?? shorthandSides.top),
    right: formatSpacingPart(attrs['padding-right'] ?? shorthandSides.right),
    bottom: formatSpacingPart(attrs['padding-bottom'] ?? shorthandSides.bottom),
    left: formatSpacingPart(attrs['padding-left'] ?? shorthandSides.left),
  };
}

function getBaseColumnPadding(column: Component): SpacingSides {
  const stored = column.get(COLUMN_BASE_PADDING_PROPERTY) as SpacingSides | undefined;
  if (stored && stored.top && stored.right && stored.bottom && stored.left) return stored;

  const current = getColumnPaddingSides(column);
  column.set(COLUMN_BASE_PADDING_PROPERTY, current);
  return current;
}

function addPaddingGap(value: string, gap: number): string {
  const parsed = parsePx(value);
  const normalized = value.trim().toLowerCase();
  if (normalized.endsWith('px') || normalized === '0') {
    return `${formatPx(parsed + gap)}px`;
  }
  return value;
}

function parseSpacingSides(value: string): SpacingSides {
  const parts = value.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 1) {
    const side = formatSpacingPart(parts[0]);
    return { top: side, right: side, bottom: side, left: side };
  }

  if (parts.length === 2) {
    const vertical = formatSpacingPart(parts[0]);
    const horizontal = formatSpacingPart(parts[1]);
    return { top: vertical, right: horizontal, bottom: vertical, left: horizontal };
  }

  if (parts.length === 3) {
    const top = formatSpacingPart(parts[0]);
    const horizontal = formatSpacingPart(parts[1]);
    const bottom = formatSpacingPart(parts[2]);
    return { top, right: horizontal, bottom, left: horizontal };
  }

  if (parts.length >= 4) {
    return {
      top: formatSpacingPart(parts[0]),
      right: formatSpacingPart(parts[1]),
      bottom: formatSpacingPart(parts[2]),
      left: formatSpacingPart(parts[3]),
    };
  }

  return { top: '0px', right: '0px', bottom: '0px', left: '0px' };
}

function formatSpacingPart(value: string | undefined): string {
  const trimmed = String(value ?? '').trim();

  if (!trimmed || trimmed === '0') return '0px';
  if (/^-?\d*\.?\d+(px|%|em|rem)$/i.test(trimmed)) return trimmed;
  if (/^-?\d*\.?\d+$/.test(trimmed)) return `${trimmed}px`;
  return trimmed;
}

function parsePx(value: string): number {
  const parsed = Number.parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatPx(value: number): string {
  return Number(value.toFixed(2)).toString();
}
