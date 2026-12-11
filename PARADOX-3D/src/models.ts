import * as THREE from 'three';

export type CharId = 'jon' | 'vivian' | 'yu';

export interface CharacterRig {
  id: CharId;
  root: THREE.Group;
  body: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  weapon: THREE.Group;
  accent: THREE.Color;
}

const SKIN = 0xe6ccb5;

function mat(color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.05, flatShading: true, ...opts });
}

function box(w: number, h: number, d: number, material: THREE.Material, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(0, y, z);
  mesh.castShadow = true;
  return mesh;
}

function cyl(top: number, bottom: number, h: number, material: THREE.Material, seg = 6): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, seg), material);
  mesh.castShadow = true;
  return mesh;
}

function limb(material: THREE.Material, length: number, thickness: number, hand?: { color: number; radius: number }): THREE.Group {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(thickness, Math.max(0.04, length - thickness * 2), 4, 10),
    material
  );
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  g.add(mesh);
  if (hand) {
    const h = new THREE.Mesh(
      new THREE.SphereGeometry(hand.radius, 10, 8),
      mat(hand.color, { roughness: 0.7, flatShading: false })
    );
    h.scale.set(1, 0.9, 1.12);
    h.position.y = -length;
    h.castShadow = true;
    g.add(h);
  }
  return g;
}

function headGroup(skin: number, hair: number, hairStyle: 'short' | 'long' | 'tied', masked = false): THREE.Group {
  const head = new THREE.Group();
  const skinMat = mat(skin, { roughness: 0.7, flatShading: false });
  const hairMat = mat(hair, { roughness: 0.88, flatShading: false });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.3, metalness: 0 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.22, metalness: 0 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.62, metalness: 0 });

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 14), skinMat);
  skull.scale.set(0.93, 1.05, 0.97);
  skull.castShadow = true;
  head.add(skull);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), skinMat);
  jaw.scale.set(0.88, 0.74, 0.92);
  jaw.position.set(0, -0.07, 0.012);
  jaw.castShadow = true;
  head.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.062, 7), skinMat);
  nose.rotation.x = Math.PI * 0.52;
  nose.position.set(0, -0.014, 0.136);
  head.add(nose);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), skinMat);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(s * 0.138, 0, -0.012);
    head.add(ear);
  }

  if (masked) {
    const veil = new THREE.Mesh(
      new THREE.SphereGeometry(0.151, 14, 12, 0, Math.PI * 2, Math.PI * 0.34, Math.PI * 0.44),
      mat(0x14171b, { roughness: 0.55, flatShading: false })
    );
    head.add(veil);
    const slitMat = new THREE.MeshStandardMaterial({ color: 0x9ef0e4, emissive: 0x67e0d2, emissiveIntensity: 1.4, roughness: 0.4 });
    for (const s of [-1, 1]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.013, 0.012), slitMat);
      slit.position.set(s * 0.05, 0.026, 0.144);
      head.add(slit);
    }
  } else {
    for (const s of [-1, 1]) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), eyeWhite);
      white.scale.set(1, 0.95, 0.42);
      white.position.set(s * 0.054, 0.022, 0.121);
      head.add(white);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 8, 6), irisMat);
      pupil.position.set(s * 0.054, 0.02, 0.134);
      head.add(pupil);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.013, 0.013), lineMat);
      brow.position.set(s * 0.055, 0.062, 0.135);
      brow.rotation.z = -s * 0.15;
      head.add(brow);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.01), lineMat);
    mouth.position.set(0, -0.062, 0.129);
    head.add(mouth);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.01), mat(0xb8887c, { roughness: 0.5, flatShading: false }));
    lip.position.set(0, -0.07, 0.129);
    head.add(lip);
  }

  // The hair cap is open at the front, so the face stays clear.
  const capFront = Math.PI * 0.75;
  const capSpan = Math.PI * 1.5;
  // Rounded fringe: a front patch of the same sphere, so the hairline is curved.
  const fringeGeo = new THREE.SphereGeometry(0.164, 18, 10, Math.PI * 0.18, Math.PI * 0.64, 0, Math.PI * 0.42);

  if (hairStyle === 'short') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.163, 18, 12, capFront, capSpan, 0, Math.PI * 0.54), hairMat);
    cap.position.y = 0.004;
    head.add(cap);
    const fringe = new THREE.Mesh(fringeGeo, hairMat);
    fringe.position.y = 0.004;
    head.add(fringe);
    for (const s of [-1, 1]) {
      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.045), hairMat);
      sideburn.position.set(s * 0.116, -0.01, 0.04);
      head.add(sideburn);
    }
  } else if (hairStyle === 'long') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.166, 18, 12, capFront, capSpan, 0, Math.PI * 0.6), hairMat);
    head.add(cap);
    const back = box(0.23, 0.46, 0.11, hairMat, -0.13, -0.085);
    back.rotation.x = 0.1;
    head.add(back);
    for (const s of [-1, 1]) {
      const side = box(0.05, 0.3, 0.09, hairMat, -0.02, 0.02);
      side.position.set(s * 0.126, -0.06, 0.02);
      head.add(side);
    }
    const fringe = new THREE.Mesh(fringeGeo, hairMat);
    fringe.position.y = 0.004;
    hairMat.side = THREE.DoubleSide;
    head.add(fringe);
    const tie = box(0.24, 0.05, 0.11, mat(0x2a2f36), -0.33, -0.1);
    head.add(tie);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.164, 18, 12, capFront, capSpan, 0, Math.PI * 0.54), hairMat);
    head.add(cap);
    const fringe = new THREE.Mesh(fringeGeo, hairMat);
    fringe.position.y = 0.004;
    head.add(fringe);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), hairMat);
    bun.position.set(0, 0.125, -0.125);
    head.add(bun);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 10), mat(0xb9b0a2, { roughness: 0.6 }));
    tie.position.set(0, 0.06, -0.11);
    tie.rotation.x = Math.PI / 2;
    head.add(tie);
  }
  return head;
}

export function buildCharacter(id: CharId): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hips = new THREE.Group();
  hips.position.y = 0.92;
  body.add(hips);

  let skin = SKIN;
  let hair = 0x1a1c20;
  let coat = 0x1f232b;
  let inner = 0xd9d2c3;
  let accent = 0xe07a68;
  let hairStyle: 'short' | 'long' | 'tied' = 'short';
  let scale = 1;

  if (id === 'jon') {
    skin = 0xe6ccb5;
    hair = 0x1a1c20;
    coat = 0x3b4358;
    inner = 0xd9d2c3;
    accent = 0xe07a68;
    hairStyle = 'short';
  } else if (id === 'vivian') {
    skin = 0xedd7c4;
    hair = 0x4e2f2b;
    coat = 0x284952;
    inner = 0xe6e4dc;
    accent = 0x6ad9cf;
    hairStyle = 'long';
    scale = 0.97;
  } else {
    skin = 0xe5d4c3;
    hair = 0x23262b;
    coat = 0x2c3036;
    inner = 0xe8e6df;
    accent = 0xd8d6cf;
    hairStyle = 'tied';
    scale = 1;
  }

  const coatMat = mat(coat, { roughness: 0.78, flatShading: false });
  const innerMat = mat(inner, { roughness: 0.9, flatShading: false });
  const accentMat = mat(accent, { emissive: accent, emissiveIntensity: id === 'jon' ? 0.25 : 0.4 });

  const torso = new THREE.Group();
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.185, 0.56, 10), coatMat);
  chest.position.y = 0.3;
  chest.castShadow = true;
  torso.add(chest);

  for (const s of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), coatMat);
    shoulder.position.set(s * 0.185, 0.548, 0);
    shoulder.castShadow = true;
    torso.add(shoulder);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.026, 6, 14), coatMat);
  collar.position.y = 0.6;
  collar.rotation.x = Math.PI / 2;
  torso.add(collar);

  if (id === 'jon') {
    const lapel = box(0.09, 0.4, 0.02, innerMat, 0.33, 0.232);
    lapel.rotation.z = -0.02;
    torso.add(lapel);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.034, 6, 16), accentMat);
    scarf.position.y = 0.615;
    scarf.rotation.x = Math.PI / 2;
    torso.add(scarf);
    const pendant = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 4, 10), mat(0xe2cfa6, { metalness: 0.45, roughness: 0.4 }));
    pendant.position.set(0, 0.4, 0.238);
    torso.add(pendant);
    const tails = box(0.44, 0.5, 0.1, coatMat, -0.06, -0.16);
    tails.rotation.x = -0.06;
    hips.add(tails);
    const yoke = box(0.28, 0.055, 0.2, innerMat, 0.552, 0);
    torso.add(yoke);
    const spine = box(0.05, 0.46, 0.03, innerMat, 0.3, -0.2);
    torso.add(spine);
  } else if (id === 'vivian') {
    const inner2 = box(0.26, 0.36, 0.03, innerMat, 0.16, 0.218);
    torso.add(inner2);
    const belt = box(0.42, 0.05, 0.32, mat(0x1c2a2e), 0.02, 0);
    torso.add(belt);
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), accentMat);
    brooch.position.set(0.1, 0.36, 0.19);
    torso.add(brooch);
    const skirt = box(0.42, 0.46, 0.1, coatMat, -0.18, -0.15);
    skirt.rotation.x = -0.08;
    hips.add(skirt);
  } else {
    const drape = box(0.3, 0.58, 0.03, innerMat, 0.2, 0.218);
    torso.add(drape);
    const sash = box(0.4, 0.06, 0.3, mat(0x4a4f58), 0.0, 0);
    torso.add(sash);
    const lower = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 6, 1, true), coatMat);
    lower.position.y = -0.28;
    lower.castShadow = true;
    hips.add(lower);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8), mat(skin, { roughness: 0.7, flatShading: false }));
  neck.position.y = 0.655;
  torso.add(neck);

  const head = headGroup(skin, hair, hairStyle, id === 'yu');
  head.position.y = 0.74;
  torso.add(head);

  const armL = limb(coatMat, 0.58, 0.075, { color: skin, radius: 0.052 });
  armL.position.set(-0.235, 0.56, 0);
  torso.add(armL);
  const armR = limb(coatMat, 0.58, 0.075, { color: skin, radius: 0.052 });
  armR.position.set(0.235, 0.56, 0);
  torso.add(armR);

  if (id === 'yu') {
    const sleeveL = cyl(0.15, 0.09, 0.42, coatMat, 5);
    sleeveL.position.y = -0.3;
    armL.add(sleeveL);
    const sleeveR = cyl(0.15, 0.09, 0.42, coatMat, 5);
    sleeveR.position.y = -0.3;
    armR.add(sleeveR);
  }

  const legMat = id === 'jon' ? mat(0x4a4d54, { flatShading: false, roughness: 0.82 }) : mat(0x3a3d42, { flatShading: false, roughness: 0.82 });
  const bootMat = mat(0x24262a, { roughness: 0.55, metalness: 0.15 });
  const legL = limb(legMat, 0.88, 0.095);
  legL.position.set(-0.13, 0, 0);
  hips.add(legL);
  const legR = limb(legMat, 0.88, 0.095);
  legR.position.set(0.13, 0, 0);
  hips.add(legR);

  for (const leg of [legL, legR]) {
    const boot = box(0.16, 0.12, 0.26, bootMat, -0.85, 0.05);
    leg.add(boot);
  }

  const weapon = new THREE.Group();
  if (id === 'jon') {
    const fist = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), accentMat);
    fist.position.y = -0.62;
    armR.add(fist);
    const echo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 4, 14), accentMat);
    echo.position.y = -0.62;
    echo.rotation.x = Math.PI / 2;
    armR.add(echo);
    weapon.visible = false;
  } else if (id === 'vivian') {
    const rod = cyl(0.022, 0.03, 1.16, mat(0x2e3d42, { metalness: 0.4, roughness: 0.5 }), 5);
    rod.position.y = -0.58;
    weapon.add(rod);
    const lens = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), accentMat);
    lens.position.y = -1.16;
    weapon.add(lens);
    const prong = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 4, 12), accentMat);
    prong.position.y = -1.16;
    weapon.add(prong);
    weapon.position.y = -0.05;
    armR.add(weapon);
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 5, 22), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = 0.35;
    ring.position.y = -0.62;
    weapon.add(ring);
    weapon.position.y = 0.02;
    armR.add(weapon);
  }

  root.scale.setScalar(scale);
  return { id, root, body, hips, torso, head, armL, armR, legL, legR, weapon, accent: new THREE.Color(accent) };
}

export interface CharacterPose {
  time: number;
  speed: number;
  moving: boolean;
  running: boolean;
  attacking: number;
  dodge: number;
  hit: number;
}

export function animateCharacter(rig: CharacterRig, pose: CharacterPose): void {
  const { time, speed, moving, running, attacking, dodge, hit } = pose;
  const walkRate = running ? 9.5 : 6.4;
  const swing = moving ? Math.min(1, speed / 6) * (running ? 0.85 : 0.5) : 0;
  const phase = time * walkRate;

  if (dodge > 0) {
    rig.body.rotation.x = -0.9 * Math.min(1, dodge * 4);
    rig.body.position.y = Math.sin((1 - dodge) * Math.PI) * 0.35;
  } else {
    rig.body.rotation.x = hit > 0 ? -0.28 * Math.min(1, hit * 4) : 0;
    rig.body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.045 : Math.sin(time * 1.7) * 0.012;
  }

  rig.legL.rotation.x = Math.sin(phase) * swing;
  rig.legR.rotation.x = -Math.sin(phase) * swing;
  rig.armL.rotation.x = -Math.sin(phase) * swing * 0.8;
  rig.armR.rotation.x = Math.sin(phase) * swing * 0.55 + (hit > 0 ? -0.5 * hit : 0);

  rig.torso.rotation.y = Math.sin(phase) * swing * 0.18;
  rig.head.rotation.y = Math.sin(time * 0.6) * 0.12;

  if (attacking > 0) {
    const p = 1 - attacking;
    const arc = Math.sin(Math.min(1, p * 1.6) * Math.PI);
    rig.armR.rotation.x = -2.1 * arc;
    rig.armR.rotation.z = -0.35 * arc;
    rig.torso.rotation.y = -0.45 * arc;
    rig.legR.rotation.x = 0.2 * arc;
  } else {
    rig.armR.rotation.z = 0;
  }

  if (rig.id === 'yu') {
    rig.weapon.rotation.y = time * 1.4;
    rig.weapon.position.y = 0.02 + Math.sin(time * 2.2) * 0.03;
  }
  if (rig.id === 'vivian') {
    rig.weapon.rotation.z = Math.sin(time * 1.3) * 0.05;
  }
}

/* ---------------- villagers ---------------- */

export interface VillagerLook {
  skin: number;
  hair: number;
  coat: number;
  accent: number;
  trousers: number;
  hairStyle?: 'short' | 'long' | 'tied';
  height?: number;
  build?: number;
}

/** Light body for the camp. Fewer meshes than a hero, so a crowd stays cheap. */
function villagerHead(skin: number, hair: number, style: 'short' | 'long' | 'tied'): THREE.Group {
  const head = new THREE.Group();
  const skinMat = mat(skin, { roughness: 0.72, flatShading: false });
  const hairMat = mat(hair, { roughness: 0.9, flatShading: false });

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  skull.scale.set(0.94, 1.04, 0.97);
  skull.castShadow = true;
  head.add(skull);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10, Math.PI * 0.75, Math.PI * 1.5, 0, Math.PI * 0.52), hairMat);
  head.add(cap);
  const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.161, 14, 8, Math.PI * 0.18, Math.PI * 0.64, 0, Math.PI * 0.4), hairMat);
  head.add(fringe);

  if (style === 'long') {
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), hairMat);
    back.scale.set(0.95, 1.35, 0.75);
    back.position.set(0, -0.09, -0.05);
    head.add(back);
  } else if (style === 'tied') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), hairMat);
    bun.position.set(0, 0.1, -0.12);
    head.add(bun);
  }

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), eyeMat);
    eye.position.set(s * 0.05, 0.018, 0.132);
    eye.scale.set(1, 1, 0.5);
    head.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skinMat);
  nose.position.set(0, -0.012, 0.14);
  head.add(nose);

  return head;
}

export function buildVillager(look: VillagerLook): CharacterRig {
  const height = look.height ?? 1;
  const build = look.build ?? 1;

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.9 * height;
  body.add(hips);

  const coatMat = mat(look.coat, { roughness: 0.86, flatShading: false });
  const accentMat = mat(look.accent, { roughness: 0.8, flatShading: false });
  const trouserMat = mat(look.trousers, { roughness: 0.88, flatShading: false });

  const torso = new THREE.Group();
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * build, 0.17 * build, 0.54 * height, 10), coatMat);
  chest.position.y = 0.3 * height;
  chest.castShadow = true;
  torso.add(chest);

  const apron = box(0.24 * build, 0.34 * height, 0.025, accentMat, 0.16 * height, 0.185);
  torso.add(apron);
  const belt = box(0.38 * build, 0.05, 0.26 * build, mat(0x2a2622), 0.02, 0);
  torso.add(belt);

  const armL = limb(coatMat, 0.54 * height, 0.062, { color: look.skin, radius: 0.045 });
  armL.position.set(-0.21 * build, 0.54 * height, 0);
  torso.add(armL);
  const armR = limb(coatMat, 0.54 * height, 0.062, { color: look.skin, radius: 0.045 });
  armR.position.set(0.21 * build, 0.54 * height, 0);
  torso.add(armR);

  const legL = limb(trouserMat, 0.84 * height, 0.085);
  legL.position.set(-0.11 * build, 0, 0);
  hips.add(legL);
  const legR = limb(trouserMat, 0.84 * height, 0.085);
  legR.position.set(0.11 * build, 0, 0);
  hips.add(legR);

  const head = villagerHead(look.skin, look.hair, look.hairStyle ?? 'short');
  head.position.y = 0.72 * height;
  torso.add(head);

  return {
    id: 'jon',
    root,
    body,
    hips,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    weapon: new THREE.Group(),
    accent: new THREE.Color(look.accent),
  };
}

/* ---------------- enemies ---------------- */

export type EnemyKind = 'drone' | 'hunter' | 'warden';

export interface EnemyRig {
  kind: EnemyKind;
  root: THREE.Group;
  body: THREE.Group;
  core: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  halo?: THREE.Mesh;
  emissiveParts: THREE.Mesh[];
  accent: THREE.Color;
  height: number;
}

function buildDrone(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.25;
  root.add(body);

  const shell = mat(0x8fa2ac, { metalness: 0.8, roughness: 0.42, flatShading: false });
  const core = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), shell);
  hull.castShadow = true;
  core.add(hull);

  const lensMat = mat(0xe0664f, { emissive: 0xe0664f, emissiveIntensity: 1.4 });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), lensMat);
  lens.position.z = 0.3;
  core.add(lens);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.028, 6, 24), mat(0x8d9ea6, { metalness: 0.8, roughness: 0.35, flatShading: false }));
  ring.rotation.x = Math.PI / 2.2;
  core.add(ring);

  for (let i = 0; i < 4; i++) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.06), shell);
    vane.position.set(Math.cos((i / 4) * Math.PI * 2) * 0.46, 0, Math.sin((i / 4) * Math.PI * 2) * 0.46);
    vane.rotation.y = -(i / 4) * Math.PI * 2;
    core.add(vane);
  }
  body.add(core);

  root.userData.ring = ring;
  return { kind: 'drone', root, body, core, emissiveParts: [lens], accent: new THREE.Color(0xe0664f), height: 1.3 };
}

function buildHunter(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const cloak = mat(0x5d6b70, { flatShading: false, roughness: 0.85 });
  const dark = mat(0x363f43, { flatShading: false, roughness: 0.8 });
  const maskMat = mat(0xc9e4d8, { emissive: 0x6ad9cf, emissiveIntensity: 0.7 });

  const hips = new THREE.Group();
  hips.position.y = 1.0;
  body.add(hips);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.3, 0.66, 10), cloak);
  torso.position.y = 0.3;
  torso.castShadow = true;
  hips.add(torso);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.185, 0.28, 8, 1, true), cloak);
  hood.position.y = 0.88;
  hood.castShadow = true;
  hips.add(hood);
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.34, 10, 1, true), cloak);
  cowl.position.y = 0.6;
  cowl.castShadow = true;
  hips.add(cowl);
  const face = box(0.19, 0.2, 0.16, dark, 0.75, 0.03);
  hips.add(face);
  const mask = box(0.16, 0.04, 0.02, maskMat, 0.77, 0.13);
  hips.add(mask);
  const maskLow = box(0.1, 0.025, 0.02, maskMat, 0.7, 0.13);
  hips.add(maskLow);

  const skirting = box(0.44, 0.56, 0.14, cloak, -0.12, -0.12);
  skirting.rotation.x = -0.1;
  hips.add(skirting);

  const armL = limb(dark, 0.62, 0.06);
  armL.position.set(-0.25, 0.56, 0);
  hips.add(armL);
  const armR = limb(dark, 0.62, 0.06);
  armR.position.set(0.25, 0.56, 0);
  hips.add(armR);

  const blade = new THREE.Group();
  const steel = mat(0xcfd8d4, { metalness: 0.85, roughness: 0.22, flatShading: false });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.03), steel);
  edge.position.y = -0.55;
  blade.add(edge);
  blade.position.x = 0.09;
  const guard = box(0.2, 0.03, 0.05, mat(0x6a5844), 0, 0);
  blade.add(guard);
  blade.position.y = -0.55;
  armR.add(blade);

  const legMat = mat(0x2a3034);
  const legL = limb(legMat, 0.98, 0.075);
  legL.position.set(-0.12, 0, 0);
  hips.add(legL);
  const legR = limb(legMat, 0.98, 0.075);
  legR.position.set(0.12, 0, 0);
  hips.add(legR);

  return { kind: 'hunter', root, body, core: hips, armL, armR, legL, legR, emissiveParts: [mask], accent: new THREE.Color(0x6ad9cf), height: 1.95 };
}

function buildWarden(): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armour = mat(0x8a663a, { metalness: 0.12, roughness: 0.7 });
  const plate = mat(0xa8834d, { metalness: 0.14, roughness: 0.6 });
  const cloth = mat(0x4a3826, { side: THREE.DoubleSide, roughness: 0.95, emissive: 0x1a1208, emissiveIntensity: 0.7 });
  const gold = mat(0xf0c473, { emissive: 0xf0c473, emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.35 });

  const hips = new THREE.Group();
  hips.position.y = 1.2;
  body.add(hips);

  const chest = box(1.0, 0.86, 0.64, armour, 0.34);
  chest.castShadow = true;
  hips.add(chest);
  const seam = box(0.06, 0.5, 0.66, gold, 0.3, 0.0);
  seam.scale.z = 1.01;
  hips.add(seam);
  const belly = box(0.72, 0.34, 0.5, plate, -0.12);
  hips.add(belly);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), plate);
  head.position.y = 1.0;
  head.castShadow = true;
  hips.add(head);
  const visor = box(0.34, 0.06, 0.04, gold, 0.99, 0.26);
  hips.add(visor);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 5), gold);
  crown.position.y = 1.26;
  hips.add(crown);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 5, 28), gold);
  halo.position.y = 1.34;
  halo.rotation.x = Math.PI / 2;
  hips.add(halo);

  const cloak = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.74, 1.3, 14, 1, true, Math.PI * 0.5, Math.PI),
    cloth
  );
  cloak.position.set(0, -0.34, -0.02);
  cloak.castShadow = true;
  hips.add(cloak);

  for (let i = 0; i < 5; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), plate);
    spike.position.set(-0.3 + i * 0.15, 0.79, -0.26);
    spike.rotation.x = -0.5;
    hips.add(spike);
  }

  const armL = limb(armour, 0.72, 0.13);
  armL.position.set(-0.56, 0.6, 0);
  hips.add(armL);
  const pauldronL = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), plate);
  pauldronL.position.y = 0.08;
  pauldronL.scale.set(1, 0.7, 1);
  armL.add(pauldronL);

  const armR = limb(armour, 0.72, 0.13);
  armR.position.set(0.56, 0.6, 0);
  hips.add(armR);
  const pauldronR = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), plate);
  pauldronR.position.y = 0.08;
  pauldronR.scale.set(1, 0.7, 1);
  armR.add(pauldronR);

  const spear = new THREE.Group();
  const shaft = cyl(0.035, 0.045, 2.3, mat(0x4b3823), 5);
  shaft.position.y = -0.4;
  spear.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 4), gold);
  tip.position.y = 1.05;
  spear.add(tip);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 4, 10), plate);
  collar.position.y = 0.8;
  collar.rotation.x = Math.PI / 2;
  spear.add(collar);
  spear.position.set(0.16, -0.65, 0.05);
  spear.rotation.z = 0.16;
  spear.rotation.x = 0.1;
  armR.add(spear);

  const legL = limb(armour, 1.1, 0.16);
  legL.position.set(-0.22, 0, 0);
  hips.add(legL);
  const legR = limb(armour, 1.1, 0.16);
  legR.position.set(0.22, 0, 0);
  hips.add(legR);

  return {
    kind: 'warden',
    root,
    body,
    core: hips,
    armL,
    armR,
    legL,
    legR,
    halo,
    emissiveParts: [halo],
    accent: new THREE.Color(0xf0c473),
    height: 2.9,
  };
}

export function buildEnemy(kind: EnemyKind): EnemyRig {
  if (kind === 'drone') return buildDrone();
  if (kind === 'hunter') return buildHunter();
  return buildWarden();
}

export interface EnemyPose {
  time: number;
  moveSpeed: number;
  windup: number;
  strike: number;
  hit: number;
  phase2?: boolean;
}

export function animateEnemy(rig: EnemyRig, pose: EnemyPose): void {
  const { time, moveSpeed, windup, strike, hit } = pose;
  const phase = time * (rig.kind === 'warden' ? 3.2 : rig.kind === 'hunter' ? 6.5 : 2);

  if (rig.kind === 'drone') {
    rig.body.position.y = 1.25 + Math.sin(time * 2.2) * 0.12;
    rig.core.rotation.y = time * 1.6;
    rig.core.rotation.z = Math.sin(time * 1.1) * 0.1 + hit * 0.3;
    const ring = rig.core.userData.ring as THREE.Mesh | undefined;
    if (ring) ring.rotation.z = time * 2.4;
    return;
  }

  const moving = moveSpeed > 0.2;
  const swing = moving ? Math.min(1, moveSpeed / 3) * 0.45 : 0;
  if (rig.legL) rig.legL.rotation.x = Math.sin(phase) * swing;
  if (rig.legR) rig.legR.rotation.x = -Math.sin(phase) * swing;

  if (rig.kind === 'hunter') {
    if (rig.armL) rig.armL.rotation.x = -Math.sin(phase) * swing * 0.8;
    if (rig.armR) rig.armR.rotation.x = Math.sin(phase) * swing * 0.4 - windup * 1.9 - strike * 0.6;
    rig.body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.04 : Math.sin(time * 1.4) * 0.01;
    rig.body.rotation.x = hit > 0 ? -0.22 * hit : windup * 0.12;
    rig.core.rotation.y = Math.sin(time * 0.8) * 0.1;
    return;
  }

  // warden: heavy, slow, big wind-up
  if (rig.legL) rig.legL.rotation.x = Math.sin(phase) * swing * 0.5;
  if (rig.legR) rig.legR.rotation.x = -Math.sin(phase) * swing * 0.5;
  if (rig.armL) rig.armL.rotation.x = -windup * 0.5 - strike * 0.4;
  if (rig.armR) rig.armR.rotation.x = -windup * 2.3 - strike * 0.9;
  rig.body.rotation.x = windup * 0.16 + hit * 0.2;
  rig.body.position.y = Math.sin(time * 0.9) * 0.02;
  if (rig.halo) {
    rig.halo.rotation.z = time * 0.5;
    const haloMat = rig.halo.material as THREE.MeshStandardMaterial;
    haloMat.emissiveIntensity = (pose.phase2 ? 1.6 : 0.4) + Math.sin(time * 3) * 0.2;
  }
  rig.emissiveParts.forEach((part) => {
    const m = part.material as THREE.MeshStandardMaterial;
    if (m.emissive) m.emissiveIntensity = pose.phase2 ? 1.4 : 0.4;
  });
}
