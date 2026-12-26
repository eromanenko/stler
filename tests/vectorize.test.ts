import { signedArea } from '../src/vector/polygon';
import { vectorizeMask } from '../src/vector/vectorize';

describe('vectorizeMask', () => {
  it('vectorizes a 50x50 block with a 10x10 hole within ±3% of 2400 and trims SVG margins', () => {
    const w = 60;
    const h = 60;
    const mask = new Uint8Array(w * h);

    for (let y = 5; y < 55; y++) {
      for (let x = 5; x < 55; x++) {
        mask[y * w + x] = 255;
      }
    }
    for (let y = 25; y < 35; y++) {
      for (let x = 25; x < 35; x++) {
        mask[y * w + x] = 0;
      }
    }

    const result = vectorizeMask(mask, w, h, { epsilon: 1, smoothing: 2 }, 1);
    expect(result.stats.contours).toBe(2);

    const areas = result.rings.map((r) => Math.abs(signedArea(r))).sort((a, b) => b - a);
    const netArea = areas[0] - areas[1];
    expect(Math.abs(netArea - 2400) / 2400).toBeLessThanOrEqual(0.03);

    expect(result.width).toBeGreaterThan(48);
    expect(result.width).toBeLessThan(52);
    expect(result.height).toBeGreaterThan(48);
    expect(result.height).toBeLessThan(52);
    expect(result.svg).toContain('fill-rule="evenodd"');
    expect(result.svg).toContain(`viewBox="0 0 ${result.width} ${result.height}"`);
    expect(result.pathData).not.toMatch(/-\d/);
  });

  it('scales and trims SVG dimensions and viewBox by outputScale', () => {
    const mask = new Uint8Array(60 * 60);
    for (let y = 10; y < 50; y++) {
      for (let x = 10; x < 50; x++) {
        mask[y * 60 + x] = 255;
      }
    }
    const result = vectorizeMask(mask, 60, 60, { epsilon: 1, smoothing: 2 }, 2);
    expect(result.width).toBeGreaterThan(76);
    expect(result.width).toBeLessThan(84);
    expect(result.height).toBeGreaterThan(76);
    expect(result.height).toBeLessThan(84);
    expect(result.svg).toContain(`viewBox="0 0 ${result.width} ${result.height}"`);
  });

  it('returns empty result for an empty mask', () => {
    const result = vectorizeMask(new Uint8Array(100), 10, 10, { epsilon: 1, smoothing: 2 });
    expect(result.stats.contours).toBe(0);
    expect(result.stats.points).toBe(0);
    expect(result.pathData).toBe('');
  });
});
