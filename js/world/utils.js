import * as THREE from 'three';

export const V3 = THREE.Vector3;
export const UP = new V3(0, 1, 0);
export const R = 12;          // planet radius
export const MAP_K = 0.72;    // how far around the planet the flat map wraps

export const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...opts });

export const glowMat = (color, k = 1.6) =>
  mat(color, { emissive: new THREE.Color(color), emissiveIntensity: k, roughness: 0.4 });

export const box = (w, h, d, color, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y, z);
  return m;
};

export const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const rand = (a, b) => a + Math.random() * (b - a);
export const noise3 = (x, y, z) =>
  (Math.sin(x * 1.3 + Math.sin(y * 2.1)) * Math.cos(z * 1.7 + Math.sin(x * 0.7)) + Math.sin(y * 1.9 + z * 0.8) * 0.5) / 1.5;

// "build in" animation: scale up + slide in along a direction
export const builders = [];
export function buildIn(obj, delay, { dur = 0.7, drop = 5, dir = UP } = {}) {
  builders.push({
    obj,
    delay,
    dur,
    finalPos: obj.position.clone(),
    finalScale: obj.scale.clone(),
    dropVec: dir.clone().multiplyScalar(drop)
  });
  obj.scale.setScalar(0.0001);
  return obj;
}

// Map flat [x, z] coordinates onto the planet surface (azimuthal map around the north pole)
export function surf(x, z, lift = 0) {
  const r = Math.hypot(x, z);
  const th = (r / R) * MAP_K;
  const ph = r < 1e-6 ? Math.PI / 2 : Math.atan2(z, x);
  const n = new V3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
  const fwd = new V3(Math.cos(th) * Math.cos(ph), -Math.sin(th), Math.cos(th) * Math.sin(ph));
  const right = new V3().crossVectors(n, fwd);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, n, fwd));
  return { pos: n.clone().multiplyScalar(R + lift), n, fwd, q };
}

// Orientation for a point given by its surface normal, with random spin
export function surfN(n, lift = 0) {
  const q = new THREE.Quaternion()
    .setFromUnitVectors(UP, n)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2));
  return { pos: n.clone().multiplyScalar(R + lift), q };
}

export function randomDir() {
  const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
  return new V3(s * Math.cos(a), u, s * Math.sin(a));
}

export function biome(n) {
  const nz = noise3(n.x * 3, n.y * 3, n.z * 3);
  if (n.y > 0.3) return { hex: nz > 0.3 ? '#a3c47e' : nz < -0.3 ? '#86aa68' : '#95b873', kind: 'grass' };
  if (n.y > -0.35) {
    if (nz > 0.42) return { hex: nz > 0.6 ? '#4f7f9c' : '#6a9ab5', kind: 'water' };
    return { hex: nz > 0 ? '#7aa68a' : '#8aae74', kind: 'meadow' };
  }
  return { hex: nz > 0.4 ? '#9cc0bf' : nz > -0.2 ? '#6f979c' : '#5f8790', kind: 'magic' };
}

export function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export const DOT = dotTexture();
