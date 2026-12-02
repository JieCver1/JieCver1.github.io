import * as THREE from 'three';

/* =====================================================================
   ONE PALETTE for the whole universe.
   Every planet, building and orbit reads its colours from here, so new
   planets automatically match J-320. Change a value here to restyle all.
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

// Each landmark on J-320 has a style of its own, drawn from the same warm storybook family
// (sandstone, walnut, honey, moss, wine, lavender, sky and the planet's greens), so no two
// buildings repeat a colour scheme but the planet still reads as one place.
export const LANDMARK_STYLES = {
  research:   { wall: '#e6cfa3', stone: '#c9a77a', dome: '#d9826a', rib: '#f0c27a', brass: '#c9a24a', base: '#b8a48a' },
  notes:      { stone: '#6f8068', moss: '#8fa37e', leather: '#6e2538', gold: '#f5c87a' },
  experience: { plaster: '#f1e3c4', beam: '#6b4a2f', thatch: '#d6a75a', thatchDark: '#b98a45', stone: '#a89884', lamp: '#f2c46d', fence: '#efe6d6' },
  events:     { deck: '#a57650', blanket: '#a99bd6', blanketAlt: '#e6def5', scope: '#8f7cc4', brass: '#d4ae6c' },
  projects:   { door: '#86b6d6' }
};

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
