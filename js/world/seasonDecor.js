import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V3, mat, rand, buildIn } from './utils.js';

/* =====================================================================
   SEASON DETAILS on J-320: what makes each season itself, beyond colour.
     spring  blossom on the trees, tulips and daisies, butterflies
     summer  fruit on the trees, sunflowers, poppies, tall grass, butterflies
     autumn  fallen leaves under the trees, leaf piles, pumpkins, toadstools, hay
     winter  bare branches with snow, snow drifts, snow on rocks, lamps and benches
   Everything for one season is merged into a few meshes (one per colour), so
   hundreds of little details cost a handful of draw calls; only one season shows.
   Props elsewhere (village.js) register parts in SEASONAL to be shown or hidden.
   ===================================================================== */

export const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];
// meshes other modules hand over: shown only in winter, or hidden in winter
export const SEASONAL = { winterOnly: [], notWinter: [] };

const G = {
  ico: new THREE.IcosahedronGeometry(1, 0),
  sph: new THREE.SphereGeometry(1, 7, 5),
  box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 5),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 6),
  disc: new THREE.CylinderGeometry(1, 1, 1, 10),
  dome: new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
};

// collects transformed copies of geometry per colour, then builds one mesh per colour
class Merger {
  constructor() { this.byColor = new Map(); }
  add(geo, color, m) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    if (!this.byColor.has(color)) this.byColor.set(color, []);
    this.byColor.get(color).push(g);
  }
  build(parent) {
    const meshes = [];
    for (const [color, list] of this.byColor) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat(color));
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false;
      parent.add(mesh); meshes.push(mesh);
    }
    return meshes;
  }
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler();
// a local transform (position, rotation, scale) inside an anchor's frame
function at(A, p, r = [0, 0, 0], s = 1) {
  const sc = Array.isArray(s) ? new V3(...s) : new V3(s, s, s);
  return new THREE.Matrix4().multiplyMatrices(A, new THREE.Matrix4().compose(new V3(...p), _q.setFromEuler(_e.set(...r)), sc));
}
const pick = (list) => list[Math.floor(Math.random() * list.length)];
// a random point on the upper part of a crown of radius cr centred at height cy
function onCrown(cy, cr, low = -0.2) {
  const a = rand(0, Math.PI * 2), y = rand(low, 0.95), s = Math.sqrt(1 - y * y);
  return [Math.cos(a) * s * cr, cy + y * cr, Math.sin(a) * s * cr];
}

const BLOSSOM = ['#f7b6c9', '#fff2f6', '#ee9ab4', '#fbd3df'];
const TULIP = ['#e8505b', '#f7d774', '#f49ac1', '#b48ee0', '#ff9f5a'];
const AUTUMN = ['#e0913a', '#c9562f', '#f0c04a', '#b8682e', '#d9762f'];
const STEM = '#5f9a52', SNOW = '#f4f7fa', SNOW_SHADE = '#e2eaf2', BARK = '#5e4030';

/* ---------- the pieces, each added into a season's merger at an anchor matrix A ---------- */
const parts = {
  // trees
  blossom(M, A, { cy, cr }) {
    for (let i = 0; i < 11; i++) M.add(G.ico, BLOSSOM[i % 4], at(A, onCrown(cy, cr * 0.98, 0), [rand(0, 3), rand(0, 3), 0], rand(0.13, 0.2)));
  },
  fruit(M, A, { cy, cr }) {
    const c = pick(['#d9433a', '#f29a38', '#e8c43a']);
    for (let i = 0; i < 6; i++) M.add(G.sph, c, at(A, onCrown(cy, cr * 1.0, -0.5), [0, 0, 0], 0.085));
  },
  leafRing(M, A) {
    for (let i = 0; i < 12; i++) {
      const a = rand(0, Math.PI * 2), d = rand(0.25, 1.0);
      M.add(G.box, pick(AUTUMN), at(A, [Math.cos(a) * d, 0.03, Math.sin(a) * d], [rand(-0.2, 0.2), rand(0, 3), rand(-0.2, 0.2)], [0.16, 0.02, 0.11]));
    }
  },
  bareTree(M, A, { h }) {
    M.add(G.cyl, BARK, at(A, [0, h + 0.35, 0], [0, 0, 0], [0.08, 0.8, 0.08]));
    const n = 5 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3), y = h + 0.05 + (i % 3) * 0.22, L = rand(0.5, 0.75), tilt = rand(0.6, 0.95);
      const dx = Math.cos(a), dz = Math.sin(a), mx = dx * Math.sin(tilt) * L / 2, my = Math.cos(tilt) * L / 2, mz = dz * Math.sin(tilt) * L / 2;
      // a branch: a thin cylinder tilted outward toward angle a
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(mx, my, mz).normalize());
      const m = new THREE.Matrix4().multiplyMatrices(A, new THREE.Matrix4().compose(new V3(mx, y + my, mz), q, new V3(0.035, L, 0.035)));
      M.add(G.cyl, BARK, m);
      M.add(G.box, SNOW, at(A, [mx * 1.2, y + my * 1.2 + 0.05, mz * 1.2], [0, -a, 0], [0.22, 0.05, 0.07])); // snow on the branch
      M.add(G.cyl, BARK, at(A, [mx * 2, y + my * 2 + 0.08, mz * 2], [rand(-0.4, 0.4), 0, rand(-0.4, 0.4)], [0.018, 0.25, 0.018])); // a twig
    }
    M.add(G.ico, SNOW, at(A, [0, h + 0.78, 0], [0, 0, 0], [0.1, 0.06, 0.1]));
    M.add(G.ico, SNOW, at(A, [0, 0.03, 0], [0, 0, 0], [0.7, 0.08, 0.7])); // snow round the trunk
  },
  rockSnow(M, A, { size }) {
    M.add(G.ico, SNOW, at(A, [0, size * 0.42 + 0.1, 0], [0, rand(0, 3), 0], [size * 0.85, size * 0.22, size * 0.85]));
  },

  // spring ground
  tulips(M, A) {
    const c = pick(TULIP);
    for (let i = 0; i < 5; i++) {
      const x = rand(-0.3, 0.3), z = rand(-0.3, 0.3), h = rand(0.25, 0.4);
      M.add(G.cyl, STEM, at(A, [x, h / 2, z], [0, 0, 0], [0.014, h, 0.014]));
      M.add(G.sph, i === 4 ? pick(TULIP) : c, at(A, [x, h + 0.04, z], [0, 0, 0], [0.055, 0.08, 0.055]));
    }
    M.add(G.ico, STEM, at(A, [0.08, 0.06, 0], [0, 0, 0.4], [0.16, 0.05, 0.06]));
  },
  daisies(M, A) {
    for (let i = 0; i < 7; i++) {
      const x = rand(-0.4, 0.4), z = rand(-0.4, 0.4);
      M.add(G.disc, '#ffffff', at(A, [x, 0.1, z], [rand(-0.2, 0.2), 0, rand(-0.2, 0.2)], [0.06, 0.015, 0.06]));
      M.add(G.sph, '#f7c531', at(A, [x, 0.115, z], [0, 0, 0], [0.025, 0.015, 0.025]));
      M.add(G.cyl, STEM, at(A, [x, 0.05, z], [0, 0, 0], [0.01, 0.1, 0.01]));
    }
  },

  // summer ground
  sunflower(M, A) {
    const h = rand(0.9, 1.25);
    M.add(G.cyl, '#5f8a3a', at(A, [0, h / 2, 0], [0, 0, 0], [0.035, h, 0.035]));
    M.add(G.ico, '#6f9a45', at(A, [0.12, h * 0.45, 0], [0, 0, 0.5], [0.16, 0.04, 0.09]));
    M.add(G.ico, '#6f9a45', at(A, [-0.12, h * 0.6, 0], [0, 0, -0.5], [0.15, 0.04, 0.08]));
    const face = [Math.PI / 2 - 0.35, 0, 0];
    M.add(G.disc, '#f7c531', at(A, [0, h + 0.05, 0.04], face, [0.2, 0.03, 0.2]));
    M.add(G.disc, '#6b4226', at(A, [0, h + 0.07, 0.07], face, [0.09, 0.03, 0.09]));
  },
  poppies(M, A) {
    for (let i = 0; i < 5; i++) {
      const x = rand(-0.35, 0.35), z = rand(-0.35, 0.35), h = rand(0.22, 0.36);
      M.add(G.cyl, STEM, at(A, [x, h / 2, z], [0, 0, 0], [0.012, h, 0.012]));
      M.add(G.sph, i % 3 ? '#e2382f' : '#f06a3a', at(A, [x, h, z], [0, 0, 0], [0.07, 0.035, 0.07]));
    }
  },
  tallGrass(M, A) {
    for (let i = 0; i < 6; i++) {
      const h = rand(0.3, 0.55);
      M.add(G.cone, i % 2 ? '#7cb653' : '#9ac764', at(A, [rand(-0.2, 0.2), h / 2, rand(-0.2, 0.2)], [rand(-0.25, 0.25), 0, rand(-0.25, 0.25)], [0.045, h, 0.045]));
    }
  },

  // autumn ground
  leafPile(M, A) {
    for (let i = 0; i < 10; i++) {
      const a = rand(0, 6.28), d = rand(0, 0.32);
      M.add(G.ico, pick(AUTUMN), at(A, [Math.cos(a) * d, 0.05 + (0.32 - d) * 0.35, Math.sin(a) * d], [rand(0, 3), rand(0, 3), 0], [rand(0.12, 0.18), 0.07, rand(0.12, 0.18)]));
    }
  },
  pumpkins(M, A) {
    const n = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const s = i ? 0.15 : 0.22, x = i ? 0.3 : 0;
      M.add(G.sph, i ? '#f2a03d' : '#e8862e', at(A, [x, s * 0.7, 0], [0, rand(0, 3), 0], [s, s * 0.72, s]));
      M.add(G.cyl, '#6b5a2e', at(A, [x, s * 1.4, 0], [0.2, 0, 0.1], [0.025, 0.1, 0.025]));
    }
    M.add(G.ico, '#5f8a3a', at(A, [-0.18, 0.04, 0.1], [0, 0.4, 0], [0.12, 0.03, 0.08]));
  },
  toadstools(M, A) {
    for (let i = 0; i < 3; i++) {
      const x = rand(-0.25, 0.25), z = rand(-0.25, 0.25), h = rand(0.14, 0.26), r = rand(0.09, 0.14);
      M.add(G.cyl, '#f1e7d6', at(A, [x, h / 2, z], [0, 0, 0], [0.03, h, 0.03]));
      M.add(G.dome, '#d0412f', at(A, [x, h, z], [0, 0, 0], [r, r * 0.75, r]));
      M.add(G.sph, '#ffffff', at(A, [x + r * 0.4, h + r * 0.5, z], [0, 0, 0], 0.02));
      M.add(G.sph, '#ffffff', at(A, [x - r * 0.3, h + r * 0.55, z + r * 0.3], [0, 0, 0], 0.018));
    }
  },
  hayBale(M, A) {
    M.add(G.disc, '#d9b45a', at(A, [0, 0.26, 0], [0, 0, Math.PI / 2], [0.28, 0.5, 0.28]));
    M.add(G.disc, '#c49a45', at(A, [0, 0.26, 0], [0, 0, Math.PI / 2], [0.2, 0.51, 0.2]));
  },

  // winter ground
  drift(M, A) {
    M.add(G.ico, SNOW, at(A, [0, 0.03, 0], [0, rand(0, 3), 0], [rand(0.45, 0.75), rand(0.12, 0.2), rand(0.35, 0.55)]));
    M.add(G.ico, SNOW_SHADE, at(A, [rand(0.25, 0.45), 0.02, rand(-0.2, 0.2)], [0, rand(0, 3), 0], [0.3, 0.1, 0.25]));
  },
  snowyBush(M, A) {
    M.add(G.ico, '#4f7f5a', at(A, [0, 0.18, 0], [0, 0, 0], [0.28, 0.22, 0.28]));
    M.add(G.ico, SNOW, at(A, [0, 0.32, 0], [0, 0, 0], [0.24, 0.1, 0.24]));
  }
};

function butterfly(color) {
  const g = new THREE.Group(), m = mat(color, { side: THREE.DoubleSide });
  const L = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.008, 0.1), m), Rw = L.clone();
  L.geometry.translate(0.06, 0, 0); // hinge at the body
  const pivotL = new THREE.Group(), pivotR = new THREE.Group();
  pivotL.add(L); pivotR.add(Rw); pivotR.rotation.y = Math.PI;
  g.add(pivotL, pivotR, new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.09), mat('#3a2e28')));
  g.userData.wings = [pivotL, pivotR];
  return g;
}

export function createSeasonDecor(world) {
  const M = Object.fromEntries(SEASON_KEYS.map((k) => [k, new Merger()]));
  const anchor = (pos, q) => new THREE.Matrix4().compose(pos, q, new V3(1, 1, 1));
  const flutter = [];
  let meshes = null, shown = null;

  return {
    // a tree from the scatter: obj placed on the planet; round trees change with the seasons
    tree(obj, info) {
      const A = anchor(obj.position, obj.quaternion);
      if (info.round) {
        parts.blossom(M.spring, A, info);
        if (Math.random() < 0.6) parts.fruit(M.summer, A, info);
        parts.leafRing(M.autumn, A, info);
        parts.bareTree(M.winter, A, info);
      } else {
        M.winter.add(G.ico, SNOW, at(A, [0, 0.03, 0], [0, 0, 0], [0.6, 0.07, 0.6]));
      }
    },
    rock(obj, size) { parts.rockSnow(M.winter, anchor(obj.position, obj.quaternion), { size }); },
    // a free spot on the ground: what grows there in each season
    spot(pos, q, i) {
      const A = anchor(pos, q);
      [parts.tulips, parts.daisies, parts.tulips][i % 3](M.spring, A);
      [parts.tallGrass, parts.poppies, parts.tallGrass, parts.sunflower][i % 4](M.summer, A);
      [parts.leafPile, parts.toadstools, parts.leafPile, parts.pumpkins, parts.leafPile, parts.hayBale][i % 6](M.autumn, A);
      [parts.drift, parts.drift, parts.snowyBush][i % 3](M.winter, A);
      if (i % 5 === 0 && flutter.length < 14) {
        const b = butterfly(pick(['#f7c531', '#f49ac1', '#86b6d6', '#ffffff', '#ff9f5a']));
        b.visible = false; world.add(b);
        const n = pos.clone().normalize(), t1 = new V3(1, 0, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
        flutter.push({ b, pos: pos.clone(), n, t1, t2, ph: rand(0, 6.28), sp: rand(0.5, 0.9) });
      }
    },
    // snow piled round a building's base in winter
    around(basePos, radius) {
      const n = basePos.clone().normalize(), t1 = new V3(1, 0, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + rand(-0.2, 0.2), d = radius * rand(0.95, 1.15);
        const p = basePos.clone().addScaledVector(t1, Math.cos(a) * d).addScaledVector(t2, Math.sin(a) * d).setLength(basePos.length() - 0.02);
        const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), p.clone().normalize());
        parts.drift(M.winter, anchor(p, q));
      }
    },
    finish() {
      meshes = Object.fromEntries(SEASON_KEYS.map((k) => [k, M[k].build(world)]));
      // merged in planet space, so they grow out with the planet as it builds
      for (const k of SEASON_KEYS) meshes[k].forEach((m) => buildIn(m, 2.6, { dur: 1.0, drop: 0 }));
    },
    show(season) { // 'christmas' shows winter
      const s = season === 'christmas' ? 'winter' : season;
      shown = s;
      for (const k of SEASON_KEYS) meshes[k].forEach((m) => { m.visible = k === s; });
      SEASONAL.winterOnly.forEach((m) => { m.visible = s === 'winter'; });
      SEASONAL.notWinter.forEach((m) => { m.visible = s !== 'winter'; });
      flutter.forEach((f) => { f.b.visible = s === 'spring' || s === 'summer'; });
    },
    update(dt, t) {
      if (shown !== 'spring' && shown !== 'summer') return;
      for (const f of flutter) {
        f.b.visible = t > 4; // after the planet has built
        const k = t * f.sp + f.ph;
        f.b.position.copy(f.pos)
          .addScaledVector(f.n, 0.55 + Math.sin(k * 2.3) * 0.2)
          .addScaledVector(f.t1, Math.cos(k) * 0.7)
          .addScaledVector(f.t2, Math.sin(k * 1.3) * 0.7);
        f.b.lookAt(f.b.position.clone().addScaledVector(f.t1, -Math.sin(k)).addScaledVector(f.t2, Math.cos(k * 1.3)));
        const flap = Math.sin(t * 16 + f.ph) * 0.9;
        f.b.userData.wings[0].rotation.z = flap; f.b.userData.wings[1].rotation.z = flap;
      }
    }
  };
}
