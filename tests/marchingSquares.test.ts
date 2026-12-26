import { traceContours } from '../src/vector/marchingSquares';
import { signedArea } from '../src/vector/polygon';

function rectMask(w: number, h: number, x0: number, y0: number, x1: number, y1: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      mask[y * w + x] = 255;
    }
  }
  return mask;
}

describe('traceContours', () => {
  it('traces a single pixel in 3x3 as one ring with |area| = 0.5', () => {
    const mask = new Uint8Array(9);
    mask[4] = 255;
    const rings = traceContours(mask, 3, 3);
    expect(rings).toHaveLength(1);
    expect(Math.abs(signedArea(rings[0]))).toBeCloseTo(0.5, 6);
  });

  it('traces a 10x10 block in 12x12 with |area| = 99.5 and coords within [1, 11]', () => {
    const mask = rectMask(12, 12, 1, 1, 10, 10);
    const rings = traceContours(mask, 12, 12);
    expect(rings).toHaveLength(1);
    expect(Math.abs(signedArea(rings[0]))).toBeCloseTo(99.5, 2);
    for (const pt of rings[0]) {
      expect(pt.x).toBeGreaterThanOrEqual(1);
      expect(pt.x).toBeLessThanOrEqual(11);
      expect(pt.y).toBeGreaterThanOrEqual(1);
      expect(pt.y).toBeLessThanOrEqual(11);
    }
  });

  it('traces a block with a hole as two rings with opposite-sign areas', () => {
    const mask = rectMask(24, 24, 2, 2, 21, 21);
    for (let y = 9; y <= 14; y++) {
      for (let x = 9; x <= 14; x++) {
        mask[y * 24 + x] = 0;
      }
    }
    const rings = traceContours(mask, 24, 24);
    expect(rings).toHaveLength(2);
    const a0 = signedArea(rings[0]);
    const a1 = signedArea(rings[1]);
    expect(a0 * a1).toBeLessThan(0);
  });

  it('connects two diagonal pixels as a single 8-connected ring', () => {
    const mask = new Uint8Array(4 * 4);
    mask[1 * 4 + 1] = 255;
    mask[2 * 4 + 2] = 255;
    const rings = traceContours(mask, 4, 4);
    expect(rings).toHaveLength(1);
  });

  it('returns an empty array for an empty mask', () => {
    expect(traceContours(new Uint8Array(25), 5, 5)).toEqual([]);
  });

  it('traces a full w x h mask covering 0..w and 0..h', () => {
    const mask = new Uint8Array(8 * 6).fill(255);
    const rings = traceContours(mask, 8, 6);
    expect(rings).toHaveLength(1);
    const xs = rings[0].map((p) => p.x);
    const ys = rings[0].map((p) => p.y);
    expect(Math.min(...xs)).toBe(0);
    expect(Math.max(...xs)).toBe(8);
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(6);
  });
});
