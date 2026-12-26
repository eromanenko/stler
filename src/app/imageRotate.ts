import type { LoadedImage } from '../state/store';
import { allocateImageId, computeProcessingSize } from './imageLoader';

export function normalizeAngleDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a === 0 ? 0 : a;
}

export function splitRotationAngle(totalDeg: number): { base90: number; fine: number } {
  const normalized = normalizeAngleDeg(totalDeg);
  let base90 = Math.round(normalized / 90) * 90;
  let fine = normalized - base90;
  if (fine > 45) {
    base90 += 90;
    fine -= 90;
  } else if (fine < -45) {
    base90 -= 90;
    fine += 90;
  }
  base90 = normalizeAngleDeg(base90);
  if (base90 === -180) base90 = 180;
  return {
    base90: base90 === 0 ? 0 : base90,
    fine: fine === 0 ? 0 : fine,
  };
}

export function computeRotatedSize(
  width: number,
  height: number,
  angleDeg: number,
): { width: number; height: number } {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const normalized = normalizeAngleDeg(angleDeg);
  const absAngle = Math.abs(normalized);
  if (absAngle === 0 || absAngle === 180) {
    return { width: w, height: h };
  }
  if (absAngle === 90) {
    return { width: h, height: w };
  }
  const rad = (normalized * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: Math.max(1, Math.round(w * cos + h * sin)),
    height: Math.max(1, Math.round(w * sin + h * cos)),
  };
}

export function rotateLoadedImage(source: LoadedImage, angleDeg: number): LoadedImage {
  const normalized = normalizeAngleDeg(angleDeg);
  if (normalized === 0) return source;

  const rotOrig = computeRotatedSize(source.originalWidth, source.originalHeight, normalized);
  const { width, height, scale } = computeProcessingSize(rotOrig.width, rotOrig.height);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  let imageData: ImageData;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const drawScale = source.scale > 0 ? scale / source.scale : 1;
    ctx.translate(width / 2, height / 2);
    ctx.rotate((normalized * Math.PI) / 180);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(source.canvas, -source.width / 2, -source.height / 2);
    imageData = ctx.getImageData(0, 0, width, height);
  } else {
    imageData = {
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
      colorSpace: 'srgb',
    } as ImageData;
  }

  return {
    id: allocateImageId(),
    name: source.name,
    originalWidth: rotOrig.width,
    originalHeight: rotOrig.height,
    width,
    height,
    scale,
    canvas,
    imageData,
  };
}
