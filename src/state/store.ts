import { create } from 'zustand';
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
}

export interface AppState {
  step: Step;
  engine: SelectionEngine;
  image: LoadedImage | null;
  mask: Uint8Array | null;
  maskVersion: number;
  history: History<Uint8Array | null>;
  tool: ActiveTool;
  brushMode: BrushMode;
  brushSize: number;
  maskOpacity: number;
  vectorSettings: VectorSettings;
  editedControlRings: Ring[] | null;
  stlSettings: StlSettings;
  setStep: (step: Step) => void;
  setEngine: (engine: SelectionEngine) => void;
  setImage: (img: LoadedImage | null) => void;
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
  setVectorSettings: (partial: Partial<VectorSettings>) => void;
  setEditedControlRings: (rings: Ring[] | null) => void;
  setStlSettings: (partial: Partial<StlSettings>) => void;
  reset: () => void;
}

export const useStore = create<AppState>((set) => ({
  step: 'upload',
  engine: 'sam',
  image: null,
  mask: null,
  maskVersion: 0,
  history: createHistory<Uint8Array | null>(30),
  tool: 'select',
  brushMode: 'add',
  brushSize: 24,
  maskOpacity: 0.45,
  vectorSettings: { epsilon: 1, smoothing: 2 },
  editedControlRings: null,
  stlSettings: { sizeMm: 30, sizeAxis: 'height', thicknessMm: 10 },
  setStep: (step) => set({ step }),
  setEngine: (engine) => set({ engine }),
  setImage: (img) =>
    set({
      image: img,
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      editedControlRings: null,
      tool: 'select',
      step: img ? 'select' : 'upload',
    }),
  setMask: (mask) =>
    set((state) => ({
      mask,
      maskVersion: state.maskVersion + 1,
      editedControlRings: null,
    })),
  touchMask: () =>
    set((state) => ({
      maskVersion: state.maskVersion + 1,
      editedControlRings: null,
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
      };
    }),
  setTool: (tool) => set({ tool }),
  setBrushMode: (brushMode) => set({ brushMode }),
  setBrushSize: (size) => set({ brushSize: clampBrushSize(size) }),
  setMaskOpacity: (opacity) => set({ maskOpacity: clampOpacity(opacity) }),
  setVectorSettings: (partial) =>
    set((state) => ({
      vectorSettings: { ...state.vectorSettings, ...partial },
      editedControlRings:
        partial.epsilon !== undefined ? null : state.editedControlRings,
    })),
  setEditedControlRings: (editedControlRings) => set({ editedControlRings }),
  setStlSettings: (partial) =>
    set((state) => ({
      stlSettings: { ...state.stlSettings, ...partial },
    })),
  reset: () =>
    set((state) => ({
      engine: state.engine,
      image: null,
      mask: null,
      maskVersion: 0,
      history: createHistory<Uint8Array | null>(30),
      editedControlRings: null,
      tool: 'select',
      step: 'upload',
    })),
}));
