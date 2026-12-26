import type { LoadedImage } from '../state/store';

export const MAX_PROCESSING_SIDE = 1024;
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
const ACCEPTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
let nextImageId = 1;

export function allocateImageId(): number {
  return nextImageId++;
}

export interface ProcessingSize {
  width: number;
  height: number;
  scale: number;
}

export function computeProcessingSize(
  w: number,
  h: number,
  maxSide: number = MAX_PROCESSING_SIDE,
): ProcessingSize {
  if (w <= 0 || h <= 0) {
    return { width: 1, height: 1, scale: 1 };
  }
  const longest = Math.max(w, h);
  if (longest <= maxSide) {
    return {
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
      scale: 1,
    };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    scale,
  };
}

export function isAcceptedFile(file: { type: string; name: string }): boolean {
  const mime = file.type.trim().toLowerCase();
  if (mime) {
    return (ACCEPTED_TYPES as readonly string[]).includes(mime);
  }
  const lowerName = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function stripExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot > 0 ? filename.slice(0, dot) : filename || 'image';
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!isAcceptedFile(file)) {
    throw new Error('Unsupported file type');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Could not decode image');
  }

  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const { width, height, scale } = computeProcessingSize(originalWidth, originalHeight);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not decode image');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);

    return {
      id: allocateImageId(),
      name: stripExtension(file.name),
      originalWidth,
      originalHeight,
      width,
      height,
      scale,
      canvas,
      imageData,
    };
  } finally {
    bitmap.close();
  }
}
