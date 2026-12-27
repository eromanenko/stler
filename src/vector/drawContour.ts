import { cloneRings } from './editRings';
import { signedArea } from './polygon';
import type { Pt, Ring } from './types';

export type DrawContourMode = 'add' | 'replace';

const EPS = 1e-4;

export function isNearClosePoint(draft: Pt[], pt: Pt, snapRadius: number): boolean {
  if (draft.length < 3) return false;
  return Math.hypot(pt.x - draft[0].x, pt.y - draft[0].y) <= snapRadius;
}

export function isDuplicateLastPoint(draft: Pt[], pt: Pt, minDist: number): boolean {
  if (draft.length === 0) return false;
  const last = draft[draft.length - 1];
  return Math.hypot(pt.x - last.x, pt.y - last.y) <= minDist;
}

export function cleanDraftRing(points: Pt[], minArea = 1): Ring | null {
  const cleaned: Ring = [];
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const prev = cleaned[cleaned.length - 1];
    if (prev && Math.abs(prev.x - pt.x) <= EPS && Math.abs(prev.y - pt.y) <= EPS) {
      continue;
    }
    cleaned.push({ x: pt.x, y: pt.y });
  }
  while (cleaned.length > 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (Math.abs(first.x - last.x) <= EPS && Math.abs(first.y - last.y) <= EPS) {
      cleaned.pop();
    } else {
      break;
    }
  }
  if (cleaned.length < 3 || Math.abs(signedArea(cleaned)) < minArea) {
    return null;
  }
  return cleaned;
}

export function commitDrawnRing(existing: Ring[], drawn: Ring, mode: DrawContourMode): Ring[] {
  const copy = drawn.map((pt) => ({ x: pt.x, y: pt.y }));
  if (mode === 'replace') {
    return [copy];
  }
  return [...cloneRings(existing), copy];
}
