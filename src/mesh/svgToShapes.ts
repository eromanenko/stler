import type * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

export function svgToShapes(svgText: string): THREE.Shape[] {
  const loader = new SVGLoader();
  const parsed = loader.parse(svgText);
  const shapes: THREE.Shape[] = [];

  for (const path of parsed.paths) {
    const created = path.toShapes();
    for (const shape of created) {
      shapes.push(shape);
    }
  }

  return shapes;
}
