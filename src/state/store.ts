import { create } from 'zustand';

export type Step = 'upload' | 'select' | 'svg' | 'stl';
export type SelectionEngine = 'sam' | 'grabcut';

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

export interface AppState {
  step: Step;
  engine: SelectionEngine;
  image: LoadedImage | null;
  mask: Uint8Array | null;
  setStep: (step: Step) => void;
  setEngine: (engine: SelectionEngine) => void;
  setImage: (img: LoadedImage | null) => void;
  setMask: (mask: Uint8Array | null) => void;
  reset: () => void;
}

export const useStore = create<AppState>((set) => ({
  step: 'upload',
  engine: 'sam',
  image: null,
  mask: null,
  setStep: (step) => set({ step }),
  setEngine: (engine) => set({ engine }),
  setImage: (img) =>
    set({
      image: img,
      mask: null,
      step: img ? 'select' : 'upload',
    }),
  setMask: (mask) => set({ mask }),
  reset: () =>
    set((state) => ({
      engine: state.engine,
      image: null,
      mask: null,
      step: 'upload',
    })),
}));
