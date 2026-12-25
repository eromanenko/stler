import { useStore } from '../src/state/store';
import type { LoadedImage } from '../src/state/store';

describe('useStore', () => {
  beforeEach(() => {
    useStore.getState().reset();
  });

  it('starts on the upload step and updates via setStep', () => {
    expect(useStore.getState().step).toBe('upload');

    useStore.getState().setStep('select');
    expect(useStore.getState().step).toBe('select');

    useStore.getState().setStep('svg');
    expect(useStore.getState().step).toBe('svg');

    useStore.getState().setStep('stl');
    expect(useStore.getState().step).toBe('stl');
  });

  it('setImage sets step to select and resets mask; reset returns to upload', () => {
    const fakeImage = {
      id: 1,
      name: 'meeple',
      originalWidth: 800,
      originalHeight: 600,
      width: 800,
      height: 600,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage;

    useStore.getState().setMask(new Uint8Array([255, 0]));
    useStore.getState().setImage(fakeImage);

    expect(useStore.getState().image).toBe(fakeImage);
    expect(useStore.getState().mask).toBeNull();
    expect(useStore.getState().step).toBe('select');

    useStore.getState().setMask(new Uint8Array([0, 255]));
    useStore.getState().reset();

    expect(useStore.getState().image).toBeNull();
    expect(useStore.getState().mask).toBeNull();
    expect(useStore.getState().step).toBe('upload');
  });
});
