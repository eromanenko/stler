import {
  findNearestEdge,
  findNearestVertex,
  insertVertex,
  moveVertex,
  removeVertex,
} from '../src/vector/editRings';
import type { Ring } from '../src/vector/types';

describe('editRings', () => {
  const square: Ring = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('findNearestVertex hits closest vertex within maxDist and returns null beyond', () => {
    const hit = findNearestVertex([square], { x: 9.2, y: 0.4 }, 2);
    expect(hit).not.toBeNull();
    expect(hit!.ringIndex).toBe(0);
    expect(hit!.pointIndex).toBe(1);

    expect(findNearestVertex([square], { x: 5, y: 5 }, 2)).toBeNull();
  });

  it('findNearestEdge projects onto edges including the wrap-around closing edge', () => {
    const topHit = findNearestEdge([square], { x: 5, y: 0.5 }, 2);
    expect(topHit).not.toBeNull();
    expect(topHit!.insertIndex).toBe(1);
    expect(topHit!.point.x).toBeCloseTo(5, 6);
    expect(topHit!.point.y).toBeCloseTo(0, 6);

    const closingHit = findNearestEdge([square], { x: 0.4, y: 5 }, 2);
    expect(closingHit).not.toBeNull();
    expect(closingHit!.insertIndex).toBe(4);
    expect(closingHit!.point.x).toBeCloseTo(0, 6);
    expect(closingHit!.point.y).toBeCloseTo(5, 6);
  });

  it('moveVertex, insertVertex, and removeVertex are immutable and preserve min 3 points', () => {
    const moved = moveVertex([square], 0, 1, { x: 12, y: 3 });
    expect(square[1]).toEqual({ x: 10, y: 0 });
    expect(moved[0][1]).toEqual({ x: 12, y: 3 });

    const inserted = insertVertex([square], 0, 1, { x: 5, y: 0 });
    expect(square).toHaveLength(4);
    expect(inserted[0]).toHaveLength(5);
    expect(inserted[0][1]).toEqual({ x: 5, y: 0 });

    const removed = removeVertex([square], 0, 2);
    expect(square).toHaveLength(4);
    expect(removed[0]).toHaveLength(3);

    // Cannot remove below 3 points
    const kept = removeVertex(removed, 0, 0);
    expect(kept[0]).toHaveLength(3);
  });
});
