import {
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
});
