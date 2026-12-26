import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { isEditableTarget } from '../app/dom';
import { useStore } from '../state/store';
import type { BrushMode } from '../state/store';
import { Toolbar } from '../ui/Toolbar';
import type { Ring } from '../vector/types';
import { writeMaskToRgba } from './maskOverlay';
import { normalizeBox } from './session';
import type { Box, PromptPoint } from './session';
import type { PointerMods } from './useSelection';
import { fitView, pan, screenToImage, zoomAt } from './viewTransform';
import type { Point, View } from './viewTransform';

export interface CanvasOverlay {
  points: PromptPoint[];
  box: Box | null;
}

export interface BrushCursorConfig {
  size: number;
  mode: BrushMode;
}

export interface ImageCanvasProps {
  onImageClick?: (p: Point, mods: PointerMods) => void;
  onImageBox?: (box: Box, mods: PointerMods) => void;
  overlay?: CanvasOverlay;
  brush?: BrushCursorConfig | null;
  onBrushStart?: () => void;
  onBrushPaint?: (from: Point, to: Point, alt: boolean) => void;
  onBrushEnd?: () => void;
  toolbarExtra?: ReactNode;
  secondaryToolbar?: ReactNode;
  statusExtra?: ReactNode;
  vectorRings?: Ring[] | null;
  showMask?: boolean;
}

const DEFAULT_MASK_COLOR = [47, 111, 235] as const;
const DRAG_THRESHOLD_PX = 4;

function clampToImage(p: Point, width: number, height: number): Point {
  return {
    x: Math.max(0, Math.min(width, p.x)),
    y: Math.max(0, Math.min(height, p.y)),
  };
}

export function ImageCanvas({
  onImageClick,
  onImageBox,
  overlay,
  brush,
  onBrushStart,
  onBrushPaint,
  onBrushEnd,
  toolbarExtra,
  secondaryToolbar,
  statusExtra,
  vectorRings,
  showMask = true,
}: ImageCanvasProps) {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const reset = useStore((state) => state.reset);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, offsetX: 0, offsetY: 0 });
  const containerSizeRef = useRef({ width: 0, height: 0 });
  const hasFittedRef = useRef(false);
  const hoveredRef = useRef(false);
  const panStateRef = useRef<{ pointerId: number; lastX: number; lastY: number } | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startScreen: Point;
    startImg: Point;
    mods: PointerMods;
    isBox: boolean;
  } | null>(null);
  const brushStrokeRef = useRef<{ pointerId: number; lastImg: Point } | null>(null);
  const onBrushEndRef = useRef(onBrushEnd);
  const maskOverlayRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    imageData: ImageData;
    width: number;
    height: number;
    mask: Uint8Array | null;
    version: number;
  } | null>(null);

  useEffect(() => {
    onBrushEndRef.current = onBrushEnd;
  }, [onBrushEnd]);

  const [view, setView] = useState<View>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [altHeld, setAltHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [cursorImgPos, setCursorImgPos] = useState<Point | null>(null);
  const [dragBox, setDragBox] = useState<Box | null>(null);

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

    if (showMask && mask) {
      let overlayState = maskOverlayRef.current;
      if (
        !overlayState ||
        overlayState.width !== image.width ||
        overlayState.height !== image.height
      ) {
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = image.width;
        overlayCanvas.height = image.height;
        const overlayCtx = overlayCanvas.getContext('2d');
        if (overlayCtx) {
          overlayState = {
            canvas: overlayCanvas,
            ctx: overlayCtx,
            imageData: overlayCtx.createImageData(image.width, image.height),
            width: image.width,
            height: image.height,
            mask: null,
            version: -1,
          };
          maskOverlayRef.current = overlayState;
        } else {
          overlayState = null;
        }
      }
      if (overlayState) {
        if (overlayState.mask !== mask || overlayState.version !== maskVersion) {
          writeMaskToRgba(
            mask,
            image.width,
            image.height,
            DEFAULT_MASK_COLOR,
            overlayState.imageData.data,
            110,
          );
          overlayState.ctx.putImageData(overlayState.imageData, 0, 0);
          overlayState.mask = mask;
          overlayState.version = maskVersion;
        }
        ctx.drawImage(overlayState.canvas, 0, 0);
      }
    }

    if (vectorRings && vectorRings.length > 0) {
      ctx.save();
      ctx.beginPath();
      for (const ring of vectorRings) {
        if (ring.length < 3) continue;
        ctx.moveTo(ring[0].x, ring[0].y);
        for (let i = 1; i < ring.length; i++) {
          ctx.lineTo(ring[i].x, ring[i].y);
        }
        ctx.closePath();
      }
      ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
      ctx.fill('evenodd');
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.5 / currentView.scale;
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1 / currentView.scale;
    ctx.strokeRect(0, 0, image.width, image.height);

    const activeBox = dragBox ?? overlay?.box ?? null;
    if (activeBox) {
      const x = activeBox.x1;
      const y = activeBox.y1;
      const w = activeBox.x2 - activeBox.x1;
      const h = activeBox.y2 - activeBox.y1;
      ctx.save();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2 / currentView.scale;
      ctx.setLineDash([6 / currentView.scale, 4 / currentView.scale]);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    if (overlay?.points && overlay.points.length > 0) {
      const r = 8 / currentView.scale;
      const signLen = 4 / currentView.scale;
      const strokeW = 1.75 / currentView.scale;
      for (const pt of overlay.points) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = pt.positive ? '#22c55e' : '#ef4444';
        ctx.fill();
        ctx.lineWidth = strokeW;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(pt.x - signLen, pt.y);
        ctx.lineTo(pt.x + signLen, pt.y);
        if (pt.positive) {
          ctx.moveTo(pt.x, pt.y - signLen);
          ctx.lineTo(pt.x, pt.y + signLen);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (brush && cursorImgPos && isHovering && !isPanning && !spacePressed) {
      const isSubtract = altHeld ? brush.mode === 'add' : brush.mode === 'subtract';
      ctx.save();
      ctx.beginPath();
      ctx.arc(cursorImgPos.x, cursorImgPos.y, brush.size / 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.lineWidth = 2.5 / currentView.scale;
      ctx.stroke();
      ctx.strokeStyle = isSubtract ? '#ef4444' : '#ffffff';
      ctx.lineWidth = 1.25 / currentView.scale;
      ctx.stroke();
      ctx.restore();
    }
  }, [
    altHeld,
    brush,
    cursorImgPos,
    dragBox,
    image,
    isHovering,
    isPanning,
    mask,
    maskVersion,
    overlay,
    showMask,
    spacePressed,
    vectorRings,
  ]);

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

  // Redraw when view, overlay, cursor, or drag box changes
  useEffect(() => {
    draw();
  }, [draw, view]);

  // Track Space key for panning, Alt for brush invert / menu prevention
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !isEditableTarget(event.target)) {
        event.preventDefault();
        setSpacePressed(true);
      } else if (event.key === 'Alt' || event.keyCode === 18) {
        setAltHeld(true);
        if (hoveredRef.current) {
          event.preventDefault();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setSpacePressed(false);
      } else if (event.key === 'Alt' || event.keyCode === 18) {
        setAltHeld(false);
      }
    };

    const onBlur = () => {
      setSpacePressed(false);
      setAltHeld(false);
      panStateRef.current = null;
      dragStateRef.current = null;
      if (brushStrokeRef.current !== null) {
        brushStrokeRef.current = null;
        onBrushEndRef.current?.();
      }
      setIsPanning(false);
      setDragBox(null);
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

    if (event.button === 0 && brush) {
      const rect = canvas.getBoundingClientRect();
      const imgPt = screenToImage(
        viewRef.current,
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      setCursorImgPos(imgPt);
      brushStrokeRef.current = { pointerId: event.pointerId, lastImg: imgPt };
      canvas.setPointerCapture(event.pointerId);
      onBrushStart?.();
      onBrushPaint?.(imgPt, imgPt, event.altKey);
      return;
    }

    if (event.button === 0 && (onImageClick || onImageBox)) {
      const rect = canvas.getBoundingClientRect();
      const screenPt = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const imgPt = screenToImage(viewRef.current, screenPt.x, screenPt.y);
      dragStateRef.current = {
        pointerId: event.pointerId,
        startScreen: screenPt,
        startImg: imgPt,
        mods: { shift: event.shiftKey, alt: event.altKey },
        isBox: false,
      };
      canvas.setPointerCapture(event.pointerId);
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
    const screenPt = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const imgPt = screenToImage(viewRef.current, screenPt.x, screenPt.y);

    if (brushStrokeRef.current && brushStrokeRef.current.pointerId === event.pointerId) {
      const prev = brushStrokeRef.current.lastImg;
      brushStrokeRef.current.lastImg = imgPt;
      setCursorImgPos(imgPt);
      onBrushPaint?.(prev, imgPt, event.altKey);
      return;
    }

    if (dragStateRef.current && dragStateRef.current.pointerId === event.pointerId) {
      const ds = dragStateRef.current;
      const dist = Math.hypot(screenPt.x - ds.startScreen.x, screenPt.y - ds.startScreen.y);
      if (dist > DRAG_THRESHOLD_PX) {
        ds.isBox = true;
      }
      if (ds.isBox) {
        const a = clampToImage(ds.startImg, image.width, image.height);
        const b = clampToImage(imgPt, image.width, image.height);
        setDragBox(normalizeBox(a, b));
      }
    }

    if (brush) {
      setCursorImgPos(imgPt);
    } else if (imgPt.x >= 0 && imgPt.y >= 0 && imgPt.x < image.width && imgPt.y < image.height) {
      setCursorImgPos(imgPt);
    } else {
      setCursorImgPos(null);
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    if (panStateRef.current && panStateRef.current.pointerId === event.pointerId) {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      panStateRef.current = null;
      setIsPanning(false);
      return;
    }

    if (brushStrokeRef.current && brushStrokeRef.current.pointerId === event.pointerId) {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      brushStrokeRef.current = null;
      onBrushEnd?.();
      return;
    }

    if (dragStateRef.current && dragStateRef.current.pointerId === event.pointerId) {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      const ds = dragStateRef.current;
      dragStateRef.current = null;
      setDragBox(null);

      if (ds.isBox && onImageBox) {
        const rect = canvas.getBoundingClientRect();
        const endImg = screenToImage(
          viewRef.current,
          event.clientX - rect.left,
          event.clientY - rect.top,
        );
        const a = clampToImage(ds.startImg, image.width, image.height);
        const b = clampToImage(endImg, image.width, image.height);
        const box = normalizeBox(a, b);
        if (box.x2 - box.x1 >= 1 && box.y2 - box.y1 >= 1) {
          onImageBox(box, ds.mods);
        }
      } else if (!ds.isBox && onImageClick) {
        const p = ds.startImg;
        if (p.x >= 0 && p.y >= 0 && p.x < image.width && p.y < image.height) {
          onImageClick(p, ds.mods);
        }
      }
    }
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (panStateRef.current?.pointerId === event.pointerId) {
      panStateRef.current = null;
      setIsPanning(false);
    }
    if (brushStrokeRef.current?.pointerId === event.pointerId) {
      brushStrokeRef.current = null;
      onBrushEnd?.();
    }
    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = null;
      setDragBox(null);
    }
  };

  if (!image) return null;

  const isScaled = image.width !== image.originalWidth || image.height !== image.originalHeight;
  const cursorStyle = isPanning
    ? 'grabbing'
    : spacePressed
      ? 'grab'
      : brush
        ? 'none'
        : 'crosshair';
  const showCoords =
    cursorImgPos !== null &&
    cursorImgPos.x >= 0 &&
    cursorImgPos.y >= 0 &&
    cursorImgPos.x < image.width &&
    cursorImgPos.y < image.height;

  return (
    <section className="workspace" aria-label="Image workspace">
      <Toolbar
        onFit={fitToContainer}
        onZoomIn={() => zoomCenter(1.25)}
        onZoomOut={() => zoomCenter(0.8)}
        onNewImage={reset}
        extra={toolbarExtra}
      />
      {secondaryToolbar}
      <div ref={containerRef} className="canvas-container">
        <canvas
          ref={canvasRef}
          className="image-canvas"
          style={{ cursor: cursorStyle }}
          onPointerEnter={() => {
            hoveredRef.current = true;
            setIsHovering(true);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={() => {
            hoveredRef.current = false;
            setIsHovering(false);
            setCursorImgPos(null);
          }}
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
          {showCoords ? `${Math.floor(cursorImgPos.x)}, ${Math.floor(cursorImgPos.y)}` : '—'}
        </span>
        {statusExtra}
      </div>
    </section>
  );
}
