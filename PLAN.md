# STLer — Image → SVG → STL web app

Upload an image, select a shape (Photoshop-like object selection), convert it to SVG, set a thickness, extrude it to STL, preview it in 3D and download it.
Main use case (see `examples/`): board-game meeples. The examples include photos on a white background, flat icons with outlines, and sticker sheets with many figures.

## Decisions
| Topic | Decision |
|---|---|
| Architecture | 100% client-side static site (no backend). Can be deployed to GitHub Pages. |
| Stack | React 18 + TypeScript + Vite, Zustand (state), Vitest (tests) |
| Selection | **SAM** (SlimSAM / MobileSAM via `@huggingface/transformers`, WebGPU → WASM fallback) in a Web Worker. Fallback/alternative: **GrabCut** via OpenCV.js (`@techstark/opencv-js`), the same classical algorithm Photocraft uses (GMM + graph-cut). |
| Vectorization | OpenCV.js `findContours` (RETR_CCOMP, keeps holes) → `approxPolyDP` simplification → Chaikin smoothing → SVG `<path fill-rule="evenodd">` |
| 3D | three.js `SVGLoader.createShapes` → `ExtrudeGeometry` → `STLExporter` (binary). Preview: `@react-three/fiber` + `@react-three/drei` `OrbitControls` |
| UI language | English |

## MVP scope
1. Upload an image (drag & drop / file picker / paste; png, jpg, webp).
2. Object selection:
   - Click = positive point, Alt+click = negative point, drag = bounding box (as in Photoshop Object Selection).
   - Shift = add to the selection, Alt = subtract from it.
   - Hover preview of the predicted mask (optional, if fast enough).
   - Toggle between the SAM and GrabCut engines.
3. **Brush refinement** of the mask (add/subtract, adjustable size), plus undo/redo.
4. Mask cleanup: fill holes (toggle), remove small islands.
5. **Convert to SVG** button (active once a mask exists). Sliders: simplification (epsilon) and smoothing (Chaikin iterations). Live SVG overlay on the image. Download SVG.
6. **Extrude to STL** button (active once an SVG exists). Inputs: thickness (mm) and **real size in mm** (width or height, aspect ratio locked).
7. 3D preview with orbit, zoom and pan, plus a **Download STL** button.

## Later (post-MVP)
- Bevel/rounded edges; multiple figures at once (sticker sheets → separate STLs or one plate); 3MF/OBJ export; Ukrainian localization; keyhole/stand/base options; magnetic-lasso tool; PWA/offline model cache.

## Architecture
```
src/
  app/            App shell, step wizard (Upload → Select → SVG → STL)
  state/          Zustand store: image, mask (Uint8Array), svg string, geometry, settings
  workers/
    sam.worker.ts       load model, encode image once, decode per prompt
    opencv.worker.ts    grabCut, contours, morphology
  selection/      canvas overlay, prompt handling, brush, undo stack
  vector/         maskToContours, simplify, chaikin, contoursToSvg
  mesh/           svgToShapes, extrude, exportStl, meshChecks
  viewer/         R3F scene (Viewer.tsx)
  ui/             toolbar, sliders, buttons
tests/
```
Data flow: `ImageBitmap → (worker) embeddings → mask (W×H Uint8) → contours (with holes) → SVG path → THREE.Shape[] → ExtrudeGeometry (mm) → binary STL Blob`.

## Phases
### Phase 0: Scaffold
- `npm create vite@latest` (react-ts), ESLint/Prettier, Vitest, Zustand, three, @react-three/fiber, @react-three/drei, @huggingface/transformers, @techstark/opencv-js.
- Done when: `npm run dev`, `npm run build` and `npm test` all pass.

### Phase 1: Upload + canvas
- Image loading, downscaling for processing (max side 1024 px, keep the original scale factor), zoom/pan canvas with a mask overlay layer.

### Phase 2: Selection engines
- SAM worker: model `Xenova/slimsam-77-uniform` (quantized, about 10–15 MB, cached by the browser). Call `get_image_embeddings` once per image; per prompt, run the decoder with points/labels/box; pick the mask with the best `iou_scores`; upscale to image size.
- Show model-download progress. Use WebGPU when `navigator.gpu` exists, else WASM single-thread (GitHub Pages cannot send COOP/COEP headers, so no multithreading).
- GrabCut worker: `cv.grabCut` with GC_INIT_WITH_RECT from the box, then GC_INIT_WITH_MASK for refinement strokes; 5 iterations.
- Combine modes (new/add/subtract) applied to the current mask.
- Done when: a single click selects a meeple in `examples/images (3).jpg`, `images (1).jpg` and `images.jpg`.

### Phase 3: Refinement
- Brush add/subtract on the mask, undo/redo (snapshot stack, max 30), fill holes, remove islands smaller than N px.

### Phase 4: Mask → SVG
- Pure-TS marching squares (OpenCV not needed), Douglas–Peucker simplification, Chaikin smoothing (0–4 iterations), outer contours + holes → one path with `fill-rule="evenodd"`, viewBox = original image size.
- Unit tests: a square mask with a hole gives 2 subpaths; the area stays within ±3%.

### Phase 5: SVG → STL
- `SVGLoader.parse` → `SVGLoader.createShapes(path)` (handles holes) → scale px→mm so the bounding box matches the user's size → flip Y (SVG y points down) → `ExtrudeGeometry({ depth: thickness, bevelEnabled: false, curveSegments: 12 })` → center on XY, base at Z=0 → `STLExporter.parse(mesh, { binary: true })`.
- Mesh checks (unit test): watertight (every edge shared by exactly 2 triangles), bbox = width × height × thickness ±0.01 mm, no NaN.

### Phase 6: 3D preview + download
- R3F canvas, OrbitControls, grid with mm units, dimensions label, Download STL (`<name>.stl`) and Download SVG.

### Phase 7: Polish & deploy
- Step wizard UX, keyboard shortcuts, error states (model failed → offer GrabCut), GitHub Pages workflow (`base` in vite config).

## Verification
- `npm test`: vector + mesh unit tests.
- Manual end-to-end test on every file in `examples/`; open the resulting STL in a slicer (PrusaSlicer/Cura) with no errors reported.
- `npm run build` produces a static `dist/` that works when served by `npx vite preview`.

## Risks / notes
- Clipped or overlapping contours or self-intersections after smoothing → apply smoothing before scaling and drop degenerate polygons (< 3 points or area < 1 px²).
- Thin parts (meeple arms at small sizes) can be thinner than the printable minimum → warn when a feature is narrower than 1 mm (later).
- Shadows in photos (`images (1).jpg`) get included in the selection → negative clicks / brush.
- Sticker sheets (`images (5).jpg`, `pic5395298.webp`) contain many objects → MVP selects one at a time; multi-object comes later.


## Backlog (ordered from simplest to most complex)

1. **Change color of contour and mask fill** *(Done)*
   - Swatch presets / color picker in the Select panel (mask overlay color) and SVG panel (contour stroke & fill color), stored in Zustand so high-contrast colors can be chosen against blue/yellow/red figures.

2. **Animated hint mascot** *(Done)*
   - Pure CSS animations on `MeepleMascot`: gentle idle bobbing, periodic eye blink, and a subtle happy hop on step transitions (respecting `prefers-reduced-motion`).

3. **Rotate loaded image** *(Done)*
   - Rotate the loaded image canvas (90° CW/CCW buttons, plus optional fine-angle slider e.g. `-45°..+45°` for straightening tilted photos), resetting mask/embeddings cleanly when rotated.

4. **Choose SVG button near Choose image (jump to Step 3)** *(Done)*
   - Add a **Choose SVG** button next to **Choose image** on Step 1. Parse the uploaded `.svg` via `svgToShapes` → extract outer contours & holes into `importedSvgRings` (in SVG coordinates) and allow Step 3 (SVG) and Step 4 (STL) to work cleanly without a raster background image.

5. **Cut SVG by horizontal line for flat meeple feet** *(Done)*
   - Interactive draggable horizontal cut line (`y = cutY`) on Step 3 that slices all contours against the half-plane `y <= cutY` via exact half-plane polygon clipping (applied post-Chaikin so the flat base is not rounded).

6. **Vertical & horizontal mirror lines for symmetric contours** *(Done)*
   - Interactive vertical and/or horizontal mirror axis lines on Step 3 that reflect one half of the contour across the axis to produce a perfectly symmetric outline (with side toggle, e.g. mirror left→right or right→left, top→bottom or bottom→top).

7. **Manually draw contour** *(Done)*
   - Interactive polygon/pen drawing mode (click to place vertices, close on first vertex or `Enter`; optional freehand stroke simplified with Douglas–Peucker), supporting both new outer contours and interior holes (`fill-rule="evenodd"`).

8. **Beveled / chamfered edges (Step 4)** *(Done)*
   - Optional **Edge bevel** slider using Three.js `ExtrudeGeometry` bevel options (clamped safely to thickness and shape span) for smooth, wood-like meeple and token edges.

9. **Board-game size presets (Step 4)** *(Done)*
   - One-click chips for **Classic Meeple (`16 mm`)**, **Chunky Meeple (`24 mm`)**, **Token / Coin (`22 × 4 mm`)**, and **Standee (`35 × 3 mm`)**.

10. **PWA / offline install** *(Easy)*
    - Add a web manifest and service worker so STLer can be installed like a desktop app and used offline once the AI model is cached.

11. **Session auto-save (IndexedDB / localStorage)** *(Easy–Medium)*
    - Preserve the current image, mask, and vector edits across accidental page reloads.

12. **Quick token shapes (Circle / Hex / Octagon / Shield)** *(Easy–Medium)*
    - Drop a clean geometric base or cutout ring on Step 3 for circular or hexagonal game tokens with custom icons/holes inside.

13. **Freehand draw mode** *(Easy–Medium)*
    - Drag to sketch a contour freehand and auto-simplify on release (complementing click-to-place polygon corners).

14. **Standee / pedestal base** *(Medium)*
    - Toggle to attach a circular, square, or hex base (configurable diameter & height) beneath the figure so narrow silhouettes stand cleanly on the table.

15. **Thin-feature printability warning** *(Medium)*
    - Flag when narrow parts (arms, hats, swords) fall below `~1.0 mm` at the chosen size before slicing on a `0.4 mm` nozzle.

16. **Contour offset / expand / shrink (`± px`)** *(Medium)*
    - Thicken fragile meeple limbs or shrink tokens slightly for a clean fit inside board-game organizer trays.

17. **Sticker-sheet / multi-object export** *(Medium)*
    - Export each disconnected contour as its own `.stl` file (or a `.zip` pack) — ideal for multi-item sheets.

18. **Two-level embossed tokens (filament-swap friendly)** *(Medium–Hard)*
    - Place a second detail contour raised (`+0.6 mm`) or recessed (`-0.6 mm`) on top of a token base for easy two-color 3D printing via pause-at-layer.

19. **Edit SVG — Shift + drag to create an arc** *(Hard)*
    - Upgrade contour representation from pure polylines (`Pt[]`) to typed segments (`line` / `arc` or quadratic Bézier `Q`), enabling `Shift + drag` on an edge to bend it into a smooth arc, with full support in canvas rendering, hit-testing, undo/redo, SVG export (`A`/`Q` commands), and STL extrusion.
