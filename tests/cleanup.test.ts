import { fillHoles, invertMask, keepLargest, removeIslands } from '../src/selection/cleanup';

function makeGrid(rows: string[]): { mask: Uint8Array; w: number; h: number } {
  const h = rows.length;
  const w = rows[0].length;
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      mask[y * w + x] = rows[y][x] === '#' ? 255 : 0;
    }
  }
  return { mask, w, h };
}

function toRows(mask: Uint8Array, w: number, h: number): string[] {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let line = '';
    for (let x = 0; x < w; x++) {
      line += mask[y * w + x] !== 0 ? '#' : '.';
    }
    rows.push(line);
  }
  return rows;
}

describe('cleanup', () => {
  it('fillHoles fills the interior of a 7x7 ring', () => {
    const { mask, w, h } = makeGrid([
      '.......',
      '.#####.',
      '.#...#.',
      '.#...#.',
      '.#...#.',
      '.#####.',
      '.......',
    ]);
    const filled = fillHoles(mask, w, h);
    expect(toRows(filled, w, h)).toEqual([
      '.......',
      '.#####.',
      '.#####.',
      '.#####.',
      '.#####.',
      '.#####.',
      '.......',
    ]);
  });

  it('fillHoles leaves a hole touching the border unfilled', () => {
    const { mask, w, h } = makeGrid([
      '.#.#...',
      '.#.#...',
      '.###...',
      '.......',
    ]);
    const filled = fillHoles(mask, w, h);
    expect(toRows(filled, w, h)).toEqual([
      '.#.#...',
      '.#.#...',
      '.###...',
      '.......',
    ]);
  });

  it('removeIslands drops specks smaller than minArea and keeps larger blocks', () => {
    const { mask, w, h } = makeGrid([
      '#......',
      '.......',
      '..###..',
      '..###..',
      '..###..',
    ]);
    const cleaned = removeIslands(mask, w, h, 4);
    expect(toRows(cleaned, w, h)).toEqual([
      '.......',
      '.......',
      '..###..',
      '..###..',
      '..###..',
    ]);
  });

  it('keepLargest retains only the biggest blob', () => {
    const { mask, w, h } = makeGrid([
      '##...##',
      '##...##',
      '.....##',
    ]);
    const kept = keepLargest(mask, w, h);
    expect(toRows(kept, w, h)).toEqual([
      '.....##',
      '.....##',
      '.....##',
    ]);
  });

  it('treats diagonal pixels as one 8-connected component', () => {
    const { mask, w, h } = makeGrid([
      '#..',
      '.#.',
      '..#',
    ]);
    const cleaned = removeIslands(mask, w, h, 3);
    expect(toRows(cleaned, w, h)).toEqual([
      '#..',
      '.#.',
      '..#',
    ]);
  });

  it('invertMask flips 0 and 255', () => {
    const mask = new Uint8Array([0, 255, 10, 0]);
    expect(Array.from(invertMask(mask))).toEqual([255, 0, 0, 255]);
  });
});
