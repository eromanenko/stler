export type CombineMode = 'new' | 'add' | 'subtract';

export function combineMasks(
  base: Uint8Array | null,
  next: Uint8Array,
  mode: CombineMode,
): Uint8Array {
  const len = next.length;
  const out = new Uint8Array(len);

  if (mode === 'new') {
    for (let i = 0; i < len; i++) {
      out[i] = next[i] !== 0 ? 255 : 0;
    }
    return out;
  }

  if (mode === 'add') {
    for (let i = 0; i < len; i++) {
      const b = base !== null && base[i] !== 0;
      const n = next[i] !== 0;
      out[i] = b || n ? 255 : 0;
    }
    return out;
  }

  // subtract
  if (base === null) {
    return out;
  }
  for (let i = 0; i < len; i++) {
    out[i] = base[i] !== 0 && next[i] === 0 ? 255 : 0;
  }
  return out;
}
