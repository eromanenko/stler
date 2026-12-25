import { maskToRgba } from '../src/selection/maskOverlay';

describe('maskToRgba', () => {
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
});
