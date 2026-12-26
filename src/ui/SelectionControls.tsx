import type { SelectionStatus } from '../selection/useSelection';
import type { SelectionEngine } from '../state/store';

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
    return <div className="status-box">Downloading AI model… {pct}%</div>;
  }
  if (status.kind === 'embedding') {
    return <div className="status-box">Analyzing image…</div>;
  }
  if (status.kind === 'busy') {
    return <div className="status-box">Working…</div>;
  }
  if (status.kind === 'ready') {
    const suffix = engine === 'sam' && status.device ? ` (${status.device})` : '';
    return <div className="status-box ready">Ready{suffix}</div>;
  }
  if (status.kind === 'error') {
    return (
      <div className="status-box error" role="alert">
        <span>{status.message ?? 'Selection error'}</span>
        {engine === 'sam' && (
          <button
            type="button"
            className="btn btn-parchment btn-inline"
            onClick={onSwitchToGrabCut}
          >
            Switch to GrabCut
          </button>
        )}
      </div>
    );
  }
  return null;
}
