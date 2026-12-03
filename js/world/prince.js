/* =====================================================================
   THE LITTLE PRINCE: seated, green greatcoat, golden hair, yellow scarf.
   Used on the planet (planet.js) and for his portrait in the About me
   panel (img/prince.png, rendered from this same model).
   ===================================================================== */
import * as THREE from 'three';
import { mat, box } from './utils.js';

export function makeLittlePrince() {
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

  g.userData.parts = { torso, head, scarfTail1, scarfTail2 }; // planet.js animates these
  return g;
}
