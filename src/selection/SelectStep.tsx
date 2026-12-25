import { SelectionControls, SelectionStatusText } from '../ui/SelectionControls';
import { ImageCanvas } from './ImageCanvas';
import { useSelection } from './useSelection';

export function SelectStep() {
  const {
    engine,
    setEngine,
    mode,
    setMode,
    status,
    session,
    handleClick,
    handleBox,
    commit,
    cancel,
    clear,
    hasMask,
  } = useSelection();

  const overlay = session ? { points: session.points, box: session.box } : undefined;

  return (
    <div className="select-step">
      <ImageCanvas
        onImageClick={handleClick}
        onImageBox={handleBox}
        overlay={overlay}
        toolbarExtra={
          <SelectionControls
            engine={engine}
            onEngineChange={setEngine}
            mode={mode}
            onModeChange={setMode}
            hasSession={session !== null}
            hasMask={hasMask}
            onDone={commit}
            onCancel={cancel}
            onClear={clear}
          />
        }
        statusExtra={
          <SelectionStatusText
            status={status}
            engine={engine}
            onSwitchToGrabCut={() => setEngine('grabcut')}
          />
        }
      />
      <p className="hint-line">
        Click to select · Alt+click to exclude · Drag for a box · Shift = add · Shift+Alt = subtract
        · Enter = done · Esc = cancel
      </p>
    </div>
  );
}
