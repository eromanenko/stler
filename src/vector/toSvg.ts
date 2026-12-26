import type { Ring } from './types';

export function formatSvgNum(value: number, precision = 2): string {
  const rounded = value.toFixed(precision);
  const trimmed = rounded.replace(/\.?0+$/, '');
  return trimmed === '-0' ? '0' : trimmed;
}

export function ringsToPathData(
  rings: Ring[],
  scale = 1,
  precision = 2,
  offsetX = 0,
  offsetY = 0,
): string {
  const parts: string[] = [];
  for (const ring of rings) {
    if (ring.length < 3) continue;
    let d = `M${formatSvgNum(ring[0].x * scale - offsetX, precision)} ${formatSvgNum(ring[0].y * scale - offsetY, precision)}`;
    for (let i = 1; i < ring.length; i++) {
      d += ` L${formatSvgNum(ring[i].x * scale - offsetX, precision)} ${formatSvgNum(ring[i].y * scale - offsetY, precision)}`;
    }
    d += ' Z';
    parts.push(d);
  }
  return parts.join(' ');
}

export function buildSvgDocument(pathData: string, width: number, height: number): string {
  const w = formatSvgNum(width, 2);
  const h = formatSvgNum(height, 2);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${pathData}" fill="#000000" fill-rule="evenodd"/></svg>`;
}
