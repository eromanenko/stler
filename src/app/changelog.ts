export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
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
