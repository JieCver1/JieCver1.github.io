import * as THREE from 'three';
import { V3, glowMat, buildIn } from './utils.js';
import { PALETTE } from './palette.js';

/* =====================================================================
   THE CONSTELLATION — one star per event, joined in date order.
   Lightweight on purpose: it can hold hundreds of events.
   ===================================================================== */
function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.4 : 0.95, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1 });
  g.center();
  return g;
}

const dateKey = (e) => (e.date?.ongoing ? '9999' : String(e.date?.start || e.date?.end || '0000'));

export function createConstellation(ctx, entries, { startTime = 4 } = {}) {
  const geo = starGeometry();
  const sorted = [...entries].sort((a, b) => dateKey(a).localeCompare(dateKey(b))); // oldest first
  const objs = {}, pickables = [], points = [];
  let extent = 3;

  sorted.forEach((e, i) => {
    if (!e.color) e.color = PALETTE.accents.gold;
    const a = i * 0.95, r = 1.6 + i * 0.6;
    const pos = new V3(Math.cos(a) * r, Math.sin(i * 1.3) * 1.2, Math.sin(a) * r);
    extent = Math.max(extent, r + 1);
    points.push(pos.clone());

    const group = new THREE.Group();
    group.position.copy(pos);
    ctx.group.add(group);
    const m = glowMat(e.color, 1.8);
    m.userData.baseEmissive = 1.8;
    const star = new THREE.Mesh(geo, m);
    star.scale.setScalar(e.featured ? 1.0 : 0.7);
    star.userData.pid = e.id;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.pid = e.id;
    group.add(star, hit);
    pickables.push(star, hit);
    const light = { intensity: 0 }; // no real light per star, so hundreds of events stay fast
    buildIn(star, startTime + i * 0.12, { dur: 0.6, drop: 0 });

    const labelEl = document.createElement('div');
    labelEl.className = 'label' + (e.featured ? '' : ' minor');
    labelEl.textContent = e.short;
    document.body.appendChild(labelEl);

    objs[e.id] = {
      group, mats: [m], data: e, minor: !e.featured, planetId: ctx.id, height: 0.6, size: 1.6,
      labelEl, readyAt: startTime + i * 0.12 + 0.6, spinners: [{ mesh: star, baseY: 0, hover: false }], light,
      hoverAmt: 0, localPos: pos.clone(), n: new V3(0, 1, 0), fwd: new V3(0, 0, 1),
      basePos: pos.clone(), wN: new V3(0, 1, 0), wFwd: new V3(0, 0, 1)
    };
  });

  if (points.length > 1) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: PALETTE.ring, transparent: true, opacity: 0.45 })
    );
    ctx.group.add(line);
  }
  ctx.radius = extent;
  const readyTime = Math.max(startTime, ...Object.values(objs).map((o) => o.readyAt));
  return { objs, pickables, readyTime };
}
