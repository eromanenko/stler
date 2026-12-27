import { useEffect, useMemo, useState } from 'react';
import { rotateLoadedImage, splitRotationAngle } from '../app/imageRotate';
import { MASK_COLOR_PRESETS } from '../app/colors';
import { useStore } from '../state/store';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { RedoIcon, RefreshIcon, SparklesIcon, UndoIcon } from '../ui/Icons';
import { MascotCallout } from '../ui/MascotCallout';
import { SelectionStatusText } from '../ui/SelectionControls';
import { ImageCanvas } from './ImageCanvas';
import { useRefine } from './useRefine';
import { useSelection } from './useSelection';

export function SelectStep() {
  const sourceImage = useStore((state) => state.sourceImage);
  const imageRotationDeg = useStore((state) => state.imageRotationDeg);
  const setRotatedImage = useStore((state) => state.setRotatedImage);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const maskOpacity = useStore((state) => state.maskOpacity);
  const setMaskOpacity = useStore((state) => state.setMaskOpacity);
  const maskColor = useStore((state) => state.maskColor);
  const setMaskColor = useStore((state) => state.setMaskColor);
  const setEditedControlRings = useStore((state) => state.setEditedControlRings);
  const setSvgDrawMode = useStore((state) => state.setSvgDrawMode);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const selection = useSelection();
  const refine = useRefine({ commitIfActive: selection.commitIfActive });

  const { base90, fine } = splitRotationAngle(imageRotationDeg);
  const [sliderFine, setSliderFine] = useState(fine);

  useEffect(() => {
    if (!sourceImage || sliderFine === fine) return;
    const timer = window.setTimeout(() => {
      const nextAngle = base90 + sliderFine;
      selection.commitIfActive();
      const rotated = rotateLoadedImage(sourceImage, nextAngle);
      setRotatedImage(rotated, nextAngle);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [base90, fine, selection, setRotatedImage, sliderFine, sourceImage]);

  const applyRotation = (nextAngle: number) => {
    if (!sourceImage) return;
    selection.commitIfActive();
    const rotated = rotateLoadedImage(sourceImage, nextAngle);
    setRotatedImage(rotated, nextAngle);
  };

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
    setSvgDrawMode(false);
    setStep('svg');
  };

  const handleDrawManually = () => {
    selection.commitIfActive();
    refine.setTool('select');
    setSvgDrawMode(true);
    if (!hasForeground) {
      setEditedControlRings([]);
    }
    setStep('svg');
  };

  return (
    <div className="studio-layout">
      <aside className="parchment-card" aria-label="Selection settings">
        <h2 className="card-title">
          <SparklesIcon size={18} />
          <span>Select Shape</span>
        </h2>

        <div className="card-section">
          <span className="card-label">Engine</span>
          <div className="segmented" role="group" aria-label="Selection engine">
            <button
              type="button"
              className={selection.engine === 'sam' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={selection.engine === 'sam'}
              onClick={() => selection.setEngine('sam')}
            >
              Object (AI)
            </button>
            <button
              type="button"
              className={selection.engine === 'grabcut' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={selection.engine === 'grabcut'}
              onClick={() => selection.setEngine('grabcut')}
            >
              GrabCut
            </button>
          </div>
        </div>

        <div className="card-section">
          <span className="card-label">Tool</span>
          <div className="segmented" role="group" aria-label="Active tool">
            <button
              type="button"
              className={refine.tool === 'select' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={refine.tool === 'select'}
              onClick={() => refine.setTool('select')}
            >
              Select (W)
            </button>
            <button
              type="button"
              className={refine.tool === 'brush' ? 'seg-btn active' : 'seg-btn'}
              aria-pressed={refine.tool === 'brush'}
              onClick={() => {
                selection.commitIfActive();
                refine.setTool('brush');
              }}
            >
              Brush (B)
            </button>
          </div>
        </div>

        {!isBrush ? (
          <div className="card-section">
            <span className="card-label">Selection Mode</span>
            <div className="segmented" role="group" aria-label="Selection mode">
              <button
                type="button"
                className={selection.mode === 'new' ? 'seg-btn active' : 'seg-btn'}
                aria-pressed={selection.mode === 'new'}
                onClick={() => selection.setMode('new')}
              >
                New
              </button>
              <button
                type="button"
                className={selection.mode === 'add' ? 'seg-btn active' : 'seg-btn'}
                aria-pressed={selection.mode === 'add'}
                onClick={() => selection.setMode('add')}
              >
                Add
              </button>
              <button
                type="button"
                className={selection.mode === 'subtract' ? 'seg-btn active' : 'seg-btn'}
                aria-pressed={selection.mode === 'subtract'}
                onClick={() => selection.setMode('subtract')}
              >
                Subtract
              </button>
            </div>
          </div>
        ) : (
          <div className="card-section">
            <span className="card-label">Brush Options</span>
            <div className="segmented" role="group" aria-label="Brush mode">
              <button
                type="button"
                className={refine.brushMode === 'add' ? 'seg-btn active' : 'seg-btn'}
                aria-pressed={refine.brushMode === 'add'}
                title="Toggle with X"
                onClick={() => refine.setBrushMode('add')}
              >
                Add
              </button>
              <button
                type="button"
                className={refine.brushMode === 'subtract' ? 'seg-btn active' : 'seg-btn'}
                aria-pressed={refine.brushMode === 'subtract'}
                title="Toggle with X"
                onClick={() => refine.setBrushMode('subtract')}
              >
                Subtract
              </button>
            </div>
            <label className="slider-row">
              <span className="slider-header">
                <span>Size</span>
                <span className="slider-value">{refine.brushSize} px</span>
              </span>
              <input
                type="range"
                min={1}
                max={200}
                value={refine.brushSize}
                aria-label="Brush size"
                onChange={(e) => refine.setBrushSize(Number(e.target.value))}
              />
            </label>
          </div>
        )}

        <button
          type="button"
          className="btn btn-parchment btn-sm"
          onClick={handleDrawManually}
        >
          Draw contour manually
        </button>

        {sourceImage && (
          <>
            <hr className="card-divider" />
            <div className="card-section">
              <span className="slider-header">
                <span className="card-label">Rotate Image</span>
                {imageRotationDeg !== 0 && (
                  <button
                    type="button"
                    className="btn btn-parchment btn-sm"
                    onClick={() => applyRotation(0)}
                  >
                    Reset
                  </button>
                )}
              </span>
              <div className="action-pair">
                <button
                  type="button"
                  className="btn btn-parchment btn-sm"
                  aria-label="Rotate 90 degrees counter-clockwise"
                  onClick={() => applyRotation(imageRotationDeg - 90)}
                >
                  ↺ 90°
                </button>
                <button
                  type="button"
                  className="btn btn-parchment btn-sm"
                  aria-label="Rotate 90 degrees clockwise"
                  onClick={() => applyRotation(imageRotationDeg + 90)}
                >
                  ↻ 90°
                </button>
              </div>
              <label className="slider-row">
                <span className="slider-header">
                  <span>Straighten</span>
                  <span className="slider-value">{base90 + sliderFine}°</span>
                </span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={sliderFine}
                  aria-label="Straighten angle"
                  onChange={(e) => setSliderFine(Number(e.target.value))}
                />
              </label>
            </div>
          </>
        )}

        <hr className="card-divider" />

        <div className="card-section">
          <span className="card-label">Mask Cleanup</span>
          <div className="cleanup-grid">
            <button
              type="button"
              className="btn btn-parchment btn-sm"
              disabled={!refine.hasMask}
              onClick={refine.fillHoles}
            >
              Fill holes
            </button>
            <button
              type="button"
              className="btn btn-parchment btn-sm"
              disabled={!refine.hasMask}
              onClick={refine.removeSpecks}
            >
              Remove specks
            </button>
            <button
              type="button"
              className="btn btn-parchment btn-sm"
              disabled={!refine.hasMask}
              onClick={refine.keepLargest}
            >
              Keep largest
            </button>
            <button
              type="button"
              className="btn btn-parchment btn-sm"
              onClick={refine.invert}
            >
              Invert
            </button>
          </div>
        </div>

        <label className="slider-row">
          <span className="slider-header">
            <span>Mask opacity</span>
            <span className="slider-value">{Math.round(maskOpacity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(maskOpacity * 100)}
            aria-label="Mask opacity"
            onChange={(e) => setMaskOpacity(Number(e.target.value) / 100)}
          />
        </label>

        <ColorSwatchPicker
          label="Mask color"
          value={maskColor}
          presets={MASK_COLOR_PRESETS}
          onChange={setMaskColor}
        />

        <SelectionStatusText
          status={selection.status}
          engine={selection.engine}
          onSwitchToGrabCut={() => selection.setEngine('grabcut')}
        />
      </aside>

      <div className="viewport-frame">
        <ImageCanvas
          onImageClick={isBrush ? undefined : selection.handleClick}
          onImageBox={isBrush ? undefined : selection.handleBox}
          overlay={isBrush ? undefined : overlay}
          brush={isBrush ? { size: refine.brushSize, mode: refine.brushMode } : null}
          onBrushStart={refine.beginStroke}
          onBrushPaint={refine.paintSegment}
          onBrushEnd={refine.endStroke}
        />
      </div>

      <aside className="action-rail" aria-label="Selection actions">
        <button
          type="button"
          className="btn btn-cream btn-block"
          disabled={!hasForeground}
          onClick={handleConvertToSvg}
        >
          Convert to SVG →
        </button>

        <div className="action-pair">
          <button
            type="button"
            className="btn btn-espresso btn-sm"
            disabled={selection.session === null}
            onClick={selection.commit}
          >
            Done
          </button>
          <button
            type="button"
            className="btn btn-wood btn-sm"
            disabled={selection.session === null}
            onClick={selection.cancel}
          >
            Cancel
          </button>
        </div>

        <div className="action-pair">
          <button
            type="button"
            className="btn btn-wood btn-sm"
            disabled={!refine.canUndo}
            title="Undo (Ctrl+Z)"
            onClick={refine.undo}
          >
            <UndoIcon size={14} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            className="btn btn-wood btn-sm"
            disabled={!refine.canRedo}
            title="Redo (Ctrl+Shift+Z)"
            onClick={refine.redo}
          >
            <RedoIcon size={14} />
            <span>Redo</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-wood btn-sm"
          disabled={!selection.hasMask && selection.session === null}
          onClick={selection.clear}
        >
          Clear mask
        </button>

        <button type="button" className="btn btn-wood btn-block" onClick={reset}>
          <RefreshIcon size={16} />
          <span>New image</span>
        </button>

        <MascotCallout
          message={
            isBrush
              ? 'Paint edges cleanly. Hold Alt to erase!'
              : selection.engine === 'grabcut'
                ? 'Drag a box around your meeple first!'
                : 'Click your meeple! Flat icon? Click bg & Invert.'
          }
        />
      </aside>
    </div>
  );
}
