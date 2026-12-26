import { simplifyClosed } from '../src/vector/simplify';
import type { Ring } from '../src/vector/types';

describe('simplifyClosed', () => {
  it('removes collinear midpoints of a square', () => {
    const square: Ring = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 10, y: 10 },
      { x: 5, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 5 },
    ];
    const simplified = simplifyClosed(square, 0.5);
    expect(simplified).toHaveLength(4);
  });

  it('simplifies a jittered square to 4-6 points at epsilon 1', () => {
    const ring: Ring = [];
    for (let i = 0; i < 10; i++) {
      ring.push({ x: i * 10, y: i % 2 === 0 ? 0.3 : -0.3 });
    }
    for (let i = 0; i < 10; i++) {
      ring.push({ x: 100 + (i % 2 === 0 ? -0.3 : 0.3), y: i * 10 });
    }
    for (let i = 0; i < 10; i++) {
      ring.push({ x: 100 - i * 10, y: 100 + (i % 2 === 0 ? 0.3 : -0.3) });
    }
    for (let i = 0; i < 10; i++) {
      ring.push({ x: i % 2 === 0 ? 0.3 : -0.3, y: 100 - i * 10 });
    }
    const simplified = simplifyClosed(ring, 1);
    expect(simplified.length).toBeGreaterThanOrEqual(4);
    expect(simplified.length).toBeLessThanOrEqual(6);
  });

  it('returns an equal copy when epsilon is 0', () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 5 },
    ];
    const copy = simplifyClosed(ring, 0);
    expect(copy).toEqual(ring);
    expect(copy).not.toBe(ring);
  });
});
