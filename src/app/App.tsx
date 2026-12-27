import { useMemo, useState } from 'react';
import pkg from '../../package.json';
import { StlStep } from '../mesh/StlStep';
import { SelectStep } from '../selection/SelectStep';
import { useStore } from '../state/store';
import type { Step } from '../state/store';
import { ChangelogModal } from '../ui/ChangelogModal';
import { HelpModal } from '../ui/HelpModal';
import { HelpIcon, MeepleLogo } from '../ui/Icons';
import { UploadZone } from '../ui/UploadZone';
import { SvgStep } from '../vector/SvgStep';

const STEPS: { id: Step; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'select', label: 'Select' },
  { id: 'svg', label: 'SVG' },
  { id: 'stl', label: 'STL' },
];

export default function App() {
  const step = useStore((state) => state.step);
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const importedSvgRings = useStore((state) => state.importedSvgRings);
  const editedControlRings = useStore((state) => state.editedControlRings);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const [helpOpen, setHelpOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);

  const hasMask = useMemo(() => {
    if (!mask || maskVersion < 0) return false;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] !== 0) return true;
    }
    return false;
  }, [mask, maskVersion]);

  const isStepEnabled = (id: Step): boolean => {
    if (id === 'upload') return true;
    if (id === 'select') return image !== null && importedSvgRings === null;
    if (id === 'svg') {
      return image !== null && (hasMask || importedSvgRings !== null || editedControlRings !== null);
    }
    return (
      image !== null &&
      (hasMask ||
        importedSvgRings !== null ||
        (editedControlRings !== null && editedControlRings.length > 0))
    );
  };

  const handleStepClick = (id: Step) => {
    if (!isStepEnabled(id)) return;
    if (id === 'upload') {
      reset();
      return;
    }
    setStep(id);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <MeepleLogo size={38} />
          <h1>STLer</h1>
          <button
            type="button"
            className="brand-version"
            aria-label={`Version ${pkg.version} history`}
            title="View version history"
            onClick={() => setChangelogOpen(true)}
          >
            v{pkg.version}
          </button>
        </div>

        <nav className="header-nav" aria-label="Workflow steps">
          <ol className="steps">
            {STEPS.map((item, index) => {
              const enabled = isStepEnabled(item.id);
              return (
                <li key={item.id}>
                  {index > 0 && (
                    <span className="step-arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                  <button
                    type="button"
                    className={item.id === step ? 'step active' : 'step'}
                    aria-current={item.id === step ? 'step' : undefined}
                    disabled={!enabled}
                    onClick={() => handleStepClick(item.id)}
                  >
                    <span className="step-num" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Help & shortcuts"
            title="Help & shortcuts"
            onClick={() => setHelpOpen(true)}
          >
            <HelpIcon size={20} />
          </button>
        </div>
      </header>

      <main className="main">
        {!image ? (
          <UploadZone />
        ) : step === 'stl' ? (
          <StlStep key={image.id} />
        ) : step === 'svg' ? (
          <SvgStep key={image.id} />
        ) : (
          <SelectStep key={image.id} />
        )}
      </main>

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
      {changelogOpen && <ChangelogModal onClose={() => setChangelogOpen(false)} />}
    </div>
  );
}
