import type { ActiveTool, BrushMode } from '../state/store';

export interface RefinePanelProps {
  tool: ActiveTool;
  onToolChange: (tool: ActiveTool) => void;
  brushMode: BrushMode;
  onBrushModeChange: (mode: BrushMode) => void;
  brushSize: number;
  onBrushSizeChange: (size: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  hasMask: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFillHoles: () => void;
  onRemoveSpecks: () => void;
  onKeepLargest: () => void;
  onInvert: () => void;
}

export function RefinePanel({
  tool,
  onToolChange,
  brushMode,
  onBrushModeChange,
  brushSize,
  onBrushSizeChange,
  canUndo,
  canRedo,
  hasMask,
  onUndo,
  onRedo,
  onFillHoles,
  onRemoveSpecks,
  onKeepLargest,
  onInvert,
}: RefinePanelProps) {
  return (
    <div className="refine-panel" role="toolbar" aria-label="Mask refinement tools">
      <div className="segmented" role="group" aria-label="Active tool">
        <button
          type="button"
          className={tool === 'select' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={tool === 'select'}
          onClick={() => onToolChange('select')}
        >
          Select (W)
        </button>
        <button
          type="button"
          className={tool === 'brush' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={tool === 'brush'}
          onClick={() => onToolChange('brush')}
        >
          Brush (B)
        </button>
      </div>

      {tool === 'brush' && (
        <div className="brush-controls">
          <div className="segmented" role="group" aria-label="Brush mode">
            <button
              type="button"
              className={brushMode === 'add' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={brushMode === 'add'}
              title="Toggle with X"
              onClick={() => onBrushModeChange('add')}
            >
              Add
            </button>
            <button
              type="button"
              className={brushMode === 'subtract' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={brushMode === 'subtract'}
              title="Toggle with X"
              onClick={() => onBrushModeChange('subtract')}
            >
              Subtract
            </button>
          </div>
          <label className="brush-size-label">
            <input
              type="range"
              min={1}
              max={200}
              value={brushSize}
              aria-label="Brush size"
              onChange={(e) => onBrushSizeChange(Number(e.target.value))}
            />
            <span className="brush-size-value">{brushSize} px</span>
          </label>
        </div>
      )}

      <div className="toolbar-group">
        <button
          type="button"
          className="btn"
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          onClick={onUndo}
        >
          Undo
        </button>
        <button
          type="button"
          className="btn"
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z / Ctrl+Y)"
          onClick={onRedo}
        >
          Redo
        </button>
      </div>

      <div className="toolbar-group">
        <button type="button" className="btn" disabled={!hasMask} onClick={onFillHoles}>
          Fill holes
        </button>
        <button type="button" className="btn" disabled={!hasMask} onClick={onRemoveSpecks}>
          Remove specks
        </button>
        <button type="button" className="btn" disabled={!hasMask} onClick={onKeepLargest}>
          Keep largest
        </button>
        <button type="button" className="btn" onClick={onInvert}>
          Invert
        </button>
      </div>
    </div>
  );
}
