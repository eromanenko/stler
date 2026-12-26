import { computeCameraFraming } from '../src/viewer/camera';

describe('computeCameraFraming', () => {
  it('frames a 28x30x10 model centered at half thickness', () => {
    const framing = computeCameraFraming(28, 30, 10);
    expect(framing.target).toEqual([0, 5, 0]);
    expect(framing.position).toEqual([34.5, 33, 43.5]);
    expect(framing.far).toBeGreaterThanOrEqual(2000);
    expect(framing.fadeDistance).toBeGreaterThanOrEqual(180);
  });

  it('clamps maxDim to 10 for tiny inputs', () => {
    const framing = computeCameraFraming(1, 1, 1);
    expect(framing.target).toEqual([0, 0.5, 0]);
    expect(framing.position).toEqual([11.5, 11, 14.5]);
    expect(framing.far).toBe(2000);
    expect(framing.fadeDistance).toBe(150);
  });
});
