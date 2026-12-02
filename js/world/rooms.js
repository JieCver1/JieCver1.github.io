import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { V3, mat, glowMat, easeInOut, easeOutBack } from './utils.js';
import { PALETTE, ACCENT_LIST } from './palette.js';
import { makeModel } from './buildings.js';
import { makeBiplane } from './biplane.js';
import { sortEntries } from './miniPlanet.js';

/* =====================================================================
   INTERIORS — what you see when you step inside a landmark.
   Each room is its own small scene with its own camera. Items sit on a
   grid (tables, shelves, wall charts, lanterns); the room grows deeper or
   wider when more items are added.

     workshop    → projects as little models on workbenches
     observatory → research as glowing star charts on the wall
     library     → notes as glowing books on the shelves
     lamphall    → jobs as lanterns on a timeline beam (oldest → newest)
   ===================================================================== */

/* ---------- small helpers ---------- */
const bx = (w, h, d, m, x, y, z) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z);
  return o;
};

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

function textTexture(text, { w = 256, h = 64, bg = '#5a3d27', fg = '#f5c87a', size = 28 } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = `700 ${size}px "Pixelify Sans", monospace`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

// a little seeded random so each chart always looks the same
const seeded = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

function windowTexture() {
  return canvasTex(64, 48, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0b1020'); grd.addColorStop(0.6, '#1d2a44'); grd.addColorStop(1, '#c98a5a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const r = seeded(7);
    for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.2 ? '#ffe6b0' : '#ffffff'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.7), 1, 1); }
  });
}

function chartTexture(seed, color) {
  return canvasTex(96, 72, (g, w, h) => {
    g.fillStyle = '#0e1a30'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(245,200,122,.25)';
    g.beginPath(); g.arc(w / 2, h / 2, h * 0.42, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    const r = seeded(seed * 97 + 13), pts = [];
    for (let i = 0; i < 7; i++) pts.push([10 + r() * (w - 20), 8 + r() * (h - 16)]);
    g.strokeStyle = color; g.lineWidth = 1;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.fillStyle = '#fff4d8';
    pts.forEach(([x, y]) => g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3));
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
  });
}

/* ---------- the shared room shell: floor, walls, window, warm light ---------- */
function buildShell(scene, W, D, H = 6) {
  scene.background = new THREE.Color('#0b1020');
  const planks = Math.ceil(W / 0.9);
  const plankA = mat(PALETTE.wood), plankB = mat('#9a6c43');
  for (let i = 0; i < planks; i++) {
    const p = bx(W / planks, 0.2, D, i % 2 ? plankA : plankB, -W / 2 + (i + 0.5) * (W / planks), -0.1, 0);
    p.receiveShadow = true;
    scene.add(p);
  }
  const wall = mat(PALETTE.ivory), side = mat(PALETTE.stone), trim = mat(PALETTE.woodDark);
  scene.add(bx(W, H, 0.3, wall, 0, H / 2, -D / 2));
  scene.add(bx(0.3, H, D, side, -W / 2, H / 2, 0), bx(0.3, H, D, side, W / 2, H / 2, 0));
  scene.add(bx(W, 1.0, 0.12, trim, 0, 0.5, -D / 2 + 0.2));
  scene.add(bx(0.12, 1.0, D, trim, -W / 2 + 0.2, 0.5, 0), bx(0.12, 1.0, D, trim, W / 2 - 0.2, 0.5, 0));
  for (let z = -D / 2 + 1.5; z < D / 2; z += 3) scene.add(bx(W, 0.3, 0.3, trim, 0, H - 0.15, z));

  // window on the left wall, looking out at the night sky
  const win = new THREE.Group();
  win.add(bx(0.2, 2.0, 2.8, trim, 0, 0, 0));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: windowTexture() }));
  pane.rotation.y = Math.PI / 2; pane.position.x = 0.12;
  win.add(pane, bx(0.24, 0.08, 2.4, trim, 0.02, 0, 0), bx(0.24, 1.6, 0.08, trim, 0.02, 0, 0));
  win.position.set(-W / 2 + 0.16, 3.4, -D / 4);
  scene.add(win);

  // warm hanging lamp
  scene.add(new THREE.HemisphereLight(0xffe8cc, 0x2a2018, 0.85));
  const lamp = new THREE.PointLight(0xffd6a0, 45, Math.max(W, D) * 2.2, 1.6);
  lamp.position.set(0, H - 1.2, 0);
  scene.add(lamp);
  scene.add(bx(0.03, 0.8, 0.03, trim, 0, H - 0.5, 0), bx(0.4, 0.3, 0.4, glowMat(PALETTE.glow, 2.0), 0, H - 1.05, 0));
  const fill = new THREE.DirectionalLight(0xffc48a, 0.6);
  fill.position.set(-5, 6, 8);
  scene.add(fill);
}

function comingSoon(scene, z = 0) {
  const g = new THREE.Group();
  g.add(bx(0.12, 1.6, 0.12, PALETTE.woodDark, 0, 0.8, 0));
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.1),
    [mat(PALETTE.woodDark), mat(PALETTE.woodDark), mat(PALETTE.woodDark), mat(PALETTE.woodDark),
      new THREE.MeshStandardMaterial({ map: textTexture('Coming soon'), emissive: '#ffffff', emissiveMap: textTexture('Coming soon'), emissiveIntensity: 0.35 }),
      mat(PALETTE.woodDark)]);
  board.position.y = 1.75;
  g.add(board);
  g.position.set(0, 0, z);
  scene.add(g);
}

/* ---------- registering a clickable item ---------- */
function makeItem(scene, items, pickables, e, group, mats, anchor, focusTarget, hitSize) {
  group.traverse((m) => { if (m.isMesh) { m.userData.pid = e.id; pickables.push(m); } });
  const hit = new THREE.Mesh(new THREE.BoxGeometry(...hitSize), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(focusTarget);
  hit.userData.pid = e.id;
  scene.add(hit);
  pickables.push(hit);
  const labelEl = document.createElement('div');
  labelEl.className = 'label' + (e.featured ? '' : ' minor');
  labelEl.textContent = e.short;
  document.body.appendChild(labelEl);
  items[e.id] = {
    data: e, group, mats, labelEl, hoverAmt: 0, anchor,
    focus: { target: focusTarget.clone(), pos: focusTarget.clone().add(new V3(0, 0.6, 3.6)) }
  };
}

/* ---------- the four rooms ---------- */
function buildIndustrialShell(scene, W, D, H, rnd) {
  scene.background = new THREE.Color('#0b1020');
  const concreteA = mat('#8b8c88', { roughness: 0.95 }), concreteB = mat('#7e807b', { roughness: 0.95 });
  const T = 2;
  for (let x = -W / 2; x < W / 2 - 0.01; x += T) {
    for (let z = -D / 2; z < D / 2 - 0.01; z += T) {
      const tile = bx(Math.min(T, W / 2 - x) - 0.04, 0.2, Math.min(T, D / 2 - z) - 0.04,
        ((x + z) / T) % 2 === 0 ? concreteA : concreteB, x + Math.min(T, W / 2 - x) / 2, -0.1, z + Math.min(T, D / 2 - z) / 2);
      tile.receiveShadow = true;
      scene.add(tile);
    }
  }
  const yellow = mat('#e6b43c'), black = mat('#2a2a30');
  for (const lx of [-W / 2 + 2.0, W / 2 - 2.0]) {
    for (let z = -D / 2 + 0.6, i = 0; z < D / 2 - 0.4; z += 0.5, i++) scene.add(bx(0.18, 0.02, 0.48, i % 2 ? yellow : black, lx, 0.01, z));
  }

  const panel = mat('#6c737c', { roughness: 0.6, metalness: 0.35 }), rib = mat('#5d636b', { roughness: 0.6, metalness: 0.4 });
  scene.add(bx(W, H, 0.3, panel, 0, H / 2, -D / 2));
  scene.add(bx(0.3, H, D, panel, -W / 2, H / 2, 0), bx(0.3, H, D, panel, W / 2, H / 2, 0));
  for (let x = -W / 2 + 0.4; x < W / 2; x += 0.6) scene.add(bx(0.18, H, 0.08, rib, x, H / 2, -D / 2 + 0.18));
  for (let z = -D / 2 + 0.4; z < D / 2; z += 0.6) {
    scene.add(bx(0.08, H, 0.18, rib, -W / 2 + 0.18, H / 2, z), bx(0.08, H, 0.18, rib, W / 2 - 0.18, H / 2, z));
  }
  const steel = mat('#3d4250', { roughness: 0.5, metalness: 0.5 });
  for (let z = -D / 2 + 1.5; z < D / 2; z += 3.2) {
    scene.add(bx(W, 0.12, 0.4, steel, 0, H - 0.1, z), bx(W, 0.45, 0.08, steel, 0, H - 0.4, z), bx(W, 0.12, 0.4, steel, 0, H - 0.65, z));
    for (const sx of [-W / 2 + 0.35, W / 2 - 0.35]) scene.add(bx(0.4, H, 0.4, steel, sx, H / 2, z));
  }
  const pipeCols = [PALETTE.accents.terracotta, PALETTE.accents.amber, '#7f8a96'];
  [5.2, 5.6, 6.0].forEach((y, i) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, W - 0.6, 8), mat(pipeCols[i], { metalness: 0.3 }));
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0, y, -D / 2 + 0.45 + i * 0.05);
    scene.add(pipe);
  });
  for (let x = -W / 2 + 2; x < W / 2 - 1.5; x += 3) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), new THREE.MeshBasicMaterial({ map: windowTexture() }));
    win.position.set(x + 0.5, H - 1.6, -D / 2 + 0.17);
    scene.add(win, bx(2.4, 0.1, 0.12, steel, x + 0.5, H - 1.15, -D / 2 + 0.2), bx(2.4, 0.1, 0.12, steel, x + 0.5, H - 2.05, -D / 2 + 0.2));
  }

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a2622, 0.75));
  const bulb = glowMat(PALETTE.glow, 2.2), shade = mat('#2f333d', { metalness: 0.4 });
  for (let z = -D / 2 + 2.5; z < D / 2 - 1; z += 4.2) {
    for (const x of [-W / 4, W / 4]) {
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 10, 1, true), shade);
      sh.position.set(x, H - 1.6, z);
      scene.add(sh, bx(0.03, 1.2, 0.03, steel, x, H - 0.9, z), bx(0.22, 0.18, 0.22, bulb, x, H - 1.85, z));
    }
  }
  const key = new THREE.PointLight(0xffd6a0, 55, Math.max(W, D) * 2.2, 1.5);
  key.position.set(0, H - 1.8, 0);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe6ff, 0.45);
  fill.position.set(6, 9, 8);
  scene.add(fill);
}

const STANDS = ['pallet', 'crate', 'cart', 'hanging', 'drum'];

function workshop(scene, entries, items, pickables, fx) {
  const rnd = seeded(612);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const n = entries.length;
  const W = 17, H = 7.2, D = Math.max(13, Math.ceil(n * 10 / (W - 6)) + 6);
  buildIndustrialShell(scene, W, D, H, rnd);

  const steel = mat('#3d4250', { roughness: 0.5, metalness: 0.5 });
  const yellow = mat('#e6b43c'), black = mat('#2a2a30');
  const woodM = mat(PALETTE.wood), woodDarkM = mat(PALETTE.woodDark);
  const binCols = [PALETTE.accents.sky, PALETTE.accents.peach, PALETTE.accents.sage, PALETTE.accents.amber, PALETTE.accents.mint, '#9aa3b8'];
  const blocked = [];
  const place = (obj, x, z, r) => { obj.position.x = x; obj.position.z = z; scene.add(obj); blocked.push([x, z, r]); return obj; };

  for (const sx of [-W / 2 + 0.9, W / 2 - 0.9]) scene.add(bx(0.3, 0.3, D - 0.6, yellow, sx, H - 1.0, 0));
  const bridgeZ = -D / 2 + D * 0.38;
  scene.add(bx(W - 1.8, 0.4, 0.5, yellow, 0, H - 0.95, bridgeZ));
  for (let x = -W / 2 + 1.2, i = 0; x < W / 2 - 1.2; x += 0.6, i++) scene.add(bx(0.3, 0.42, 0.52, i % 2 ? yellow : black, x, H - 0.95, bridgeZ));
  const hoistX = W * 0.22;
  scene.add(bx(0.7, 0.5, 0.7, black, hoistX, H - 1.4, bridgeZ), bx(0.04, 2.0, 0.04, steel, hoistX, H - 2.6, bridgeZ));
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 10, Math.PI * 1.4), steel);
  hook.position.set(hoistX, H - 3.75, bridgeZ);
  scene.add(hook);
  fx.hook = hook;

  const rack = new THREE.Group();
  rack.add(bx(1.3, 3.2, 0.9, '#3a3a48', 0, 1.6, 0));
  for (let r = 0; r < 7; r++) {
    rack.add(bx(1.1, 0.32, 0.05, '#23232e', 0, 0.45 + r * 0.4, 0.46));
    for (let l = 0; l < 3; l++) {
      const m = glowMat(pick([PALETTE.accents.sage, PALETTE.glow, PALETTE.accents.sky]), 1.6);
      rack.add(bx(0.07, 0.07, 0.03, m, 0.35 + l * 0.12, 0.45 + r * 0.4, 0.49));
      fx.blinkers.push({ m, phase: rnd() * 10, speed: 1 + rnd() * 3 });
    }
  }
  place(rack, W / 2 - 2.6, -D / 2 + 0.9, 1.3);

  scene.add(bx(3.6, 1.8, 0.08, '#8a6a4a', -W / 2 + 3.2, 2.6, -D / 2 + 0.25));
  [[-W / 2 + 1.8, 3.0, 0.8], [-W / 2 + 2.5, 2.8, 1.1], [-W / 2 + 3.3, 2.9, 0.9], [-W / 2 + 4.1, 2.7, 1.2]].forEach(([x, y, h]) => scene.add(bx(0.12, h, 0.1, '#3a3a48', x, y, -D / 2 + 0.32)));
  const bench = new THREE.Group();
  bench.add(bx(3.2, 0.14, 1.1, woodM, 0, 1.0, 0));
  for (const dx of [-1.5, 1.5]) for (const dz of [-0.45, 0.45]) bench.add(bx(0.1, 1.0, 0.1, steel, dx, 0.5, dz));
  bench.add(bx(0.6, 0.4, 0.4, '#c0392b', -0.9, 1.27, 0), bx(0.25, 0.5, 0.25, '#2f333d', 0.6, 1.32, -0.1));
  place(bench, -W / 2 + 3.2, -D / 2 + 1.0, 1.8);

  const shelfUnit = (x, z) => {
    const g = new THREE.Group();
    for (const dz of [-1.0, 1.0]) for (const dx of [-0.35, 0.35]) g.add(bx(0.06, 3.6, 0.06, steel, dx, 1.8, dz));
    for (const y of [0.4, 1.3, 2.2, 3.1]) {
      g.add(bx(0.8, 0.05, 2.1, mat('#8d96a8', { metalness: 0.3 }), 0, y, 0));
      let zz = -0.9;
      while (zz < 0.85) {
        const k = rnd();
        if (k < 0.6) { const w = 0.35 + rnd() * 0.2; g.add(bx(0.55, 0.3, w, pick(binCols), 0, y + 0.18, zz + w / 2)); zz += w + 0.06; }
        else if (k < 0.8) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.08, 6, 10), mat(pick(binCols))); sp.position.set(0, y + 0.27, zz + 0.2); sp.rotation.y = Math.PI / 2; g.add(sp); zz += 0.5; }
        else { g.add(bx(0.5, 0.22, 0.4, '#2f2b45', 0, y + 0.14, zz + 0.2)); const m = glowMat(pick([PALETTE.accents.sage, PALETTE.glow]), 1.4); g.add(bx(0.03, 0.05, 0.05, m, -0.26, y + 0.16, zz + 0.3)); fx.blinkers.push({ m, phase: rnd() * 10, speed: 0.5 + rnd() }); zz += 0.48; }
      }
    }
    place(g, x, z, 1.2);
  };
  for (let z = -D / 2 + 3.4; z < D / 2 - 2; z += 2.6) shelfUnit(W / 2 - 0.75, z);

  const fork = new THREE.Group();
  fork.add(bx(1.2, 0.7, 1.8, yellow, 0, 0.6, 0), bx(1.0, 0.08, 1.0, black, 0, 1.85, -0.2));
  for (const dx of [-0.45, 0.45]) fork.add(bx(0.06, 1.0, 0.06, black, dx, 1.35, -0.2), bx(0.06, 1.0, 0.06, black, dx, 1.35, 0.4));
  fork.add(bx(0.1, 2.2, 0.1, steel, -0.35, 1.1, 0.95), bx(0.1, 2.2, 0.1, steel, 0.35, 1.1, 0.95));
  fork.add(bx(0.12, 0.06, 0.9, steel, -0.25, 0.15, 1.4), bx(0.12, 0.06, 0.9, steel, 0.25, 0.15, 1.4));
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 10), black);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(dx, 0.25, dz);
    fork.add(wheel);
  }
  fork.rotation.y = 0.7;
  place(fork, -W / 2 + 2.4, D / 2 - 2.4, 1.7);

  const arm = new THREE.Group();
  arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 10), mat('#3a3a48')));
  const seg1 = bx(0.22, 1.3, 0.22, PALETTE.accents.amber, 0, 0.8, 0); seg1.rotation.z = 0.35;
  const seg2 = bx(0.18, 1.0, 0.18, PALETTE.accents.amber, -0.55, 1.6, 0); seg2.rotation.z = 1.2;
  arm.add(seg1, seg2, bx(0.3, 0.12, 0.3, '#3a3a48', -1.0, 1.55, 0));
  arm.position.y = 0.15;
  place(arm, W / 2 - 3.4, D / 2 - 2.0, 1.4);
  fx.arm = arm;

  const drumCols = ['#3f6f86', PALETTE.accents.terracotta, '#4f5a66'];
  [[-1.4, -D / 2 + 1.0], [-0.7, -D / 2 + 0.9], [-1.05, -D / 2 + 1.6]].forEach(([x, z], i) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.0, 12), mat(drumCols[i % 3], { metalness: 0.2 }));
    d.position.set(x, 0.5, z); scene.add(d);
  });
  blocked.push([-1.0, -D / 2 + 1.2, 1.3]);
  const stack = new THREE.Group();
  for (let i = 0; i < 4; i++) { stack.add(bx(1.2, 0.14, 1.0, woodM, 0, 0.07 + i * 0.16, 0)); }
  stack.rotation.y = 0.3;
  place(stack, W / 2 - 4.6, D / 2 - 0.9, 1.0);

  const stand = (kind, e) => {
    const g = new THREE.Group();
    let top = 0;
    if (kind === 'pedestal') {
      g.add(bx(1.9, 0.7, 1.9, mat('#a4a49c', { roughness: 0.95 }), 0, 0.35, 0));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.04, 4, 32), glowMat(e.color || PALETTE.glow, 1.4));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.03;
      g.add(ring);
      top = 0.7;
    } else if (kind === 'pallet') {
      for (const dz of [-0.45, 0, 0.45]) g.add(bx(1.4, 0.06, 0.28, woodM, 0, 0.18, dz));
      for (const dx of [-0.6, 0, 0.6]) g.add(bx(0.12, 0.12, 1.2, woodDarkM, dx, 0.06, 0));
      top = 0.21;
    } else if (kind === 'crate') {
      g.add(bx(1.3, 1.0, 1.3, woodM, 0, 0.5, 0));
      for (const y of [0.15, 0.85]) g.add(bx(1.34, 0.1, 1.34, woodDarkM, 0, y, 0));
      top = 1.0;
    } else if (kind === 'cart') {
      g.add(bx(1.5, 0.08, 1.0, mat('#8d96a8', { metalness: 0.3 }), 0, 0.9, 0), bx(1.5, 0.06, 1.0, mat('#8d96a8', { metalness: 0.3 }), 0, 0.35, 0));
      for (const [dx, dz] of [[-0.68, -0.42], [0.68, -0.42], [-0.68, 0.42], [0.68, 0.42]]) {
        g.add(bx(0.05, 0.85, 0.05, steel, dx, 0.55, dz));
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), black); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.09, dz); g.add(w);
      }
      g.add(bx(0.06, 0.5, 0.06, steel, -0.72, 1.15, 0), bx(0.06, 0.06, 1.0, steel, -0.72, 1.4, 0));
      top = 0.94;
    } else if (kind === 'drum') {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 14), mat(pick(drumCols), { metalness: 0.2 }));
      d.position.y = 0.55; g.add(d);
      top = 1.1;
    } else {
      top = 2.4;
      g.add(bx(0.04, H - top - 0.3, 0.04, steel, 0, (H + top) / 2 - 0.15, 0));
      g.add(bx(1.2, 0.06, 1.2, steel, 0, top - 0.03, 0));
    }
    return { g, top };
  };

  const ordered = [...entries];
  let ki = Math.floor(rnd() * STANDS.length);
  ordered.forEach((e) => {
    const kind = e.featured ? 'pedestal' : STANDS[ki++ % STANDS.length];
    const need = kind === 'pedestal' ? 2.6 : 2.2;
    let x = 0, z = 0;
    for (let tries = 0; tries < 400; tries++) {
      x = (rnd() - 0.5) * (W - 6.4) - 0.6;
      z = -D / 2 + 2.6 + rnd() * (D - 5.2);
      if (blocked.every(([bx2, bz, r]) => Math.hypot(bx2 - x, bz - z) > r + need)) break;
    }
    const { g, top } = stand(kind, e);
    g.rotation.y = (rnd() - 0.5) * 1.1;
    place(g, x, z, need);

    const m = makeModel(e.shape || 'hut', e.color);
    const s = (e.featured ? 1.75 : 1.3) / m.size;
    m.group.scale.setScalar(s);
    m.group.position.set(x, top + 0.02, z);
    m.group.rotation.y = g.rotation.y;
    scene.add(m.group);
    if (kind === 'pedestal') fx.spinners.push(m.group);
    if (kind === 'hanging') fx.swingers.push({ obj: g, model: m.group, phase: rnd() * 6 });

    const sign = new THREE.Group();
    sign.add(bx(0.05, 0.9, 0.05, steel, 0, 0.45, 0));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3),
      new THREE.MeshBasicMaterial({ map: textTexture(e.short, { w: 256, h: 48, bg: '#e6b43c', fg: '#2a2a30', size: 24 }) }));
    plate.position.y = 0.95;
    sign.add(plate);
    sign.position.set(x + 1.0, 0, z + 0.95);
    sign.rotation.y = (rnd() - 0.5) * 0.5;
    scene.add(sign);

    const h = Math.min(m.height * s, 3.4);
    makeItem(scene, items, pickables, e, m.group, m.mats, new V3(x, top + h + 0.4, z), new V3(x, top + h * 0.5, z), [2.2, h + 0.6, 2.2]);
  });
  if (!entries.length) comingSoon(scene, 0);
  return { W, D, view: { pos: new V3(-1.5, 5.4, D / 2 + 7.5), target: new V3(0, 1.4, -D * 0.08) } };
}

function observatory(scene, entries, items, pickables) {
  const cols = Math.max(3, Math.min(4, entries.length)), rows = Math.max(1, Math.ceil(entries.length / 4));
  const W = Math.max(12, cols * 3 + 3), D = 10, H = Math.max(6.5, rows * 2.2 + 3.6);
  buildShell(scene, W, D, H);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: windowTexture() }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H - 0.31;
  scene.add(ceil);
  const brass = mat(PALETTE.accents.amber, { roughness: 0.35, metalness: 0.4 });
  const tel = new THREE.Group();
  for (const a of [0, 2.1, 4.2]) {
    const leg = bx(0.1, 2.2, 0.1, PALETTE.woodDark, Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5);
    leg.rotation.set(-Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25);
    tel.add(leg);
  }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.4, 10), mat(PALETTE.accents.coral));
  tube.position.set(0.5, 2.6, 0); tube.rotation.z = 1.0;
  const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.14, 10), brass); ring1.position.copy(tube.position); ring1.rotation.z = 1.0;
  tel.add(tube, ring1);
  tel.position.set(-W / 4, 0, 0.6);
  scene.add(tel);

  entries.forEach((e, i) => {
    const r = Math.floor(i / 4), c = i % 4;
    const n = Math.min(4, entries.length - r * 4);
    const x = (c - (n - 1) / 2) * 3.0, y = 2.6 + r * 2.2, z = -D / 2 + 0.25;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.add(bx(2.4, 1.8, 0.1, PALETTE.woodDark, 0, 0, 0));
    const tex = chartTexture(i + 1, e.color || PALETTE.glow);
    const pm = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.6 });
    pm.userData.baseEmissive = 0.6;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.5), pm);
    pane.position.z = 0.06;
    g.add(pane);
    scene.add(g);
    makeItem(scene, items, pickables, e, g, [pm], new V3(x, y + 1.2, z + 0.2), new V3(x, y, z + 0.1), [2.4, 1.8, 0.4]);
  });
  if (!entries.length) comingSoon(scene, 0);
  return { W, D, view: { pos: new V3(0, 3.6, D / 2 + 6.5), target: new V3(0, 2.6, -D * 0.2) } };
}

function library(scene, entries, items, pickables) {
  const perCase = 3, cases = Math.max(3, Math.ceil(entries.length / perCase));
  const W = cases * 2.6 + 2, D = 9;
  buildShell(scene, W, D);
  const frame = mat(PALETTE.woodDark), shelfM = mat(PALETTE.wood);
  const muted = ACCENT_LIST.map((c) => mat(new THREE.Color(c).lerp(new THREE.Color('#6b5a4a'), 0.45)));
  const shelfY = [1.25, 2.35, 3.45];
  for (let k = 0; k < cases; k++) {
    const cx = (k - (cases - 1) / 2) * 2.6, cz = -D / 2 + 0.55;
    scene.add(bx(2.4, 4.6, 0.1, frame, cx, 2.3, cz - 0.3));
    scene.add(bx(0.1, 4.6, 0.7, frame, cx - 1.15, 2.3, cz), bx(0.1, 4.6, 0.7, frame, cx + 1.15, 2.3, cz));
    for (const y of [0.15, ...shelfY.map((v) => v - 0.06), 4.55]) scene.add(bx(2.3, 0.08, 0.7, shelfM, cx, y, cz));
    shelfY.forEach((y, j) => {
      let n = k * 7 + j * 3;
      for (const [from, to] of [[-1.05, -0.3], [0.3, 1.05]]) {
        let x = from;
        while (x < to - 0.08) {
          const w = 0.1 + ((n * 37) % 4) * 0.03, h = 0.5 + ((n * 53) % 4) * 0.08;
          scene.add(bx(w, h, 0.5, muted[n % muted.length], cx + x + w / 2, y + h / 2, cz));
          x += w + 0.02; n++;
        }
      }
    });
  }
  scene.add(bx(2.2, 0.12, 1.1, shelfM, W / 2 - 2.2, 1.0, 1.4));
  for (const dx of [-0.95, 0.95]) scene.add(bx(0.12, 1.0, 1.0, frame, W / 2 - 2.2 + dx, 0.5, 1.4));
  scene.add(bx(0.25, 0.3, 0.25, glowMat(PALETTE.glow, 1.8), W / 2 - 2.8, 1.25, 1.2));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(PALETTE.accents.sky));
  globe.position.set(W / 2 - 1.6, 1.4, 1.5);
  scene.add(globe);

  entries.forEach((e, i) => {
    const k = Math.floor(i / perCase), j = i % perCase;
    const cx = (k - (cases - 1) / 2) * 2.6, cz = -D / 2 + 0.55, y = shelfY[j];
    const g = new THREE.Group();
    g.position.set(cx, y, cz + 0.12);
    const bm = glowMat(e.color, 0.9);
    bm.userData.baseEmissive = 0.9;
    const book = bx(0.34, 0.8, 0.6, bm, 0, 0.4, 0);
    book.rotation.z = 0.12;
    g.add(book, bx(0.36, 0.06, 0.62, PALETTE.accents.gold, 0, 0.62, 0));
    scene.add(g);
    makeItem(scene, items, pickables, e, g, [bm], new V3(cx, y + 1.05, cz + 0.2), new V3(cx, y + 0.4, cz + 0.2), [0.9, 1.0, 0.8]);
  });
  if (!entries.length) comingSoon(scene, 0.5);
  return { W, D, view: { pos: new V3(0, 3.4, D / 2 + 6.5), target: new V3(0, 2.2, -D * 0.25) } };
}

function lamphall(scene, entries, items, pickables) {
  const byDate = [...entries].sort((a, b) => String(a.date?.start || '').localeCompare(String(b.date?.start || '')));
  const n = byDate.length, slots = Math.max(n, 4);
  const W = Math.max(11, slots * 2.4 + 4), D = 8, beamZ = -1;
  buildShell(scene, W, D);
  const frame = mat(PALETTE.slate);
  scene.add(bx(W - 1, 0.25, 0.25, PALETTE.woodDark, 0, 4.6, beamZ));
  scene.add(bx(W - 2, 0.03, 0.9, PALETTE.accents.terracotta, 0, 0.02, beamZ + 0.6));

  for (let i = 0; i < slots; i++) {
    const x = (i - (slots - 1) / 2) * 2.4;
    const e = byDate[i];
    const g = new THREE.Group();
    g.position.set(x, 3.3, beamZ);
    g.add(bx(0.03, 1.1, 0.03, frame, 0, 0.75, 0));
    g.add(bx(0.5, 0.08, 0.5, frame, 0, 0.3, 0), bx(0.5, 0.08, 0.5, frame, 0, -0.3, 0));
    for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.add(bx(0.05, 0.6, 0.05, frame, dx, 0, dz));
    const lm = e ? glowMat(e.color || PALETTE.glow, 1.8) : mat('#5a5040');
    lm.userData.baseEmissive = e ? 1.8 : 0;
    g.add(bx(0.36, 0.48, 0.36, lm, 0, 0, 0));
    scene.add(g);
    if (!e) continue;
    const year = String(e.date?.start || '').slice(0, 4);
    if (year) {
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), new THREE.MeshBasicMaterial({ map: textTexture(year, { w: 128, h: 40, size: 24 }) }));
      plaque.position.set(x, 1.6, -D / 2 + 0.17);
      scene.add(plaque);
    }
    makeItem(scene, items, pickables, e, g, [lm], new V3(x, 4.0, beamZ), new V3(x, 3.3, beamZ), [0.9, 1.2, 0.9]);
  }
  if (!n) comingSoon(scene, 1.2);
  return { W, D, view: { pos: new V3(0, 3.0, D / 2 + 6), target: new V3(0, 2.6, beamZ) } };
}

/* ---------- the grimoire: flat full-screen illustrated open book ----------
   Opens with a smooth cover animation, settling completely flat and filling
   the screen. Each note's real title, date, description, and tech tags are
   typeset directly onto the left and right pages—no pop-up windows needed. */
const BOOK_RED = '#7a2538', BOOK_GOLD = '#c9a66b', PARCHMENT = '#f6f2e9';

function wrapLines(g, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function agedParchment(g, w, h, side, seed) {
  const r = seeded(101 + seed * 17 + (side === 'left' ? 0 : 7));
  // base tone with a little unevenness
  const base = g.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, '#e8cf9a'); base.addColorStop(0.5, '#efdcae'); base.addColorStop(1, '#e2c58c');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // large soft blotches of age
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rad = 120 + r() * 420;
    const blot = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.6;
    blot.addColorStop(0, dark ? `rgba(150, 105, 50, ${0.05 + r() * 0.08})` : `rgba(255, 246, 214, ${0.08 + r() * 0.1})`);
    blot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = blot; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // paper fibres
  for (let i = 0; i < 1400; i++) {
    const x = r() * w, y = r() * h, len = 6 + r() * 26, a = r() * Math.PI;
    g.strokeStyle = `rgba(120, 85, 40, ${0.04 + r() * 0.08})`;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // foxing: small brown age spots
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, rad = 2 + r() * 9;
    g.fillStyle = `rgba(130, 80, 30, ${0.12 + r() * 0.2})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // a faded potion ring stain or two
  for (let i = 0; i < 2; i++) {
    const x = 260 + r() * (w - 520), y = 500 + r() * (h - 1000), rad = 110 + r() * 80;
    g.strokeStyle = `rgba(120, 72, 28, ${0.12 + r() * 0.08})`;
    g.lineWidth = 7 + r() * 6;
    g.beginPath(); g.arc(x, y, rad, r() * 6, r() * 6 + Math.PI * (1.4 + r() * 0.5)); g.stroke();
  }
  // darkened, singed edges (heavier on the outer edge, softer at the spine)
  const edge = (x0, y0, x1, y1, strength) => {
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, `rgba(92, 52, 18, ${strength})`);
    grd.addColorStop(1, 'rgba(92, 52, 18, 0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  };
  const outer = 0.55, inner = 0.3;
  edge(0, 0, 0, 170, 0.42); edge(0, h, 0, h - 170, 0.42);
  if (side === 'left') { edge(0, 0, 210, 0, outer); edge(w, 0, w - 140, 0, inner); }
  else { edge(w, 0, w - 210, 0, outer); edge(0, 0, 140, 0, inner); }

  // deckled outline: rounded corners and a slightly torn, uneven edge instead of a sharp rectangle
  const inset = 26, rad = 120, path = new Path2D();
  const wob = (k) => (Math.sin(k * 0.045) * 6 + Math.sin(k * 0.13 + 2) * 4 + (r() - 0.5) * 7);
  const pts = [];
  const side4 = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.ceil(len / 18), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let i = 0; i < steps; i++) {
      const t = i / steps, o = wob(pts.length * 18);
      pts.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]);
    }
  };
  const arc4 = (cx, cy, a0) => {
    for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * Math.PI / 2; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
  };
  const L = inset, T = inset, Rr = w - inset, B = h - inset;
  side4(L + rad, T, Rr - rad, T); arc4(Rr - rad, T + rad, -Math.PI / 2);
  side4(Rr, T + rad, Rr, B - rad); arc4(Rr - rad, B - rad, 0);
  side4(Rr - rad, B, L + rad, B); arc4(L + rad, B - rad, Math.PI / 2);
  side4(L, B - rad, L, T + rad); arc4(L + rad, T + rad, Math.PI);
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  // a soft burnt glow just inside the edge
  g.save();
  g.clip(path);
  g.shadowColor = 'rgba(80, 42, 12, 0.85)'; g.shadowBlur = 60;
  g.lineWidth = 40; g.strokeStyle = 'rgba(110, 66, 24, 0.35)';
  g.stroke(path);
  g.restore();
  // outside the torn edge: the darker paper of the pages underneath
  g.save();
  const outside = new Path2D();
  outside.rect(0, 0, w, h);
  outside.addPath(path);
  g.fillStyle = '#7d5a34';
  g.fill(outside, 'evenodd');
  g.restore();
}

function editorialPageTexture(e, index, side = 'left') {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 2048;
  const g = c.getContext('2d');
  const w = c.width, h = c.height;

  // Old magic-recipe parchment: warm yellowed paper, fibres, stains and darkened, singed edges
  agedParchment(g, w, h, side, index);

  // Editorial margin frame (shifted below top HUD buttons)
  const padX = 128, topY = 270, botY = h - 180;
  g.strokeStyle = 'rgba(130, 92, 48, 0.4)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath(); // rounded corners, like a hand-inked frame
  if (side === 'left') {
    g.moveTo(padX, topY + 240);
    g.arcTo(padX, topY, w - padX - 150, topY, 70);
    g.lineTo(w - padX - 150, topY);
    g.moveTo(padX, botY - 240);
    g.arcTo(padX, botY, w - padX - 150, botY, 70);
    g.lineTo(w - padX - 150, botY);
  } else {
    g.moveTo(padX + 150, topY);
    g.arcTo(w - padX, topY, w - padX, topY + 240, 70);
    g.lineTo(w - padX, topY + 240);
    g.moveTo(padX + 150, botY);
    g.arcTo(w - padX, botY, w - padX, botY - 240, 70);
    g.lineTo(w - padX, botY - 240);
  }
  g.stroke();

  const pageNum = index + 1;

  if (!e) {
    g.strokeStyle = 'rgba(150, 122, 76, 0.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, h / 2, 260, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(w / 2, h / 2, 180, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#7a6343';
    g.font = 'italic 600 54px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('Codex J-320', w / 2, h / 2 - 16);
    g.font = '40px Georgia, serif';
    g.fillText('Notes & Study Archive', w / 2, h / 2 + 52);
  } else {
    // Vertical folio stamp badge on inner margin
    const badgeX = side === 'left' ? w - padX - 86 : padX + 86;
    g.fillStyle = 'rgba(244, 228, 190, 0.7)';
    g.strokeStyle = 'rgba(140, 100, 55, 0.7)';
    g.lineWidth = 2.5;
    g.beginPath(); g.roundRect(badgeX - 44, topY + 24, 88, 220, 30); g.fill(); g.stroke();

    g.fillStyle = '#4a3822';
    g.font = '700 38px Georgia, serif';
    g.textAlign = 'center';
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    g.fillText(numerals[index] || `${pageNum}`, badgeX, topY + 96);
    g.font = '24px Georgia, serif';
    g.fillStyle = '#8a6f47';
    g.fillText('FOLIO', badgeX, topY + 148);
    g.fillText('NOTE', badgeX, topY + 188);

    const textX = side === 'left' ? padX + 44 : padX + 180;
    const maxTextW = w - padX * 2 - 210;
    g.textAlign = 'left';

    g.fillStyle = '#8c6d3f';
    g.font = '700 32px "Pixelify Sans", monospace';
    g.fillText((e.meta || 'STUDY ARCHIVE').toUpperCase(), textX, topY + 76);

    g.fillStyle = '#24170a';
    g.font = '700 64px Georgia, serif';
    const titleLines = wrapLines(g, e.title || e.short, maxTextW);
    let y = topY + 162;
    for (const tl of titleLines) {
      g.fillText(tl, textX, y);
      y += 78;
    }

    y += 14;
    g.strokeStyle = 'rgba(150, 122, 76, 0.5)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(textX, y);
    g.lineTo(textX + maxTextW, y);
    g.stroke();
    y += 76;

    // Description paragraphs
    g.fillStyle = '#362614';
    g.font = '44px Georgia, serif';
    for (const para of e.desc || []) {
      const pLines = wrapLines(g, para, maxTextW);
      for (const pl of pLines) {
        g.fillText(pl, textX, y);
        y += 66;
      }
      y += 30;
    }

    // Centerpiece emblem & tech tags
    const artY = Math.max(y + 110, botY - 420);
    const radGrad = g.createRadialGradient(w / 2, artY, 16, w / 2, artY, 170);
    radGrad.addColorStop(0, (e.color || '#9ccfb8') + '66');
    radGrad.addColorStop(1, 'rgba(247, 243, 234, 0)');
    g.fillStyle = radGrad;
    g.beginPath();
    g.arc(w / 2, artY, 170, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = 'rgba(150, 122, 76, 0.55)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(w / 2, artY, 118, 0, Math.PI * 2);
    g.stroke();

    g.font = '126px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(e.icon || '📚', w / 2, artY + 4);
    g.textBaseline = 'alphabetic';

    if (e.tech?.length) {
      g.fillStyle = '#7d6238';
      g.font = '700 34px "Pixelify Sans", monospace';
      g.textAlign = 'center';
      g.fillText(e.tech.join('  ·  '), w / 2, artY + 190);
    }

    g.fillStyle = '#5c3c1e';
    g.font = 'italic 36px Georgia, serif';
    g.textAlign = 'center';
    const footerAction = e.links?.[0]?.label ? `✦ Click page to open: ${e.links[0].label} ✦` : (e.note || '');
    if (footerAction) g.fillText(footerAction, w / 2, botY - 56);
  }

  drawPageOrnaments(g, w, h);

  // Page number
  g.fillStyle = '#3d2c18';
  g.font = '700 40px Georgia, serif';
  g.textAlign = side === 'left' ? 'right' : 'left';
  g.fillText(`${pageNum}`, side === 'left' ? w - padX : padX, botY + 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function hdTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// gold corner flourishes and a small fleuron, drawn on every page
function drawPageOrnaments(g, w, h) {
  g.save();
  g.strokeStyle = 'rgba(176, 138, 74, 0.75)';
  g.lineWidth = 4;
  const corner = (x, y, sx, sy) => {
    g.beginPath();
    g.moveTo(x, y + sy * 150);
    g.quadraticCurveTo(x, y, x + sx * 150, y);
    g.moveTo(x + sx * 22, y + sy * 100);
    g.quadraticCurveTo(x + sx * 22, y + sy * 22, x + sx * 100, y + sy * 22);
    g.stroke();
    g.beginPath(); g.arc(x + sx * 34, y + sy * 34, 9, 0, Math.PI * 2);
    g.fillStyle = 'rgba(176, 138, 74, 0.8)'; g.fill();
  };
  corner(110, 110, 1, 1); corner(w - 110, 110, -1, 1); corner(110, h - 110, 1, -1); corner(w - 110, h - 110, -1, -1);
  g.restore();
}

/* ---------- line-art symbols for the magic circle (drawn around 0,0, about 110px tall) ---------- */
function drawCrystalBall(g) {
  g.beginPath(); g.arc(0, -10, 34, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(-10, -22, 9, Math.PI, Math.PI * 1.6); g.stroke();            // shine
  g.beginPath(); g.moveTo(-26, 28); g.lineTo(26, 28); g.lineTo(18, 44); g.lineTo(-18, 44); g.closePath(); g.stroke();
}
function drawPotion(g) {
  g.beginPath();
  g.moveTo(-9, -46); g.lineTo(9, -46); g.lineTo(9, -20);
  g.quadraticCurveTo(38, -8, 34, 18); g.quadraticCurveTo(28, 46, 0, 46);
  g.quadraticCurveTo(-28, 46, -34, 18); g.quadraticCurveTo(-38, -8, -9, -20); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-28, 10); g.quadraticCurveTo(0, 0, 28, 10); g.stroke();  // liquid line
  g.beginPath(); g.moveTo(-13, -52); g.lineTo(13, -52); g.stroke();                // cork
  for (const [bx, by, br] of [[-8, 26, 4], [8, 18, 3], [2, 32, 2.5]]) { g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.stroke(); }
}
function drawKey(g) {
  g.beginPath(); g.arc(0, -30, 18, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(0, -30, 7, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 46); g.stroke();
  g.beginPath(); g.moveTo(0, 30); g.lineTo(16, 30); g.moveTo(0, 42); g.lineTo(12, 42); g.stroke();
}
function drawStar(g) {
  g.beginPath();
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 18 : 46;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.stroke();
}
function drawWand(g) {
  g.beginPath(); g.moveTo(-34, 40); g.lineTo(18, -12); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(-34, 40); g.lineTo(-22, 28); g.stroke(); g.lineWidth = 5;  // grip
  g.beginPath();                                                                                   // sparkle at the tip
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; g.moveTo(28, -22); g.lineTo(28 + Math.cos(a) * 18, -22 + Math.sin(a) * 18); }
  g.stroke();
}
function drawScroll(g) {
  g.beginPath(); g.moveTo(-26, -34); g.lineTo(26, -34); g.lineTo(26, 34); g.lineTo(-26, 34); g.stroke();
  g.beginPath(); g.ellipse(-26, -34, 8, 12, 0, Math.PI * 0.5, Math.PI * 2.5); g.stroke();
  g.beginPath(); g.ellipse(26, 34, 8, 12, 0, 0, Math.PI * 2); g.stroke();
  for (const y of [-16, -4, 8, 20]) { g.beginPath(); g.moveTo(-14, y); g.lineTo(14, y); g.stroke(); }
}
function drawGem(g) {
  g.beginPath(); g.moveTo(-36, -14); g.lineTo(-20, -36); g.lineTo(20, -36); g.lineTo(36, -14); g.lineTo(0, 42); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-36, -14); g.lineTo(36, -14); g.moveTo(-12, -14); g.lineTo(0, 42); g.lineTo(12, -14);
  g.moveTo(-20, -36); g.lineTo(-12, -14); g.moveTo(20, -36); g.lineTo(12, -14); g.stroke();
}
function drawMoon(g) {
  g.beginPath(); g.arc(0, 0, 40, Math.PI * 0.32, Math.PI * 1.68); g.quadraticCurveTo(-34, 0, 16, 37); g.stroke();
  for (const [sx, sy] of [[26, -18], [34, 8]]) { g.beginPath(); g.moveTo(sx - 7, sy); g.lineTo(sx + 7, sy); g.moveTo(sx, sy - 7); g.lineTo(sx, sy + 7); g.stroke(); }
}

function deskTexture() {
  return hdTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#2b1d14'; g.fillRect(0, 0, w, h);
    const r = seeded(21);
    for (let i = 0; i < 220; i++) { // wood grain
      const y = r() * h, len = 200 + r() * 600, x = r() * w;
      g.strokeStyle = `rgba(${70 + r() * 40}, ${44 + r() * 24}, ${28 + r() * 14}, ${0.25 + r() * 0.35})`;
      g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 14, x + len * 0.7, y + (r() - 0.5) * 14, x + len, y + (r() - 0.5) * 10);
      g.stroke();
    }
    for (let x = 0; x < w; x += 256) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, 3, h); } // plank seams
  });
}

function softShadowTexture() {
  return hdTex(256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

function coverTextureHD() {
  return hdTex(1024, 1352, (g, w, h) => {
    const bg = g.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, w * 0.8);
    bg.addColorStop(0, '#8e2c40'); bg.addColorStop(1, '#4e1624');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD;
    g.lineWidth = 10; g.strokeRect(50, 50, w - 100, h - 100);
    g.lineWidth = 3; g.strokeRect(78, 78, w - 156, h - 156);
    // sun emblem with long and short rays
    const cx = w / 2, cy = h / 2 - 90;
    g.fillStyle = BOOK_GOLD;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, r1 = 150, r2 = i % 2 ? 205 : 250;
      g.beginPath();
      g.moveTo(cx + Math.cos(a - 0.05) * r1, cy + Math.sin(a - 0.05) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      g.lineTo(cx + Math.cos(a + 0.05) * r1, cy + Math.sin(a + 0.05) * r1);
      g.fill();
    }
    g.beginPath(); g.arc(cx, cy, 130, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4e1624'; g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cy, 100, 0, Math.PI * 2); g.stroke();
    // crescent moon below
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(cx, h - 260, 70, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a1a2a';
    g.beginPath(); g.arc(cx + 34, h - 280, 64, 0, Math.PI * 2); g.fill();
    g.fillStyle = BOOK_GOLD;
    g.font = 'italic 600 64px Georgia, serif'; g.textAlign = 'center';
    g.fillText('Notes & Study Archive', cx, h - 120);
  });
}

function coverTexture() {
  return canvasTex(160, 208, (g, w, h) => {
    g.fillStyle = BOOK_RED; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(w / 2, h / 2 - 14, 22, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.fillRect(Math.round(w / 2 + Math.cos(a) * 31) - 2, Math.round(h / 2 - 14 + Math.sin(a) * 31) - 2, 4, 4);
    }
  });
}

function cardbook(scene, entries, items, pickables, fx) {
  scene.background = new THREE.Color('#120d0a');
  const W = 16, D = 12;

  // warm reading light: soft fill and a key light from above
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x2a1f18, 1.25));
  const topLight = new THREE.DirectionalLight(0xfff4e6, 1.15);
  topLight.position.set(-3, 12, 4);
  scene.add(topLight);

  // a dark wooden desk under the book, with a soft shadow beneath it
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: deskTexture(), roughness: 0.75 }));
  desk.rotation.x = -Math.PI / 2; desk.position.y = -0.06;
  scene.add(desk);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 10.5),
    new THREE.MeshBasicMaterial({ map: softShadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.04;
  scene.add(shadow);

  // Completely flat open book (rotation.x = 0) sized to cover the viewport
  const PW = 6.2, PD = 8.2;
  const coverM = mat('#4e3322', { roughness: 0.7 });
  const goldM = mat(BOOK_GOLD, { metalness: 0.25, roughness: 0.4 });
  const edgeM = mat('#8f6c42', { roughness: 0.85 }); // old, darkened page edges
  const blankPageM = new THREE.MeshStandardMaterial({ color: PARCHMENT, roughness: 0.92 });
  const pageStackMats = [edgeM, edgeM, blankPageM, edgeM, edgeM, edgeM];

  // Right page displays entry[1] if present, otherwise the decorative Codex colophon page
  const rightEntry = entries[1] || null;
  const rightPageTop = new THREE.MeshStandardMaterial({
    map: editorialPageTexture(rightEntry, 1, 'right'),
    roughness: 0.9
  });
  const rightPageStackMats = [edgeM, edgeM, rightPageTop, edgeM, edgeM, edgeM];

  const book = new THREE.Group();
  book.position.set(0, 0, 0);
  book.rotation.set(0, 0, 0);
  scene.add(book);

  // Center spine crease
  book.add(bx(0.18, 0.56, PD + 0.24, coverM, 0, 0.2, 0));

  // Right page block
  const rightPages = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.44, PD), rightPageStackMats);
  rightPages.position.set(PW / 2 + 0.04, 0.25, 0);
  const rightCover = bx(PW + 0.22, 0.1, PD + 0.26, coverM, PW / 2 + 0.08, 0, 0);
  book.add(rightPages, rightCover);

  // Left half (hinged at the spine, swings open flat to 0 rad)
  const leftHalf = new THREE.Group();
  leftHalf.position.set(0, 0.46, 0);
  const leftPages = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.44, PD), pageStackMats);
  leftPages.position.set(-PW / 2 - 0.04, -0.21, 0);
  const leftCover = new THREE.Mesh(
    new THREE.BoxGeometry(PW + 0.22, 0.1, PD + 0.26),
    [coverM, coverM, coverM, new THREE.MeshStandardMaterial({ map: coverTextureHD(), roughness: 0.55 }), coverM, coverM]
  );
  leftCover.position.set(-PW / 2 - 0.08, -0.46, 0);
  leftHalf.add(leftPages, leftCover);
  book.add(leftHalf);
  fx.book = { leftHalf };

  // Render each note directly onto its book page (no pop-up modal needed)
  entries.forEach((e, i) => {
    const isLeft = i % 2 === 0;
    const stackIndex = Math.floor(i / 2);
    const localX = isLeft ? -PW / 2 - 0.04 : PW / 2 + 0.04;
    const localY = isLeft ? 0.02 + stackIndex * 0.015 : 0.48 + stackIndex * 0.015;

    const pageTex = editorialPageTexture(e, i, isLeft ? 'left' : 'right');
    const pageMat = new THREE.MeshStandardMaterial({
      map: pageTex,
      roughness: 0.9
    });
    pageMat.userData.baseEmissive = 0;

    const sheet = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.06, 0.02, PD - 0.06), [
      edgeM, edgeM, pageMat, edgeM, edgeM, edgeM
    ]);
    sheet.position.set(localX, localY, 0);

    if (isLeft) leftHalf.add(sheet);
    else book.add(sheet);

    const anchor = new V3(localX, 0.6, -PD * 0.42);

    sheet.userData.pid = e.id;
    pickables.push(sheet);

    const labelEl = document.createElement('div');
    labelEl.className = 'label' + (e.featured ? '' : ' minor');
    labelEl.textContent = e.short;
    document.body.appendChild(labelEl);

    items[e.id] = {
      data: e,
      group: sheet,
      mats: [pageMat],
      labelEl,
      hoverAmt: 0,
      anchor,
      focus: {
        target: new V3(0, 0.25, 0),
        pos: new V3(0, 9.2, 0.001)
      }
    };
  });

  // a silk ribbon bookmark lying across the right page and over its edge
  const ribbonM = mat('#8e2c40', { roughness: 0.5 });
  book.add(bx(0.22, 0.02, PD * 0.55, ribbonM, 0.55, 0.5, PD * 0.2), bx(0.22, 0.02, 1.1, ribbonM, 0.6, 0.12, PD / 2 + 0.45));

  // a big magic circle drawn on the desk around the book, with symbols of magic items on its ring
  const circleTex = hdTex(2048, 2048, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = 'rgba(232, 196, 120, 0.95)';
    g.fillStyle = 'rgba(232, 196, 120, 0.95)';
    g.shadowColor = 'rgba(255, 210, 120, 0.9)'; g.shadowBlur = 18;
    for (const [rad, lw] of [[980, 8], [940, 3], [800, 5], [770, 2], [560, 3]]) {
      g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
    }
    // an eight-pointed star woven between the rings
    g.lineWidth = 3;
    for (const off of [0, Math.PI / 8]) {
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = off + (i * 3 / 8) * Math.PI * 2;
        const x = cx + Math.cos(a) * 770, y = cy + Math.sin(a) * 770;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    // small rune ticks around the outer band
    const r = seeded(77);
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2, rr = 860 + r() * 30;
      g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a + Math.PI / 2);
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(-10, -14); g.lineTo(0, 14); g.lineTo(10, -14);
      if (r() < 0.5) { g.moveTo(-12, 0); g.lineTo(12, 0); }
      g.stroke(); g.restore();
    }
    // the magic items, drawn as gold line symbols in little medallions around the ring
    const symbols = [drawCrystalBall, drawPotion, drawKey, drawStar, drawWand, drawScroll, drawGem, drawMoon];
    symbols.forEach((draw, i) => {
      const a = (i / symbols.length) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * 880, y = cy + Math.sin(a) * 880;
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(30, 18, 10, 0.85)';
      g.beginPath(); g.arc(x, y, 84, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 14;
      g.lineWidth = 5; g.strokeStyle = 'rgba(232, 196, 120, 0.95)';
      g.beginPath(); g.arc(x, y, 84, 0, Math.PI * 2); g.stroke();
      g.save(); g.translate(x, y);
      g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      draw(g);
      g.restore();
    });
  });
  const magicCircle = new THREE.Mesh(new THREE.PlaneGeometry(21, 21),
    new THREE.MeshBasicMaterial({ map: circleTex, transparent: true, depthWrite: false }));
  magicCircle.rotation.x = -Math.PI / 2; magicCircle.position.y = -0.03;
  scene.add(magicCircle);
  fx.rings.push(magicCircle); // turns slowly

  // an inkwell and a quill on the right
  const ink = new THREE.Group();
  ink.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.6, 16), mat('#1c2430', { metalness: 0.3, roughness: 0.3 })));
  ink.children[0].position.y = 0.3;
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.22, 3.2, 8), mat('#f4efe4', { roughness: 0.8 }));
  quill.scale.set(1, 1, 0.35); quill.position.set(0.5, 1.6, 0); quill.rotation.z = -0.5;
  ink.add(quill);
  ink.position.set(PW + 1.3, 0, PD / 2 - 1.4);
  scene.add(ink);

  // dust motes drifting slowly in the warm light
  const MN = 90, mp = new Float32Array(MN * 3), mr = seeded(5), seedsM = [];
  for (let i = 0; i < MN; i++) seedsM.push([(mr() - 0.5) * 16, 0.6 + mr() * 5, (mr() - 0.5) * 11, mr() * 6]);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#ffe2a8', size: 0.05, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(motes);
  fx.motes = { geo: mg, pos: mp, seeds: seedsM };

  if (!entries.length) comingSoon(scene, 0);

  return { W, D, view: { pos: new V3(0, 9.2, 0.001), target: new V3(0, 0.25, 0) } };
}

const ROOMS = { workshop, observatory, library, cardbook, lamphall };

export function createRoom(section, domElement) {
  const scene = new THREE.Scene();
  const items = {}, pickables = [];
  const entries = sortEntries(section.entries);
  const fx = { spinners: [], blinkers: [], swingers: [], arm: null, hook: null, rings: [], cards: [], book: null, t0: null, flames: [], motes: null };
  const { W, D, view } = ROOMS[section.room](scene, entries, items, pickables, fx);
  if (innerWidth < 640 && section.room !== 'cardbook') { view.pos.z += W * 0.6 + 2; view.pos.y += 1.2; }

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  camera.position.copy(view.pos);
  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(view.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  const isBook = section.room === 'cardbook';
  controls.enableZoom = true;
  controls.enablePan = isBook;
  controls.enableRotate = !isBook;
  controls.minDistance = isBook ? 3.2 : 2.5;
  controls.maxDistance = isBook ? 14 : D + 12;
  controls.minAzimuthAngle = -0.6;
  controls.maxAzimuthAngle = 0.6;
  controls.minPolarAngle = isBook ? 0 : 0.75;
  controls.maxPolarAngle = 1.52;
  controls.enabled = false;
  controls.update();

  return {
    secId: section.id, scene, camera, controls, items, pickables, size: { W, D }, view,
    onEnter() { fx.t0 = null; },
    update(t, dt = 0.016) {
      for (const g of fx.spinners) g.rotation.y += dt * 0.35;
      for (const b of fx.blinkers) b.m.emissiveIntensity = Math.sin(t * b.speed + b.phase) > 0.2 ? 1.6 : 0.15;
      if (fx.arm) fx.arm.rotation.y = Math.sin(t * 0.4) * 0.8;
      if (fx.hook) fx.hook.rotation.z = Math.sin(t * 0.9) * 0.15;
      fx.rings.forEach((r, i) => { r.rotation.z += dt * (i % 2 ? -0.12 : 0.08); });
      for (const f of fx.flames) { // candle flicker
        const fl = 0.85 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.06 + Math.sin(t * 23) * 0.03;
        f.flame.scale.set(1, fl, 1);
        f.halo.scale.setScalar(0.9 + fl * 0.2);
        f.light.intensity = 12 * fl;
      }
      if (fx.motes) {
        const { geo, pos, seeds: ms } = fx.motes;
        ms.forEach(([x, y, z, ph], i) => {
          pos[i * 3] = x + Math.sin(t * 0.15 + ph) * 0.8;
          pos[i * 3 + 1] = y + Math.sin(t * 0.22 + ph * 2) * 0.5;
          pos[i * 3 + 2] = z + Math.cos(t * 0.12 + ph) * 0.8;
        });
        geo.attributes.position.needsUpdate = true;
      }
      if (fx.book) {
        if (fx.t0 === null) fx.t0 = t;
        const k = THREE.MathUtils.clamp((t - fx.t0 - 0.3) / 1.4, 0, 1);
        fx.book.leftHalf.rotation.z = -Math.PI * (1 - easeInOut(k));
        for (const c of fx.cards) {
          const kc = THREE.MathUtils.clamp((t - fx.t0 - 1.9 - c.i * 0.15) / 0.7, 0, 1);
          c.g.scale.setScalar(Math.max(0.0001, easeOutBack(kc)));
          c.g.position.y = c.base.y - (1 - easeInOut(kc)) * 1.8 + Math.sin(t * 1.2 + c.i) * 0.08;
        }
      }
      for (const s of fx.swingers) {
        s.base ??= s.model.rotation.y;
        s.model.rotation.y = s.base + Math.sin(t * 0.5 + s.phase) * 0.35;
      }
      for (const id in items) {
        const it = items[id];
        if (section.room === 'lamphall') it.group.rotation.z = Math.sin(t * 1.3 + it.anchor.x) * 0.05;
      }
    }
  };
}