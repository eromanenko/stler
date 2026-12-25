import { addPoint, normalizeBox, setBox, startSession } from '../src/selection/session';

describe('session helpers', () => {
  it('normalizeBox swaps corners so x1<=x2 and y1<=y2', () => {
    expect(normalizeBox({ x: 80, y: 90 }, { x: 10, y: 20 })).toEqual({
      x1: 10,
      y1: 20,
      x2: 80,
      y2: 90,
    });
  });

  it('addPoint and setBox are immutable and copy baseMask', () => {
    const base = new Uint8Array([255, 0]);
    const s0 = startSession('new', base);
    base[0] = 0;
    expect(Array.from(s0.baseMask!)).toEqual([255, 0]);

    const s1 = addPoint(s0, { x: 5, y: 10, positive: true });
    expect(s0.points).toHaveLength(0);
    expect(s1.points).toEqual([{ x: 5, y: 10, positive: true }]);

    const s2 = setBox(s1, { x1: 1, y1: 2, x2: 3, y2: 4 });
    expect(s1.box).toBeNull();
    expect(s2.box).toEqual({ x1: 1, y1: 2, x2: 3, y2: 4 });
  });
});
