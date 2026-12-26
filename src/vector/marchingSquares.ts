import type { Pt, Ring } from './types';

// Edge indices for a cell: 0=N, 1=E, 2=S, 3=W
// Bitmask for corners: TL=8, TR=4, BR=2, BL=1
// Directed segments [fromEdge, toEdge] oriented so foreground lies on the right (y-down).
// Saddle cases 5 (TR+BL) and 10 (TL+BR) treat diagonal foreground pixels as connected (8-conn).
const SEGMENTS: readonly (readonly [number, number])[][] = [
  [], // 0
  [[3, 2]], // 1: BL
  [[2, 1]], // 2: BR
  [[3, 1]], // 3: BL, BR
  [[1, 0]], // 4: TR
  [
    [3, 0],
    [1, 2],
  ], // 5: TR, BL (8-connected)
  [[2, 0]], // 6: TR, BR
  [[3, 0]], // 7: TR, BR, BL
  [[0, 3]], // 8: TL
  [[0, 2]], // 9: TL, BL
  [
    [0, 1],
    [2, 3],
  ], // 10: TL, BR (8-connected)
  [[0, 1]], // 11: TL, BR, BL
  [[1, 3]], // 12: TL, TR
  [[1, 2]], // 13: TL, TR, BL
  [[2, 3]], // 14: TL, TR, BR
  [], // 15
];

function edgePoint2x(cx: number, cy: number, edge: number): [number, number] {
  // Returns doubled coordinates (2*x, 2*y) as exact integers.
  // Output pixel (x, y) center is at (x+0.5, y+0.5) => doubled (2x+1, 2y+1).
  // N: (cx+1, cy+0.5) => (2cx+2, 2cy+1)
  // E: (cx+1.5, cy+1) => (2cx+3, 2cy+2)
  // S: (cx+1, cy+1.5) => (2cx+2, 2cy+3)
  // W: (cx+0.5, cy+1) => (2cx+1, 2cy+2)
  if (edge === 0) return [cx * 2 + 2, cy * 2 + 1];
  if (edge === 1) return [cx * 2 + 3, cy * 2 + 2];
  if (edge === 2) return [cx * 2 + 2, cy * 2 + 3];
  return [cx * 2 + 1, cy * 2 + 2];
}

function pointKey(x2: number, y2: number, stride: number): number {
  return (y2 + 2) * stride + (x2 + 2);
}

function removeCollinear(ring: Ring): Ring {
  const n = ring.length;
  if (n < 3) return ring;

  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const prev = ring[(i - 1 + n) % n];
    const curr = ring[i];
    const next = ring[(i + 1) % n];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const cross = dx1 * dy2 - dy1 * dx2;
    const dot = dx1 * dx2 + dy1 * dy2;
    if (Math.abs(cross) > 1e-12 || dot < 0) {
      out.push(curr);
    }
  }
  return out.length >= 3 ? out : ring;
}

export function traceContours(mask: Uint8Array, w: number, h: number): Ring[] {
  if (w <= 0 || h <= 0) return [];

  const stride = w * 2 + 8;
  const nextMap = new Map<number, number[]>();
  const coordsMap = new Map<number, Pt>();

  const sample = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return mask[y * w + x] !== 0 ? 1 : 0;
  };

  for (let cy = -1; cy < h; cy++) {
    for (let cx = -1; cx < w; cx++) {
      const code =
        (sample(cx, cy) << 3) |
        (sample(cx + 1, cy) << 2) |
        (sample(cx + 1, cy + 1) << 1) |
        sample(cx, cy + 1);
      const segs = SEGMENTS[code];
      if (segs.length === 0) continue;

      for (const [fromEdge, toEdge] of segs) {
        const [fx2, fy2] = edgePoint2x(cx, cy, fromEdge);
        const [tx2, ty2] = edgePoint2x(cx, cy, toEdge);
        const fk = pointKey(fx2, fy2, stride);
        const tk = pointKey(tx2, ty2, stride);

        if (!coordsMap.has(fk)) coordsMap.set(fk, { x: fx2 / 2, y: fy2 / 2 });
        if (!coordsMap.has(tk)) coordsMap.set(tk, { x: tx2 / 2, y: ty2 / 2 });

        const list = nextMap.get(fk);
        if (list) {
          list.push(tk);
        } else {
          nextMap.set(fk, [tk]);
        }
      }
    }
  }

  const rings: Ring[] = [];

  for (const startKey of Array.from(nextMap.keys())) {
    while (true) {
      const startList = nextMap.get(startKey);
      if (!startList || startList.length === 0) break;

      const ring: Ring = [];
      let currKey = startKey;
      let closed = false;

      while (true) {
        const pt = coordsMap.get(currKey);
        if (!pt) break;
        ring.push(pt);

        const nextList = nextMap.get(currKey);
        if (!nextList || nextList.length === 0) break;

        const nextKey = nextList.pop()!;
        if (nextList.length === 0) {
          nextMap.delete(currKey);
        }

        if (nextKey === startKey) {
          closed = true;
          break;
        }
        currKey = nextKey;
      }

      if (closed && ring.length >= 3) {
        rings.push(removeCollinear(ring));
      }
    }
  }

  return rings;
}
