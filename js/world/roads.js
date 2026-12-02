import * as THREE from 'three';
import { V3, mat, buildIn, surf } from './utils.js';

/* =====================================================================
   STONE PATHS on J-320: a ring of flagstones round the rose at the north pole,
   and a winding path of stepping stones from there to each landmark's door.
   Stones differ in size, shape and tone, with grass showing between them.
   Paths are worked out on the flat [x, z] map and wrapped onto the planet
   with `surf`. Stones are instanced, so they are cheap.
   ===================================================================== */

export const PLAZA_R = 2.6;          // radius of the stone ring around the rose
const STOP = 2.05;                   // paths stop this far from a building's centre (its doorstep)
const STONE_TONES = ['#eadab0', '#dccb9f', '#cfbd95', '#e3d6bb', '#c9bba3', '#d8cdb4'].map((c) => new THREE.Color(c));

// yaw (around a point's local up) that turns local +z toward map direction [dx, dz]
export function yawAlong(x, z, dx, dz) {
  const ph = Math.hypot(x, z) < 1e-6 ? Math.PI / 2 : Math.atan2(z, x);
  const L = Math.hypot(dx, dz) || 1;
  const f = (dx * Math.cos(ph) + dz * Math.sin(ph)) / L;
  const r = (dx * Math.sin(ph) - dz * Math.cos(ph)) / L;
  return Math.atan2(r, f);
}

// a seeded random so the cobbles are laid the same way every visit
const seeded = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

// Lay stones (each: map x, z, yaw, scale) as one instanced mesh, centred on the first stone's
// spot so the build-in animation grows it from there instead of from the planet's core.
function layStones(world, geo, material, stones, colours, delay) {
  const mesh = new THREE.InstancedMesh(geo, material, stones.length);
  const origin = surf(stones[Math.floor(stones.length / 2)].x, stones[Math.floor(stones.length / 2)].z, 0).pos;
  mesh.position.copy(origin);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), yq = new THREE.Quaternion(), sc = new V3(), Y = new V3(0, 1, 0);
  stones.forEach((s, i) => {
    const S = surf(s.x, s.z, s.lift ?? 0.01);
    q.copy(S.q).multiply(yq.setFromAxisAngle(Y, s.yaw || 0));
    sc.set(s.sx || 1, s.sy || 1, s.sz || 1);
    mesh.setMatrixAt(i, m.compose(S.pos.sub(origin), q, sc));
    if (colours) mesh.setColorAt(i, colours[i % colours.length]);
  });
  mesh.receiveShadow = true;
  world.add(mesh);
  buildIn(mesh, delay, { dur: 0.6, drop: 0 });
  return mesh;
}

// one flagstone: a squashed 6- or 7-sided slab, turned at random
function stone(r, x, z, size) {
  const sx = size * (0.85 + r() * 0.3), sz = size * (0.75 + r() * 0.3);
  return { x, z, yaw: r() * Math.PI * 2, sx, sz, sy: 0.8 + r() * 0.5, seven: r() < 0.45 };
}

// Build the stone ring and one path per landmark. `landmarks`: [{ id, pos: [x, z], bend }].
// Returns the path curves (for lamps and props along them) and points the tree scatter avoids.
export function buildRoads(world, landmarks) {
  const r = seeded(17);
  const geo6 = new THREE.CylinderGeometry(0.9, 1, 0.1, 6), geo7 = new THREE.CylinderGeometry(0.9, 1, 0.1, 7);
  const pebbleGeo = new THREE.DodecahedronGeometry(1, 0);
  const stoneM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  const pebbleM = mat('#b5a890', { roughness: 0.95 });
  const pathPoints = [];
  const lay = (stones, delay) => {
    const six = stones.filter((s) => !s.seven), seven = stones.filter((s) => s.seven);
    if (six.length) layStones(world, geo6, stoneM, six, STONE_TONES, delay);
    if (seven.length) layStones(world, geo7, stoneM, seven, STONE_TONES.slice().reverse(), delay + 0.05);
  };

  // the ring round the rose: crazy paving of big and small flagstones with grass between
  const plaza = [], pebbles = [];
  for (let rad = 1.15, ring = 0; rad < PLAZA_R; rad += 0.56, ring++) {
    const n = Math.floor((2 * Math.PI * rad) / 0.62);
    const off = r() * Math.PI;
    for (let i = 0; i < n; i++) {
      if (r() < 0.06) continue; // a missing stone, grass grows there
      const a = off + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.08, rr = rad + (r() - 0.5) * 0.1;
      plaza.push(stone(r, Math.cos(a) * rr, Math.sin(a) * rr, 0.22 + r() * 0.08));
    }
  }

  // the paths: a quadratic curve from the ring to the doorstep, bent a little sideways
  const roads = landmarks.map((lm, k) => {
    const [cx, cz] = lm.pos, L = Math.hypot(cx, cz), ux = cx / L, uz = cz / L;
    const P0 = [ux * (PLAZA_R - 0.15), uz * (PLAZA_R - 0.15)];
    const P2 = [cx - ux * STOP, cz - uz * STOP];
    const P1 = [(P0[0] + P2[0]) / 2 - uz * (lm.bend || 0), (P0[1] + P2[1]) / 2 + ux * (lm.bend || 0)];
    const at = (t) => [
      (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
      (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]
    ];
    const tangent = (t) => [
      2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]),
      2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])
    ];
    const len = Math.hypot(P2[0] - P0[0], P2[1] - P0[1]) * 1.05;
    const stones = [];
    const steps = Math.ceil(len / 0.62);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, [x, z] = at(t), [tx, tz] = tangent(t), tl = Math.hypot(tx, tz);
      const nx = -tz / tl, nz = tx / tl;
      if (i % 3 === 1) { // now and then two smaller stones side by side
        for (const o of [-0.2, 0.2]) {
          const j = o + (r() - 0.5) * 0.06;
          stones.push(stone(r, x + nx * j, z + nz * j, 0.17 + r() * 0.04));
        }
      } else {
        const j = (i % 2 ? 0.1 : -0.1) + (r() - 0.5) * 0.08; // the path wanders left and right
        stones.push(stone(r, x + nx * j, z + nz * j, 0.28 + r() * 0.08));
      }
      if (r() < 0.55) { // pebbles at the edge of the path
        const s = r() < 0.5 ? -1 : 1, d = 0.45 + r() * 0.2, sz = 0.05 + r() * 0.05;
        pebbles.push({ x: x + nx * s * d, z: z + nz * s * d, yaw: r() * 6, sx: sz, sz, sy: sz * 0.7, lift: 0.02 });
      }
      if (i % 2 === 0) pathPoints.push(surf(x, z).pos);
    }
    lay(stones, 1.3 + k * 0.12);
    return { id: lm.id, at, tangent, len, P0, P2 };
  });

  lay(plaza, 1.2);
  if (pebbles.length) layStones(world, pebbleGeo, pebbleM, pebbles, null, 1.5);
  for (let a = 0; a < Math.PI * 2; a += 0.5) pathPoints.push(surf(Math.cos(a) * 1.8, Math.sin(a) * 1.8).pos);
  return { roads, pathPoints, stoneMaterial: stoneM };
}
