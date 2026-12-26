import type { Pt, Ring } from './types';

export interface VertexHit {
  ringIndex: number;
  pointIndex: number;
  distance: number;
}

export interface EdgeHit {
  ringIndex: number;
  insertIndex: number;
  point: Pt;
  distance: number;
}

export function cloneRings(rings: Ring[]): Ring[] {
  return rings.map((ring) => ring.map((pt) => ({ x: pt.x, y: pt.y })));
}

export function findNearestVertex(rings: Ring[], target: Pt, maxDist: number): VertexHit | null {
  let best: VertexHit | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let ri = 0; ri < rings.length; ri++) {
    const ring = rings[ri];
    for (let pi = 0; pi < ring.length; pi++) {
      const dx = ring[pi].x - target.x;
      const dy = ring[pi].y - target.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        best = { ringIndex: ri, pointIndex: pi, distance: Math.sqrt(distSq) };
      }
    }
  }

  return best;
}

export function findNearestEdge(rings: Ring[], target: Pt, maxDist: number): EdgeHit | null {
  let best: EdgeHit | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let ri = 0; ri < rings.length; ri++) {
    const ring = rings[ri];
    const n = ring.length;
    if (n < 2) continue;

    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;

      let t = ((target.x - a.x) * dx + (target.y - a.y) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const px = a.x + t * dx;
      const py = a.y + t * dy;
      const distSq = (target.x - px) ** 2 + (target.y - py) ** 2;

      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        best = {
          ringIndex: ri,
          insertIndex: i + 1,
          point: { x: px, y: py },
          distance: Math.sqrt(distSq),
        };
      }
    }
  }

  return best;
}

export function moveVertex(rings: Ring[], ringIndex: number, pointIndex: number, to: Pt): Ring[] {
  return rings.map((ring, ri) => {
    if (ri !== ringIndex) return ring;
    return ring.map((pt, pi) => (pi === pointIndex ? { x: to.x, y: to.y } : pt));
  });
}

export function insertVertex(
  rings: Ring[],
  ringIndex: number,
  insertIndex: number,
  point: Pt,
): Ring[] {
  return rings.map((ring, ri) => {
    if (ri !== ringIndex) return ring;
    const clamped = Math.max(0, Math.min(ring.length, insertIndex));
    return [...ring.slice(0, clamped), { x: point.x, y: point.y }, ...ring.slice(clamped)];
  });
}

export function removeVertex(rings: Ring[], ringIndex: number, pointIndex: number): Ring[] {
  return rings.map((ring, ri) => {
    if (ri !== ringIndex) return ring;
    if (ring.length <= 3) return ring;
    return ring.filter((_, pi) => pi !== pointIndex);
  });
}
