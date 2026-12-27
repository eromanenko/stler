import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { downloadBinary, downloadText } from '../app/download';
import { useDebouncedValue } from '../app/useDebouncedValue';
import { useStore } from '../state/store';
import {
  CheckCircleIcon,
  CubeIcon,
  DownloadIcon,
  RefreshIcon,
  WaterDropIcon,
} from '../ui/Icons';
import { MascotCallout } from '../ui/MascotCallout';
import { filterDegenerate } from '../vector/polygon';
import { simplifyClosed } from '../vector/simplify';
import { buildVectorFromControlRings, vectorizeMask } from '../vector/vectorize';
import { geometryToBinaryStl } from './exportStl';
import { extrudeSvg } from './extrude';
import { checkGeometry } from './meshChecks';
import { STL_PRESETS } from './presets';

const Viewer = lazy(() => import('../viewer/Viewer'));

export function StlStep() {
  const image = useStore((state) => state.image);
  const mask = useStore((state) => state.mask);
  const maskVersion = useStore((state) => state.maskVersion);
  const importedSvgRings = useStore((state) => state.importedSvgRings);
  const vectorSettings = useStore((state) => state.vectorSettings);
  const editedControlRings = useStore((state) => state.editedControlRings);
  const flatBaseY = useStore((state) => state.flatBaseY);
  const mirror = useStore((state) => state.mirror);
  const stlSettings = useStore((state) => state.stlSettings);
  const setStlSettings = useStore((state) => state.setStlSettings);
  const setStep = useStore((state) => state.setStep);
  const reset = useStore((state) => state.reset);

  const debouncedStl = useDebouncedValue(stlSettings, 80);

  const svgResult = useMemo(() => {
    if (!image) return null;
    const outputScale = image.scale > 0 ? 1 / image.scale : 1;
    if (editedControlRings) {
      return buildVectorFromControlRings(
        editedControlRings,
        image.width,
        image.height,
        vectorSettings.smoothing,
        outputScale,
        flatBaseY,
        mirror,
      );
    }
    if (importedSvgRings) {
      const rings =
        vectorSettings.epsilon > 0
          ? filterDegenerate(
              importedSvgRings.map((ring) => simplifyClosed(ring, vectorSettings.epsilon)),
              1,
            )
          : importedSvgRings;
      return buildVectorFromControlRings(
        rings,
        image.width,
        image.height,
        vectorSettings.smoothing,
        outputScale,
        flatBaseY,
        mirror,
      );
    }
    if (!mask || maskVersion < 0) return null;
    return vectorizeMask(
      mask,
      image.width,
      image.height,
      {
        epsilon: vectorSettings.epsilon,
        smoothing: vectorSettings.smoothing,
      },
      outputScale,
      flatBaseY,
      mirror,
    );
  }, [
    image,
    mask,
    maskVersion,
    importedSvgRings,
    editedControlRings,
    flatBaseY,
    mirror,
    vectorSettings.epsilon,
    vectorSettings.smoothing,
  ]);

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
    <section className="studio-layout" aria-label="STL extrusion workspace">
      <aside className="parchment-card" aria-label="STL settings">
        <h2 className="card-title">
          <CubeIcon size={18} />
          <span>Model size (mm)</span>
        </h2>

        <div className="card-section">
          <span className="card-label">Presets</span>
          <div className="cleanup-grid" role="group" aria-label="Board-game size presets">
            {STL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="btn btn-parchment btn-sm"
                title={`${preset.sizeMm} mm tall · ${preset.thicknessMm} mm thick · ${preset.bevelMm.toFixed(1)} mm bevel`}
                onClick={() =>
                  setStlSettings({
                    sizeAxis: preset.sizeAxis,
                    sizeMm: preset.sizeMm,
                    thicknessMm: preset.thicknessMm,
                    bevelMm: preset.bevelMm,
                  })
                }
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <label className="field-row" htmlFor="stl-width-mm">
          <span>Width</span>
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

        <label className="field-row" htmlFor="stl-height-mm">
          <span>Height</span>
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

        <label className="field-row" htmlFor="stl-thickness-mm">
          <span>Thickness</span>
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

        <label className="slider-row">
          <span className="slider-header">
            <span>Edge bevel</span>
            <span className="slider-value">
              {stlSettings.bevelMm > 0 ? `${stlSettings.bevelMm.toFixed(1)} mm` : 'Off'}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={2.5}
            step={0.1}
            value={stlSettings.bevelMm}
            aria-label="Edge bevel (mm)"
            onChange={(e) => setStlSettings({ bevelMm: Number(e.target.value) })}
          />
        </label>

        <hr className="card-divider" />

        <details className="details-block">
          <summary>Advanced options</summary>
          <div className="metric-list">
            <span>Base rests flat at Z = 0</span>
            <span>Aspect ratio stays locked</span>
            <button type="button" className="btn btn-parchment btn-sm" onClick={() => setStep('svg')}>
              ← Edit vector outline
            </button>
          </div>
        </details>

        {extruded && report && (
          <>
            <div className="metric-list">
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
            </div>

            {report.watertight && !report.hasNaN ? (
              <span className="badge-watertight">
                <WaterDropIcon size={14} />
                <span>Watertight</span>
                <CheckCircleIcon size={16} />
              </span>
            ) : (
              <span className="badge-warn">
                Check failed (open: {report.openEdges}, non-manifold: {report.nonManifoldEdges}
                {report.hasNaN ? ', NaN' : ''})
              </span>
            )}
          </>
        )}
      </aside>

      <div className="viewport-frame">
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

      <aside className="action-rail" aria-label="STL export actions">
        <button
          type="button"
          className="btn btn-cream btn-block"
          disabled={!extruded}
          onClick={handleDownloadStl}
        >
          <CubeIcon size={18} />
          <span>Download STL</span>
        </button>

        <button
          type="button"
          className="btn btn-espresso btn-block"
          disabled={!svgResult || svgResult.stats.contours === 0}
          onClick={handleDownloadSvg}
        >
          <DownloadIcon size={18} />
          <span>Download SVG</span>
        </button>

        <button type="button" className="btn btn-wood btn-block" onClick={reset}>
          <RefreshIcon size={16} />
          <span>New image</span>
        </button>

        <MascotCallout message="Ready to slice! Drag to orbit your model." />
      </aside>
    </section>
  );
}
