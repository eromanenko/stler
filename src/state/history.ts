export interface History<T> {
  past: T[];
  future: T[];
  max: number;
}

export function createHistory<T>(max = 30): History<T> {
  return {
    past: [],
    future: [],
    max: Math.max(1, max),
  };
}

export function pushState<T>(h: History<T>, current: T): History<T> {
  const nextPast = [...h.past, current];
  if (nextPast.length > h.max) {
    nextPast.splice(0, nextPast.length - h.max);
  }
  return {
    past: nextPast,
    future: [],
    max: h.max,
  };
}

export function undoState<T>(
  h: History<T>,
  current: T,
): { history: History<T>; value: T } | null {
  if (h.past.length === 0) return null;
  const value = h.past[h.past.length - 1];
  return {
    history: {
      past: h.past.slice(0, -1),
      future: [current, ...h.future],
      max: h.max,
    },
    value,
  };
}

export function redoState<T>(
  h: History<T>,
  current: T,
): { history: History<T>; value: T } | null {
  if (h.future.length === 0) return null;
  const value = h.future[0];
  return {
    history: {
      past: [...h.past, current],
      future: h.future.slice(1),
      max: h.max,
    },
    value,
  };
}

export function popWithoutRedo<T>(h: History<T>): { history: History<T>; value: T } | null {
  if (h.past.length === 0) return null;
  const value = h.past[h.past.length - 1];
  return {
    history: {
      past: h.past.slice(0, -1),
      future: h.future,
      max: h.max,
    },
    value,
  };
}
