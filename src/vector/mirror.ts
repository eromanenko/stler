import { filterDegenerate } from './polygon';
import type { Pt, Ring } from './types';

export type MirrorAxis = 'x' | 'y';
export type MirrorKeep = 'min' | 'max';

export interface MirrorConfig {
  verticalX: number | null;
  verticalSide: 'left' | 'right';
  horizontalY: number | null;
  horizontalSide: 'top' | 'bottom';
}

export const DEFAULT_MIRROR_CONFIG: MirrorConfig = {
  verticalX: null,
  verticalSide: 'left',
  horizontalY: null,
  horizontalSide: 'top',
};

const EPS = 1e-5;

function getCoord(pt: Pt, axis: MirrorAxis): number {
  return axis === 'x' ? pt.x : pt.y;
}

function reflectPoint(pt: Pt, axis: MirrorAxis, value: number): Pt {
  return axis === 'x' ? { x: 2 * value - pt.x, y: pt.y } : { x: pt.x, y: 2 * value - pt.y };
}

function intersectAxis(a: Pt, b: Pt, axis: MirrorAxis, testVal: number, exactVal: number): Pt {
  const ca = getCoord(a, axis);
  const cb = getCoord(b, axis);
  const denom = cb - ca;
  const t = denom === 0 ? 0 : (testVal - ca) / denom;
  if (axis === 'x') {
    return { x: exactVal, y: a.y + t * (b.y - a.y) };
  }
  return { x: a.x + t * (b.x - a.x), y: exactVal };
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
 * Mirrors a single closed polygon across an axis-aligned line (`x = value` or `y = value`),
 * keeping the specified half-plane (`min` or `max`) and reflecting it onto the opposite side.
 *
 * - Rings entirely outside the kept half-plane are dropped.
 * - Rings entirely inside produce `[originalCopy, reflectedReversed]`.
 * - Crossing rings split into open chains `[entryOnLine, ...interior, exitOnLine]`; each chain
 *   is closed with its reflected reverse, preserving both disjoint islands and nested holes.
 */
export function mirrorRingAcrossAxis(
  ring: Ring,
  axis: MirrorAxis,
  value: number,
  keep: MirrorKeep,
): Ring[] {
  const n = ring.length;
  if (n < 3 || !Number.isFinite(value)) return [];

  let testVal = value;
  for (let attempt = 0; attempt < 16; attempt++) {
    let touches = false;
    for (let i = 0; i < n; i++) {
      if (Math.abs(getCoord(ring[i], axis) - testVal) <= EPS) {
        touches = true;
        break;
      }
    }
    if (!touches) break;
    testVal += 1e-4;
  }

  const isInside = (pt: Pt) =>
    keep === 'min' ? getCoord(pt, axis) < testVal : getCoord(pt, axis) > testVal;

  let hasInside = false;
  let firstOutside = -1;
  for (let i = 0; i < n; i++) {
    if (isInside(ring[i])) {
      hasInside = true;
    } else if (firstOutside === -1) {
      firstOutside = i;
    }
  }

  if (!hasInside) return [];
  if (firstOutside === -1) {
    const original = ring.map((pt) => ({ x: pt.x, y: pt.y }));
    const reflected = ring
      .slice()
      .reverse()
      .map((pt) => reflectPoint(pt, axis, value));
    return filterDegenerate([original, reflected], 1e-4);
  }

  const chains: Pt[][] = [];
  let current: Pt[] | null = null;

  for (let step = 0; step < n; step++) {
    const a = ring[(firstOutside + step) % n];
    const b = ring[(firstOutside + step + 1) % n];
    const aIn = isInside(a);
    const bIn = isInside(b);

    if (!aIn && bIn) {
      const entry = intersectAxis(a, b, axis, testVal, value);
      current = [entry, { x: b.x, y: b.y }];
    } else if (aIn && bIn) {
      current?.push({ x: b.x, y: b.y });
    } else if (aIn && !bIn) {
      const exit = intersectAxis(a, b, axis, testVal, value);
      if (current) {
        current.push(exit);
        chains.push(current);
        current = null;
      }
    }
  }

  const output: Ring[] = [];
  for (const chain of chains) {
    if (chain.length < 3) continue;
    const interior = chain.slice(1, -1);
    const mirroredPts: Pt[] = [...chain];
    for (let i = interior.length - 1; i >= 0; i--) {
      mirroredPts.push(reflectPoint(interior[i], axis, value));
    }
    const cleaned = dedupeRing(mirroredPts);
    if (cleaned.length >= 3) {
      output.push(cleaned);
    }
  }

  return filterDegenerate(output, 1e-4);
}

export function mirrorRingsAcrossAxis(
  rings: Ring[],
  axis: MirrorAxis,
  value: number,
  keep: MirrorKeep,
): Ring[] {
  const result: Ring[] = [];
  for (const ring of rings) {
    const mirrored = mirrorRingAcrossAxis(ring, axis, value, keep);
    for (const part of mirrored) {
      result.push(part);
    }
  }
  return result;
}

export function applyMirrors(rings: Ring[], mirror: MirrorConfig | null | undefined): Ring[] {
  if (!mirror) return rings;
  let current = rings;
  if (mirror.verticalX !== null && Number.isFinite(mirror.verticalX)) {
    const keep: MirrorKeep = mirror.verticalSide === 'left' ? 'min' : 'max';
    current = mirrorRingsAcrossAxis(current, 'x', mirror.verticalX, keep);
  }
  if (mirror.horizontalY !== null && Number.isFinite(mirror.horizontalY)) {
    const keep: MirrorKeep = mirror.horizontalSide === 'top' ? 'min' : 'max';
    current = mirrorRingsAcrossAxis(current, 'y', mirror.horizontalY, keep);
  }
  return current;
}
