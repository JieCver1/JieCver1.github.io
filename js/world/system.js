import * as THREE from 'three';
import { V3, buildIn } from './utils.js';
import { makeRingLine } from './palette.js';
import { createMiniPlanet, decoratePlanet, autoLayout } from './miniPlanet.js';
import { buildEverlightSanctuary } from './everlight.js';
import { createBuildings } from './buildings.js';
import { createConstellation } from './constellation.js';

/* =====================================================================
   THE SYSTEM — every category except home sits on one shared, slowly
   turning orbit around B-612. Each category is placed at its own fixed
   angle, so adding a new category never moves the existing ones.
   ===================================================================== */
export const SYSTEM_ORBIT = 46;

export function createSystem(scene, categories, { startTime = 3.2 } = {}) {
  const pivot = new THREE.Group();
  pivot.rotation.set(0.1, 0, 0.06);
  scene.add(pivot);
  const orbitLine = makeRingLine(SYSTEM_ORBIT, 0.16, 0.06);
  pivot.add(orbitLine);
  buildIn(orbitLine, startTime - 0.4, { dur: 1.6, drop: 0 });
  const holder = new THREE.Group();
  pivot.add(holder);

  const planets = {}, objs = {}, pickables = [], planetMeshes = [], updaters = [];
  let cursor = startTime, readyTime = startTime;

  for (const cat of categories) {
    if (cat.type === 'home' || !cat.entries.length) continue;
    const group = new THREE.Group();
    group.position.set(Math.cos(cat.angle) * SYSTEM_ORBIT, 0, Math.sin(cat.angle) * SYSTEM_ORBIT);
    holder.add(group);
    let ctx;

    if (cat.type === 'constellation') {
      ctx = { id: cat.id, group, radius: 3, mapK: 1 };
      const res = createConstellation(ctx, cat.entries, { startTime: cursor });
      Object.assign(objs, res.objs);
      pickables.push(...res.pickables);
      readyTime = Math.max(readyTime, res.readyTime);
    } else if (cat.type === 'everlight') {
      // the lighthouse takes the north pole; any further community entries are laid out around it
      const [lighthouse, ...rest] = cat.entries;
      const layout = autoLayout([{ id: '__lighthouse', featured: true }, ...rest], { minRadius: 3.6 });
      ctx = createMiniPlanet({ id: cat.id, radius: layout.radius, seed: cat.seed, delay: cursor, ring: true });
      group.add(ctx.group);
      const ev = buildEverlightSanctuary(ctx, { delay: cursor + 0.8 });
      updaters.push(ev.update);
      const occupied = [[ev.sanctuary.position.clone(), 2.2]];
      if (!lighthouse.color) lighthouse.color = '#f5c87a';
      ev.sanctuary.traverse((m) => { if (m.isMesh) { m.userData.pid = lighthouse.id; pickables.push(m); } });
      const labelEl = document.createElement('div');
      labelEl.className = 'label';
      labelEl.textContent = lighthouse.short;
      document.body.appendChild(labelEl);
      objs[lighthouse.id] = {
        group: ev.sanctuary, mats: [ev.orbMat], data: lighthouse, minor: false, planetId: cat.id,
        height: ev.height, size: ev.size, labelEl, readyAt: cursor + 1.6, spinners: [], light: { intensity: 0 },
        hoverAmt: 0, localPos: ev.sanctuary.position.clone(), n: new V3(0, 1, 0), fwd: new V3(0, 0, 1),
        basePos: new V3(), wN: new V3(0, 1, 0), wFwd: new V3(0, 0, 1)
      };
      if (rest.length) {
        const res = createBuildings(ctx, rest, { category: cat, positions: layout.positions, belt: layout.belt, startTime: cursor + 1.0 });
        Object.assign(objs, res.objs);
        pickables.push(...res.pickables);
        readyTime = Math.max(readyTime, res.readyTime);
        Object.values(res.objs).forEach((o) => occupied.push([o.localPos, o.size * 0.75 + 0.4]));
      }
      decoratePlanet(ctx, occupied, { delay: cursor + 0.6 });
      readyTime = Math.max(readyTime, cursor + 1.6);
    } else {
      const layout = autoLayout(cat.entries, { minRadius: 5 });
      ctx = createMiniPlanet({ id: cat.id, radius: layout.radius, seed: cat.seed, delay: cursor });
      group.add(ctx.group);
      const res = createBuildings(ctx, cat.entries, { category: cat, positions: layout.positions, belt: layout.belt, startTime: cursor + 0.8 });
      Object.assign(objs, res.objs);
      pickables.push(...res.pickables);
      readyTime = Math.max(readyTime, res.readyTime);
      const occupied = Object.values(res.objs).filter((o) => !o.inBelt).map((o) => [o.localPos, o.size * 0.75 + 0.4]);
      decoratePlanet(ctx, occupied, { delay: cursor + 0.6 });
    }

    if (ctx.mesh) planetMeshes.push(ctx.mesh);
    const labelEl = document.createElement('div');
    labelEl.className = 'label planet-label';
    labelEl.textContent = `${cat.icon} ${cat.nav}`;
    document.body.appendChild(labelEl);
    planets[cat.id] = { cat, group, ctx, labelEl, hoverAmt: 0, center: new V3() };
    cursor += 0.5;
  }

  return {
    pivot, holder, planets, objs, pickables, planetMeshes, readyTime,
    update(t, dt) {
      holder.rotation.y += 0.006 * dt;
      for (const u of updaters) u(t, dt);
    }
  };
}
