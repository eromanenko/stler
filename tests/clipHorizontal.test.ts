import { extrudeSvg } from '../src/mesh/extrude';
import { checkGeometry } from '../src/mesh/meshChecks';
import { clipRingBelowY, clipRingsBelowY } from '../src/vector/clipHorizontal';
import type { Ring } from '../src/vector/types';
import { buildVectorFromControlRings } from '../src/vector/vectorize';

describe('clipHorizontal', () => {
  it('clips a square at midpoint into a rectangle with an exact flat bottom', () => {
    const square: Ring = [
      { x: 10, y: 10 },
      { x: 50, y: 10 },
      { x: 50, y: 50 },
      { x: 10, y: 50 },
    ];

    const clipped = clipRingBelowY(square, 30);
    expect(clipped).toHaveLength(1);
    const maxY = Math.max(...clipped[0].map((p) => p.y));
    const minY = Math.min(...clipped[0].map((p) => p.y));
    expect(minY).toBeCloseTo(10, 4);
    expect(maxY).toBeCloseTo(30, 4);
    expect(clipped[0].filter((p) => Math.abs(p.y - 30) < 1e-4)).toHaveLength(2);
  });

  it('leaves polygons entirely above cutY unchanged and drops polygons entirely below', () => {
    const tri: Ring = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 10, y: 20 },
    ];

    expect(clipRingBelowY(tri, 50)).toEqual( [tri] );
    expect(clipRingBelowY(tri, -5)).toEqual([]);
  });

  it('clips a concave two-legged meeple shape across both feet into one watertight mesh', () => {
    const meeple: Ring = [
      { x: 40, y: 10 },
      { x: 60, y: 10 },
      { x: 65, y: 30 },
      { x: 85, y: 40 },
      { x: 75, y: 55 },
      { x: 65, y: 50 },
      { x: 78, y: 90 },
      { x: 58, y: 95 },
      { x: 50, y: 70 },
      { x: 42, y: 95 },
      { x: 22, y: 90 },
      { x: 35, y: 50 },
      { x: 25, y: 55 },
      { x: 15, y: 40 },
      { x: 35, y: 30 },
    ];

    const vector = buildVectorFromControlRings([meeple], 100, 100, 2, 1, 82);
    expect(vector.rings).toHaveLength(1);

    const maxY = Math.max(...vector.rings[0].map((p) => p.y));
    expect(maxY).toBeCloseTo(82, 4);
    const flatVertices = vector.rings[0].filter((p) => Math.abs(p.y - 82) < 1e-4);
    expect(flatVertices.length).toBeGreaterThanOrEqual(4);

    // Ensure the arch between the legs stays intact above the cut line
    expect(vector.rings[0].some((p) => p.y < 75 && p.x > 42 && p.x < 58)).toBe(true);

    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 8,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });

  it('splits a U-shape cleanly into two disjoint watertight polygons when the bottom bridge is removed', () => {
    const uShape: Ring = [
      { x: 10, y: 10 },
      { x: 25, y: 10 },
      { x: 25, y: 60 },
      { x: 55, y: 60 },
      { x: 55, y: 10 },
      { x: 70, y: 10 },
      { x: 70, y: 80 },
      { x: 10, y: 80 },
    ];

    const clipped = clipRingsBelowY([uShape], 50);
    expect(clipped).toHaveLength(2);

    const vector = buildVectorFromControlRings([uShape], 100, 100, 0, 1, 50);
    expect(vector.stats.contours).toBe(2);

    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 20,
      sizeAxis: 'height',
      thicknessMm: 4,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });

  it('handles a vertex lying exactly on cutY without NaNs or errors', () => {
    const diamond: Ring = [
      { x: 50, y: 10 },
      { x: 80, y: 40 },
      { x: 50, y: 70 },
      { x: 20, y: 40 },
    ];

    const clipped = clipRingBelowY(diamond, 40);
    expect(clipped).toHaveLength(1);
    for (const pt of clipped[0]) {
      expect(Number.isFinite(pt.x)).toBe(true);
      expect(Number.isFinite(pt.y)).toBe(true);
      expect(pt.y).toBeLessThanOrEqual(40 + 1e-4);
    }
  });

  it('keeps bottom base strictly flat even with Chaikin smoothing enabled', () => {
    const roundedRect: Ring = [
      { x: 10, y: 10 },
      { x: 90, y: 10 },
      { x: 90, y: 90 },
      { x: 10, y: 90 },
    ];

    const vector = buildVectorFromControlRings([roundedRect], 100, 100, 3, 1, 70);
    expect(vector.rings).toHaveLength(1);
    const maxY = Math.max(...vector.rings[0].map((p) => p.y));
    expect(maxY).toBeCloseTo(70, 5);
    expect(vector.rings[0].every((p) => p.y <= 70 + 1e-4)).toBe(true);
    expect(vector.height).toBeCloseTo(60, 1);
  });
});
