import { useEffect } from 'react';
import { MeepleLogo } from './Icons';

export interface HelpModalProps {
  onClose: () => void;
}

const SHORTCUTS: [string, string][] = [
  ['W / B', 'Select tool / Brush tool'],
  ['X', 'Toggle brush Add / Subtract'],
  ['[ / ]', 'Decrease / increase brush size'],
  ['Alt', 'Exclude point (Select) or invert brush'],
  ['Shift', 'Start new session in Add mode'],
  ['Shift + Alt', 'Start new session in Subtract mode'],
  ['Enter / Esc', 'Done / cancel active session'],
  ['Ctrl + Z', 'Undo'],
  ['Ctrl + Shift + Z', 'Redo'],
  ['Space + drag', 'Pan canvas (or middle mouse)'],
  ['Wheel', 'Zoom at cursor'],
];

export function HelpModal({ onClose }: HelpModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={onClose}>
      <div className="parchment-card help-modal" onClick={(e) => e.stopPropagation()}>
        <div className="help-modal-header">
          <div className="help-brand">
            <MeepleLogo size={28} />
            <h2 id="help-title">STLer Quick Guide</h2>
          </div>
          <button type="button" className="btn btn-espresso btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="help-intro">
          Turn any board-game token, meeple photo, or icon into a watertight 3D-printable STL —
          100% locally in your browser.
        </p>

        <ol className="help-steps">
          <li>
            <strong>Upload</strong> a PNG, JPG, or WEBP image (or pick an example token).
          </li>
          <li>
            <strong>Select</strong> the figure with one click (AI) or a box (GrabCut). Use{' '}
            <em>Invert</em> if a flat icon grabs the background.
          </li>
          <li>
            <strong>SVG</strong> tunes smoothness and simplification before export.
          </li>
          <li>
            <strong>STL</strong> sets real-world width, height, and thickness in millimeters, previews
            in 3D, and downloads your ready-to-slice model.
          </li>
        </ol>

        <h3 className="help-subhead">Keyboard Shortcuts</h3>
        <dl className="shortcuts-grid">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="shortcut-row">
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
