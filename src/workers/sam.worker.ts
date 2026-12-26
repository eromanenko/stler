import { AutoProcessor, RawImage, SamModel, Tensor, env } from '@huggingface/transformers';
import { pickBestMask } from '../selection/samPrompt';

const MODEL_ID = 'Xenova/slimsam-77-uniform';

type IncomingMessage =
  | { type: 'init' }
  | { type: 'embed'; id: number; width: number; height: number; data: Uint8ClampedArray }
  | { type: 'decode'; id: number; coords: number[]; labels: number[] };

type OutgoingMessage =
  | { type: 'progress'; file: string; progress: number; status: string }
  | { type: 'ready'; device: 'webgpu' | 'wasm' }
  | { type: 'embedded'; id: number; reshaped: [number, number] }
  | { type: 'mask'; id: number; mask: Uint8Array; score: number }
  | { type: 'error'; id?: number; message: string };

interface SamProcessorInstance {
  (image: RawImage): Promise<{
    pixel_values: Tensor;
    original_sizes: [number, number][];
    reshaped_input_sizes: [number, number][];
  }>;
  post_process_masks: (
    masks: Tensor,
    original_sizes: [number, number][],
    reshaped_input_sizes: [number, number][],
  ) => Promise<Tensor[]>;
}

let model: SamModel | null = null;
let processor: SamProcessorInstance | null = null;
let activeDevice: 'webgpu' | 'wasm' | null = null;

let imageEmbeddings: {
  image_embeddings: Tensor;
  image_positional_embeddings: Tensor;
} | null = null;
let originalSizes: [number, number][] | null = null;
let reshapedInputSizes: [number, number][] | null = null;
let embeddedWidth = 0;
let embeddedHeight = 0;

let queue: Promise<void> = Promise.resolve();

function disposeTensor(t: unknown): void {
  (t as { dispose?: () => void } | null | undefined)?.dispose?.();
}

function post(msg: OutgoingMessage, transfer?: Transferable[]) {
  self.postMessage(msg, transfer ? { transfer } : undefined);
}

function forwardProgress(info: unknown) {
  if (!info || typeof info !== 'object') return;
  const record = info as Record<string, unknown>;
  const file = typeof record.file === 'string' ? record.file : '';
  const status = typeof record.status === 'string' ? record.status : '';
  const rawProgress = typeof record.progress === 'number' ? record.progress : 0;
  const progress = Math.max(0, Math.min(100, rawProgress));
  post({ type: 'progress', file, progress, status });
}

async function initModel() {
  if (model && processor && activeDevice) {
    post({ type: 'ready', device: activeDevice });
    return;
  }

  env.allowLocalModels = false;

  const loadedProcessor = (await AutoProcessor.from_pretrained(MODEL_ID, {
    progress_callback: forwardProgress,
  })) as unknown as SamProcessorInstance;

  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  let loadedModel: SamModel | null = null;
  let device: 'webgpu' | 'wasm' = 'wasm';

  if (hasWebGpu) {
    try {
      loadedModel = (await SamModel.from_pretrained(MODEL_ID, {
        device: 'webgpu',
        dtype: 'fp32',
        progress_callback: forwardProgress,
      })) as SamModel;
      device = 'webgpu';
    } catch {
      loadedModel = null;
    }
  }

  if (!loadedModel) {
    loadedModel = (await SamModel.from_pretrained(MODEL_ID, {
      device: 'wasm',
      dtype: 'q8',
      progress_callback: forwardProgress,
    })) as SamModel;
    device = 'wasm';
  }

  processor = loadedProcessor;
  model = loadedModel;
  activeDevice = device;
  post({ type: 'ready', device });
}

async function embedImage(id: number, width: number, height: number, data: Uint8ClampedArray) {
  if (!model || !processor) {
    await initModel();
  }
  if (!model || !processor) {
    throw new Error('SAM model failed to initialize');
  }

  const raw = new RawImage(data, width, height, 4).rgb();
  const inputs = await processor(raw);
  let embeddings: {
    image_embeddings: Tensor;
    image_positional_embeddings: Tensor;
  };
  try {
    embeddings = await model.get_image_embeddings({ pixel_values: inputs.pixel_values });
  } finally {
    disposeTensor(inputs.pixel_values);
  }

  if (imageEmbeddings) {
    disposeTensor(imageEmbeddings.image_embeddings);
    disposeTensor(imageEmbeddings.image_positional_embeddings);
  }

  imageEmbeddings = embeddings;
  originalSizes = inputs.original_sizes;
  reshapedInputSizes = inputs.reshaped_input_sizes;
  embeddedWidth = width;
  embeddedHeight = height;

  const firstReshaped = inputs.reshaped_input_sizes[0];
  const reshaped: [number, number] = [Number(firstReshaped[0]), Number(firstReshaped[1])];
  post({ type: 'embedded', id, reshaped });
}

async function decodePrompt(id: number, coords: number[], labels: number[]) {
  if (!model || !processor) {
    throw new Error('SAM model is not initialized');
  }
  if (!imageEmbeddings || !originalSizes || !reshapedInputSizes) {
    throw new Error('Image has not been embedded yet');
  }

  const n = labels.length;
  if (n === 0 || coords.length !== n * 2) {
    throw new Error('Invalid SAM prompt arrays');
  }

  const input_points = new Tensor('float32', Float32Array.from(coords), [1, 1, n, 2]);
  const input_labels = new Tensor(
    'int64',
    BigInt64Array.from(labels.map((l) => BigInt(l))),
    [1, 1, n],
  );

  let outputs: { iou_scores: Tensor; pred_masks: Tensor } | undefined;
  let processed: Tensor[] | undefined;

  try {
    outputs = (await model({
      ...imageEmbeddings,
      input_points,
      input_labels,
    })) as { iou_scores: Tensor; pred_masks: Tensor };

    const scoresData = outputs.iou_scores.data as ArrayLike<number>;
    const bestIdx = pickBestMask(scoresData);
    const score = Number(scoresData[bestIdx] ?? 0);

    processed = await processor.post_process_masks(
      outputs.pred_masks,
      originalSizes,
      reshapedInputSizes,
    );
    const maskTensor = processed[0];
    const dims = maskTensor.dims;
    const numMasks = dims.length === 4 ? dims[1] : dims[0];
    const h = dims[dims.length - 2] ?? embeddedHeight;
    const w = dims[dims.length - 1] ?? embeddedWidth;
    const channelIdx = Math.min(bestIdx, Math.max(0, numMasks - 1));
    const area = w * h;
    const offset = channelIdx * area;
    const src = maskTensor.data as ArrayLike<number | boolean>;

    const outMask = new Uint8Array(area);
    for (let i = 0; i < area; i++) {
      const v = src[offset + i];
      outMask[i] = v === true || (typeof v === 'number' && v > 0) ? 255 : 0;
    }

    post({ type: 'mask', id, mask: outMask, score }, [outMask.buffer]);
  } finally {
    disposeTensor(input_points);
    disposeTensor(input_labels);
    disposeTensor(outputs?.pred_masks);
    disposeTensor(outputs?.iou_scores);
    if (processed) {
      for (const tensor of processed) {
        disposeTensor(tensor);
      }
    }
  }
}

self.onmessage = (event: MessageEvent<IncomingMessage>) => {
  const msg = event.data;
  queue = queue.then(async () => {
    try {
      if (msg.type === 'init') {
        await initModel();
      } else if (msg.type === 'embed') {
        await embedImage(msg.id, msg.width, msg.height, msg.data);
      } else if (msg.type === 'decode') {
        await decodePrompt(msg.id, msg.coords, msg.labels);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      post({
        type: 'error',
        id: 'id' in msg ? msg.id : undefined,
        message,
      });
    }
  });
};
