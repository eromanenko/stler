export interface VectorPanelProps {
  epsilon: number;
  smoothing: number;
  showMask: boolean;
  contours: number;
  points: number;
  onEpsilonChange: (value: number) => void;
  onSmoothingChange: (value: number) => void;
  onShowMaskChange: (value: boolean) => void;
  onBack: () => void;
  onDownloadSvg: () => void;
  onExtrude: () => void;
}

export function VectorPanel({
  epsilon,
  smoothing,
  showMask,
  contours,
  points,
  onEpsilonChange,
  onSmoothingChange,
  onShowMaskChange,
  onBack,
  onDownloadSvg,
  onExtrude,
}: VectorPanelProps) {
  return (
    <div className="vector-panel" role="toolbar" aria-label="SVG vectorization controls">
      <div className="vector-sliders">
        <label className="brush-size-label">
          <span>Simplify</span>
          <input
            type="range"
            min={0}
            max={5}
            step={0.1}
            value={epsilon}
            aria-label="Simplify"
            onChange={(e) => onEpsilonChange(Number(e.target.value))}
          />
          <span className="brush-size-value">{epsilon.toFixed(1)} px</span>
        </label>

        <label className="brush-size-label">
          <span>Smooth</span>
          <input
            type="range"
            min={0}
            max={4}
            step={1}
            value={smoothing}
            aria-label="Smooth"
            onChange={(e) => onSmoothingChange(Number(e.target.value))}
          />
          <span className="brush-size-value">{smoothing}</span>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={showMask}
            onChange={(e) => onShowMaskChange(e.target.checked)}
          />
          <span>Show mask</span>
        </label>
      </div>

      <span className="vector-stats">
        {contours} {contours === 1 ? 'contour' : 'contours'} · {points} points
      </span>

      <div className="toolbar-group vector-actions">
        <button type="button" className="btn" onClick={onBack}>
          ← Back to selection
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={contours === 0}
          onClick={onDownloadSvg}
        >
          Download SVG
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={contours === 0}
          onClick={onExtrude}
        >
          Extrude to STL →
        </button>
      </div>
    </div>
  );
}
