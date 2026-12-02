import * as THREE from 'three';
import { V3, UP, R, mat, glowMat, box, rand, noise3, buildIn, surf, surfN, randomDir, biome } from './utils.js';
import { makeAtmosphere, PALETTE } from './palette.js';
import { buildRoads } from './roads.js';
import { buildVillage } from './village.js';
import { buildChristmas } from './christmas.js';
import { createSeasonDecor } from './seasonDecor.js';

export function createPlanetAndProps(world, projects, projectObjs) {
  const planet = (() => {
    const geo = new THREE.IcosahedronGeometry(R, 10);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3();
    const faces = []; // each face's terrain kind and colour slot, so seasons.js can recolour it
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
      const n = a.add(b).add(d).normalize();
      const bi = biome(n);
      faces.push({
        kind: bi.kind, idx: Math.max(0, PALETTE.terrain[bi.kind].indexOf(bi.hex)),
        p: noise3(n.x * 7 + 3, n.y * 7, n.z * 7 - 2), // finer patches: snow drifts, dry grass, fallen leaves
        rnd: Math.random()                              // single faces: flowers, sparkles, bare earth
      });
      c.set(bi.hex);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }));
    mesh.receiveShadow = true;
    mesh.userData.faces = faces;
    world.add(mesh);
    buildIn(mesh, 0.1, { dur: 1.3, drop: 0 });
    return mesh;
  })();

  // soft glowing atmosphere
  const atmosphere = makeAtmosphere(R * 1.1);
  world.add(atmosphere);
  buildIn(atmosphere, 0.6, { dur: 1.4, drop: 0 });

  // the plaza round the rose and a cobbled road to each landmark's door, each bent a little to
  // steer round the story props (fox, volcanoes, baobabs, sheep)
  const landmarkList = projects.filter((p) => p.id.startsWith('lm-'));
  const ROAD_BENDS = { 'lm-projects': -0.7, 'lm-research': -0.5, 'lm-notes': -1.0, 'lm-experience': 0.5, 'lm-events': 0.6 };
  const { roads, pathPoints } = buildRoads(world, landmarkList.map((p) => ({ id: p.id, pos: p.pos, bend: ROAD_BENDS[p.id] || 0 })));

  /* ---------- a little story: rose, volcanoes, baobabs, fox, lamp, sunset chair, sheep ---------- */
  const propSpots = [];
  const story = { smokes: [], tails: [], lamps: [], fox: null, prince: null, baobabLeaves: [] };

  // yaw (around the local up axis) that turns a prop at map point `from` to face map point `to`
  function yawToward(from, to) {
    const ph = Math.hypot(from[0], from[1]) < 1e-6 ? Math.PI / 2 : Math.atan2(from[1], from[0]);
    const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz) || 1;
    const f = (dx * Math.cos(ph) + dz * Math.sin(ph)) / L;
    const r = (dx * Math.sin(ph) - dz * Math.cos(ph)) / L;
    return Math.atan2(r, f);
  }
  function placeProp(obj, x, z, { yaw = 0, footprint = 1.4, delay = 2.6 } = {}) {
    const S = surf(x, z, -0.02);
    obj.position.copy(S.pos);
    obj.quaternion.copy(S.q).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw));
    obj.traverse(m => { if (m.isMesh && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } });
    world.add(obj);
    propSpots.push([S.pos.clone(), footprint]);
    buildIn(obj, delay, { dur: 0.7, drop: 2, dir: S.n });
    return obj;
  }

  function makeRose() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.16, 12), mat('#b08a5a')));
    g.children[0].position.y = 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.8, 5), mat('#4f8a4a')); stem.position.y = 0.56;
    const leaf1 = box(0.24, 0.04, 0.1, '#5f9a52', 0.11, 0.5, 0); leaf1.rotation.z = 0.5;
    const leaf2 = box(0.24, 0.04, 0.1, '#5f9a52', -0.11, 0.66, 0); leaf2.rotation.z = -0.5;
    const red = mat('#d9524a', { emissive: new THREE.Color('#d9524a'), emissiveIntensity: 0.35 });
    const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), red); bud.position.y = 1.04; bud.scale.y = 1.25;
    g.add(stem, leaf1, leaf2, bud);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pet = box(0.15, 0.2, 0.05, red, Math.cos(a) * 0.13, 1.0, Math.sin(a) * 0.13);
      pet.rotation.y = -a + Math.PI / 2; pet.rotation.x = -0.35;
      g.add(pet);
    }
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false }));
    glass.scale.y = 2.0; glass.position.y = 0.16;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat('#e6f6ff')); knob.position.y = 1.43;
    g.add(glass, knob);
    return g;
  }

function makeLittlePrince() {
    const g = new THREE.Group();
    const Coat = '#4e8a5c';      // classic green greatcoat
    const CoatDk = '#376643';    // trousers / shadows
    const Skin = '#f7d2ae';
    const Cheek = '#eda08a';
    const Hair = '#f7cf52';      // golden wheat hair
    const HairHi = '#ffe27a';    // brighter curl highlights
    const Scarf = '#ffd24c';     // flowing yellow scarf
    const Belt = '#d9524a';      // crimson sash
    const Gold = '#f2c14e';      // epaulets & buttons
    const Boot = '#4a3528';

    // 1. Seated legs (bent knees, boots resting on the planet)
    for (const sx of [-0.095, 0.095]) {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.30, 8), mat(CoatDk));
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(sx, 0.065, 0.14);
      g.add(thigh);

      const shin = new THREE.Group();
      shin.position.set(sx, 0.07, 0.28);
      shin.rotation.x = 0.38;

      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.20, 8), mat(CoatDk));
      calf.position.set(0, -0.09, 0.01);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.15), mat(Boot));
      boot.position.set(0, -0.19, 0.035);
      shin.add(calf, boot);
      g.add(shin);
    }

    // 2. Torso (tapered coat, crimson sash, gold epaulets)
    const torso = new THREE.Group();
    torso.position.set(0, 0.12, -0.02);
    torso.rotation.x = -0.08;
    g.add(torso);

    // Flared greatcoat body
    const coatBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.19, 0.44, 10), mat(Coat));
    coatBody.scale.set(1.12, 1, 0.85);
    coatBody.position.y = 0.22;
    torso.add(coatBody);

    // Crimson waist sash + knot
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.172, 0.075, 10), mat(Belt));
    sash.scale.set(1.12, 1, 0.86);
    sash.position.y = 0.08;
    torso.add(sash);

    // Gold buttons & shoulder epaulets
    for (const by of [0.20, 0.31]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), mat(Gold));
      btn.position.set(0, by, 0.145);
      torso.add(btn);
    }
    for (const sx of [-0.18, 0.18]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.13), mat(Gold));
      ep.position.set(sx, 0.42, 0);
      ep.rotation.z = sx > 0 ? -0.25 : 0.25;
      torso.add(ep);
    }

    // 3. Arms bracing gently behind him
    for (const sx of [-0.20, 0.20]) {
      const arm = new THREE.Group();
      arm.position.set(sx, 0.39, -0.01);
      arm.rotation.z = sx > 0 ? -0.24 : 0.24;
      arm.rotation.x = 0.30;

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.30, 8), mat(Coat));
      sleeve.position.y = -0.15;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), mat(Gold));
      cuff.position.y = -0.28;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), mat(Skin));
      hand.position.y = -0.33;
      arm.add(sleeve, cuff, hand);
      torso.add(arm);
    }

    // 4. Head & sculpted windswept golden hair
    const head = new THREE.Group();
    head.position.set(0, 0.60, 0.01);
    head.rotation.x = -0.14;
    torso.add(head);

    // Soft rounded low-poly face
    const face = new THREE.Mesh(new THREE.IcosahedronGeometry(0.155, 1), mat(Skin));
    face.scale.set(0.96, 1.04, 0.96);
    head.add(face);

    // Eyes + catchlights + rosy cheeks
    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 6, 6), mat('#2f2420'));
      eye.position.set(sx, 0.01, 0.142);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 4, 4), mat('#ffffff'));
      glint.position.set(sx + 0.006, 0.016, 0.158);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), mat(Cheek));
      cheek.scale.set(1.2, 0.7, 0.4);
      cheek.position.set(sx * 1.45, -0.025, 0.132);
      head.add(eye, glint, cheek);
    }

    // Layered golden hair crown & swept curls
    const hairMain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.172, 1), mat(Hair));
    hairMain.position.set(0, 0.045, -0.025);
    hairMain.scale.set(1.04, 0.95, 1.06);
    head.add(hairMain);

    // Windswept golden tufts around forehead & crown
    const tufts = [
      // [x, y, z, radius, rx, rz, bright]
      [ 0.00, 0.17,  0.03, 0.075,  0.3, -0.2, true],
      [-0.08, 0.15,  0.06, 0.065,  0.4,  0.4, false],
      [ 0.08, 0.16,  0.05, 0.068,  0.3, -0.5, true],
      [-0.12, 0.09,  0.08, 0.055,  0.5,  0.6, false],
      [ 0.12, 0.10,  0.07, 0.055,  0.4, -0.6, false],
      [ 0.02, 0.13,  0.12, 0.052,  0.7, -0.3, true],  // front fringe curl
      [-0.06, 0.12,  0.11, 0.048,  0.6,  0.3, false],
      [ 0.00, 0.08, -0.15, 0.085, -0.4,  0.0, false]  // back curls
    ];
    for (const [tx, ty, tz, tr, rx, rz, hi] of tufts) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(tr, tr * 2.1, 5), mat(hi ? HairHi : Hair));
      tuft.position.set(tx, ty, tz);
      tuft.rotation.set(rx, 0, rz);
      head.add(tuft);
    }

    // 5. Coiled yellow scarf + two segmented fluttering tails
    const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.045, 7, 14), mat(Scarf));
    neckScarf.rotation.x = Math.PI / 2;
    neckScarf.position.set(0, 0.45, 0);
    torso.add(neckScarf);

    const scarfTail1 = new THREE.Group();
    scarfTail1.position.set(0.08, 0.43, -0.12);
    scarfTail1.rotation.set(0.45, -0.18, 0);
    scarfTail1.add(
      box(0.10, 0.028, 0.26, Scarf, 0, 0, -0.13),
      box(0.11, 0.025, 0.24, '#ffe074', 0.01, -0.02, -0.36)
    );

    const scarfTail2 = new THREE.Group();
    scarfTail2.position.set(-0.04, 0.41, -0.12);
    scarfTail2.rotation.set(0.54, 0.12, 0);
    scarfTail2.add(
      box(0.085, 0.025, 0.22, '#f5be3b', 0, 0, -0.11),
      box(0.095, 0.022, 0.20, Scarf, -0.01, -0.02, -0.30)
    );
    torso.add(scarfTail1, scarfTail2);

    story.prince = { root: g, torso, head, scarfTail1, scarfTail2 };
    return g;
  }

  // (the Little Prince is placed once, further down, where he is also clickable for "About me")

  function makeVolcano(active, sc = 1) {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.75 * sc, 0.75 * sc, 8), mat('#8a6a55'));
    cone.position.y = 0.375 * sc;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * sc, 0.2 * sc, 0.05, 8), active ? glowMat('#ff9a4a', 1.6) : mat('#4a3a33'));
    rim.position.y = 0.76 * sc;
    g.add(cone, rim);
    if (active) {
      const puffs = [];
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#d8d2c8', transparent: true, opacity: 0.5, flatShading: true, depthWrite: false }));
        g.add(p); puffs.push(p);
      }
      story.smokes.push({ top: 0.8 * sc, puffs, off: Math.random() });
    }
    return g;
  }
  function makeBaobab(sc = 1) {
    const g = new THREE.Group();
    const bark = mat('#9c7b5a'), leaf = mat('#7a9a52');
    story.baobabLeaves.push(leaf); // seasons.js recolours it
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.5 * sc, 1.7 * sc, 7), bark);
    trunk.position.y = 0.85 * sc; g.add(trunk);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.1 * sc, 0.7 * sc, 5), bark);
      br.position.set(Math.cos(a) * 0.25 * sc, 1.85 * sc, Math.sin(a) * 0.25 * sc);
      br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * sc, 0), leaf);
      top.scale.y = 0.5; top.position.set(Math.cos(a) * 0.55 * sc, 2.15 * sc, Math.sin(a) * 0.55 * sc);
      g.add(br, top);
    }
    return g;
  }
function makeFox() {
  const g = new THREE.Group();
  const O = '#e8894a', Wt = '#f6efe4', Dk = '#3a2c28';

  // Body + chest ruff
  g.add(
    box(0.34, 0.3, 0.7, O, 0, 0.42, 0),
    box(0.26, 0.2, 0.12, Wt, 0, 0.42, 0.36)
  );

  // Head group (slight attentive bob/turn while patrolling)
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0.42);
  head.add(box(0.32, 0.28, 0.3, O, 0, 0, 0));
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), mat(Wt));
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.06, 0.24);
  head.add(snout, box(0.06, 0.06, 0.06, Dk, 0, -0.05, 0.37));
  for (const sx of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), mat(O));
    ear.position.set(sx, 0.23, 0);
    head.add(ear, box(0.05, 0.05, 0.02, Dk, sx * 0.8, 0.06, 0.16));
  }
  g.add(head);

  // Four pivoted legs for a trotting gait
  const legs = [];
  for (const [sx, sz, phase] of [
    [-0.11,  0.24, 0],           // front-left
    [ 0.11,  0.24, Math.PI],     // front-right
    [-0.11, -0.24, Math.PI],     // back-left
    [ 0.11, -0.24, 0]            // back-right
  ]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx, 0.3, sz);
    const legMesh = box(0.07, 0.3, 0.07, Dk, 0, -0.15, 0);
    legPivot.add(legMesh);
    g.add(legPivot);
    legs.push({ pivot: legPivot, phase });
  }

  // Bushy tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.5, -0.35);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 5), mat(O));
  tail.rotation.x = -1.16;
  tail.position.set(0, 0.12, -0.27);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 5), mat(Wt));
  tip.rotation.x = -1.16;
  tip.position.set(0, 0.26, -0.58);
  tailPivot.add(tail, tip);
  g.add(tailPivot);
  story.tails.push(tailPivot);

  story.fox = {
      root: g,
      head,
      legs,
      angle: 0.8,
      radius: 3.6,
      speed: 0.38,
      seedA: Math.random() * 10,
      seedB: Math.random() * 10
    };
  return g;
}
  function makeLamp() {
    const g = new THREE.Group();
    const D = '#3a3a48';
    g.add(box(0.32, 0.15, 0.32, D, 0, 0.075, 0));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 2.0, 6), mat(D)); pole.position.y = 1.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 4), mat(D)); cap.position.y = 2.48; cap.rotation.y = Math.PI / 4;
    const lm = glowMat('#ffd27a', 2.0);
    const lantern = box(0.26, 0.3, 0.26, lm, 0, 2.24, 0);
    const light = new THREE.PointLight('#ffc46b', 0, 9, 2); light.position.y = 2.2;
    g.add(pole, cap, lantern, light);
    story.lamps.push({ mat: lm, light, off: 0 });
    return g;
  }
  function makeChair() {
    const g = new THREE.Group(), W = '#a8764a';
    g.add(box(0.5, 0.06, 0.5, W, 0, 0.42, 0), box(0.5, 0.5, 0.06, W, 0, 0.7, -0.22));
    for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) g.add(box(0.05, 0.42, 0.05, W, x, 0.21, z));
    return g;
  }
  function makeSheep() {
    const g = new THREE.Group();
    const wool = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), mat('#f4f1ea')); wool.scale.set(1.15, 0.9, 1.25); wool.position.y = 0.45;
    g.add(wool, box(0.18, 0.2, 0.22, '#3a3230', 0, 0.55, 0.38), box(0.12, 0.04, 0.06, '#3a3230', 0.13, 0.6, 0.34), box(0.12, 0.04, 0.06, '#3a3230', -0.13, 0.6, 0.34));
    for (const x of [-0.13, 0.13]) for (const z of [-0.18, 0.18]) g.add(box(0.06, 0.25, 0.06, '#3a3230', x, 0.13, z));
    // ...and the box it came in, with air holes
    const crate = box(0.55, 0.45, 0.55, '#c49a62', 0.75, 0.225, -0.1);
    g.add(crate);
    for (const hx of [-0.14, 0, 0.14]) g.add(box(0.06, 0.06, 0.02, '#3a2c28', 0.75 + hx, 0.3, 0.18));
    return g;
  }

  // map spots chosen between the stone paths, so nothing overlaps the projects
  
  placeProp(makeFox(), 3.6, 0, { footprint: 1.0, delay: 2.9 })
  placeProp(makeVolcano(true, 1.0), 6.2, -1.1, { footprint: 1.2, delay: 2.5 });
  placeProp(makeVolcano(true, 0.8), 6.4, 0.8, { footprint: 1.1, delay: 2.6 });
  placeProp(makeVolcano(false, 0.7), 4.9, -0.1, { footprint: 1.0, delay: 2.7 });
  placeProp(makeBaobab(1.0), -5.6, -0.4, { footprint: 1.8, delay: 2.5 });
  placeProp(makeBaobab(0.7), -4.2, 1.2, { footprint: 1.4, delay: 2.6 });
  placeProp(makeBaobab(0.5), -10.2, 2.6, { footprint: 1.2, delay: 2.7 });
  placeProp(makeLamp(), 0.4, -6.2, { footprint: 1.0, delay: 2.8 });
  placeProp(makeChair(), -3.2, -8.4, { yaw: yawToward([-3.2, -8.4], [-2.9, -9.4]), footprint: 1.0, delay: 3.0 });
  placeProp(makeSheep(), -4.6, 8.0, { yaw: 0.6, footprint: 1.6, delay: 3.1 });

  // lamp posts, a signpost, benches, flower beds and bushes along the roads and round the plaza
  buildVillage(placeProp, roads, landmarkList);

  // Christmas decorations, hidden until the Christmas season (seasons.js)
  const christmas = buildChristmas(placeProp, roads, world);
  story.stars = christmas.spin;
  story.santa = christmas.flight;
  

  /* ---------- trees, rocks and magic flora all around the planet ---------- */
  const leaves = { crowns: [], baobab: story.baobabLeaves }, snowCaps = [];
  const decor = createSeasonDecor(world);
  {
    const occupied = Object.values(projectObjs).map(o => [o.basePos, o.size * 0.75 + 0.6]).concat(propSpots);
    const free = (pt, d) => !occupied.some(([q, r]) => q.distanceTo(pt) < r + d) && !pathPoints.some(q => q.distanceTo(pt) < 0.9 + d);
    const trunkM = mat('#6b4632');
    // round and cone trees keep separate leaf materials, so a season can colour them apart
    // (autumn turns the round ones orange while the pines stay green); slots: A, B, blossom, magic
    leaves.round = ['#4f9a5b', '#3f8058', '#efb592', '#3f7f78'].map((c) => mat(c));
    leaves.cone = ['#4f9a5b', '#3f8058', '#efb592', '#3f7f78'].map((c) => mat(c));
    const snowM = mat('#f6f8fa');
    const rockM = mat('#857d72');
    const shroomStem = mat('#efe6d6');
    const shroomCaps = ['#ffc46b', '#ffa77a', '#a8e6da'].map(c => glowMat(c, 1.2));
    const crystalM = ['#ffd98a', '#a8e6da', '#f5b38f'].map(c => glowMat(c, 1.0));

    const princeObj = placeProp(makeLittlePrince(), 2.15, 0.55, {
    yaw: yawToward([2.15, 0.55], [0, 0]) + Math.PI,
    footprint: 0.9,
    delay: 2.4
  });
    princeObj.traverse((m) => { if (m.isMesh) m.userData.pid = 'about'; });

    const place = (obj, n, lift, delay, footprint) => {
      const S = surfN(n, lift);
      obj.position.copy(S.pos); obj.quaternion.copy(S.q);
      world.add(obj);
      occupied.push([S.pos.clone(), footprint]);
      buildIn(obj, delay, { dur: 0.6, drop: 0 });
    };

    let tries = 0, trees = 0, flora = 0, rocks = 0;
    while ((trees < 90 || flora < 26 || rocks < 22) && tries < 4000) {
      tries++;
      const n = randomDir();
      const pt = n.clone().multiplyScalar(R);
      const b = biome(n);
      if (b.kind === 'water') continue;
      if (!free(pt, 0.8)) continue;
      const delay = 1.6 + Math.random() * 1.8;
      if (b.kind === 'magic' && flora < 26) {
        const g = new THREE.Group();
        if (Math.random() < 0.5) { // glowing mushroom
          const h = rand(0.5, 1.0);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 6), shroomStem); stem.position.y = h / 2;
          const cap = new THREE.Mesh(new THREE.SphereGeometry(rand(0.35, 0.55), 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), shroomCaps[flora % 3]);
          cap.position.y = h; g.add(stem, cap);
        } else { // crystal cluster
          for (let k = 0; k < 3; k++) {
            const c = new THREE.Mesh(new THREE.OctahedronGeometry(rand(0.25, 0.45), 0), crystalM[(flora + k) % 3]);
            c.scale.y = rand(1.8, 2.6); c.position.set(rand(-.35, .35), 0.5, rand(-.35, .35)); c.rotation.z = rand(-.4, .4);
            g.add(c);
          }
        }
        place(g, n, 0, delay, 0.9); flora++;
      } else if (rocks < 22 && Math.random() < 0.18) {
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.35, 0.8), 0), rockM);
        r.castShadow = true; r.scale.y = rand(0.5, 0.9);
        const rs = r.geometry.parameters.radius;
        place(r, n, 0.1, delay, 0.9); rocks++;
        decor.rock(r, rs);
      } else if (trees < 90) {
        const tree = new THREE.Group();
        const h = rand(0.7, 1.3);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 5), trunkM);
        trunk.position.y = h / 2; trunk.castShadow = true;
        const slot = b.kind === 'magic' ? 3 : (Math.random() < 0.15 ? 2 : (Math.random() < 0.5 ? 0 : 1));
        const round = Math.random() < 0.4;
        const cr = rand(0.7, 1.0), ch = rand(1.6, 2.4);
        const crown = round
          ? new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.75, 1.05), 0), leaves.round[slot])
          : new THREE.Mesh(new THREE.ConeGeometry(cr, ch, 6), leaves.cone[slot]);
        crown.position.y = h + (round ? 0.5 : 0.8); crown.castShadow = true;
        tree.add(trunk, crown);
        if (round) leaves.crowns.push(crown);
        if (!round) { // a cap of snow on the pine's top, shown in winter
          const cap = new THREE.Mesh(new THREE.ConeGeometry(cr * 0.45, ch * 0.4, 6), snowM);
          cap.position.y = crown.position.y + ch * 0.31; cap.visible = false;
          tree.add(cap); snowCaps.push(cap);
        }
        place(tree, n, -0.05, delay, 1.0); trees++;
        decor.tree(tree, { round, h, cy: crown.position.y, cr: round ? crown.geometry.parameters.radius : cr });
      }
    }

    // spots of ground that change most with the seasons: flowers, leaf piles, drifts...
    for (let i = 0, tries = 0; i < 120 && tries < 3000; tries++) {
      const n = randomDir(), pt = n.clone().multiplyScalar(R);
      if (biome(n).kind === 'water' || !free(pt, 0.35)) continue;
      const S = surfN(n, -0.02);
      decor.spot(S.pos, S.q, i++);
    }
    // snow piled against every building in winter
    for (const o of Object.values(projectObjs)) decor.around(o.basePos, o.size * 0.62 + 0.3);
    decor.finish();
  }

  /* ---------- sky lanterns: little wishes drifting up from the planet ---------- */
  const lanterns = [];
  function resetLantern(L, initial) {
    let n; do { n = randomDir(); } while (biome(n).kind === 'water');
    L.n.copy(n);
    L.dur = rand(10, 18);
    L.life = initial ? rand(-L.dur, L.dur) : rand(-4, 0); // negative = waiting to launch
    L.side.crossVectors(n, UP).normalize();
    if (L.side.lengthSq() < 0.01) L.side.set(1, 0, 0);
  }
  {
    const geo = new THREE.BoxGeometry(0.26, 0.34, 0.26);
    const lmats = ['#ffc46b', '#ffb07a', '#ffe09a'].map(c => glowMat(c, 2.2));
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(geo, lmats[i % 3]);
      m.scale.setScalar(0.0001);
      world.add(m);
      const L = { m, life: 0, dur: 1, n: new V3(), side: new V3(), sway: rand(0, 6) };
      resetLantern(L, true);
      lanterns.push(L);
    }
  }

  return { planet, story, lanterns, resetLantern, seasonal: { planet, leaves, snowCaps, christmas: christmas.items, decor } };
}
