import * as THREE from 'three';
import { V3, R, mat, glowMat, box, rand, DOT } from './utils.js';

/* =====================================================================
   CHRISTMAS on J-320: a big decorated tree with presents just south of the
   plaza, a snowman, a sleigh full of gifts, and a candy cane at the mouth of
   every road; and Santa's sleigh with four reindeer flying round the planet,
   dropping presents that land on J-320. Built once and hidden; seasons.js
   shows them at Christmas.
   ===================================================================== */

const RED = '#c8343a', GREEN = '#2f6b4a', GOLD = '#f5c87a', WHITE = '#f6f3ec';

function present(w, h, d, color, ribbon) {
  const g = new THREE.Group(), rm = mat(ribbon);
  g.add(box(w, h, d, mat(color), 0, h / 2, 0));
  g.add(box(w + 0.01, h + 0.01, 0.05, rm, 0, h / 2, 0), box(0.05, h + 0.01, d + 0.01, rm, 0, h / 2, 0));
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 4, 8), rm); bow.position.y = h + 0.04;
  const bow2 = bow.clone(); bow2.rotation.y = Math.PI / 2;
  g.add(bow, bow2);
  return g;
}

function christmasTree(spin) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 6), mat('#6b4632')); trunk.position.y = 0.22;
  g.add(trunk);
  const needles = mat(GREEN), snow = mat(WHITE);
  [[1.15, 1.2, 0.95], [0.9, 1.05, 1.65], [0.62, 0.9, 2.3]].forEach(([r, h, y]) => {
    const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), needles); tier.position.y = y; g.add(tier);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, h * 0.3, 8), snow); tip.position.y = y + h * 0.36; g.add(tip);
  });
  // baubles round each tier
  const bauble = [RED, GOLD, '#86b6d6', '#e6e9ef'].map((c) => mat(c, { metalness: 0.4, roughness: 0.3 }));
  [[1.0, 0.62, 8], [0.78, 1.33, 7], [0.52, 2.0, 6]].forEach(([r, y, n], t) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.4;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), bauble[(i + t) % 4]);
      b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(b);
    }
  });
  // a spiral of fairy lights from the bottom to the top
  const lights = ['#ffd27a', '#ff8a8a', '#9fe0ff', '#fff4c4'].map((c) => glowMat(c, 2.2));
  for (let i = 0; i < 34; i++) {
    const t = i / 34, y = 0.55 + t * 2.0, r = 1.08 - t * 0.78, a = t * Math.PI * 7;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), lights[i % 4]);
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(l);
  }
  // the star on top
  const star = new THREE.Group(); star.position.y = 2.95;
  const sm = glowMat('#ffe08a', 2.6);
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), sm);
    p.rotation.z = (i / 5) * Math.PI * 2; p.position.set(-Math.sin((i / 5) * Math.PI * 2) * 0.1, Math.cos((i / 5) * Math.PI * 2) * 0.1, 0);
    star.add(p);
  }
  star.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), sm));
  g.add(star);
  spin.push(star);
  // presents under the tree
  [[0.35, 0.28, 0.35, RED, GOLD, 0.95, 0.4, 0.3], [0.3, 0.22, 0.42, '#86b6d6', WHITE, -0.9, 0.55, -0.2],
   [0.26, 0.34, 0.26, GOLD, RED, 0.2, 1.05, 0.6], [0.4, 0.2, 0.3, '#9ccfb8', RED, -0.55, -0.85, 1.1],
   [0.22, 0.2, 0.22, '#a99bd6', GOLD, 0.75, -0.75, -0.5]].forEach(([w, h, d, c, rb, x, z, ry]) => {
    const p = present(w, h, d, c, rb); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p);
  });
  return g;
}

function snowman() {
  const g = new THREE.Group(), snow = mat(WHITE), coal = mat('#2a2a2e');
  [[0.42, 0.38], [0.31, 0.98], [0.23, 1.42]].forEach(([r, y]) => {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), snow); s.position.y = y; g.add(s);
  });
  for (const x of [-0.08, 0.08]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), coal); e.position.set(x, 1.49, 0.2); g.add(e); }
  for (const y of [0.88, 1.02, 1.16]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), coal); b.position.set(0, y, 0.3); g.add(b); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 5), mat('#ef8a3a')); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.42, 0.3);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 5, 12), mat(RED)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.24;
  const tail = box(0.1, 0.28, 0.04, mat(RED), 0.14, 1.1, 0.2); tail.rotation.z = 0.2;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), coal); brim.position.y = 1.62;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.24, 10), coal); hat.position.y = 1.75;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.05, 10), mat(RED)); band.position.y = 1.67;
  g.add(nose, scarf, tail, brim, hat, band);
  const wood = mat('#6b4632');
  for (const s of [-1, 1]) { const arm = box(0.04, 0.5, 0.04, wood, s * 0.45, 1.12, 0); arm.rotation.z = -s * 1.0; g.add(arm); }
  return g;
}

function sleigh() {
  const g = new THREE.Group(), red = mat(RED), gold = mat(GOLD, { metalness: 0.4, roughness: 0.4 });
  g.add(box(0.75, 0.32, 1.25, red, 0, 0.42, 0));
  g.add(box(0.75, 0.5, 0.12, red, 0, 0.62, -0.58)); // high back
  const front = box(0.75, 0.12, 0.35, red, 0, 0.62, 0.68); front.rotation.x = -0.6; g.add(front);
  g.add(box(0.8, 0.05, 1.3, gold, 0, 0.6, 0));
  for (const x of [-0.32, 0.32]) {
    g.add(box(0.05, 0.05, 1.5, gold, x, 0.05, 0.05));
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 4, 10, Math.PI), gold);
    curl.rotation.y = Math.PI / 2; curl.position.set(x, 0.18, 0.8); curl.rotation.z = -Math.PI / 2; g.add(curl);
    for (const z of [-0.4, 0.35]) g.add(box(0.04, 0.3, 0.04, gold, x, 0.2, z));
  }
  [[0.28, 0.25, 0.28, '#86b6d6', WHITE, -0.12, -0.25], [0.24, 0.3, 0.24, GOLD, RED, 0.15, -0.1], [0.3, 0.2, 0.26, '#9ccfb8', RED, 0, 0.2]]
    .forEach(([w, h, d, c, rb, x, z]) => { const p = present(w, h, d, c, rb); p.position.set(x, 0.58, z); p.rotation.y = x * 3; g.add(p); });
  const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), mat('#a8764a')); sack.position.set(0.12, 0.82, -0.35); sack.scale.y = 1.2; g.add(sack);
  return g;
}

function candyCane() {
  const g = new THREE.Group(), red = mat(RED), white = mat(WHITE);
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 6), i % 2 ? red : white); s.position.y = 0.06 + i * 0.12; g.add(s);
  }
  for (let i = 0; i < 6; i++) { // the hook, as short stripes round a half circle
    const a = (i / 5) * Math.PI, s = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 4), i % 2 ? red : white);
    s.position.set(0.17 - Math.cos(a) * 0.17, 0.96 + Math.sin(a) * 0.17, 0); g.add(s);
  }
  return g;
}

/* ---------- Santa's sleigh and his reindeer ---------- */
const SKIN = '#f1c7a5', FUR = '#8a5a3a', FUR_DK = '#5e3c26', ANTLER = '#d9c39a';

function santa() {
  const g = new THREE.Group(), red = mat(RED), white = mat(WHITE);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.42, 10), red); body.position.y = 0.21; g.add(body);
  g.add(box(0.5, 0.05, 0.5, white, 0, 0.02, 0)); // fur hem
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.06, 10), mat('#2a2a2e')); belt.position.y = 0.2; g.add(belt);
  g.add(box(0.08, 0.06, 0.02, mat(GOLD, { metalness: 0.5 }), 0, 0.2, 0.24)); // buckle
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(SKIN)); head.position.y = 0.55; g.add(head);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 8), white); beard.rotation.x = Math.PI; beard.position.set(0, 0.43, 0.06); g.add(beard);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), mat('#e88a7a')); nose.position.set(0, 0.55, 0.13); g.add(nose);
  for (const x of [-0.045, 0.045]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), mat('#2a2a2e')); e.position.set(x, 0.59, 0.115); g.add(e); }
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 5, 12), white); brim.rotation.x = Math.PI / 2; brim.position.y = 0.63; g.add(brim);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), red); hat.position.set(0, 0.77, -0.03); hat.rotation.x = -0.35; g.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), white); pom.position.set(0, 0.9, -0.1); g.add(pom);
  for (const x of [-1, 1]) { // arms reaching forward for the reins
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.3, 6), red);
    arm.position.set(x * 0.2, 0.33, 0.12); arm.rotation.set(1.1, 0, -x * 0.25); g.add(arm);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), mat('#2a2a2e')); mitt.position.set(x * 0.17, 0.3, 0.27); g.add(mitt);
  }
  return g;
}

function reindeer(bell) {
  const g = new THREE.Group(), fur = mat(FUR), dk = mat(FUR_DK), antler = mat(ANTLER);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 3, 8), fur); body.rotation.x = Math.PI / 2; body.position.y = 0.42; g.add(body);
  g.add(box(0.14, 0.08, 0.1, mat('#efe6d6'), 0, 0.36, -0.2)); // pale rump
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 6), fur); neck.position.set(0, 0.58, 0.22); neck.rotation.x = 0.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.7, 0.32); g.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.2), fur); skull.position.z = 0.04; head.add(skull);
  const muzzle = box(0.09, 0.08, 0.08, dk, 0, -0.02, 0.16); head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat('#2a2a2e')); nose.position.set(0, 0, 0.21); head.add(nose);
  for (const x of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 4), dk); ear.position.set(x * 0.08, 0.05, -0.02); ear.rotation.z = -x * 1.1; head.add(ear);
    // branching antlers
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.24, 4), antler); beam.position.set(x * 0.06, 0.16, -0.03); beam.rotation.z = -x * 0.45; head.add(beam);
    for (const [y, r] of [[0.13, 0.9], [0.21, 0.6]]) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 4), antler);
      tine.position.set(x * (0.06 + y * 0.42), y + 0.03, 0.01); tine.rotation.set(-0.5, 0, -x * r); head.add(tine);
    }
  }
  for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), mat('#2a2a2e')); e.position.set(x * 0.062, 0.03, 0.08); head.add(e); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), mat('#efe6d6')); tail.position.set(0, 0.46, -0.3); tail.rotation.x = -2.2; g.add(tail);
  // harness and a bell collar
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 4, 12), mat(RED)); strap.position.set(0, 0.43, 0.06); g.add(strap);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 4, 10), mat(RED)); collar.position.set(0, 0.55, 0.2); collar.rotation.x = 0.9; g.add(collar);
  if (bell) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), glowMat(GOLD, 1.4)); b.position.set(0, 0.48, 0.25); g.add(b); }
  // legs, in two pairs, so they can gallop
  const legs = [];
  for (const [x, z] of [[-0.07, 0.18], [0.07, 0.18], [-0.07, -0.18], [0.07, -0.18]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.36, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.32, 5), fur); leg.position.y = -0.16; hip.add(leg);
    const hoof = box(0.05, 0.04, 0.06, dk, 0, -0.33, 0.01); hip.add(hoof);
    g.add(hip); legs.push(hip);
  }
  g.userData.legs = legs;
  return g;
}

// The whole team, facing +z: two pairs of reindeer, reins back to the sleigh with Santa and his sack.
function sleighTeam() {
  const g = new THREE.Group();
  const sl = sleigh(); sl.rotation.y = 0; g.add(sl);
  const s = santa(); s.position.set(0, 0.55, 0.28); s.scale.setScalar(0.95); g.add(s);
  const deer = [];
  [[-0.26, 1.35], [0.26, 1.35], [-0.26, 2.3], [0.26, 2.3]].forEach(([x, z], i) => {
    const d = reindeer(i >= 2); d.position.set(x, 0.2, z); g.add(d); deer.push(d);
  });
  const rein = mat('#7a2a24'), gold = mat(GOLD, { metalness: 0.4 });
  const line = (a, b, m, r = 0.012) => { // a thin cylinder from a to b
    const A = new V3(...a), B = new V3(...b), mid = A.clone().add(B).multiplyScalar(0.5), L = A.distanceTo(B);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 4), m);
    c.position.copy(mid); c.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.sub(A).normalize()); g.add(c);
  };
  for (const x of [-1, 1]) {
    line([x * 0.17, 0.84, 0.56], [x * 0.26, 0.66, 1.4], rein);   // reins from Santa's hands
    line([x * 0.26, 0.66, 1.42], [x * 0.26, 0.66, 2.32], rein); // to the lead pair
    line([x * 0.3, 0.5, 0.65], [x * 0.3, 0.62, 1.25], gold, 0.018); // the shafts
  }
  g.add(box(0.8, 0.03, 0.03, gold, 0, 0.62, 1.25));
  g.userData.deer = deer;
  return g;
}

/* Santa flies a tilted, gently rising and falling loop round J-320, and every few seconds a present
   drops from the sleigh, tumbles down to the ground, sits there a while, then melts away. */
function santaFlight(world) {
  const pivot = new THREE.Group(); pivot.rotation.set(0.38, 0.6, -0.22);
  const holder = new THREE.Group(); pivot.add(holder);
  const team = sleighTeam();
  const body = new THREE.Group(); body.add(team);
  team.rotation.y = Math.PI;               // the orbit moves toward -z: face that way
  body.position.set(16.2, 0, 0);
  body.scale.setScalar(1.15);
  holder.add(body);
  world.add(pivot);

  // a trail of golden sparkles behind the sleigh
  const N = 90, tp = new Float32Array(N * 3), trail = [];
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  const sparkle = new THREE.Points(tg, new THREE.PointsMaterial({ size: 0.28, map: DOT, color: '#ffe7a3', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparkle.frustumCulled = false;
  world.add(sparkle);

  // presents to drop
  const COLS = [[RED, GOLD], ['#86b6d6', WHITE], [GOLD, RED], ['#9ccfb8', RED], ['#a99bd6', GOLD], [WHITE, RED]];
  const gifts = COLS.map(([c, rb]) => { const p = present(0.32, 0.26, 0.32, c, rb); p.visible = false; world.add(p); return { obj: p, state: 'idle', t: 0, v: 0, n: new V3() }; });
  let nextDrop = 2, gi = 0;
  const wp = new V3(), up = new V3(0, 1, 0);
  const all = [pivot, sparkle, ...gifts.map((g) => g.obj)];

  function update(dt, t) {
    if (!pivot.visible) { // out of season: put away any present still falling or lying about
      for (const g of gifts) if (g.state !== 'idle') { g.state = 'idle'; g.obj.visible = false; }
      return;
    }
    const grow = Math.min(1, Math.max(0, (t - 5) / 1.5)); // wait for the planet to build
    body.scale.setScalar(1.15 * grow);
    holder.rotation.y = t * 0.16;
    body.position.y = Math.sin(t * 0.7) * 1.4;          // dips toward the planet and climbs again
    team.rotation.z = Math.sin(t * 0.7 + 1) * 0.08;     // a little bank
    team.rotation.x = Math.cos(t * 0.7) * 0.08;
    team.userData.deer.forEach((d, i) => {             // gallop through the air
      const k = t * 9 + i * 0.8;
      d.position.y = 0.2 + Math.sin(k) * 0.05;
      d.userData.legs.forEach((leg, j) => { leg.rotation.x = Math.sin(k + (j < 2 ? 0 : Math.PI)) * 0.6; });
    });

    body.getWorldPosition(wp); world.worldToLocal(wp);
    trail.unshift(wp.clone()); if (trail.length > N) trail.pop();
    trail.forEach((p, i) => tp.set([p.x + rand(-0.08, 0.08), p.y + rand(-0.08, 0.08), p.z + rand(-0.08, 0.08)], i * 3));
    tg.setDrawRange(0, grow > 0.9 ? trail.length : 0);
    tg.attributes.position.needsUpdate = true;

    if (grow >= 1 && t > nextDrop) { // drop a present
      const g = gifts[gi++ % gifts.length];
      if (g.state === 'idle') {
        g.state = 'fall'; g.v = 0.6; g.t = 0;
        g.obj.position.copy(wp); g.obj.scale.setScalar(1); g.obj.visible = true;
        g.n.copy(wp).normalize();
        g.spin = new V3(rand(-3, 3), rand(-3, 3), rand(-3, 3));
      }
      nextDrop = t + rand(2.5, 4.5);
    }
    for (const g of gifts) {
      if (g.state === 'fall') {
        g.v += 4.5 * dt;
        g.obj.position.addScaledVector(g.n, -g.v * dt);
        g.obj.rotation.x += g.spin.x * dt; g.obj.rotation.y += g.spin.y * dt; g.obj.rotation.z += g.spin.z * dt;
        if (g.obj.position.length() <= R + 0.05) { // landed: sit upright on the ground
          g.obj.position.copy(g.n).multiplyScalar(R - 0.02);
          g.obj.quaternion.setFromUnitVectors(up, g.n).multiply(new THREE.Quaternion().setFromAxisAngle(up, rand(0, 6)));
          g.state = 'landed'; g.t = 0;
        }
      } else if (g.state === 'landed') {
        g.t += dt;
        if (g.t > 6) g.obj.scale.setScalar(Math.max(0.0001, 1 - (g.t - 6) / 1.2));
        if (g.t > 7.2) { g.state = 'idle'; g.obj.visible = false; }
      }
    }
  }
  return { all, update, gifts };
}

// placeProp: planet.js's placer; roads: from buildRoads; world: the planet group.
// Returns the objects (hidden), the spinning star and Santa's flight.
export function buildChristmas(placeProp, roads, world) {
  const items = [], spin = [];
  const put = (obj, x, z, o) => { obj.visible = false; items.push(placeProp(obj, x, z, { delay: 3.2, ...o })); };
  put(christmasTree(spin), -0.3, -3.9, { footprint: 1.5 });
  put(snowman(), 2.1, -4.3, { yaw: -0.5, footprint: 0.8 });
  put(sleigh(), -2.4, -4.9, { yaw: 2.2, footprint: 1.0 });
  roads.forEach((rd) => { // a candy cane on the right of every road mouth
    const [x, z] = rd.at(0.06), [tx, tz] = rd.tangent(0.06), L = Math.hypot(tx, tz);
    put(candyCane(), x + (tz / L) * 0.85, z - (tx / L) * 0.85, { yaw: Math.atan2(tx, tz), footprint: 0.3 });
  });
  const flight = santaFlight(world);
  for (const o of flight.all) o.visible = false;
  items.push(flight.all[0], flight.all[1]); // the sleigh and its sparkles show at Christmas; presents show as they drop
  return { items, spin, flight };
}
