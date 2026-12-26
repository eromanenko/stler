import { chaikinClosed } from './chaikin';
import { clipRingsBelowY } from './clipHorizontal';
import { traceContours } from './marchingSquares';
import { applyMirrors } from './mirror';
import type { MirrorConfig } from './mirror';
import { filterDegenerate } from './polygon';
import { simplifyClosed } from './simplify';
import { buildSvgDocument, ringsToPathData } from './toSvg';
import type { Ring } from './types';

export interface VectorizeOptions {
  epsilon: number;
  smoothing: number;
  minArea?: number;
}

export interface VectorResult {
  rings: Ring[];
  pathData: string;
  svg: string;
  width: number;
  height: number;
  stats: {
    contours: number;
    points: number;
  };
}

export function extractControlRings(
  mask: Uint8Array,
  w: number,
  h: number,
  epsilon: number,
  minArea = 4,
): Ring[] {
  let hasAny = false;
  const total = Math.min(mask.length, w * h);
  for (let i = 0; i < total; i++) {
    if (mask[i] !== 0) {
      hasAny = true;
      break;
    }
  }
  if (!hasAny) return [];

  const traced = traceContours(mask, w, h);
  const filtered = filterDegenerate(traced, minArea);
  return filtered.map((ring) => simplifyClosed(ring, epsilon));
}

export function buildVectorFromControlRings(
  controlRings: Ring[],
  w: number,
  h: number,
  smoothing: number,
  outputScale = 1,
  clipMaxY: number | null = null,
  mirror: MirrorConfig | null = null,
): VectorResult {
  const fullWidth = Math.max(1, Math.round(w * outputScale));
  const fullHeight = Math.max(1, Math.round(h * outputScale));

  if (controlRings.length === 0) {
    return {
      rings: [],
      pathData: '',
      svg: buildSvgDocument('', fullWidth, fullHeight),
      width: fullWidth,
      height: fullHeight,
      stats: { contours: 0, points: 0 },
    };
  }

  const smoothed = controlRings.map((ring) => {
    const curve = chaikinClosed(ring, smoothing);
    return smoothing > 0 ? simplifyClosed(curve, 0.05) : curve;
  });
  const mirrored = mirror ? applyMirrors(smoothed, mirror) : smoothed;
  const clipped = clipMaxY !== null ? clipRingsBelowY(mirrored, clipMaxY) : mirrored;
  const rings = filterDegenerate(clipped, 1);

  if (rings.length === 0) {
    return {
      rings: [],
      pathData: '',
      svg: buildSvgDocument('', 0, 0),
      width: 0,
      height: 0,
      stats: { contours: 0, points: 0 },
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of rings) {
    for (const pt of ring) {
      const x = pt.x * outputScale;
      const y = pt.y * outputScale;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  const trimmedWidth = Math.max(0.01, Number((maxX - minX).toFixed(2)));
  const trimmedHeight = Math.max(0.01, Number((maxY - minY).toFixed(2)));

  const pathData = ringsToPathData(rings, outputScale, 2, minX, minY);
  const svg = buildSvgDocument(pathData, trimmedWidth, trimmedHeight);
  const points = rings.reduce((sum, ring) => sum + ring.length, 0);

  return {
    rings,
    pathData,
    svg,
    width: trimmedWidth,
    height: trimmedHeight,
    stats: {
      contours: rings.length,
      points,
    },
  };
}

export function vectorizeMask(
  mask: Uint8Array,
  w: number,
  h: number,
  options: VectorizeOptions,
  outputScale = 1,
  clipMaxY: number | null = null,
  mirror: MirrorConfig | null = null,
): VectorResult {
  const controlRings = extractControlRings(mask, w, h, options.epsilon, options.minArea ?? 4);
  return buildVectorFromControlRings(
    controlRings,
    w,
    h,
    options.smoothing,
    outputScale,
    clipMaxY,
    mirror,
  );
}
