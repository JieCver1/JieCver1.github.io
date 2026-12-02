import * as THREE from 'three';

/* =====================================================================
   ONE PALETTE for the whole universe.
   Every planet, building and orbit reads its colours from here, so new
   planets automatically match B-612. Change a value here to restyle all.
   ===================================================================== */
export const PALETTE = {
  // planet terrain ramp (by latitude + noise)
  terrain: {
    grass:  ['#a3c47e', '#86aa68', '#95b873'],
    meadow: ['#7aa68a', '#8aae74'],
    water:  ['#4f7f9c', '#6a9ab5'],
    magic:  ['#9cc0bf', '#6f979c', '#5f8790']
  },
  // building materials
  ivory: '#f3efe6',
  stone: '#eadab0',
  grey: '#9aa3b8',
  slate: '#2f2b45',
  wood: '#a8764a',
  woodDark: '#7c5836',
  leaf: '#5f9a52',
  // warm accents (used for buildings, planets and UI dots)
  accents: {
    gold: '#f5c87a',
    sage: '#8cc7a6',
    sky: '#86b6d6',
    peach: '#e8a87c',
    amber: '#f2c46d',
    coral: '#e8907e',
    terracotta: '#e89a7b',
    mint: '#9ccfb8'
  },
  // light sources
  glow: '#ffd27a',
  glowDeep: '#ffc46b',
  // atmosphere rim colour (linear RGB) and orbit-line colour
  atmosphere: [1.0, 0.74, 0.48],
  ring: 0xffe0a8
};

export const ACCENT_LIST = Object.values(PALETTE.accents);

// The soft warm atmosphere every planet shares
export function makeAtmosphere(radius, strength = 0.4, color = PALETTE.atmosphere) {
  const [r, g, b] = color;
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vN; void main(){ float i = pow(max(0.0, 0.68 - dot(vN, vec3(0.0, 0.0, 1.0))), 3.2);
        gl_FragColor = vec4(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}) * i * ${strength.toFixed(3)}, 1.0); }`
    })
  );
}

// The thin glowing ring style used by every orbit line
export function makeRingLine(radius, opacity = 0.35, tube = 0.07, color = PALETTE.ring) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 4, Math.max(64, Math.round(radius * 10))),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = Math.PI / 2;
  return ring;
}
