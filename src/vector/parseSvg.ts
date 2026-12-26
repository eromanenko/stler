import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { allocateImageId } from '../app/imageLoader';
import type { LoadedImage } from '../state/store';
import { filterDegenerate } from './polygon';
import type { Pt, Ring } from './types';

export interface ParsedSvg {
  rings: Ring[];
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  scale: number;
}

const TARGET_CONTENT_SIDE = 720;
const PADDING = 48;
const DUPLICATE_EPS = 1e-5;

export function isSvgFile(file: { type: string; name: string }): boolean {
  const mime = file.type.trim().toLowerCase();
  if (mime === 'image/svg+xml') return true;
  return file.name.toLowerCase().endsWith('.svg');
}

function stripSvgExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot > 0 ? filename.slice(0, dot) : filename || 'vector';
}

function cleanRing(points: { x: number; y: number }[]): Ring {
  const ring: Pt[] = [];
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const prev = ring[ring.length - 1];
    if (prev && Math.abs(prev.x - pt.x) <= DUPLICATE_EPS && Math.abs(prev.y - pt.y) <= DUPLICATE_EPS) {
      continue;
    }
    ring.push({ x: pt.x, y: pt.y });
  }
  while (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (Math.abs(first.x - last.x) <= DUPLICATE_EPS && Math.abs(first.y - last.y) <= DUPLICATE_EPS) {
      ring.pop();
    } else {
      break;
    }
  }
  return ring;
}

export function parseSvgToRings(svgText: string, curveDivisions = 12): ParsedSvg {
  const loader = new SVGLoader();
  const parsed = loader.parse(svgText);
  const rawRings: Ring[] = [];

  for (const path of parsed.paths) {
    const shapes = path.toShapes();
    for (const shape of shapes) {
      const outer = cleanRing(shape.getPoints(curveDivisions));
      if (outer.length >= 3) {
        rawRings.push(outer);
      }
      for (const hole of shape.holes) {
        const holeRing = cleanRing(hole.getPoints(curveDivisions));
        if (holeRing.length >= 3) {
          rawRings.push(holeRing);
        }
      }
    }
  }

  const validRings = filterDegenerate(rawRings, 1e-4);
  if (validRings.length === 0) {
    throw new Error('No valid vector shapes found in SVG');
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of validRings) {
    for (const pt of ring) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  const rawWidth = maxX - minX;
  const rawHeight = maxY - minY;
  if (!Number.isFinite(rawWidth) || !Number.isFinite(rawHeight) || rawWidth <= 0 || rawHeight <= 0) {
    throw new Error('No valid vector shapes found in SVG');
  }

  const longest = Math.max(rawWidth, rawHeight);
  const scale = TARGET_CONTENT_SIDE / longest;
  const rings: Ring[] = validRings.map((ring) =>
    ring.map((pt) => ({
      x: (pt.x - minX) * scale + PADDING,
      y: (pt.y - minY) * scale + PADDING,
    })),
  );

  return {
    rings,
    width: Math.max(1, Math.round(rawWidth * scale) + PADDING * 2),
    height: Math.max(1, Math.round(rawHeight * scale) + PADDING * 2),
    originalWidth: Math.max(1, Math.round(rawWidth)),
    originalHeight: Math.max(1, Math.round(rawHeight)),
    scale,
  };
}

export async function loadSvgFile(file: File): Promise<{ image: LoadedImage; rings: Ring[] }> {
  if (!isSvgFile(file)) {
    throw new Error('Unsupported file type');
  }

  const svgText = await file.text();
  const parsed = parseSvgToRings(svgText);

  const canvas = document.createElement('canvas');
  canvas.width = parsed.width;
  canvas.height = parsed.height;

  const imageData = {
    width: parsed.width,
    height: parsed.height,
    data: new Uint8ClampedArray(0),
    colorSpace: 'srgb',
  } as ImageData;

  const image: LoadedImage = {
    id: allocateImageId(),
    name: stripSvgExtension(file.name),
    originalWidth: parsed.originalWidth,
    originalHeight: parsed.originalHeight,
    width: parsed.width,
    height: parsed.height,
    scale: parsed.scale,
    canvas,
    imageData,
  };

  return { image, rings: parsed.rings };
}
