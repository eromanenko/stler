import type { Box, PromptPoint } from './session';

export interface SamPromptArrays {
  coords: number[];
  labels: number[];
}

export function buildSamPrompt(
  points: PromptPoint[],
  box: Box | null,
  imgW: number,
  imgH: number,
  reshaped: readonly [number, number],
): SamPromptArrays {
  const scaleX = imgW > 0 ? reshaped[1] / imgW : 1;
  const scaleY = imgH > 0 ? reshaped[0] / imgH : 1;

  const coords: number[] = [];
  const labels: number[] = [];

  for (const pt of points) {
    coords.push(pt.x * scaleX, pt.y * scaleY);
    labels.push(pt.positive ? 1 : 0);
  }

  if (box) {
    coords.push(box.x1 * scaleX, box.y1 * scaleY);
    labels.push(2);
    coords.push(box.x2 * scaleX, box.y2 * scaleY);
    labels.push(3);
  }

  return { coords, labels };
}

export function pickBestMask(scores: ArrayLike<number>): number {
  if (scores.length === 0) return 0;
  let bestIdx = 0;
  let bestScore = scores[0];
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestIdx = i;
    }
  }
  return bestIdx;
}
