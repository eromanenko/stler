import { useCallback, useEffect, useRef } from 'react';
import {
  defaultSpeckArea,
  fillHoles,
  invertMask,
  keepLargest,
  removeIslands,
} from './cleanup';
import { paintLine } from './grabcutHints';
import type { Point } from './viewTransform';
import { useStore } from '../state/store';

export interface UseRefineOptions {
  commitIfActive: () => void;
}

export function useRefine({ commitIfActive }: UseRefineOptions) {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const tool = useStore((state) => state.tool);
  const brushMode = useStore((state) => state.brushMode);
  const brushSize = useStore((state) => state.brushSize);
  const canUndo = useStore((state) => state.history.past.length > 0);
  const canRedo = useStore((state) => state.history.future.length > 0);

  const setTool = useStore((state) => state.setTool);
  const setBrushMode = useStore((state) => state.setBrushMode);
  const setBrushSize = useStore((state) => state.setBrushSize);
  const setMask = useStore((state) => state.setMask);
  const touchMask = useStore((state) => state.touchMask);
  const pushHistory = useStore((state) => state.pushHistory);
  const undoStore = useStore((state) => state.undo);
  const redoStore = useStore((state) => state.redo);

  const workingMaskRef = useRef<Uint8Array | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const scheduleTouch = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      touchMask();
    });
  }, [touchMask]);

  const beginStroke = useCallback(() => {
    if (!image) return;
    commitIfActive();
    pushHistory();
    const current = useStore.getState().mask;
    const working = current ? new Uint8Array(current) : new Uint8Array(image.width * image.height);
    workingMaskRef.current = working;
    setMask(working);
  }, [commitIfActive, image, pushHistory, setMask]);

  const paintSegment = useCallback(
    (from: Point, to: Point, altHeld: boolean) => {
      const working = workingMaskRef.current;
      if (!working || !image) return;
      const state = useStore.getState();
      const subtract = altHeld ? state.brushMode === 'add' : state.brushMode === 'subtract';
      const value = subtract ? 0 : 255;
      paintLine(working, image.width, image.height, from.x, from.y, to.x, to.y, state.brushSize / 2, value);
      scheduleTouch();
    },
    [image, scheduleTouch],
  );

  const endStroke = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (workingMaskRef.current) {
      touchMask();
      workingMaskRef.current = null;
    }
  }, [touchMask]);

  const handleUndo = useCallback(() => {
    commitIfActive();
    undoStore();
  }, [commitIfActive, undoStore]);

  const handleRedo = useCallback(() => {
    commitIfActive();
    redoStore();
  }, [commitIfActive, redoStore]);

  const handleFillHoles = useCallback(() => {
    if (!image) return;
    commitIfActive();
    const current = useStore.getState().mask;
    if (!current) return;
    pushHistory();
    setMask(fillHoles(current, image.width, image.height));
  }, [commitIfActive, image, pushHistory, setMask]);

  const handleRemoveSpecks = useCallback(() => {
    if (!image) return;
    commitIfActive();
    const current = useStore.getState().mask;
    if (!current) return;
    pushHistory();
    setMask(removeIslands(current, image.width, image.height, defaultSpeckArea(image.width, image.height)));
  }, [commitIfActive, image, pushHistory, setMask]);

  const handleKeepLargest = useCallback(() => {
    if (!image) return;
    commitIfActive();
    const current = useStore.getState().mask;
    if (!current) return;
    pushHistory();
    setMask(keepLargest(current, image.width, image.height));
  }, [commitIfActive, image, pushHistory, setMask]);

  const handleInvert = useCallback(() => {
    if (!image) return;
    commitIfActive();
    const current = useStore.getState().mask ?? new Uint8Array(image.width * image.height);
    pushHistory();
    setMask(invertMask(current));
  }, [commitIfActive, image, pushHistory, setMask]);

  // Keyboard shortcuts
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditable(event.target)) return;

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
      if (mod || event.altKey) return;

      if (lower === 'b') {
        event.preventDefault();
        commitIfActive();
        setTool('brush');
      } else if (lower === 'w') {
        event.preventDefault();
        setTool('select');
      } else if (lower === 'x') {
        event.preventDefault();
        const cur = useStore.getState().brushMode;
        setBrushMode(cur === 'add' ? 'subtract' : 'add');
      } else if (event.key === '[') {
        event.preventDefault();
        const cur = useStore.getState().brushSize;
        const step = Math.max(1, Math.round(cur * 0.1));
        setBrushSize(cur - step);
      } else if (event.key === ']') {
        event.preventDefault();
        const cur = useStore.getState().brushSize;
        const step = Math.max(1, Math.round(cur * 0.1));
        setBrushSize(cur + step);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitIfActive, handleRedo, handleUndo, setBrushMode, setBrushSize, setTool]);

  return {
    tool,
    setTool,
    brushMode,
    setBrushMode,
    brushSize,
    setBrushSize,
    hasMask: mask !== null,
    canUndo,
    canRedo,
    beginStroke,
    paintSegment,
    endStroke,
    undo: handleUndo,
    redo: handleRedo,
    fillHoles: handleFillHoles,
    removeSpecks: handleRemoveSpecks,
    keepLargest: handleKeepLargest,
    invert: handleInvert,
  };
}
