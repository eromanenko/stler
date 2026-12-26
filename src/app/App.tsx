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

  return (
    <div className="app">
      <header className="header">
        <h1>STLer</h1>
        <nav aria-label="Workflow steps">
          <ol className="steps">
            {STEPS.map((item, index) => (
              <li key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {index > 0 && (
                  <span className="step-arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <span
                  className={item.id === step ? 'step active' : 'step'}
                  aria-current={item.id === step ? 'step' : undefined}
                >
                  {item.label}
                </span>
              </li>
            ))}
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
