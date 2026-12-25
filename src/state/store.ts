import { create } from 'zustand';

export type Step = 'upload' | 'select' | 'svg' | 'stl';

export interface AppState {
  step: Step;
  setStep: (step: Step) => void;
}

export const useStore = create<AppState>((set) => ({
  step: 'upload',
  setStep: (step) => set({ step }),
}));
