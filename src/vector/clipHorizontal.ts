import { filterDegenerate } from './polygon';
import type { Pt, Ring } from './types';

const EPS = 1e-5;

interface ChainEndpoint {
  chainIndex: number;
  kind: 'entry' | 'exit';
  x: number;
}

function dedupeRing(points: Pt[]): Ring {
  const out: Ring = [];
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.x - pt.x) <= EPS && Math.abs(prev.y - pt.y) <= EPS) {
      continue;
    }
    out.push(pt);
  }
  while (out.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.abs(first.x - last.x) <= EPS && Math.abs(first.y - last.y) <= EPS) {
      out.pop();
    } else {
      break;
    }
  }
  return out;
}

/**
 * Clips a single closed polygon to the half-plane `y <= cutY`.
 * Returns 0, 1, or N disjoint simple closed polygons so concave shapes
 * (such as meeple legs or U-shapes) remain clean with no degenerate bridge edges.
 */
export function clipRingBelowY(ring: Ring, cutY: number): Ring[] {
  const n = ring.length;
  if (n < 3 || !Number.isFinite(cutY)) return [];

  let testY = cutY;
  for (let attempt = 0; attempt < 16; attempt++) {
    let touches = false;
    for (let i = 0; i < n; i++) {
      if (Math.abs(ring[i].y - testY) <= EPS) {
        touches = true;
        break;
      }
    }
    if (!touches) break;
    testY += 1e-4;
  }

  let hasInside = false;
  let firstOutside = -1;
  for (let i = 0; i < n; i++) {
    if (ring[i].y < testY) {
      hasInside = true;
    } else if (firstOutside === -1) {
      firstOutside = i;
    }
  }

  if (!hasInside) return [];
  if (firstOutside === -1) {
    return [ring.map((p) => ({ x: p.x, y: p.y }))];
  }

  const chains: Pt[][] = [];
  let current: Pt[] | null = null;

  for (let step = 0; step < n; step++) {
    const a = ring[(firstOutside + step) % n];
    const b = ring[(firstOutside + step + 1) % n];
    const aIn = a.y < testY;
    const bIn = b.y < testY;

    if (!aIn && bIn) {
      const denom = b.y - a.y;
      const t = denom === 0 ? 0 : (testY - a.y) / denom;
      const ix = a.x + t * (b.x - a.x);
      current = [
        { x: ix, y: cutY },
        { x: b.x, y: b.y },
      ];
    } else if (aIn && bIn) {
      current?.push({ x: b.x, y: b.y });
    } else if (aIn && !bIn) {
      const denom = b.y - a.y;
      const t = denom === 0 ? 0 : (testY - a.y) / denom;
      const ix = a.x + t * (b.x - a.x);
      if (current) {
        current.push({ x: ix, y: cutY });
        chains.push(current);
        current = null;
      }
    }
  }

  const m = chains.length;
  if (m === 0) return [];
  if (m === 1) {
    return filterDegenerate([dedupeRing(chains[0])], 1e-4);
  }

  const endpoints: ChainEndpoint[] = [];
  for (let i = 0; i < m; i++) {
    const chain = chains[i];
    endpoints.push({ chainIndex: i, kind: 'entry', x: chain[0].x });
    endpoints.push({ chainIndex: i, kind: 'exit', x: chain[chain.length - 1].x });
  }
  endpoints.sort((a, b) => a.x - b.x);

  const nextChain = new Array<number>(m).fill(-1);
  for (let j = 0; j < m; j++) {
    const left = endpoints[j * 2];
    const right = endpoints[j * 2 + 1];
    if (left.kind === 'exit' && right.kind === 'entry') {
      nextChain[left.chainIndex] = right.chainIndex;
    } else if (left.kind === 'entry' && right.kind === 'exit') {
      nextChain[right.chainIndex] = left.chainIndex;
    } else {
      // Degenerate self-intersecting fallback: close the chain on itself.
      if (nextChain[left.chainIndex] === -1) nextChain[left.chainIndex] = left.chainIndex;
      if (nextChain[right.chainIndex] === -1) nextChain[right.chainIndex] = right.chainIndex;
    }
  }

  const visited = new Array<boolean>(m).fill(false);
  const output: Ring[] = [];

  for (let start = 0; start < m; start++) {
    if (visited[start]) continue;
    const stitched: Pt[] = [];
    let idx = start;
    while (idx !== -1 && !visited[idx]) {
      visited[idx] = true;
      const chain = chains[idx];
      for (let k = 0; k < chain.length; k++) {
        stitched.push(chain[k]);
      }
      idx = nextChain[idx];
    }
    const cleaned = dedupeRing(stitched);
    if (cleaned.length >= 3) {
      output.push(cleaned);
    }
  }

  return filterDegenerate(output, 1e-4);
}

export function clipRingsBelowY(rings: Ring[], cutY: number): Ring[] {
  const result: Ring[] = [];
  for (const ring of rings) {
    const clipped = clipRingBelowY(ring, cutY);
    for (const part of clipped) {
      result.push(part);
    }
  }
  return result;
}
