import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { downloadBinary, downloadText } from '../app/download';
import { useDebouncedValue } from '../app/useDebouncedValue';
import { useStore } from '../state/store';
import { vectorizeMask } from '../vector/vectorize';
import { geometryToBinaryStl } from './exportStl';
import { extrudeSvg } from './extrude';
import { checkGeometry } from './meshChecks';

const Viewer = lazy(() => import('../viewer/Viewer'));

export function StlStep() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const vectorSettings = useStore((state) => state.vectorSettings);
  const stlSettings = useStore((state) => state.stlSettings);
  const setStlSettings = useStore((state) => state.setStlSettings);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const debouncedStl = useDebouncedValue(stlSettings, 80);

  const svgResult = useMemo(() => {
    if (!image || !mask || maskVersion < 0) return null;
    const outputScale = image.scale > 0 ? 1 / image.scale : 1;
    return vectorizeMask(
      mask,
      image.width,
      image.height,
      {
        epsilon: vectorSettings.epsilon,
        smoothing: vectorSettings.smoothing,
      },
      outputScale,
    );
  }, [image, mask, maskVersion, vectorSettings.epsilon, vectorSettings.smoothing]);

  const extrudeOutcome = useMemo(() => {
    if (!svgResult || svgResult.stats.contours === 0) {
      return { extruded: null, report: null, error: 'No contours available to extrude' };
    }
    try {
      const extruded = extrudeSvg(svgResult.svg, debouncedStl);
      const report = checkGeometry(extruded.geometry);
      return { extruded, report, error: null as string | null };
    } catch (err) {
      return {
        extruded: null,
        report: null,
        error: err instanceof Error ? err.message : 'Failed to extrude SVG',
      };
    }
  }, [svgResult, debouncedStl]);

  const lastGeometryRef = useRef(extrudeOutcome.extruded?.geometry ?? null);
  useEffect(() => {
    const nextGeo = extrudeOutcome.extruded?.geometry ?? null;
    if (lastGeometryRef.current && lastGeometryRef.current !== nextGeo) {
      lastGeometryRef.current.dispose();
    }
    lastGeometryRef.current = nextGeo;
  }, [extrudeOutcome.extruded]);

  useEffect(() => {
    return () => {
      lastGeometryRef.current?.dispose();
      lastGeometryRef.current = null;
    };
  }, []);

  if (!image) return null;

  const { extruded, report, error } = extrudeOutcome;

  const widthValue =
    stlSettings.sizeAxis === 'width'
      ? String(stlSettings.sizeMm)
      : extruded
        ? extruded.widthMm.toFixed(1)
        : '';
  const heightValue =
    stlSettings.sizeAxis === 'height'
      ? String(stlSettings.sizeMm)
      : extruded
        ? extruded.heightMm.toFixed(1)
        : '';

  const handleSizeChange = (axis: 'width' | 'height', raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setStlSettings({ sizeAxis: axis, sizeMm: parsed });
  };

  const handleThicknessChange = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setStlSettings({ thicknessMm: parsed });
  };

  const handleDownloadSvg = () => {
    if (!svgResult || svgResult.stats.contours === 0) return;
    downloadText(svgResult.svg, `${image.name}.svg`, 'image/svg+xml;charset=utf-8');
  };

  const handleDownloadStl = () => {
    if (!extruded) return;
    const stl = geometryToBinaryStl(extruded.geometry);
    downloadBinary(stl, `${image.name}.stl`, 'model/stl');
  };

  return (
    <section className="stl-step" aria-label="STL extrusion workspace">
      <div className="stl-panel" role="toolbar" aria-label="STL settings">
        <div className="stl-inputs">
          <label className="stl-input-label" htmlFor="stl-width-mm">
            <span>Width (mm)</span>
            <input
              id="stl-width-mm"
              name="widthMm"
              type="number"
              min={1}
              max={500}
              step={0.5}
              aria-label="Width (mm)"
              value={widthValue}
              onChange={(e) => handleSizeChange('width', e.target.value)}
            />
          </label>
          <label className="stl-input-label" htmlFor="stl-height-mm">
            <span>Height (mm)</span>
            <input
              id="stl-height-mm"
              name="heightMm"
              type="number"
              min={1}
              max={500}
              step={0.5}
              aria-label="Height (mm)"
              value={heightValue}
              onChange={(e) => handleSizeChange('height', e.target.value)}
            />
          </label>
          <label className="stl-input-label" htmlFor="stl-thickness-mm">
            <span>Thickness (mm)</span>
            <input
              id="stl-thickness-mm"
              name="thicknessMm"
              type="number"
              min={0.4}
              max={200}
              step={0.1}
              aria-label="Thickness (mm)"
              value={stlSettings.thicknessMm}
              onChange={(e) => handleThicknessChange(e.target.value)}
            />
          </label>
        </div>

        <div className="toolbar-group vector-actions">
          <button type="button" className="btn" onClick={() => setStep('svg')}>
            ← Back to SVG
          </button>
          <button
            type="button"
            className="btn"
            disabled={!svgResult || svgResult.stats.contours === 0}
            onClick={handleDownloadSvg}
          >
            Download SVG
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!extruded}
            onClick={handleDownloadStl}
          >
            Download STL
          </button>
          <button type="button" className="btn" onClick={reset}>
            New image
          </button>
        </div>
      </div>

      {extruded && report && (
        <div className="stl-metrics-bar">
          <span>
            Dimensions:{' '}
            <strong>
              {extruded.widthMm.toFixed(1)} × {extruded.heightMm.toFixed(1)} ×{' '}
              {extruded.thicknessMm.toFixed(1)} mm
            </strong>
          </span>
          <span>
            Triangles: <strong>{report.triangleCount.toLocaleString()}</strong>
          </span>
          <span className={report.valid ? 'badge badge-ok' : 'badge badge-warn'}>
            {report.watertight && !report.hasNaN
              ? 'Watertight ✓'
              : `Check failed (open: ${report.openEdges}, non-manifold: ${report.nonManifoldEdges}${report.hasNaN ? ', NaN' : ''})`}
          </span>
        </div>
      )}

      <div className="viewer-shell">
        {error ? (
          <div className="viewer-fallback" role="alert">
            <p className="upload-error">{error}</p>
          </div>
        ) : extruded ? (
          <Suspense fallback={<div className="viewer-loading">Loading 3D preview…</div>}>
            <Viewer
              geometry={extruded.geometry}
              widthMm={extruded.widthMm}
              heightMm={extruded.heightMm}
              thicknessMm={extruded.thicknessMm}
            />
          </Suspense>
        ) : null}
      </div>

      <p className="hint-line">
        Width and height stay aspect-locked · Binary STL uses millimeters with base resting at Z = 0
      </p>
    </section>
  );
}
