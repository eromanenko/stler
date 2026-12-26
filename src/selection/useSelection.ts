import { useCallback, useEffect, useRef, useState } from 'react';
import { combineMasks } from './combine';
import type { CombineMode } from './combine';
import { paintDisc } from './grabcutHints';
import { buildSamPrompt } from './samPrompt';
import { addPoint, setBox, startSession } from './session';
import type { Box, Session } from './session';
import { isEditableTarget } from '../app/dom';
import { useStore } from '../state/store';
import type { SelectionEngine } from '../state/store';
import { runGrabCut } from '../workers/grabcutClient';
import { decodeSam, embedImage, getCachedSamState, initSam } from '../workers/samClient';

export type SelectionStatusKind =
  | 'idle'
  | 'loading-model'
  | 'embedding'
  | 'ready'
  | 'busy'
  | 'error';

export interface SelectionStatus {
  kind: SelectionStatusKind;
  progress?: number;
  device?: 'webgpu' | 'wasm';
  message?: string;
}

export interface PointerMods {
  shift: boolean;
  alt: boolean;
}

export function useSelection() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const engine = useStore((state) => state.engine);
  const setEngineStore = useStore((state) => state.setEngine);
  const setMask = useStore((state) => state.setMask);
  const pushHistory = useStore((state) => state.pushHistory);
  const cancelToHistory = useStore((state) => state.cancelToHistory);

  const cached = image ? getCachedSamState(image.id) : { device: null, reshaped: null };

  const [mode, setMode] = useState<CombineMode>('new');
  const [session, setSessionState] = useState<Session | null>(null);
  const [status, setStatus] = useState<SelectionStatus>(() => {
    if (image && engine === 'sam' && cached.reshaped) {
      return { kind: 'ready', device: cached.device ?? undefined };
    }
    if (image && engine === 'grabcut') {
      return { kind: 'ready' };
    }
    return { kind: 'idle' };
  });

  const sessionRef = useRef<Session | null>(null);
  const maskRef = useRef<Uint8Array | null>(mask);
  const reqIdRef = useRef(0);
  const deviceRef = useRef<'webgpu' | 'wasm' | undefined>(cached.device ?? undefined);
  const reshapedRef = useRef<[number, number] | null>(cached.reshaped);
  const embeddedImageRef = useRef<object | null>(cached.reshaped && image ? image : null);
  const samErrorRef = useRef(false);
  const grabcutHintsRef = useRef<{ fg: Uint8Array; bg: Uint8Array } | null>(null);

  useEffect(() => {
    maskRef.current = mask;
  }, [mask]);

  const setSession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSessionState(next);
  }, []);

  // Initialize & embed SAM when image is loaded and engine === 'sam'
  useEffect(() => {
    if (!image || engine !== 'sam') return;
    if (embeddedImageRef.current === image && reshapedRef.current) {
      setStatus({ kind: 'ready', device: deviceRef.current });
      return;
    }

    let cancelled = false;
    samErrorRef.current = false;

    const run = async () => {
      try {
        if (!deviceRef.current) {
          setStatus({ kind: 'loading-model', progress: 0 });
          const device = await initSam((info) => {
            if (cancelled) return;
            setStatus({
              kind: 'loading-model',
              progress: Math.round(info.progress),
              message: info.file || undefined,
            });
          });
          if (cancelled) return;
          deviceRef.current = device;
        }

        setStatus({ kind: 'embedding', device: deviceRef.current });
        const reshaped = await embedImage(image.id, image.imageData);
        if (cancelled) return;
        reshapedRef.current = reshaped;
        embeddedImageRef.current = image;
        setStatus({ kind: 'ready', device: deviceRef.current });
      } catch (err) {
        if (cancelled) return;
        samErrorRef.current = true;
        setStatus({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Failed to initialize AI model',
        });
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [image, engine]);

  const setEngine = useCallback(
    (nextEngine: SelectionEngine) => {
      if (nextEngine === engine) return;
      reqIdRef.current += 1;
      if (sessionRef.current) {
        cancelToHistory();
        setSession(null);
      }
      grabcutHintsRef.current = null;
      setEngineStore(nextEngine);
      if (nextEngine === 'grabcut') {
        setStatus({ kind: 'ready' });
      } else if (embeddedImageRef.current === image && reshapedRef.current) {
        setStatus({ kind: 'ready', device: deviceRef.current });
      }
    },
    [cancelToHistory, engine, image, setEngineStore, setSession],
  );

  const runSam = useCallback(
    async (nextSession: Session) => {
      if (!image) return;
      if (!reshapedRef.current) {
        setStatus({
          kind: samErrorRef.current ? 'error' : 'embedding',
          message: samErrorRef.current ? 'AI model is unavailable' : 'Image is still being analyzed',
        });
        return;
      }

      const reqId = ++reqIdRef.current;
      const { coords, labels } = buildSamPrompt(
        nextSession.points,
        nextSession.box,
        image.width,
        image.height,
        reshapedRef.current,
      );
      if (labels.length === 0) return;

      setStatus({ kind: 'busy', device: deviceRef.current });
      try {
        const result = await decodeSam(coords, labels);
        if (reqId !== reqIdRef.current) return;
        setMask(combineMasks(nextSession.baseMask, result.mask, nextSession.mode));
        setStatus({ kind: 'ready', device: deviceRef.current });
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        samErrorRef.current = true;
        setStatus({
          kind: 'error',
          message: err instanceof Error ? err.message : 'SAM decode failed',
        });
      }
    },
    [image, setMask],
  );

  const runGrabCutSession = useCallback(
    async (nextSession: Session, isReset: boolean) => {
      if (!image) return;
      if (!nextSession.box) {
        setStatus({
          kind: 'error',
          message: 'GrabCut: drag a box around the object first',
        });
        return;
      }

      const reqId = ++reqIdRef.current;
      setStatus({ kind: 'busy' });

      try {
        let result: Uint8Array;
        if (isReset) {
          grabcutHintsRef.current = {
            fg: new Uint8Array(image.width * image.height),
            bg: new Uint8Array(image.width * image.height),
          };
          result = await runGrabCut({
            imageId: image.id,
            imageData: image.imageData,
            rect: nextSession.box,
            fg: null,
            bg: null,
            reset: true,
          });
        } else {
          const hints = grabcutHintsRef.current;
          result = await runGrabCut({
            imageId: image.id,
            imageData: image.imageData,
            rect: null,
            fg: hints?.fg ?? null,
            bg: hints?.bg ?? null,
            reset: false,
          });
        }
        if (reqId !== reqIdRef.current) return;
        setMask(combineMasks(nextSession.baseMask, result, nextSession.mode));
        setStatus({ kind: 'ready' });
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        setStatus({
          kind: 'error',
          message: err instanceof Error ? err.message : 'GrabCut failed',
        });
      }
    },
    [image, setMask],
  );

  const handleClick = useCallback(
    (p: { x: number; y: number }, mods: PointerMods) => {
      if (!image) return;

      const currentSession = sessionRef.current;
      let nextSession: Session;
      let isPositive = true;
      let isNewSession = false;

      if (mods.shift && mods.alt) {
        nextSession = startSession('subtract', maskRef.current);
        grabcutHintsRef.current = null;
        isNewSession = true;
      } else if (mods.shift) {
        nextSession = startSession('add', maskRef.current);
        grabcutHintsRef.current = null;
        isNewSession = true;
      } else if (mods.alt) {
        if (!currentSession) return;
        nextSession = currentSession;
        isPositive = false;
      } else if (currentSession) {
        nextSession = currentSession;
      } else {
        nextSession = startSession(mode, maskRef.current);
        isNewSession = true;
      }

      if (engine === 'grabcut' && (isNewSession || !nextSession.box)) {
        setSession(null);
        setStatus({
          kind: 'error',
          message: 'GrabCut: drag a box around the object first',
        });
        return;
      }

      if (engine === 'sam' && !reshapedRef.current) {
        setStatus({
          kind: samErrorRef.current ? 'error' : 'embedding',
          message: samErrorRef.current ? 'AI model is unavailable' : 'Image is still being analyzed',
        });
        return;
      }

      if (isNewSession) {
        pushHistory();
      }

      const updated = addPoint(nextSession, { x: p.x, y: p.y, positive: isPositive });
      setSession(updated);

      if (engine === 'sam') {
        void runSam(updated);
      } else {
        if (!grabcutHintsRef.current) {
          grabcutHintsRef.current = {
            fg: new Uint8Array(image.width * image.height),
            bg: new Uint8Array(image.width * image.height),
          };
        }
        const radius = Math.max(4, Math.round(Math.min(image.width, image.height) / 100));
        const target = isPositive ? grabcutHintsRef.current.fg : grabcutHintsRef.current.bg;
        paintDisc(target, image.width, image.height, p.x, p.y, radius, 255);
        void runGrabCutSession(updated, false);
      }
    },
    [engine, image, mode, pushHistory, runGrabCutSession, runSam, setSession],
  );

  const handleBox = useCallback(
    (box: Box, mods: PointerMods) => {
      if (!image) return;
      if (engine === 'sam' && !reshapedRef.current) {
        setStatus({
          kind: samErrorRef.current ? 'error' : 'embedding',
          message: samErrorRef.current ? 'AI model is unavailable' : 'Image is still being analyzed',
        });
        return;
      }
      const boxMode: CombineMode =
        mods.shift && mods.alt ? 'subtract' : mods.shift ? 'add' : mode;
      pushHistory();
      const nextSession = setBox(startSession(boxMode, maskRef.current), box);
      setSession(nextSession);

      if (engine === 'sam') {
        void runSam(nextSession);
      } else {
        void runGrabCutSession(nextSession, true);
      }
    },
    [engine, image, mode, pushHistory, runGrabCutSession, runSam, setSession],
  );

  const commit = useCallback(() => {
    if (!sessionRef.current) return;
    reqIdRef.current += 1;
    setSession(null);
    grabcutHintsRef.current = null;
    setStatus((prev) =>
      prev.kind === 'busy'
        ? { kind: 'ready', device: engine === 'sam' ? deviceRef.current : undefined }
        : prev,
    );
  }, [engine, setSession]);

  const commitIfActive = useCallback(() => {
    if (sessionRef.current) {
      commit();
    }
  }, [commit]);

  const cancel = useCallback(() => {
    if (!sessionRef.current) return;
    reqIdRef.current += 1;
    cancelToHistory();
    setSession(null);
    grabcutHintsRef.current = null;
    setStatus({ kind: 'ready', device: engine === 'sam' ? deviceRef.current : undefined });
  }, [cancelToHistory, engine, setSession]);

  const clear = useCallback(() => {
    if (sessionRef.current) {
      commit();
    }
    if (useStore.getState().mask !== null) {
      pushHistory();
      setMask(null);
    }
  }, [commit, pushHistory, setMask]);

  // Enter = done, Esc = cancel
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (event.key === 'Enter' && sessionRef.current) {
        event.preventDefault();
        commit();
      } else if (event.key === 'Escape' && sessionRef.current) {
        event.preventDefault();
        cancel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancel, commit]);

  return {
    engine,
    setEngine,
    mode,
    setMode,
    status,
    session,
    handleClick,
    handleBox,
    commit,
    commitIfActive,
    cancel,
    clear,
    hasMask: mask !== null,
  };
}
