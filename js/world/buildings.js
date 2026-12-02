import * as THREE from 'three';
import { V3, mat, glowMat, surfOn, buildIn } from './utils.js';
import { PALETTE, ACCENT_LIST } from './palette.js';

function makeButterfly(primaryColor = '#8be9fd', accentColor = '#ffdf8e') {
  const butterfly = new THREE.Group();
  const bodyMat = mat('#3d2817');
  const wingMat = mat(primaryColor, {
    emissive: new THREE.Color(primaryColor),
    emissiveIntensity: 1.45,
    side: THREE.DoubleSide
  });
  const trimMat = mat(accentColor, {
    emissive: new THREE.Color(accentColor),
    emissiveIntensity: 1.75,
    side: THREE.DoubleSide
  });
  wingMat.userData.baseEmissive = 1.45;
  trimMat.userData.baseEmissive = 1.75;

  // Thorax, abdomen & antennae
  const thorax = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.34, 8), bodyMat);
  thorax.rotation.x = Math.PI / 2;
  butterfly.add(thorax);

  for (const side of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), trimMat);
    ant.position.set(side * 0.04, 0.07, 0.22);
    ant.rotation.set(0.55, 0, -side * 0.3);
    butterfly.add(ant);
  }

  // Hinged left and right wing pairs
  const buildWing = (dir) => {
    const pivot = new THREE.Group();

    const foreWing = new THREE.Mesh(new THREE.CircleGeometry(0.28, 7), wingMat);
    foreWing.scale.set(1.25, 0.85, 1);
    foreWing.rotation.x = -Math.PI / 2;
    foreWing.position.set(dir * 0.27, 0, 0.07);

    const foreTrim = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.27, 7), trimMat);
    foreTrim.scale.set(1.25, 0.85, 1);
    foreTrim.rotation.x = -Math.PI / 2;
    foreTrim.position.set(dir * 0.27, 0.004, 0.07);

    const hindWing = new THREE.Mesh(new THREE.CircleGeometry(0.2, 7), wingMat);
    hindWing.scale.set(1.0, 0.9, 1);
    hindWing.rotation.x = -Math.PI / 2;
    hindWing.position.set(dir * 0.2, -0.005, -0.14);

    const hindTrim = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 7), trimMat);
    hindTrim.rotation.x = -Math.PI / 2;
    hindTrim.position.set(dir * 0.2, 0.001, -0.14);

    pivot.add(foreWing, foreTrim, hindWing, hindTrim);
    return pivot;
  };

  const wingL = buildWing(-1);
  const wingR = buildWing(1);
  butterfly.add(wingL, wingR);

  return { group: butterfly, wingL, wingR, mats: [wingMat, trimMat] };
}

// darken (k < 1) or lighten (k > 1) a hex colour
const shadeHex = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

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
    case 'hobbit': {
      // a hobbit hole in a grassy hill, Ghibli style: a round door in a whitewashed front,
      // a turf eave, round glowing windows with flower boxes, a stone chimney puffing smoke,
      // a stepping-stone path, a lantern, flowers all over the hill and a little tree on top
      const y0 = 0.22, zf = 1.25, grass = PALETTE.terrain.grass, stoneC = '#b9ad98', woodC = PALETTE.woodDark;
      const mound = (x, z, r, k) => (u, v) => y0 + k * Math.sqrt(Math.max(0, r * r - (u - x) ** 2 - (v - z) ** 2)); // hill height
      const h1 = mound(0, -0.55, 1.75, 0.8), h2 = mound(-0.9, -1.0, 0.95, 0.75);
      add(new THREE.CylinderGeometry(2.05, 2.15, y0, 18), grass[1], 0, y0 / 2, 0);
      add(new THREE.SphereGeometry(1.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), grass[0], 0, y0, -0.55, { scaleY: 0.8 });
      add(new THREE.SphereGeometry(0.95, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), grass[2], -0.9, y0, -1.0, { scaleY: 0.75 });
      // the entrance: a grassy arched hood bulging out of the hill, the whitewashed front at its end
      add(new THREE.CylinderGeometry(1.32, 1.32, 1.5, 20, 1, true, Math.PI / 2, Math.PI), grass[0], 0, y0, zf - 0.73, { rotX: Math.PI / 2 });
      add(new THREE.CircleGeometry(1.22, 24, 0, Math.PI), '#f1e6cc', 0, y0, zf);
      add(new THREE.TorusGeometry(1.24, 0.17, 6, 24, Math.PI), grass[1], 0, y0, zf - 0.02);
      for (const x of [-0.85, -0.3, 0.3, 0.85]) add(new THREE.BoxGeometry(0.22, 0.12, 0.08), stoneC, x, y0 + 0.06, zf + 0.03); // stone footing
      // the round door with its stone ring and a brass knob in the middle
      add(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 20), A, 0, y0 + 0.53, zf + 0.04, { rotX: Math.PI / 2 });
      add(new THREE.TorusGeometry(0.5, 0.065, 6, 20), stoneC, 0, y0 + 0.53, zf + 0.06);
      for (const x of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.025, 0.78, 0.02), shadeHex(A, 0.75), x, y0 + 0.53, zf + 0.09);
      add(new THREE.SphereGeometry(0.065, 8, 6), PALETTE.glow, 0, y0 + 0.53, zf + 0.12, { glow: true });
      // round windows glowing warm, crossed muntins, flower boxes underneath
      for (const s of [-1, 1]) {
        const wx = s * 0.86, wy = y0 + 0.62;
        add(new THREE.CircleGeometry(0.2, 14), PALETTE.glow, wx, wy, zf + 0.02, { glow: true });
        add(new THREE.TorusGeometry(0.21, 0.04, 5, 14), woodC, wx, wy, zf + 0.04);
        add(new THREE.BoxGeometry(0.4, 0.03, 0.03), woodC, wx, wy, zf + 0.05);
        add(new THREE.BoxGeometry(0.03, 0.4, 0.03), woodC, wx, wy, zf + 0.05);
        add(new THREE.BoxGeometry(0.42, 0.1, 0.14), PALETTE.wood, wx, wy - 0.3, zf + 0.08);
        [ACCENT_LIST[1], ACCENT_LIST[5], ACCENT_LIST[0]].forEach((c, i) =>
          add(new THREE.SphereGeometry(0.06, 6, 4), c, wx - 0.13 + i * 0.13, wy - 0.21, zf + 0.09));
      }
      // stone chimney with puffs of smoke
      const cx = 0.75, cz = -0.65, cy = h1(cx, cz);
      add(new THREE.CylinderGeometry(0.15, 0.19, 0.7, 7), stoneC, cx, cy + 0.2, cz);
      add(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 7), '#8f8473', cx, cy + 0.57, cz);
      [[0, 0.82, 0.12], [0.1, 1.08, 0.16], [0.26, 1.38, 0.2]].forEach(([dx, dy, r]) =>
        add(new THREE.IcosahedronGeometry(r, 0), '#f6f1e6', cx + dx, cy + dy, cz - dx * 0.3));
      // a little tree on the back hill
      const tx = -0.95, tz = -1.05, ty = h2(tx, tz);
      add(new THREE.CylinderGeometry(0.06, 0.09, 0.62, 6), PALETTE.woodDark, tx, ty + 0.25, tz);
      add(new THREE.IcosahedronGeometry(0.42, 0), PALETTE.leaf, tx, ty + 0.78, tz);
      add(new THREE.IcosahedronGeometry(0.3, 0), '#79b061', tx + 0.25, ty + 0.62, tz + 0.12);
      // flowers scattered over the hill, and a few round bushes at its foot
      const fr = (n) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;
      for (let i = 0; i < 22; i++) {
        const a = fr(i + 1) * Math.PI * 2, rr = 0.4 + fr(i + 7) * 1.2, fx = Math.cos(a) * rr, fz = -0.55 + Math.sin(a) * rr;
        if (fz > 0.3 && Math.abs(fx) < 1.45) continue; // keep the entrance clear
        add(new THREE.SphereGeometry(0.055, 5, 4), ['#ffffff', '#f7d774', '#f0a3b5', '#c9a2e8'][i % 4], fx, Math.max(h1(fx, fz), h2(fx, fz)) + 0.03, fz);
      }
      for (const [bx2, bz2, br] of [[-1.6, 0.95, 0.24], [1.62, 0.75, 0.26], [1.6, -0.45, 0.22], [-1.65, -0.15, 0.2]])
        add(new THREE.IcosahedronGeometry(br, 0), PALETTE.leaf, bx2, y0 + br * 0.7, bz2);
      // stepping stones to the door, and a lantern on a post
      [[0.05, 1.5], [-0.1, 1.8]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 7), stoneC, x, y0 + 0.01, z));
      add(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 6), woodC, 1.45, y0 + 0.47, 1.35);
      add(new THREE.BoxGeometry(0.16, 0.2, 0.16), PALETTE.glow, 1.45, y0 + 1.03, 1.35, { glow: true });
      add(new THREE.ConeGeometry(0.15, 0.12, 4), woodC, 1.45, y0 + 1.19, 1.35, { rotY: Math.PI / 4 });
      return { blocks: B, height: 2.6, size: 4.2 };
    }
    case 'library': {
      add(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 8), G, 0, 0.15, 0);
      add(new THREE.CylinderGeometry(1.05, 1.2, 2.6, 8), W, 0, 1.6, 0);
      add(new THREE.BoxGeometry(0.5, 0.9, 0.08), D, 0, 0.75, 1.16);
      for (const y of [1.8, 2.5]) for (const a of [-0.5, 0.5])
        add(new THREE.BoxGeometry(0.22, 0.4, 0.08), PALETTE.glow, Math.sin(a) * 1.12, y, Math.cos(a) * 1.12, { glow: true, rotY: a });
      const books = [A, PALETTE.accents.peach, PALETTE.accents.sky, PALETTE.accents.gold];
      books.forEach((c, i) => add(new THREE.BoxGeometry(1.7 - i * 0.25, 0.32, 1.2 - i * 0.12), c, 0, 3.07 + i * 0.32, 0, { rotY: (i - 1.5) * 0.3 }));
      add(new THREE.SphereGeometry(0.28, 10, 8), PALETTE.accents.sky, 0, 4.6, 0);
      add(new THREE.CylinderGeometry(0.04, 0.12, 0.2, 6), PALETTE.wood, 0, 4.28, 0);
      return { blocks: B, height: 5.0, size: 3.8 };
    }
    case 'cardbook': {
      return { custom: 'magicbook', height: 5.2, size: 4.2 };
    }
    case 'hill': {
      add(new THREE.SphereGeometry(2.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), PALETTE.terrain.meadow[1], 0, -0.15, 0, { scaleY: 0.45 });
      add(new THREE.BoxGeometry(1.1, 0.08, 0.36), PALETTE.wood, -0.5, 1.12, 0.2);
      add(new THREE.BoxGeometry(1.1, 0.4, 0.06), PALETTE.wood, -0.5, 1.34, 0.02);
      for (const x of [-0.95, -0.05]) add(new THREE.BoxGeometry(0.06, 0.3, 0.3), PALETTE.woodDark, x, 0.95, 0.2);
      for (const a of [0, 2.1, 4.2]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), D, 0.8 + Math.cos(a) * 0.18, 1.2, 0.1 + Math.sin(a) * 0.18, { rotZ: Math.cos(a) * 0.25, rotX: -Math.sin(a) * 0.25 });
      add(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 8), A, 0.85, 1.75, 0.1, { rotZ: 0.9 });
      add(new THREE.OctahedronGeometry(0.22, 0), PALETTE.glow, 0.2, 2.6, -0.4, { glow: true, spin: true });
      return { blocks: B, height: 2.2, size: 4.2 };
    }
    case 'rbtree': {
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
    case 'lamphouse':
      add(new THREE.BoxGeometry(2.4, 0.3, 2.2), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.5, 1.2, 1.4), W, -0.2, 0.9, 0);
      add(new THREE.ConeGeometry(1.3, 0.9, 4), A, -0.2, 1.95, 0, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.42, 0.7, 0.06), D, -0.2, 0.65, 0.72);
      add(new THREE.BoxGeometry(0.3, 0.3, 0.06), PALETTE.glow, -0.65, 1.0, 0.72, { glow: true });
      add(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6), D, 0.95, 1.3, 0.55);
      add(new THREE.ConeGeometry(0.2, 0.18, 4), D, 0.95, 2.48, 0.55, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.24, 0.26, 0.24), PALETTE.glow, 0.95, 2.26, 0.55, { glow: true });
      return { blocks: B, height: 2.7, size: 2.8 };
    case 'bookshelf': {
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
      return { custom: 'butterflypedestal', height: 4.8, size: 4.2 };

    case 'rose': {
      return { custom: 'rose', height: 3.6, size: 3.4 };
    }
  }
}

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
    if (inBelt) {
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
    // detailed models have many blocks: cap the stagger so they don't take ages to build in
    const step = Math.min(minor ? 0.06 : 0.12, 1.6 / Math.max(1, blocks.length));
    const mats = [], spinners = [];

    if (custom === 'magicbook') {
      const root = new THREE.Group();

      const stoneDark = mat('#4e5466');
      const stoneLight = mat(PALETTE.ivory);
      const leather = mat('#6e2538', { roughness: 0.65 });
      const leatherTrim = mat('#471523');
      const gold = mat('#f5c87a', { roughness: 0.3, metalness: 0.45 });
      const parchment = mat('#f7eed6', { emissive: new THREE.Color('#ffdf9e'), emissiveIntensity: 0.22 });
      const runeGlow = mat('#ffdf8e', { emissive: new THREE.Color('#ffcf6b'), emissiveIntensity: 1.7 });
      const arcaneAqua = mat('#8be9fd', { emissive: new THREE.Color('#64d8f5'), emissiveIntensity: 1.6 });

      parchment.userData.baseEmissive = 0.22;
      runeGlow.userData.baseEmissive = 1.7;
      arcaneAqua.userData.baseEmissive = 1.6;
      mats.push(leather, gold, parchment, runeGlow, arcaneAqua);

      const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.35, 10), stoneDark);
      step1.position.y = 0.175;
      const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.28, 10), stoneLight);
      step2.position.y = 0.49;

      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.04, 6, 36), runeGlow);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.37;
      root.add(step1, step2, baseRing);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const px = Math.cos(a) * 1.48, pz = Math.sin(a) * 1.48;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.18), stoneDark);
        post.position.set(px, 0.72, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), runeGlow);
        cap.position.set(px, 1.26, pz);
        root.add(post, cap);
      }

      const tome = new THREE.Group();
      tome.position.set(0, 2.35, 0.05);
      tome.rotation.x = 0.42;
      root.add(tome);

      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.35, 10), leatherTrim);
      spine.rotation.x = Math.PI / 2;
      spine.position.y = -0.06;
      tome.add(spine);
      for (const z of [-0.85, 0, 0.85]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 14, Math.PI), gold);
        band.rotation.z = Math.PI;
        band.position.set(0, -0.06, z);
        tome.add(band);
      }

      for (const dir of [-1, 1]) {
        const wing = new THREE.Group();
        wing.rotation.z = -dir * 0.24;

        const cover = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 2.36), leather);
        cover.position.set(dir * 0.76, -0.04, 0);

        const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 2.4), gold);
        goldEdge.position.set(dir * 0.76, -0.09, 0);

        const pages = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 2.18), parchment);
        pages.position.set(dir * 0.72, 0.1, 0);

        const sigilRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 20), dir < 0 ? runeGlow : arcaneAqua);
        sigilRing.rotation.x = -Math.PI / 2;
        sigilRing.position.set(dir * 0.74, 0.22, -0.15);

        const sigilCore = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), runeGlow);
        sigilCore.rotation.x = -Math.PI / 2;
        sigilCore.position.set(dir * 0.74, 0.225, -0.15);

        for (let r = 0; r < 3; r++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(0.75 - (r % 2) * 0.2, 0.015, 0.07), gold);
          line.position.set(dir * 0.74, 0.22, 0.4 + r * 0.22);
          wing.add(line);
        }

        for (const cz of [-1.14, 1.14]) {
          const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), gold);
          corner.position.set(dir * 1.42, -0.03, cz);
          wing.add(corner);
        }

        wing.add(cover, goldEdge, pages, sigilRing, sigilCore);
        tome.add(wing);
      }

      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.03), runeGlow);
      ribbon.position.set(0.06, -0.45, 1.18);
      ribbon.rotation.x = -0.25;
      tome.add(ribbon);

      const flutterGroup = new THREE.Group();
      flutterGroup.position.set(0, 2.75, 0.05);
      root.add(flutterGroup);

      const sheetGeo = new THREE.BoxGeometry(0.72, 0.02, 0.96);
      const sheetL = new THREE.Mesh(sheetGeo, parchment);
      sheetL.position.set(-0.34, 0.15, 0);
      sheetL.rotation.z = 0.35;
      const sheetR = new THREE.Mesh(sheetGeo, parchment);
      sheetR.position.set(0.32, 0.38, -0.08);
      sheetR.rotation.z = -0.42;
      flutterGroup.add(sheetL, sheetR);

      // Flying glowing butterfly replacing the center rhombus
      const bf = makeButterfly('#8be9fd', '#ffdf8e');
      bf.group.scale.setScalar(1.45);
      bf.group.position.set(0, 4.35, 0);
      bf.group.rotation.x = 0.22;
      mats.push(...bf.mats);
      root.add(bf.group);

      const haloGroup = new THREE.Group();
      haloGroup.position.set(0, 4.15, 0);
      root.add(haloGroup);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 6, 32), runeGlow);
      halo.rotation.x = Math.PI / 2.3;
      haloGroup.add(halo);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const mote = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), i % 2 ? runeGlow : arcaneAqua);
        mote.position.set(Math.cos(a) * 1.15, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.15);
        haloGroup.add(mote);
      }

      spinners.push({ mesh: tome, baseY: 2.35, hover: true });
      spinners.push({ mesh: flutterGroup, baseY: 2.75, sway: true });
      spinners.push({ mesh: haloGroup, baseY: 4.15, hover: false });
      spinners.push({ mesh: bf.group, baseY: 4.35, butterfly: bf });

      root.traverse((m) => {
        if (m.isMesh) {
          m.userData.pid = p.id;
          m.castShadow = true;
          m.receiveShadow = true;
          pickables.push(m);
        }
      });

      group.add(root);
      buildIn(root, buildCursor, { dur: 0.75, drop: 3.5 });
    } else if (custom === 'butterflypedestal') {
      const root = new THREE.Group();
      const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.6, 7), mat(PALETTE.grey));
      ped1.position.y = 0.3;
      const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 7), mat(PALETTE.ivory));
      ped2.position.y = 0.85;
      const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 7), mat(PALETTE.ivory));
      ped3.position.y = 1.7;
      root.add(ped1, ped2, ped3);

      const bf = makeButterfly(p.color || '#f5c87a', '#fff4d8');
      bf.group.scale.setScalar(2.4);
      bf.group.position.set(0, 3.6, 0);
      bf.group.rotation.x = 0.25;
      mats.push(...bf.mats);
      root.add(bf.group);

      spinners.push({ mesh: bf.group, baseY: 3.6, butterfly: bf });

      root.traverse((m) => {
        if (m.isMesh) {
          m.userData.pid = p.id;
          m.castShadow = true;
          m.receiveShadow = true;
          pickables.push(m);
        }
      });
      group.add(root);
      buildIn(root, buildCursor, { dur: 0.7, drop: 3.5 });
    } else if (custom === 'rose') {
      const rose = new THREE.Group();
      rose.scale.setScalar(1.75);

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

      const living = new THREE.Group();
      living.position.y = 0.22;
      rose.add(living);

      const stemMat = mat('#498244');
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.04, 0.32, 0.02),
        new THREE.Vector3(0.05, 0.66, -0.02),
        new THREE.Vector3(0.01, 0.94, 0)
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.032, 5, false), stemMat);
      living.add(stem);

      const thornGeo = new THREE.ConeGeometry(0.028, 0.09, 4);
      const thorn1 = new THREE.Mesh(thornGeo, stemMat);
      thorn1.position.set(-0.055, 0.36, 0.02);
      thorn1.rotation.z = 1.1;
      const thorn2 = new THREE.Mesh(thornGeo, stemMat);
      thorn2.position.set(0.065, 0.62, -0.02);
      thorn2.rotation.z = -1.1;
      living.add(thorn1, thorn2);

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

      const outerRed = mat('#b83535', { emissive: new THREE.Color('#b83535'), emissiveIntensity: 0.25 });
      const midRed = mat('#e04b44', { emissive: new THREE.Color('#e04b44'), emissiveIntensity: 0.45 });
      const coreRed = mat('#ff6e5e', { emissive: new THREE.Color('#ff5a4e'), emissiveIntensity: 0.7 });
      outerRed.userData.baseEmissive = 0.25;
      midRed.userData.baseEmissive = 0.45;
      coreRed.userData.baseEmissive = 0.7;
      mats.push(outerRed, midRed, coreRed);

      const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), coreRed);
      bud.scale.set(0.95, 1.45, 0.95);
      bud.position.y = 0.11;
      bloom.add(bud);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.035), midRed);
        pet.position.set(Math.cos(a) * 0.105, 0.1, Math.sin(a) * 0.105);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.32;
        bloom.add(pet);
      }

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.035), outerRed);
        pet.position.set(Math.cos(a) * 0.155, 0.08, Math.sin(a) * 0.155);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.62;
        bloom.add(pet);
      }

      const fallen = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.09), outerRed);
      fallen.position.set(0.32, 0.23, 0.24);
      fallen.rotation.y = 0.7;
      rose.add(fallen);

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

    let pl = { intensity: 0 };
    if (!minor) {
      pl = new THREE.PointLight(p.color, 0, 9, 2);
      pl.position.y = height * 0.6;
      group.add(pl);
    }

    const readyAt = buildCursor + (custom ? 0.75 : blocks.length * step + 0.55);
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
      localPos: S.pos.clone(),
      n: S.n,
      fwd: S.fwd,
      basePos: S.pos.clone(),
      wN: S.n.clone(),
      wFwd: S.fwd.clone()
    };
  });

  const readyTime = Math.max(startTime, ...Object.values(objs).map((o) => o.readyAt)) + 0.2;
  return { pickables, objs, readyTime };
}