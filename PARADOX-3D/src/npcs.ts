import * as THREE from 'three';
import { animateCharacter, buildVillager, CharacterRig, VillagerLook } from './models';
import { DayPhase, terrainHeight } from './world';

/**
 * The camp by the oasis. These people are not fighters. Each one keeps a
 * schedule: they walk to a work spot, work there, and move again. They follow
 * the same day phases as the light.
 */

export interface VillagerStop {
  x: number;
  z: number;
}

export interface VillagerSchedule {
  stop: number;
  label: string;
}

export interface VillagerSpec {
  name: string;
  role: string;
  line: string;
  look: VillagerLook;
  speed: number;
  stops: VillagerStop[];
  schedule: Record<DayPhase, VillagerSchedule>;
}

const bubbleCache = new Map<string, THREE.CanvasTexture>();

function bubbleTexture(text: string): THREE.CanvasTexture {
  const key = text.toUpperCase();
  const cached = bubbleCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(12, 14, 18, 0.86)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 372, 84, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 196, 148, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f2ead9';
  ctx.font = '600 28px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(key, 192, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  bubbleCache.set(key, tex);
  return tex;
}

export class Villager {
  readonly spec: VillagerSpec;
  readonly rig: CharacterRig;

  private bubble: THREE.Sprite;
  private label = '';
  private home = new THREE.Vector3();
  private target = new THREE.Vector3();
  private moving = false;
  private workTimer = 0;
  private seed = Math.random() * 10;
  private phase: DayPhase;

  constructor(spec: VillagerSpec, scene: THREE.Scene, phase: DayPhase, slot = 0) {
    this.spec = spec;
    this.phase = phase;
    this.rig = buildVillager(spec.look);

    const stop = spec.stops[spec.schedule[phase].stop];
    this.home.set(stop.x, terrainHeight(stop.x, stop.z), stop.z);
    this.target.copy(this.home);
    this.rig.root.position.copy(this.home);
    this.rig.root.rotation.y = Math.random() * Math.PI * 2;
    scene.add(this.rig.root);

    this.bubble = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: bubbleTexture(spec.schedule[phase].label),
        depthTest: false,
        depthWrite: false,
        transparent: true,
      })
    );
    this.bubble.scale.set(1.36, 0.34, 1);
    // Stagger the labels, so a group around the fire does not stack them.
    this.bubble.position.y = 1.62 * (spec.look.height ?? 1) + 0.42 + (slot % 3) * 0.36;
    this.bubble.renderOrder = 12;
    this.bubble.visible = false;
    this.rig.root.add(this.bubble);
    this.label = spec.schedule[phase].label;
    this.workTimer = 4 + Math.random() * 8;
  }

  get position(): THREE.Vector3 {
    return this.rig.root.position;
  }

  get activity(): string {
    return this.label;
  }

  get isMoving(): boolean {
    return this.moving;
  }

  setPhase(phase: DayPhase): void {
    if (phase === this.phase) return;
    this.phase = phase;
    const sched = this.spec.schedule[phase];
    const stop = this.spec.stops[sched.stop];
    this.home.set(stop.x, terrainHeight(stop.x, stop.z), stop.z);
    this.target.copy(this.home);
    this.moving = true;
    this.label = sched.label;
    this.bubble.material.map = bubbleTexture(sched.label);
    this.bubble.material.needsUpdate = true;
  }

  faceTowards(point: THREE.Vector3): void {
    this.rig.root.rotation.y = Math.atan2(point.x - this.position.x, point.z - this.position.z);
    this.moving = false;
    this.target.copy(this.position);
  }

  update(dt: number, time: number, player: THREE.Vector3, showBubble: boolean): void {
    const pos = this.rig.root.position;

    if (this.moving) {
      const dx = this.target.x - pos.x;
      const dz = this.target.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        const step = Math.min(dist, this.spec.speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        const want = Math.atan2(dx, dz);
        let delta = want - this.rig.root.rotation.y;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        this.rig.root.rotation.y += delta * Math.min(1, dt * 6);
        pos.y = terrainHeight(pos.x, pos.z);
      } else {
        this.moving = false;
        this.workTimer = 9 + Math.random() * 9;
      }
    } else {
      this.workTimer -= dt;
      if (this.workTimer <= 0) {
        // Step to a small new spot near the work point, so the camp never freezes.
        const a = Math.random() * Math.PI * 2;
        const r = 0.6 + Math.random() * 1.1;
        this.target.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r);
        this.target.y = terrainHeight(this.target.x, this.target.z);
        this.moving = true;
      }
    }

    const near = Math.hypot(player.x - pos.x, player.z - pos.z);
    if (!this.moving && near < 4.5) {
      const want = Math.atan2(player.x - pos.x, player.z - pos.z);
      let delta = want - this.rig.root.rotation.y;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      this.rig.root.rotation.y += delta * Math.min(1, dt * 2);
    }

    animateCharacter(this.rig, {
      time,
      speed: this.moving ? 3.4 : 0,
      moving: this.moving,
      running: false,
      attacking: 0,
      dodge: 0,
      hit: 0,
    });

    if (!this.moving) {
      const p = Math.sin(time * 2.1 + this.seed);
      this.rig.armR.rotation.x = -0.55 + p * 0.3;
      this.rig.armL.rotation.x = -0.3 - p * 0.22;
      this.rig.body.position.y = Math.abs(p) * 0.02;
      this.rig.torso.rotation.x = 0.1 + p * 0.03;
    } else {
      this.rig.torso.rotation.x = 0;
    }

    this.bubble.visible = showBubble;
  }
}

/* ---------------- camp ---------------- */

const STONE = new THREE.MeshStandardMaterial({ color: 0x9a8d76, roughness: 0.95 });
const WOOD = new THREE.MeshStandardMaterial({ color: 0x6e5539, roughness: 0.92 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x2b2721, roughness: 0.85 });
const TARP = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.95, side: THREE.DoubleSide });

function block(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A small camp by the water: well, stall, forge, brazier, crates, herb bed. */
export function buildCamp(scene: THREE.Scene): void {
  const group = new THREE.Group();
  scene.add(group);

  /* well */
  const wx = -13.5;
  const wz = 0.5;
  const wy = terrainHeight(wx, wz);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.75, 14, 1, true), STONE);
  rim.position.set(wx, wy + 0.38, wz);
  rim.castShadow = true;
  group.add(rim);
  group.add(block(0.14, 1.6, 0.14, WOOD, wx - 0.8, wy + 0.8, wz));
  group.add(block(0.14, 1.6, 0.14, WOOD, wx + 0.8, wy + 0.8, wz));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), WOOD);
  bar.position.set(wx, wy + 1.5, wz);
  bar.rotation.z = Math.PI / 2;
  group.add(bar);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.55, 4), TARP);
  roof.position.set(wx, wy + 1.92, wz);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  /* provision stall */
  const sx = -9.5;
  const sz = -1.5;
  const sy = terrainHeight(sx, sz);
  group.add(block(1.7, 0.08, 0.7, WOOD, sx, sy + 0.78, sz));
  group.add(block(0.1, 0.78, 0.1, WOOD, sx - 0.75, sy + 0.39, sz - 0.28));
  group.add(block(0.1, 0.78, 0.1, WOOD, sx + 0.75, sy + 0.39, sz - 0.28));
  group.add(block(0.1, 0.78, 0.1, WOOD, sx - 0.75, sy + 0.39, sz + 0.28));
  group.add(block(0.1, 0.78, 0.1, WOOD, sx + 0.75, sy + 0.39, sz + 0.28));
  const awning = block(2.0, 0.06, 1.15, TARP, sx, sy + 1.72, sz);
  awning.rotation.x = 0.12;
  group.add(awning);
  group.add(block(0.08, 1.7, 0.08, WOOD, sx - 0.92, sy + 0.85, sz + 0.5));
  group.add(block(0.08, 1.7, 0.08, WOOD, sx + 0.92, sy + 0.85, sz + 0.5));

  /* forge */
  const fx = -15.2;
  const fz = -1.4;
  const fy = terrainHeight(fx, fz);
  group.add(block(1.2, 0.6, 1.0, STONE, fx, fy + 0.3, fz));
  group.add(block(0.42, 1.3, 0.42, STONE, fx, fy + 0.95, fz - 0.3));
  const coals = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.12, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xff9a52, emissive: 0xff6a2a, emissiveIntensity: 1.8, roughness: 0.6 })
  );
  coals.position.set(fx, fy + 0.64, fz + 0.1);
  group.add(coals);
  const forgeLight = new THREE.PointLight(0xff8a3c, 4, 7, 1.8);
  forgeLight.position.set(fx, fy + 1.1, fz);
  group.add(forgeLight);

  /* brazier */
  const bx = -12.9;
  const bz = 3.4;
  const by = terrainHeight(bx, bz);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.55, 10), DARK);
  bowl.position.set(bx, by + 0.28, bz);
  bowl.castShadow = true;
  group.add(bowl);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 0.7, 7),
    new THREE.MeshStandardMaterial({ color: 0xffb066, emissive: 0xff7a2a, emissiveIntensity: 2.2, roughness: 0.5 })
  );
  flame.position.set(bx, by + 0.9, bz);
  group.add(flame);
  const campLight = new THREE.PointLight(0xffa04c, 6, 12, 1.6);
  campLight.position.set(bx, by + 1.4, bz);
  group.add(campLight);

  /* crates */
  const cx = -10.6;
  const cz = 2.6;
  const cy = terrainHeight(cx, cz);
  group.add(block(0.8, 0.8, 0.8, WOOD, cx, cy + 0.4, cz));
  const crate2 = block(0.6, 0.6, 0.6, WOOD, cx + 0.95, cy + 0.3, cz + 0.2);
  crate2.rotation.y = 0.5;
  group.add(crate2);

  /* two lamps, one at each end of the camp */
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffbe6a, emissiveIntensity: 1.2, roughness: 0.5 });
  const lampSpots: Array<[number, number]> = [
    [-8.8, 0.6],
    [-15.2, 3.9],
  ];
  lampSpots.forEach(([lx, lz]) => {
    const ly = terrainHeight(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.3, 6), WOOD);
    post.position.set(lx, ly + 1.15, lz);
    post.castShadow = true;
    group.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lampMat);
    globe.position.set(lx, ly + 2.38, lz);
    group.add(globe);
  });

  /* herb bed */
  const hx = -16.4;
  const hz = 1.6;
  const hy = terrainHeight(hx, hz);
  const bed = block(1.9, 0.16, 1.1, new THREE.MeshStandardMaterial({ color: 0x5c5236, roughness: 1 }), hx, hy + 0.08, hz);
  group.add(bed);
  const herbMat = new THREE.MeshStandardMaterial({ color: 0x7f9d5e, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const herb = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36 + (i % 3) * 0.08, 3), herbMat);
    herb.position.set(hx - 0.75 + (i % 4) * 0.5, hy + 0.28, hz - 0.25 + Math.floor(i / 4) * 0.5);
    group.add(herb);
  }
}

/* ---------------- people ---------------- */

const PELL: VillagerSpec = {
  name: 'Pell',
  role: 'Cart Hand',
  line: 'Water for the cook fire. Then firewood. Then water again.',
  look: { skin: 0xcaa07d, hair: 0x4a3a2c, coat: 0x6a6250, accent: 0xb7a887, trousers: 0x3a342c, build: 1.05 },
  speed: 1.9,
  stops: [
    { x: -12.5, z: 1.2 },
    { x: -11.2, z: 3.2 },
    { x: -12.2, z: 4.3 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'hauling water' },
    day: { stop: 0, label: 'hauling water' },
    dusk: { stop: 1, label: 'stacking firewood' },
    night: { stop: 2, label: 'resting by the fire' },
  },
};

const NESSA: VillagerSpec = {
  name: 'Nessa Vale',
  role: 'Provisioner',
  line: 'Thread, salt, lamp oil. The Reach takes all three.',
  look: { skin: 0xa97a58, hair: 0x5a3524, hairStyle: 'tied', coat: 0x7a4d3c, accent: 0xe0b263, trousers: 0x3a2f28, build: 0.94, height: 0.96 },
  speed: 1.6,
  stops: [
    { x: -9.3, z: -0.4 },
    { x: -12.4, z: 4.0 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'laying out the stall' },
    day: { stop: 0, label: 'calling out prices' },
    dusk: { stop: 0, label: 'packing the stall' },
    night: { stop: 1, label: 'counting the day' },
  },
};

const BRANN: VillagerSpec = {
  name: 'Brann Ost',
  role: 'Blacksmith',
  line: 'The anvil came with the well. Both still work.',
  look: { skin: 0xc69b76, hair: 0x3a302a, coat: 0x4a3b2f, accent: 0xc8874a, trousers: 0x2f2a25, build: 1.2, height: 1.02 },
  speed: 1.5,
  stops: [
    { x: -14.5, z: -0.4 },
    { x: -12.2, z: 4.1 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'stoking the forge' },
    day: { stop: 0, label: 'working the anvil' },
    dusk: { stop: 0, label: 'cooling the forge' },
    night: { stop: 1, label: 'sitting by the fire' },
  },
};

const ILSA: VillagerSpec = {
  name: 'Ilsa Renn',
  role: 'Herb Keeper',
  line: 'Saltwort brews clean water. Most folk drink it bitter.',
  look: { skin: 0xc79a78, hair: 0x8b8074, hairStyle: 'long', coat: 0x4f6a5a, accent: 0xa8c9a0, trousers: 0x37423c, build: 0.9 },
  speed: 1.7,
  stops: [
    { x: -17.0, z: 1.3 },
    { x: -12.0, z: 4.0 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'watering the herbs' },
    day: { stop: 0, label: 'pounding saltwort' },
    dusk: { stop: 0, label: 'covering the bed' },
    night: { stop: 1, label: 'warming her hands' },
  },
};

const SADA: VillagerSpec = {
  name: 'Sada',
  role: 'Lamp Lighter',
  line: 'Two lamps stay lit. The rest of the Reach stays dark.',
  look: { skin: 0xb78c6a, hair: 0x241f1b, coat: 0x574f45, accent: 0xe0b263, trousers: 0x322c26, build: 0.92 },
  speed: 1.8,
  stops: [
    { x: -8.8, z: 1.0 },
    { x: -15.2, z: 3.4 },
    { x: -12.4, z: 4.6 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'putting out the lamps' },
    day: { stop: 1, label: 'trimming the square lamps' },
    dusk: { stop: 0, label: 'lighting the lamps' },
    night: { stop: 2, label: 'sitting by a lamp' },
  },
};

const JUN: VillagerSpec = {
  name: 'Jun',
  role: 'Camp Child',
  line: 'I counted every stone from the well to the water. Twice.',
  look: { skin: 0xd8ac86, hair: 0x4b3323, coat: 0x6e7a5a, accent: 0xd9c69e, trousers: 0x42402f, height: 0.72, build: 0.85 },
  speed: 2.6,
  stops: [
    { x: -9.9, z: 3.4 },
    { x: -7.9, z: 3.0 },
    { x: -11.9, z: 4.8 },
  ],
  schedule: {
    dawn: { stop: 0, label: 'counting stones' },
    day: { stop: 1, label: 'chasing dust devils' },
    dusk: { stop: 0, label: 'being called home' },
    night: { stop: 2, label: 'nodding off by the fire' },
  },
};

export const VILLAGER_SPECS: VillagerSpec[] = [PELL, NESSA, BRANN, ILSA, SADA, JUN];
