import type { Ring } from './types';

export function subdivideClosed(ring: Ring, maxSegment: number): Ring {
  const n = ring.length;
  if (n < 2 || !Number.isFinite(maxSegment) || maxSegment <= 0) {
    return ring.map((p) => ({ x: p.x, y: p.y }));
  }

  const out: Ring = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % n];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const len = Math.hypot(dx, dy);
    const parts = len > maxSegment ? Math.ceil(len / maxSegment) : 1;

    out.push({ x: p.x, y: p.y });
    for (let k = 1; k < parts; k++) {
      const t = k / parts;
      out.push({ x: p.x + dx * t, y: p.y + dy * t });
    }
  }
  return out;
}

export function chaikinClosed(ring: Ring, iterations: number, maxSegment = 4): Ring {
  const iters = Math.max(0, Math.floor(iterations));
  if (iters === 0 || ring.length < 3) {
    return ring.map((p) => ({ x: p.x, y: p.y }));
  }

  let current: Ring = subdivideClosed(ring, maxSegment);

  for (let iter = 0; iter < iters; iter++) {
    const n = current.length;
    const next: Ring = new Array(n * 2);
    for (let i = 0; i < n; i++) {
      const p = current[i];
      const q = current[(i + 1) % n];
      next[i * 2] = {
        x: 0.75 * p.x + 0.25 * q.x,
        y: 0.75 * p.y + 0.25 * q.y,
      };
      next[i * 2 + 1] = {
        x: 0.25 * p.x + 0.75 * q.x,
        y: 0.25 * p.y + 0.75 * q.y,
      };
    }
    current = next;
  }

  return current;
}
