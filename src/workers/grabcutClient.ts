import type { Box } from '../selection/session';

export interface GrabCutArgs {
  imageId: number;
  imageData: ImageData;
  rect: Box | null;
  fg: Uint8Array | null;
  bg: Uint8Array | null;
  reset: boolean;
}

type WorkerOutgoing =
  | { type: 'ready' }
  | { type: 'mask'; id: number; mask: Uint8Array }
  | { type: 'error'; id: number; message: string };

interface PendingRequest {
  resolve: (mask: Uint8Array) => void;
  reject: (err: Error) => void;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, PendingRequest>();

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./opencv.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<WorkerOutgoing>) => {
    const msg = event.data;
    if (msg.type === 'ready') return;
    const req = pending.get(msg.id);
    if (!req) return;
    pending.delete(msg.id);
    if (msg.type === 'mask') {
      req.resolve(msg.mask);
    } else if (msg.type === 'error') {
      req.reject(new Error(msg.message));
    }
  };
  worker.onerror = (event) => {
    const err = new Error(event.message || 'OpenCV worker error');
    worker?.terminate();
    worker = null;
    for (const [, req] of pending) {
      req.reject(err);
    }
    pending.clear();
  };
  return worker;
}

export function runGrabCut(args: GrabCutArgs): Promise<Uint8Array> {
  const w = ensureWorker();
  const id = nextId++;
  const dataCopy = new Uint8ClampedArray(args.imageData.data);
  const fgCopy = args.fg ? new Uint8Array(args.fg) : null;
  const bgCopy = args.bg ? new Uint8Array(args.bg) : null;

  const transfer: Transferable[] = [dataCopy.buffer];
  if (fgCopy) transfer.push(fgCopy.buffer);
  if (bgCopy) transfer.push(bgCopy.buffer);

  return new Promise<Uint8Array>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w.postMessage(
      {
        type: 'grabcut',
        id,
        imageId: args.imageId,
        width: args.imageData.width,
        height: args.imageData.height,
        data: dataCopy,
        rect: args.rect,
        fg: fgCopy,
        bg: bgCopy,
        reset: args.reset,
      },
      transfer,
    );
  });
}
