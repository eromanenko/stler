import { useMemo } from 'react';
import { useStore } from '../state/store';
import { RefinePanel } from '../ui/RefinePanel';
import { SelectionControls, SelectionStatusText } from '../ui/SelectionControls';
import { ImageCanvas } from './ImageCanvas';
import { useRefine } from './useRefine';
import { useSelection } from './useSelection';

export function SelectStep() {
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const setStep = useStore((state) => state.setStep);

  const selection = useSelection();
  const refine = useRefine({ commitIfActive: selection.commitIfActive });

  const hasForeground = useMemo(() => {
    if (!mask || maskVersion < 0) return false;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] !== 0) return true;
    }
    return false;
  }, [mask, maskVersion]);

  const overlay = selection.session
    ? { points: selection.session.points, box: selection.session.box }
    : undefined;

  const isBrush = refine.tool === 'brush';

  const handleConvertToSvg = () => {
    selection.commitIfActive();
    refine.setTool('select');
    setStep('svg');
  };

  return (
    <div className="select-step">
      <ImageCanvas
        onImageClick={isBrush ? undefined : selection.handleClick}
        onImageBox={isBrush ? undefined : selection.handleBox}
        overlay={isBrush ? undefined : overlay}
        brush={isBrush ? { size: refine.brushSize, mode: refine.brushMode } : null}
        onBrushStart={refine.beginStroke}
        onBrushPaint={refine.paintSegment}
        onBrushEnd={refine.endStroke}
        toolbarExtra={
          <SelectionControls
            engine={selection.engine}
            onEngineChange={selection.setEngine}
            mode={selection.mode}
            onModeChange={selection.setMode}
            hasSession={selection.session !== null}
            hasMask={selection.hasMask}
            onDone={selection.commit}
            onCancel={selection.cancel}
            onClear={selection.clear}
          />
        }
        secondaryToolbar={
          <RefinePanel
            tool={refine.tool}
            onToolChange={(next) => {
              if (next === 'brush') selection.commitIfActive();
              refine.setTool(next);
            }}
            brushMode={refine.brushMode}
            onBrushModeChange={refine.setBrushMode}
            brushSize={refine.brushSize}
            onBrushSizeChange={refine.setBrushSize}
            canUndo={refine.canUndo}
            canRedo={refine.canRedo}
            hasMask={refine.hasMask}
            onUndo={refine.undo}
            onRedo={refine.redo}
            onFillHoles={refine.fillHoles}
            onRemoveSpecks={refine.removeSpecks}
            onKeepLargest={refine.keepLargest}
            onInvert={refine.invert}
          />
        }
        statusExtra={
          <SelectionStatusText
            status={selection.status}
            engine={selection.engine}
            onSwitchToGrabCut={() => selection.setEngine('grabcut')}
          />
        }
      />
      <div className="step-footer">
        <p className="hint-line">
          {isBrush
            ? 'Paint to add · Alt+paint to subtract · [ ] size · X toggle · Ctrl+Z undo'
            : 'Click to select · Alt+click to exclude · Drag for a box · Shift = add · Shift+Alt = subtract · Enter = done · Esc = cancel'}
        </p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!hasForeground}
          onClick={handleConvertToSvg}
        >
          Convert to SVG →
        </button>
      </div>
    </div>
  );
}
