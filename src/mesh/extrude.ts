import * as THREE from 'three';
import { svgToShapes } from './svgToShapes';

export type SizeAxis = 'width' | 'height';

export interface ExtrudeOptions {
  sizeMm: number;
  sizeAxis: SizeAxis;
  thicknessMm: number;
  bevelMm?: number;
  curveSegments?: number;
}

export interface ShapeBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface ExtrudedMeshResult {
  geometry: THREE.BufferGeometry;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  triangleCount: number;
}

const EPS_SQ = 1e-10;

export function computeShapeBounds(shapes: THREE.Shape[], curveSegments = 12): ShapeBounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const include = (pt: THREE.Vector2) => {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  };

  for (const shape of shapes) {
    const { shape: outer, holes } = shape.extractPoints(curveSegments);
    for (const pt of outer) include(pt);
    for (const hole of holes) {
      for (const pt of hole) include(pt);
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 };
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function cleanRing(points: THREE.Vector2[], scale: number): THREE.Vector2[] {
  const mapped: THREE.Vector2[] = [];
  for (const pt of points) {
    const v = new THREE.Vector2(pt.x * scale, -pt.y * scale);
    if (mapped.length === 0 || mapped[mapped.length - 1].distanceToSquared(v) >= EPS_SQ) {
      mapped.push(v);
    }
  }

  if (mapped.length > 1 && mapped[mapped.length - 1].distanceToSquared(mapped[0]) < EPS_SQ) {
    mapped.pop();
  }

  return mapped;
}

export function extrudeShapes(
  shapes: THREE.Shape[],
  options: ExtrudeOptions,
): ExtrudedMeshResult {
  if (shapes.length === 0) {
    throw new Error('No shapes found to extrude');
  }
  if (!Number.isFinite(options.sizeMm) || options.sizeMm <= 0) {
    throw new Error('Size must be greater than 0 mm');
  }
  if (!Number.isFinite(options.thicknessMm) || options.thicknessMm <= 0) {
    throw new Error('Thickness must be greater than 0 mm');
  }

  const curveSegments = options.curveSegments ?? 12;
  const bounds = computeShapeBounds(shapes, curveSegments);
  const referenceSpan = options.sizeAxis === 'width' ? bounds.width : bounds.height;
  if (!Number.isFinite(referenceSpan) || referenceSpan <= 0) {
    throw new Error('Shape has zero size along the selected axis');
  }

  const mmPerPx = options.sizeMm / referenceSpan;
  const scaledShapes: THREE.Shape[] = [];

  for (const shape of shapes) {
    const { shape: outerPts, holes } = shape.extractPoints(curveSegments);
    const cleanedOuter = cleanRing(outerPts, mmPerPx);
    if (cleanedOuter.length < 3) continue;

    const scaled = new THREE.Shape(cleanedOuter);
    for (const holePts of holes) {
      const cleanedHole = cleanRing(holePts, mmPerPx);
      if (cleanedHole.length >= 3) {
        scaled.holes.push(new THREE.Path(cleanedHole));
      }
    }
    scaledShapes.push(scaled);
  }

  if (scaledShapes.length === 0) {
    throw new Error('No valid shapes remain after scaling');
  }

  const rawBevel = options.bevelMm ?? 0;
  const scaledW = bounds.width * mmPerPx;
  const scaledH = bounds.height * mmPerPx;
  const effectiveBevel =
    rawBevel > 0 && Number.isFinite(rawBevel)
      ? Math.min(rawBevel, options.thicknessMm * 0.4, Math.min(scaledW, scaledH) * 0.25)
      : 0;
  const useBevel = effectiveBevel > 0.01;

  const geometry = new THREE.ExtrudeGeometry(
    scaledShapes,
    useBevel
      ? {
          depth: Math.max(0.05, options.thicknessMm - 2 * effectiveBevel),
          bevelEnabled: true,
          bevelThickness: effectiveBevel,
          bevelSize: effectiveBevel,
          bevelOffset: 0,
          bevelSegments: 3,
          curveSegments,
        }
      : {
          depth: options.thicknessMm,
          bevelEnabled: false,
          curveSegments,
        },
  );

  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) {
    geometry.dispose();
    throw new Error('Failed to compute bounding box for extruded geometry');
  }

  const centerX = (box.min.x + box.max.x) / 2;
  const centerY = (box.min.y + box.max.y) / 2;
  geometry.translate(-centerX, -centerY, -box.min.z);
  geometry.computeBoundingBox();
  geometry.computeVertexNormals();

  const finalSize = new THREE.Vector3();
  geometry.boundingBox!.getSize(finalSize);

  const vertexCount = geometry.index
    ? geometry.index.count
    : geometry.attributes.position.count;

  return {
    geometry,
    widthMm: finalSize.x,
    heightMm: finalSize.y,
    thicknessMm: finalSize.z,
    triangleCount: Math.floor(vertexCount / 3),
  };
}

export function extrudeSvg(svgText: string, options: ExtrudeOptions): ExtrudedMeshResult {
  const shapes = svgToShapes(svgText);
  return extrudeShapes(shapes, options);
}
