import { chaikinClosed } from './chaikin';
import { traceContours } from './marchingSquares';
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

export function vectorizeMask(
  mask: Uint8Array,
  w: number,
  h: number,
  options: VectorizeOptions,
  outputScale = 1,
): VectorResult {
  const width = Math.max(1, Math.round(w * outputScale));
  const height = Math.max(1, Math.round(h * outputScale));

  let hasAny = false;
  const total = Math.min(mask.length, w * h);
  for (let i = 0; i < total; i++) {
    if (mask[i] !== 0) {
      hasAny = true;
      break;
    }
  }

  if (!hasAny) {
    return {
      rings: [],
      pathData: '',
      svg: buildSvgDocument('', width, height),
      width,
      height,
      stats: { contours: 0, points: 0 },
    };
  }

  const minArea = options.minArea ?? 4;
  const traced = traceContours(mask, w, h);
  const filtered = filterDegenerate(traced, minArea);
  const simplified = filtered.map((ring) => simplifyClosed(ring, options.epsilon));
  const smoothed = simplified.map((ring) => {
    const curve = chaikinClosed(ring, options.smoothing);
    return options.smoothing > 0 ? simplifyClosed(curve, 0.05) : curve;
  });
  const rings = filterDegenerate(smoothed, 1);

  const pathData = ringsToPathData(rings, outputScale, 2);
  const svg = buildSvgDocument(pathData, width, height);
  const points = rings.reduce((sum, ring) => sum + ring.length, 0);

  return {
    rings,
    pathData,
    svg,
    width,
    height,
    stats: {
      contours: rings.length,
      points,
    },
  };
}
