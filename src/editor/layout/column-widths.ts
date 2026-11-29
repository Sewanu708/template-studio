/** Resolve MJML's percentage, pixel, and automatic column widths for a row. */
export function resolveColumnWidths(values: unknown[], rowWidth: number) {
  const widths = values.map((value) => {
    const match = String(value ?? '').trim().match(/^(\d*\.?\d+)(%|px)?$/);
    if (!match || Number(match[1]) <= 0) return 100 / values.length;
    const amount = Number(match[1]);
    return match[2] === '%' ? amount : amount * 100 / rowWidth;
  });
  const total = widths.reduce((sum, width) => sum + width, 0);
  const overflows = total > 100.000001;

  return {
    widths: overflows ? widths.map((width) => width * 100 / total) : widths,
    overflows,
  };
}

export function getColumnResizeBounds(left: number, right: number) {
  const minimum = Math.min(12, (left + right) / 2);
  return {
    min: Math.min(left, minimum),
    max: left + right - Math.min(right, minimum),
  };
}

export function resizeColumnPair(left: number, right: number, delta: number) {
  const { min, max } = getColumnResizeBounds(left, right);
  const nextLeft = Math.max(min, Math.min(max, left + delta));
  return [nextLeft, left + right - nextLeft];
}
