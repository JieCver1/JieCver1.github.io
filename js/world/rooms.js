import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { V3, mat, glowMat } from './utils.js';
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
// The workshop is a tech lab: projects stand on turntables on workbenches, grouped by kind
// (one banner per group), surrounded by shelves of parts, a server rack, a robot arm and tools.
const LAB_GROUPS = [
  ['competition', 'Competitions'],
  ['bsc-final', 'BSc final projects'],
  ['course', 'Course projects'],
  ['personal', 'Personal projects']
];

function workshop(scene, entries, items, pickables, fx) {
  const cols = 3, rowGap = 3.7;
  const known = LAB_GROUPS.map((g) => g[0]);
  const rows = [];
  for (const [kind, title] of [...LAB_GROUPS, ['other', 'Other projects']]) {
    const list = entries.filter((e) => (known.includes(e.kind) ? e.kind : 'other') === kind);
    for (let i = 0; i < list.length; i += cols) rows.push({ title: i === 0 ? title : null, list: list.slice(i, i + cols) });
  }
  const W = 15, D = Math.max(10, rows.length * rowGap + 5.5);
  buildShell(scene, W, D);

  const metal = mat('#8d96a8', { roughness: 0.45, metalness: 0.3 });
  const darkMetal = mat('#3a3a48', { roughness: 0.5, metalness: 0.3 });
  const rnd = seeded(42);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  /* ---------- the lab around the benches ---------- */
  // hanging biplane and tool wall
  const { group: plane } = makeBiplane();
  plane.scale.setScalar(1.3); plane.position.set(3.2, 4.9, -D / 2 + 2.0); plane.rotation.y = 2.6;
  scene.add(plane);
  scene.add(bx(4.2, 1.8, 0.08, '#8a6a4a', -3.2, 2.9, -D / 2 + 0.2));
  [[-4.6, 3.3, 0.8], [-3.8, 3.1, 1.1], [-2.9, 3.2, 0.9], [-2.0, 3.0, 1.2]].forEach(([x, y, h]) => scene.add(bx(0.12, h, 0.1, darkMetal, x, y, -D / 2 + 0.28)));
  scene.add(bx(0.5, 0.08, 0.08, PALETTE.accents.terracotta, -1.5, 3.4, -D / 2 + 0.28), bx(0.35, 0.35, 0.1, PALETTE.accents.amber, -1.5, 2.6, -D / 2 + 0.28));

  // server rack with blinking lights (back wall, right of centre)
  const rack = new THREE.Group();
  rack.add(bx(1.3, 3.2, 0.9, darkMetal, 0, 1.6, 0));
  for (let r = 0; r < 7; r++) {
    rack.add(bx(1.1, 0.32, 0.05, '#23232e', 0, 0.45 + r * 0.4, 0.46));
    for (let l = 0; l < 3; l++) {
      const m = glowMat(pick([PALETTE.accents.sage, PALETTE.glow, PALETTE.accents.sky]), 1.6);
      rack.add(bx(0.07, 0.07, 0.03, m, 0.35 + l * 0.12, 0.45 + r * 0.4, 0.49));
      fx.blinkers.push({ m, phase: rnd() * 10, speed: 1 + rnd() * 3 });
    }
  }
  rack.position.set(0.6, 0, -D / 2 + 0.65);
  scene.add(rack);

  // shelving racks full of parts along the walls (left wall only in front of the window)
  const binCols = [PALETTE.accents.sky, PALETTE.accents.peach, PALETTE.accents.sage, PALETTE.accents.amber, PALETTE.accents.mint, '#9aa3b8'];
  const shelfUnit = (x, z, faceRight) => {
    const g = new THREE.Group();
    for (const dz of [-1.0, 1.0]) for (const dx of [-0.35, 0.35]) g.add(bx(0.06, 3.6, 0.06, darkMetal, dx, 1.8, dz));
    for (const y of [0.4, 1.3, 2.2, 3.1]) {
      g.add(bx(0.8, 0.05, 2.1, metal, 0, y, 0));
      let zz = -0.9;
      while (zz < 0.85) {
        const kind = rnd();
        if (kind < 0.55) { // parts bin
          const w = 0.35 + rnd() * 0.2;
          g.add(bx(0.55, 0.3, w, pick(binCols), 0, y + 0.18, zz + w / 2));
          zz += w + 0.06;
        } else if (kind < 0.75) { // cable spool
          const spool = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.08, 6, 10), mat(pick(binCols)));
          spool.position.set(0, y + 0.27, zz + 0.2); spool.rotation.y = Math.PI / 2;
          g.add(spool);
          zz += 0.5;
        } else { // small electronics box with a status light
          g.add(bx(0.5, 0.22, 0.4, '#2f2b45', 0, y + 0.14, zz + 0.2));
          const m = glowMat(pick([PALETTE.accents.sage, PALETTE.glow]), 1.4);
          g.add(bx(0.03, 0.05, 0.05, m, faceRight ? 0.26 : -0.26, y + 0.16, zz + 0.3));
          fx.blinkers.push({ m, phase: rnd() * 10, speed: 0.5 + rnd() });
          zz += 0.48;
        }
      }
    }
    g.position.set(x, 0, z);
    scene.add(g);
  };
  for (let z = -D / 2 + 1.6; z < D / 2 - 1.5; z += 2.4) shelfUnit(W / 2 - 0.65, z, false);
  for (let z = -D / 4 + 2.2; z < D / 2 - 1.5; z += 2.4) shelfUnit(-W / 2 + 0.65, z, true);

  // robot arm and crates near the front
  const arm = new THREE.Group();
  arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 10), darkMetal));
  const seg1 = bx(0.22, 1.3, 0.22, PALETTE.accents.amber, 0, 0.8, 0); seg1.rotation.z = 0.35;
  const seg2 = bx(0.18, 1.0, 0.18, PALETTE.accents.amber, -0.55, 1.6, 0); seg2.rotation.z = 1.2;
  const grip = bx(0.3, 0.12, 0.3, darkMetal, -1.0, 1.55, 0);
  arm.add(seg1, seg2, grip);
  arm.position.set(-W / 2 + 2.2, 0.15, D / 2 - 1.6);
  scene.add(arm);
  fx.arm = arm;
  scene.add(bx(0.9, 0.7, 0.9, PALETTE.wood, W / 2 - 2.0, 0.35, D / 2 - 1.2), bx(0.7, 0.55, 0.7, '#9a6c43', W / 2 - 2.05, 0.98, D / 2 - 1.25));

  /* ---------- benches with the projects ---------- */
  const legM = darkMetal, topM = metal;
  rows.forEach((row, r) => {
    const z = -D / 2 + 3.4 + r * rowGap;
    if (row.title) { // banner above the first row of each group
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.55),
        new THREE.MeshBasicMaterial({ map: textTexture(row.title, { w: 320, h: 42, bg: '#2f2b45', fg: '#f5c87a', size: 24 }) }));
      banner.position.set(0, 4.35, z - 0.9);
      scene.add(banner, bx(0.02, 1.0, 0.02, darkMetal, -1.9, 5.0, z - 0.9), bx(0.02, 1.0, 0.02, darkMetal, 1.9, 5.0, z - 0.9));
    }
    // a work lamp above each row
    scene.add(bx(0.03, 1.3, 0.03, darkMetal, 0, 5.25, z), bx(1.6, 0.12, 0.35, glowMat(PALETTE.glow, 1.6), 0, 4.55, z));

    row.list.forEach((e, c) => {
      const x = (c - (row.list.length - 1) / 2) * 4.0;
      // workbench with a lower shelf and a toolbox
      scene.add(bx(3.0, 0.12, 1.6, topM, x, 1.0, z));
      for (const dx of [-1.38, 1.38]) for (const dz of [-0.7, 0.7]) scene.add(bx(0.1, 1.0, 0.1, legM, x + dx, 0.5, z + dz));
      scene.add(bx(2.8, 0.06, 1.4, topM, x, 0.32, z), bx(0.7, 0.35, 0.4, pick(binCols), x + 0.7, 0.53, z - 0.1));
      // monitor showing the project's colour
      const screenM = glowMat(e.color || PALETTE.glow, 0.9);
      screenM.userData.baseEmissive = 0.9;
      scene.add(bx(0.06, 0.35, 0.06, darkMetal, x - 1.0, 1.23, z - 0.45), bx(0.8, 0.52, 0.06, darkMetal, x - 1.0, 1.6, z - 0.5));
      scene.add(bx(0.7, 0.42, 0.02, screenM, x - 1.0, 1.6, z - 0.46));
      // turntable with the project model
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.1, 18), darkMetal);
      table.position.set(x + 0.35, 1.11, z);
      scene.add(table);
      const m = makeModel(e.shape || 'hut', e.color);
      const s = (e.featured ? 1.45 : 1.25) / m.size;
      m.group.scale.setScalar(s);
      m.group.position.set(x + 0.35, 1.16, z);
      scene.add(m.group);
      fx.spinners.push(m.group);
      // name plate on the front edge
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.26),
        new THREE.MeshBasicMaterial({ map: textTexture(e.short, { w: 256, h: 42, bg: '#2f2b45', fg: e.color || '#f5c87a', size: 22 }) }));
      plate.position.set(x, 0.9, z + 0.81);
      scene.add(plate);
      const h = Math.min(m.height * s, 3.2);
      makeItem(scene, items, pickables, e, m.group, [...m.mats, screenM], new V3(x + 0.35, 1.16 + h + 0.35, z), new V3(x + 0.35, 1.16 + h * 0.5, z), [2.8, h + 0.6, 1.6]);
    });
  });
  if (!entries.length) comingSoon(scene, 0);
  return { W, D, view: { pos: new V3(0, 4.6, D / 2 + 6.5), target: new V3(0, 1.5, -D * 0.1) } };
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

const ROOMS = { workshop, observatory, library, lamphall };

export function createRoom(section, domElement) {
  const scene = new THREE.Scene();
  const items = {}, pickables = [];
  const entries = sortEntries(section.entries);
  const fx = { spinners: [], blinkers: [], arm: null }; // little animations (turntables, lights, robot arm)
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
    update(t, dt = 0.016) {
      for (const g of fx.spinners) g.rotation.y += dt * 0.35;
      for (const b of fx.blinkers) b.m.emissiveIntensity = Math.sin(t * b.speed + b.phase) > 0.2 ? 1.6 : 0.15;
      if (fx.arm) fx.arm.rotation.y = Math.sin(t * 0.4) * 0.8;
      for (const id in items) {
        const it = items[id];
        if (section.room === 'lamphall') it.group.rotation.z = Math.sin(t * 1.3 + it.anchor.x) * 0.05;
      }
    }
  };
}
