import * as THREE from 'three';
import { buildIn, noise3 } from './utils.js';
import { PALETTE } from './palette.js';

/* =====================================================================
   Everlight (Discord community): the lighthouse sanctuary on the north
   pole of a small planet. The planet itself comes from createMiniPlanet,
   so terrain, atmosphere and rings match B-612. All colours come from
   PALETTE — no separate colour scheme.
   ===================================================================== */
/* Everlight is a quiet satellite of B-612: a calm grey-blue sea, pale stone and sand, and a rocky
   island on the north pole for the lighthouse. Muted on purpose, so B-612 stays the colourful one. */
export const EVERLIGHT_ATMOSPHERE = [0.78, 0.82, 0.86];
export const EVERLIGHT_RING = 0xd6d6cf;
export function everlightTerrain(n, seed = 0) {
  const nz = noise3(n.x * 2.6 + seed, n.y * 2.6 - seed, n.z * 2.6 + seed * 0.5);
  if (n.y > 0.84) return { hex: nz > 0 ? '#8f8b85' : '#817d78', kind: 'rock' };   // the lighthouse rock
  if (n.y > 0.76) return { hex: '#c9c2b2', kind: 'sand' };                         // its beach
  if (nz > 0.62) return { hex: '#9ba08f', kind: 'grass' };                        // little islands
  if (nz > 0.5) return { hex: '#c9c2b2', kind: 'sand' };
  if (nz > 0.36) return { hex: '#8a989c', kind: 'water' };                        // shallows
  return { hex: nz < -0.3 ? '#4f5d66' : '#5d6b73', kind: 'water' };               // open sea
}

export function buildEverlightSanctuary(ctx, { delay = 4.2 } = {}) {
  const A = PALETTE.accents;
  const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });
  const ivoryMat = flat(PALETTE.ivory);
  const stoneMat = flat(PALETTE.stone);
  const goldMat = flat(A.amber, { roughness: 0.38 });
  const roofMat = flat('#b88f80'); // a soft, faded red
  const winMat = flat(PALETTE.glow, { emissive: new THREE.Color(PALETTE.glowDeep), emissiveIntensity: 2.0 });

  const sanctuary = new THREE.Group();
  sanctuary.position.y = ctx.radius - 0.08;
  ctx.group.add(sanctuary);

  // Stepped terrace plaza
  const terrace1 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.22, 8), stoneMat);
  terrace1.position.y = 0.11;
  const terrace2 = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.16, 0.20, 8), ivoryMat);
  terrace2.position.y = 0.30;
  sanctuary.add(terrace1, terrace2);

  // Two-tier lighthouse tower
  const towerLower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.85, 8), ivoryMat);
  towerLower.position.y = 0.80;
  const midTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.10, 8), goldMat);
  midTrim.position.y = 1.25;
  const towerUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, 0.72, 8), ivoryMat);
  towerUpper.position.y = 1.64;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.14, 8), goldMat);
  gallery.position.y = 2.05;
  sanctuary.add(towerLower, midTrim, towerUpper, gallery);
  for (const [y, r] of [[0.62, 0.58], [0.98, 0.52], [1.5, 0.43], [1.8, 0.4]]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.02, 0.14, 8), roofMat);
    band.position.y = y;
    sanctuary.add(band);
  }

  // Glowing windows
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.06), winMat);
    w1.position.set(Math.cos(a) * 0.51, 0.82, Math.sin(a) * 0.51);
    w1.rotation.y = -a + Math.PI / 2;
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.26, 0.06), winMat);
    w2.position.set(Math.cos(a) * 0.39, 1.64, Math.sin(a) * 0.39);
    w2.rotation.y = -a + Math.PI / 2;
    sanctuary.add(w1, w2);
  }

  // Lantern pillars around the light
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.60, 5), goldMat);
    pillar.position.set(Math.cos(a) * 0.38, 2.40, Math.sin(a) * 0.38);
    sanctuary.add(pillar);
  }

  // Spire roof + star finial
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.60, 0.82, 8), roofMat);
  spire.position.y = 3.08;
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  finial.position.y = 3.58;
  sanctuary.add(spire, finial);

  // The Everlight itself
  const orbMat = flat('#fff6cc', { emissive: new THREE.Color(PALETTE.glowDeep), emissiveIntensity: 2.4 });
  orbMat.userData.baseEmissive = 2.4;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), orbMat);
  orb.position.y = 2.40;
  const orbHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 14, 12),
    new THREE.MeshBasicMaterial({ color: PALETTE.glow, transparent: true, opacity: 0.30, depthWrite: false })
  );
  orbHalo.position.y = 2.40;
  sanctuary.add(orb, orbHalo);

  const beaconLight = new THREE.PointLight(PALETTE.glowDeep, 9, 14, 1.5);
  beaconLight.position.y = 2.45;
  sanctuary.add(beaconLight);

  // Four community cottages linked to the light by golden arcs
  const sparks = [];
  const arcMat = new THREE.MeshBasicMaterial({ color: PALETTE.glow, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const dist = 1.48;
    const hx = Math.cos(a) * dist, hz = Math.sin(a) * dist;

    const house = new THREE.Group();
    house.position.set(hx, -0.10, hz);
    house.rotation.y = -a;
    house.rotation.z = -0.36;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), ivoryMat);
    body.position.y = 0.17;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 4), roofMat);
    roof.position.y = 0.48;
    roof.rotation.y = Math.PI / 4;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.04), winMat);
    win.position.set(0, 0.18, 0.21);
    house.add(body, roof, win);
    sanctuary.add(house);

    const arcCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(hx * 0.92, 0.32, hz * 0.92),
      new THREE.Vector3(hx * 0.55, 1.65, hz * 0.55),
      new THREE.Vector3(Math.cos(a) * 0.36, 2.25, Math.sin(a) * 0.36)
    );
    sanctuary.add(new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 12, 0.018, 4, false), arcMat));

    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: '#fff1c2' }));
    sanctuary.add(spark);
    sparks.push({ mesh: spark, curve: arcCurve, phase: i * 1.57 });
  }

  // Tiny companion moonlet riding the ring
  let companionPivot = null;
  if (ctx.rings) {
    companionPivot = new THREE.Group();
    ctx.rings.add(companionPivot);
    const companion = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0),
      flat('#fff1c2', { emissive: new THREE.Color(PALETTE.glowDeep), emissiveIntensity: 1.4 }));
    companion.position.set(ctx.radius * 1.7, 0, 0); // ring plane is the rings group's xz plane
    companionPivot.add(companion);
  }

  // grow-in animation runs on an inner group, so hover lift on `sanctuary` never fights it
  const body = new THREE.Group();
  while (sanctuary.children.length) body.add(sanctuary.children[0]);
  sanctuary.add(body);
  buildIn(body, delay, { dur: 0.8, drop: 2 });

  return {
    sanctuary, orb, orbHalo, orbMat, sparks, companionPivot,
    height: 3.8, size: 3.2,
    update(t, dt) {
      orb.rotation.y += 1.6 * dt;
      orb.position.y = 2.40 + Math.sin(t * 2.4) * 0.06;
      orbHalo.scale.setScalar(1 + Math.sin(t * 3.0) * 0.15);
      if (companionPivot) companionPivot.rotation.y += 0.65 * dt;
      for (const sp of sparks) {
        const k = (t * 0.42 + sp.phase) % 1;
        sp.curve.getPoint(k, sp.mesh.position);
        sp.mesh.scale.setScalar(Math.sin(k * Math.PI) * 1.15);
      }
    }
  };
}
