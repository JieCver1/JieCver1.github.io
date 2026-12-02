import * as THREE from 'three';
import { V3, R, rand, randomDir } from './utils.js';
import { PALETTE } from './palette.js';

/* =====================================================================
   SEASONS on J-320: spring, summer, autumn, winter and Christmas.
   A season paints the ground in patches, recolours the trees and the light,
   shows its own details (seasonDecor.js) and fills the air with its weather:
   petals, fireflies, falling leaves or snow.
   Christmas is winter plus the decorations (a tree, presents, a snowman,
   a sleigh and candy canes), which planet.js builds and keeps hidden.
   Nothing is rebuilt: switching only changes colours and visibility.
   ===================================================================== */

const T = PALETTE.terrain;

/* Ground colour for one face of the planet, per season. Each face knows its terrain kind,
   its slot in the palette (idx), a patch noise (p, -1..1) and a random number (rnd), so a
   season paints patches and single specks instead of one flat colour. */
const by = (list, i) => list[Math.min(i, list.length - 1)];
function springGround({ kind, idx, p, rnd }) {
  if (kind === 'water') return by(['#5a8eaa', '#76a8c2'], idx);
  if (kind === 'magic') return by(['#a3cdc4', '#77a3a4', '#668f97'], idx);
  if (rnd < 0.03) return ['#d8e6a2', '#e6dfb0', '#d9d9b8', '#cfd8a8'][Math.floor(rnd * 133) % 4]; // a haze of wildflowers in the grass
  if (p > 0.4) return '#c3e391';                                                                  // fresh shoots
  if (p < -0.45) return '#86bb6a';
  return kind === 'grass' ? by(['#b2d683', '#97c26c', '#a8cf7a'], idx) : by(['#8cc08e', '#a9cf88'], idx);
}
function summerGround({ kind, idx, p, rnd }) {
  if (kind === 'grass' || kind === 'meadow') {
    if (p > 0.58) return rnd < 0.5 ? '#cfc77a' : '#c2b86c';  // sun-dried patches
    if (rnd < 0.025) return '#e8d75c';                        // buttercups
  }
  return by(T[kind], idx);
}
function autumnGround({ kind, idx, p, rnd }) {
  if (kind === 'water') return by(['#4a7893', '#5f8ca5'], idx);
  if (kind === 'magic') return rnd < 0.1 ? '#b8865a' : by(['#a9b9a3', '#81938a', '#6f817c'], idx);
  if (rnd < 0.07) return '#b8643a';                          // fallen red leaves
  if (rnd < 0.12) return '#8f6b45';                          // bare earth
  if (p > 0.3) return rnd < 0.5 ? '#d9a54a' : '#cf9640';     // golden carpets of leaves
  if (p < -0.35) return '#9fa35e';                           // the last green grass
  return kind === 'grass' ? by(['#c9b05c', '#bb8f45', '#c8a455'], idx) : by(['#a9a466', '#b99659'], idx);
}
function winterGround({ kind, idx, p, rnd }) {
  if (kind === 'water') return rnd < 0.12 ? '#e4f2fa' : by(['#bcd8e6', '#a5c7da'], idx); // ice with pale cracks
  if (kind === 'magic') return by(['#d7ecee', '#b9d3d8', '#a2c0c8'], idx);
  if (p < -0.5 && rnd < 0.55) return kind === 'meadow' ? '#b8c6b6' : '#c3cfc0'; // frosted grass showing through
  if (rnd < 0.05) return '#ffffff';                                            // glints of fresh snow
  if (p > 0.35) return '#d7e3ef';                                              // blue shade of deep drifts
  return by(['#f1f5f8', '#e4ebf1', '#eaf0f5'], idx);
}
export const SEASONS = {
  spring: {
    baobab: '#93c46a',
    label: 'Spring', icon: '🌸',
    ground: springGround,
    round: ['#86c46c', '#f4b3c6', '#f9d3de', '#5f9a8a'],
    cone: ['#5fa866', '#4b9262', '#f2b4c4', '#3f8078'],
    snowCaps: false,
    hemi: [0xfff0dc, 0x3a4e62, 0.95], sun: [0xffe2b8, 2.1],
    weather: { kind: 'petal', count: 260, colors: ['#f8bfd0', '#ffffff', '#f4a6bd', '#fde2ea'], size: 0.16, speed: 0.55 }
  },
  summer: {
    baobab: '#7a9a52',
    label: 'Summer', icon: '☀️',
    ground: summerGround,
    round: ['#4f9a5b', '#3f8058', '#efb592', '#3f7f78'],
    cone: ['#4f9a5b', '#3f8058', '#efb592', '#3f7f78'],
    snowCaps: false,
    hemi: [0xffe8cc, 0x34465e, 0.9], sun: [0xffd6a0, 2.1],
    weather: { kind: 'firefly', count: 120, colors: ['#ffe58a', '#fff3b0', '#d8ff9a'], size: 0.14, speed: 0.25 }
  },
  autumn: {
    baobab: '#c98a3a',
    label: 'Autumn', icon: '🍂',
    ground: autumnGround,
    round: ['#e0913a', '#c9562f', '#f0c04a', '#9a7a48'],
    cone: ['#4f7f4f', '#3f6b4a', '#e39b3e', '#3f6f68'],
    snowCaps: false,
    hemi: [0xffdcb4, 0x3e4458, 0.9], sun: [0xffbe82, 2.15],
    weather: { kind: 'leaf', count: 220, colors: ['#e0913a', '#c9562f', '#f0c04a', '#b8682e'], size: 0.18, speed: 0.6 }
  },
  winter: {
    baobab: '#e3ebee',
    label: 'Winter', icon: '❄️',
    ground: winterGround,
    round: ['#e8eff1', '#d6e3e6', '#f1f5f7', '#cbdfe1'],
    cone: ['#2f6b4a', '#2a5e44', '#3a7050', '#2f6a66'],
    snowCaps: true,
    hemi: [0xe6eeff, 0x3a4a66, 1.0], sun: [0xfff0e0, 1.9],
    weather: { kind: 'snow', count: 420, colors: ['#ffffff', '#eef4ff', '#dde9ff'], size: 0.15, speed: 0.9 }
  }
};
SEASONS.christmas = { ...SEASONS.winter, label: 'Christmas', icon: '🎄', christmas: true };
export const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter', 'christmas'];

// the season for today's date (northern hemisphere); Christmas from 1 Dec to 6 Jan
export function seasonForDate(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if (m === 11 || (m === 0 && day <= 6)) return 'christmas';
  if (m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

/* The air above the planet: one Points cloud, re-coloured and re-paced per season.
   Each flake falls toward the planet's centre, drifts sideways, and starts again from high up. */
function createWeather(world) {
  const N = 420;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const material = new THREE.PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  world.add(points);
  const flakes = Array.from({ length: N }, () => ({ n: new V3(), r: 0, side: new V3(), ph: rand(0, 6.28), sp: rand(0.6, 1.4) }));
  let W = null;

  const low = () => (W.kind === 'firefly' ? R + 0.2 : R + 0.05);
  const high = () => (W.kind === 'firefly' ? R + 2.6 : R + 9);
  function respawn(f, anywhere) {
    f.n.copy(randomDir());
    if (f.n.y < -0.6) f.n.y *= -1; // keep most of the weather on the side people look at
    f.n.normalize();
    f.r = anywhere ? rand(low(), high()) : high() - rand(0, 1.5);
    f.side.crossVectors(f.n, new V3(0, 1, 0));
    if (f.side.lengthSq() < 0.01) f.side.set(1, 0, 0);
    f.side.normalize();
  }
  const c = new THREE.Color(), p = new V3();
  return {
    set(w) {
      W = w;
      material.size = w.size;
      material.blending = w.kind === 'firefly' ? THREE.AdditiveBlending : THREE.NormalBlending;
      geo.setDrawRange(0, w.count);
      flakes.forEach((f, i) => {
        respawn(f, true);
        c.set(w.colors[i % w.colors.length]);
        col.set([c.r, c.g, c.b], i * 3);
      });
      geo.attributes.color.needsUpdate = true;
    },
    update(dt, t) {
      if (!W) return;
      for (let i = 0; i < W.count; i++) {
        const f = flakes[i];
        if (W.kind === 'firefly') { // fireflies hover and wander instead of falling
          f.r += Math.sin(t * 0.8 + f.ph) * dt * 0.3;
          f.n.addScaledVector(f.side, Math.sin(t * 0.5 + f.ph * 2) * dt * 0.02).normalize();
          if (f.r < low() || f.r > high()) respawn(f, true);
          const blink = 0.5 + 0.5 * Math.sin(t * 2.4 + f.ph * 3);
          c.set(W.colors[i % W.colors.length]).multiplyScalar(0.25 + blink);
          col.set([c.r, c.g, c.b], i * 3);
        } else {
          f.r -= W.speed * f.sp * dt;
          const sway = W.kind === 'snow' ? 0.015 : 0.035;
          f.n.addScaledVector(f.side, Math.sin(t * 1.3 + f.ph) * dt * sway).normalize();
          if (f.r < low()) respawn(f, false);
        }
        p.copy(f.n).multiplyScalar(f.r);
        pos.set([p.x, p.y, p.z], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
      if (W.kind === 'firefly') geo.attributes.color.needsUpdate = true;
    }
  };
}

/* Wire the season switch to the pieces planet.js hands over:
   planet (with userData.faces), leaves { round[], cone[], crowns[] }, snowCaps[], christmas[],
   decor (seasonDecor.js), sky (space.js), lights { hemi, sun } */
export function createSeasons(world, { planet, leaves, snowCaps, christmas, decor, sky, lights }) {
  const weather = createWeather(world);
  const colors = planet.geometry.attributes.color;
  const faces = planet.userData.faces;
  const c = new THREE.Color();
  let name = null;

  function set(next) {
    if (!SEASONS[next]) next = 'summer';
    if (next === name) return;
    name = next;
    const S = SEASONS[next];
    faces.forEach((face, f) => {
      c.set(S.ground(face));
      for (let k = 0; k < 3; k++) colors.setXYZ(f * 3 + k, c.r, c.g, c.b);
    });
    colors.needsUpdate = true;
    leaves.round.forEach((m, i) => m.color.set(S.round[i]));
    leaves.cone.forEach((m, i) => m.color.set(S.cone[i]));
    leaves.baobab.forEach((m) => m.color.set(S.baobab));
    // round trees lose their leaves in winter (bare branches show instead) and thin out in autumn
    leaves.crowns.forEach((m) => { m.visible = !S.snowCaps; m.scale.setScalar(next === 'autumn' ? 0.86 : 1); });
    decor.show(next);
    snowCaps.forEach((m) => { m.visible = S.snowCaps; });
    christmas.forEach((o) => { o.visible = !!S.christmas; });
    lights.hemi.color.setHex(S.hemi[0]); lights.hemi.groundColor.setHex(S.hemi[1]); lights.hemi.intensity = S.hemi[2];
    lights.sun.color.setHex(S.sun[0]); lights.sun.intensity = S.sun[1];
    weather.set(S.weather);
    sky?.set(next);
  }
  return { set, get name() { return name; }, update: (dt, t) => { weather.update(dt, t); decor.update(dt, t); sky?.update(dt); } };
}

// The season button in the header: shows the season, and a click moves to the next one.
export function initSeasonUI(seasons, onChange = () => {}) {
  const btn = document.getElementById('seasonBtn');
  const saved = localStorage.getItem('season');
  seasons.set(SEASONS[saved] ? saved : seasonForDate());
  onChange(seasons.name);
  const sync = () => {
    const S = SEASONS[seasons.name];
    btn.innerHTML = `<span aria-hidden="true">${S.icon}</span><span class="season-label">${S.label}</span>`;
    btn.title = `Season: ${S.label}. Click for the next season`;
  };
  btn.addEventListener('click', () => {
    const next = SEASON_ORDER[(SEASON_ORDER.indexOf(seasons.name) + 1) % SEASON_ORDER.length];
    seasons.set(next);
    localStorage.setItem('season', next);
    onChange(next);
    sync();
  });
  sync();
}
