import { buildSvgDocument, ringsToPathData } from '../src/vector/toSvg';
import type { Ring } from '../src/vector/types';

describe('toSvg', () => {
  it('formats rings without trailing zeros and closes each ring with Z', () => {
    const triangle: Ring = [
      { x: 0, y: 0 },
      { x: 10.0, y: 0.5 },
      { x: 5.0, y: 8.66025 },
    ];
    const d = ringsToPathData([triangle], 1, 2);
    expect(d).toBe('M0 0 L10 0.5 L5 8.66 Z');
    expect(d.match(/Z/g)).toHaveLength(1);
  });

  it('shifts coordinates by offsetX and offsetY when trimming empty space', () => {
    const rect: Ring = [
      { x: 10, y: 20 },
      { x: 30, y: 20 },
      { x: 30, y: 50 },
      { x: 10, y: 50 },
    ];
    const d = ringsToPathData([rect], 1, 2, 10, 20);
    expect(d).toBe('M0 0 L20 0 L20 30 L0 30 Z');
  });

  it('joins multiple rings with a single Z per ring', () => {
    const r1: Ring = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
    ];
    const r2: Ring = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 2, y: 2 },
    ];
    const d = ringsToPathData([r1, r2], 1, 2);
    expect(d.match(/Z/g)).toHaveLength(2);
    const svg = buildSvgDocument(d, 10, 10);
    expect(svg).toContain('viewBox="0 0 10 10"');
    expect(svg).toContain('fill-rule="evenodd"');
  });
});
