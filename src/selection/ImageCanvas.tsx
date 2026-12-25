import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useStore } from '../state/store';
import { Toolbar } from '../ui/Toolbar';
import { maskToRgba } from './maskOverlay';
import { fitView, pan, screenToImage, zoomAt } from './viewTransform';
import type { Point, View } from './viewTransform';

export interface ImageCanvasProps {
  onImagePointer?: (p: Point, e: PointerEvent) => void;
}

const DEFAULT_MASK_COLOR = [47, 111, 235] as const;

export function ImageCanvas({ onImagePointer }: ImageCanvasProps) {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const reset = useStore((state) => state.reset);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, offsetX: 0, offsetY: 0 });
  const containerSizeRef = useRef({ width: 0, height: 0 });
  const hasFittedRef = useRef(false);
  const panStateRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);

  const [view, setView] = useState<View>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [cursorImgPos, setCursorImgPos] = useState<Point | null>(null);

  const applyView = useCallback((next: View) => {
    viewRef.current = next;
    setView(next);
  }, []);

  const fitToContainer = useCallback(() => {
    if (!image) return;
    const { width, height } = containerSizeRef.current;
    if (width <= 0 || height <= 0) return;
    applyView(fitView(image.width, image.height, width, height));
    hasFittedRef.current = true;
  }, [applyView, image]);

  const maskOverlayCanvas = useMemo(() => {
    if (!image || !mask) return null;
    const overlay = document.createElement('canvas');
    overlay.width = image.width;
    overlay.height = image.height;
    const ctx = overlay.getContext('2d');
    if (!ctx) return null;
    const rgba = maskToRgba(mask, image.width, image.height, DEFAULT_MASK_COLOR, 110);
    const imgData = new ImageData(new Uint8ClampedArray(rgba), image.width, image.height);
    ctx.putImageData(imgData, 0, 0);
    return overlay;
  }, [image, mask]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = containerSizeRef.current;
    const dpr = window.devicePixelRatio || 1;
    const currentView = viewRef.current;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (width <= 0 || height <= 0) return;

    ctx.setTransform(
      dpr * currentView.scale,
      0,
      0,
      dpr * currentView.scale,
      dpr * currentView.offsetX,
      dpr * currentView.offsetY,
    );
    ctx.imageSmoothingEnabled = currentView.scale < 2;
    ctx.drawImage(image.canvas, 0, 0);

    if (maskOverlayCanvas) {
      ctx.drawImage(maskOverlayCanvas, 0, 0);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1 / currentView.scale;
    ctx.strokeRect(0, 0, image.width, image.height);
  }, [image, maskOverlayCanvas]);

  // Fit whenever a new image loads
  useEffect(() => {
    hasFittedRef.current = false;
    fitToContainer();
  }, [image, fitToContainer]);

  // Resize canvas to container using ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = (width: number, height: number) => {
      containerSizeRef.current = { width, height };
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      if (!hasFittedRef.current && width > 0 && height > 0) {
        fitToContainer();
      } else {
        draw();
      }
    };

    const rect = container.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [draw, fitToContainer]);

  // Redraw when view or mask overlay changes
  useEffect(() => {
    draw();
  }, [draw, view]);

  // Track Space key for panning
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !isEditable(event.target)) {
        event.preventDefault();
        setSpacePressed(true);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setSpacePressed(false);
      }
    };

    const onBlur = () => {
      setSpacePressed(false);
      panStateRef.current = null;
      setIsPanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Wheel zoom (non-passive so preventDefault works)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const screenX = event.clientX - rect.left;
      const screenY = event.clientY - rect.top;
      const factor = Math.exp(-event.deltaY * 0.0015);
      applyView(zoomAt(viewRef.current, factor, screenX, screenY));
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [applyView]);

  const zoomCenter = useCallback(
    (factor: number) => {
      const { width, height } = containerSizeRef.current;
      applyView(zoomAt(viewRef.current, factor, width / 2, height / 2));
    },
    [applyView],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    const shouldPan = event.button === 1 || (event.button === 0 && spacePressed);
    if (shouldPan) {
      event.preventDefault();
      panStateRef.current = {
        pointerId: event.pointerId,
        lastX: event.clientX,
        lastY: event.clientY,
      };
      setIsPanning(true);
      canvas.setPointerCapture(event.pointerId);
      return;
    }

    if (event.button === 0 && onImagePointer) {
      const rect = canvas.getBoundingClientRect();
      const imgPt = screenToImage(
        viewRef.current,
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      if (imgPt.x >= 0 && imgPt.y >= 0 && imgPt.x < image.width && imgPt.y < image.height) {
        onImagePointer(imgPt, event.nativeEvent);
      }
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    if (panStateRef.current && panStateRef.current.pointerId === event.pointerId) {
      const dx = event.clientX - panStateRef.current.lastX;
      const dy = event.clientY - panStateRef.current.lastY;
      panStateRef.current.lastX = event.clientX;
      panStateRef.current.lastY = event.clientY;
      applyView(pan(viewRef.current, dx, dy));
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const imgPt = screenToImage(
      viewRef.current,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
    if (imgPt.x >= 0 && imgPt.y >= 0 && imgPt.x < image.width && imgPt.y < image.height) {
      setCursorImgPos(imgPt);
    } else {
      setCursorImgPos(null);
    }
  };

  const endPan = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (panStateRef.current && panStateRef.current.pointerId === event.pointerId) {
      if (canvas?.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      panStateRef.current = null;
      setIsPanning(false);
    }
  };

  if (!image) return null;

  const isScaled = image.width !== image.originalWidth || image.height !== image.originalHeight;
  const cursorClass = isPanning ? 'grabbing' : spacePressed ? 'grab' : 'default';

  return (
    <section className="workspace" aria-label="Image workspace">
      <Toolbar
        onFit={fitToContainer}
        onZoomIn={() => zoomCenter(1.25)}
        onZoomOut={() => zoomCenter(0.8)}
        onNewImage={reset}
      />
      <div ref={containerRef} className="canvas-container">
        <canvas
          ref={canvasRef}
          className="image-canvas"
          style={{ cursor: cursorClass }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPan}
          onPointerCancel={endPan}
          onPointerLeave={() => setCursorImgPos(null)}
          onDoubleClick={fitToContainer}
        />
      </div>
      <div className="status-bar">
        <span>
          Size: {image.width}×{image.height}
          {isScaled ? ` (original ${image.originalWidth}×${image.originalHeight})` : ''}
        </span>
        <span>Zoom: {Math.round(view.scale * 100)}%</span>
        <span>
          Cursor:{' '}
          {cursorImgPos
            ? `${Math.floor(cursorImgPos.x)}, ${Math.floor(cursorImgPos.y)}`
            : '—'}
        </span>
      </div>
    </section>
  );
}
