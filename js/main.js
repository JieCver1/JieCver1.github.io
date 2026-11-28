import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PROJECTS } from './data/projects.js';
import { V3, UP, R, easeOutBack, easeInOut, rand, builders, surf } from './world/utils.js';
import { createBuildings } from './world/buildings.js';
import { createPlanetAndProps } from './world/planet.js';
import { createSpace } from './world/space.js';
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
const HOME_POS = new V3(0, isMobile ? 52 : 38, isMobile ? 64 : 48);
const HOME_TARGET = new V3(0, 3, 0);
camera.position.set(0, 90, 160);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 7;
controls.maxDistance = 90;
controls.maxPolarAngle = Math.PI * 0.9;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.4;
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

// ---------- world & space ----------
const { nebula, stars, shooting, spawnShootingStar, orbitItems, orbits, plane, dustRing, moon, clouds, discordPlanet } = createSpace(scene);

const world = new THREE.Group();
scene.add(world);

const { pickables, projectObjs, worldReadyTime: WORLD_READY } = createBuildings(world, PROJECTS);
const { planet, story, lanterns, resetLantern } = createPlanetAndProps(world, PROJECTS, projectObjs);

const discordData = PROJECTS.find((p) => p.id === 'discord');
if (discordData && discordPlanet) {
  const labelEl = document.createElement('div');
  labelEl.className = 'label';
  labelEl.textContent = discordData.short;
  document.body.appendChild(labelEl);

  const dLight = new THREE.PointLight(discordData.color, 0, 14, 2);
  discordPlanet.group.add(dLight);

  projectObjs.discord = {
    group: discordPlanet.group,
    mats: [discordPlanet.orbMat],
    data: discordData,
    height: discordPlanet.radius + 3.8,
    size: discordPlanet.radius * 2,
    labelEl,
    readyAt: WORLD_READY,
    spinners: [],
    light: dLight,
    hoverAmt: 0,
    basePos: new V3(),
    n: UP.clone(),
    fwd: new V3(0, 0, 1),
    isOrbitPlanet: true
  };
}

// ---------- audio & UI ----------
initMusicUI();

let camTween = null;
function flyTo(pos, target, dur = 1.4) {
  camTween = { t: 0, dur, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), pos, target };
}

const ui = createUI({ projects: PROJECTS, projectObjs, controls, isMobile, HOME_POS, HOME_TARGET, flyTo });

// ---------- interaction ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(9, 9);
let hovered = null, worldReady = false;
const canHover = matchMedia('(hover: hover)').matches;
const pickList = [planet, ...pickables, ...(discordPlanet ? discordPlanet.pickables : [])];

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
  const id = pick();
  if (id) ui.openProject(id); else if (ui.activeId) ui.closeProject();
});

function pick() {
  if (!worldReady) return null;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickList, false)[0];
  return hit ? (hit.object.userData.pid || null) : null;
}

// ---------- loop ----------
const clock = new THREE.Clock();
const tmp = new V3(), tmp2 = new V3();

$('bar').style.width = '100%';
setTimeout(() => $('loader').classList.add('done'), 350);
flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 3.6);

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
    setTimeout(() => $('hint').classList.remove('show'), 6000);
    document.querySelectorAll('nav button:not(.minor)').forEach((b, i) => setTimeout(() => b.classList.add('in'), i * 80));
  }

  if (camTween) {
    camTween.t += dt;
    const k = easeInOut(Math.min(1, camTween.t / camTween.dur));
    camera.position.lerpVectors(camTween.fromPos, camTween.pos, k);
    controls.target.lerpVectors(camTween.fromTarget, camTween.target, k);
    if (k >= 1) camTween = null;
  }
  controls.enabled = !camTween;
  controls.update();

  const hid = (worldReady && !camTween && canHover) ? pick() : null;
  if (hid !== hovered) { hovered = hid; renderer.domElement.style.cursor = hid ? 'pointer' : 'grab'; }

  // buildings & orbiting planets
  const activeId = ui.activeId;
  for (const id in projectObjs) {
    const o = projectObjs[id];
    const want = (id === hovered || id === activeId) ? 1 : 0;
    o.hoverAmt += (want - o.hoverAmt) * Math.min(1, dt * 8);
    for (const m of o.mats) {
      if (!m.userData.baseEmissive) m.emissive.set(o.data.color);
      m.emissiveIntensity = m.userData.baseEmissive + o.hoverAmt * 0.22;
    }
    o.light.intensity = o.hoverAmt * 25 + (t > o.readyAt ? 4 : 0);

    let lift = o.hoverAmt * 0.35;
    if (o.hop !== undefined) {
      o.hop += dt;
      lift += Math.max(0, Math.sin(Math.min(o.hop, 0.6) / 0.6 * Math.PI)) * 0.8;
      if (o.hop > 0.6) delete o.hop;
    }

    if (o.isOrbitPlanet) {
      o.group.getWorldPosition(o.basePos);
      o.group.scale.setScalar(1 + o.hoverAmt * 0.08);
    } else {
      o.group.position.copy(o.basePos).addScaledVector(o.n, lift);
      o.group.scale.setScalar(1 + o.hoverAmt * 0.04);
    }

    for (const s of o.spinners) {
      if (s.sway) {
        s.mesh.rotation.z = Math.sin(t * 1.4) * 0.045;
        s.mesh.rotation.x = Math.cos(t * 1.1) * 0.03;
      } else {
        s.mesh.rotation.y += dt * (s.hover ? 0.9 : 1.6);
        if (s.hover && t > o.readyAt) s.mesh.position.y = s.baseY + Math.sin(t * 1.6) * 0.25;
      }
    }

    // label: above the building or orbiting planet
    if (o.isOrbitPlanet) {
      tmp.copy(o.basePos).add(new V3(0, o.height, 0));
      tmp.project(camera);
      const vis = tmp.z < 1 && t > o.readyAt && !(activeId && id !== activeId);
      o.labelEl.classList.toggle('ready', vis);
      o.labelEl.classList.toggle('hover', id === hovered || id === activeId);
      o.labelEl.style.transform = `translate(-50%, -100%) translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`;
    } else {
      tmp.copy(o.basePos).addScaledVector(o.n, o.height + (o.data.minor ? 0.7 : 1.1) + lift);
      const facing = tmp2.subVectors(camera.position, tmp).normalize().dot(o.n) > 0.05;
      tmp.project(camera);
      const vis = facing && tmp.z < 1 && t > o.readyAt && !(activeId && id !== activeId);
      o.labelEl.classList.toggle('ready', vis);
      o.labelEl.classList.toggle('hover', id === hovered || id === activeId);
      o.labelEl.style.transform = `translate(-50%, -100%) translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`;
    }
  }

  // story props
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
  if (discordPlanet) {
  discordPlanet.pivot.rotation.y += 0.032 * dt; // slower, majestic distant orbit
  discordPlanet.mesh.rotation.y += 0.12 * dt;
  discordPlanet.orb.rotation.y += 1.6 * dt;
  discordPlanet.orb.position.y = 2.40 + Math.sin(t * 2.4) * 0.06;
  if (discordPlanet.orbHalo) discordPlanet.orbHalo.scale.setScalar(1 + Math.sin(t * 3.0) * 0.15);
  if (discordPlanet.companionPivot) discordPlanet.companionPivot.rotation.y += 0.65 * dt;
  if (discordPlanet.sparks) {
    for (const sp of discordPlanet.sparks) {
      const k = ((t * 0.42 + sp.phase) % 1);
      sp.curve.getPoint(k, sp.mesh.position);
      sp.mesh.scale.setScalar(Math.sin(k * Math.PI) * 1.15);
    }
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