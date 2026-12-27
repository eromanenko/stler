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
      bevelMm: 0,
    });

    useStore.getState().setStlSettings({ thicknessMm: 6.5, sizeAxis: 'width', bevelMm: 0.5 });
    expect(useStore.getState().stlSettings).toEqual({
      sizeMm: 30,
      sizeAxis: 'width',
      thicknessMm: 6.5,
      bevelMm: 0.5,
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

  it('setImportedSvg jumps to svg step with zero simplify/smooth and clears on setImage/reset', () => {
    const rings = [
      [
        { x: 48, y: 48 },
        { x: 148, y: 48 },
        { x: 148, y: 148 },
      ],
    ];
    const svgImage = {
      id: 10,
      name: 'token',
      originalWidth: 100,
      originalHeight: 100,
      width: 196,
      height: 196,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage;

    useStore.getState().setMask(new Uint8Array([255]));
    useStore.getState().setImportedSvg(svgImage, rings);

    expect(useStore.getState().step).toBe('svg');
    expect(useStore.getState().image).toBe(svgImage);
    expect(useStore.getState().mask).toBeNull();
    expect(useStore.getState().importedSvgRings).toEqual(rings);
    expect(useStore.getState().vectorSettings).toEqual({ epsilon: 0, smoothing: 0 });

    useStore.getState().reset();
    expect(useStore.getState().importedSvgRings).toBeNull();
    expect(useStore.getState().vectorSettings).toEqual({ epsilon: 1, smoothing: 2 });

    useStore.getState().setImportedSvg(svgImage, rings);
    useStore.getState().setImage({ ...svgImage, id: 11, name: 'photo' });
    expect(useStore.getState().importedSvgRings).toBeNull();
    expect(useStore.getState().vectorSettings).toEqual({ epsilon: 1, smoothing: 2 });
    expect(useStore.getState().step).toBe('select');
  });

  it('manages flatBaseY and resets it on setMask, setImage, setImportedSvg, and reset', () => {
    const dummyImg = {
      id: 20,
      name: 'meeple',
      originalWidth: 100,
      originalHeight: 100,
      width: 100,
      height: 100,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage;

    expect(useStore.getState().flatBaseY).toBeNull();

    useStore.getState().setFlatBaseY(85.5);
    expect(useStore.getState().flatBaseY).toBe(85.5);

    useStore.getState().setMask(new Uint8Array([255]));
    expect(useStore.getState().flatBaseY).toBeNull();

    useStore.getState().setFlatBaseY(70);
    useStore.getState().setImage(dummyImg);
    expect(useStore.getState().flatBaseY).toBeNull();

    useStore.getState().setFlatBaseY(60);
    useStore.getState().setImportedSvg(dummyImg, [
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
      ],
    ]);
    expect(useStore.getState().flatBaseY).toBeNull();

    useStore.getState().setFlatBaseY(50);
    useStore.getState().reset();
    expect(useStore.getState().flatBaseY).toBeNull();
  });

  it('manages mirror config and resets it on setMask, setImage, setImportedSvg, and reset', () => {
    const dummyImg = {
      id: 30,
      name: 'shield',
      originalWidth: 100,
      originalHeight: 100,
      width: 100,
      height: 100,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage;

    expect(useStore.getState().mirror).toEqual({
      verticalX: null,
      verticalSide: 'left',
      horizontalY: null,
      horizontalSide: 'top',
    });

    useStore.getState().setMirror({ verticalX: 50, verticalSide: 'right' });
    expect(useStore.getState().mirror).toEqual({
      verticalX: 50,
      verticalSide: 'right',
      horizontalY: null,
      horizontalSide: 'top',
    });

    useStore.getState().setMask(new Uint8Array([255]));
    expect(useStore.getState().mirror.verticalX).toBeNull();
    expect(useStore.getState().mirror.verticalSide).toBe('left');

    useStore.getState().setMirror({ horizontalY: 45, horizontalSide: 'bottom' });
    useStore.getState().setImage(dummyImg);
    expect(useStore.getState().mirror.horizontalY).toBeNull();
    expect(useStore.getState().mirror.horizontalSide).toBe('top');

    useStore.getState().setMirror({ verticalX: 55 });
    useStore.getState().setImportedSvg(dummyImg, [
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
      ],
    ]);
    expect(useStore.getState().mirror.verticalX).toBeNull();

    useStore.getState().setMirror({ verticalX: 40, horizontalY: 60 });
    useStore.getState().reset();
    expect(useStore.getState().mirror).toEqual({
      verticalX: null,
      verticalSide: 'left',
      horizontalY: null,
      horizontalSide: 'top',
    });
  });

  it('tracks sourceImage and imageRotationDeg across setImage, setRotatedImage, and reset', () => {
    const orig = {
      id: 40,
      name: 'photo',
      originalWidth: 400,
      originalHeight: 200,
      width: 400,
      height: 200,
      scale: 1,
      canvas: {} as HTMLCanvasElement,
      imageData: {} as ImageData,
    } as LoadedImage;
    const rot = { ...orig, id: 41, originalWidth: 200, originalHeight: 400, width: 200, height: 400 };

    useStore.getState().setImage(orig);
    expect(useStore.getState().sourceImage).toBe(orig);
    expect(useStore.getState().image).toBe(orig);
    expect(useStore.getState().imageRotationDeg).toBe(0);

    useStore.getState().setMask(new Uint8Array([255]));
    useStore.getState().setFlatBaseY(100);
    useStore.getState().setMirror({ verticalX: 50 });
    useStore.getState().setRotatedImage(rot, 270);

    expect(useStore.getState().sourceImage).toBe(orig);
    expect(useStore.getState().image).toBe(rot);
    expect(useStore.getState().imageRotationDeg).toBe(-90);
    expect(useStore.getState().mask).toBeNull();
    expect(useStore.getState().flatBaseY).toBeNull();
    expect(useStore.getState().mirror.verticalX).toBeNull();
    expect(useStore.getState().step).toBe('select');

    useStore.getState().reset();
    expect(useStore.getState().sourceImage).toBeNull();
    expect(useStore.getState().imageRotationDeg).toBe(0);
  });

  it('stores maskColor and contourColor and preserves them across reset', () => {
    expect(useStore.getState().maskColor).toBe('#3b82f6');
    expect(useStore.getState().contourColor).toBe('#f5bc33');

    useStore.getState().setMaskColor('#ef4444');
    useStore.getState().setContourColor('#22c55e');
    expect(useStore.getState().maskColor).toBe('#ef4444');
    expect(useStore.getState().contourColor).toBe('#22c55e');

    useStore.getState().reset();
    expect(useStore.getState().maskColor).toBe('#ef4444');
    expect(useStore.getState().contourColor).toBe('#22c55e');
  });
});
