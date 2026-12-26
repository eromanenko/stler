import { paintDisc, paintLine } from '../src/selection/grabcutHints';

describe('paintDisc', () => {
  it('paints a 5-pixel cross for radius 1 at an interior point', () => {
    const target = new Uint8Array(25);
    paintDisc(target, 5, 5, 2, 2, 1, 255);
    const count = target.reduce((acc, v) => acc + (v === 255 ? 1 : 0), 0);
    expect(count).toBe(5);
    expect(target[2 * 5 + 2]).toBe(255);
    expect(target[1 * 5 + 2]).toBe(255);
    expect(target[3 * 5 + 2]).toBe(255);
    expect(target[2 * 5 + 1]).toBe(255);
    expect(target[2 * 5 + 3]).toBe(255);
  });

  it('clips painted disc cleanly at image corners', () => {
    const target = new Uint8Array(25);
    paintDisc(target, 5, 5, 0, 0, 1, 255);
    const count = target.reduce((acc, v) => acc + (v === 255 ? 1 : 0), 0);
    expect(count).toBe(3);
    expect(target[0]).toBe(255);
    expect(target[1]).toBe(255);
    expect(target[5]).toBe(255);
  });
});

describe('paintLine', () => {
  it('paints every pixel along a horizontal segment', () => {
    const w = 10;
    const h = 5;
    const target = new Uint8Array(w * h);
    paintLine(target, w, h, 0, 2, 9, 2, 1, 255);
    for (let x = 0; x < w; x++) {
      expect(target[2 * w + x]).toBe(255);
    }
  });
});
