import { geometryToBinaryStl } from '../src/mesh/exportStl';
import { extrudeSvg } from '../src/mesh/extrude';
import { checkGeometry } from '../src/mesh/meshChecks';
import { svgToShapes } from '../src/mesh/svgToShapes';

const SQUARE_WITH_HOLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
  <path d="M5 5 L55 5 L55 55 L5 55 Z M25 25 L35 25 L35 35 L25 35 Z" fill="#000000" fill-rule="evenodd"/>
</svg>`;

const RECT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80">
  <path d="M10 10 L110 10 L110 60 L10 60 Z" fill="#000000"/>
</svg>`;

const EMPTY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">
  <path d="" fill="#000000"/>
</svg>`;

describe('mesh pipeline (SVG -> STL)', () => {
  it('parses a square with a hole into 1 shape with 1 hole', () => {
    const shapes = svgToShapes(SQUARE_WITH_HOLE_SVG);
    expect(shapes).toHaveLength(1);
    expect(shapes[0].holes).toHaveLength(1);
  });

  it('extrudes a square with a hole as a watertight mesh centered on XY with base at Z=0', () => {
    const result = extrudeSvg(SQUARE_WITH_HOLE_SVG, {
      sizeMm: 40,
      sizeAxis: 'height',
      thicknessMm: 8,
    });
    const report = checkGeometry(result.geometry);
    const box = result.geometry.boundingBox!;

    expect(report.hasNaN).toBe(false);
    expect(report.openEdges).toBe(0);
    expect(report.nonManifoldEdges).toBe(0);
    expect(report.watertight).toBe(true);
    expect(report.valid).toBe(true);

    expect(report.bbox.x).toBeCloseTo(40, 2);
    expect(report.bbox.y).toBeCloseTo(40, 2);
    expect(report.bbox.z).toBeCloseTo(8, 2);

    expect(box.min.x).toBeCloseTo(-20, 2);
    expect(box.max.x).toBeCloseTo(20, 2);
    expect(box.min.y).toBeCloseTo(-20, 2);
    expect(box.max.y).toBeCloseTo(20, 2);
    expect(box.min.z).toBeCloseTo(0, 2);
    expect(box.max.z).toBeCloseTo(8, 2);

    result.geometry.dispose();
  });

  it('preserves aspect ratio for a rectangular SVG scaled by height', () => {
    const result = extrudeSvg(RECT_SVG, {
      sizeMm: 20,
      sizeAxis: 'height',
      thicknessMm: 5,
    });

    expect(result.widthMm).toBeCloseTo(40, 2);
    expect(result.heightMm).toBeCloseTo(20, 2);
    expect(result.thicknessMm).toBeCloseTo(5, 2);

    result.geometry.dispose();
  });

  it('exports valid binary STL with matching byteLength and triangle header count', () => {
    const result = extrudeSvg(SQUARE_WITH_HOLE_SVG, {
      sizeMm: 30,
      sizeAxis: 'width',
      thicknessMm: 6,
    });

    const stl = geometryToBinaryStl(result.geometry);
    expect(stl.byteLength).toBe(84 + result.triangleCount * 50);
    expect(stl.getUint32(80, true)).toBe(result.triangleCount);

    result.geometry.dispose();
  });

  it('throws on an empty SVG', () => {
    expect(() =>
      extrudeSvg(EMPTY_SVG, {
        sizeMm: 30,
        sizeAxis: 'height',
        thicknessMm: 5,
      }),
    ).toThrow();
  });

  it('extrudes beveled edges as a watertight mesh preserving exact total thickness', () => {
    const flat = extrudeSvg(SQUARE_WITH_HOLE_SVG, {
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 8,
      bevelMm: 0,
    });
    const beveled = extrudeSvg(SQUARE_WITH_HOLE_SVG, {
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 8,
      bevelMm: 0.6,
    });
    const report = checkGeometry(beveled.geometry);
    const box = beveled.geometry.boundingBox!;

    expect(report.hasNaN).toBe(false);
    expect(report.watertight).toBe(true);
    expect(report.valid).toBe(true);
    expect(beveled.triangleCount).toBeGreaterThan(flat.triangleCount);
    expect(box.min.z).toBeCloseTo(0, 2);
    expect(box.max.z).toBeCloseTo(8, 2);
    expect(beveled.thicknessMm).toBeCloseTo(8, 2);

    flat.geometry.dispose();
    beveled.geometry.dispose();
  });

  it('clamps oversized bevelMm safely and keeps the mesh watertight at exact thickness', () => {
    const result = extrudeSvg(RECT_SVG, {
      sizeMm: 22,
      sizeAxis: 'height',
      thicknessMm: 4,
      bevelMm: 10,
    });
    const report = checkGeometry(result.geometry);

    expect(report.hasNaN).toBe(false);
    expect(report.watertight).toBe(true);
    expect(report.valid).toBe(true);
    expect(result.thicknessMm).toBeCloseTo(4, 2);

    result.geometry.dispose();
  });
});
