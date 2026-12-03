import * as THREE from 'three';
import { V3, R, mat, glowMat, box, rand, DOT } from './utils.js';

/* =====================================================================
   CHRISTMAS on J-320: a big decorated tree with presents in a snowy clearing
   of its own, a snowman, a sleigh full of gifts; and Santa's sleigh with four reindeer flying round the planet,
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

// how far the planet's surface drops below a flat plane at distance d from a prop's centre
const drop = (d) => R - Math.sqrt(R * R - d * d);

// a soft round glow, for the star's halo
let haloTex = null;
function halo(color, size, opacity) {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}

// a big snowy fir in its own clearing: a snow patch, garland, twinkling fairy lights, baubles,
// a glowing star, presents, and a ring of little posts hung with string lights.
// `glow` collects the light materials so they can twinkle (see buildChristmas).
function christmasTree(spin, glow) {
  const g = new THREE.Group();
  const CLEAR = 2.3; // radius of the clearing

  // the snow patch: a thin cap that follows the planet's curve, with a few drifts
  const snow = mat(WHITE);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R + 0.05, 28, 3, 0, Math.PI * 2, 0, CLEAR / R), snow);
  cap.position.y = -R; g.add(cap);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand(-0.25, 0.25), d = rand(1.35, CLEAR - 0.2);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.16, 0.3), 0), snow);
    m.scale.y = 0.45; m.position.set(Math.cos(a) * d, 0.02 - drop(d), Math.sin(a) * d); g.add(m);
  }

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.5, 6), mat('#6b4632')); trunk.position.y = 0.25;
  g.add(trunk);

  // five tiers of needles in two greens, each dusted with snow on top
  const greens = [mat('#2f6b4a'), mat('#3b7f57')];
  const TIERS = [[1.4, 1.05, 0.95], [1.16, 0.98, 1.55], [0.92, 0.9, 2.1], [0.68, 0.82, 2.6], [0.44, 0.72, 3.02]];
  TIERS.forEach(([r, h, y], i) => {
    const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), greens[i % 2]);
    tier.position.y = y; tier.rotation.y = i * 0.35; g.add(tier);
    const dust = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, h * 0.42, 9), snow);
    dust.position.y = y + h * 0.3; dust.rotation.y = i * 0.35; g.add(dust);
  });
  // outline of the tree, for things that wind round it
  const rAt = (y) => Math.max(0.12, 1.34 - (y - 0.5) * 0.4);

  // baubles hanging from each tier's lower rim
  const bauble = [RED, GOLD, '#86b6d6', '#e6e9ef', '#c8343a'].map((c) => mat(c, { metalness: 0.45, roughness: 0.28 }));
  TIERS.slice(0, 4).forEach(([r, h, y], t) => {
    const n = Math.round(r * 7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.5;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.085 - t * 0.008, 8, 6), bauble[(i + t) % bauble.length]);
      b.position.set(Math.cos(a) * r * 0.9, y - h * 0.42, Math.sin(a) * r * 0.9); g.add(b);
    }
  });

  // a gold garland and a spiral of fairy lights, wound the other way
  const garland = mat(GOLD, { metalness: 0.5, roughness: 0.35, emissive: new THREE.Color('#7a5a1a'), emissiveIntensity: 0.4 });
  for (let i = 0; i < 80; i++) {
    const t = i / 80, y = 0.6 + t * 2.6, r = rAt(y) - 0.08, a = t * Math.PI * 6;
    const bead = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), garland);
    bead.position.set(Math.cos(a) * r, y, Math.sin(a) * r); bead.rotation.set(t * 9, t * 7, 0); g.add(bead);
  }
  const bulbs = ['#ffd27a', '#ff8a8a', '#9fe0ff', '#fff4c4', '#b6f5a8'].map((c) => glowMat(c, 2.2));
  glow.push(...bulbs);
  for (let i = 0; i < 64; i++) {
    const t = i / 64, y = 0.55 + t * 2.7, r = rAt(y) - 0.04, a = -t * Math.PI * 8 + 1.3;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), bulbs[i % bulbs.length]);
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(l);
  }

  // the star on top: a real five-pointed star with a warm halo
  const star = new THREE.Group(); star.position.y = 3.62;
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.11 : 0.27;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }); starGeo.translate(0, 0, -0.04);
  const starM = glowMat('#ffe08a', 2.8); glow.push(starM);
  star.add(new THREE.Mesh(starGeo, starM), halo('#ffd27a', 1.5, 0.75));
  g.add(star);
  spin.push(star);
  const aura = halo('#ffcf7a', 5.2, 0.12); aura.position.y = 1.9; g.add(aura); // a faint warm glow round the whole tree

  // presents under the tree
  [[0.38, 0.3, 0.38, RED, GOLD, 1.05, 0.35, 0.3], [0.32, 0.24, 0.44, '#86b6d6', WHITE, -1.0, 0.55, -0.2],
   [0.28, 0.36, 0.28, GOLD, RED, 0.25, 1.15, 0.6], [0.42, 0.22, 0.32, '#9ccfb8', RED, -0.6, -0.95, 1.1],
   [0.24, 0.22, 0.24, '#a99bd6', GOLD, 0.85, -0.8, -0.5], [0.3, 0.28, 0.3, WHITE, RED, -0.25, 1.2, 0.2],
   [0.26, 0.18, 0.36, RED, WHITE, 0.3, -1.2, 0.9], [0.22, 0.3, 0.22, '#2f6b4a', GOLD, -1.15, -0.3, 0.4]]
    .forEach(([w, h, d, c, rb, x, z, ry]) => {
      const p = present(w, h, d, c, rb); p.position.set(x, -drop(Math.hypot(x, z)), z); p.rotation.y = ry; g.add(p);
    });

  // a ring of little wooden posts with string lights sagging between them
  const wood = mat('#7a5236'), cap2 = mat(WHITE);
  const POSTS = 7, PR = CLEAR - 0.15, posts = [];
  for (let i = 0; i < POSTS; i++) {
    const a = (i / POSTS) * Math.PI * 2 + 0.2, x = Math.cos(a) * PR, z = Math.sin(a) * PR, y0 = -drop(PR);
    const post = box(0.08, 0.62, 0.08, wood, x, y0 + 0.31, z); g.add(post);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), cap2); top.position.set(x, y0 + 0.64, z); top.scale.y = 0.6; g.add(top);
    posts.push([x, y0 + 0.58, z]);
  }
  for (let i = 0; i < POSTS; i++) {
    const [x1, y1, z1] = posts[i], [x2, y2, z2] = posts[(i + 1) % POSTS];
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), bulbs[(i + k) % bulbs.length]);
      l.position.set(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(Math.PI * t) * 0.2, z1 + (z2 - z1) * t);
      g.add(l);
    }
  }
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

// placeProp: planet.js's placer; world: the planet group.
// Returns the objects (hidden), the spinning star, a twinkle(t) for the tree's lights and Santa's flight.
export function buildChristmas(placeProp, world) {
  const items = [], spin = [], glow = [];
  const put = (obj, x, z, o) => { obj.visible = false; items.push(placeProp(obj, x, z, { delay: 3.2, ...o })); };
  // the tree stands in its own clearing in the wide open ground between the cottage and the
  // hobbit house, past the lamp and the sunset chair
  put(christmasTree(spin, glow), 1.2, -10.8, { footprint: 2.6 });
  put(snowman(), 2.1, -4.3, { yaw: -0.5, footprint: 0.8 });
  put(sleigh(), -2.4, -4.9, { yaw: 2.2, footprint: 1.0 });
  const base = glow.map((m) => m.emissiveIntensity), phase = glow.map((_, i) => i * 1.7);
  const twinkle = (t) => glow.forEach((m, i) => {
    m.emissiveIntensity = base[i] * (0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2 + phase[i])) + 0.15 * Math.sin(t * 7.3 + phase[i]));
  });
  const flight = santaFlight(world);
  for (const o of flight.all) o.visible = false;
  items.push(flight.all[0], flight.all[1]); // the sleigh and its sparkles show at Christmas; presents show as they drop
  return { items, spin, twinkle, flight };
}
