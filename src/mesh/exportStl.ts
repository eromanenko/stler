import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';

export function geometryToBinaryStl(geometry: THREE.BufferGeometry): DataView<ArrayBuffer> {
  const exporter = new STLExporter();
  const mesh = new THREE.Mesh(geometry);
  return exporter.parse(mesh, { binary: true });
}
