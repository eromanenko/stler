export interface SamProgress {
  file: string;
  progress: number;
  status: string;
}

export interface SamDecodeResult {
  mask: Uint8Array;
  score: number;
}

export interface CachedSamState {
  device: 'webgpu' | 'wasm' | null;
  reshaped: [number, number] | null;
}

type WorkerOutgoing =
  | { type: 'progress'; file: string; progress: number; status: string }
  | { type: 'ready'; device: 'webgpu' | 'wasm' }
  | { type: 'embedded'; id: number; reshaped: [number, number] }
  | { type: 'mask'; id: number; mask: Uint8Array; score: number }
  | { type: 'error'; id?: number; message: string };

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, PendingRequest>();
let initPromise: Promise<'webgpu' | 'wasm'> | null = null;
let initResolve: ((device: 'webgpu' | 'wasm') => void) | null = null;
let initReject: ((err: Error) => void) | null = null;
let resolvedDevice: 'webgpu' | 'wasm' | null = null;
let cachedEmbed: {
  imageId: number;
  promise: Promise<[number, number]>;
  reshaped: [number, number] | null;
} | null = null;
let progressListener: ((info: SamProgress) => void) | null = null;

function rejectPendingInit(err: Error) {
  if (initReject) {
    initReject(err);
    initResolve = null;
    initReject = null;
    initPromise = null;
  }
}

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./sam.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<WorkerOutgoing>) => {
    const msg = event.data;
    if (msg.type === 'progress') {
      progressListener?.({ file: msg.file, progress: msg.progress, status: msg.status });
      return;
    }
    if (msg.type === 'ready') {
      resolvedDevice = msg.device;
      initResolve?.(msg.device);
      initResolve = null;
      initReject = null;
      return;
    }
    if (msg.type === 'embedded') {
      const req = pending.get(msg.id);
      if (req) {
        pending.delete(msg.id);
        req.resolve(msg.reshaped);
      }
      return;
    }
    if (msg.type === 'mask') {
      const req = pending.get(msg.id);
      if (req) {
        pending.delete(msg.id);
        req.resolve({ mask: msg.mask, score: msg.score });
      }
      return;
    }
    if (msg.type === 'error') {
      const err = new Error(msg.message);
      if (msg.id !== undefined) {
        const req = pending.get(msg.id);
        if (req) {
          pending.delete(msg.id);
          req.reject(err);
        }
      }
      rejectPendingInit(err);
    }
  };
  worker.onerror = (event) => {
    const err = new Error(event.message || 'SAM worker error');
    worker?.terminate();
    worker = null;
    resolvedDevice = null;
    cachedEmbed = null;
    rejectPendingInit(err);
    for (const [, req] of pending) {
      req.reject(err);
    }
    pending.clear();
  };
  return worker;
}

export function getCachedSamState(imageId: number): CachedSamState {
  return {
    device: resolvedDevice,
    reshaped: cachedEmbed && cachedEmbed.imageId === imageId ? cachedEmbed.reshaped : null,
  };
}

export function initSam(onProgress?: (info: SamProgress) => void): Promise<'webgpu' | 'wasm'> {
  if (onProgress) {
    progressListener = onProgress;
  }
  if (initPromise) return initPromise;
  const w = ensureWorker();
  initPromise = new Promise<'webgpu' | 'wasm'>((resolve, reject) => {
    initResolve = resolve;
    initReject = reject;
  });
  w.postMessage({ type: 'init' });
  return initPromise;
}

export function embedImage(imageId: number, imageData: ImageData): Promise<[number, number]> {
  if (cachedEmbed && cachedEmbed.imageId === imageId) {
    return cachedEmbed.promise;
  }

  const w = ensureWorker();
  const id = nextId++;
  const copy = new Uint8ClampedArray(imageData.data);
  const promise = new Promise<[number, number]>((resolve, reject) => {
    pending.set(id, {
      resolve: (val) => resolve(val as [number, number]),
      reject,
    });
    w.postMessage(
      {
        type: 'embed',
        id,
        width: imageData.width,
        height: imageData.height,
        data: copy,
      },
      [copy.buffer],
    );
  });

  const entry: {
    imageId: number;
    promise: Promise<[number, number]>;
    reshaped: [number, number] | null;
  } = { imageId, promise, reshaped: null };
  cachedEmbed = entry;

  promise.then(
    (reshaped) => {
      if (cachedEmbed === entry) {
        entry.reshaped = reshaped;
      }
    },
    () => {
      if (cachedEmbed === entry) {
        cachedEmbed = null;
      }
    },
  );

  return promise;
}

export function decodeSam(coords: number[], labels: number[]): Promise<SamDecodeResult> {
  const w = ensureWorker();
  const id = nextId++;
  return new Promise<SamDecodeResult>((resolve, reject) => {
    pending.set(id, {
      resolve: (val) => resolve(val as SamDecodeResult),
      reject,
    });
    w.postMessage({ type: 'decode', id, coords, labels });
  });
}
