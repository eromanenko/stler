import type { CombineMode } from './combine';

export interface PromptPoint {
  x: number;
  y: number;
  positive: boolean;
}

export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Session {
  mode: CombineMode;
  baseMask: Uint8Array | null;
  points: PromptPoint[];
  box: Box | null;
}

export function startSession(mode: CombineMode, baseMask: Uint8Array | null): Session {
  return {
    mode,
    baseMask: baseMask ? new Uint8Array(baseMask) : null,
    points: [],
    box: null,
  };
}

export function addPoint(session: Session, point: PromptPoint): Session {
  return {
    ...session,
    points: [...session.points, point],
  };
}

export function setBox(session: Session, box: Box | null): Session {
  return {
    ...session,
    box,
  };
}

export function normalizeBox(a: { x: number; y: number }, b: { x: number; y: number }): Box {
  return {
    x1: Math.min(a.x, b.x),
    y1: Math.min(a.y, b.y),
    x2: Math.max(a.x, b.x),
    y2: Math.max(a.y, b.y),
  };
}
