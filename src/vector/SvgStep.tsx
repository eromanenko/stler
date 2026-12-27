import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isEditableTarget } from '../app/dom';
import { downloadText } from '../app/download';
import { useDebouncedValue } from '../app/useDebouncedValue';
import { ImageCanvas } from '../selection/ImageCanvas';
import type { VertexSelection } from '../selection/ImageCanvas';
import { computeBoundsFromRings } from '../selection/viewTransform';
import { createHistory, pushState, redoState, undoState } from '../state/history';
import type { History } from '../state/history';
import { CONTOUR_COLOR_PRESETS } from '../app/colors';
import { useStore } from '../state/store';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { CubeIcon, DownloadIcon, RedoIcon, RefreshIcon, SlidersIcon, UndoIcon } from '../ui/Icons';
import { MascotCallout } from '../ui/MascotCallout';
import { cleanDraftRing, commitDrawnRing } from './drawContour';
import type { DrawContourMode } from './drawContour';
import { cloneRings, insertVertex, moveVertex, removeVertex } from './editRings';
import { filterDegenerate } from './polygon';
import { simplifyClosed } from './simplify';
import type { Pt, Ring } from './types';
import { buildVectorFromControlRings, extractControlRings } from './vectorize';

export function SvgStep() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const importedSvgRings = useStore((state) => state.importedSvgRings);
  const vectorSettings = useStore((state) => state.vectorSettings);
  const editedControlRings = useStore((state) => state.editedControlRings);
  const drawMode = useStore((state) => state.svgDrawMode);
  const setDrawMode = useStore((state) => state.setSvgDrawMode);
  const flatBaseY = useStore((state) => state.flatBaseY);
  const mirror = useStore((state) => state.mirror);
  const contourColor = useStore((state) => state.contourColor);
  const setContourColor = useStore((state) => state.setContourColor);
  const setVectorSettings = useStore((state) => state.setVectorSettings);
  const setEditedControlRings = useStore((state) => state.setEditedControlRings);
  const setFlatBaseY = useStore((state) => state.setFlatBaseY);
  const setMirror = useStore((state) => state.setMirror);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const [showMask, setShowMask] = useState(false);
  const [editPoints, setEditPoints] = useState(false);
  const [drawCombineMode, setDrawCombineMode] = useState<DrawContourMode>('add');
  const [draftPoints, setDraftPoints] = useState<Pt[]>([]);
  const [selectedVertex, setSelectedVertex] = useState<VertexSelection | null>(null);
  const [editHistory, setEditHistory] = useState<History<Ring[] | null>>(() =>
    createHistory<Ring[] | null>(30),
  );

  const dragRingsRef = useRef<Ring[] | null>(null);
  const editHistoryRef = useRef(editHistory);
  useEffect(() => {
    editHistoryRef.current = editHistory;
  }, [editHistory]);

  const debouncedSettings = useDebouncedValue(vectorSettings, 120);

  const autoControlRings = useMemo(() => {
    if (!image) return [];
    if (importedSvgRings) {
      if (debouncedSettings.epsilon <= 0) return importedSvgRings;
      return filterDegenerate(
        importedSvgRings.map((ring) => simplifyClosed(ring, debouncedSettings.epsilon)),
        1,
      );
    }
    if (!mask || maskVersion < 0) return [];
    return extractControlRings(mask, image.width, image.height, debouncedSettings.epsilon);
  }, [image, importedSvgRings, mask, maskVersion, debouncedSettings.epsilon]);

  const activeControlRings = editedControlRings ?? autoControlRings;

  const contourBounds = useMemo(() => computeBoundsFromRings(activeControlRings), [activeControlRings]);

  const result = useMemo(() => {
    if (!image || activeControlRings.length === 0) return null;
    const outputScale = image.scale > 0 ? 1 / image.scale : 1;
    return buildVectorFromControlRings(
      activeControlRings,
      image.width,
      image.height,
      debouncedSettings.smoothing,
      outputScale,
      flatBaseY,
      mirror,
    );
  }, [image, activeControlRings, debouncedSettings.smoothing, flatBaseY, mirror]);

  const pushEditSnapshot = useCallback((snapshot: Ring[] | null) => {
    setEditHistory((prev) => pushState(prev, snapshot ? cloneRings(snapshot) : null));
  }, []);

  const handleVertexDragStart = useCallback(() => {
    pushEditSnapshot(useStore.getState().editedControlRings);
    dragRingsRef.current = cloneRings(activeControlRings);
  }, [activeControlRings, pushEditSnapshot]);

  const handleVertexDrag = useCallback(
    (ringIndex: number, pointIndex: number, pos: Pt) => {
      const base = dragRingsRef.current;
      if (!base) return;
      const next = moveVertex(base, ringIndex, pointIndex, pos);
      dragRingsRef.current = next;
      setEditedControlRings(next);
    },
    [setEditedControlRings],
  );

  const handleVertexDragEnd = useCallback(() => {
    dragRingsRef.current = null;
  }, []);

  const handleVertexInsert = useCallback(
    (ringIndex: number, insertIndex: number, pos: Pt) => {
      pushEditSnapshot(useStore.getState().editedControlRings);
      const inserted = insertVertex(cloneRings(activeControlRings), ringIndex, insertIndex, pos);
      dragRingsRef.current = inserted;
      setEditedControlRings(inserted);
      setSelectedVertex({ ringIndex, pointIndex: insertIndex });
    },
    [activeControlRings, pushEditSnapshot, setEditedControlRings],
  );

  const handleVertexRemove = useCallback(
    (ringIndex: number, pointIndex: number) => {
      const targetRing = activeControlRings[ringIndex];
      if (!targetRing || targetRing.length <= 3) return;
      pushEditSnapshot(useStore.getState().editedControlRings);
      const next = removeVertex(cloneRings(activeControlRings), ringIndex, pointIndex);
      setEditedControlRings(next);
      setSelectedVertex(null);
    },
    [activeControlRings, pushEditSnapshot, setEditedControlRings],
  );

  const handleUndo = useCallback(() => {
    const current = useStore.getState().editedControlRings;
    const undone = undoState(editHistoryRef.current, current ? cloneRings(current) : null);
    if (!undone) return;
    setEditHistory(undone.history);
    setEditedControlRings(undone.value);
    setSelectedVertex(null);
  }, [setEditedControlRings]);

  const handleRedo = useCallback(() => {
    const current = useStore.getState().editedControlRings;
    const redone = redoState(editHistoryRef.current, current ? cloneRings(current) : null);
    if (!redone) return;
    setEditHistory(redone.history);
    setEditedControlRings(redone.value);
    setSelectedVertex(null);
  }, [setEditedControlRings]);

  const handleResetEdits = useCallback(() => {
    if (useStore.getState().editedControlRings === null) return;
    pushEditSnapshot(useStore.getState().editedControlRings);
    setEditedControlRings(null);
    setSelectedVertex(null);
  }, [pushEditSnapshot, setEditedControlRings]);

  const handleDrawPoint = useCallback((pt: Pt) => {
    setDraftPoints((prev) => [...prev, pt]);
  }, []);

  const handleDrawClose = useCallback(() => {
    const cleaned = cleanDraftRing(draftPoints);
    if (!cleaned) {
      setDraftPoints([]);
      return;
    }
    pushEditSnapshot(useStore.getState().editedControlRings);
    const next = commitDrawnRing(activeControlRings, cleaned, drawCombineMode);
    setEditedControlRings(next);
    setDraftPoints([]);
    setSelectedVertex(null);
  }, [activeControlRings, draftPoints, drawCombineMode, pushEditSnapshot, setEditedControlRings]);

  const handleDrawUndoPoint = useCallback(() => {
    setDraftPoints((prev) => prev.slice(0, -1));
  }, []);

  const handleDrawCancel = useCallback(() => {
    setDraftPoints([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const mod = event.ctrlKey || event.metaKey;
      const lower = event.key.toLowerCase();

      if (drawMode && event.key === 'Enter' && draftPoints.length >= 3) {
        event.preventDefault();
        handleDrawClose();
        return;
      }
      if (drawMode && event.key === 'Escape' && draftPoints.length > 0) {
        event.preventDefault();
        handleDrawCancel();
        return;
      }
      if (mod && lower === 'z' && event.shiftKey) {
        event.preventDefault();
        handleRedo();
        return;
      }
      if (mod && lower === 'y') {
        event.preventDefault();
        handleRedo();
        return;
      }
      if (mod && lower === 'z') {
        event.preventDefault();
        if (drawMode && draftPoints.length > 0) {
          handleDrawUndoPoint();
        } else {
          handleUndo();
        }
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (drawMode && draftPoints.length > 0) {
          event.preventDefault();
          handleDrawUndoPoint();
          return;
        }
        if (selectedVertex && editPoints) {
          event.preventDefault();
          handleVertexRemove(selectedVertex.ringIndex, selectedVertex.pointIndex);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    draftPoints.length,
    drawMode,
    editPoints,
    handleDrawCancel,
    handleDrawClose,
    handleDrawUndoPoint,
    handleRedo,
    handleUndo,
    handleVertexRemove,
    selectedVertex,
  ]);

  if (!image) return null;

  const contours = result?.stats.contours ?? 0;
  const curvePoints = result?.stats.points ?? 0;
  const controlPoints = activeControlRings.reduce((sum, ring) => sum + ring.length, 0);
  const canUndo = editHistory.past.length > 0;
  const canRedo = editHistory.future.length > 0;

  const handleSimplifyChange = (epsilon: number) => {
    setEditHistory(createHistory<Ring[] | null>(30));
    setSelectedVertex(null);
    setVectorSettings({ epsilon });
  };

  const handleDownload = () => {
    if (!result || contours === 0) return;
    downloadText(result.svg, `${image.name}.svg`, 'image/svg+xml;charset=utf-8');
  };

  return (
    <div className="studio-layout">
      <aside className="parchment-card" aria-label="SVG vectorization settings">
        <h2 className="card-title">
          <SlidersIcon size={18} />
          <span>Vector Outline</span>
        </h2>

        <label className="slider-row">
          <span className="slider-header">
            <span>Simplify</span>
            <span className="slider-value">{vectorSettings.epsilon.toFixed(1)} px</span>
          </span>
          <input
            type="range"
            min={0}
            max={5}
            step={0.1}
            value={vectorSettings.epsilon}
            aria-label="Simplify"
            onChange={(e) => handleSimplifyChange(Number(e.target.value))}
          />
        </label>

        <label className="slider-row">
          <span className="slider-header">
            <span>Smooth</span>
            <span className="slider-value">{vectorSettings.smoothing}</span>
          </span>
          <input
            type="range"
            min={0}
            max={4}
            step={1}
            value={vectorSettings.smoothing}
            aria-label="Smooth"
            onChange={(e) => setVectorSettings({ smoothing: Number(e.target.value) })}
          />
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={editPoints}
            onChange={(e) => {
              setEditPoints(e.target.checked);
              if (e.target.checked) {
                setDrawMode(false);
                setDraftPoints([]);
              } else {
                setSelectedVertex(null);
              }
            }}
          />
          <span>Edit points</span>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={drawMode}
            onChange={(e) => {
              setDrawMode(e.target.checked);
              if (e.target.checked) {
                setEditPoints(false);
                setSelectedVertex(null);
              } else {
                setDraftPoints([]);
              }
            }}
          />
          <span>Draw contour</span>
        </label>

        {drawMode && (
          <div className="card-section">
            <div className="segmented" role="group" aria-label="Draw contour mode">
              <button
                type="button"
                className={drawCombineMode === 'add' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setDrawCombineMode('add')}
              >
                Add / Hole
              </button>
              <button
                type="button"
                className={drawCombineMode === 'replace' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setDrawCombineMode('replace')}
              >
                Replace
              </button>
            </div>
            {draftPoints.length > 0 && (
              <>
                <span className="card-label">Drawing: {draftPoints.length} pts</span>
                <div className="cleanup-grid">
                  <button
                    type="button"
                    className="btn btn-parchment btn-sm"
                    disabled={draftPoints.length < 3}
                    onClick={handleDrawClose}
                  >
                    Close (Enter)
                  </button>
                  <button
                    type="button"
                    className="btn btn-parchment btn-sm"
                    onClick={handleDrawUndoPoint}
                  >
                    Undo pt
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-parchment btn-sm"
                  onClick={handleDrawCancel}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}

        <ColorSwatchPicker
          label="Contour color"
          value={contourColor}
          presets={CONTOUR_COLOR_PRESETS}
          onChange={setContourColor}
        />

        {!importedSvgRings && (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showMask}
              onChange={(e) => setShowMask(e.target.checked)}
            />
            <span>Show mask</span>
          </label>
        )}

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={flatBaseY !== null}
            disabled={activeControlRings.length === 0}
            onChange={(e) => {
              if (!e.target.checked) {
                setFlatBaseY(null);
                return;
              }
              const defaultY = contourBounds
                ? Math.round((contourBounds.maxY - (contourBounds.maxY - contourBounds.minY) * 0.06) * 10) / 10
                : Math.round(image.height * 0.9);
              setFlatBaseY(defaultY);
            }}
          />
          <span>Flat base cut</span>
        </label>

        {flatBaseY !== null && contourBounds && (
          <label className="slider-row">
            <span className="slider-header">
              <span>Cut height</span>
              <span className="slider-value">y = {flatBaseY.toFixed(1)} px</span>
            </span>
            <input
              type="range"
              min={Math.ceil(contourBounds.minY + 1)}
              max={Math.max(Math.ceil(contourBounds.minY + 2), Math.floor(contourBounds.maxY))}
              step={0.5}
              value={Math.min(
                Math.max(Math.ceil(contourBounds.minY + 2), Math.floor(contourBounds.maxY)),
                Math.max(Math.ceil(contourBounds.minY + 1), flatBaseY),
              )}
              aria-label="Flat base cut height"
              onChange={(e) => setFlatBaseY(Number(e.target.value))}
            />
          </label>
        )}

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={mirror.verticalX !== null}
            disabled={activeControlRings.length === 0}
            onChange={(e) => {
              if (!e.target.checked) {
                setMirror({ verticalX: null });
                return;
              }
              const defaultX = contourBounds
                ? Math.round(((contourBounds.minX + contourBounds.maxX) / 2) * 10) / 10
                : Math.round(image.width / 2);
              setMirror({ verticalX: defaultX });
            }}
          />
          <span>Vertical mirror</span>
        </label>

        {mirror.verticalX !== null && contourBounds && (
          <div className="card-section">
            <div className="segmented" role="group" aria-label="Vertical mirror direction">
              <button
                type="button"
                className={mirror.verticalSide === 'left' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setMirror({ verticalSide: 'left' })}
              >
                Left → Right
              </button>
              <button
                type="button"
                className={mirror.verticalSide === 'right' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setMirror({ verticalSide: 'right' })}
              >
                Right → Left
              </button>
            </div>
            <label className="slider-row">
              <span className="slider-header">
                <span>Mirror X</span>
                <span className="slider-value">x = {mirror.verticalX.toFixed(1)} px</span>
              </span>
              <input
                type="range"
                min={Math.ceil(contourBounds.minX + 1)}
                max={Math.max(Math.ceil(contourBounds.minX + 2), Math.floor(contourBounds.maxX - 1))}
                step={0.5}
                value={Math.min(
                  Math.max(Math.ceil(contourBounds.minX + 2), Math.floor(contourBounds.maxX - 1)),
                  Math.max(Math.ceil(contourBounds.minX + 1), mirror.verticalX),
                )}
                aria-label="Vertical mirror axis"
                onChange={(e) => setMirror({ verticalX: Number(e.target.value) })}
              />
            </label>
          </div>
        )}

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={mirror.horizontalY !== null}
            disabled={activeControlRings.length === 0}
            onChange={(e) => {
              if (!e.target.checked) {
                setMirror({ horizontalY: null });
                return;
              }
              const defaultY = contourBounds
                ? Math.round(((contourBounds.minY + contourBounds.maxY) / 2) * 10) / 10
                : Math.round(image.height / 2);
              setMirror({ horizontalY: defaultY });
            }}
          />
          <span>Horizontal mirror</span>
        </label>

        {mirror.horizontalY !== null && contourBounds && (
          <div className="card-section">
            <div className="segmented" role="group" aria-label="Horizontal mirror direction">
              <button
                type="button"
                className={mirror.horizontalSide === 'top' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setMirror({ horizontalSide: 'top' })}
              >
                Top → Bottom
              </button>
              <button
                type="button"
                className={mirror.horizontalSide === 'bottom' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => setMirror({ horizontalSide: 'bottom' })}
              >
                Bottom → Top
              </button>
            </div>
            <label className="slider-row">
              <span className="slider-header">
                <span>Mirror Y</span>
                <span className="slider-value">y = {mirror.horizontalY.toFixed(1)} px</span>
              </span>
              <input
                type="range"
                min={Math.ceil(contourBounds.minY + 1)}
                max={Math.max(Math.ceil(contourBounds.minY + 2), Math.floor(contourBounds.maxY - 1))}
                step={0.5}
                value={Math.min(
                  Math.max(Math.ceil(contourBounds.minY + 2), Math.floor(contourBounds.maxY - 1)),
                  Math.max(Math.ceil(contourBounds.minY + 1), mirror.horizontalY),
                )}
                aria-label="Horizontal mirror axis"
                onChange={(e) => setMirror({ horizontalY: Number(e.target.value) })}
              />
            </label>
          </div>
        )}

        <hr className="card-divider" />

        <div className="metric-list">
          <span>
            Contours: <strong>{contours}</strong>
          </span>
          <span>
            Control points: <strong>{controlPoints}</strong>
          </span>
          <span>
            Curve points: <strong>{curvePoints}</strong>
          </span>
          {result && (
            <span>
              SVG size:{' '}
              <strong>
                {result.width}×{result.height} px
              </strong>
            </span>
          )}
        </div>
      </aside>

      <div className="viewport-frame">
        <ImageCanvas
          showMask={showMask}
          vectorRings={result?.rings ?? null}
          controlRings={editPoints ? activeControlRings : null}
          selectedVertex={editPoints ? selectedVertex : null}
          onVertexSelect={setSelectedVertex}
          onVertexDragStart={handleVertexDragStart}
          onVertexDrag={handleVertexDrag}
          onVertexDragEnd={handleVertexDragEnd}
          onVertexInsert={handleVertexInsert}
          onVertexRemove={handleVertexRemove}
          cutLineY={flatBaseY}
          onCutLineChange={setFlatBaseY}
          mirrorX={mirror.verticalX}
          mirrorSideX={mirror.verticalSide}
          onMirrorXChange={(verticalX) => setMirror({ verticalX })}
          mirrorY={mirror.horizontalY}
          mirrorSideY={mirror.horizontalSide}
          onMirrorYChange={(horizontalY) => setMirror({ horizontalY })}
          drawMode={drawMode}
          draftPoints={draftPoints}
          onDrawPoint={handleDrawPoint}
          onDrawClose={handleDrawClose}
        />
      </div>

      <aside className="action-rail" aria-label="SVG actions">
        <button
          type="button"
          className="btn btn-cream btn-block"
          disabled={contours === 0}
          onClick={() => setStep('stl')}
        >
          <CubeIcon size={18} />
          <span>Extrude to STL →</span>
        </button>

        <button
          type="button"
          className="btn btn-espresso btn-block"
          disabled={contours === 0}
          onClick={handleDownload}
        >
          <DownloadIcon size={18} />
          <span>Download SVG</span>
        </button>

        <div className="action-pair">
          <button
            type="button"
            className="btn btn-wood btn-sm"
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            onClick={handleUndo}
          >
            <UndoIcon size={14} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            className="btn btn-wood btn-sm"
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            onClick={handleRedo}
          >
            <RedoIcon size={14} />
            <span>Redo</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-wood btn-sm"
          disabled={editedControlRings === null}
          onClick={handleResetEdits}
        >
          Reset edits
        </button>

        {!importedSvgRings && (
          <button type="button" className="btn btn-wood btn-block" onClick={() => setStep('select')}>
            ← Back to selection
          </button>
        )}

        <button type="button" className="btn btn-wood btn-block" onClick={reset}>
          <RefreshIcon size={16} />
          <span>New image</span>
        </button>

        <MascotCallout
          message={
            drawMode
              ? 'Click to place corners · Click first dot or press Enter to close (draw inside to make a hole)!'
              : mirror.verticalX !== null || mirror.horizontalY !== null
                ? 'Drag the blue mirror line to align your symmetry axis!'
                : flatBaseY !== null
                  ? 'Drag the red cut line up or down to make flat meeple feet!'
                  : editPoints
                    ? 'Drag dots to reshape · Click edge to add · Alt/right-click dot to delete!'
                    : 'Drag to pan when zoomed · Turn on Edit points to reshape!'
          }
        />
      </aside>
    </div>
  );
}
