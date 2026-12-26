import cvModule from '@techstark/opencv-js';
import type { Box } from '../selection/session';

type IncomingMessage = {
  type: 'grabcut';
  id: number;
  imageId: number;
  width: number;
  height: number;
  data: Uint8ClampedArray;
  rect: Box | null;
  fg: Uint8Array | null;
  bg: Uint8Array | null;
  reset: boolean;
};

type OutgoingMessage =
  | { type: 'ready' }
  | { type: 'mask'; id: number; mask: Uint8Array }
  | { type: 'error'; id: number; message: string };

interface CvMat {
  data: Uint8Array;
  rows: number;
  cols: number;
  delete(): void;
  setTo(value: unknown): void;
}

interface CvInstance {
  Mat: {
    new (): CvMat;
    new (rows: number, cols: number, type: number): CvMat;
    zeros(rows: number, cols: number, type: number): CvMat;
  };
  Rect: new (x?: number, y?: number, width?: number, height?: number) => unknown;
  Scalar: new (v0: number) => unknown;
  CV_8UC1: number;
  CV_8UC4: number;
  CV_64FC1: number;
  COLOR_RGBA2RGB: number;
  GC_BGD: number;
  GC_FGD: number;
  GC_PR_BGD: number;
  GC_PR_FGD: number;
  GC_INIT_WITH_RECT: number;
  GC_INIT_WITH_MASK: number;
  matFromArray(rows: number, cols: number, type: number, array: ArrayLike<number>): CvMat;
  cvtColor(src: CvMat, dst: CvMat, code: number): void;
  grabCut(
    img: CvMat,
    mask: CvMat,
    rect: unknown,
    bgdModel: CvMat,
    fgdModel: CvMat,
    iterCount: number,
    mode: number,
  ): void;
  onRuntimeInitialized?: () => void;
}

let cvPromise: Promise<CvInstance> | null = null;
let cvInstance: CvInstance | null = null;

let stateImageId = -1;
let stateW = 0;
let stateH = 0;
let imgMat: CvMat | null = null;
let maskMat: CvMat | null = null;
let bgdModel: CvMat | null = null;
let fgdModel: CvMat | null = null;

function post(msg: OutgoingMessage, transfer?: Transferable[]) {
  self.postMessage(msg, transfer ? { transfer } : undefined);
}

async function getOpenCv(): Promise<CvInstance> {
  if (cvInstance) return cvInstance;
  if (!cvPromise) {
    cvPromise = (async () => {
      const mod = cvModule as unknown;
      let resolved: CvInstance;
      if (mod instanceof Promise) {
        resolved = (await mod) as CvInstance;
      } else {
        const candidate = mod as CvInstance;
        if (candidate.Mat) {
          resolved = candidate;
        } else {
          await new Promise<void>((resolve) => {
            candidate.onRuntimeInitialized = () => resolve();
          });
          resolved = candidate;
        }
      }
      cvInstance = resolved;
      post({ type: 'ready' });
      return resolved;
    })();
  }
  return cvPromise;
}

function disposeState() {
  imgMat?.delete();
  maskMat?.delete();
  bgdModel?.delete();
  fgdModel?.delete();
  imgMat = null;
  maskMat = null;
  bgdModel = null;
  fgdModel = null;
  stateImageId = -1;
  stateW = 0;
  stateH = 0;
}

function clampRect(rect: Box, width: number, height: number) {
  if (width < 2 || height < 2) {
    throw new Error('Image is too small for GrabCut');
  }
  const x1 = Math.max(0, Math.min(width - 2, Math.floor(rect.x1)));
  const y1 = Math.max(0, Math.min(height - 2, Math.floor(rect.y1)));
  const x2 = Math.max(x1 + 1, Math.min(width - 1, Math.ceil(rect.x2)));
  const y2 = Math.max(y1 + 1, Math.min(height - 1, Math.ceil(rect.y2)));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function extractMask(cv: CvInstance, mat: CvMat, pixelCount: number): Uint8Array {
  const src = mat.data;
  const out = new Uint8Array(pixelCount);
  const fgd = cv.GC_FGD;
  const prFgd = cv.GC_PR_FGD;
  for (let i = 0; i < pixelCount; i++) {
    const v = src[i];
    out[i] = v === fgd || v === prFgd ? 255 : 0;
  }
  return out;
}

async function runGrabCut(msg: IncomingMessage) {
  const cv = await getOpenCv();
  const { imageId, width, height, data, rect, fg, bg, reset } = msg;

  const needReset =
    reset ||
    !imgMat ||
    !maskMat ||
    !bgdModel ||
    !fgdModel ||
    stateImageId !== imageId ||
    stateW !== width ||
    stateH !== height;

  if (needReset) {
    disposeState();

    const rgba = cv.matFromArray(height, width, cv.CV_8UC4, data);
    const rgb = new cv.Mat();
    try {
      cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    } finally {
      rgba.delete();
    }

    imgMat = rgb;
    maskMat = new cv.Mat(height, width, cv.CV_8UC1);
    const bgdScalar = new cv.Scalar(cv.GC_BGD);
    maskMat.setTo(bgdScalar);
    bgdModel = cv.Mat.zeros(1, 65, cv.CV_64FC1);
    fgdModel = cv.Mat.zeros(1, 65, cv.CV_64FC1);
    stateImageId = imageId;
    stateW = width;
    stateH = height;

    if (!rect) {
      throw new Error('GrabCut requires a bounding box');
    }

    const r = clampRect(rect, width, height);
    const cvRect = new cv.Rect(r.x, r.y, r.w, r.h);
    cv.grabCut(imgMat, maskMat, cvRect, bgdModel, fgdModel, 5, cv.GC_INIT_WITH_RECT);
  }

  if (fg || bg) {
    if (!imgMat || !maskMat || !bgdModel || !fgdModel) {
      throw new Error('GrabCut state is not initialized');
    }
    const maskData = maskMat.data;
    const total = width * height;
    let hasHint = false;
    if (fg) {
      for (let i = 0; i < total; i++) {
        if (fg[i] !== 0) {
          maskData[i] = cv.GC_FGD;
          hasHint = true;
        }
      }
    }
    if (bg) {
      for (let i = 0; i < total; i++) {
        if (bg[i] !== 0) {
          maskData[i] = cv.GC_BGD;
          hasHint = true;
        }
      }
    }
    if (hasHint) {
      const emptyRect = new cv.Rect(0, 0, 0, 0);
      cv.grabCut(imgMat, maskMat, emptyRect, bgdModel, fgdModel, 5, cv.GC_INIT_WITH_MASK);
    }
  }

  if (!maskMat) {
    throw new Error('GrabCut produced no mask');
  }

  const out = extractMask(cv, maskMat, width * height);
  post({ type: 'mask', id: msg.id, mask: out }, [out.buffer]);
}

let queue: Promise<void> = Promise.resolve();

self.onmessage = (event: MessageEvent<IncomingMessage>) => {
  const msg = event.data;
  if (msg.type !== 'grabcut') return;
  queue = queue.then(async () => {
    try {
      await runGrabCut(msg);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      post({ type: 'error', id: msg.id, message });
    }
  });
};
