import * as THREE from 'three';
import { mat, surf, buildIn } from './utils.js';

function shapeBlocks(shape, accent) {
  const A = accent, W = '#f3efe6', D = '#2f2b45', G = '#9aa3b8';
  const B = [];
  const add = (geo, color, x, y, z, extra = {}) => B.push({ geo, color, x, y, z, ...extra });
  switch (shape) {
    case 'tower':
      add(new THREE.BoxGeometry(3, 0.5, 3), G, 0, 0.25, 0);
      add(new THREE.BoxGeometry(2.4, 2, 2.4), W, 0, 1.5, 0);
      add(new THREE.BoxGeometry(2.0, 1.8, 2.0), A, 0, 3.4, 0);
      add(new THREE.BoxGeometry(1.6, 1.6, 1.6), W, 0, 5.1, 0);
      add(new THREE.BoxGeometry(1.7, 1.1, 0.12), D, 0, 5.1, 0.82);
      add(new THREE.BoxGeometry(1.4, 0.85, 0.05), A, 0, 5.1, 0.89, { glow: true });
      add(new THREE.BoxGeometry(1.2, 1.2, 1.2), A, 0, 6.5, 0);
      add(new THREE.CylinderGeometry(0.08, 0.08, 2, 6), D, 0, 8.1, 0);
      add(new THREE.SphereGeometry(0.28, 12, 8), A, 0, 9.2, 0, { glow: true });
      return { blocks: B, height: 9.6, size: 4.2 };
    case 'dome':
      add(new THREE.CylinderGeometry(2.4, 2.6, 0.5, 10), G, 0, 0.25, 0);
      add(new THREE.CylinderGeometry(2.0, 2.0, 2.2, 14), W, 0, 1.6, 0);
      add(new THREE.SphereGeometry(2.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), A, 0, 2.7, 0);
      add(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 8), D, 0.6, 4.3, 0, { rotZ: -0.6 });
      add(new THREE.BoxGeometry(0.8, 1.2, 0.2), D, 0, 1.2, 2.0);
      return { blocks: B, height: 5.4, size: 4.6 };
    case 'lab':
      add(new THREE.BoxGeometry(4, 0.4, 3), G, 0, 0.2, 0);
      add(new THREE.BoxGeometry(3.6, 1.8, 2.6), W, 0, 1.3, 0);
      add(new THREE.BoxGeometry(3.8, 0.3, 2.8), A, 0, 2.35, 0);
      add(new THREE.CylinderGeometry(0.35, 0.35, 2.2, 8), D, -1.1, 3.5, -0.5);
      add(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8), D, 0.2, 3.2, -0.6);
      add(new THREE.BoxGeometry(1.2, 1.0, 1.2), A, 1.1, 3.0, 0.3);
      for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(0.6, 0.6, 0.1), A, i * 1.1, 1.4, 1.32, { glow: true });
      return { blocks: B, height: 4.8, size: 4.4 };
    case 'pyramid':
      for (let i = 0; i < 5; i++) {
        const s = 3.6 - i * 0.7;
        add(new THREE.BoxGeometry(s, 0.6, s), i % 2 ? A : W, 0, 0.3 + i * 0.6, 0);
      }
      add(new THREE.OctahedronGeometry(0.55, 0), A, 0, 4.0, 0, { glow: true, spin: true });
      return { blocks: B, height: 4.8, size: 4.2 };
    case 'cards': {
      add(new THREE.BoxGeometry(3.4, 0.4, 3.4), G, 0, 0.2, 0);
      add(new THREE.BoxGeometry(3.0, 0.15, 3.0), W, 0, 0.47, 0);
      const cols = [A, '#86b6d6', '#a8d39a', '#e8a87c', '#e89a7b'];
      cols.forEach((c, i) => add(new THREE.BoxGeometry(1.1, 0.1, 1.5), c, -0.6 + (i % 2) * 0.3, 0.6 + i * 0.11, -0.3, { rotY: (i - 2) * 0.25 }));
      add(new THREE.BoxGeometry(1.4, 2.0, 0.1), A, 0.6, 1.6, 0.6, { rotY: -0.5, rotX: -0.15 });
      add(new THREE.BoxGeometry(1.15, 1.7, 0.05), W, 0.62, 1.6, 0.65, { rotY: -0.5, rotX: -0.15 });
      add(new THREE.CylinderGeometry(0.22, 0.32, 0.6, 10), '#f0d27a', -0.9, 1.4, 0.9);
      add(new THREE.SphereGeometry(0.22, 10, 8), '#f0d27a', -0.9, 1.85, 0.9, { glow: true });
      return { blocks: B, height: 3.0, size: 4.0 };
    }
    case 'hut':
      add(new THREE.BoxGeometry(2.2, 0.3, 2.2), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.5, 1.1, 1.5), W, 0, 0.85, 0);
      add(new THREE.ConeGeometry(1.35, 1.0, 4), A, 0, 1.9, 0, { rotY: Math.PI / 4 });
      add(new THREE.BoxGeometry(0.45, 0.7, 0.06), D, 0, 0.65, 0.77);
      add(new THREE.BoxGeometry(0.3, 0.3, 0.06), A, 0.45, 1.0, 0.77, { glow: true });
      return { blocks: B, height: 2.5, size: 2.6 };
    case 'chip':
      add(new THREE.BoxGeometry(2.4, 0.3, 2.4), G, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.7, 0.35, 1.7), D, 0, 0.5, 0);
      for (let i = 0; i < 4; i++) {
        const o = -0.6 + i * 0.4;
        add(new THREE.BoxGeometry(0.14, 0.1, 0.35), '#d7dbe3', o, 0.38, 1.0);
        add(new THREE.BoxGeometry(0.14, 0.1, 0.35), '#d7dbe3', o, 0.38, -1.0);
        add(new THREE.BoxGeometry(0.35, 0.1, 0.14), '#d7dbe3', 1.0, 0.38, o);
        add(new THREE.BoxGeometry(0.35, 0.1, 0.14), '#d7dbe3', -1.0, 0.38, o);
      }
      add(new THREE.BoxGeometry(0.8, 0.12, 0.8), A, 0, 0.73, 0, { glow: true });
      return { blocks: B, height: 1.2, size: 2.6 };
    case 'rack':
      add(new THREE.BoxGeometry(2.2, 0.3, 2.0), G, 0, 0.15, 0);
      for (let i = 0; i < 3; i++) {
        add(new THREE.BoxGeometry(1.5, 0.7, 1.1), D, 0, 0.67 + i * 0.75, 0);
        add(new THREE.BoxGeometry(1.1, 0.08, 0.05), A, 0, 0.67 + i * 0.75, 0.57, { glow: true });
      }
      return { blocks: B, height: 2.7, size: 2.6 };
    case 'robot':
      add(new THREE.CylinderGeometry(1.1, 1.2, 0.3, 10), G, 0, 0.15, 0);
      for (const [wx, wz] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]])
        add(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 10), D, wx, 0.5, wz, { rotZ: Math.PI / 2 });
      add(new THREE.BoxGeometry(1.2, 0.5, 1.0), A, 0, 0.85, 0);
      add(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 10), D, 0, 1.25, 0);
      add(new THREE.BoxGeometry(0.6, 0.45, 0.55), W, 0, 1.6, 0);
      add(new THREE.BoxGeometry(0.12, 0.12, 0.05), A, -0.14, 1.65, 0.29, { glow: true });
      add(new THREE.BoxGeometry(0.12, 0.12, 0.05), A, 0.14, 1.65, 0.29, { glow: true });
      return { blocks: B, height: 2.0, size: 2.6 };
    case 'about':
    
    default:
      add(new THREE.CylinderGeometry(2.2, 2.6, 0.6, 7), G, 0, 0.3, 0);
      add(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 7), W, 0, 0.85, 0);
      add(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 7), W, 0, 1.7, 0);
      add(new THREE.OctahedronGeometry(1.0, 0), A, 0, 3.6, 0, { glow: true, spin: true, hover: true });
      return { blocks: B, height: 4.8, size: 4.2 };

    case 'rose': {
      // Returns custom-built rose group handled in createBuildings, or build via blocks:
      return { custom: 'rose', height: 3.6, size: 3.4 };
    }
  }
  
}

export function createBuildings(world, projects) {
  const pickables = [];
  const projectObjs = {};
  let buildCursor = 1.8;

  projects.forEach((p) => {
    if (p.planet) return;
    const S = surf(p.pos[0], p.pos[1], -0.05);
    const group = new THREE.Group();
    group.position.copy(S.pos);
    group.quaternion.copy(S.q);
    world.add(group);

    const { blocks = [], custom, height, size } = shapeBlocks(p.shape, p.color);
    const step = p.minor ? 0.06 : 0.12;
    const mats = [], spinners = [];

if (custom === 'rose') {
      const rose = new THREE.Group();
      rose.scale.setScalar(1.75);

      // Stepped wooden pedestal + brass cloche ring
      const woodDark = mat('#7c5836');
      const woodLight = mat('#b08a5a');
      const brass = mat('#e5b963', { roughness: 0.35, metalness: 0.4 });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.12, 12), woodDark);
      plinth.position.y = 0.06;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.12, 12), woodLight);
      base.position.y = 0.16;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.03, 6, 18), brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.22;
      rose.add(plinth, base, rim);

      // Everything inside the cloche (sways gently)
      const living = new THREE.Group();
      living.position.y = 0.22;
      rose.add(living);

      // Gently curved stem
      const stemMat = mat('#498244');
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.04, 0.32, 0.02),
        new THREE.Vector3(0.05, 0.66, -0.02),
        new THREE.Vector3(0.01, 0.94, 0)
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.032, 5, false), stemMat);
      living.add(stem);

      // Two proud little thorns
      const thornGeo = new THREE.ConeGeometry(0.028, 0.09, 4);
      const thorn1 = new THREE.Mesh(thornGeo, stemMat);
      thorn1.position.set(-0.055, 0.36, 0.02);
      thorn1.rotation.z = 1.1;
      const thorn2 = new THREE.Mesh(thornGeo, stemMat);
      thorn2.position.set(0.065, 0.62, -0.02);
      thorn2.rotation.z = -1.1;
      living.add(thorn1, thorn2);

      // Sculpted two-segment leaves
      const leafMat = mat('#5ea050');
      const makeLeaf = (dir) => {
        const lg = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.11), leafMat);
        b1.position.set(dir * 0.09, 0, 0);
        const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), leafMat);
        b2.rotation.z = -dir * Math.PI / 2;
        b2.scale.set(0.4, 1, 1);
        b2.position.set(dir * 0.24, -0.01, 0);
        lg.add(b1, b2);
        lg.rotation.z = dir * 0.42;
        return lg;
      };
      const leafR = makeLeaf(1);
      leafR.position.set(0.01, 0.44, 0.01);
      leafR.rotation.y = 0.25;
      const leafL = makeLeaf(-1);
      leafL.position.set(0.03, 0.64, -0.01);
      leafL.rotation.y = -0.35;
      living.add(leafR, leafL);

      // Green calyx sepals cradling the flower head
      const bloom = new THREE.Group();
      bloom.position.set(0.01, 0.96, 0);
      bloom.rotation.z = -0.08;
      living.add(bloom);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 4), stemMat);
        sepal.position.set(Math.cos(a) * 0.09, -0.02, Math.sin(a) * 0.09);
        sepal.rotation.y = -a;
        sepal.rotation.z = -1.15;
        bloom.add(sepal);
      }

      // Layered rose petals (outer crimson, middle scarlet, inner glowing bud)
      const outerRed = mat('#b83535', { emissive: new THREE.Color('#b83535'), emissiveIntensity: 0.25 });
      const midRed = mat('#e04b44', { emissive: new THREE.Color('#e04b44'), emissiveIntensity: 0.45 });
      const coreRed = mat('#ff6e5e', { emissive: new THREE.Color('#ff5a4e'), emissiveIntensity: 0.7 });
      outerRed.userData.baseEmissive = 0.25;
      midRed.userData.baseEmissive = 0.45;
      coreRed.userData.baseEmissive = 0.7;
      mats.push(outerRed, midRed, coreRed);

      // Inner spiral bud
      const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), coreRed);
      bud.scale.set(0.95, 1.45, 0.95);
      bud.position.y = 0.11;
      bloom.add(bud);

      // Middle ring (5 cupped petals)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.035), midRed);
        pet.position.set(Math.cos(a) * 0.105, 0.1, Math.sin(a) * 0.105);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.32;
        bloom.add(pet);
      }

      // Outer ring (6 open petals)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.035), outerRed);
        pet.position.set(Math.cos(a) * 0.155, 0.08, Math.sin(a) * 0.155);
        pet.rotation.y = -a + Math.PI / 2;
        pet.rotation.x = -0.62;
        bloom.add(pet);
      }

      // One fallen petal resting on the wooden base
      const fallen = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.09), outerRed);
      fallen.position.set(0.32, 0.23, 0.24);
      fallen.rotation.y = 0.7;
      rose.add(fallen);

      // True bell-jar glass cloche (cylinder wall + hemispherical dome + glass finial)
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#dff4ff',
        transparent: true,
        opacity: 0.2,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false
      });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.92, 18, 1, true), glassMat);
      wall.position.y = 0.68;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.61, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
      dome.position.y = 1.14;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), glassMat);
      knob.position.y = 1.81;
      rose.add(wall, dome, knob);

      // Register gentle sway animation
      spinners.push({ mesh: living, baseY: 0.22, sway: true });

      rose.traverse((m) => {
        if (m.isMesh) {
          m.userData.pid = p.id;
          if (!m.material.transparent) { m.castShadow = true; m.receiveShadow = true; }
          pickables.push(m);
        }
      });

      group.add(rose);
      buildIn(rose, buildCursor, { dur: 0.7, drop: 3.5 });
    } else {
      blocks.forEach((b, i) => {
        const m = mat(b.color, b.glow ? { emissive: new THREE.Color(b.color), emissiveIntensity: 1.4 } : {});
        m.userData.baseEmissive = b.glow ? 1.4 : 0;
        mats.push(m);
        const mesh = new THREE.Mesh(b.geo, m);
        mesh.position.set(b.x, b.y, b.z);
        if (b.rotY) mesh.rotation.y = b.rotY;
        if (b.rotZ) mesh.rotation.z = b.rotZ;
        if (b.rotX) mesh.rotation.x = b.rotX;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.pid = p.id;
        if (b.spin) spinners.push({ mesh, baseY: b.y, hover: b.hover });
        group.add(mesh);
        pickables.push(mesh);
        buildIn(mesh, buildCursor + i * step, { dur: 0.55, drop: p.minor ? 2.5 : 3.5 });
      });
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(size, height + 0.5, size), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = (height + 0.5) / 2;
    hit.userData.pid = p.id;
    group.add(hit);
    pickables.push(hit);

    const pl = new THREE.PointLight(p.color, 0, p.minor ? 6 : 9, 2);
    pl.position.y = height * 0.6;
    group.add(pl);

    const readyAt = buildCursor + (custom ? 0.7 : blocks.length * step + 0.55);
    buildCursor += p.minor ? 0.3 : 0.5;

    const labelEl = document.createElement('div');
    labelEl.className = 'label' + (p.minor ? ' minor' : '');
    labelEl.textContent = p.short;
    document.body.appendChild(labelEl);

    projectObjs[p.id] = {
      group,
      mats,
      data: p,
      height,
      size,
      labelEl,
      readyAt,
      spinners,
      light: pl,
      hoverAmt: 0,
      basePos: S.pos.clone(),
      n: S.n,
      fwd: S.fwd
    };
  });

  const worldReadyTime = Math.max(...Object.values(projectObjs).map((o) => o.readyAt)) + 0.2;
  return { pickables, projectObjs, worldReadyTime };
}