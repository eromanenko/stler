export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.7.1',
    date: '2026-12-27',
    title: 'Beveled edges & board-game size presets',
    changes: [
      'Added an Edge bevel slider (0–2.5 mm) on Step 4 (STL) for smooth, chamfered meeple and token edges while keeping total thickness exact and meshes watertight.',
      'Added one-click Board-game size presets on Step 4: Classic Meeple (16 mm), Chunky Meeple (24 mm), Token / Coin (22 × 4 mm), and Standee (35 × 3 mm).',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-27',
    title: 'Manual contour drawing',
    changes: [
      'Manually draw contours on Step 3 (SVG) by clicking to place corners, with a live dashed preview and snap-to-first-dot / double-click / Enter closing.',
      'Supports Add / Hole mode (draw inside an existing shape to cut a hole) and Replace mode, plus Undo point, Cancel, and full Undo/Redo history.',
      'Added a Draw contour manually button in the Step 2 left panel to jump straight into manual drawing over any loaded image.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-26',
    title: 'SVG import, symmetry, flat base cut & rotation',
    changes: [
      'Direct SVG import: added a Choose SVG button (and .svg drag-and-drop) on Upload to jump straight to Step 3.',
      'Flat base cut: added a draggable horizontal cut line and height slider on Step 3 for flat meeple feet.',
      'Symmetry mirror lines: added draggable vertical (Left/Right) and horizontal (Top/Bottom) mirror axes on Step 3 for symmetric contours.',
      'Image rotation: added 90° CCW/CW buttons and a -45°..+45° Straighten slider on Step 2.',
      'Custom mask & contour colors: added color swatches and a custom color picker for the selection mask (Step 2) and vector contour (Step 3).',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-26',
    title: 'Initial board-game tabletop release',
    changes: [
      '100% client-side Image → Select → SVG → STL pipeline (no backend required).',
      'AI object selection (SlimSAM via WebGPU/WASM) with OpenCV GrabCut fallback.',
      'Mask refinement brush (Add/Subtract), 30-step undo/redo, mask opacity slider, and cleanup tools (Fill holes, Remove specks, Keep largest, Invert).',
      'Pure-TS vectorization with Simplify/Smooth sliders, optional control-point editing, Fit selection, zoomed scrollbars, and trimmed SVG export.',
      'Aspect-locked millimeter STL extrusion, watertight mesh check, binary STL export, and interactive 3D preview with mm grid and wireframe mode.',
    ],
  },
];
