import * as THREE from 'three';
import { V3, mat, glowMat, surfOn, buildIn } from './utils.js';
import { PALETTE, ACCENT_LIST } from './palette.js';

function shapeBlocks(shape, accent) {
  const A = accent, W = PALETTE.ivory, D = PALETTE.slate, G = PALETTE.grey;
  const B = [];
  const add = (geo, color, x, y, z, extra = {}) => B.push({ geo, color, x, y, z, ...extra });
  switch (shape) {
    case 'tower':
      add(new THREE.BoxGeometry(3, 0.5, 3), G, 0, 0.25, 0);
      add(new THREE.BoxGeometry(2.4, 2, 2.4), W, 0, 1.5, 0);
      add(new THREE.BoxGeometry(2.0, 1.8, 2.0), A, 0, 3.4, 0);
      add(new THREE.BoxGeometry(1.6, 1.6, 1.6), W, 0, 5.1, 0);
      add(new THREE.BoxGeometry(1.7, 1.1, 0.12), D, 0, 5.1, 0.82);
      add(new THREE.BoxGeometry(1.4, 0.85, 0.05), A, 0, 5.1, 0.89, { glow: true });
      add(new THREE.BoxGeometry(1.2, 1.2, 1.2), A, 0, 6.5, 0);
      add(new THREE.CylinderGeometry(0.08, 0.08, 2, 6), D, 0, 8.1, 0);
      add(new THREE.SphereGeometry(0.28, 12, 8), A, 0, 9.2, 0, { glow: true });
      return { blocks: B, height: 9.6, size: 4.2 };
    case 'dome':
      add(new THREE.CylinderGeometry(2.4, 2.6, 0.5, 10), G, 0, 0.25, 0);
      add(new THREE.CylinderGeometry(2.0, 2.0, 2.2, 14), W, 0, 1.6, 0);
      add(new THREE.SphereGeometry(2.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), A, 0, 2.7, 0);
      add(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 8), D, 0.6, 4.3, 0, { rotZ: -0.6 });
      add(new THREE.BoxGeometry(0.8, 1.2, 0.2), D, 0, 1.2, 2.0);
      return { blocks: B, height: 5.4, size: 4.6 };
    case 'lab':
      add(new THREE.BoxGeometry(4, 0.4, 3), G, 0, 0.2, 0);
      add(new THREE.BoxGeometry(3.6, 1.8, 2.6), W, 0, 1.3, 0);
      add(new THREE.BoxGeometry(3.8, 0.3, 2.8), A, 0, 2.35, 0);
      add(new THREE.CylinderGeometry(0.35, 0.35, 2.2, 8), D, -1.1, 3.5, -0.5);
      add(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8), D, 0.2, 3.2, -0.6);
      add(new THREE.BoxGeometry(1.2, 1.0, 1.2), A, 1.1, 3.0, 0.3);
      for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(0.6, 0.6, 0.1), A, i * 1.1, 1.4, 1.32, { glow: true });
      return { blocks: B, height: 4.8, size: 4.4 };
    case 'pyramid':
      for (let i = 0; i < 5; i++) {
        const s = 3.6 - i * 0.7;
        add(new THREE.BoxGeometry(s, 0.6, s), i % 2 ? A : W, 0, 0.3 + i * 0.6, 0);
      }
      add(new THREE.OctahedronGeometry(0.55, 0), A, 0, 4.0, 0, { glow: true, spin: true });
      return { blocks: B, height: 4.8, size: 4.2 };
    case 'cards': {
      add(new THREE.BoxGeometry(3.4, 0.4, 3.4), G, 0, 0.2, 0);
      add(new THREE.BoxGeometry(3.0, 0.15, 3.0), W, 0, 0.47, 0);
      const cols = [A, '#86b6d6', '#a8d39a', '#e8a87c', '#e89a7b'];
      cols.forEach((c, i) => add(new THREE.BoxGeometry(1.1, 0.1, 1.5), c, -0.6 + (i % 2) * 0.3, 0.6 + i * 0.11, -0.3, { rotY: (i - 2) * 0.25 }));
      add(new THREE.BoxGeometry(1.4, 2.0, 0.1), A, 0.6, 1.6, 0.6, { rotY: -0.5, rotX: -0.15 });
      add(new THREE.BoxGeometry(1.15, 1.7, 0.05), W, 0.62, 1.6, 0.65, { rotY: -0.5, rotX: -0.15 });
      add(new THREE.CylinderGeometry(0.22, 0.32, 0.6, 10), '#f0d27a', -0.9, 1.4, 0.9);
      add(new THREE.SphereGeometry(0.22, 10, 8), '#f0d27a', -0.9, 1.85, 0.9, { glow: true });
      return { blocks: B, height: 3.0, size: 4.0 };
    }
    case 'hut':
      add(new THREE.BoxGeometry(2.2, 0.3, 2.2), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.5, 1.1, 1.5), W, 0, 0.85, 0);
      add(new THREE.ConeGeometry(1.35, 1.0, 4), A, 0, 1.9, 0, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.45, 0.7, 0.06), D, 0, 0.65, 0.77);
      add(new THREE.BoxGeometry(0.3, 0.3, 0.06), A, 0.45, 1.0, 0.77, { glow: true });
      return { blocks: B, height: 2.5, size: 2.6 };
    case 'chip':
      add(new THREE.BoxGeometry(2.4, 0.3, 2.4), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.7, 0.35, 1.7), D, 0, 0.5, 0);
      for (let i = 0; i < 4; i++) {
        const o = -0.6 + i * 0.4;
        add(new THREE.BoxGeometry(0.14, 0.1, 0.35), '#d7dbe3', o, 0.38, 1.0);
        add(new THREE.BoxGeometry(0.14, 0.1, 0.35), '#d7dbe3', o, 0.38, -1.0);
        add(new THREE.BoxGeometry(0.35, 0.1, 0.14), '#d7dbe3', 1.0, 0.38, o);
        add(new THREE.BoxGeometry(0.35, 0.1, 0.14), '#d7dbe3', -1.0, 0.38, o);
      }
      add(new THREE.BoxGeometry(0.8, 0.12, 0.8), A, 0, 0.73, 0, { glow: true });
      return { blocks: B, height: 1.2, size: 2.6 };
    case 'rack':
      add(new THREE.BoxGeometry(2.2, 0.3, 2.0), G, 0, 0.15, 0);
      for (let i = 0; i < 3; i++) {
        add(new THREE.BoxGeometry(1.5, 0.7, 1.1), D, 0, 0.67 + i * 0.75, 0);
        add(new THREE.BoxGeometry(1.1, 0.08, 0.05), A, 0, 0.67 + i * 0.75, 0.57, { glow: true });
      }
      return { blocks: B, height: 2.7, size: 2.6 };
    case 'robot':
      add(new THREE.CylinderGeometry(1.1, 1.2, 0.3, 10), G, 0, 0.15, 0);
      for (const [wx, wz] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]])
        add(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 10), D, wx, 0.5, wz, { rotZ: Math.PI / 2 });
      add(new THREE.BoxGeometry(1.2, 0.5, 1.0), A, 0, 0.85, 0);
      add(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 10), D, 0, 1.25, 0);
      add(new THREE.BoxGeometry(0.6, 0.45, 0.55), W, 0, 1.6, 0);
      add(new THREE.BoxGeometry(0.12, 0.12, 0.05), A, -0.14, 1.65, 0.29, { glow: true });
      add(new THREE.BoxGeometry(0.12, 0.12, 0.05), A, 0.14, 1.65, 0.29, { glow: true });
      return { blocks: B, height: 2.0, size: 2.6 };
    case 'hangar': { // projects: the aviator's workshop
      add(new THREE.BoxGeometry(4.4, 0.3, 3.6), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(3.4, 1.7, 2.8), W, 0, 1.15, -0.1);
      add(new THREE.BoxGeometry(3.7, 0.16, 1.75), A, 0, 2.38, 0.55, { rotX: -0.5 });
      add(new THREE.BoxGeometry(3.7, 0.16, 1.75), A, 0, 2.38, -0.75, { rotX: 0.5 });
      add(new THREE.BoxGeometry(1.8, 1.3, 0.08), D, 0, 0.95, 1.32);               // big doors
      add(new THREE.BoxGeometry(0.06, 1.3, 0.1), PALETTE.wood, 0, 0.95, 1.36);
      add(new THREE.BoxGeometry(1.0, 0.28, 0.06), PALETTE.glow, 0, 1.85, 1.33, { glow: true }); // sign
      add(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 6), D, 1.95, 1.6, 1.3);     // windsock pole
      add(new THREE.ConeGeometry(0.16, 0.6, 6), PALETTE.accents.terracotta, 2.25, 2.7, 1.3, { rotZ: Math.PI / 2 });
      return { blocks: B, height: 3.0, size: 4.6 };
    }
    case 'library': { // notes: the geographer's tower of books
      add(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 8), G, 0, 0.15, 0);
      add(new THREE.CylinderGeometry(1.05, 1.2, 2.6, 8), W, 0, 1.6, 0);
      add(new THREE.BoxGeometry(0.5, 0.9, 0.08), D, 0, 0.75, 1.16);
      for (const y of [1.8, 2.5]) for (const a of [-0.5, 0.5])
        add(new THREE.BoxGeometry(0.22, 0.4, 0.08), PALETTE.glow, Math.sin(a) * 1.12, y, Math.cos(a) * 1.12, { glow: true, rotY: a });
      const books = [A, PALETTE.accents.peach, PALETTE.accents.sky, PALETTE.accents.gold];
      books.forEach((c, i) => add(new THREE.BoxGeometry(1.7 - i * 0.25, 0.32, 1.2 - i * 0.12), c, 0, 3.07 + i * 0.32, 0, { rotY: (i - 1.5) * 0.3 }));
      add(new THREE.SphereGeometry(0.28, 10, 8), PALETTE.accents.sky, 0, 4.6, 0);  // globe
      add(new THREE.CylinderGeometry(0.04, 0.12, 0.2, 6), PALETTE.wood, 0, 4.28, 0);
      return { blocks: B, height: 5.0, size: 3.8 };
    }
    case 'cardbook': { // notes: a giant magic card book standing on a stone plinth
      const red = '#9e3b3b', gold = '#d8b25a', cream = '#efe3c4';
      add(new THREE.CylinderGeometry(1.5, 1.7, 0.5, 10), G, 0, 0.25, 0);
      add(new THREE.CylinderGeometry(1.05, 1.15, 0.3, 10), W, 0, 0.65, 0);
      add(new THREE.BoxGeometry(2.3, 3.1, 0.1), red, 0, 2.35, 0.36);            // front cover
      add(new THREE.BoxGeometry(2.3, 3.1, 0.1), red, 0, 2.35, -0.36);           // back cover
      add(new THREE.BoxGeometry(0.22, 3.1, 0.82), red, -1.1, 2.35, 0);          // spine
      add(new THREE.BoxGeometry(2.12, 2.95, 0.62), cream, 0.06, 2.35, 0);       // pages
      for (const y of [0.85, 3.85]) add(new THREE.BoxGeometry(2.36, 0.08, 0.12), gold, 0, y, 0.38);
      for (const x of [-1.13, 1.13]) add(new THREE.BoxGeometry(0.08, 3.1, 0.12), gold, x, 2.35, 0.38);
      add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), gold, 0, 2.6, 0.43, { rotX: Math.PI / 2, glow: true });  // sun emblem
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(new THREE.BoxGeometry(0.08, 0.28, 0.04), gold, Math.cos(a) * 0.7, 2.6 + Math.sin(a) * 0.7, 0.43, { rotZ: a - Math.PI / 2 });
      }
      add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), gold, 0, 1.45, 0.43, { rotX: Math.PI / 2 }); // moon disc
      add(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 16), red, 0.1, 1.5, 0.44, { rotX: Math.PI / 2 });  // cuts it into a crescent
      add(new THREE.BoxGeometry(0.35, 0.5, 0.95), gold, 1.2, 2.35, 0);           // clasp
      add(new THREE.BoxGeometry(0.55, 0.85, 0.03), gold, 0, 4.6, 0, { glow: true, spin: true }); // a card floating above
      return { blocks: B, height: 5.1, size: 3.6 };
    }
    case 'hill': { // events: a grassy hill with a bench and a little telescope
      add(new THREE.SphereGeometry(2.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), PALETTE.terrain.meadow[1], 0, -0.15, 0, { scaleY: 0.45 });
      add(new THREE.BoxGeometry(1.1, 0.08, 0.36), PALETTE.wood, -0.5, 1.12, 0.2);
      add(new THREE.BoxGeometry(1.1, 0.4, 0.06), PALETTE.wood, -0.5, 1.34, 0.02);
      for (const x of [-0.95, -0.05]) add(new THREE.BoxGeometry(0.06, 0.3, 0.3), PALETTE.woodDark, x, 0.95, 0.2);
      for (const a of [0, 2.1, 4.2]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), D, 0.8 + Math.cos(a) * 0.18, 1.2, 0.1 + Math.sin(a) * 0.18, { rotZ: Math.cos(a) * 0.25, rotX: -Math.sin(a) * 0.25 });
      add(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8), A, 0.85, 1.75, 0.1, { rotZ: 0.9 });
      add(new THREE.OctahedronGeometry(0.22, 0), PALETTE.glow, 0.2, 2.6, -0.4, { glow: true, spin: true });
      return { blocks: B, height: 2.2, size: 4.2 };
    }
    case 'rbtree': { // a red-black tree: black and red nodes joined by branches
      add(new THREE.BoxGeometry(2.6, 0.2, 1.2), G, 0, 0.1, 0);
      const nodes = [[0, 2.3, 'B'], [-0.75, 1.55, 'R'], [0.75, 1.55, 'B'], [-1.1, 0.8, 'B'], [-0.4, 0.8, 'B'], [1.1, 0.8, 'R']];
      const links = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]];
      for (const [i, j] of links) {
        const [x1, y1] = nodes[i], [x2, y2] = nodes[j];
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        add(new THREE.CylinderGeometry(0.04, 0.04, len, 5), PALETTE.wood, (x1 + x2) / 2, (y1 + y2) / 2, 0, { rotZ: -Math.atan2(dx, dy) });
      }
      for (const [x, y, c] of nodes) add(new THREE.SphereGeometry(0.24, 10, 8), c === 'R' ? '#d9524a' : D, x, y, 0, { glow: c === 'R' });
      return { blocks: B, height: 2.6, size: 2.8 };
    }
    case 'lamphouse': // experience: a little house with its own street lamp
      add(new THREE.BoxGeometry(2.4, 0.3, 2.2), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.5, 1.2, 1.4), W, -0.2, 0.9, 0);
      add(new THREE.ConeGeometry(1.3, 0.9, 4), A, -0.2, 1.95, 0, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.42, 0.7, 0.06), D, -0.2, 0.65, 0.72);
      add(new THREE.BoxGeometry(0.3, 0.3, 0.06), PALETTE.glow, -0.65, 1.0, 0.72, { glow: true });
      add(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6), D, 0.95, 1.3, 0.55);
      add(new THREE.ConeGeometry(0.2, 0.18, 4), D, 0.95, 2.48, 0.55, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.24, 0.26, 0.24), PALETTE.glow, 0.95, 2.26, 0.55, { glow: true });
      return { blocks: B, height: 2.7, size: 2.8 };
    case 'bookshelf': { // notes: a shelf of books with a small globe on top
      add(new THREE.BoxGeometry(2.4, 0.3, 1.6), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.9, 1.9, 0.12), PALETTE.woodDark, 0, 1.25, -0.3);
      for (const x of [-0.92, 0.92]) add(new THREE.BoxGeometry(0.1, 1.9, 0.6), PALETTE.woodDark, x, 1.25, -0.06);
      for (const y of [0.35, 0.95, 1.55, 2.15]) add(new THREE.BoxGeometry(1.9, 0.08, 0.6), PALETTE.wood, 0, y, -0.06);
      const bookCols = [A, ...ACCENT_LIST];
      let n = 0;
      for (const y of [0.39, 0.99, 1.59]) {
        let x = -0.8;
        while (x < 0.75) {
          const w = 0.12 + ((n * 37) % 5) * 0.03, h = 0.36 + ((n * 53) % 4) * 0.04;
          add(new THREE.BoxGeometry(w, h, 0.42), bookCols[n % bookCols.length], x + w / 2, y + h / 2, -0.04);
          x += w + 0.03; n++;
        }
      }
      add(new THREE.SphereGeometry(0.22, 10, 8), PALETTE.accents.sky, 0.5, 2.45, -0.06);
      add(new THREE.CylinderGeometry(0.03, 0.08, 0.12, 6), PALETTE.wood, 0.5, 2.22, -0.06);
      return { blocks: B, height: 2.7, size: 2.8 };
    }
    case 'about':
    
    default:
      add(new THREE.CylinderGeometry(2.2, 2.6, 0.6, 7), G, 0, 0.3, 0);
      add(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 7), W, 0, 0.85, 0);
      add(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 7), W, 0, 1.7, 0);
      add(new THREE.OctahedronGeometry(1.0, 0), A, 0, 3.6, 0, { glow: true, spin: true, hover: true });
      return { blocks: B, height: 4.8, size: 4.2 };

    case 'rose': {
      // Returns custom-built rose group handled in createBuildings, or build via blocks:
      return { custom: 'rose', height: 3.6, size: 3.4 };
    }
  }
  
}

// A building as a static model (no grow-in animation), e.g. for the miniatures in the workshop.
// Returns { group, mats, height, size }.
export function makeModel(shape, color) {
  const { blocks = [], height = 2, size = 2.6 } = shapeBlocks(shape, color);
  const group = new THREE.Group(), mats = [];
  for (const b of blocks) {
    const m = mat(b.color, b.glow ? { emissive: new THREE.Color(b.color), emissiveIntensity: 1.4 } : {});
    m.userData.baseEmissive = b.glow ? 1.4 : 0;
    mats.push(m);
    const mesh = new THREE.Mesh(b.geo, m);
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.set(b.rotX || 0, b.rotY || 0, b.rotZ || 0);
    if (b.scaleY) mesh.scale.y = b.scaleY;
    group.add(mesh);
  }
  return { group, mats, height, size };
}

/* =====================================================================
   createBuildings(ctx, entries, opts)
   ctx:  a planet context { id, group, radius, mapK } (B-612 or a category planet)
   opts: { category, positions (Map id → [x, z] from autoLayout), belt (overflow entries), startTime }
   Buildings are children of ctx.group, so they move with their planet.
   ===================================================================== */
export function createBuildings(ctx, entries, { category = {}, positions = new Map(), belt = [], startTime = 1.8 } = {}) {
  const pickables = [];
  const objs = {};
  let buildCursor = startTime;
  const isHome = ctx.id === 'home';

  const all = [...entries.filter((e) => !belt.includes(e)), ...belt];
  all.forEach((p, idx) => {
    const minor = isHome ? !!p.minor : !p.featured;
    const inBelt = belt.includes(p);
    if (!p.color) p.color = ACCENT_LIST[idx % ACCENT_LIST.length];
    const shape = p.shape || (p.featured ? category.featuredShape : category.shape) || 'hut';

    let S;
    if (inBelt) { // overflow: a ring of small floating models around the planet
      const k = belt.indexOf(p), a = (k / belt.length) * Math.PI * 2;
      const rb = ctx.radius * 1.75;
      const n = new V3(0, 1, 0), fwd = new V3(Math.cos(a), 0, Math.sin(a));
      const q = new THREE.Quaternion().setFromAxisAngle(n, Math.atan2(fwd.x, fwd.z));
      S = { pos: new V3(Math.cos(a) * rb, 0, Math.sin(a) * rb), n, fwd, q };
    } else {
      const [x, z] = p.pos || positions.get(p.id) || [0, 0];
      S = surfOn(ctx, x, z, -0.05);
    }

    const group = new THREE.Group();
    group.position.copy(S.pos);
    group.quaternion.copy(S.q);
    if (inBelt) group.scale.setScalar(0.55);
    ctx.group.add(group);

    const { blocks = [], custom, height, size } = shapeBlocks(shape, p.color);
    const step = minor ? 0.06 : 0.12;
    const mats = [], spinners = [];

if (custom === 'rose') {
      const rose = new THREE.Group();
      rose.scale.setScalar(1.75);

      // Stepped wooden pedestal + brass cloche ring
      const woodDark = mat('#7c5836');
      const woodLight = mat('#b08a5a');
      const brass = mat('#e5b963', { roughness: 0.35, metalness: 0.4 });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.12, 12), woodDark);
      plinth.position.y = 0.06;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.12, 12), woodLight);
      base.position.y = 0.16;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.03, 6, 18), brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.22;
      rose.add(plinth, base, rim);

      // Everything inside the cloche (sways gently)
      const living = new THREE.Group();
      living.position.y = 0.22;
      rose.add(living);

      // Gently curved stem
      const stemMat = mat('#498244');
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.04, 0.32, 0.02),
        new THREE.Vector3(0.05, 0.66, -0.02),
        new THREE.Vector3(0.01, 0.94, 0)
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.032, 5, false), stemMat);
      living.add(stem);

      // Two proud little thorns
      const thornGeo = new THREE.ConeGeometry(0.028, 0.09, 4);
      const thorn1 = new THREE.Mesh(thornGeo, stemMat);
      thorn1.position.set(-0.055, 0.36, 0.02);
      thorn1.rotation.z = 1.1;
      const thorn2 = new THREE.Mesh(thornGeo, stemMat);
      thorn2.position.set(0.065, 0.62, -0.02);
      thorn2.rotation.z = -1.1;
      living.add(thorn1, thorn2);

      // Sculpted two-segment leaves
      const leafMat = mat('#5ea050');
      const makeLeaf = (dir) => {
        const lg = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.11), leafMat);
        b1.position.set(dir * 0.09, 0, 0);
        const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), leafMat);
        b2.rotation.z = -dir * Math.PI / 2;
        b2.scale.set(0.4, 1, 1);
        b2.position.set(dir * 0.24, -0.01, 0);
        lg.add(b1, b2);
        lg.rotation.z = dir * 0.42;
        return lg;
      };
      const leafR = makeLeaf(1);
      leafR.position.set(0.01, 0.44, 0.01);
      leafR.rotation.y = 0.25;
      const leafL = makeLeaf(-1);
      leafL.position.set(0.03, 0.64, -0.01);
      leafL.rotation.y = -0.35;
      living.add(leafR, leafL);

      // Green calyx sepals cradling the flower head
      const bloom = new THREE.Group();
      bloom.position.set(0.01, 0.96, 0);
      bloom.rotation.z = -0.08;
      living.add(bloom);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 4), stemMat);
        sepal.position.set(Math.cos(a) * 0.09, -0.02, Math.sin(a) * 0.09);
        sepal.rotation.y = -a;
        sepal.rotation.z = -1.15;
        bloom.add(sepal);
      }

      // Layered rose petals (outer crimson, middle scarlet, inner glowing bud)
      const outerRed = mat('#b83535', { emissive: new THREE.Color('#b83535'), emissiveIntensity: 0.25 });
      const midRed = mat('#e04b44', { emissive: new THREE.Color('#e04b44'), emissiveIntensity: 0.45 });
      const coreRed = mat('#ff6e5e', { emissive: new THREE.Color('#ff5a4e'), emissiveIntensity: 0.7 });
      outerRed.userData.baseEmissive = 0.25;
      midRed.userData.baseEmissive = 0.45;
      coreRed.userData.baseEmissive = 0.7;
      mats.push(outerRed, midRed, coreRed);

      // Inner spiral bud
      const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), coreRed);
      bud.scale.set(0.95, 1.45, 0.95);
      bud.position.y = 0.11;
      bloom.add(bud);

      // Middle ring (5 cupped petals)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.035), midRed);
        pet.position.set(Math.cos(a) * 0.105, 0.1, Math.sin(a) * 0.105);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.32;
        bloom.add(pet);
      }

      // Outer ring (6 open petals)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.035), outerRed);
        pet.position.set(Math.cos(a) * 0.155, 0.08, Math.sin(a) * 0.155);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.62;
        bloom.add(pet);
      }

      // One fallen petal resting on the wooden base
      const fallen = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.09), outerRed);
      fallen.position.set(0.32, 0.23, 0.24);
      fallen.rotation.y = 0.7;
      rose.add(fallen);

      // True bell-jar glass cloche (cylinder wall + hemispherical dome + glass finial)
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#dff4ff',
        transparent: true,
        opacity: 0.2,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false
      });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.92, 18, 1, true), glassMat);
      wall.position.y = 0.68;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.61, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
      dome.position.y = 1.14;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), glassMat);
      knob.position.y = 1.81;
      rose.add(wall, dome, knob);

      // Register gentle sway animation
      spinners.push({ mesh: living, baseY: 0.22, sway: true });

      rose.traverse((m) => {
        if (m.isMesh) {
          m.userData.pid = p.id;
          if (!m.material.transparent) { m.castShadow = true; m.receiveShadow = true; }
          pickables.push(m);
        }
      });

      group.add(rose);
      buildIn(rose, buildCursor, { dur: 0.7, drop: 3.5 });
    } else {
      blocks.forEach((b, i) => {
        const m = mat(b.color, b.glow ? { emissive: new THREE.Color(b.color), emissiveIntensity: 1.4 } : {});
        m.userData.baseEmissive = b.glow ? 1.4 : 0;
        mats.push(m);
        const mesh = new THREE.Mesh(b.geo, m);
        mesh.position.set(b.x, b.y, b.z);
        if (b.rotY) mesh.rotation.y = b.rotY;
        if (b.rotZ) mesh.rotation.z = b.rotZ;
        if (b.rotX) mesh.rotation.x = b.rotX;
        if (b.scaleY) mesh.scale.y = b.scaleY;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.pid = p.id;
        if (b.spin) spinners.push({ mesh, baseY: b.y, hover: b.hover });
        group.add(mesh);
        pickables.push(mesh);
        buildIn(mesh, buildCursor + i * step, { dur: 0.55, drop: minor ? 2.5 : 3.5 });
      });
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(size, height + 0.5, size), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = (height + 0.5) / 2;
    hit.userData.pid = p.id;
    group.add(hit);
    pickables.push(hit);

    // only featured buildings get a real light; each light costs rendering time on every pixel
    let pl = { intensity: 0 };
    if (!minor) {
      pl = new THREE.PointLight(p.color, 0, 9, 2);
      pl.position.y = height * 0.6;
      group.add(pl);
    }

    const readyAt = buildCursor + (custom ? 0.7 : blocks.length * step + 0.55);
    buildCursor += minor ? 0.25 : 0.4;

    const labelEl = document.createElement('div');
    labelEl.className = 'label' + (minor ? ' minor' : '');
    labelEl.textContent = p.short;
    document.body.appendChild(labelEl);

    objs[p.id] = {
      group,
      mats,
      data: p,
      minor,
      planetId: ctx.id,
      inBelt,
      height: inBelt ? height * 0.55 : height,
      size,
      labelEl,
      readyAt,
      spinners,
      light: pl,
      hoverAmt: 0,
      localPos: S.pos.clone(), // in the planet's space
      n: S.n,
      fwd: S.fwd,
      basePos: S.pos.clone(),  // world space, refreshed every frame
      wN: S.n.clone(),
      wFwd: S.fwd.clone()
    };
  });

  const readyTime = Math.max(startTime, ...Object.values(objs).map((o) => o.readyAt)) + 0.2;
  return { pickables, objs, readyTime };
}