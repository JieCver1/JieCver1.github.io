import * as THREE from 'three';
import { V3, buildIn } from './utils.js';
import { makeRingLine } from './palette.js';
import { createMiniPlanet, decoratePlanet, autoLayout } from './miniPlanet.js';
import { buildEverlightSanctuary } from './everlight.js';
import { createBuildings } from './buildings.js';

/* =====================================================================
   Everlight's moonlet: a small moon on a close orbit around B-612, with
   the lighthouse sanctuary on top. Same palette and atmosphere as B-612.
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
  const ctx = createMiniPlanet({ id: section.id, radius: layout.radius, seed: 1.7, delay: startTime, ring: true });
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

  return {
    group, ctx, objs, pickables, mesh: ctx.mesh, readyTime,
    center: () => group.getWorldPosition(new V3()),
    update(t, dt) {
      holder.rotation.y += 0.02 * dt;
      for (const u of updaters) u(t, dt);
    }
  };
}
