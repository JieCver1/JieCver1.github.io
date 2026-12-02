import * as THREE from 'three';
import { V3, mat, rand, randomDir, biome, buildIn, surfN } from './utils.js';
import { makeAtmosphere, makeRingLine } from './palette.js';

/* =====================================================================
   Small category planets (Workshop, Lamplighter, Geographer, Everlight…)
   built with the SAME palette, terrain ramp and atmosphere as J-320.
   Only the noise seed differs, so each one has its own landscape.
   ===================================================================== */
export const MINI_MAP_K = 0.9;

export function createMiniPlanet({ id, radius, seed = 0, delay = 3.4, ring = false, terrain = biome, atmosphere, ringColor }) {
  const group = new THREE.Group();

  const geo = new THREE.IcosahedronGeometry(radius, Math.max(3, Math.round(radius * 0.8)));
  const p = geo.attributes.position;
  const cols = new Float32Array(p.count * 3);
  const c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    const n = a.add(b).add(d).normalize();
    c.set(terrain(n, seed).hex);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }));
  mesh.receiveShadow = true;
  mesh.userData.planet = id;
  group.add(mesh);
  buildIn(mesh, delay, { dur: 1.2, drop: 0 });

  const atmo = makeAtmosphere(radius * 1.1, 0.4, atmosphere);
  group.add(atmo);
  buildIn(atmo, delay + 0.3, { dur: 1.2, drop: 0 });

  let rings = null;
  if (ring) {
    rings = new THREE.Group();
    rings.add(makeRingLine(radius * 1.6, 0.35, 0.05, ringColor), makeRingLine(radius * 1.8, 0.18, 0.04, ringColor));
    rings.rotation.set(0.5, 0, 0.2);
    group.add(rings);
    buildIn(rings, delay + 0.5, { dur: 1.2, drop: 0 });
  }

  return { id, group, mesh, radius, mapK: MINI_MAP_K, seed, rings, terrain };
}

// Scatter the same low-poly trees and rocks J-320 uses, avoiding occupied spots.
export function decoratePlanet(ctx, occupied, { delay = 4 } = {}) {
  const trunkM = mat('#6b4632'), rockM = mat('#857d72');
  const leaves = [mat('#4f9a5b'), mat('#3f8058'), mat('#7a9a52'), mat('#3f7f78')];
  const target = Math.round(ctx.radius * ctx.radius * 0.45);
  const s = THREE.MathUtils.clamp(ctx.radius / 12, 0.55, 1);
  let placed = 0, tries = 0;
  while (placed < target && tries < target * 40) {
    tries++;
    const n = randomDir();
    const b = (ctx.terrain || biome)(n, ctx.seed);
    if (b.kind === 'water') continue;
    const pt = n.clone().multiplyScalar(ctx.radius);
    if (occupied.some(([q, r]) => q.distanceTo(pt) < r + 0.6)) continue;
    const S = surfN(n, -0.05, ctx.radius);
    const g = new THREE.Group();
    if (Math.random() < 0.15) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.3, 0.6) * s, 0), rockM);
      r.scale.y = rand(0.5, 0.9);
      g.add(r);
    } else {
      const h = rand(0.6, 1.1) * s;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.15 * s, h, 5), trunkM);
      trunk.position.y = h / 2;
      const lm = b.kind === 'magic' ? leaves[3] : leaves[Math.floor(Math.random() * 3)];
      const top = Math.random() < 0.4
        ? new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.6, 0.85) * s, 0), lm)
        : new THREE.Mesh(new THREE.ConeGeometry(rand(0.55, 0.8) * s, rand(1.3, 2.0) * s, 6), lm);
      top.position.y = h + 0.6 * s;
      g.add(trunk, top);
    }
    g.position.copy(S.pos);
    g.quaternion.copy(S.q);
    ctx.group.add(g);
    occupied.push([S.pos.clone(), 0.8]);
    buildIn(g, delay + Math.random() * 1.2, { dur: 0.6, drop: 0 });
    placed++;
  }
}

/* ---------- ordering + automatic layout ---------- */

const dateKey = (e) => {
  const d = e.date || {};
  if (d.ongoing) return '9999';
  return String(d.end || d.start || '0000');
};

// featured first, then newest first
export function sortEntries(entries) {
  return [...entries].sort((x, y) =>
    (y.featured ? 1 : 0) - (x.featured ? 1 : 0) || dateKey(y).localeCompare(dateKey(x)));
}

export const MAX_ON_SURFACE = 24;
const SLOT_BIG = 5.2, SLOT_SMALL = 3.6, MAX_ANGLE = 1.15; // radians from the north pole

// Places entries in rings around the north pole. Returns the planet radius that fits them,
// the flat-map position of each surface entry, and the overflow entries that go to the belt.
export function autoLayout(entries, { minRadius = 5, mapK = MINI_MAP_K } = {}) {
  const sorted = sortEntries(entries);
  const surface = sorted.slice(0, MAX_ON_SURFACE);
  const belt = sorted.slice(MAX_ON_SURFACE);

  const rings = (rad) => {
    const out = [];
    let i = 0, a = 0, k = 0;
    if (surface.length) { out.push({ e: surface[0], a: 0, phi: 0 }); i = 1; a = 0; }
    let prevBig = !!surface[0]?.featured;
    while (i < surface.length) {
      k++;
      const big = !!surface[i].featured;
      a += prevBig || big ? SLOT_BIG * 0.9 : SLOT_SMALL;
      const circ = 2 * Math.PI * rad * Math.sin(Math.min(a / rad, Math.PI / 2));
      const slots = Math.max(3, Math.floor(circ / (big ? SLOT_BIG : SLOT_SMALL)));
      for (let s = 0; s < slots && i < surface.length; s++, i++) {
        out.push({ e: surface[i], a, phi: (s / slots) * Math.PI * 2 + k * 0.6 });
      }
      prevBig = big;
    }
    return out;
  };

  let radius = minRadius, placed = rings(radius);
  for (let it = 0; it < 5; it++) {
    const aMax = Math.max(0, ...placed.map((p) => p.a));
    if (aMax / radius <= MAX_ANGLE) break;
    radius = aMax / (MAX_ANGLE * 0.98);
    placed = rings(radius);
  }

  const positions = new Map();
  for (const p of placed) positions.set(p.e.id, [Math.cos(p.phi) * p.a / mapK, Math.sin(p.phi) * p.a / mapK]);
  return { radius, positions, surface, belt };
}
