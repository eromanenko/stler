import type { Ring } from './types';

export function signedArea(ring: Ring): number {
  const n = ring.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

export function filterDegenerate(rings: Ring[], minArea = 1): Ring[] {
  return rings.filter((ring) => ring.length >= 3 && Math.abs(signedArea(ring)) >= minArea);
}
