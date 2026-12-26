import { useEffect } from 'react';
import { CHANGELOG } from '../app/changelog';
import { MeepleLogo } from './Icons';

export interface ChangelogModalProps {
  onClose: () => void;
}

export function ChangelogModal({ onClose }: ChangelogModalProps) {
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
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelog-title"
      onClick={onClose}
    >
      <div className="parchment-card help-modal" onClick={(e) => e.stopPropagation()}>
        <div className="help-modal-header">
          <div className="help-brand">
            <MeepleLogo size={28} />
            <h2 id="changelog-title">Version History</h2>
          </div>
          <button type="button" className="btn btn-espresso btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="changelog-list">
          {CHANGELOG.map((entry) => (
            <article key={entry.version} className="changelog-entry">
              <div className="changelog-header">
                <span className="changelog-version">v{entry.version}</span>
                <span className="changelog-date">{entry.date}</span>
              </div>
              <h3 className="changelog-title">{entry.title}</h3>
              <ul className="changelog-changes">
                {entry.changes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
