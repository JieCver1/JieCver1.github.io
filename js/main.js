import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CATEGORIES, SECTION_OF } from './data/categories.js';
import { V3, UP, R, HOME_CTX, easeOutBack, easeInOut, rand, builders, surf } from './world/utils.js';
import { createBuildings } from './world/buildings.js';
import { createPlanetAndProps } from './world/planet.js';
import { createSeasons, initSeasonUI } from './world/seasons.js';
import { createSpace } from './world/space.js';
import { createLandmarks } from './world/landmarks.js';
import { createMoonlet } from './world/moonlet.js';
import { createConstellation } from './world/constellation.js';
import { createRoom } from './world/rooms.js';
import { createPostFX } from './world/postfx.js';
import { initMusicUI, Music } from './audio/synth.js';
import { createUI } from './ui/panel.js';
import { createNotebook } from './ui/notebook.js';

const $ = (id) => document.getElementById(id);
const isMobile = matchMedia('(max-width: 640px)').matches;
const sections = CATEGORIES;
const byId = Object.fromEntries(sections.map((s) => [s.id, s]));

// ---------- renderer / scene / camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: false });
// One pixel-art pixel is a whole number of *screen* pixels, so the upscale is exact and never smeared:
// 2 screen px on ordinary displays, 3 on retina (1.5 CSS px), which keeps the pixel look with more detail.
const pixelRatio = () => { const dpr = window.devicePixelRatio || 1; return dpr / Math.max(2, Math.round(dpr * 1.5)); };
renderer.setPixelRatio(pixelRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // hard-edged shadows read as clean pixel shapes; soft ones smear
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 600);
const HOME_POS = new V3(0, isMobile ? 52 : 38, isMobile ? 64 : 50);
const HOME_TARGET = new V3(0, 2, 0);
camera.position.set(0, 90, 160);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 6;
controls.maxDistance = 120;
controls.maxPolarAngle = Math.PI * 0.9;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;
controls.target.copy(HOME_TARGET);

const { composer, syncDither, renderPass, ditherPass, outlinePass } = createPostFX(renderer, scene, camera);
// The book of notes and the painting studio are shown at full, crisp resolution with no retro dither,
// so text and paintings stay sharp; everywhere else is pixel art.
const CRISP_ROOMS = new Set(['notes', 'projects']);
function setCrisp(crisp) {
  const ratio = crisp ? Math.min(window.devicePixelRatio || 1, 2) : pixelRatio();
  renderer.setPixelRatio(ratio);
  composer.setPixelRatio(ratio); // the composer keeps its own ratio: without this it stays at half resolution
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  ditherPass.enabled = !crisp;
  outlinePass.enabled = !crisp;
  renderer.domElement.style.imageRendering = crisp ? 'auto' : '';
  syncDither();
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xffe8cc, 0x34465e, 0.9);
scene.add(hemi);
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

// ---------- J-320: the rose, the landmarks and the story ----------
const { sky: seasonSky, nebula, stars, shooting, spawnShootingStar, orbitItems, orbits, plane, dustRing, moon, clouds } = createSpace(scene);

const world = new THREE.Group();
scene.add(world);
const homeCtx = { ...HOME_CTX, group: world };
const home = createBuildings(homeCtx, byId.home.entries, { category: byId.home, startTime: 1.8 });
const lms = createLandmarks(homeCtx, sections, { startTime: 2.2 });
const { planet, story, lanterns, resetLantern, seasonal } =
  createPlanetAndProps(world, [...byId.home.entries, ...lms.entries], { ...home.objs, ...lms.objs });
// spring, summer, autumn, winter or Christmas: the header button switches, today's date picks the first
const seasons = createSeasons(world, { ...seasonal, sky: seasonSky, lights: { hemi, sun } });
window.__dbg = { camera, controls, world, seasons }; // TEMP-DEBUG
initSeasonUI(seasons, (name) => Music.setSeason(name));

// Everlight's moonlet, and the event constellation in the sky above J-320
const moonlet = createMoonlet(scene, byId.community, { startTime: 3.4 });
const skyGroup = new THREE.Group();
skyGroup.position.set(0, 27, -4);
scene.add(skyGroup);
const sky = byId.events.entries.length
  ? createConstellation({ id: 'events', group: skyGroup }, byId.events.entries, { startTime: 3.8 })
  : { objs: {}, pickables: [], readyTime: 0 };

const outsideObjs = { ...home.objs, ...lms.objs, ...moonlet.objs, ...sky.objs };
const WORLD_READY = Math.max(home.readyTime, lms.readyTime, moonlet.readyTime, sky.readyTime);
const entryData = (id) => outsideObjs[id]?.data || sections.flatMap((s) => s.entries).find((e) => e.id === id);

// ---------- rooms (built the first time you step inside) ----------
const rooms = {};
const getRoom = (secId) => (rooms[secId] ||= createRoom(byId[secId], renderer.domElement, renderer));

const view = { mode: 'outside', room: null, section: 'home', activeId: null, busy: false };
const activeCam = () => (view.mode === 'inside' ? view.room.camera : camera);
const activeCtl = () => (view.mode === 'inside' ? view.room.controls : controls);

// ---------- camera flights ----------
const ZERO = new V3();
let camTween = null, followFn = null;
const lastCenter = new V3();
function flyTo(pos, target, dur = 1.4, follow = null) {
  if (camTween) camTween.resolve();
  followFn = follow;
  const cam = activeCam(), ctl = activeCtl();
  return new Promise((resolve) => {
    camTween = { t: 0, dur, cam, ctl, fromPos: cam.position.clone(), fromTarget: ctl.target.clone(), pos, target, follow, resolve };
    if (follow) lastCenter.copy(follow());
  });
}

const fadeEl = $('fade');
const fade = (on) => new Promise((r) => { fadeEl.classList.toggle('on', on); setTimeout(r, 380); });

function doorView(o) {
  const target = o.basePos.clone().addScaledVector(o.wN, o.height * 0.35);
  const dir = o.wN.clone().multiplyScalar(0.55).addScaledVector(o.wFwd, 0.85).normalize();
  return { pos: target.clone().addScaledVector(dir, o.size * 1.3 + 2.5), target };
}
function moonletView() {
  const r = moonlet.ctx.radius;
  const out = moonlet.center().setY(0).normalize();
  const dir = out.multiplyScalar(0.7).addScaledVector(UP, 0.75).normalize();
  return { pos: dir.multiplyScalar(17 * (isMobile ? 1.5 : 1)), target: new V3(0, r + 0.8, 0) };
}
function skyView() {
  const hill = lms.objs['lm-events'];
  const pos = hill.basePos.clone().addScaledVector(hill.wN, 4.5).addScaledVector(hill.wFwd, 3);
  return { pos, target: skyGroup.position.clone() };
}

/* ---------- going inside and back out ---------- */
async function enterRoom(secId) {
  if (view.mode === 'inside' && view.room.secId === secId) return;
  view.busy = true;
  if (view.mode === 'inside') await swapToOutside();
  const lm = lms.objs[`lm-${secId}`];
  if (lm) { const d = doorView(lm); await flyTo(d.pos, d.target, 1.1); }
  await fade(true);
  const room = getRoom(secId);
  room.camera.aspect = innerWidth / innerHeight;
  room.camera.updateProjectionMatrix();
  view.mode = 'inside';
  view.room = room;
  renderPass.scene = room.scene;
  renderPass.camera = room.camera;
  controls.enabled = false;
  room.controls.enabled = true;
  room.camera.position.copy(room.view.pos).add(new V3(0, 0.8, 5));
  room.controls.target.copy(room.view.target);
  room.onEnter?.();

  // Crisp native/retina resolution when reading inside the book of notes
  setCrisp(CRISP_ROOMS.has(secId));

  ui.setInside(true, `${byId[secId].icon} ${byId[secId].name}`);
  if (secId === 'notes') notebook.open();
  for (const o of Object.values(outsideObjs)) o.labelEl.classList.remove('ready');
  fade(false);
  await flyTo(room.view.pos.clone(), room.view.target.clone(), 1.0);
  view.busy = false;
}

async function swapToOutside() {
  const secId = view.room.secId;
  await fade(true);
  view.room.controls.enabled = false;
  for (const it of Object.values(view.room.items)) it.labelEl.classList.remove('ready');
  view.mode = 'outside';
  view.room = null;
  renderPass.scene = scene;
  renderPass.camera = camera;

  setCrisp(false);

  if (secId === 'notes') notebook.close();
  ui.setInside(false);
  const lm = lms.objs[`lm-${secId}`];
  if (lm) { const d = doorView(lm); camera.position.copy(d.pos); controls.target.copy(d.target); }
  fade(false);
}

/* ---------- navigation (called by the UI and by clicks) ---------- */
async function goSection(secId) {
  const sec = byId[secId];
  closePanelOnly();
  view.section = secId;
  ui.setSection(secId);
  Music.setMood(secId);
  if (sec.view === 'room') return enterRoom(secId);
  if (view.mode === 'inside') await swapToOutside();
  if (sec.view === 'rose') return flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 1.6);
  if (sec.view === 'sky') {
    const v = skyView();
    await flyTo(v.pos, v.target, 1.8);
    if (!sec.entries.length) ui.hint('🌠 Events — coming soon: one star for every hackathon, conference and talk.');
    return;
  }
  if (sec.view === 'moonlet') { const v = moonletView(); return flyTo(v.pos, v.target, 1.8, moonlet.center); }
}

async function openEntry(id) {
  const secId = SECTION_OF[id];
  const sec = byId[secId];
  if (!sec) return;
  if (view.section !== secId) { view.section = secId; ui.setSection(secId); Music.setMood(secId); }
  const data = entryData(id);
  view.activeId = id;
  ui.setActiveEntry(id);
  Music.chime();

  if (sec.view === 'room') {
    await enterRoom(secId);
    if (sec.room === 'cardbook') return notebook.goTo(id); // the book turns to that note's spread
    const it = view.room.items[id];
    if (!it) return;
    ui.showPanel(it.data);
    const pos = it.focus.pos.clone(), target = it.focus.target.clone();
    if (!isMobile) { pos.x += 2.2; target.x += 2.2; }
    return flyTo(pos, target, 1.0);
  }

  if (view.mode === 'inside') await swapToOutside();
  const o = outsideObjs[id];
  ui.showPanel(data);
  if (!o) return;
  const target = o.basePos.clone().addScaledVector(o.wN, o.height * 0.45);
  const dir = o.wN.clone().multiplyScalar(0.8).addScaledVector(o.wFwd, 0.6).normalize();
  const dist = o.planetId === 'events' ? 8 : (o.minor ? 10 : 15);
  const camPos = target.clone().addScaledVector(dir, dist);
  if (!isMobile) {
    const right = new V3().crossVectors(dir, o.wN).normalize();
    target.addScaledVector(right, -3);
    camPos.addScaledVector(right, -3);
  }
  o.hop = 0;
  if (o.planetId === 'community') {
    const c = moonlet.center();
    return flyTo(camPos.sub(c), target.sub(c), 1.4, moonlet.center);
  }
  return flyTo(camPos, target);
}

function closePanelOnly() {
  view.activeId = null;
  ui.setActiveEntry(null);
  ui.hidePanel();
}

function closeEntry() {
  if (!view.activeId) return;
  closePanelOnly();
  if (view.mode === 'inside') {
    if (view.room.secId === 'notes') return;
    return flyTo(view.room.view.pos.clone(), view.room.view.target.clone(), 1.0);
  }
  const sec = byId[view.section];
  if (sec.view === 'sky') { const v = skyView(); return flyTo(v.pos, v.target, 1.2); }
  if (sec.view === 'moonlet') { const v = moonletView(); return flyTo(v.pos, v.target, 1.2, moonlet.center); }
  return flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 1.4);
}

async function goOutside() {
  closePanelOnly();
  if (view.mode === 'inside') { view.busy = true; await swapToOutside(); view.busy = false; }
  view.section = 'home';
  ui.setSection('home');
  Music.setMood('planet');
  return flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 1.6);
}

function back() {
  if (view.activeId) return closeEntry();
  if (view.mode === 'inside' || view.section !== 'home') return goOutside();
}

let navQueue = Promise.resolve();
const queued = (fn) => (...args) => (navQueue = navQueue.then(() => fn(...args)).catch((e) => console.error(e)));

// ---------- audio & UI ----------
initMusicUI();
const ui = createUI({
  sections,
  entryLookup: (id) => entryData(id),
  onSection: queued(goSection),
  onEntry: queued(openEntry),
  onBack: queued(back),
  onClosePanel: queued(closeEntry),
  onOutside: queued(goOutside)
});

// the book of notes (HTML, shown over the lamp-lit desk inside the Notes landmark)
const notebook = createNotebook({ entries: byId.notes.entries, onOutside: () => queued(goOutside)() });

// ---------- interaction ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(9, 9);
let hovered = null, worldReady = false;
const canHover = matchMedia('(hover: hover)').matches;
const outsidePick = [planet, ...home.pickables, ...lms.pickables, ...moonlet.pickables, moonlet.mesh, ...sky.pickables];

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
  if (hit?.kind === 'landmark') queued(goSection)(hit.id);
  else if (hit?.kind === 'entry') queued(openEntry)(hit.id);
  else if (hit?.kind === 'planet') queued(goSection)(hit.id);
  else if (view.activeId) queued(closeEntry)();
});

function pick() {
  if (!worldReady || view.busy) return null;
  raycaster.setFromCamera(pointer, activeCam());
  const list = view.mode === 'inside' ? view.room.pickables : outsidePick;
  const hit = raycaster.intersectObjects(list, false)[0];
  if (!hit) return null;
  const pid = hit.object.userData.pid;
  if (pid?.startsWith('lm-')) return { kind: 'landmark', id: pid.slice(3) };
  if (pid) return { kind: 'entry', id: pid };
  if (hit.object.userData.planet) return { kind: 'planet', id: hit.object.userData.planet };
  return null;
}
const hoverKey = (h) => (h ? `${h.kind}:${h.id}` : null);

// ---------- loop ----------
const clock = new THREE.Clock();
const tmp = new V3(), tmp2 = new V3(), tmpA = new V3(), tmpB = new V3();

$('bar').style.width = '100%';
setTimeout(() => $('loader').classList.add('done'), 350);
flyTo(HOME_POS.clone(), HOME_TARGET.clone(), 3.6);

function placeLabel(el, worldPos, visible) {
  tmp.copy(worldPos).project(activeCam());
  el.classList.toggle('ready', visible && tmp.z < 1);
  el.style.transform = `translate(-50%, -100%) translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px)`;
}

function hoverMats(o, want, dt) {
  o.hoverAmt += (want - o.hoverAmt) * Math.min(1, dt * 8);
  for (const m of o.mats) {
    if (!m.userData.baseEmissive) m.emissive.set(o.data.color);
    m.emissiveIntensity = (m.userData.baseEmissive || 0) + o.hoverAmt * 0.22;
  }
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

  moonlet.update(t, dt);
  scene.updateMatrixWorld();

  const center = followFn ? followFn() : null;
  if (camTween) {
    camTween.t += dt;
    const k = easeInOut(Math.min(1, camTween.t / camTween.dur));
    const base = camTween.follow ? center : ZERO;
    camTween.cam.position.lerpVectors(camTween.fromPos, tmpA.copy(camTween.pos).add(base), k);
    camTween.ctl.target.lerpVectors(camTween.fromTarget, tmpB.copy(camTween.target).add(base), k);
    if (k >= 1) { const r = camTween.resolve; camTween = null; r(); }
  } else if (center && view.mode === 'outside') {
    tmpA.subVectors(center, lastCenter);
    camera.position.add(tmpA);
    controls.target.add(tmpA);
  }
  if (center) lastCenter.copy(center);
  controls.enabled = view.mode === 'outside' && !camTween;
  if (view.room) view.room.controls.enabled = view.mode === 'inside' && !camTween;
  activeCtl().update();

  const h = (worldReady && !camTween && canHover) ? pick() : null;
  if (hoverKey(h) !== hoverKey(hovered)) { hovered = h; renderer.domElement.style.cursor = h ? 'pointer' : 'grab'; }
  const hoverId = hovered?.kind === 'entry' ? hovered.id : hovered?.kind === 'landmark' ? `lm-${hovered.id}` : null;
  const activeId = view.activeId;

  if (view.mode === 'inside') {
    const room = view.room;
    room.update(t, dt);
    const hideLabels = room.secId === 'notes';
    for (const id in room.items) {
      const it = room.items[id];
      hoverMats(it, id === hoverId || id === activeId ? 1 : 0, dt);
      const near = it.anchor.distanceTo(room.camera.position) < 11 || it.data.featured;
      const show = !hideLabels && (activeId ? id === activeId : (near || id === hoverId));
      placeLabel(it.labelEl, it.anchor, !view.busy && show);
      it.labelEl.classList.toggle('hover', id === hoverId || id === activeId);
    }
  } else {
    for (const id in outsideObjs) {
      const o = outsideObjs[id];
      hoverMats(o, id === hoverId || id === activeId ? 1 : 0, dt);
      o.light.intensity = o.hoverAmt * 25 + (t > o.readyAt ? 4 : 0);
      let lift = o.hoverAmt * 0.35;
      if (o.hop !== undefined) {
        o.hop += dt;
        lift += Math.max(0, Math.sin(Math.min(o.hop, 0.6) / 0.6 * Math.PI)) * 0.8;
        if (o.hop > 0.6) delete o.hop;
      }
      o.group.position.copy(o.localPos).addScaledVector(o.n, o.isLandmark ? lift * 0.3 : lift);
      o.group.scale.setScalar((o.inBelt ? 0.55 : 1) * (1 + o.hoverAmt * (o.isLandmark ? 0.02 : 0.04)));
      const pm = o.group.parent.matrixWorld;
      o.basePos.copy(o.localPos).applyMatrix4(pm);
      o.wN.copy(o.n).transformDirection(pm);
      o.wFwd.copy(o.fwd).transformDirection(pm);

      for (const s of o.spinners) {
        if (s.butterfly) {
          const bf = s.butterfly;
          const flap = Math.sin(t * 11.5) * 0.78;
          bf.wingL.rotation.z = flap;
          bf.wingR.rotation.z = -flap;
          s.mesh.position.x = Math.sin(t * 1.3) * 0.35;
          s.mesh.position.z = Math.sin(t * 2.6) * 0.18;
          if (t > o.readyAt) s.mesh.position.y = s.baseY + Math.sin(t * 2.1) * 0.22;
          s.mesh.rotation.y = Math.cos(t * 1.3) * 0.45;
        } else if (s.sway) {
          s.mesh.rotation.z = Math.sin(t * 1.4) * 0.045;
          s.mesh.rotation.x = Math.cos(t * 1.1) * 0.03;
        } else {
          s.mesh.rotation.y += dt * (s.hover ? 0.9 : 1.6);
          if (s.hover && t > o.readyAt) s.mesh.position.y = s.baseY + Math.sin(t * 1.6) * 0.25;
        }
      }

      const inSky = o.planetId === 'events';
      const onLevel = activeId ? id === activeId : (inSky ? view.section === 'events' : view.section !== 'events');
      tmp2.copy(o.basePos).addScaledVector(o.wN, o.height + (o.minor ? 0.7 : 1.1) + lift);
      const facing = inSky || tmp.subVectors(activeCam().position, tmp2).normalize().dot(o.wN) > 0.05;
      placeLabel(o.labelEl, tmp2, !view.busy && onLevel && facing && t > o.readyAt);
      o.labelEl.classList.toggle('hover', id === hoverId || id === activeId);
    }
  }

  for (const sm of story.smokes) sm.puffs.forEach((p, i) => {
    const k = (t * 0.3 + sm.off + i / sm.puffs.length) % 1;
    p.position.set(Math.sin(t + i) * 0.15 * k, sm.top + k * 1.6, Math.cos(t * 0.7 + i) * 0.1 * k);
    p.scale.setScalar(0.08 + k * 0.22);
    p.material.opacity = (1 - k) * 0.55;
  });
  for (const tail of story.tails) tail.rotation.y = Math.sin(t * 2.2) * 0.45;
  for (const st of story.stars) st.rotation.y = t * 1.2;
  if (story.stars[0]?.parent.visible) story.xmasTwinkle(t); // the tree's lights twinkle at Christmas
  seasons.update(dt, t);
  story.santa.update(dt, t);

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

  for (const L of lanterns) {
    L.life += dt;
    if (L.life >= L.dur) resetLantern(L, false);
    const k = Math.max(0, L.life) / L.dur;
    L.m.position.copy(L.n).multiplyScalar(R + 0.3 + k * 11).addScaledVector(L.side, Math.sin(t * 0.6 + L.sway) * 0.7 * k);
    L.m.quaternion.setFromUnitVectors(UP, L.n);
    const sc = (t < 4.5 || L.life < 0) ? 0.0001 : Math.min(1, k * 8) * (1 - Math.pow(k, 3));
    L.m.scale.setScalar(Math.max(0.0001, sc));
  }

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
  for (const cam of [camera, ...Object.values(rooms).map((r) => r.camera)]) {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  setCrisp(view.mode === 'inside' && CRISP_ROOMS.has(view.room?.secId));
});