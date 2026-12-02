import * as THREE from 'three';
import { V3, DOT, buildIn, noise3 } from './utils.js';
import { makeRingLine, PALETTE } from './palette.js';
import { buildEverlightSanctuary } from './everlight.js';
import { createBuildings } from './buildings.js';

/* =====================================================================
   Everlight: a floating lighthouse rock that drifts on a close orbit
   around B-612. A slow light beam sweeps the dark, and a constellation
   of fireflies drifts around it — many small lights, one community.
   ===================================================================== */
export const MOONLET_ORBIT = 34;

// an irregular floating rock: flat grassy top, stone sides, a pointed underside
function makeRock() {
  const geo = new THREE.IcosahedronGeometry(2.6, 2);
  const p = geo.attributes.position;
  const v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    // the same noise for the same position keeps shared corners together (no cracks)
    const k = 1 + noise3(n.x * 2.2, n.y * 2.2, n.z * 2.2) * 0.18;
    v.multiplyScalar(k);
    if (v.y > 1.2) v.y = 1.2 + (v.y - 1.2) * 0.15;  // flatten the top
    if (v.y < 0) v.y *= 1.9;                         // stretch the underside into a point
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const cols = new Float32Array(p.count * 3);
  const c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3(), e1 = new V3(), e2 = new V3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    const normal = e1.subVectors(b, a).cross(e2.subVectors(d, a)).normalize();
    const y = (a.y + b.y + d.y) / 3;
    const hex = normal.y > 0.75 && y > 0.9 ? (noise3(a.x, a.z, 1) > 0 ? '#8f9a7e' : '#87917a')  // grass on top
      : y > -0.8 ? (noise3(a.x * 2, a.y * 2, a.z * 2) > 0 ? '#8a8580' : '#7a7670')                // stone sides
        : '#5f5b57';                                                                            // dark underside
    c.set(hex);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  geo.computeBoundingBox();
  return { mesh, top: geo.boundingBox.max.y };
}

// a cloud of fireflies drifting around the rock
function makeFireflies(count) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seeds = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = 2.8 + Math.random() * 3.6, y = -2.5 + Math.random() * 6.5;
    seeds.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: 0.3 + Math.random() * 0.6, p: Math.random() * 10 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.4, map: DOT, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending }));
  const warm = new THREE.Color('#ffe7a3'), green = new THREE.Color('#e6f5a8');
  const update = (t) => {
    for (let i = 0; i < count; i++) {
      const q = seeds[i];
      pos[i * 3] = q.x + Math.sin(t * q.s + q.p) * 0.7;
      pos[i * 3 + 1] = q.y + Math.sin(t * q.s * 1.3 + q.p * 2) * 0.45;
      pos[i * 3 + 2] = q.z + Math.cos(t * q.s * 0.9 + q.p) * 0.7;
      const glow = Math.max(0, Math.sin(t * (1.2 + q.s) + q.p * 3)); // each firefly blinks on and off
      const cc = i % 3 ? warm : green;
      col[i * 3] = cc.r * glow; col[i * 3 + 1] = cc.g * glow; col[i * 3 + 2] = cc.b * glow;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  };
  update(0);
  return { pts, update };
}

export function createMoonlet(scene, section, { startTime = 3.2 } = {}) {
  const pivot = new THREE.Group();
  pivot.rotation.set(0.18, 0, -0.1);
  scene.add(pivot);
  const orbitLine = makeRingLine(MOONLET_ORBIT, 0.14, 0.05);
  pivot.add(orbitLine);
  buildIn(orbitLine, startTime - 0.4, { dur: 1.4, drop: 0 });
  const holder = new THREE.Group();
  holder.rotation.y = 0.9;
  pivot.add(holder);
  const group = new THREE.Group();
  group.position.set(MOONLET_ORBIT, 0, 0);
  holder.add(group);

  // the rock floats inside its own group so it can bob gently
  const island = new THREE.Group();
  group.add(island);
  const rock = makeRock();
  rock.mesh.userData.planet = section.id;
  island.add(rock.mesh);
  buildIn(rock.mesh, startTime, { dur: 1.2, drop: 0 });
  // a few loose pebbles floating under the rock
  const pebbleM = new THREE.MeshStandardMaterial({ color: '#7a7670', flatShading: true });
  const pebbles = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.25, 0), pebbleM);
    const a = (i / 5) * Math.PI * 2;
    s.position.set(Math.cos(a) * 1.6, -3.6 - Math.random() * 1.2, Math.sin(a) * 1.6);
    island.add(s);
    pebbles.push({ s, y: s.position.y, p: Math.random() * 6 });
    buildIn(s, startTime + 0.4 + i * 0.05, { dur: 0.6, drop: 0 });
  }

  // `ctx` describes where things stand: the lighthouse sits on the rock's flat top
  const ctx = { id: section.id, group: island, radius: rock.top, mapK: 0.9, rings: null, mesh: rock.mesh };
  const objs = {}, pickables = [], updaters = [];
  let readyTime = startTime + 1.6;
  const [lighthouse, ...rest] = section.entries;

  if (lighthouse) {
    const ev = buildEverlightSanctuary(ctx, { delay: startTime + 0.8 });
    updaters.push(ev.update);
    if (!lighthouse.color) lighthouse.color = '#f5c87a';
    ev.sanctuary.traverse((m) => { if (m.isMesh) { m.userData.pid = lighthouse.id; pickables.push(m); } });
    const labelEl = document.createElement('div');
    labelEl.className = 'label';
    labelEl.textContent = `${section.icon} ${lighthouse.short}`;
    document.body.appendChild(labelEl);
    objs[lighthouse.id] = {
      group: ev.sanctuary, mats: [ev.orbMat], data: lighthouse, minor: false, planetId: section.id,
      height: ev.height, size: ev.size, labelEl, readyAt: startTime + 1.6, spinners: [], light: { intensity: 0 },
      hoverAmt: 0, localPos: ev.sanctuary.position.clone(), n: new V3(0, 1, 0), fwd: new V3(0, 0, 1),
      basePos: new V3(), wN: new V3(0, 1, 0), wFwd: new V3(0, 0, 1)
    };

    // a slow light beam sweeping out from the lamp
    const beamPivot = new THREE.Group();
    beamPivot.position.y = rock.top + 2.3;
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.75, 9, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: PALETTE.glow, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = Math.PI / 2;  // lay the cone on its side
    beam.position.x = 4.6;          // its tip sits at the lamp
    beamPivot.add(beam);
    island.add(beamPivot);
    buildIn(beam, startTime + 1.8, { dur: 0.8, drop: 0 });
    updaters.push((t, dt) => { beamPivot.rotation.y += dt * 0.6; });
  }
  // any further community entries float around the rock as small models
  if (rest.length) {
    const res = createBuildings(ctx, rest, { category: section, belt: rest, startTime: startTime + 1.0 });
    Object.assign(objs, res.objs);
    pickables.push(...res.pickables);
    readyTime = Math.max(readyTime, res.readyTime);
  }

  const flies = makeFireflies(150);
  group.add(flies.pts);
  buildIn(flies.pts, startTime + 1.2, { dur: 1.5, drop: 0 });
  updaters.push((t) => {
    flies.update(t);
    island.position.y = Math.sin(t * 0.6) * 0.25;
    for (const q of pebbles) if (q.s.userData.built) q.s.position.y = q.y + Math.sin(t * 0.9 + q.p) * 0.2;
  });

  return {
    group, ctx, objs, pickables, mesh: rock.mesh, readyTime,
    center: () => group.getWorldPosition(new V3()),
    update(t, dt) {
      holder.rotation.y += 0.02 * dt;
      for (const u of updaters) u(t, dt);
    }
  };
}
