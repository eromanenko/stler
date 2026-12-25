import type { ReactNode } from 'react';

export interface ToolbarProps {
  onFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onNewImage: () => void;
  extra?: ReactNode;
}

export function Toolbar({ onFit, onZoomIn, onZoomOut, onNewImage, extra }: ToolbarProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Canvas controls">
      <div className="toolbar-group">
        <button type="button" className="btn" onClick={onFit}>
          Fit
        </button>
        <button type="button" className="btn" onClick={onZoomIn}>
          Zoom in
        </button>
        <button type="button" className="btn" onClick={onZoomOut}>
          Zoom out
        </button>
      </div>
      {extra}
      <div className="toolbar-group">
        <button type="button" className="btn" onClick={onNewImage}>
          New image
        </button>
      </div>
    </div>
  );
}
