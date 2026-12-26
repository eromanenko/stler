# STLer

**Image → Select → SVG → STL** — a 100% client-side web app for turning photos and icons (like board-game meeples) into 3D-printable binary STL files. No backend required.

## Features

- **Upload:** Drag & drop, paste from clipboard (`Ctrl+V`), file picker (`PNG`, `JPG`, `WEBP`), or built-in example gallery.
- **Object selection:**
  - **Object (AI):** SlimSAM (`Xenova/slimsam-77-uniform`) running in a Web Worker via WebGPU with automatic WASM fallback.
  - **GrabCut fallback:** OpenCV.js box + foreground/background hint segmentation running in a Web Worker.
- **Mask refinement:** Add/subtract brush with live radius cursor, 30-step undo/redo history, and cleanup tools (**Fill holes**, **Remove specks**, **Keep largest**, **Invert**).
- **SVG vectorization:** Pure TypeScript marching squares (with 8-connectivity and holes) → Douglas–Peucker simplification → length-bounded Chaikin smoothing → `<path fill-rule="evenodd">` exported in original image pixels.
- **STL extrusion & 3D preview:** Aspect-locked millimeter sizing, configurable thickness, pre-extrusion Y-flip for outward normals, watertightness check, binary STL export (base at `Z = 0`), and interactive React Three Fiber preview with a 1 mm / 10 mm grid and wireframe toggle.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `W` | Switch to Select tool |
| `B` | Switch to Brush tool |
| `X` | Toggle brush mode (`Add` / `Subtract`) |
| `[` / `]` | Decrease / increase brush size |
| `Alt` | Negative point (Select) or temporarily invert brush mode |
| `Shift` / `Shift+Alt` | Start new session in `Add` / `Subtract` mode |
| `Enter` / `Esc` | Commit / cancel active selection session |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` or `Ctrl + Y` | Redo |
| `Space + drag` / middle mouse | Pan canvas |
| Mouse wheel | Zoom at cursor |

## Development

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit & component tests
npm run lint     # Run oxlint
npm run build    # Type-check and build static dist/
npm run preview  # Serve production dist/ locally
```

## Deployment (GitHub Pages)

The repository includes [.github/workflows/deploy.yml](.github/workflows/deploy.yml), which lints, tests, builds `dist/`, and publishes to GitHub Pages on pushes to `main`/`master`.

To enable it in your GitHub repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
