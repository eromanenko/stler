import { create } from 'zustand';

export type Step = 'upload' | 'select' | 'svg' | 'stl';

export interface LoadedImage {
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
  image: LoadedImage | null;
  mask: Uint8Array | null;
  setStep: (step: Step) => void;
  setImage: (img: LoadedImage | null) => void;
  setMask: (mask: Uint8Array | null) => void;
  reset: () => void;
}

export const useStore = create<AppState>((set) => ({
  step: 'upload',
  image: null,
  mask: null,
  setStep: (step) => set({ step }),
  setImage: (img) =>
    set({
      image: img,
      mask: null,
      step: img ? 'select' : 'upload',
    }),
  setMask: (mask) => set({ mask }),
  reset: () =>
    set({
      image: null,
      mask: null,
      step: 'upload',
    }),
}));
