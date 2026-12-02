import * as THREE from 'three';
import { V3, buildIn } from './utils.js';
import { makeRingLine } from './palette.js';
import { createMiniPlanet, decoratePlanet, autoLayout } from './miniPlanet.js';
import { buildEverlightSanctuary, everlightTerrain, EVERLIGHT_ATMOSPHERE, EVERLIGHT_RING } from './everlight.js';
import { glowMat, mat, randomDir } from './utils.js';
import { createBuildings } from './buildings.js';

/* =====================================================================
   Everlight's moonlet: a small ocean world on a close orbit around B-612,
   with a striped lighthouse on its rocky north island and buoys on the sea.
   ===================================================================== */
export const MOONLET_ORBIT = 34;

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

  const objs = {}, pickables = [], updaters = [];
  let readyTime = startTime + 1.6;
  const [lighthouse, ...rest] = section.entries;

  // the lighthouse takes the north pole; any further community entries are laid out around it
  const layout = autoLayout([{ id: '__lighthouse', featured: true }, ...rest], { minRadius: 3.6 });
  const ctx = createMiniPlanet({ id: section.id, radius: layout.radius, seed: 1.7, delay: startTime, ring: true,
    terrain: everlightTerrain, atmosphere: EVERLIGHT_ATMOSPHERE, ringColor: EVERLIGHT_RING });
  group.add(ctx.group);
  const occupied = [];

  if (lighthouse) {
    const ev = buildEverlightSanctuary(ctx, { delay: startTime + 0.8 });
    updaters.push(ev.update);
    occupied.push([ev.sanctuary.position.clone(), 2.2]);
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
  }
  if (rest.length) {
    const res = createBuildings(ctx, rest, { category: section, positions: layout.positions, belt: layout.belt, startTime: startTime + 1.0 });
    Object.assign(objs, res.objs);
    pickables.push(...res.pickables);
    readyTime = Math.max(readyTime, res.readyTime);
    Object.values(res.objs).forEach((o) => occupied.push([o.localPos, o.size * 0.75 + 0.4]));
  }
  decoratePlanet(ctx, occupied, { delay: startTime + 0.6 });

  // glowing buoys bobbing on the sea
  const buoys = [];
  for (let i = 0, tries = 0; i < 9 && tries < 400; tries++) {
    const n = randomDir();
    if (everlightTerrain(n, 1.7).kind !== 'water' || n.y > 0.6) continue;
    const b = new THREE.Group();
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 8), mat(i % 2 ? '#b88f80' : '#e8e4da')));
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), glowMat('#ffd27a', 2.2));
    light.position.y = 0.17;
    b.add(light);
    b.quaternion.setFromUnitVectors(new V3(0, 1, 0), n);
    b.position.copy(n).multiplyScalar(ctx.radius + 0.03);
    ctx.group.add(b);
    buoys.push({ b, n, phase: Math.random() * 6 });
    buildIn(b, startTime + 1.2 + i * 0.05, { dur: 0.5, drop: 0 });
    i++;
  }
  updaters.push((t) => {
    for (const { b, n, phase } of buoys) if (b.userData.built) b.position.copy(n).multiplyScalar(ctx.radius + 0.03 + Math.sin(t * 1.4 + phase) * 0.04);
  });

  return {
    group, ctx, objs, pickables, mesh: ctx.mesh, readyTime,
    center: () => group.getWorldPosition(new V3()),
    update(t, dt) {
      holder.rotation.y += 0.02 * dt;
      for (const u of updaters) u(t, dt);
    }
  };
}
