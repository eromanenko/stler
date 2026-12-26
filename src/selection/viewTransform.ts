export interface View {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ScrollbarState {
  visible: boolean;
  thumbRatio: number;
  posRatio: number;
  span: number;
}

export function fitView(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
  padding = 24,
): View {
  if (imgW <= 0 || imgH <= 0 || viewW <= 0 || viewH <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0 };
  }
  const availW = Math.max(1, viewW - padding * 2);
  const availH = Math.max(1, viewH - padding * 2);
  const scale = Math.min(availW / imgW, availH / imgH);
  const offsetX = (viewW - imgW * scale) / 2;
  const offsetY = (viewH - imgH * scale) / 2;
  return { scale, offsetX, offsetY };
}

export function fitBounds(
  bounds: Bounds,
  viewW: number,
  viewH: number,
  padding = 48,
  min = 0.05,
  max = 32,
): View {
  const bw = bounds.maxX - bounds.minX;
  const bh = bounds.maxY - bounds.minY;
  if (bw <= 0 || bh <= 0 || viewW <= 0 || viewH <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0 };
  }
  const availW = Math.max(1, viewW - padding * 2);
  const availH = Math.max(1, viewH - padding * 2);
  const scale = Math.min(max, Math.max(min, Math.min(availW / bw, availH / bh)));
  return {
    scale,
    offsetX: (viewW - bw * scale) / 2 - bounds.minX * scale,
    offsetY: (viewH - bh * scale) / 2 - bounds.minY * scale,
  };
}

export function computeBoundsFromRings(
  rings: readonly (readonly Point[])[],
): Bounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const ring of rings) {
    for (const pt of ring) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

export function computeBoundsFromMask(mask: Uint8Array, w: number, h: number): Bounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (mask[row + x] !== 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX: maxX + 1, maxY: maxY + 1 };
}

export function computeScrollbar(
  imgSize: number,
  viewSize: number,
  offset: number,
  scale: number,
): ScrollbarState {
  if (imgSize <= 0 || viewSize <= 0) {
    return { visible: false, thumbRatio: 1, posRatio: 0, span: 0 };
  }
  const min = Math.min(0, offset);
  const max = Math.max(viewSize, offset + imgSize * scale);
  const span = max - min;
  const visible = span > viewSize + 1;
  const thumbRatio = Math.min(1, Math.max(0.08, viewSize / span));
  const posRatio = span > viewSize ? Math.min(1 - thumbRatio, Math.max(0, -min / span)) : 0;
  return { visible, thumbRatio, posRatio, span };
}

export function zoomAt(
  view: View,
  factor: number,
  screenX: number,
  screenY: number,
  min = 0.05,
  max = 32,
): View {
  const nextScale = Math.min(max, Math.max(min, view.scale * factor));
  const imgX = (screenX - view.offsetX) / view.scale;
  const imgY = (screenY - view.offsetY) / view.scale;
  return {
    scale: nextScale,
    offsetX: screenX - imgX * nextScale,
    offsetY: screenY - imgY * nextScale,
  };
}

export function pan(view: View, dx: number, dy: number): View {
  return {
    scale: view.scale,
    offsetX: view.offsetX + dx,
    offsetY: view.offsetY + dy,
  };
}

export function screenToImage(view: View, x: number, y: number): Point {
  return {
    x: (x - view.offsetX) / view.scale,
    y: (y - view.offsetY) / view.scale,
  };
}

export function imageToScreen(view: View, x: number, y: number): Point {
  return {
    x: x * view.scale + view.offsetX,
    y: y * view.scale + view.offsetY,
  };
}
