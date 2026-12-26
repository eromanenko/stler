import { extrudeSvg } from '../src/mesh/extrude';
import { checkGeometry } from '../src/mesh/meshChecks';
import { isSvgFile, parseSvgToRings } from '../src/vector/parseSvg';
import { buildVectorFromControlRings } from '../src/vector/vectorize';

describe('parseSvg', () => {
  it('recognizes SVG files by MIME type or extension', () => {
    expect(isSvgFile({ type: 'image/svg+xml', name: 'token.bin' })).toBe(true);
    expect(isSvgFile({ type: '', name: 'MEEPLE.SVG' })).toBe(true);
    expect(isSvgFile({ type: 'image/png', name: 'meeple.png' })).toBe(false);
    expect(isSvgFile({ type: '', name: 'meeple.jpg' })).toBe(false);
  });

  it('normalizes a simple path SVG into padded positive coordinates while preserving aspect ratio', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">
      <path d="M20 10 L180 10 L180 90 L20 90 Z" fill="#000"/>
    </svg>`;

    const parsed = parseSvgToRings(svg);
    expect(parsed.rings).toHaveLength(1);
    expect(parsed.originalWidth).toBe(160);
    expect(parsed.originalHeight).toBe(80);
    expect(parsed.scale).toBeCloseTo(720 / 160, 4);
    expect(parsed.width).toBe(720 + 96);
    expect(parsed.height).toBe(360 + 96);

    for (const pt of parsed.rings[0]) {
      expect(pt.x).toBeGreaterThanOrEqual(48 - 1e-4);
      expect(pt.y).toBeGreaterThanOrEqual(48 - 1e-4);
      expect(pt.x).toBeLessThanOrEqual(768 + 1e-4);
      expect(pt.y).toBeLessThanOrEqual(408 + 1e-4);
    }
  });

  it('parses a compound SVG with a hole and extrudes to a watertight STL mesh', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      <path d="M10 10 L90 10 L90 90 L10 90 Z M35 35 L65 35 L65 65 L35 65 Z" fill="#000" fill-rule="evenodd"/>
    </svg>`;

    const parsed = parseSvgToRings(svg);
    expect(parsed.rings).toHaveLength(2);

    const vector = buildVectorFromControlRings(
      parsed.rings,
      parsed.width,
      parsed.height,
      0,
      1 / parsed.scale,
    );
    expect(vector.width).toBeCloseTo(80, 1);
    expect(vector.height).toBeCloseTo(80, 1);

    const extruded = extrudeSvg(vector.svg, {
      sizeMm: 40,
      sizeAxis: 'height',
      thicknessMm: 6,
    });
    const report = checkGeometry(extruded.geometry);
    expect(report.watertight).toBe(true);
    expect(report.hasNaN).toBe(false);
    expect(report.valid).toBe(true);
    extruded.geometry.dispose();
  });

  it('parses geometric primitives and negative coordinates', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100">
      <rect x="-40" y="-20" width="50" height="40" fill="#000"/>
      <circle cx="25" cy="0" r="15" fill="#000"/>
    </svg>`;

    const parsed = parseSvgToRings(svg);
    expect(parsed.rings).toHaveLength(2);
    expect(parsed.originalWidth).toBe(80);
    expect(parsed.originalHeight).toBe(40);
  });

  it('throws when the SVG contains no valid vector shapes', () => {
    const emptySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"></svg>`;
    expect(() => parseSvgToRings(emptySvg)).toThrow('No valid vector shapes found in SVG');

    const lineOnlySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
      <path d="M10 10 L90 10" stroke="#000" fill="none"/>
    </svg>`;
    expect(() => parseSvgToRings(lineOnlySvg)).toThrow('No valid vector shapes found in SVG');
  });
});
