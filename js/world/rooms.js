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
// The workshop is an industrial hall: concrete floor with hazard lines, corrugated metal walls,
// steel beams, pipes, a gantry crane, a forklift, drums and pallets. Projects are scattered
// around the hall on different stands (pallets, crates, pedestals, carts, hanging from chains),
// at irregular spots and angles, like pieces in a real lab.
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
  // hazard-striped walkway lines
  const yellow = mat('#e6b43c'), black = mat('#2a2a30');
  for (const lx of [-W / 2 + 2.0, W / 2 - 2.0]) {
    for (let z = -D / 2 + 0.6, i = 0; z < D / 2 - 0.4; z += 0.5, i++) scene.add(bx(0.18, 0.02, 0.48, i % 2 ? yellow : black, lx, 0.01, z));
  }

  // corrugated metal walls
  const panel = mat('#6c737c', { roughness: 0.6, metalness: 0.35 }), rib = mat('#5d636b', { roughness: 0.6, metalness: 0.4 });
  scene.add(bx(W, H, 0.3, panel, 0, H / 2, -D / 2));
  scene.add(bx(0.3, H, D, panel, -W / 2, H / 2, 0), bx(0.3, H, D, panel, W / 2, H / 2, 0));
  for (let x = -W / 2 + 0.4; x < W / 2; x += 0.6) scene.add(bx(0.18, H, 0.08, rib, x, H / 2, -D / 2 + 0.18));
  for (let z = -D / 2 + 0.4; z < D / 2; z += 0.6) {
    scene.add(bx(0.08, H, 0.18, rib, -W / 2 + 0.18, H / 2, z), bx(0.08, H, 0.18, rib, W / 2 - 0.18, H / 2, z));
  }
  // steel I-beams across the ceiling and columns along the walls
  const steel = mat('#3d4250', { roughness: 0.5, metalness: 0.5 });
  for (let z = -D / 2 + 1.5; z < D / 2; z += 3.2) {
    scene.add(bx(W, 0.12, 0.4, steel, 0, H - 0.1, z), bx(W, 0.45, 0.08, steel, 0, H - 0.4, z), bx(W, 0.12, 0.4, steel, 0, H - 0.65, z));
    for (const sx of [-W / 2 + 0.35, W / 2 - 0.35]) scene.add(bx(0.4, H, 0.4, steel, sx, H / 2, z));
  }
  // exposed pipes along the back wall
  const pipeCols = [PALETTE.accents.terracotta, PALETTE.accents.amber, '#7f8a96'];
  [5.2, 5.6, 6.0].forEach((y, i) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, W - 0.6, 8), mat(pipeCols[i], { metalness: 0.3 }));
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0, y, -D / 2 + 0.45 + i * 0.05);
    scene.add(pipe);
  });
  // high strip windows showing the night sky
  for (let x = -W / 2 + 2; x < W / 2 - 1.5; x += 3) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), new THREE.MeshBasicMaterial({ map: windowTexture() }));
    win.position.set(x + 0.5, H - 1.6, -D / 2 + 0.17);
    scene.add(win, bx(2.4, 0.1, 0.12, steel, x + 0.5, H - 1.15, -D / 2 + 0.2), bx(2.4, 0.1, 0.12, steel, x + 0.5, H - 2.05, -D / 2 + 0.2));
  }

  // industrial pendant lamps (cone shades over warm bulbs)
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
  const blocked = []; // [x, z, radius] spots already used by props or projects
  const place = (obj, x, z, r) => { obj.position.x = x; obj.position.z = z; scene.add(obj); blocked.push([x, z, r]); return obj; };

  /* ---------- the hall's machines and clutter ---------- */
  // gantry crane: rails along both walls and a bridge with a hoist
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

  // server rack with blinking lights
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

  // tool wall and workbench in the back-left corner
  scene.add(bx(3.6, 1.8, 0.08, '#8a6a4a', -W / 2 + 3.2, 2.6, -D / 2 + 0.25));
  [[-W / 2 + 1.8, 3.0, 0.8], [-W / 2 + 2.5, 2.8, 1.1], [-W / 2 + 3.3, 2.9, 0.9], [-W / 2 + 4.1, 2.7, 1.2]].forEach(([x, y, h]) => scene.add(bx(0.12, h, 0.1, '#3a3a48', x, y, -D / 2 + 0.32)));
  const bench = new THREE.Group();
  bench.add(bx(3.2, 0.14, 1.1, woodM, 0, 1.0, 0));
  for (const dx of [-1.5, 1.5]) for (const dz of [-0.45, 0.45]) bench.add(bx(0.1, 1.0, 0.1, steel, dx, 0.5, dz));
  bench.add(bx(0.6, 0.4, 0.4, '#c0392b', -0.9, 1.27, 0), bx(0.25, 0.5, 0.25, '#2f333d', 0.6, 1.32, -0.1));
  place(bench, -W / 2 + 3.2, -D / 2 + 1.0, 1.8);

  // shelves of parts along the right wall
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

  // forklift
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

  // robot arm
  const arm = new THREE.Group();
  arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 10), mat('#3a3a48')));
  const seg1 = bx(0.22, 1.3, 0.22, PALETTE.accents.amber, 0, 0.8, 0); seg1.rotation.z = 0.35;
  const seg2 = bx(0.18, 1.0, 0.18, PALETTE.accents.amber, -0.55, 1.6, 0); seg2.rotation.z = 1.2;
  arm.add(seg1, seg2, bx(0.3, 0.12, 0.3, '#3a3a48', -1.0, 1.55, 0));
  arm.position.y = 0.15;
  place(arm, W / 2 - 3.4, D / 2 - 2.0, 1.4);
  fx.arm = arm;

  // oil drums and a pallet stack as clutter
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

  /* ---------- the projects, each on its own kind of stand ---------- */
  const stand = (kind, e) => {
    const g = new THREE.Group();
    let top = 0;
    if (kind === 'pedestal') { // featured: a concrete plinth with a glowing ring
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
    } else { // hanging from a chain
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
    // find a free, irregular spot on the floor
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

    // stencilled name sign on a little post, turned toward the visitor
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
  // starry ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: windowTexture() }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H - 0.31;
  scene.add(ceil);
  // the big telescope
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
    // decorative books, leaving a gap in the middle of each shelf for a glowing one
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
  // reading desk with a lamp in front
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
  scene.add(bx(W - 2, 0.03, 0.9, PALETTE.accents.terracotta, 0, 0.02, beamZ + 0.6)); // the timeline runner

  for (let i = 0; i < slots; i++) {
    const x = (i - (slots - 1) / 2) * 2.4;
    const e = byDate[i];
    const g = new THREE.Group();
    g.position.set(x, 3.3, beamZ);
    g.add(bx(0.03, 1.1, 0.03, frame, 0, 0.75, 0));
    g.add(bx(0.5, 0.08, 0.5, frame, 0, 0.3, 0), bx(0.5, 0.08, 0.5, frame, 0, -0.3, 0));
    for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) g.add(bx(0.05, 0.6, 0.05, frame, dx, 0, dz));
    const lm = e ? glowMat(e.color || PALETTE.glow, 1.8) : mat('#5a5040'); // unlit lanterns wait for future jobs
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

/* ---------- the card book: an original magic book of cards (notes and resources) ----------
   Stepping inside, you float above a magic circle. The giant book opens by itself, and one
   glowing card per notes collection rises out of it and floats in an arc. */
const BOOK_RED = '#9e3b3b', BOOK_GOLD = '#d8b25a', PARCHMENT = '#efe3c4';

function parchmentTexture(title) {
  return canvasTex(160, 208, (g, w, h) => {
    g.fillStyle = PARCHMENT; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    g.lineWidth = 1; g.strokeRect(11, 11, w - 22, h - 22);
    // a sun at the top
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(w / 2, 34, 11, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(Math.round(w / 2 + Math.cos(a) * 16) - 1, Math.round(34 + Math.sin(a) * 16) - 1, 3, 3);
    }
    g.fillStyle = '#6b4a2e';
    g.font = '700 13px "Pixelify Sans", monospace'; g.textAlign = 'center';
    g.fillText(title, w / 2, 66);
    // lines of made-up magic script
    const r = seeded(3);
    for (let line = 0; line < 7; line++) {
      let x = 20;
      const y = 84 + line * 13;
      while (x < w - 22) {
        const gw = 3 + Math.floor(r() * 4);
        g.fillRect(x, y + Math.floor(r() * 3), gw, 2);
        if (r() < 0.5) g.fillRect(x + Math.floor(gw / 2), y - 3, 1, 4);
        x += gw + 2 + Math.floor(r() * 3);
      }
    }
    // a crescent moon at the bottom
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(w / 2, h - 30, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = PARCHMENT;
    g.beginPath(); g.arc(w / 2 + 6, h - 33, 11, 0, Math.PI * 2); g.fill();
  });
}

function trayTexture() {
  return canvasTex(160, 208, (g, w, h) => {
    g.fillStyle = PARCHMENT; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#5a2430'; g.fillRect(36, 30, w - 72, h - 60);   // the velvet slot the cards rose from
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 2; g.strokeRect(36, 30, w - 72, h - 60);
    g.fillStyle = BOOK_GOLD;
    for (const [x, y] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]]) g.fillRect(x - 2, y - 2, 4, 4);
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
    g.beginPath(); g.arc(w / 2, h - 40, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = BOOK_RED;
    g.beginPath(); g.arc(w / 2 + 5, h - 43, 10, 0, Math.PI * 2); g.fill();
  });
}

function cardFace(e) {
  return canvasTex(128, 208, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, e.color || PALETTE.glow); grd.addColorStop(1, '#3b2a3a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 1; g.strokeRect(9, 9, w - 18, h - 18);
    // small star at the top, crescent at the bottom
    g.fillStyle = BOOK_GOLD;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 4 : 9;
      g.lineTo(w / 2 + Math.cos(a) * r, 24 + Math.sin(a) * r);
    }
    g.fill();
    g.font = '44px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(e.icon || '📒', w / 2, 92);
    g.fillStyle = PARCHMENT; g.fillRect(12, h - 58, w - 24, 24);
    g.fillStyle = '#5a2430';
    let size = 15;
    g.font = `700 ${size}px "Pixelify Sans", monospace`;
    while (g.measureText(e.short).width > w - 26 && size > 7) { size--; g.font = `700 ${size}px "Pixelify Sans", monospace`; }
    g.fillText(e.short, w / 2, h - 45);
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(w / 2, h - 13, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2a3a';
    g.beginPath(); g.arc(w / 2 + 3, h - 15, 5.5, 0, Math.PI * 2); g.fill();
  });
}

function cardBack() {
  return canvasTex(96, 160, (g, w, h) => {
    g.fillStyle = BOOK_RED; g.fillRect(0, 0, w, h);
    g.strokeStyle = BOOK_GOLD; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = BOOK_GOLD;
    g.beginPath(); g.arc(w / 2, h / 2, 14, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(Math.round(w / 2 + Math.cos(a) * 21) - 1, Math.round(h / 2 + Math.sin(a) * 21) - 1, 3, 3);
    }
  });
}

function cardbook(scene, entries, items, pickables, fx) {
  scene.background = new THREE.Color('#0b1020');
  const W = 14, D = 12;
  // stars all around and a glowing magic circle under the book
  const N = 500, sp = new Float32Array(N * 3), r0 = seeded(11);
  for (let i = 0; i < N; i++) {
    const a = r0() * Math.PI * 2, b = r0() * Math.PI, rad = 18 + r0() * 10;
    sp.set([Math.cos(a) * Math.sin(b) * rad, Math.cos(b) * rad * 0.6 + 4, Math.sin(a) * Math.sin(b) * rad], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff1d0', size: 0.12 })));
  for (const [rad, op] of [[4.6, 0.55], [5.2, 0.3], [3.6, 0.25]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.05, 4, 96),
      new THREE.MeshBasicMaterial({ color: BOOK_GOLD, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.4;
    scene.add(ring);
    fx.rings.push(ring);
  }
  scene.add(new THREE.HemisphereLight(0xffe8cc, 0x2a1e2a, 1.0));
  const lamp = new THREE.PointLight(0xffd6a0, 40, 30, 1.5);
  lamp.position.set(0, 7, 2);
  scene.add(lamp);

  // the book: right half stays still, left half is hinged at the spine and swings open
  const PW = 3.4, PD = 4.4;
  const coverM = mat(BOOK_RED), goldM = mat(BOOK_GOLD, { metalness: 0.3, roughness: 0.4 }), edgeM = mat('#e3d3ad');
  const pageMats = (top) => [edgeM, edgeM, new THREE.MeshStandardMaterial({ map: top, roughness: 0.9 }), edgeM, edgeM, edgeM];
  const book = new THREE.Group();
  book.position.set(0, 0.2, -0.6);
  scene.add(book);
  const rightPages = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.4, PD), pageMats(trayTexture()));
  rightPages.position.set(PW / 2 + 0.05, 0.25, 0);
  const rightCover = bx(PW + 0.25, 0.1, PD + 0.3, coverM, PW / 2 + 0.1, 0, 0);
  book.add(rightPages, rightCover, bx(0.25, 0.55, PD + 0.3, coverM, 0, 0.2, 0));
  const leftHalf = new THREE.Group(); // pivot on the spine
  leftHalf.position.set(0, 0.45, 0);
  const leftPages = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.4, PD), pageMats(parchmentTexture('Notes & resources')));
  leftPages.position.set(-PW / 2 - 0.05, -0.2, 0);
  const leftCover = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.25, 0.1, PD + 0.3),
    [coverM, coverM, coverM, new THREE.MeshStandardMaterial({ map: coverTexture(), roughness: 0.7 }), coverM, coverM]);
  leftCover.position.set(-PW / 2 - 0.1, -0.45, 0);
  leftHalf.add(leftPages, leftCover);
  for (const z of [-PD / 2 - 0.12, PD / 2 + 0.12]) leftHalf.add(bx(PW + 0.25, 0.12, 0.08, goldM, -PW / 2 - 0.1, -0.45, z));
  book.add(leftHalf);
  for (const z of [-PD / 2 - 0.12, PD / 2 + 0.12]) book.add(bx(PW + 0.25, 0.12, 0.08, goldM, PW / 2 + 0.1, 0, z));
  fx.book = { leftHalf };

  // the cards: one per notes collection, floating in an arc above the book
  const perRow = 7, back = cardBack();
  entries.forEach((e, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, entries.length - row * perRow), k = i % perRow;
    const a = inRow > 1 ? (k / (inRow - 1) - 0.5) * Math.min(1.5, 0.3 * inRow) : 0;
    const x = Math.sin(a) * 4.6, y = 3.0 + row * 2.9 + Math.cos(a) * 0.5, z = -0.8 - row * 0.8 - (1 - Math.cos(a)) * 2;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(0, -a * 0.7, -a * 0.35);
    const faceM = new THREE.MeshStandardMaterial({ map: cardFace(e), emissive: '#ffffff', emissiveMap: cardFace(e), emissiveIntensity: 0.45 });
    faceM.userData.baseEmissive = 0.45;
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.05),
      [goldM, goldM, goldM, goldM, faceM, new THREE.MeshStandardMaterial({ map: back })]);
    g.add(card);
    g.scale.setScalar(0.0001);
    scene.add(g);
    fx.cards.push({ g, base: g.position.clone(), i });
    makeItem(scene, items, pickables, e, g, [faceM], new V3(x, y + 1.65, z), new V3(x, y, z), [1.7, 2.7, 0.4]);
  });
  if (!entries.length) comingSoon(scene, 2.2);
  return { W, D, view: { pos: new V3(0, 6.2, 8.2), target: new V3(0, 1.8, -0.8) } };
}

const ROOMS = { workshop, observatory, library, cardbook, lamphall };

export function createRoom(section, domElement) {
  const scene = new THREE.Scene();
  const items = {}, pickables = [];
  const entries = sortEntries(section.entries);
  const fx = { spinners: [], blinkers: [], swingers: [], arm: null, hook: null, rings: [], cards: [], book: null, t0: null }; // little animations (turntables, lights, robot arm)
  const { W, D, view } = ROOMS[section.room](scene, entries, items, pickables, fx);
  if (innerWidth < 640) { view.pos.z += W * 0.6 + 2; view.pos.y += 1.2; } // narrow screens see less sideways

  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  camera.position.copy(view.pos);
  const controls = new OrbitControls(camera, domElement);
  controls.target.copy(view.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 2.5;
  controls.maxDistance = D + 12;
  controls.minAzimuthAngle = -0.6;
  controls.maxAzimuthAngle = 0.6;
  controls.minPolarAngle = 0.75;
  controls.maxPolarAngle = 1.52;
  controls.enabled = false;
  controls.update();

  return {
    secId: section.id, scene, camera, controls, items, pickables, size: { W, D }, view,
    onEnter() { fx.t0 = null; }, // replay the room's opening animation each visit
    update(t, dt = 0.016) {
      for (const g of fx.spinners) g.rotation.y += dt * 0.35;
      for (const b of fx.blinkers) b.m.emissiveIntensity = Math.sin(t * b.speed + b.phase) > 0.2 ? 1.6 : 0.15;
      if (fx.arm) fx.arm.rotation.y = Math.sin(t * 0.4) * 0.8;
      if (fx.hook) fx.hook.rotation.z = Math.sin(t * 0.9) * 0.15;
      fx.rings.forEach((r, i) => { r.rotation.z += dt * (i % 2 ? -0.12 : 0.08); });
      if (fx.book) { // the book opens by itself, then the cards rise out of it
        if (fx.t0 === null) fx.t0 = t;
        const k = THREE.MathUtils.clamp((t - fx.t0 - 0.5) / 1.6, 0, 1);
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
