import { create } from 'zustand';
import { normalizeAngleDeg } from '../app/imageRotate';
import { DEFAULT_MIRROR_CONFIG } from '../vector/mirror';
import type { MirrorConfig } from '../vector/mirror';
import type { Ring } from '../vector/types';
import { createHistory, popWithoutRedo, pushState, redoState, undoState } from './history';
import type { History } from './history';

export type Step = 'upload' | 'select' | 'svg' | 'stl';
export type SelectionEngine = 'sam' | 'grabcut';
export type ActiveTool = 'select' | 'brush';
export type BrushMode = 'add' | 'subtract';

export interface LoadedImage {
  id: number;
  name: string;
  originalWidth: number;
  originalHeight: number;
  width: number;
  height: number;
  scale: number;
  canvas: HTMLCanvasElement;
  imageData: ImageData;
}

function cloneMask(mask: Uint8Array | null): Uint8Array | null {
  return mask ? new Uint8Array(mask) : null;
}

function clampBrushSize(size: number): number {
  return Math.min(200, Math.max(1, Math.round(size)));
}

function clampOpacity(opacity: number): number {
  if (!Number.isFinite(opacity)) return 0.45;
  return Math.min(1, Math.max(0, opacity));
}

export interface VectorSettings {
  epsilon: number;
  smoothing: number;
}

export interface StlSettings {
  sizeMm: number;
  sizeAxis: 'width' | 'height';
  thicknessMm: number;
  bevelMm: number;
}

export interface AppState {
  step: Step;
  engine: SelectionEngine;
  sourceImage: LoadedImage | null;
  image: LoadedImage | null;
  imageRotationDeg: number;
  mask: Uint8Array | null;
  maskVersion: number;
  history: History<Uint8Array | null>;
  tool: ActiveTool;
  brushMode: BrushMode;
  brushSize: number;
  maskOpacity: number;
  maskColor: string;
  contourColor: string;
  vectorSettings: VectorSettings;
  importedSvgRings: Ring[] | null;
  editedControlRings: Ring[] | null;
  svgDrawMode: boolean;
  flatBaseY: number | null;
  mirror: MirrorConfig;
  stlSettings: StlSettings;
  setStep: (step: Step) => void;
  setEngine: (engine: SelectionEngine) => void;
  setImage: (img: LoadedImage | null) => void;
  setRotatedImage: (img: LoadedImage, angleDeg: number) => void;
  setImportedSvg: (img: LoadedImage, rings: Ring[]) => void;
  setMask: (mask: Uint8Array | null) => void;
  touchMask: () => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  cancelToHistory: () => void;
  setTool: (tool: ActiveTool) => void;
  setBrushMode: (mode: BrushMode) => void;
  setBrushSize: (size: number) => void;
  setMaskOpacity: (opacity: number) => void;
  setMaskColor: (color: string) => void;
  setContourColor: (color: string) => void;
  setVectorSettings: (partial: Partial<VectorSettings>) => void;
  setEditedControlRings: (rings: Ring[] | null) => void;
  setSvgDrawMode: (on: boolean) => void;
  setFlatBaseY: (y: number | null) => void;
  setMirror: (partial: Partial<MirrorConfig>) => void;
  setStlSettings: (partial: Partial<StlSettings>) => void;
  reset: () => void;
}

export const useStore = create<AppState>((set) => ({
  step: 'upload',
  engine: 'sam',
  sourceImage: null,
  image: null,
  imageRotationDeg: 0,
  mask: null,
  maskVersion: 0,
  history: createHistory<Uint8Array | null>(30),
  tool: 'select',
  brushMode: 'add',
  brushSize: 24,
  maskOpacity: 0.45,
  maskColor: '#3b82f6',
  contourColor: '#f5bc33',
  vectorSettings: { epsilon: 1, smoothing: 2 },
  importedSvgRings: null,
  editedControlRings: null,
  svgDrawMode: false,
  flatBaseY: null,
  mirror: { ...DEFAULT_MIRROR_CONFIG },
  stlSettings: { sizeMm: 30, sizeAxis: 'height', thicknessMm: 10, bevelMm: 0 },
  setStep: (step) => set({ step }),
  setEngine: (engine) => set({ engine }),
  setImage: (img) =>
    set({
      sourceImage: img,
      image: img,
      imageRotationDeg: 0,
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      importedSvgRings: null,
      editedControlRings: null,
      svgDrawMode: false,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
      vectorSettings: { epsilon: 1, smoothing: 2 },
      tool: 'select',
      step: img ? 'select' : 'upload',
    }),
  setRotatedImage: (img, angleDeg) =>
    set({
      image: img,
      imageRotationDeg: normalizeAngleDeg(angleDeg),
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      editedControlRings: null,
      svgDrawMode: false,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
      tool: 'select',
      step: 'select',
    }),
  setImportedSvg: (img, rings) =>
    set({
      sourceImage: null,
      image: img,
      imageRotationDeg: 0,
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      importedSvgRings: rings,
      editedControlRings: null,
      svgDrawMode: false,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
      vectorSettings: { epsilon: 0, smoothing: 0 },
      tool: 'select',
      step: 'svg',
    }),
  setMask: (mask) =>
    set((state) => ({
      mask,
      maskVersion: state.maskVersion + 1,
      editedControlRings: null,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
    })),
  touchMask: () =>
    set((state) => ({
      maskVersion: state.maskVersion + 1,
      editedControlRings: null,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
    })),
  pushHistory: () =>
    set((state) => ({
      history: pushState(state.history, cloneMask(state.mask)),
    })),
  undo: () =>
    set((state) => {
      const result = undoState(state.history, cloneMask(state.mask));
      if (!result) return state;
      return {
        history: result.history,
        mask: result.value,
        maskVersion: state.maskVersion + 1,
        editedControlRings: null,
        flatBaseY: null,
        mirror: { ...DEFAULT_MIRROR_CONFIG },
      };
    }),
  redo: () =>
    set((state) => {
      const result = redoState(state.history, cloneMask(state.mask));
      if (!result) return state;
      return {
        history: result.history,
        mask: result.value,
        maskVersion: state.maskVersion + 1,
        editedControlRings: null,
        flatBaseY: null,
        mirror: { ...DEFAULT_MIRROR_CONFIG },
      };
    }),
  cancelToHistory: () =>
    set((state) => {
      const result = popWithoutRedo(state.history);
      if (!result) return state;
      return {
        history: result.history,
        mask: result.value,
        maskVersion: state.maskVersion + 1,
        editedControlRings: null,
        flatBaseY: null,
        mirror: { ...DEFAULT_MIRROR_CONFIG },
      };
    }),
  setTool: (tool) => set({ tool }),
  setBrushMode: (brushMode) => set({ brushMode }),
  setBrushSize: (size) => set({ brushSize: clampBrushSize(size) }),
  setMaskOpacity: (opacity) => set({ maskOpacity: clampOpacity(opacity) }),
  setMaskColor: (maskColor) => set({ maskColor }),
  setContourColor: (contourColor) => set({ contourColor }),
  setVectorSettings: (partial) =>
    set((state) => ({
      vectorSettings: { ...state.vectorSettings, ...partial },
      editedControlRings:
        partial.epsilon !== undefined ? null : state.editedControlRings,
    })),
  setEditedControlRings: (editedControlRings) => set({ editedControlRings }),
  setSvgDrawMode: (svgDrawMode) => set({ svgDrawMode }),
  setFlatBaseY: (flatBaseY) => set({ flatBaseY }),
  setMirror: (partial) =>
    set((state) => ({
      mirror: { ...state.mirror, ...partial },
    })),
  setStlSettings: (partial) =>
    set((state) => ({
      stlSettings: { ...state.stlSettings, ...partial },
    })),
  reset: () =>
    set((state) => ({
      engine: state.engine,
      sourceImage: null,
      image: null,
      imageRotationDeg: 0,
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      importedSvgRings: null,
      editedControlRings: null,
      svgDrawMode: false,
      flatBaseY: null,
      mirror: { ...DEFAULT_MIRROR_CONFIG },
      vectorSettings: { epsilon: 1, smoothing: 2 },
      tool: 'select',
      step: 'upload',
    })),
}));
