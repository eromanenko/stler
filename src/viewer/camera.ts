export interface CameraFraming {
  position: [number, number, number];
  target: [number, number, number];
  far: number;
  fadeDistance: number;
}

export function computeCameraFraming(
  widthMm: number,
  heightMm: number,
  thicknessMm: number,
): CameraFraming {
  const maxDim = Math.max(widthMm, heightMm, thicknessMm, 10);
  return {
    position: [maxDim * 1.15, maxDim * 1.1, maxDim * 1.45],
    target: [0, thicknessMm / 2, 0],
    far: Math.max(2000, maxDim * 40),
    fadeDistance: Math.max(150, maxDim * 6),
  };
}
