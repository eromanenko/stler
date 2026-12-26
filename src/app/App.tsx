import { useMemo } from 'react';
import { StlStep } from '../mesh/StlStep';
import { SelectStep } from '../selection/SelectStep';
import { useStore } from '../state/store';
import type { Step } from '../state/store';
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
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const hasMask = useMemo(() => {
    if (!mask || maskVersion < 0) return false;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] !== 0) return true;
    }
    return false;
  }, [mask, maskVersion]);

  const isStepEnabled = (id: Step): boolean => {
    if (id === 'upload') return true;
    if (id === 'select') return image !== null;
    return image !== null && hasMask;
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
        <h1>STLer</h1>
        <nav aria-label="Workflow steps">
          <ol className="steps">
            {STEPS.map((item, index) => {
              const enabled = isStepEnabled(item.id);
              return (
                <li key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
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
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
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
    </div>
  );
}
