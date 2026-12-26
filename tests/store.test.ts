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

  it('supports pushHistory, undo, redo, cancelToHistory, and resets history on setImage', () => {
    const m1 = new Uint8Array([255, 0]);
    const m2 = new Uint8Array([0, 255]);
    const m3 = new Uint8Array([255, 255]);

    useStore.getState().setMask(m1);
    useStore.getState().pushHistory();
    useStore.getState().setMask(m2);

    useStore.getState().undo();
    expect(Array.from(useStore.getState().mask!)).toEqual([255, 0]);
    expect(useStore.getState().history.future).toHaveLength(1);

    useStore.getState().redo();
    expect(Array.from(useStore.getState().mask!)).toEqual([0, 255]);
    expect(useStore.getState().history.future).toHaveLength(0);

    // cancelToHistory restores without adding to future (redo stays disabled)
    useStore.getState().pushHistory();
    useStore.getState().setMask(m3);
    useStore.getState().cancelToHistory();
    expect(Array.from(useStore.getState().mask!)).toEqual([0, 255]);
    expect(useStore.getState().history.future).toHaveLength(0);

    // setImage resets history, maskVersion, and tool
    useStore.getState().setTool('brush');
    useStore.getState().setImage({
      id: 2,
      name: 'other',
      originalWidth: 100,
      originalHeight: 100,
      width: 100,
      height: 100,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage);
    expect(useStore.getState().history.past).toHaveLength(0);
    expect(useStore.getState().history.future).toHaveLength(0);
    expect(useStore.getState().maskVersion).toBe(0);
    expect(useStore.getState().tool).toBe('select');
  });

  it('has default stlSettings and updates them partially via setStlSettings', () => {
    expect(useStore.getState().stlSettings).toEqual({
      sizeMm: 30,
      sizeAxis: 'height',
      thicknessMm: 10,
    });

    useStore.getState().setStlSettings({ thicknessMm: 6.5, sizeAxis: 'width' });
    expect(useStore.getState().stlSettings).toEqual({
      sizeMm: 30,
      sizeAxis: 'width',
      thicknessMm: 6.5,
    });
  });

  it('defaults maskOpacity to 0.45 and clamps updates to [0, 1]', () => {
    expect(useStore.getState().maskOpacity).toBe(0.45);

    useStore.getState().setMaskOpacity(0.8);
    expect(useStore.getState().maskOpacity).toBe(0.8);

    useStore.getState().setMaskOpacity(1.5);
    expect(useStore.getState().maskOpacity).toBe(1);

    useStore.getState().setMaskOpacity(-0.2);
    expect(useStore.getState().maskOpacity).toBe(0);
  });

  it('preserves editedControlRings on smoothing change and clears on epsilon or setMask', () => {
    const rings = [
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
      ],
    ];
    useStore.getState().setEditedControlRings(rings);
    expect(useStore.getState().editedControlRings).toEqual(rings);

    useStore.getState().setVectorSettings({ smoothing: 4 });
    expect(useStore.getState().editedControlRings).toEqual(rings);

    useStore.getState().setVectorSettings({ epsilon: 2 });
    expect(useStore.getState().editedControlRings).toBeNull();

    useStore.getState().setEditedControlRings(rings);
    useStore.getState().setMask(new Uint8Array([255]));
    expect(useStore.getState().editedControlRings).toBeNull();
  });
});
