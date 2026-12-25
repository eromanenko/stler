export type RgbColor = readonly [number, number, number];

export function maskToRgba(
  mask: Uint8Array,
  width: number,
  height: number,
  color: RgbColor,
  alpha = 110,
): Uint8ClampedArray {
  const pixelCount = Math.min(mask.length, width * height);
  const rgba = new Uint8ClampedArray(width * height * 4);
  const [r, g, b] = color;

  for (let i = 0; i < pixelCount; i++) {
    if (mask[i] !== 0) {
      const idx = i * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = alpha;
    }
  }

  return rgba;
}
