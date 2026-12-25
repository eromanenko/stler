import { useStore } from '../state/store';
import type { Step } from '../state/store';

const STEPS: { id: Step; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'select', label: 'Select' },
  { id: 'svg', label: 'SVG' },
  { id: 'stl', label: 'STL' },
];

export default function App() {
  const step = useStore((state) => state.step);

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
        <p>Image → SVG → STL converter. Ready for Phase 1 (Upload + canvas).</p>
      </main>
    </div>
  );
}
