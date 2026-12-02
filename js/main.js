import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CATEGORIES, visibleCategories } from './data/categories.js';
import { V3, UP, R, HOME_CTX, easeOutBack, easeInOut, rand, builders, surf } from './world/utils.js';
import { createBuildings } from './world/buildings.js';
import { createPlanetAndProps } from './world/planet.js';
import { createSpace } from './world/space.js';
import { createSystem } from './world/system.js';
import { createPostFX } from './world/postfx.js';
import { initMusicUI } from './audio/synth.js';
import { createUI } from './ui/panel.js';

const $ = (id) => document.getElementById(id);
const isMobile = matchMedia('(max-width: 640px)').matches;

// ---------- renderer / scene / camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: false });
const PIXEL = 2; // size of one pixel-art pixel, in CSS px
renderer.setPixelRatio(1 / PIXEL);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 600);
// home view: B-612 in front, the category planets around it on their shared orbit
const HOME_POS = new V3(0, isMobile ? 70 : 52, isMobile ? 104 : 80);
const HOME_TARGET = new V3(0, 0, 0);
camera.position.set(0, 110, 190);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 6;
controls.maxDistance = 160;
controls.maxPolarAngle = Math.PI * 0.9;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.3;
controls.target.copy(HOME_TARGET);

const { composer, syncDither } = createPostFX(renderer, scene, camera);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xffe8cc, 0x34465e, 0.9));
const sun = new THREE.DirectionalLight(0xffd6a0, 2.1);
sun.position.set(30, 40, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 120 });
sun.shadow.bias = -0.0006;
scene.add(sun);
const rim = new THREE.DirectionalLight(0xffc48a, 1.0);
rim.position.set(12, 6, -40);
scene.add(rim);

// ---------- B-612 (home) ----------
const { nebula, stars, shooting, spawnShootingStar, orbitItems, orbits, plane, dustRing, moon, clouds } = createSpace(scene);

const world = new THREE.Group();
scene.add(world);
const homeCtx = { ...HOME_CTX, group: world };
const homeCat = CATEGORIES.find((c) => c.type === 'home');
const home = createBuildings(homeCtx, homeCat.entries, { category: homeCat, startTime: 1.8 });
const { planet, story, lanterns, resetLantern } = createPlanetAndProps(world, homeCat.entries, home.objs);

// ---------- the other categories, each its own small planet ----------
const system = createSystem(scene, CATEGORIES, { startTime: 3.2 });

const entryObjs = { ...home.objs, ...system.objs };
const WORLD_READY = Math.max(home.readyTime, system.readyTime);

// ---------- audio & UI ----------
initMusicUI();

const ZERO = new V3();
let camTween = null, followFn = null;
const lastCenter = new V3();
// pos/target are absolute, or relative to follow() when a follow function is given
function flyTo(pos, target, dur = 1.4, follow = null) {
  followFn = follow;
  camTween = { t: 0, dur, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), pos, target, follow };
  if (follow) lastCenter.copy(follow());
}
const planetCenter = (id) => system.planets[id].group.getWorldPosition(new V3());

const ui = createUI({
  categories: visibleCategories(), entryObjs, planets: system.planets,
  controls, isMobile, HOME_POS, HOME_TARGET, flyTo, planetCenter
});

// ---------- interaction ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(9, 9);
let hovered = null, worldReady = false;
const canHover = matchMedia('(hover: hover)').matches;
const pickList = [planet, ...home.pickables, ...system.pickables, ...system.planetMeshes];

addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
});

let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; controls.autoRotate = false; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  const hit = pick();
  if (hit?.kind === 'entry') ui.openEntry(hit.id);
  else if (hit?.kind === 'planet') ui.focusCategory(hit.id);
  else if (ui.activeId) ui.closeEntry();
});

// returns { kind: 'entry' | 'planet', id } or null
function pick() {
  if (!worldReady) return null;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickList, false)[0];
  if (!hit) return null;
  if (hit.object.userData.pid) return { kind: 'entry', id: hit.object.userData.pid };
  if (hit.object.userData.planet) return { kind: 'planet', id: hit.object.userData.planet };
  return null;
}
const hoverKey = (h) => (h ? `${h.kind}:${h.id}` : null);

// ---------- loop ----------
const clock = new THREE.Clock();
const tmp = new V3(), tmp2 = new V3(), tmpA = new V3(), tmpB = new V3();

$('bar').style.width = '100%';
setTimeout(() => $('loader').classList.add('done'), 350);
flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 4.0);

function placeLabel(el, worldPos, visible) {
  tmp.copy(worldPos).project(camera);
  el.classList.toggle('ready', visible && tmp.z < 1);
  el.style.transform = `translate(-50%, -100%) translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  for (const b of builders) {
    if (b.done) continue;
    const k = (t - b.delay) / b.dur;
    if (k <= 0) continue;
    const kk = Math.min(1, k);
    b.obj.scale.copy(b.finalScale).multiplyScalar(Math.max(0.0001, easeOutBack(kk)));
    b.obj.position.copy(b.finalPos).addScaledVector(b.dropVec, 1 - easeInOut(kk));
    if (kk >= 1) { b.done = true; b.obj.scale.copy(b.finalScale); b.obj.position.copy(b.finalPos); b.obj.userData.built = true; }
  }

  if (!worldReady && t > WORLD_READY) {
    worldReady = true;
    $('hint').classList.add('show');
    setTimeout(() => $('hint').classList.remove('show'), 7000);
    $('nav').classList.add('ready');
  }

  // move the planets first, then everything that depends on their world positions
  system.update(t, dt);
  scene.updateMatrixWorld();

  // camera: fly, then keep following the focused planet as it orbits
  const center = followFn ? followFn() : null;
  if (camTween) {
    camTween.t += dt;
    const k = easeInOut(Math.min(1, camTween.t / camTween.dur));
    const base = camTween.follow ? center : ZERO;
    camera.position.lerpVectors(camTween.fromPos, tmpA.copy(camTween.pos).add(base), k);
    controls.target.lerpVectors(camTween.fromTarget, tmpB.copy(camTween.target).add(base), k);
    if (k >= 1) camTween = null;
  } else if (center) {
    tmpA.subVectors(center, lastCenter);
    camera.position.add(tmpA);
    controls.target.add(tmpA);
  }
  if (center) lastCenter.copy(center);
  controls.enabled = !camTween;
  controls.update();

  const h = (worldReady && !camTween && canHover) ? pick() : null;
  if (hoverKey(h) !== hoverKey(hovered)) { hovered = h; renderer.domElement.style.cursor = h ? 'pointer' : 'grab'; }
  const hoverEntry = hovered?.kind === 'entry' ? hovered.id : null;
  const hoverPlanet = hovered?.kind === 'planet' ? hovered.id : null;

  const activeId = ui.activeId, focusId = ui.focusId;

  // entries (buildings, the lighthouse, stars)
  for (const id in entryObjs) {
    const o = entryObjs[id];
    const want = (id === hoverEntry || id === activeId) ? 1 : 0;
    o.hoverAmt += (want - o.hoverAmt) * Math.min(1, dt * 8);
    for (const m of o.mats) {
      if (!m.userData.baseEmissive) m.emissive.set(o.data.color);
      m.emissiveIntensity = (m.userData.baseEmissive || 0) + o.hoverAmt * 0.22;
    }
    o.light.intensity = o.hoverAmt * 25 + (t > o.readyAt ? 4 : 0);

    let lift = o.hoverAmt * 0.35;
    if (o.hop !== undefined) {
      o.hop += dt;
      lift += Math.max(0, Math.sin(Math.min(o.hop, 0.6) / 0.6 * Math.PI)) * 0.8;
      if (o.hop > 0.6) delete o.hop;
    }
    o.group.position.copy(o.localPos).addScaledVector(o.n, lift);
    o.group.scale.setScalar((o.inBelt ? 0.55 : 1) * (1 + o.hoverAmt * 0.04));
    if (o.inBelt) o.group.position.y += Math.sin(t * 0.9 + o.localPos.x) * 0.3;

    // world-space position + normal (the planet may be moving)
    const pm = o.group.parent.matrixWorld;
    o.basePos.copy(o.localPos).applyMatrix4(pm);
    o.wN.copy(o.n).transformDirection(pm);
    o.wFwd.copy(o.fwd).transformDirection(pm);

    for (const s of o.spinners) {
      if (s.sway) {
        s.mesh.rotation.z = Math.sin(t * 1.4) * 0.045;
        s.mesh.rotation.x = Math.cos(t * 1.1) * 0.03;
      } else {
        s.mesh.rotation.y += dt * (s.hover ? 0.9 : 1.6);
        if (s.hover && t > o.readyAt) s.mesh.position.y = s.baseY + Math.sin(t * 1.6) * 0.25;
      }
    }

    // labels: home entries in the home view, a planet's entries when that planet is focused
    const onLevel = activeId ? id === activeId : (o.planetId === (focusId || 'home'));
    tmp2.copy(o.basePos).addScaledVector(o.wN, o.height + (o.minor ? 0.7 : 1.1) + lift);
    const checkFacing = !o.inBelt && o.planetId !== 'events';
    const facing = !checkFacing || tmp.subVectors(camera.position, tmp2).normalize().dot(o.wN) > 0.05;
    placeLabel(o.labelEl, tmp2, onLevel && facing && t > o.readyAt);
    o.labelEl.classList.toggle('hover', id === hoverEntry || id === activeId);
  }

  // planet name labels in the home view
  for (const id in system.planets) {
    const p = system.planets[id];
    p.group.getWorldPosition(p.center);
    tmp2.copy(p.center).addScaledVector(UP, p.ctx.radius + 3);
    placeLabel(p.labelEl, tmp2, worldReady && !focusId && !activeId);
    p.labelEl.classList.toggle('hover', id === hoverPlanet);
  }

  // story props on B-612
  for (const sm of story.smokes) sm.puffs.forEach((p, i) => {
    const k = (t * 0.3 + sm.off + i / sm.puffs.length) % 1;
    p.position.set(Math.sin(t + i) * 0.15 * k, sm.top + k * 1.6, Math.cos(t * 0.7 + i) * 0.1 * k);
    p.scale.setScalar(0.08 + k * 0.22);
    p.material.opacity = (1 - k) * 0.55;
  });
  for (const tail of story.tails) tail.rotation.y = Math.sin(t * 2.2) * 0.45;

  if (story.fox && story.fox.root.userData.built) {
    const f = story.fox;
    const foxPath = (a) => {
      const r = f.radius
        + Math.sin(a * 2 + f.seedA) * 0.65
        + Math.cos(a * 3 + f.seedB) * 0.4
        + Math.sin(a * 5 + f.seedA * 0.5) * 0.2;
      const wobbleX = Math.sin(a * 1.5 + f.seedB) * 0.35;
      const wobbleZ = Math.cos(a * 2.5 + f.seedA) * 0.35;
      return [Math.cos(a) * r + wobbleX, Math.sin(a) * r + wobbleZ];
    };

    const pace = 0.72 + 0.38 * Math.sin(t * 0.65 + f.seedA);
    f.angle += f.speed * pace * dt;

    const [x, z] = foxPath(f.angle);
    const S = surf(x, z, -0.02);

    const [nx, nz] = foxPath(f.angle + 0.06);
    const nextPos = surf(nx, nz, -0.02).pos;
    const tangent = nextPos.sub(S.pos).normalize();
    const right = new V3().crossVectors(S.n, tangent).normalize();
    const basis = new THREE.Matrix4().makeBasis(right, S.n, tangent);

    const gait = t * (7.5 + pace * 3.0);
    const bounce = Math.abs(Math.sin(gait)) * 0.05 * pace;
    f.root.position.copy(S.pos).addScaledVector(S.n, bounce);
    f.root.quaternion.setFromRotationMatrix(basis);

    for (const leg of f.legs) {
      leg.pivot.rotation.x = Math.sin(gait + leg.phase) * (0.35 + 0.25 * pace);
    }
    f.head.rotation.y = 0.32 + Math.sin(t * 1.1 + f.seedB) * 0.25;
    f.head.rotation.x = Math.sin(gait * 2) * 0.04;
  }

  for (const L of story.lamps) {
    const on = THREE.MathUtils.clamp(Math.sin(t * 0.5) * 3 + 1.5, 0, 1);
    L.mat.emissiveIntensity = 0.15 + on * 2.0;
    L.light.intensity = on * 6;
  }
  plane.holder.rotation.y += 0.16 * dt;
  plane.prop.rotation.x += 30 * dt;
  plane.p.position.y = Math.sin(t * 0.8) * 0.8;

  if (story.prince) {
    const pr = story.prince;
    pr.torso.position.y = 0.12 + Math.sin(t * 2.0) * 0.01;
    pr.head.rotation.x = -0.14 + Math.sin(t * 1.2) * 0.05;
    pr.head.rotation.y = Math.sin(t * 0.7) * 0.12;
    pr.scarfTail1.rotation.y = -0.18 + Math.sin(t * 4.2) * 0.18;
    pr.scarfTail1.rotation.x = 0.45 + Math.cos(t * 3.5) * 0.08;
    pr.scarfTail2.rotation.y = 0.12 + Math.cos(t * 3.8 + 0.7) * 0.2;
    pr.scarfTail2.rotation.x = 0.54 + Math.sin(t * 3.1) * 0.1;
  }

  // sky lanterns
  for (const L of lanterns) {
    L.life += dt;
    if (L.life >= L.dur) resetLantern(L, false);
    const k = Math.max(0, L.life) / L.dur;
    L.m.position.copy(L.n).multiplyScalar(R + 0.3 + k * 11).addScaledVector(L.side, Math.sin(t * 0.6 + L.sway) * 0.7 * k);
    L.m.quaternion.setFromUnitVectors(UP, L.n);
    const sc = (t < 4.5 || L.life < 0) ? 0.0001 : Math.min(1, k * 8) * (1 - Math.pow(k, 3));
    L.m.scale.setScalar(Math.max(0.0001, sc));
  }

  // space motion
  for (const c of clouds) c.pivot.rotation.y += c.speed * dt;
  for (const o of orbits) o.holder.rotation.y += o.speed * dt;
  for (const it of orbitItems) {
    it.rotation.y += it.userData.spin * dt;
    if (!it.userData.calm) it.rotation.x += it.userData.spin * 0.4 * dt;
    if (it.userData.built) {
      it.position.y = Math.sin(t * 0.9 + it.userData.bob) * 0.6;
      if (it.userData.kind === 'star') it.scale.setScalar(1.1 * (1 + 0.14 * Math.sin(t * 3 + it.userData.bob)));
    }
  }
  dustRing.rotation.y += 0.02 * dt;
  moon.pivot.rotation.y += 0.012 * dt;
  moon.mesh.rotation.y += 0.05 * dt;
  nebula.material.uniforms.uTime.value = t;
  stars.material.uniforms.uTime.value = t;
  nebula.rotation.y = t * 0.002;
  stars.rotation.y = t * 0.002;

  // shooting stars
  const s = shooting;
  s.next -= dt;
  if (s.next <= 0 && s.life >= s.dur) { spawnShootingStar(); s.next = rand(3, 7); }
  if (s.life < s.dur) {
    s.life += dt;
    s.mesh.position.addScaledVector(s.vel, dt);
    const k = s.life / s.dur;
    s.mesh.material.opacity = Math.sin(Math.min(1, k) * Math.PI) * 0.9;
  } else s.mesh.material.opacity = 0;

  composer.render();
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  syncDither();
});
