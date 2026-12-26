import { maskToRgba, writeMaskToRgba } from '../src/selection/maskOverlay';

describe('maskOverlay', () => {
  it('maps selected pixels to color + alpha and unselected pixels to transparent', () => {
    const mask = new Uint8Array([255, 0, 0, 255]);
    const rgba = maskToRgba(mask, 2, 2, [10, 20, 30], 110);

    expect(Array.from(rgba)).toEqual([
      10, 20, 30, 110,
      0, 0, 0, 0,
      0, 0, 0, 0,
      10, 20, 30, 110,
    ]);
  });

  it('writeMaskToRgba clears previous buffer contents for unselected pixels', () => {
    const out = new Uint8ClampedArray(16).fill(200);
    const mask = new Uint8Array([0, 255, 0, 0]);
    writeMaskToRgba(mask, 2, 2, [1, 2, 3], out, 99);

    expect(Array.from(out)).toEqual([
      0, 0, 0, 0,
      1, 2, 3, 99,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]);
  });
});
