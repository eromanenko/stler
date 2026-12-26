import type * as THREE from 'three';

export interface MeshCheckReport {
  valid: boolean;
  watertight: boolean;
  hasNaN: boolean;
  openEdges: number;
  nonManifoldEdges: number;
  triangleCount: number;
  bbox: { x: number; y: number; z: number };
}

const QUANTIZE_SCALE = 1e4;

function quantizeVertex(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, idx: number): string {
  const qx = Math.round(pos.getX(idx) * QUANTIZE_SCALE);
  const qy = Math.round(pos.getY(idx) * QUANTIZE_SCALE);
  const qz = Math.round(pos.getZ(idx) * QUANTIZE_SCALE);
  return `${qx},${qy},${qz}`;
}

function addEdge(edges: Map<string, number>, a: string, b: string): void {
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  edges.set(key, (edges.get(key) ?? 0) + 1);
}

export function checkGeometry(geometry: THREE.BufferGeometry): MeshCheckReport {
  const pos = geometry.attributes.position;
  let hasNaN = false;

  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      if (
        !Number.isFinite(pos.getX(i)) ||
        !Number.isFinite(pos.getY(i)) ||
        !Number.isFinite(pos.getZ(i))
      ) {
        hasNaN = true;
        break;
      }
    }
  }

  const index = geometry.index;
  const totalRefs = index ? index.count : (pos?.count ?? 0);
  const triangleCount = Math.floor(totalRefs / 3);
  const edges = new Map<string, number>();

  if (pos && !hasNaN) {
    for (let t = 0; t < triangleCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      const k0 = quantizeVertex(pos, i0);
      const k1 = quantizeVertex(pos, i1);
      const k2 = quantizeVertex(pos, i2);

      // Skip degenerate triangles where two vertices collapse
      if (k0 === k1 || k1 === k2 || k2 === k0) continue;

      addEdge(edges, k0, k1);
      addEdge(edges, k1, k2);
      addEdge(edges, k2, k0);
    }
  }

  let openEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edges.values()) {
    if (count === 1) openEdges++;
    else if (count > 2) nonManifoldEdges++;
  }

  const watertight = triangleCount > 0 && openEdges === 0 && nonManifoldEdges === 0;

  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const bbox = box
    ? {
        x: box.max.x - box.min.x,
        y: box.max.y - box.min.y,
        z: box.max.z - box.min.z,
      }
    : { x: 0, y: 0, z: 0 };

  return {
    valid: watertight && !hasNaN,
    watertight,
    hasNaN,
    openEdges,
    nonManifoldEdges,
    triangleCount,
    bbox,
  };
}
