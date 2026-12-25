import type { CombineMode } from '../selection/combine';
import type { SelectionStatus } from '../selection/useSelection';
import type { SelectionEngine } from '../state/store';

export interface SelectionControlsProps {
  engine: SelectionEngine;
  onEngineChange: (engine: SelectionEngine) => void;
  mode: CombineMode;
  onModeChange: (mode: CombineMode) => void;
  hasSession: boolean;
  hasMask: boolean;
  onDone: () => void;
  onCancel: () => void;
  onClear: () => void;
}

export function SelectionControls({
  engine,
  onEngineChange,
  mode,
  onModeChange,
  hasSession,
  hasMask,
  onDone,
  onCancel,
  onClear,
}: SelectionControlsProps) {
  return (
    <div className="selection-controls">
      <div className="segmented" role="group" aria-label="Selection engine">
        <button
          type="button"
          className={engine === 'sam' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={engine === 'sam'}
          onClick={() => onEngineChange('sam')}
        >
          Object (AI)
        </button>
        <button
          type="button"
          className={engine === 'grabcut' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={engine === 'grabcut'}
          onClick={() => onEngineChange('grabcut')}
        >
          GrabCut
        </button>
      </div>

      <div className="segmented" role="group" aria-label="Selection mode">
        <button
          type="button"
          className={mode === 'new' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={mode === 'new'}
          onClick={() => onModeChange('new')}
        >
          New
        </button>
        <button
          type="button"
          className={mode === 'add' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={mode === 'add'}
          onClick={() => onModeChange('add')}
        >
          Add
        </button>
        <button
          type="button"
          className={mode === 'subtract' ? 'seg-btn active' : 'seg-btn'}
          aria-pressed={mode === 'subtract'}
          onClick={() => onModeChange('subtract')}
        >
          Subtract
        </button>
      </div>

      <div className="toolbar-group">
        <button type="button" className="btn btn-primary" disabled={!hasSession} onClick={onDone}>
          Done
        </button>
        <button type="button" className="btn" disabled={!hasSession} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn" disabled={!hasMask && !hasSession} onClick={onClear}>
          Clear
        </button>
      </div>
    </div>
  );
}

export interface SelectionStatusTextProps {
  status: SelectionStatus;
  engine: SelectionEngine;
  onSwitchToGrabCut: () => void;
}

export function SelectionStatusText({
  status,
  engine,
  onSwitchToGrabCut,
}: SelectionStatusTextProps) {
  if (status.kind === 'loading-model') {
    const pct = status.progress ?? 0;
    return <span className="status-text">Downloading model… {pct}%</span>;
  }
  if (status.kind === 'embedding') {
    return <span className="status-text">Analyzing image…</span>;
  }
  if (status.kind === 'busy') {
    return <span className="status-text">Working…</span>;
  }
  if (status.kind === 'ready') {
    const suffix = engine === 'sam' && status.device ? ` (${status.device})` : '';
    return <span className="status-text ready">Ready{suffix}</span>;
  }
  if (status.kind === 'error') {
    return (
      <span className="status-text error" role="alert">
        {status.message ?? 'Selection error'}
        {engine === 'sam' && (
          <button
            type="button"
            className="btn btn-inline"
            onClick={onSwitchToGrabCut}
          >
            Switch to GrabCut
          </button>
        )}
      </span>
    );
  }
  return null;
}
