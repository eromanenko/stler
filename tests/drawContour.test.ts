import { extrudeSvg } from '../src/mesh/extrude';
import { checkGeometry } from '../src/mesh/meshChecks';
import {
  cleanDraftRing,
  commitDrawnRing,
  isDuplicateLastPoint,
  isNearClosePoint,
} from '../src/vector/drawContour';
import type { Ring } from '../src/vector/types';
import { buildVectorFromControlRings } from '../src/vector/vectorize';

describe('drawContour', () => {
  it('detects closing snap only when 3+ points exist', () => {
    const p2 = [
      { x: 10, y: 10 },
      { x: 50, y: 10 },
    ];
    expect(isNearClosePoint(p2, { x: 10, y: 10 }, 12)).toBe(false);

    const p3 = [...p2, { x: 50, y: 50 }];
    expect(isNearClosePoint(p3, { x: 15, y: 14 }, 12)).toBe(true);
    expect(isNearClosePoint(p3, { x: 30, y: 30 }, 12)).toBe(false);
  });

  it('detects duplicate last points within threshold', () => {
    const pts = [{ x: 10, y: 10 }];
    expect(isDuplicateLastPoint(pts, { x: 11, y: 11 }, 2)).toBe(true);
    expect(isDuplicateLastPoint(pts, { x: 20, y: 20 }, 2)).toBe(false);
    expect(isDuplicateLastPoint([], { x: 10, y: 10 }, 2)).toBe(false);
  });

  it('cleans duplicate vertices and rejects degenerate or collinear rings', () => {
    expect(
      cleanDraftRing([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ]),
    ).toBeNull();

    expect(
      cleanDraftRing([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 20, y: 0 },
      ]),
    ).toBeNull();

    const cleaned = cleanDraftRing([
      { x: 10, y: 10 },
      { x: 10, y: 10 },
      { x: 50, y: 10 },
      { x: 50, y: 50 },
      { x: 10, y: 50 },
      { x: 10, y: 10 },
    ]);
    expect(cleaned).toHaveLength(4);
  });

  it('adds a drawn hole inside an outer contour into a watertight STL mesh and replaces cleanly', () => {
    const outer: Ring = [
      { x: 10, y: 10 },
      { x: 90, y: 10 },
      { x: 90, y: 90 },
      { x: 10, y: 90 },
    ];
    const hole: Ring = [
      { x: 35, y: 35 },
      { x: 65, y: 35 },
      { x: 65, y: 65 },
      { x: 35, y: 65 },
    ];

    const withHole = commitDrawnRing([outer], hole, 'add');
    expect(withHole).toHaveLength(2);

    const vector = buildVectorFromControlRings(withHole, 100, 100, 0, 1);
    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 5,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();

    const replaced = commitDrawnRing(withHole, hole, 'replace');
    expect(replaced).toHaveLength(1);
    expect(replaced[0]).toEqual(hole);
  });
});
