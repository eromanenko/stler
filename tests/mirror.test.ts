import { extrudeSvg } from '../src/mesh/extrude';
import { checkGeometry } from '../src/mesh/meshChecks';
import { applyMirrors, mirrorRingAcrossAxis } from '../src/vector/mirror';
import type { Ring } from '../src/vector/types';
import { buildVectorFromControlRings } from '../src/vector/vectorize';

describe('mirror symmetry', () => {
  it('mirrors an asymmetric polygon vertically (left -> right and right -> left) into a watertight mesh', () => {
    const asym: Ring = [
      { x: 10, y: 10 },
      { x: 50, y: 10 },
      { x: 95, y: 50 },
      { x: 50, y: 90 },
      { x: 25, y: 90 },
    ];

    const leftMirrored = mirrorRingAcrossAxis(asym, 'x', 50, 'min');
    expect(leftMirrored).toHaveLength(1);
    const minXL = Math.min(...leftMirrored[0].map((p) => p.x));
    const maxXL = Math.max(...leftMirrored[0].map((p) => p.x));
    expect(minXL).toBeCloseTo(10, 4);
    expect(maxXL).toBeCloseTo(90, 4);
    expect(minXL + maxXL).toBeCloseTo(100, 4);

    const rightMirrored = mirrorRingAcrossAxis(asym, 'x', 50, 'max');
    expect(rightMirrored).toHaveLength(1);
    const minXR = Math.min(...rightMirrored[0].map((p) => p.x));
    const maxXR = Math.max(...rightMirrored[0].map((p) => p.x));
    expect(minXR).toBeCloseTo(5, 4);
    expect(maxXR).toBeCloseTo(95, 4);
    expect(minXR + maxXR).toBeCloseTo(100, 4);

    const vector = buildVectorFromControlRings([asym], 100, 100, 0, 1, null, {
      verticalX: 50,
      verticalSide: 'left',
      horizontalY: null,
      horizontalSide: 'top',
    });
    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 6,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });

  it('mirrors an asymmetric polygon horizontally (top -> bottom and bottom -> top)', () => {
    const asym: Ring = [
      { x: 10, y: 12 },
      { x: 80, y: 12 },
      { x: 80, y: 50 },
      { x: 60, y: 98 },
      { x: 10, y: 50 },
    ];

    const topMirrored = mirrorRingAcrossAxis(asym, 'y', 50, 'min');
    expect(topMirrored).toHaveLength(1);
    const minYT = Math.min(...topMirrored[0].map((p) => p.y));
    const maxYT = Math.max(...topMirrored[0].map((p) => p.y));
    expect(minYT + maxYT).toBeCloseTo(100, 4);
    expect(minYT).toBeCloseTo(12, 4);
    expect(maxYT).toBeCloseTo(88, 4);

    const bottomMirrored = mirrorRingAcrossAxis(asym, 'y', 50, 'max');
    expect(bottomMirrored).toHaveLength(1);
    const minYB = Math.min(...bottomMirrored[0].map((p) => p.y));
    const maxYB = Math.max(...bottomMirrored[0].map((p) => p.y));
    expect(minYB + maxYB).toBeCloseTo(100, 4);
    expect(minYB).toBeCloseTo(2, 4);
    expect(maxYB).toBeCloseTo(98, 4);
  });

  it('duplicates detached rings fully on the kept side and drops rings fully on the discarded side', () => {
    const leftEye: Ring = [
      { x: 20, y: 20 },
      { x: 30, y: 20 },
      { x: 30, y: 30 },
      { x: 20, y: 30 },
    ];

    const duplicated = mirrorRingAcrossAxis(leftEye, 'x', 50, 'min');
    expect(duplicated).toHaveLength(2);
    const xs = duplicated.flatMap((r) => r.map((p) => p.x));
    expect(Math.min(...xs)).toBeCloseTo(20, 4);
    expect(Math.max(...xs)).toBeCloseTo(80, 4);

    expect(mirrorRingAcrossAxis(leftEye, 'x', 50, 'max')).toEqual([]);
  });

  it('mirrors a C-shape across its open side into a watertight O-ring with a hole', () => {
    const cShape: Ring = [
      { x: 60, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 90 },
      { x: 60, y: 90 },
      { x: 60, y: 75 },
      { x: 25, y: 75 },
      { x: 25, y: 25 },
      { x: 60, y: 25 },
    ];

    const mirrored = applyMirrors([cShape], {
      verticalX: 50,
      verticalSide: 'left',
      horizontalY: null,
      horizontalSide: 'top',
    });
    expect(mirrored).toHaveLength(2);

    const vector = buildVectorFromControlRings([cShape], 100, 100, 0, 1, null, {
      verticalX: 50,
      verticalSide: 'left',
      horizontalY: null,
      horizontalSide: 'top',
    });
    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 40,
      sizeAxis: 'height',
      thicknessMm: 5,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });

  it('combines vertical + horizontal 4-way symmetry with flatBaseY into a watertight mesh', () => {
    const blob: Ring = [
      { x: 15, y: 15 },
      { x: 55, y: 15 },
      { x: 92, y: 55 },
      { x: 60, y: 88 },
      { x: 12, y: 65 },
    ];

    const vector = buildVectorFromControlRings([blob], 100, 100, 1, 1, 78, {
      verticalX: 50,
      verticalSide: 'left',
      horizontalY: 50,
      horizontalSide: 'top',
    });
    expect(vector.rings).toHaveLength(1);
    const maxY = Math.max(...vector.rings[0].map((p) => p.y));
    expect(maxY).toBeCloseTo(78, 4);

    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 30,
      sizeAxis: 'width',
      thicknessMm: 8,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });
});
