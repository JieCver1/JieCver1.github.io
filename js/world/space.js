import * as THREE from 'three';
import { V3, UP, DOT, mat, glowMat, rand, noise3, buildIn, randomDir } from './utils.js';

export function createSpace(scene) {
  const nebula = new THREE.Mesh(
    new THREE.SphereGeometry(260, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime; varying vec3 vPos;
        float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vPos);
          float t = uTime * 0.008;
          float n1 = fbm(d * 2.0 + vec3(t, 0.0, -t));
          float n2 = fbm(d * 3.6 + vec3(5.2, 1.3, 2.8) + n1 * 1.8);
          float n3 = fbm(d * 7.0 + n2 * 2.0);
          vec3 col = mix(vec3(0.006, 0.010, 0.020), vec3(0.014, 0.020, 0.036), d.y * 0.5 + 0.5);
          float m1 = smoothstep(0.42, 0.85, n2);
          float m2 = smoothstep(0.48, 0.9, n1);
          float band = smoothstep(0.75, 0.0, abs(d.y - 0.15 + 0.25 * d.x));
          vec3 dawnDir = normalize(vec3(0.3, 0.12, -1.0));
          float dawn = max(0.0, dot(d, dawnDir));
          col += vec3(0.10, 0.16, 0.19) * m1 * (0.5 + band);          // dusty teal clouds
          col += vec3(0.30, 0.19, 0.10) * m2 * (0.4 + band * 0.8);    // amber haze
          col += vec3(0.40, 0.27, 0.19) * pow(m1 * m2, 1.6) * 1.1;    // rose-gold cores
          col += vec3(0.55, 0.46, 0.34) * pow(smoothstep(0.55, 0.95, n3) * m1, 2.0) * 0.4;
          col += vec3(0.60, 0.36, 0.16) * pow(dawn, 5.0) * (0.45 + 0.35 * m2);  // a distant sunrise
          col += vec3(1.0, 0.86, 0.62) * pow(dawn, 70.0) * 1.4;
          gl_FragColor = vec4(col * 0.55, 1.0);
        }`
    })
  );
  scene.add(nebula);

  const stars = (() => {
    const N = 2600, pos = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N), col = new Float32Array(N * 3);
    const palette = [new THREE.Color('#ffffff'), new THREE.Color('#bcd4ff'), new THREE.Color('#ffe6b0'), new THREE.Color('#ffd2a8')];
    for (let i = 0; i < N; i++) {
      const d = randomDir().multiplyScalar(rand(170, 230));
      pos.set([d.x, d.y, d.z], i * 3);
      size[i] = Math.random() < 0.04 ? rand(2.5, 3.5) : rand(1.0, 1.8);
      phase[i] = Math.random() * 10;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
      vertexShader: `
        attribute float aSize; attribute float aPhase; attribute vec3 aColor;
        uniform float uTime; uniform float uPR; varying vec3 vC; varying float vTw;
        void main(){ vC = aColor; vTw = 0.55 + 0.45 * sin(uTime * (0.8 + aPhase * 0.25) + aPhase * 6.28);
          gl_PointSize = aSize * uPR * (0.75 + 0.35 * vTw);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vC; varying float vTw;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = d < 0.5 ? 1.0 : 0.0;
          gl_FragColor = vec4(vC * (0.5 + vTw * 1.1), a); }`
    });
    const p = new THREE.Points(g, m);
    scene.add(p);
    return p;
  })();

  const shooting = (() => {
    const geo = new THREE.CylinderGeometry(0.12, 0.0, 14, 6, 1, true);
    geo.translate(0, -7, 0); // head at origin, tail behind
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(geo, m);
    scene.add(mesh);
    return { mesh, life: 1, dur: 1, vel: new V3(), next: 3 };
  })();

  function spawnShootingStar() {
    const s = shooting;
    const start = randomDir(); start.y = Math.abs(start.y) * 0.8 + 0.2; start.normalize().multiplyScalar(rand(110, 140));
    const tangent = new V3().crossVectors(start, randomDir()).normalize();
    tangent.y -= 0.3; tangent.normalize();
    s.vel.copy(tangent).multiplyScalar(rand(70, 110));
    s.mesh.position.copy(start);
    s.mesh.quaternion.setFromUnitVectors(UP, tangent);
    s.life = 0; s.dur = rand(0.9, 1.4);
  }

  /* =====================================================================
     ORBITS: dust ring, stars, crystals, potions, runes, orbs, moon
     ===================================================================== */
  const orbitItems = [];
  const orbits = [];

  const starGeo = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.4 : 0.95, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 1 });
    g.center();
    return g;
  })();

  const MAKERS = {
    star: () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(starGeo, glowMat('#ffd66b', 2.2)));
      return g;
    },
    crystal: () => {
      const g = new THREE.Group();
      const c = ['#a8e6da', '#ffd98a', '#f5b38f'][Math.floor(Math.random() * 3)];
      const big = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), glowMat(c, 1.5)); big.scale.y = 1.8;
      const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glowMat(c, 1.5)); s1.scale.y = 1.6; s1.position.set(0.7, -0.3, 0.2);
      const s2 = s1.clone(); s2.position.set(-0.6, -0.4, -0.2);
      g.add(big, s1, s2);
      return g;
    },
    potion: () => {
      const g = new THREE.Group();
      const c = ['#ffb06b', '#9fe3c8', '#ffd98a'][Math.floor(Math.random() * 3)];
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), new THREE.MeshStandardMaterial({ color: '#dfefff', transparent: true, opacity: 0.35, roughness: 0.1 }));
      const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), glowMat(c, 1.8));
      liquid.scale.y = 0.85; liquid.position.y = -0.06;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 10), new THREE.MeshStandardMaterial({ color: '#dfefff', transparent: true, opacity: 0.4 }));
      neck.position.y = 0.7;
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.22, 8), mat('#a8774a'));
      cork.position.y = 1.02;
      g.add(liquid, glass, neck, cork);
      return g;
    },
    rune: () => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 6, 6), glowMat('#ffcf6e', 1.8));
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 3), glowMat('#ffe6a8', 1.8));
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), glowMat('#ffffff', 2.4));
      g.add(ring, ring2, core);
      return g;
    },
    orb: () => {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), glowMat('#cfe9e4', 2.2));
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 40), glowMat('#ffd98a', 1.8));
      const r2 = r1.clone(); r2.rotation.x = Math.PI / 2;
      r1.rotation.y = Math.PI / 4;
      g.add(core, r1, r2);
      return g;
    },
    lampRock: () => {
      const g = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), mat('#8f8476')); rock.scale.y = 0.7;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.9, 5), mat('#3a3a48')); pole.position.y = 1.0;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), glowMat('#ffd27a', 2.2)); lamp.position.y = 1.5;
      g.add(rock, pole, lamp);
      return g;
    },
    throneRock: () => {
      const g = new THREE.Group();
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), mat('#8f8476')); rock.scale.y = 0.7;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.45), mat('#b5473a')); seat.position.y = 0.85;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.1), mat('#b5473a')); back.position.set(0, 1.2, -0.2);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.14, 6), glowMat('#f5c87a', 1.6)); crown.position.set(0, 1.62, -0.2);
      g.add(rock, seat, back, crown);
      return g;
    },
    book: () => {
      const g = new THREE.Group();
      const cover = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.9), mat('#7a4b2e'));
      const pages = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.82), mat('#fff6e0'));
      pages.position.y = 0.14;
      const sigil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 4, 5), glowMat('#ffd66b', 2.2));
      sigil.rotation.x = Math.PI / 2; sigil.position.y = 0.23;
      g.add(cover, pages, sigil);
      return g;
    }
  };

  function makeOrbit(radius, tilt, speed, kinds, ringColor, delay) {
    const pivot = new THREE.Group();
    pivot.rotation.set(tilt[0], tilt[1], tilt[2]);
    scene.add(pivot);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 4, 240),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    pivot.add(ring);
    buildIn(ring, delay, { dur: 1.4, drop: 0 });
    const holder = new THREE.Group();
    pivot.add(holder);
    kinds.forEach((k, i) => {
      const it = MAKERS[k]();
      const a = (i / kinds.length) * Math.PI * 2;
      it.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      const calm = k.endsWith('Rock'); // little asteroids stay upright
      if (calm) it.rotation.set(0.3, rand(0, 3), 0.2); else it.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      it.userData = { kind: k, calm, spin: calm ? 0.2 : rand(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1), bob: rand(0, 6), baseY: 0 };
      it.scale.setScalar(k === 'star' ? 1.1 : 1);
      holder.add(it);
      orbitItems.push(it);
      buildIn(it, delay + 0.4 + i * 0.1, { dur: 0.8, drop: 0 });
    });
    orbits.push({ holder, speed });
  }
  makeOrbit(21, [0.42, 0, 0.18], 0.07, ['star', 'crystal', 'star', 'lampRock', 'star', 'orb', 'star', 'rune', 'star', 'crystal'], 0xffe0a8, 2.6);
  makeOrbit(28, [-0.3, 0.6, -0.45], -0.045, ['potion', 'throneRock', 'book', 'potion', 'orb', 'star', 'potion', 'rune', 'book'], 0xa9d8d0, 3.0);

  // the aviator's little biplane, looping around the planet
  const plane = (() => {
    const pivot = new THREE.Group(); pivot.rotation.set(-0.35, 0, 0.25); scene.add(pivot);
    const holder = new THREE.Group(); pivot.add(holder);
    const p = new THREE.Group();
    const red = mat('#d9584a'), cream = mat('#f3ead8'), dk = mat('#3a3330');
    const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    b(1.6, 0.32, 0.32, cream, 0, 0, 0);
    b(0.22, 0.3, 0.3, red, 0.86, 0, 0);
    b(0.5, 0.05, 2.3, red, 0.25, 0.36, 0);
    b(0.5, 0.05, 2.3, red, 0.25, -0.13, 0);
    b(0.04, 0.46, 0.04, dk, 0.25, 0.12, 0.85);
    b(0.04, 0.46, 0.04, dk, 0.25, 0.12, -0.85);
    b(0.3, 0.36, 0.04, red, -0.75, 0.3, 0);
    b(0.3, 0.04, 0.85, red, -0.75, 0.1, 0);
    b(0.25, 0.12, 0.22, dk, 0.05, 0.2, 0); // cockpit
    const prop = b(0.04, 0.75, 0.09, dk, 1.0, 0, 0);
    p.rotation.order = 'YXZ'; p.rotation.y = Math.PI / 2; p.rotation.x = 0.25;
    p.position.set(24, 0, 0);
    holder.add(p);
    buildIn(p, 4.2, { dur: 1, drop: 0 });
    return { holder, prop, p };
  })();

  // sparkling dust ring, like a tiny Saturn
  const dustRing = (() => {
    const N = 2200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const palette = ['#ffe6a8', '#ffc89a', '#bfe3dc', '#ffd98a', '#fff4e0'].map(c => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 15.5 + Math.pow(Math.random(), 0.8) * 3.8;
      pos.set([Math.cos(a) * r, rand(-0.15, 0.15), Math.sin(a) * r], i * 3);
      const c = palette[Math.floor(Math.random() * palette.length)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: DOT, vertexColors: true, transparent: true, opacity: 0.6,
      depthWrite: false, blending: THREE.AdditiveBlending }));
    const pivot = new THREE.Group();
    pivot.rotation.set(0.32, 0, -0.22);
    pivot.add(p);
    scene.add(pivot);
    buildIn(p, 2.2, { dur: 1.6, drop: 0 });
    return p;
  })();

  // the moon
  const moon = (() => {
    const geo = new THREE.IcosahedronGeometry(4.2, 4);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
      const n = a.add(b).add(d).normalize();
      const nz = noise3(n.x * 5, n.y * 5, n.z * 5);
      c.set(nz > 0.45 ? '#9a9284' : nz < -0.4 ? '#d6cfc0' : '#bdb5a6');
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1,
      emissive: new THREE.Color('#8a7a64'), emissiveIntensity: 0.18 }));
    // a tiny flag on the moon
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), mat('#dddddd'));
    pole.position.set(0, 4.8, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.03), glowMat('#f5c87a', 1.2));
    flag.position.set(0.36, 5.3, 0);
    mesh.add(pole, flag);
    const pivot = new THREE.Group();
    pivot.rotation.set(0.25, 0, 0.12);
    mesh.position.set(62, 0, 0);
    pivot.add(mesh);
    scene.add(pivot);
    pivot.rotation.y = 2.2;
    buildIn(mesh, 3.2, { dur: 1.2, drop: 0 });
    return { mesh, pivot };
  })();

  // (Everlight now lives with the other category planets: see js/world/system.js)

  const clouds = []; // (clouds removed: they blocked the close-up views)

  return { nebula, stars, shooting, spawnShootingStar, orbitItems, orbits, plane, dustRing, moon, clouds };
}