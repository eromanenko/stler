import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ACCEPTED_TYPES, loadImageFile } from '../app/imageLoader';
import { useStore } from '../state/store';

export function UploadZone() {
  const setImage = useStore((state) => state.setImage);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsLoading(true);
      try {
        const loaded = await loadImageFile(file);
        setImage(loaded);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not decode image';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [setImage],
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const clipboard = event.clipboardData;
      if (!clipboard) return;

      if (clipboard.files.length > 0) {
        const first = clipboard.files[0];
        if (first.type.startsWith('image/')) {
          event.preventDefault();
          void handleFile(first);
          return;
        }
      }

      for (const item of Array.from(clipboard.items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const pasted = item.getAsFile();
          if (pasted) {
            event.preventDefault();
            void handleFile(pasted);
            return;
          }
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFile]);

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      void handleFile(file);
    }
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <div
      className={isDragging ? 'upload-zone dragging' : 'upload-zone'}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="upload-zone-content">
        <p className="upload-hint">
          Drop an image, paste from clipboard, or choose a file (PNG, JPG, WEBP)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="visually-hidden"
          onChange={onInputChange}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={isLoading}
          onClick={() => inputRef.current?.click()}
        >
          {isLoading ? 'Loading…' : 'Choose image'}
        </button>
        {error && (
          <p className="upload-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
