import { computeProcessingSize, isAcceptedFile } from '../src/app/imageLoader';

describe('computeProcessingSize', () => {
  it('downscales landscape images larger than maxSide', () => {
    const result = computeProcessingSize(2048, 1024);
    expect(result).toEqual({ width: 1024, height: 512, scale: 0.5 });
  });

  it('does not upscale images smaller than maxSide', () => {
    const result = computeProcessingSize(800, 600);
    expect(result).toEqual({ width: 800, height: 600, scale: 1 });
  });

  it('downscales portrait images preserving aspect ratio', () => {
    const result = computeProcessingSize(1000, 3000);
    expect(result.height).toBe(1024);
    expect(result.width).toBeGreaterThanOrEqual(341);
    expect(result.width).toBeLessThanOrEqual(342);
    expect(result.scale).toBeCloseTo(1024 / 3000, 6);
  });
});

describe('isAcceptedFile', () => {
  it('accepts png, jpg, and webp mime types', () => {
    expect(isAcceptedFile({ type: 'image/png', name: 'a.png' })).toBe(true);
    expect(isAcceptedFile({ type: 'image/jpeg', name: 'a.jpg' })).toBe(true);
    expect(isAcceptedFile({ type: 'image/webp', name: 'a.webp' })).toBe(true);
  });

  it('rejects unsupported mime types and extensions', () => {
    expect(isAcceptedFile({ type: 'image/gif', name: 'a.gif' })).toBe(false);
    expect(isAcceptedFile({ type: '', name: 'a.gif' })).toBe(false);
    expect(isAcceptedFile({ type: 'application/pdf', name: 'doc.pdf' })).toBe(false);
  });

  it('falls back to file extension when mime type is empty', () => {
    expect(isAcceptedFile({ type: '', name: 'photo.JPG' })).toBe(true);
    expect(isAcceptedFile({ type: '', name: 'icon.png' })).toBe(true);
    expect(isAcceptedFile({ type: '', name: 'sticker.webp' })).toBe(true);
  });
});
