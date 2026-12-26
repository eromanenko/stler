import type { Ring } from './types';

function formatNum(value: number, precision: number): string {
  const rounded = value.toFixed(precision);
  const trimmed = rounded.replace(/\.?0+$/, '');
  return trimmed === '-0' ? '0' : trimmed;
}

export function ringsToPathData(rings: Ring[], scale = 1, precision = 2): string {
  const parts: string[] = [];
  for (const ring of rings) {
    if (ring.length < 3) continue;
    let d = `M${formatNum(ring[0].x * scale, precision)} ${formatNum(ring[0].y * scale, precision)}`;
    for (let i = 1; i < ring.length; i++) {
      d += ` L${formatNum(ring[i].x * scale, precision)} ${formatNum(ring[i].y * scale, precision)}`;
    }
    d += ' Z';
    parts.push(d);
  }
  return parts.join(' ');
}

export function buildSvgDocument(pathData: string, width: number, height: number): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path d="${pathData}" fill="#000000" fill-rule="evenodd"/></svg>`;
}
