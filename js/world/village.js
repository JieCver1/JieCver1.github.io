import * as THREE from 'three';
import { mat, glowMat, box } from './utils.js';
import { PALETTE } from './palette.js';
import { yawAlong } from './roads.js';
import { SEASONAL } from './seasonDecor.js';

/* =====================================================================
   VILLAGE PROPS on J-320: lamp posts along every road, a signpost on the
   plaza pointing down each road in its landmark's colour, benches and flower
   beds round the rose, bushes on the verges, and a small touch by some doors.
   Everything goes through planet.js's placeProp, so the tree scatter keeps clear.
   ===================================================================== */

const woodM = () => mat('#a8764a');
const darkM = () => mat('#4a3a2e');
const snowM = () => mat('#f4f7fa');
// a soft lump of snow, shown only in winter
function snowLump(g, x, y, z, sx, sy, sz) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), snowM());
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.visible = false;
  g.add(m); SEASONAL.winterOnly.push(m);
  return m;
}

function lampPost() {
  const g = new THREE.Group(), dk = darkM();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 6), dk); base.position.y = 0.05;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 1.25, 6), dk); post.position.y = 0.67;
  const light = box(0.16, 0.2, 0.16, glowMat(PALETTE.glow, 1.8), 0, 1.38, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 4), dk); cap.rotation.y = Math.PI / 4; cap.position.y = 1.54;
  g.add(base, post, light, cap);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.07, 6), snowM()); snow.position.y = 1.6; snow.visible = false;
  g.add(snow); SEASONAL.winterOnly.push(snow);
  return g;
}

// a wooden signpost with one arrow board per landmark, painted in its colour
function signpost(boards) {
  const g = new THREE.Group(), wd = woodM();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.75, 6), mat('#8a5a36')); post.position.y = 0.87;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 6), mat('#8a5a36')); cap.position.y = 1.8;
  g.add(post, cap);
  snowLump(g, 0, 1.86, 0, 0.09, 0.05, 0.09);
  boards.forEach(({ yaw, color }, i) => {
    const arm = new THREE.Group();
    arm.rotation.y = yaw;
    arm.position.y = 1.55 - i * 0.16;
    const m = mat(color);
    arm.add(box(0.05, 0.12, 0.6, m, 0, 0, 0.36), box(0.05, 0.085, 0.085, m, 0, 0, 0.68));
    arm.children[1].rotation.x = Math.PI / 4;
    arm.add(box(0.06, 0.02, 0.42, wd, 0, 0, 0.34)); // a pale stripe, like lettering
    g.add(arm);
  });
  return g;
}

function bench() {
  const g = new THREE.Group(), wd = woodM(), dk = darkM();
  g.add(box(0.85, 0.06, 0.3, wd, 0, 0.33, 0), box(0.85, 0.18, 0.05, wd, 0, 0.53, -0.14));
  for (const x of [-0.36, 0.36]) g.add(box(0.06, 0.3, 0.26, dk, x, 0.15, 0), box(0.05, 0.3, 0.05, dk, x, 0.47, -0.14));
  snowLump(g, 0.05, 0.37, 0.02, 0.4, 0.04, 0.13);
  return g;
}

function flowerBed(seed) {
  const g = new THREE.Group();
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.47, 0.12, 12), mat('#7a5232')); soil.position.y = 0.06;
  g.add(soil);
  const cols = ['#f0a3b5', '#f7d774', '#ffffff', '#c9a2e8', '#e8907e', '#a99bd6'];
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + seed, rr = 0.1 + (i % 3) * 0.1;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 4), mat(cols[(i + seed) % cols.length]));
    f.position.set(Math.cos(a) * rr, 0.2 + (i % 2) * 0.05, Math.sin(a) * rr);
    g.add(f); SEASONAL.notWinter.push(f);
  }
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), mat('#5f9a52'));
    l.position.set(Math.cos(i * 1.57 + 0.6) * 0.3, 0.15, Math.sin(i * 1.57 + 0.6) * 0.3);
    g.add(l);
  }
  snowLump(g, 0, 0.16, 0, 0.42, 0.08, 0.42);
  return g;
}

function bush(seed) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), mat(seed % 2 ? '#5f9a52' : '#4f8a4a')); b.position.y = 0.2; b.scale.y = 0.8;
  g.add(b);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), mat(['#ffffff', '#f7d774', '#f0a3b5'][(i + seed) % 3]));
    f.position.set(Math.cos(i * 2.1 + seed) * 0.24, 0.32, Math.sin(i * 2.1 + seed) * 0.24);
    g.add(f); SEASONAL.notWinter.push(f);
  }
  snowLump(g, 0, 0.36, 0, 0.24, 0.09, 0.24);
  return g;
}

function bookStack() {
  const g = new THREE.Group();
  [['#6e2538', 0.1], ['#8cae8a', -0.15], ['#efe6d6', 0.3]].forEach(([c, r], i) => {
    const b = box(0.4, 0.09, 0.3, mat(c), 0, 0.05 + i * 0.09, 0);
    b.rotation.y = r;
    g.add(b);
  });
  return g;
}

function starChart() {
  const g = new THREE.Group(), wd = mat('#8a5a36');
  for (const [x, z, rx, rz] of [[-0.15, 0.05, 0, 0.15], [0.15, 0.05, 0, -0.15], [0, -0.18, 0.3, 0]]) {
    const l = box(0.04, 0.95, 0.04, wd, x, 0.45, z); l.rotation.set(rx, 0, rz); g.add(l);
  }
  const board = box(0.5, 0.4, 0.03, mat('#2b3f6a'), 0, 0.8, 0.08); board.rotation.x = -0.15;
  g.add(board);
  for (const [x, y] of [[-0.14, 0.88], [0.08, 0.92], [0.15, 0.75], [-0.05, 0.72]]) g.add(box(0.035, 0.035, 0.02, glowMat('#fff1c4', 1.6), x, y, 0.11));
  return g;
}

// roads: from buildRoads; landmarks: [{ id, pos, color }]
export function buildVillage(placeProp, roads, landmarks) {
  let d = 2.9;
  const next = () => (d += 0.04);

  // lamp posts along every road, alternating sides; bushes on the verges between them
  roads.forEach((rd, k) => {
    const n = Math.max(2, Math.round(rd.len / 2.3));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, [x, z] = rd.at(t), [tx, tz] = rd.tangent(t), tl = Math.hypot(tx, tz);
      const s = (i + k) % 2 ? 1 : -1, nx = -tz / tl, nz = tx / tl;
      placeProp(lampPost(), x + nx * s * 0.85, z + nz * s * 0.85, { footprint: 0.35, delay: next() });
      if (i < n - 1) {
        const [bx2, bz2] = rd.at((i + 1) / n);
        placeProp(bush(i + k), bx2 - nx * s * 1.0, bz2 - nz * s * 1.0, { yaw: i, footprint: 0.4, delay: next() });
      }
    }
  });

  // the signpost, in the widest gap between road mouths
  const mouths = roads.map((rd) => Math.atan2(rd.P0[1], rd.P0[0])).sort((a, b) => a - b);
  let best = 0, gapMid = -Math.PI / 2;
  mouths.forEach((m, i) => {
    const nxt = i + 1 < mouths.length ? mouths[i + 1] : mouths[0] + Math.PI * 2;
    if (nxt - m > best) { best = nxt - m; gapMid = (m + nxt) / 2; }
  });
  const sx = Math.cos(gapMid) * 1.95, sz = Math.sin(gapMid) * 1.95;
  const boards = landmarks.map((lm) => ({ yaw: yawAlong(sx, sz, lm.pos[0] - sx, lm.pos[1] - sz), color: lm.color }));
  placeProp(signpost(boards), sx, sz, { footprint: 0.5, delay: next() });

  // benches facing the rose and flower beds, in the other gaps between road mouths
  const gaps = mouths.map((m, i) => {
    const nxt = i + 1 < mouths.length ? mouths[i + 1] : mouths[0] + Math.PI * 2;
    return { mid: (m + nxt) / 2, size: nxt - m };
  }).filter((g) => Math.abs(Math.atan2(Math.sin(g.mid - gapMid), Math.cos(g.mid - gapMid))) > 0.3);
  gaps.forEach((g, i) => {
    const x = Math.cos(g.mid) * 2.0, z = Math.sin(g.mid) * 2.0;
    if (i % 2 === 0) placeProp(bench(), x, z, { yaw: yawAlong(x, z, -x, -z), footprint: 0.5, delay: next() });
    else placeProp(flowerBed(i), x, z, { footprint: 0.5, delay: next() });
  });

  // small touches by a couple of doors
  const touch = { 'lm-notes': bookStack, 'lm-events': starChart };
  roads.forEach((rd) => {
    if (!touch[rd.id]) return;
    const [x, z] = rd.P2, [tx, tz] = rd.tangent(1), tl = Math.hypot(tx, tz);
    const px = x - (tz / tl) * 1.15, pz = z + (tx / tl) * 1.15;
    placeProp(touch[rd.id](), px, pz, { yaw: yawAlong(px, pz, -tx, -tz), footprint: 0.5, delay: next() });
    if (rd.id === 'lm-notes') placeProp(lampPost(), x + (tz / tl) * 1.1, z - (tx / tl) * 1.1, { footprint: 0.35, delay: next() });
  });
}
