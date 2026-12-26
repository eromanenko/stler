import {
  computeBoundsFromMask,
  computeBoundsFromRings,
  computeScrollbar,
  fitBounds,
  fitView,
  imageToScreen,
  pan,
  screenToImage,
  zoomAt,
} from '../src/selection/viewTransform';

describe('viewTransform', () => {
  it('fitView centers the image inside the viewport with symmetric offsets', () => {
    const view = fitView(200, 100, 500, 400, 24);
    const renderedW = 200 * view.scale;
    const renderedH = 100 * view.scale;
    expect(view.offsetX).toBeCloseTo((500 - renderedW) / 2, 6);
    expect(view.offsetY).toBeCloseTo((400 - renderedH) / 2, 6);
    expect(renderedW).toBeLessThanOrEqual(500 - 48 + 1e-6);
    expect(renderedH).toBeLessThanOrEqual(400 - 48 + 1e-6);
  });

  it('zoomAt keeps the screen point under the cursor fixed', () => {
    const oldView = { scale: 1.5, offsetX: 40, offsetY: -20 };
    const screenPt = { x: 250, y: 180 };
    const newView = zoomAt(oldView, 2, screenPt.x, screenPt.y);

    const imgPt = screenToImage(oldView, screenPt.x, screenPt.y);
    const mapped = imageToScreen(newView, imgPt.x, imgPt.y);

    expect(mapped.x).toBeCloseTo(screenPt.x, 6);
    expect(mapped.y).toBeCloseTo(screenPt.y, 6);
  });

  it('zoomAt clamps scale within min and max bounds', () => {
    const base = { scale: 1, offsetX: 0, offsetY: 0 };
    expect(zoomAt(base, 0.001, 0, 0).scale).toBe(0.05);
    expect(zoomAt(base, 1000, 0, 0).scale).toBe(32);
  });

  it('screenToImage composed with imageToScreen is the identity', () => {
    const view = pan({ scale: 2.25, offsetX: 17, offsetY: -33 }, 12, 8);
    const pt = { x: 123.4, y: 56.7 };
    const screen = imageToScreen(view, pt.x, pt.y);
    const roundTrip = screenToImage(view, screen.x, screen.y);
    expect(roundTrip.x).toBeCloseTo(pt.x, 6);
    expect(roundTrip.y).toBeCloseTo(pt.y, 6);
  });

  it('fitBounds centers a sub-region inside the viewport', () => {
    const view = fitBounds({ minX: 100, minY: 100, maxX: 200, maxY: 150 }, 500, 400, 50);
    const center = imageToScreen(view, 150, 125);
    expect(center.x).toBeCloseTo(250, 6);
    expect(center.y).toBeCloseTo(200, 6);
    expect(100 * view.scale).toBeLessThanOrEqual(400 + 1e-6);
    expect(50 * view.scale).toBeLessThanOrEqual(300 + 1e-6);
  });

  it('computes bounds from rings and masks and returns null when empty', () => {
    expect(computeBoundsFromRings([])).toBeNull();
    expect(
      computeBoundsFromRings([
        [
          { x: 10, y: 20 },
          { x: 50, y: 60 },
        ],
      ]),
    ).toEqual({ minX: 10, minY: 20, maxX: 50, maxY: 60 });

    const empty = new Uint8Array(16);
    expect(computeBoundsFromMask(empty, 4, 4)).toBeNull();

    const mask = new Uint8Array(16);
    mask[1 * 4 + 2] = 255;
    mask[2 * 4 + 3] = 255;
    expect(computeBoundsFromMask(mask, 4, 4)).toEqual({
      minX: 2,
      minY: 1,
      maxX: 4,
      maxY: 3,
    });
  });

  it('computeScrollbar hides when image fits and computes thumb/pos when zoomed in', () => {
    const hidden = computeScrollbar(200, 500, 150, 1);
    expect(hidden.visible).toBe(false);

    const shown = computeScrollbar(500, 400, -100, 2);
    expect(shown.visible).toBe(true);
    expect(shown.span).toBe(1000);
    expect(shown.thumbRatio).toBeCloseTo(0.4, 6);
    expect(shown.posRatio).toBeCloseTo(0.1, 6);
  });
});
