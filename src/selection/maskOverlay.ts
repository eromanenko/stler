export type RgbColor = readonly [number, number, number];

export function writeMaskToRgba(
  mask: Uint8Array,
  width: number,
  height: number,
  color: RgbColor,
  out: Uint8ClampedArray,
  alpha = 110,
): void {
  const totalPixels = width * height;
  const pixelCount = Math.min(mask.length, totalPixels);
  const [r, g, b] = color;

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    if (mask[i] !== 0) {
      out[idx] = r;
      out[idx + 1] = g;
      out[idx + 2] = b;
      out[idx + 3] = alpha;
    } else {
      out[idx] = 0;
      out[idx + 1] = 0;
      out[idx + 2] = 0;
      out[idx + 3] = 0;
    }
  }

  for (let i = pixelCount; i < totalPixels; i++) {
    const idx = i * 4;
    out[idx] = 0;
    out[idx + 1] = 0;
    out[idx + 2] = 0;
    out[idx + 3] = 0;
  }
}

export function maskToRgba(
  mask: Uint8Array,
  width: number,
  height: number,
  color: RgbColor,
  alpha = 110,
): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  writeMaskToRgba(mask, width, height, color, rgba, alpha);
  return rgba;
}
