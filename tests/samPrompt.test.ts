import { buildSamPrompt, pickBestMask } from '../src/selection/samPrompt';

describe('buildSamPrompt', () => {
  it('scales points and encodes box corners with labels 2 and 3', () => {
    const result = buildSamPrompt(
      [
        { x: 100, y: 50, positive: true },
        { x: 250, y: 125, positive: false },
      ],
      { x1: 10, y1: 20, x2: 200, y2: 100 },
      500,
      250,
      [512, 1024],
    );

    expect(result.labels).toEqual([1, 0, 2, 3]);
    expect(result.coords).toHaveLength(8);
    expect(result.coords[0]).toBeCloseTo(100 * 2.048, 5);
    expect(result.coords[1]).toBeCloseTo(50 * 2.048, 5);
    expect(result.coords[2]).toBeCloseTo(250 * 2.048, 5);
    expect(result.coords[3]).toBeCloseTo(125 * 2.048, 5);
    expect(result.coords[4]).toBeCloseTo(10 * 2.048, 5);
    expect(result.coords[5]).toBeCloseTo(20 * 2.048, 5);
    expect(result.coords[6]).toBeCloseTo(200 * 2.048, 5);
    expect(result.coords[7]).toBeCloseTo(100 * 2.048, 5);
  });

  it('pickBestMask returns index of highest score', () => {
    expect(pickBestMask([0.4, 0.92, 0.7])).toBe(1);
    expect(pickBestMask([0.99, 0.1])).toBe(0);
    expect(pickBestMask([])).toBe(0);
  });
});
