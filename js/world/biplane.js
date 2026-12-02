import * as THREE from 'three';
import { mat } from './utils.js';

// The aviator's little red biplane. Nose points along +x.
export function makeBiplane() {
  const p = new THREE.Group();
  const red = mat('#d9584a'), cream = mat('#f3ead8'), dk = mat('#3a3330');
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  b(1.6, 0.32, 0.32, cream, 0, 0, 0);
  b(0.22, 0.3, 0.3, red, 0.86, 0, 0);
  b(0.5, 0.05, 2.3, red, 0.25, 0.36, 0);
  b(0.5, 0.05, 2.3, red, 0.25, -0.13, 0);
  b(0.04, 0.46, 0.04, dk, 0.25, 0.12, 0.85);
  b(0.04, 0.46, 0.04, dk, 0.25, 0.12, -0.85);
  b(0.3, 0.36, 0.04, red, -0.75, 0.3, 0);
  b(0.3, 0.04, 0.85, red, -0.75, 0.1, 0);
  b(0.25, 0.12, 0.22, dk, 0.05, 0.2, 0); // cockpit
  const prop = b(0.04, 0.75, 0.09, dk, 1.0, 0, 0);
  return { group: p, prop };
}
