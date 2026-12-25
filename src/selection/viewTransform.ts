export interface View {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface Point {
  x: number;
  y: number;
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
