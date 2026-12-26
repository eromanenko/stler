import { useMemo, useState } from 'react';
import { downloadText } from '../app/download';
import { useDebouncedValue } from '../app/useDebouncedValue';
import { ImageCanvas } from '../selection/ImageCanvas';
import { useStore } from '../state/store';
import { VectorPanel } from '../ui/VectorPanel';
import { vectorizeMask } from './vectorize';

export function SvgStep() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const vectorSettings = useStore((state) => state.vectorSettings);
  const setVectorSettings = useStore((state) => state.setVectorSettings);
  const setStep = useStore((state) => state.setStep);

  const [showMask, setShowMask] = useState(false);

  const debouncedSettings = useDebouncedValue(vectorSettings, 120);

  const result = useMemo(() => {
    if (!image || !mask || maskVersion < 0) return null;
    const outputScale = image.scale > 0 ? 1 / image.scale : 1;
    return vectorizeMask(
      mask,
      image.width,
      image.height,
      {
        epsilon: debouncedSettings.epsilon,
        smoothing: debouncedSettings.smoothing,
      },
      outputScale,
    );
  }, [image, mask, maskVersion, debouncedSettings.epsilon, debouncedSettings.smoothing]);

  if (!image) return null;

  const handleDownload = () => {
    if (!result || result.stats.contours === 0) return;
    downloadText(result.svg, `${image.name}.svg`, 'image/svg+xml;charset=utf-8');
  };

  return (
    <div className="select-step">
      <ImageCanvas
        showMask={showMask}
        vectorRings={result?.rings ?? null}
        secondaryToolbar={
          <VectorPanel
            epsilon={vectorSettings.epsilon}
            smoothing={vectorSettings.smoothing}
            showMask={showMask}
            contours={result?.stats.contours ?? 0}
            points={result?.stats.points ?? 0}
            onEpsilonChange={(epsilon) => setVectorSettings({ epsilon })}
            onSmoothingChange={(smoothing) => setVectorSettings({ smoothing })}
            onShowMaskChange={setShowMask}
            onBack={() => setStep('select')}
            onDownloadSvg={handleDownload}
            onExtrude={() => setStep('stl')}
          />
        }
        statusExtra={
          result ? (
            <span className="status-text">
              SVG: {result.width}×{result.height} px
            </span>
          ) : null
        }
      />
      <p className="hint-line">
        Adjust Simplify and Smooth to tune the vector contour · Download SVG exports in original
        image pixels
      </p>
    </div>
  );
}
