import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isEditableTarget } from '../app/dom';
import { downloadText } from '../app/download';
import { useDebouncedValue } from '../app/useDebouncedValue';
import { ImageCanvas } from '../selection/ImageCanvas';
import type { VertexSelection } from '../selection/ImageCanvas';
import { createHistory, pushState, redoState, undoState } from '../state/history';
import type { History } from '../state/history';
import { useStore } from '../state/store';
import { CubeIcon, DownloadIcon, RedoIcon, RefreshIcon, SlidersIcon, UndoIcon } from '../ui/Icons';
import { MascotCallout } from '../ui/MascotCallout';
import { cloneRings, insertVertex, moveVertex, removeVertex } from './editRings';
import type { Pt, Ring } from './types';
import { buildVectorFromControlRings, extractControlRings } from './vectorize';

export function SvgStep() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const vectorSettings = useStore((state) => state.vectorSettings);
  const editedControlRings = useStore((state) => state.editedControlRings);
  const setVectorSettings = useStore((state) => state.setVectorSettings);
  const setEditedControlRings = useStore((state) => state.setEditedControlRings);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const [showMask, setShowMask] = useState(false);
  const [editPoints, setEditPoints] = useState(false);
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
    if (!image || !mask || maskVersion < 0) return [];
    return extractControlRings(mask, image.width, image.height, debouncedSettings.epsilon);
  }, [image, mask, maskVersion, debouncedSettings.epsilon]);

  const activeControlRings = editedControlRings ?? autoControlRings;

  const result = useMemo(() => {
    if (!image || activeControlRings.length === 0) return null;
    const outputScale = image.scale > 0 ? 1 / image.scale : 1;
    return buildVectorFromControlRings(
      activeControlRings,
      image.width,
      image.height,
      debouncedSettings.smoothing,
      outputScale,
    );
  }, [image, activeControlRings, debouncedSettings.smoothing]);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const mod = event.ctrlKey || event.metaKey;
      const lower = event.key.toLowerCase();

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
        handleUndo();
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedVertex && editPoints) {
        event.preventDefault();
        handleVertexRemove(selectedVertex.ringIndex, selectedVertex.pointIndex);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editPoints, handleRedo, handleUndo, handleVertexRemove, selectedVertex]);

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
              if (!e.target.checked) setSelectedVertex(null);
            }}
          />
          <span>Edit points</span>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={showMask}
            onChange={(e) => setShowMask(e.target.checked)}
          />
          <span>Show mask</span>
        </label>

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

        <button type="button" className="btn btn-wood btn-block" onClick={() => setStep('select')}>
          ← Back to selection
        </button>

        <button type="button" className="btn btn-wood btn-block" onClick={reset}>
          <RefreshIcon size={16} />
          <span>New image</span>
        </button>

        <MascotCallout
          message={
            editPoints
              ? 'Drag dots to reshape · Click edge to add · Alt/right-click dot to delete!'
              : 'Drag to pan when zoomed · Turn on Edit points to reshape!'
          }
        />
      </aside>
    </div>
  );
}
