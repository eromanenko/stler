import type { Pt, Ring } from './types';

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function dpOpen(points: Pt[], epsilon: number): Pt[] {
  const n = points.length;
  if (n <= 2) return points.slice();

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    if (end - start <= 1) continue;

    let maxDist = -1;
    let maxIdx = start;
    const a = points[start];
    const b = points[end];

    for (let i = start + 1; i < end; i++) {
      const d = distToSegment(points[i], a, b);
      if (d > maxDist) {
        maxDist = d;
        maxIdx = i;
      }
    }

    if (maxDist > epsilon) {
      keep[maxIdx] = 1;
      stack.push([start, maxIdx], [maxIdx, end]);
    }
  }

  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) out.push(points[i]);
  }
  return out;
}

export function simplifyClosed(ring: Ring, epsilon: number): Ring {
  if (epsilon <= 0 || ring.length < 3) {
    return ring.map((p) => ({ x: p.x, y: p.y }));
  }

  const n = ring.length;
  let farIdx = 1;
  let maxDistSq = -1;
  const p0 = ring[0];
  for (let i = 1; i < n; i++) {
    const dx = ring[i].x - p0.x;
    const dy = ring[i].y - p0.y;
    const dSq = dx * dx + dy * dy;
    if (dSq > maxDistSq) {
      maxDistSq = dSq;
      farIdx = i;
    }
  }

  const half1 = ring.slice(0, farIdx + 1);
  const half2 = [...ring.slice(farIdx), ring[0]];

  const s1 = dpOpen(half1, epsilon);
  const s2 = dpOpen(half2, epsilon);

  // Merge without duplicating endpoints farIdx and 0
  const merged = [...s1.slice(0, -1), ...s2.slice(0, -1)];
  if (merged.length < 3) {
    return ring.map((p) => ({ x: p.x, y: p.y }));
  }
  return merged;
}
