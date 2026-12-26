const NEIGHBORS_8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

export function defaultSpeckArea(w: number, h: number): number {
  return Math.max(16, Math.round(w * h * 0.001));
}

export function fillHoles(mask: Uint8Array, w: number, h: number): Uint8Array {
  const total = w * h;
  const out = new Uint8Array(total);
  if (total === 0) return out;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueIfZero = (idx: number) => {
    if (visited[idx] === 0 && mask[idx] === 0) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfZero(x);
    if (h > 1) enqueueIfZero((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueueIfZero(y * w);
    if (w > 1) enqueueIfZero(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) enqueueIfZero(idx - 1);
    if (x < w - 1) enqueueIfZero(idx + 1);
    if (y > 0) enqueueIfZero(idx - w);
    if (y < h - 1) enqueueIfZero(idx + w);
  }

  for (let i = 0; i < total; i++) {
    out[i] = mask[i] !== 0 || visited[i] === 0 ? 255 : 0;
  }
  return out;
}

export function removeIslands(mask: Uint8Array, w: number, h: number, minArea: number): Uint8Array {
  const total = w * h;
  const out = new Uint8Array(total);
  if (total === 0) return out;

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);

  for (let start = 0; start < total; start++) {
    if (visited[start] !== 0 || mask[start] === 0) continue;

    let head = 0;
    let tail = 0;
    visited[start] = 1;
    queue[tail++] = start;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      for (let k = 0; k < 8; k++) {
        const nx = x + NEIGHBORS_8[k][0];
        const ny = y + NEIGHBORS_8[k][1];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (visited[nIdx] === 0 && mask[nIdx] !== 0) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }

    if (tail >= minArea) {
      for (let i = 0; i < tail; i++) {
        out[queue[i]] = 255;
      }
    }
  }

  return out;
}

export function keepLargest(mask: Uint8Array, w: number, h: number): Uint8Array {
  const total = w * h;
  const out = new Uint8Array(total);
  if (total === 0) return out;

  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  let nextLabel = 1;
  let bestLabel = 0;
  let bestArea = 0;

  for (let start = 0; start < total; start++) {
    if (labels[start] !== 0 || mask[start] === 0) continue;

    const label = nextLabel++;
    let head = 0;
    let tail = 0;
    labels[start] = label;
    queue[tail++] = start;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      for (let k = 0; k < 8; k++) {
        const nx = x + NEIGHBORS_8[k][0];
        const ny = y + NEIGHBORS_8[k][1];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (labels[nIdx] === 0 && mask[nIdx] !== 0) {
          labels[nIdx] = label;
          queue[tail++] = nIdx;
        }
      }
    }

    if (tail > bestArea) {
      bestArea = tail;
      bestLabel = label;
    }
  }

  if (bestLabel === 0) return out;
  for (let i = 0; i < total; i++) {
    if (labels[i] === bestLabel) {
      out[i] = 255;
    }
  }
  return out;
}

export function invertMask(mask: Uint8Array): Uint8Array {
  const len = mask.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = mask[i] !== 0 ? 0 : 255;
  }
  return out;
}
