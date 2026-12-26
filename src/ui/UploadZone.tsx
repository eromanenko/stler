import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { EXAMPLES } from '../app/examples';
import { ACCEPTED_TYPES, loadImageFile } from '../app/imageLoader';
import { useStore } from '../state/store';
import { isSvgFile, loadSvgFile } from '../vector/parseSvg';
import { ImageIcon, MeepleLogo, VectorIcon } from './Icons';

export function UploadZone() {
  const setImage = useStore((state) => state.setImage);
  const setImportedSvg = useStore((state) => state.setImportedSvg);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const svgInputRef = useRef<HTMLInputElement | null>(null);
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

  const handleSvgFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsLoading(true);
      try {
        const loaded = await loadSvgFile(file);
        setImportedSvg(loaded.image, loaded.rings);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not load SVG';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [setImportedSvg],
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
      if (isSvgFile(file)) {
        void handleSvgFile(file);
      } else {
        void handleFile(file);
      }
    }
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleFile(file);
    }
  };

  const onSvgInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleSvgFile(file);
    }
  };

  const handleExampleClick = async (filename: string) => {
    setError(null);
    setIsLoading(true);
    try {
      const url = `${import.meta.env.BASE_URL}examples/${filename}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Could not load example (${response.status})`);
      }
      const blob = await response.blob();
      const file = new File([blob], filename, { type: blob.type });
      const loaded = await loadImageFile(file);
      setImage(loaded);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load example';
      setError(message);
    } finally {
      setIsLoading(false);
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
        <MeepleLogo size={72} />
        <h2 className="upload-title">Turn your image into a 3D-ready token or meeple</h2>
        <p className="upload-hint">
          Drop an image or SVG, paste from clipboard, or choose a file (PNG, JPG, WEBP, SVG)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="visually-hidden"
          onChange={onInputChange}
        />
        <input
          ref={svgInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="visually-hidden"
          onChange={onSvgInputChange}
        />
        <div className="upload-actions">
          <button
            type="button"
            className="btn btn-cream"
            disabled={isLoading}
            onClick={() => inputRef.current?.click()}
          >
            <ImageIcon size={18} />
            <span>{isLoading ? 'Loading…' : 'Choose image'}</span>
          </button>
          <button
            type="button"
            className="btn btn-espresso"
            disabled={isLoading}
            onClick={() => svgInputRef.current?.click()}
          >
            <VectorIcon size={18} />
            <span>Choose SVG</span>
          </button>
        </div>
        {error && (
          <p className="upload-error" role="alert">
            {error}
          </p>
        )}
        <div className="examples-section">
          <h3 className="examples-heading">Or pick a board-game example:</h3>
          <div className="examples">
            {EXAMPLES.map((example) => (
              <button
                key={example.file}
                type="button"
                className="example-btn"
                aria-label={`Example: ${example.label}`}
                disabled={isLoading}
                onClick={() => void handleExampleClick(example.file)}
              >
                <img
                  src={`${import.meta.env.BASE_URL}examples/${example.file}`}
                  alt=""
                  width={64}
                  height={64}
                />
                <span>{example.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
