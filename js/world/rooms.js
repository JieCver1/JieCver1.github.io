import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { V3, mat, glowMat, easeInOut, easeOutBack } from './utils.js';
import { PALETTE, ACCENT_LIST } from './palette.js';
import { makeModel } from './buildings.js';
import { sortEntries } from './miniPlanet.js';

/* =====================================================================
   INTERIORS — what you see when you step inside a landmark.
   Each room is its own small scene with its own camera. Items sit on a
   grid (tables, shelves, wall charts, lanterns); the room grows deeper or
   wider when more items are added.

     atelier     → projects as watercolours in a cosy hobbit-hole painting studio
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

/* ===== the aviator's atelier: every project becomes a watercolour ===== */

const hexRGB = (hex) => { const h = (hex || '#f5c87a').replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
const shade = ([r, g, b], k) => [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

function texFromCanvas(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// a wobbly rounded rectangle: where a wash of paint stops short of the paper's edge
function wobblyRect(w, h, inset, rad, r, amp) {
  const pts = [], path = new Path2D();
  const wob = (k) => Math.sin(k * 0.05) * amp + Math.sin(k * 0.17 + 2) * amp * 0.6 + (r() - 0.5) * amp;
  const side4 = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(2, Math.ceil(len / 10)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let i = 0; i < steps; i++) { const t = i / steps, o = wob(pts.length * 10); pts.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]); }
  };
  const arc4 = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * Math.PI / 2; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
  const L = inset, T = inset, Rr = w - inset, B = h - inset;
  side4(L + rad, T, Rr - rad, T); arc4(Rr - rad, T + rad, -Math.PI / 2);
  side4(Rr, T + rad, Rr, B - rad); arc4(Rr - rad, B - rad, 0);
  side4(Rr - rad, B, L + rad, B); arc4(L + rad, B - rad, Math.PI / 2);
  side4(L, B - rad, L, T + rad); arc4(L + rad, T + rad, Math.PI);
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

// Render a project's 3D model once, off screen, from a 3/4 view, and return it as a 2D canvas.
function snapshotModel(renderer, e, px) {
  const m = cozyModel(e);
  const sc = new THREE.Scene();
  sc.add(m.group, new THREE.HemisphereLight(0xfff6e8, 0x6b5a48, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.0); sun.position.set(4, 7, 6); sc.add(sun);
  const sph = new THREE.Box3().setFromObject(m.group).getBoundingSphere(new THREE.Sphere());
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  cam.position.copy(sph.center).addScaledVector(new V3(0.62, 0.42, 0.85).normalize(), sph.radius / Math.sin(THREE.MathUtils.degToRad(14)));
  cam.lookAt(sph.center);
  const big = px * 2; // render at double size, then scale down = smooth edges
  const rt = new THREE.WebGLRenderTarget(big, big);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha(), prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
  const buf = new Uint8Array(big * big * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, big, big, buf);
  renderer.setRenderTarget(prevRT); renderer.setClearColor(prevColor, prevAlpha);
  rt.dispose();
  const raw = document.createElement('canvas'); raw.width = raw.height = big;
  const rg = raw.getContext('2d'), img = rg.createImageData(big, big);
  for (let y = 0; y < big; y++) { // GL rows run bottom-up; colours are posterized a little so they read as flat paint
    const src = (big - 1 - y) * big * 4, dst = y * big * 4;
    for (let x = 0; x < big * 4; x++) {
      const v = buf[src + x];
      img.data[dst + x] = (x & 3) === 3 ? v : Math.min(255, Math.round(v / 28) * 28 + 12);
    }
  }
  rg.putImageData(img, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = px;
  c.getContext('2d').drawImage(raw, 0, 0, px, px);
  return c;
}

// The project models, made cosy: the cool ivory, grey and slate blocks become cream plaster,
// warm wood and dark walnut, so they look like hand-made maquettes in the studio.
const COZY = { f3efe6: '#f3e2c2', '9aa3b8': '#a9784b', '2f2b45': '#5c402c', d7dbe3: '#d4ae6c', '4a4a52': '#6b4a2f' };
function cozyModel(e) {
  const m = makeModel(e.shape || 'hut', e.color);
  for (const mt of m.mats) { const c = COZY[mt.color.getHexString()]; if (c) mt.color.set(c); }
  return m;
}

// A watercolour of one project, painted like a Ghibli landscape: a soft blue sky with big
// cumulus clouds, rolling green hills, and the project's model standing on the near hill,
// with a pencil outline, a few splatters and its name lettered underneath.
// oval: composed for an oval frame, so everything stays inside the frame's ellipse.
function paintProject(e, snap, w, h, seed, { oval = false } = {}) {
  const r = seeded(31 + seed * 57);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const k = w / 512, col = hexRGB(e.color), deep = shade(col, 0.62);

  g.fillStyle = '#f6efe0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600 * k * k; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,70,40,.05)' : 'rgba(255,255,255,.35)'; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }

  // the painted area: a wobbly-edged sheet (paper left at the bottom for the name), or an oval
  const box = oval ? { x0: w * 0.09, y0: h * 0.08, x1: w * 0.91, y1: h * 0.82 } : { x0: w * 0.07, y0: w * 0.07, x1: w * 0.93, y1: h * 0.82 - w * 0.07 };
  const FW = box.x1 - box.x0, FH = box.y1 - box.y0;
  g.save();
  if (oval) { const p = new Path2D(); p.ellipse(w / 2, (box.y0 + box.y1) / 2, FW / 2, FH / 2, 0, 0, Math.PI * 2); g.clip(p); }
  else { g.clip(wobblyRect(w, box.y1 + w * 0.07, w * 0.07, w * 0.07, r, 5 * k)); }

  const sky = g.createLinearGradient(0, box.y0, 0, box.y0 + FH * 0.66);
  sky.addColorStop(0, 'rgba(122,176,220,.62)'); sky.addColorStop(0.65, 'rgba(196,226,240,.45)'); sky.addColorStop(1, 'rgba(250,230,196,.35)');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // big soft cumulus clouds: a blue-grey underside first, then the white tops
  for (let i = 0; i < 3; i++) {
    const cx = box.x0 + FW * (0.18 + i * 0.32 + (r() - 0.5) * 0.12), cy = box.y0 + FH * (0.13 + r() * 0.16), s = FW * (0.08 + r() * 0.05);
    const puffs = [];
    for (let j = 0; j < 7; j++) puffs.push([cx + (r() - 0.5) * 3.2 * s, cy + (r() - 0.7) * 1.1 * s, s * (0.55 + r() * 0.45)]);
    g.fillStyle = 'rgba(140,165,205,.28)';
    for (const [x, y, rr] of puffs) { g.beginPath(); g.arc(x, y + s * 0.25, rr, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.82)';
    for (const [x, y, rr] of puffs) { g.beginPath(); g.arc(x, y, rr * 0.92, 0, Math.PI * 2); g.fill(); }
  }
  // far blue-green hills, then the near grassy hill the model stands on
  const hill = (base, amp, f, ph, fill) => {
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6 * k) g.lineTo(x, base + Math.sin(x / w * Math.PI * f + ph) * amp + Math.sin(x / w * 17 + ph) * amp * 0.15);
    g.lineTo(w, h); g.closePath(); g.fillStyle = fill; g.fill();
  };
  hill(box.y0 + FH * 0.6, FH * 0.035, 2.2, r() * 6, 'rgba(112,152,150,.5)');
  const nearTop = box.y0 + FH * 0.7;
  const grassG = g.createLinearGradient(0, nearTop - FH * 0.04, 0, box.y1);
  grassG.addColorStop(0, 'rgba(138,182,96,.85)'); grassG.addColorStop(1, 'rgba(96,142,78,.85)');
  hill(nearTop, FH * 0.025, 1.3, r() * 6, grassG);
  for (let i = 0; i < 70; i++) { // grass strokes and tiny flowers
    const x = box.x0 + r() * FW, y = nearTop + FH * 0.03 + r() * FH * 0.27;
    g.strokeStyle = 'rgba(70,110,55,.35)'; g.lineWidth = 1.2 * k;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4 * k, y - (4 + r() * 6) * k); g.stroke();
    if (i % 3 === 0) { g.fillStyle = ['rgba(255,255,255,.8)', 'rgba(247,215,116,.85)', 'rgba(240,163,181,.85)'][i % 9 / 3 | 0]; g.beginPath(); g.arc(x + 3 * k, y - 2 * k, 2.2 * k, 0, Math.PI * 2); g.fill(); }
  }
  const mx = w / 2, my = nearTop - FH * 0.2;
  for (let i = 0; i < 3; i++) { // a soft glow of the project's colour around the model
    const b = g.createRadialGradient(mx, my, 0, mx, my, FW * (0.3 + r() * 0.12));
    b.addColorStop(0, rgba(col, 0.16)); b.addColorStop(1, rgba(col, 0));
    g.fillStyle = b; g.fillRect(0, 0, w, h);
  }
  g.fillStyle = 'rgba(52,74,38,.28)'; // the model's shadow on the grass
  g.beginPath(); g.ellipse(mx, nearTop + FH * 0.06, FW * 0.3, FH * 0.035, 0, 0, Math.PI * 2); g.fill();
  g.restore();

  // the model: a dark offset silhouette first (the pencil line), then the painted model
  const S = FW * (oval ? 0.72 : 0.78), x0 = (w - S) / 2, y0 = nearTop + FH * 0.07 - S * 0.8;
  const sil = document.createElement('canvas'); sil.width = sil.height = snap.width;
  const sg = sil.getContext('2d');
  sg.drawImage(snap, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgb(58,44,32)'; sg.fillRect(0, 0, sil.width, sil.height);
  g.globalAlpha = 0.5;
  for (const [dx, dy] of [[-1.6, 0], [1.6, 0.4], [0, -1.6], [0.4, 1.8]]) g.drawImage(sil, x0 + dx * k, y0 + dy * k, S, S);
  g.globalAlpha = 0.93;
  g.drawImage(snap, x0, y0, S, S);
  g.globalAlpha = 1;
  for (let i = 0; i < 900 * k * k; i++) { g.fillStyle = 'rgba(255,250,236,.12)'; g.fillRect(x0 + r() * S, y0 + r() * S, 2 * k, 2 * k); }

  for (let i = 0; i < 22; i++) { // splatters
    const sx = box.x0 + r() * FW, sy = box.y0 + r() * FH, sr = (0.8 + r() * r() * 4) * k;
    g.fillStyle = rgba(r() < 0.7 ? col : deep, 0.3 + r() * 0.3);
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }

  // the name, lettered by hand, with a brush stroke under it, and a tiny signature
  const fs = Math.round(w * (oval ? 0.06 : 0.068)), ty = oval ? h * 0.895 : h * 0.915, maxW = w * (oval ? 0.56 : 0.84);
  g.font = `italic 600 ${fs}px Georgia, "Times New Roman", serif`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const label = e.short || e.title, tw = Math.min(maxW, g.measureText(label).width);
  g.strokeStyle = rgba(col, 0.55); g.lineWidth = fs * 0.22; g.lineCap = 'round';
  g.beginPath(); g.moveTo(w / 2 - tw / 2 - 6 * k, ty + fs * 0.25); g.quadraticCurveTo(w / 2, ty + fs * 0.5, w / 2 + tw / 2 + 6 * k, ty + fs * 0.18); g.stroke();
  g.fillStyle = '#3f3328';
  g.fillText(label, w / 2, ty, maxW);
  g.font = `italic ${Math.round(fs * 0.5)}px Georgia, serif`; g.textAlign = 'right';
  g.fillStyle = 'rgba(40,52,30,.6)';
  g.fillText('J.C.', oval ? w * 0.7 : box.x1 - 8 * k, oval ? box.y1 - FH * 0.1 : box.y1 - 8 * k);
  return c;
}

// soft warm plaster with faint stains; tiles when repeated
function plasterTexture(rx = 1, ry = 1) {
  const r = seeded(77);
  const t = hdTex(512, 256, (g, w, h) => {
    g.fillStyle = '#eddcbc'; g.fillRect(0, 0, w, h);
    const tints = ['#e8b27c', '#d9c08a', '#c9a37a', '#f0c98a'];
    for (let i = 0; i < 22; i++) {
      const x = r() * w, y = r() * h, rad = 30 + r() * 120, cc = hexRGB(tints[i % tints.length]);
      for (const ox of [-w, 0, w]) { // drawn three times so the texture tiles without seams
        const b = g.createRadialGradient(x + ox, y, 0, x + ox, y, rad);
        b.addColorStop(0, rgba(cc, 0.07 + r() * 0.05)); b.addColorStop(1, rgba(cc, 0));
        g.fillStyle = b; g.fillRect(0, 0, w, h);
      }
    }
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,60,.06)' : 'rgba(255,255,255,.18)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

// rounded fieldstones in warm greys, for the fireplace
function stoneTexture() {
  const r = seeded(21);
  return hdTex(256, 512, (g, w, h) => {
    g.fillStyle = '#5b4f45'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h;) {
      const rh = 26 + r() * 18;
      for (let x = -r() * 30; x < w;) {
        const rw = 34 + r() * 40, v = 140 + r() * 55;
        g.fillStyle = `rgb(${v + 12},${v},${v - 20})`;
        g.beginPath(); g.roundRect(x + 2, y + 2, rw - 4, rh - 4, 9); g.fill();
        g.fillStyle = 'rgba(255,255,255,.09)';
        g.beginPath(); g.roundRect(x + 5, y + 4, rw - 12, (rh - 4) * 0.4, 6); g.fill();
        x += rw;
      }
      y += rh;
    }
  });
}

// a round braided rug in warm, faded colours
function rugTexture() {
  const r = seeded(9);
  return hdTex(512, 512, (g, w, h) => {
    const cols = ['#b5653a', '#d9a55a', '#8c9a68', '#e6d2a8', '#c98a6a', '#7a4b35', '#e3c08a'];
    const N = 20, band = (w / 2) / N;
    for (let i = 0; i < N; i++) {
      g.fillStyle = cols[(i * 3 + (i >> 2)) % cols.length];
      g.beginPath(); g.arc(w / 2, h / 2, w / 2 - i * band, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < N; i++) { // the braid: little slanted stitches along every ring
      const rad = w / 2 - (i + 0.5) * band, n = Math.max(6, Math.floor(rad * 0.45));
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2;
        g.save(); g.translate(w / 2 + Math.cos(a) * rad, h / 2 + Math.sin(a) * rad); g.rotate(a + 0.7);
        g.fillStyle = 'rgba(40,20,10,.16)'; g.fillRect(-4, -1, 8, 2); g.restore();
      }
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(255,240,210,.07)'; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}

// the night outside a round window: deep blue, stars, a warm horizon, dark hills
function roundSkyTexture(seed, moon) {
  const r = seeded(seed);
  return hdTex(256, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0d1630'); grd.addColorStop(0.62, '#2b3f6a'); grd.addColorStop(0.9, '#d99a64');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.25 ? '#ffe6b0' : '#ffffff'; g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.6), r() < 0.15 ? 2 : 1, r() < 0.15 ? 2 : 1); }
    if (moon) {
      g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(w * 0.66, h * 0.28, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#121c3a'; g.beginPath(); g.arc(w * 0.66 + 11, h * 0.28 - 7, 20, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#1f3326'; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h * 0.8 + Math.sin(x / w * 5 + seed) * 10);
    g.lineTo(w, h); g.fill();
  });
}

/* ---------- cosy furniture and props ---------- */

function pottedPlant(seed, { tall = false } = {}) {
  const g = new THREE.Group(), r = seeded(seed);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 10), mat('#c46f4a'));
  pot.position.y = 0.21;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.07, 10), mat('#b5603e'));
  rim.position.y = 0.42;
  g.add(pot, rim);
  const y0 = tall ? 1.1 : 0.55;
  if (tall) g.add(bx(0.06, 1.2, 0.06, PALETTE.woodDark, 0, 0.9, 0));
  for (let i = 0; i < (tall ? 9 : 6); i++) {
    const s = 0.2 + r() * 0.16;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), mat(['#5f9a52', '#79b061', '#4e8746'][i % 3]));
    b.position.set((r() - 0.5) * (tall ? 0.8 : 0.45), y0 + r() * (tall ? 1.0 : 0.45), (r() - 0.5) * (tall ? 0.8 : 0.45));
    g.add(b);
  }
  return g;
}

// a pot hanging from the vault on a cord, with vines trailing down
function hangingPlant(len, seed) {
  const g = new THREE.Group(), r = seeded(seed);
  g.add(bx(0.015, len, 0.015, '#6b4a2f', 0, -len / 2, 0));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.26, 10), mat('#c46f4a'));
  pot.position.y = -len - 0.13;
  g.add(pot);
  const leaf = [mat('#5f9a52'), mat('#79b061')];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 + r() * 0.06, 0), leaf[i % 2]);
    b.position.set((r() - 0.5) * 0.3, -len + 0.02, (r() - 0.5) * 0.3);
    g.add(b);
  }
  for (let v = 0; v < 5; v++) { // trailing vines
    const a = (v / 5) * Math.PI * 2 + r(), n = 3 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), leaf[(v + j) % 2]);
      b.position.set(Math.cos(a) * (0.2 + j * 0.02), -len - 0.15 - j * 0.14, Math.sin(a) * (0.2 + j * 0.02));
      g.add(b);
    }
  }
  return g;
}

function bookshelf(w, h, seed) {
  const g = new THREE.Group(), wd = mat(PALETTE.woodDark), r = seeded(seed);
  g.add(bx(w, h, 0.05, wd, 0, h / 2, -0.2), bx(0.07, h, 0.45, wd, -w / 2, h / 2, 0), bx(0.07, h, 0.45, wd, w / 2, h / 2, 0));
  const levels = 4, gap = (h - 0.1) / levels;
  const bookCols = ['#9e3b3b', '#3f5f7a', '#c9a66b', '#5f7a4a', '#7a4b6b', '#d98c5f', '#e6d2a8', '#86b6d6'].map((c) => mat(c));
  for (let i = 0; i <= levels; i++) g.add(bx(w, 0.06, 0.45, wd, 0, 0.05 + i * gap, 0));
  for (let i = 0; i < levels; i++) {
    let x = -w / 2 + 0.08;
    while (x < w / 2 - 0.2) {
      const bw = 0.07 + r() * 0.07, bh = gap * (0.55 + r() * 0.3);
      const b = bx(bw, bh, 0.3, bookCols[Math.floor(r() * bookCols.length)], x + bw / 2, 0.08 + i * gap + bh / 2, 0.02);
      if (r() < 0.08) { b.rotation.z = -0.3; x += 0.06; }
      g.add(b);
      x += bw + 0.01;
      if (r() < 0.1) x += 0.2; // a gap here and there
    }
  }
  return g;
}

function armchair(color) {
  const g = new THREE.Group(), fab = mat(color, { roughness: 1 }), wd = mat(PALETTE.woodDark);
  g.add(bx(1.3, 0.45, 1.1, fab, 0, 0.42, 0));
  g.add(bx(1.0, 0.16, 0.9, mat('#d9925e', { roughness: 1 }), 0, 0.72, 0.06)); // seat cushion
  g.add(bx(1.3, 1.0, 0.3, fab, 0, 1.05, -0.45));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.3, 16), fab);
  top.rotation.x = Math.PI / 2; top.position.set(0, 1.5, -0.45);
  g.add(top);
  for (const s of [-1, 1]) {
    g.add(bx(0.22, 0.42, 1.0, fab, s * 0.6, 0.85, 0.05));
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 10), fab);
    arm.rotation.x = Math.PI / 2; arm.position.set(s * 0.6, 1.06, 0.05);
    g.add(arm);
    for (const z of [-0.45, 0.45]) g.add(bx(0.1, 0.2, 0.1, wd, s * 0.55, 0.1, z));
  }
  // a knitted blanket thrown over the arm
  const knit = mat('#8c9a68', { roughness: 1 });
  const b1 = bx(0.4, 0.04, 0.8, knit, 0.55, 1.2, 0.1);
  const b2 = bx(0.55, 0.04, 0.8, knit, 0.82, 0.92, 0.1); b2.rotation.z = -1.25;
  g.add(b1, b2);
  return g;
}

// a black cat curled up asleep (it breathes)
function sleepingCat(fx) {
  const g = new THREE.Group(), fur = mat('#2a2530', { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), fur);
  body.scale.set(1.15, 0.6, 0.95); body.position.y = 0.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), fur);
  head.position.set(0.25, 0.16, 0.13);
  g.add(body, head);
  for (const [x, z, rz] of [[0.2, 0.07, 0.3], [0.31, 0.17, -0.2]]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 4), fur);
    ear.position.set(x, 0.3, z); ear.rotation.z = rz;
    g.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 5, 14, Math.PI * 0.9), fur);
  tail.rotation.set(-Math.PI / 2, 0, 0.6); tail.position.y = 0.06;
  g.add(tail);
  fx.breathers.push(body);
  return g;
}

function paletteTable() {
  const wood = mat('#7a5232'), table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 16), wood); top.position.y = 0.78;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.76, 8), wood); leg.position.y = 0.38;
  const palette = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 18), mat('#d9c29a'));
  palette.scale.z = 0.72; palette.position.y = 0.83;
  table.add(top, leg, palette);
  ACCENT_LIST.slice(0, 6).forEach((c, i) => {
    const dab = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), mat(c));
    const pa = -2.4 + i * 0.5; dab.position.set(Math.cos(pa) * 0.3, 0.85, Math.sin(pa) * 0.2);
    table.add(dab);
  });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), mat('#9fb8c4', { transparent: true, opacity: 0.8 }));
  jar.position.set(0.35, 0.93, -0.25);
  table.add(jar);
  for (let b = 0; b < 3; b++) {
    const brush = bx(0.025, 0.42, 0.025, mat('#c9a46a'), 0.35 + (b - 1) * 0.03, 1.12, -0.25);
    brush.rotation.z = (b - 1) * 0.2;
    table.add(brush, bx(0.04, 0.06, 0.04, mat(ACCENT_LIST[b + 2]), 0.35 + (b - 1) * 0.08, 1.33, -0.25));
  }
  return table;
}

// a little round side table with a teapot and a cup
function teaTable() {
  const g = new THREE.Group(), wood = mat('#7a5232'), china = mat('#efe6d6'), blue = mat('#6f93b5');
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14), wood); top.position.y = 0.62;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.6, 8), wood); leg.position.y = 0.3;
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), china); pot.scale.y = 0.85; pot.position.set(-0.08, 0.75, 0);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), blue); lid.position.set(-0.08, 0.87, 0);
  const spout = bx(0.12, 0.03, 0.03, china, 0.08, 0.78, 0); spout.rotation.z = 0.6;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 10), blue); cup.position.set(0.17, 0.69, 0.12);
  g.add(top, leg, pot, lid, spout, cup);
  return g;
}

/* ---------- the room itself ---------- */

// The inside of the hobbit hole: a long room under a low plaster vault on curved timber ribs,
// warm planks and wood panelling, a stone fireplace on the back wall between two round windows,
// fairy lights strung along the walls and two paper lanterns overhead. Returns the rib positions.
function burrowShell(scene, fx, W, D, HW, VH, zc) {
  scene.background = new THREE.Color('#140d08');
  const r = seeded(4), zb = -D / 2;
  const tones = [mat('#9b6b43'), mat('#8f6140'), mat('#a57650')];
  const PW = 0.62;
  for (let x = -W / 2; x < W / 2 - 0.01; x += PW) {
    const p = bx(PW - 0.03, 0.2, D, tones[Math.floor(r() * 3)], x + PW / 2, -0.1, 0);
    p.receiveShadow = true;
    scene.add(p);
  }
  for (let i = 0; i < 18; i++) { // a painter lives here: a few drops of paint on the floor
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.03 + r() * r() * 0.1, 7), mat(ACCENT_LIST[i % ACCENT_LIST.length]));
    d.rotation.x = -Math.PI / 2; d.position.set((r() - 0.5) * (W - 1), 0.004, (r() - 0.5) * (D - 1));
    scene.add(d);
  }

  // plaster walls, the back wall shaped like the vault, and the vault itself
  const sideM = new THREE.MeshStandardMaterial({ map: plasterTexture(D / 8, HW / 4), roughness: 0.95 });
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(D, HW), sideM);
    side.rotation.y = -s * Math.PI / 2; side.position.set(s * W / 2, HW / 2, 0);
    scene.add(side);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, HW);
  shape.absellipse(0, HW, W / 2, VH, 0, Math.PI, false);
  shape.lineTo(-W / 2, 0);
  const bg = new THREE.ShapeGeometry(shape, 32), uv = bg.attributes.uv, bp = bg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (bp.getX(i) + W / 2) / W, bp.getY(i) / (HW + VH));
  const back = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: plasterTexture(W / 8, (HW + VH) / 4), roughness: 0.95 }));
  back.position.z = zb;
  scene.add(back);
  const vg = new THREE.CylinderGeometry(W / 2, W / 2, D, 36, 1, true, Math.PI / 2, Math.PI);
  vg.rotateX(Math.PI / 2);
  const vault = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ map: plasterTexture(3, D / 8), roughness: 0.95, side: THREE.BackSide }));
  vault.scale.y = VH / (W / 2); vault.position.y = HW;
  scene.add(vault);
  const vaultY = (x) => HW + VH * Math.sqrt(Math.max(0, 1 - (x / (W / 2)) ** 2));

  // wood panelling low on the walls
  const panel = mat('#8a5c38'), rail = mat(PALETTE.woodDark), beam = mat('#6b4a2f');
  scene.add(bx(W, 0.95, 0.05, panel, 0, 0.475, zb + 0.03), bx(W, 0.07, 0.1, rail, 0, 0.98, zb + 0.05));
  for (let x = -W / 2 + 0.75; x < W / 2; x += 0.75) scene.add(bx(0.04, 0.9, 0.07, rail, x, 0.45, zb + 0.05));
  for (const s of [-1, 1]) {
    scene.add(bx(0.05, 0.95, D, panel, s * (W / 2 - 0.03), 0.475, 0), bx(0.1, 0.07, D, rail, s * (W / 2 - 0.05), 0.98, 0));
    for (let z = -D / 2 + 0.75; z < D / 2; z += 0.75) scene.add(bx(0.07, 0.9, 0.04, rail, s * (W / 2 - 0.05), 0.45, z));
  }

  // curved timber ribs on posts, wall plates and a ridge beam
  const ribZ = [];
  for (let z = -D / 2 + 0.15; z < D / 2 - 1; z += 3) ribZ.push(z);
  ribZ.push(D / 2 - 0.15);
  for (const z of ribZ) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(W / 2 - 0.1, 0.14, 5, 32, Math.PI), beam);
    rib.scale.y = VH / (W / 2); rib.position.set(0, HW, z);
    scene.add(rib);
    for (const s of [-1, 1]) scene.add(bx(0.28, HW, 0.28, beam, s * (W / 2 - 0.14), HW / 2, z));
  }
  for (const s of [-1, 1]) scene.add(bx(0.3, 0.26, D, beam, s * (W / 2 - 0.15), HW, 0));
  scene.add(bx(0.34, 0.22, D, beam, 0, HW + VH - 0.12, 0));

  // the fireplace: a stone chimney breast, an arched hearth with a crackling fire, a mantel
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.95 });
  const breastH = vaultY(1.35);
  scene.add(bx(2.7, breastH, 0.75, stoneM, 0, breastH / 2, zb + 0.375));
  const zf = zb + 0.76, dark = mat('#1b120c', { roughness: 1 }), stoneTrim = mat('#8f8473');
  scene.add(bx(1.5, 1.08, 0.02, dark, 0, 0.6, zf));
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16, 0, Math.PI), dark);
  arch.position.set(0, 1.14, zf + 0.001);
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.09, 5, 16, Math.PI), stoneTrim);
  archRing.position.set(0, 1.14, zf + 0.02);
  scene.add(arch, archRing, bx(0.18, 1.14, 0.12, stoneTrim, -0.83, 0.57, zf + 0.02), bx(0.18, 1.14, 0.12, stoneTrim, 0.83, 0.57, zf + 0.02));
  scene.add(bx(2.6, 0.12, 0.85, stoneTrim, 0, 0.06, zb + 1.15)); // hearth slab
  const logM = mat('#5a3a24');
  for (const [x, ry] of [[0, 0.25], [0.05, -0.3]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 7), logM);
    log.rotation.set(0, ry, Math.PI / 2); log.position.set(x, 0.2, zf + 0.18);
    scene.add(log);
  }
  const flames = [];
  [[0, 0.62, 0.22, '#ff8a3a'], [-0.24, 0.45, 0.16, '#ffb347'], [0.22, 0.5, 0.17, '#ffb347'], [0.02, 0.36, 0.12, '#ffe08a']].forEach(([x, fh, rad, c]) => {
    const geo = new THREE.ConeGeometry(rad, fh, 6); geo.translate(0, fh / 2, 0);
    const f = new THREE.Mesh(geo, glowMat(c, 2.4));
    f.position.set(x, 0.24, zf + 0.2);
    scene.add(f); flames.push(f);
  });
  const fire = new THREE.PointLight(0xff9548, 24, 16, 1.5);
  fire.position.set(0, 0.8, zb + 1.7);
  scene.add(fire);
  fx.fire = { light: fire, flames, base: 24 };
  scene.add(bx(3.0, 0.16, 0.5, rail, 0, 2.0, zb + 0.95), bx(0.16, 0.3, 0.3, rail, -1.2, 1.79, zb + 0.9), bx(0.16, 0.3, 0.3, rail, 1.2, 1.79, zb + 0.9));
  for (const [x, ch] of [[-1.15, 0.32], [-0.92, 0.22]]) { // candles on the mantel
    const cnd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, ch, 8), mat('#f3e7cf'));
    cnd.position.set(x, 2.08 + ch / 2, zb + 0.95);
    scene.add(cnd, bx(0.04, 0.08, 0.04, glowMat('#ffd27a', 2.2), x, 2.12 + ch, zb + 0.95));
  }
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16), mat('#f1e4c8'));
  clock.rotation.x = Math.PI / 2; clock.position.set(0, 2.26, zb + 0.95);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 4, 16), mat('#b8924a', { metalness: 0.4 }));
  clockRim.position.set(0, 2.26, zb + 1.0);
  scene.add(clock, clockRim, bx(0.015, 0.11, 0.01, dark, 0, 2.3, zb + 1.0), bx(0.08, 0.015, 0.01, dark, 0.03, 2.26, zb + 1.0));
  const sprig = pottedPlant(5); sprig.scale.setScalar(0.42); sprig.position.set(1.05, 2.08, zb + 0.95);
  scene.add(sprig);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat('#3b3530', { metalness: 0.3 }));
  kettle.scale.y = 0.8; kettle.position.set(1.0, 0.26, zb + 1.25);
  scene.add(kettle);
  for (let i = 0; i < 3; i++) { // firewood stacked on the hearth
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 7), logM);
    lg.rotation.x = Math.PI / 2; lg.position.set(-1.05 + (i % 2) * 0.15 - (i > 1 ? 0.07 : 0), 0.19 + (i > 1 ? 0.12 : 0), zb + 1.2);
    scene.add(lg);
  }

  // two round windows looking out at the night, with a plant on each sill
  for (const s of [-1, 1]) {
    const wx = s * 4.3, wy = HW + 1.0;
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.95, 28), new THREE.MeshBasicMaterial({ map: roundSkyTexture(s > 0 ? 5 : 8, s > 0) }));
    pane.position.set(wx, wy, zb + 0.02);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 6, 28), beam);
    frame.position.set(wx, wy, zb + 0.06);
    scene.add(pane, frame, bx(1.9, 0.05, 0.06, beam, wx, wy, zb + 0.05), bx(0.05, 1.9, 0.06, beam, wx, wy, zb + 0.05));
    scene.add(bx(1.4, 0.1, 0.32, beam, wx, wy - 1.06, zb + 0.16));
    const sill = pottedPlant(11 + s); sill.scale.setScalar(0.5); sill.position.set(wx + s * 0.35, wy - 1.0, zb + 0.18);
    scene.add(sill);
  }

  // fairy lights: swags along both side walls and an arc along the back wall
  const bulbs = [];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < ribZ.length; i++) {
    for (let j = 0; j < 8; j++) {
      const t = j / 8, z = ribZ[i] + (ribZ[i + 1] - ribZ[i]) * t;
      bulbs.push([s * (W / 2 - 0.34), HW - 0.14 - 0.4 * 4 * t * (1 - t), z]);
    }
  }
  for (let a = 0.08; a < Math.PI - 0.05; a += 0.055) bulbs.push([(W / 2 - 0.4) * Math.cos(a), HW + (VH - 0.25) * Math.sin(a), zb + 0.12]);
  const bulbCols = ['#ffd27a', '#ffb36b', '#fff1c4', '#ffc46b'].map((c) => new THREE.Color(c));
  const fairy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulbs.length);
  const m4 = new THREE.Matrix4();
  bulbs.forEach(([x, y, z], i) => { fairy.setMatrixAt(i, m4.makeTranslation(x, y, z)); fairy.setColorAt(i, bulbCols[i % 4]); });
  scene.add(fairy);

  // two paper lanterns hanging from the vault, swaying a little
  for (const [x, ph] of [[-1.3, 0], [1.3, 1.7]]) {
    const top = vaultY(x), len = top - 5.7, z = zc + 2.2;
    const g = new THREE.Group();
    g.position.set(x, top, z);
    g.add(bx(0.02, len, 0.02, beam, 0, -len / 2, 0));
    const paper = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), glowMat('#f0a35a', 0.55));
    paper.scale.y = 1.15; paper.position.y = -len - 0.32;
    g.add(paper);
    for (const dy of [-0.18, 0, 0.18]) { // the bamboo ribs of the paper
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.3 * Math.sqrt(1 - (dy / 0.345) ** 2) + 0.005, 0.012, 4, 16), beam);
      rib.rotation.x = Math.PI / 2; rib.position.y = -len - 0.32 + dy;
      g.add(rib);
    }
    for (const dy of [-len - 0.02, -len - 0.66]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), beam);
      cap.position.y = dy;
      g.add(cap);
    }
    scene.add(g);
    fx.sway.push({ g, ph });
    const l = new THREE.PointLight(0xffc98a, 10, 10, 1.6);
    l.position.set(x, top - len - 0.35, z);
    scene.add(l);
  }

  scene.add(new THREE.HemisphereLight(0xffe2bd, 0x3b2617, 0.85));
  const fill = new THREE.DirectionalLight(0xffe0bf, 0.6); fill.position.set(2, 6, D); scene.add(fill);
  const moon = new THREE.DirectionalLight(0xaac4ff, 0.25); moon.position.set(-3, 7, -D); scene.add(moon);
  return ribZ;
}

// An easel holding a canvas of width cw (height = 1.25 × cw). Front faces +z.
function makeEasel(cw, tex) {
  const g = new THREE.Group(), wood = mat('#8a5a36'), ch = cw * 1.25, base = 1.0;
  const legL = bx(0.08, 3.3, 0.08, wood, -0.6, 1.6, 0.12); legL.rotation.z = 0.14;
  const legR = bx(0.08, 3.3, 0.08, wood, 0.6, 1.6, 0.12); legR.rotation.z = -0.14;
  const legB = bx(0.08, 3.1, 0.08, wood, 0, 1.45, -0.55); legB.rotation.x = -0.36;
  g.add(legL, legR, legB, bx(1.25, 0.06, 0.06, wood, 0, 0.75, 0.12), bx(0.08, 3.6, 0.06, wood, 0, 1.85, 0.06));
  g.add(bx(cw + 0.2, 0.07, 0.2, wood, 0, base - 0.04, 0.2)); // the ledge
  const canvas = new THREE.Group();
  canvas.position.set(0, base + ch / 2, 0.2);
  canvas.rotation.x = -0.06;
  canvas.add(bx(cw, ch, 0.05, mat('#efe7d6'), 0, 0, 0));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  art.position.z = 0.027;
  // a blank sheet over the painting that wipes away when you walk in ("paint-in")
  const blankGeo = new THREE.PlaneGeometry(cw, ch); blankGeo.translate(-cw / 2, 0, 0);
  const blank = new THREE.Mesh(blankGeo, mat('#efe7d6', { roughness: 0.95 }));
  blank.position.set(cw / 2, 0, 0.03);
  canvas.add(art, blank, bx(0.3, 0.12, 0.12, wood, 0, ch / 2 + 0.04, 0.02));
  g.add(canvas);
  return { g, blank, top: base + ch, mid: base + ch / 2 };
}

// The projects room: inside the hobbit hole, a cosy painting studio.
// Featured projects are Ghibli-style watercolours on easels around the rug, each with its
// hand-made maquette on a sculptor's turntable; the others hang in oval and wooden frames
// between the ribs of the side walls. The room grows deeper as projects are added.
function atelier(scene, entries, items, pickables, fx, renderer) {
  const featured = entries.filter((e) => e.featured), minor = entries.filter((e) => !e.featured);
  const perSide = Math.ceil(minor.length / 2);
  const W = 13, HW = 4.0, VH = 3.15, D = Math.max(15, Math.ceil(perSide / 2) * 3 + 9);
  const zc = -D / 2 + 6.2; // the rug
  fx.reveals = [];
  const ribZ = burrowShell(scene, fx, W, D, HW, VH, zc);

  const rug = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.04, 40), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
  rug.scale.x = 1.3; rug.position.set(0, 0.02, zc);
  scene.add(rug);

  // featured projects: easels in an arc around the rug, leaving the fireplace clear
  const nF = featured.length, R = 5.0, spread = Math.min(1.2, 0.4 * Math.max(0, nF - 1));
  featured.forEach((e, i) => {
    let a = nF > 1 ? -spread + (2 * spread * i) / (nF - 1) : 0;
    a += Math.sign(a) * 0.06; // a little wider in the middle, so the fire stays in view
    const item = new THREE.Group();
    item.position.set(R * Math.sin(a), 0, zc - R * Math.cos(a));
    item.rotation.y = -a;
    const cw = 1.7, tex = texFromCanvas(paintProject(e, snapshotModel(renderer, e, 640), 896, 1120, i));
    const ea = makeEasel(cw, tex);
    item.add(ea.g);
    fx.reveals.push({ blank: ea.blank, i });

    // the maquette on a sculptor's turntable
    const stand = new THREE.Group(), sw = mat('#6f4a2e');
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14), sw); seat.position.y = 0.66;
    const turn = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), mat('#a57650')); turn.position.y = 0.72;
    stand.add(seat, turn);
    for (let l = 0; l < 3; l++) { const la = (l / 3) * Math.PI * 2; stand.add(bx(0.05, 0.64, 0.05, sw, Math.cos(la) * 0.22, 0.32, Math.sin(la) * 0.22)); }
    stand.position.set(1.15, 0, 0.85);
    item.add(stand);
    const m = cozyModel(e);
    const s = 0.95 / m.size;
    m.group.scale.setScalar(s);
    m.group.position.set(1.15, 0.75, 0.85);
    item.add(m.group);
    fx.spinners.push(m.group);
    scene.add(item);
    item.updateMatrixWorld(true);

    const lift = i % 2 ? 0.75 : 0.25;
    const anchor = item.localToWorld(new V3(0, ea.top + 0.2 + lift, 0.2));
    const center = item.localToWorld(new V3(0.3, ea.mid, 0.3));
    makeItem(scene, items, pickables, e, item, m.mats, anchor, center, [2.6, ea.top + 0.2, 1.6]);
    const facing = new V3(Math.sin(-a), 0, Math.cos(-a));
    items[e.id].focus.pos = center.clone().addScaledVector(facing, 4.4).add(new V3(0, 0.4, 0));
  });

  // the other projects: two paintings in each bay between the ribs, oval and square frames mixed
  const bays = [];
  for (let i = 0; i + 1 < ribZ.length; i++) bays.push((ribZ[i] + ribZ[i + 1]) / 2);
  const goldM = mat('#b8924a', { metalness: 0.45, roughness: 0.45 }), woodFrameM = mat('#8a5a36'), darkM = mat(PALETTE.woodDark);
  const sides = { [-1]: [], [1]: [] };
  minor.forEach((e, j) => sides[j % 2 ? 1 : -1].push(e));
  for (const s of [-1, 1]) {
    sides[s].forEach((e, k) => {
      const bay = bays[Math.min(bays.length - 1, Math.floor(k / 2))];
      const oval = (k + (s > 0 ? 1 : 0)) % 2 === 0;
      const w = oval ? 0.92 : 1.02, h = w * 1.25;
      const z = bay + (k % 2 ? 0.64 : -0.64), y = oval ? 2.3 : 2.05;
      const g = new THREE.Group();
      g.position.set(s * (W / 2 - 0.06), y, z);
      g.rotation.y = -s * Math.PI / 2;
      const tex = texFromCanvas(paintProject(e, snapshotModel(renderer, e, 400), 512, 640, 10 + minor.indexOf(e), { oval }));
      if (oval) {
        const backing = new THREE.Mesh(new THREE.CircleGeometry(w / 2 + 0.07, 32), darkM);
        backing.scale.y = 1.25; backing.position.z = 0.02;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.04, 0.055, 6, 36), k % 4 < 2 ? goldM : woodFrameM);
        ring.scale.y = 1.25; ring.position.z = 0.07;
        const art = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
        art.scale.y = 1.25; art.position.z = 0.06;
        g.add(backing, ring, art);
      } else {
        g.add(bx(w + 0.16, h + 0.16, 0.07, k % 4 < 2 ? woodFrameM : goldM, 0, 0, 0.035));
        const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
        art.position.z = 0.075;
        g.add(art);
      }
      scene.add(g);
      g.updateMatrixWorld(true);
      const anchor = g.localToWorld(new V3(0, h / 2 + 0.4, 0.4));
      const center = g.localToWorld(new V3(0, 0, 0.1));
      makeItem(scene, items, pickables, e, g, [], anchor, center, [0.4, h + 0.2, w + 0.2]);
      items[e.id].focus.pos = center.clone().add(new V3(-s * 3.6, 0.2, 0.6));
    });
  }

  // furniture: a bookshelf and a tall plant in the back corners, canvases leaning by the plant,
  // the palette table, an armchair with a sleeping cat and a cup of tea, plants hanging from the vault
  const shelf = bookshelf(1.6, 2.6, 3);
  shelf.position.set(-W / 2 + 1.05, 0, -D / 2 + 0.3);
  scene.add(shelf);
  const trail = hangingPlant(0.01, 9); trail.position.set(-W / 2 + 1.4, 2.85, -D / 2 + 0.35); scene.add(trail);
  const tall = pottedPlant(7, { tall: true }); tall.position.set(W / 2 - 0.8, 0, -D / 2 + 0.75); scene.add(tall);
  const wood = mat('#7a5232');
  for (const [x, rot, cw2] of [[W / 2 - 1.75, 0.25, 1.2], [W / 2 - 2.15, 0.1, 0.95]]) {
    const back = new THREE.Group();
    back.add(bx(cw2, cw2 * 1.25, 0.05, mat('#e9dfcb'), 0, 0, 0));
    for (const yy of [-1, 1]) back.add(bx(cw2, 0.06, 0.06, wood, 0, yy * cw2 * 0.6, -0.05));
    back.add(bx(0.06, cw2 * 1.25, 0.06, wood, 0, 0, -0.05));
    back.position.set(x, cw2 * 0.6, -D / 2 + 0.45);
    back.rotation.set(-0.18, rot + Math.PI, 0);
    scene.add(back);
  }
  const table = paletteTable(); table.position.set(-3.2, 0, zc + 2.9); scene.add(table);
  const chair = armchair('#b5653a'); chair.position.set(3.4, 0, zc + 2.7); chair.rotation.y = -0.55; scene.add(chair);
  const cat = sleepingCat(fx); cat.position.set(-0.1, 0.8, 0.05); chair.add(cat);
  const tea = teaTable(); tea.position.set(4.55, 0, zc + 1.9); scene.add(tea);
  for (const [s, zi, seed] of [[-1, 1, 21], [1, 1, 22], [-1, 2, 23], [1, 2, 24]]) {
    if (zi >= ribZ.length) continue;
    const x = s * (W / 2 - 0.9), len = HW + VH * Math.sqrt(1 - (x / (W / 2)) ** 2) - 4.9;
    const hp = hangingPlant(len, seed);
    hp.position.set(x, 4.9 + len, ribZ[zi]);
    scene.add(hp);
    fx.sway.push({ g: hp, ph: seed });
  }
  for (const s of [-1, 1]) { const p = pottedPlant(30 + s); p.position.set(s * (W / 2 - 0.8), 0, D / 2 - 1.2); scene.add(p); }

  // warm specks drifting in the lamplight
  const MN = 70, mp = new Float32Array(MN * 3), mr = seeded(3), seedsM = [];
  for (let i = 0; i < MN; i++) seedsM.push([(mr() - 0.5) * 9, 0.6 + mr() * 5, zc + (mr() - 0.5) * 7, mr() * 6]);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  scene.add(new THREE.Points(mg, new THREE.PointsMaterial({ color: '#ffdcaa', size: 0.05, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false })));
  fx.motes = { geo: mg, pos: mp, seeds: seedsM };

  if (!entries.length) comingSoon(scene, zc);
  return { W, D, view: { pos: new V3(0, 4.9, zc + 9.0), target: new V3(0, 2.2, zc - 3.0) } };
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

const ROOMS = { atelier, workshop: atelier, observatory, library, cardbook, lamphall };

export function createRoom(section, domElement, renderer) {
  const scene = new THREE.Scene();
  const items = {}, pickables = [];
  const entries = sortEntries(section.entries);
  const fx = { spinners: [], blinkers: [], swingers: [], arm: null, hook: null, rings: [], cards: [], book: null, t0: null, flames: [], motes: null, fire: null, sway: [], breathers: [] };
  const { W, D, view } = ROOMS[section.room](scene, entries, items, pickables, fx, renderer);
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
      if (fx.t0 === null) fx.t0 = t;
      for (const g of fx.spinners) g.rotation.y += dt * 0.35;
      for (const rv of fx.reveals || []) { // the canvases paint themselves in, one after another
        const k = THREE.MathUtils.clamp((t - fx.t0 - 0.5 - rv.i * 0.45) / 1.2, 0, 1);
        rv.blank.scale.x = Math.max(0.0001, 1 - easeInOut(k));
        rv.blank.visible = k < 1;
      }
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
      if (fx.fire) { // the hearth fire flickers
        const fl = 0.85 + Math.sin(t * 11) * 0.07 + Math.sin(t * 6.1 + 1) * 0.06 + Math.sin(t * 19) * 0.03;
        fx.fire.light.intensity = fx.fire.base * fl;
        fx.fire.flames.forEach((f, i) => f.scale.set(1, 0.8 + Math.sin(t * (8 + i * 2.3) + i) * 0.14 + Math.sin(t * 17 + i) * 0.06, 1));
      }
      for (const s of fx.sway) s.g.rotation.z = Math.sin(t * 0.7 + s.ph) * 0.035;
      for (const b of fx.breathers) b.scale.y = 0.6 + Math.sin(t * 1.6) * 0.025;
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