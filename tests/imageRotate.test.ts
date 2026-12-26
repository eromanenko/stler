import { allocateImageId } from '../src/app/imageLoader';
import {
  computeRotatedSize,
  normalizeAngleDeg,
  rotateLoadedImage,
  splitRotationAngle,
} from '../src/app/imageRotate';
import type { LoadedImage } from '../src/state/store';

describe('imageRotate', () => {
  it('normalizes angles into (-180, 180]', () => {
    expect(normalizeAngleDeg(0)).toBe(0);
    expect(normalizeAngleDeg(-0)).toBe(0);
    expect(normalizeAngleDeg(90)).toBe(90);
    expect(normalizeAngleDeg(180)).toBe(180);
    expect(normalizeAngleDeg(-180)).toBe(180);
    expect(normalizeAngleDeg(270)).toBe(-90);
    expect(normalizeAngleDeg(-270)).toBe(90);
    expect(normalizeAngleDeg(360)).toBe(0);
  });

  it('splits total rotation angle into nearest 90° base and fine tilt in [-45, 45]', () => {
    expect(splitRotationAngle(0)).toEqual({ base90: 0, fine: 0 });
    expect(splitRotationAngle(90)).toEqual({ base90: 90, fine: 0 });
    expect(splitRotationAngle(95)).toEqual({ base90: 90, fine: 5 });
    expect(splitRotationAngle(-100)).toEqual({ base90: -90, fine: -10 });
    expect(splitRotationAngle(180)).toEqual({ base90: 180, fine: 0 });
    expect(splitRotationAngle(-180)).toEqual({ base90: 180, fine: 0 });
  });

  it('computes rotated bounding sizes accurately', () => {
    expect(computeRotatedSize(400, 200, 0)).toEqual({ width: 400, height: 200 });
    expect(computeRotatedSize(400, 200, 180)).toEqual({ width: 400, height: 200 });
    expect(computeRotatedSize(400, 200, 90)).toEqual({ width: 200, height: 400 });
    expect(computeRotatedSize(400, 200, -90)).toEqual({ width: 200, height: 400 });

    const diag = computeRotatedSize(100, 100, 45);
    expect(diag.width).toBe(141);
    expect(diag.height).toBe(141);
  });

  it('returns the original image reference at 0° and swaps dimensions at 90° with a new id', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 200;
    const source: LoadedImage = {
      id: allocateImageId(),
      name: 'card',
      originalWidth: 400,
      originalHeight: 200,
      width: 400,
      height: 200,
      scale: 1,
      canvas,
      imageData: {
        width: 400,
        height: 200,
        data: new Uint8ClampedArray(400 * 200 * 4),
      } as ImageData,
    };

    expect(rotateLoadedImage(source, 0)).toBe(source);
    expect(rotateLoadedImage(source, 360)).toBe(source);

    const rotated = rotateLoadedImage(source, 90);
    expect(rotated.id).not.toBe(source.id);
    expect(rotated.originalWidth).toBe(200);
    expect(rotated.originalHeight).toBe(400);
    expect(rotated.width).toBe(200);
    expect(rotated.height).toBe(400);
    expect(rotated.name).toBe('card');
  });
});
