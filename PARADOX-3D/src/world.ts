import * as THREE from 'three';

export type Quality = 'low' | 'medium' | 'high';

export interface QualitySettings {
  label: string;
  dpr: number;
  shadows: boolean;
  shadowMap: number;
  grass: number;
  rocks: number;
  fogNear: number;
  fogFar: number;
  palmDetail: boolean;
}

export const QUALITY_SETTINGS: Record<Quality, QualitySettings> = {
  low: {
    label: 'LOW',
    dpr: 1,
    shadows: false,
    shadowMap: 512,
    grass: 140,
    rocks: 24,
    fogNear: 34,
    fogFar: 105,
    palmDetail: false,
  },
  medium: {
    label: 'MEDIUM',
    dpr: 1.2,
    shadows: true,
    shadowMap: 1024,
    grass: 380,
    rocks: 42,
    fogNear: 48,
    fogFar: 155,
    palmDetail: true,
  },
  high: {
    label: 'HIGH',
    dpr: 1.5,
    shadows: true,
    shadowMap: 2048,
    grass: 820,
    rocks: 60,
    fogNear: 64,
    fogFar: 215,
    palmDetail: true,
  },
};

function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise(x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const a = hash(xi, zi);
  const b = hash(xi + 1, zi);
  const c = hash(xi, zi + 1);
  const d = hash(xi + 1, zi + 1);
  const u = smooth(xf);
  const v = smooth(zf);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, z: number): number {
  let value = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    value += noise(x * freq, z * freq) * amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

export const OASIS = { x: -21, z: -11, r: 9 };
export const RIFT = { x: 0, z: 17 };
export const ARENA_RADIUS = 30;

/** Height of the sand at a world position. Flat arena in the middle, dunes outside. */
export function terrainHeight(x: number, z: number): number {
  const dunes = fbm(x * 0.021 + 8.3, z * 0.021 - 4.1) * 8.5;
  const ripples = noise(x * 0.11, z * 0.11) * 0.55;
  const ridges = Math.sin((x + z) * 0.045) * 1.1;
  const oasisDip = 3.4 * Math.exp(-((x - OASIS.x) ** 2 + (z - OASIS.z) ** 2) / (2 * 9 * 9));
  const rim = Math.max(0, Math.hypot(x, z) - 74) * 0.42;
  const arenaBlend = smooth(Math.min(1, Math.max(0, (Math.hypot(x, z) - 18) / 22)));
  const wild = dunes + ripples + ridges + rim;
  return wild * arenaBlend - oasisDip + 0.6;
}

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

interface Palm {
  group: THREE.Group;
  detail: THREE.Object3D;
  proxy: THREE.Object3D;
  x: number;
  z: number;
}

export interface World {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  water: THREE.Mesh;
  rift: THREE.Group;
  riftRune: THREE.Mesh;
  riftLight: THREE.PointLight;
  grass: THREE.InstancedMesh;
  rocks: THREE.InstancedMesh;
  palms: Palm[];
  obstacles: Obstacle[];
  applyQuality(q: QualitySettings): void;
  update(t: number, camera: THREE.Camera): void;
  setRiftActive(active: boolean): void;
}

function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function skyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#43536b');
  grad.addColorStop(0.42, '#8d8b8a');
  grad.addColorStop(0.62, '#d4ab77');
  grad.addColorStop(0.78, '#e8c795');
  grad.addColorStop(1, '#c59a63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sunSprite(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,246,222,0.98)');
  g.addColorStop(0.25, 'rgba(255,224,175,0.55)');
  g.addColorStop(1, 'rgba(255,210,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, transparent: true }));
  sprite.scale.set(26, 26, 1);
  sprite.position.set(90, 62, -120);
  return sprite;
}

function makeRockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.78 + hash(x * 9.1 + 3, z * 7.7 - 5) * 0.42;
    pos.setXYZ(i, x * n * 1.05, y * n * 0.72, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

function makePalm(seed: number): { group: THREE.Group; detail: THREE.Object3D; proxy: THREE.Object3D } {
  const rng = makeRng(seed);
  const group = new THREE.Group();
  const detail = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x82694a, roughness: 0.95, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x7f9d5e, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });

  const height = 4.2 + rng() * 1.3;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, height, 6, 3), trunkMat);
  trunk.position.y = height / 2;
  trunk.castShadow = true;
  detail.add(trunk);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + rng() * 0.4;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.0, 4, 1, true), leafMat);
    leaf.position.set(Math.cos(angle) * 1.25, height - 0.15, Math.sin(angle) * 1.25);
    leaf.rotation.set(Math.PI / 2.1, -angle, rng() * 0.2);
    leaf.scale.set(1.15, 1, 0.22);
    leaf.castShadow = true;
    detail.add(leaf);
  }
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), trunkMat);
  crown.position.y = height;
  detail.add(crown);

  const proxy = new THREE.Group();
  const proxyTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, height, 4), trunkMat);
  proxyTrunk.position.y = height / 2;
  proxy.add(proxyTrunk);
  const proxyCrown = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.9, 5), leafMat);
  proxyCrown.position.y = height + 0.4;
  proxy.add(proxyCrown);

  group.add(detail, proxy);
  return { group, detail, proxy };
}

export function buildWorld(quality: QualitySettings, target?: THREE.Scene): World {
  const scene = target ?? new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xd9b98c, quality.fogNear, quality.fogFar);

  const hemi = new THREE.HemisphereLight(0xffe8c8, 0x6a5842, 1.35);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe2b4, 1.95);
  sun.position.set(48, 60, -34);
  sun.castShadow = quality.shadows;
  sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
  sun.shadow.camera.left = -58;
  sun.shadow.camera.right = 58;
  sun.shadow.camera.top = 58;
  sun.shadow.camera.bottom = -58;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 190;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(sun.target);

  const ambient = new THREE.AmbientLight(0x8a8078, 0.45);
  scene.add(ambient);

  scene.add(sunSprite());

  // --- terrain ---
  const size = 200;
  const segments = 112;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);
  const tpos = terrainGeo.attributes.position;
  const colors = new Float32Array(tpos.count * 3);
  const sand = new THREE.Color(0xd2b489);
  const sandLight = new THREE.Color(0xe8d3aa);
  const sandDark = new THREE.Color(0xa88f68);
  const grassTint = new THREE.Color(0x91905f);
  const c = new THREE.Color();
  for (let i = 0; i < tpos.count; i++) {
    const x = tpos.getX(i);
    const z = tpos.getZ(i);
    const h = terrainHeight(x, z);
    tpos.setY(i, h);
    const m = noise(x * 0.06 + 11, z * 0.06 - 3);
    c.copy(sandDark).lerp(sand, Math.min(1, 0.35 + m * 0.9));
    c.lerp(sandLight, Math.max(0, (h - 1.4) / 9) * 0.7);
    const oasis = Math.exp(-((x - OASIS.x) ** 2 + (z - OASIS.z) ** 2) / (2 * 12 * 12));
    c.lerp(grassTint, oasis * 0.45);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0 });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- oasis water ---
  const waterLevel = terrainHeight(OASIS.x, OASIS.z) + 0.35;
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(OASIS.r, 40),
    new THREE.MeshStandardMaterial({
      color: 0x63b4a7,
      emissive: 0x16433f,
      emissiveIntensity: 0.45,
      roughness: 0.06,
      metalness: 0.3,
      transparent: true,
      opacity: 0.8,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(OASIS.x, waterLevel, OASIS.z);
  scene.add(water);

  const bank = new THREE.Mesh(
    new THREE.RingGeometry(OASIS.r - 0.3, OASIS.r + 1.2, 40),
    new THREE.MeshStandardMaterial({ color: 0xa8916a, roughness: 1 })
  );
  bank.rotation.x = -Math.PI / 2;
  bank.position.set(OASIS.x, waterLevel - 0.05, OASIS.z);
  scene.add(bank);

  // --- rocks ---
  const rockGeo = makeRockGeometry();
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, vertexColors: false });
  const rockCount = quality.rocks * 3;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = false;
  rocks.receiveShadow = true;
  const rng = makeRng(1337);
  const dummy = new THREE.Object3D();
  const rockColor = new THREE.Color();
  const obstacles: Obstacle[] = [];
  let placed = 0;
  let guard = 0;
  while (placed < rockCount && guard < 4000) {
    guard++;
    const a = rng() * Math.PI * 2;
    const r = 16 + rng() * 78;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r + 2) continue;
    const big = placed < quality.rocks;
    const s = big ? 0.75 + rng() * 1.6 : 0.28 + rng() * 0.55;
    const h = terrainHeight(x, z);
    dummy.position.set(x, h + s * 0.18, z);
    dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
    dummy.scale.set(s * (0.8 + rng() * 0.6), s * (0.5 + rng() * 0.5), s * (0.8 + rng() * 0.6));
    dummy.updateMatrix();
    rocks.setMatrixAt(placed, dummy.matrix);
    rockColor.setHSL(0.09 + rng() * 0.03, 0.28 + rng() * 0.12, 0.32 + rng() * 0.16);
    rocks.setColorAt(placed, rockColor);
    if (big && s > 1.8) obstacles.push({ x, z, r: s * 0.75 });
    placed++;
  }
  rocks.count = placed;
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  scene.add(rocks);

  // --- palms ---
  const palms: Palm[] = [];
  const palmSpots: Array<[number, number]> = [
    [OASIS.x + 8.4, OASIS.z + 2.2],
    [OASIS.x - 6.5, OASIS.z + 7.1],
    [OASIS.x - 1.2, OASIS.z - 8.6],
    [OASIS.x - 13.5, OASIS.z - 2.5],
    [OASIS.x + 10.6, OASIS.z - 4.4],
    [24, -18],
    [-38, 8],
  ];
  palmSpots.forEach(([x, z], i) => {
    const palm = makePalm(400 + i * 17);
    const h = terrainHeight(x, z);
    palm.group.position.set(x, h, z);
    palm.group.rotation.y = (i * 1.7) % (Math.PI * 2);
    palm.group.scale.setScalar(0.9 + (i % 3) * 0.12);
    palm.proxy.visible = false;
    scene.add(palm.group);
    palms.push({ ...palm, x, z });
    obstacles.push({ x, z, r: 0.55 });
  });

  // --- grass tufts ---
  const grassGeo = new THREE.ConeGeometry(0.16, 0.62, 3);
  grassGeo.translate(0, 0.31, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xb0a677, roughness: 1, flatShading: true });
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, quality.grass);
  grass.receiveShadow = true;
  const grng = makeRng(99);
  for (let i = 0; i < quality.grass; i++) {
    const a = grng() * Math.PI * 2;
    const r = 13 + grng() * 50;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    dummy.position.set(x, terrainHeight(x, z), z);
    dummy.rotation.set(0, grng() * Math.PI, 0);
    const s = 0.3 + grng() * 0.55;
    dummy.scale.set(s, s * (0.7 + grng() * 0.8), s);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  grass.instanceMatrix.needsUpdate = true;
  scene.add(grass);

  // --- ruins ---
  const ruinMat = new THREE.MeshStandardMaterial({ color: 0x8d7f66, roughness: 1 });
  const ruinSpots: Array<[number, number, number]> = [
    [15, -18, 3.6],
    [18.4, -14.2, 2.1],
    [-9, 26, 4.2],
    [-14.5, 22.5, 2.6],
  ];
  ruinSpots.forEach(([x, z, hgt]) => {
    const h = terrainHeight(x, z);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, hgt, 6), ruinMat);
    pillar.position.set(x, h + hgt / 2, z);
    pillar.rotation.z = (hash(x, z) - 0.5) * 0.14;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    scene.add(pillar);
    obstacles.push({ x, z, r: 0.8 });
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 1.1), ruinMat);
  lintel.position.set(15.9, terrainHeight(16.5, -16) + 3.9, -16.2);
  lintel.rotation.y = -0.42;
  lintel.castShadow = true;
  scene.add(lintel);

  // --- anomaly rift ---
  const rift = new THREE.Group();
  rift.position.set(RIFT.x, terrainHeight(RIFT.x, RIFT.z) + 0.05, RIFT.z);
  scene.add(rift);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x4a3b2a,
    roughness: 0.8,
    emissive: 0xf0c473,
    emissiveIntensity: 0.35,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.24, 6, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  rift.add(ring);
  obstacles.push({ x: RIFT.x, z: RIFT.z, r: 1.2 });

  const runeMat = new THREE.MeshBasicMaterial({
    color: 0xffc978,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const riftRune = new THREE.Mesh(new THREE.RingGeometry(1.1, 3.1, 32, 1), runeMat);
  riftRune.rotation.x = -Math.PI / 2;
  riftRune.position.y = 0.09;
  rift.add(riftRune);

  const shardMat = new THREE.MeshStandardMaterial({ color: 0xe0b263, emissive: 0xf0c473, emissiveIntensity: 0.9, roughness: 0.4, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.34 + i * 0.04), shardMat);
    const a = (i / 5) * Math.PI * 2;
    shard.position.set(Math.cos(a) * 2.2, 0.7 + (i % 2) * 0.5, Math.sin(a) * 2.2);
    shard.rotation.set(i, i * 2, 0);
    shard.name = 'riftShard';
    rift.add(shard);
  }

  const riftLight = new THREE.PointLight(0xf0c473, 6, 16, 1.6);
  riftLight.position.set(RIFT.x, terrainHeight(RIFT.x, RIFT.z) + 1.4, RIFT.z);
  scene.add(riftLight);

  // --- cliff ring for depth ---
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9a855f, roughness: 1, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const r = 88 + hash(i, 3) * 14;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const s = 8 + hash(i, 5) * 12;
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(s * 0.95, s * 0.62, 6), cliffMat);
    cliff.position.set(x, terrainHeight(x, z) + s * 0.2, z);
    cliff.rotation.y = hash(i, 7) * 3;
    cliff.scale.set(1.3 + hash(i, 9) * 0.5, 1, 1.3);
    scene.add(cliff);
  }

  const world: World = {
    scene,
    sun,
    hemi,
    water,
    rift,
    riftRune,
    riftLight,
    grass,
    rocks,
    palms,
    obstacles,
    applyQuality(q: QualitySettings) {
      scene.fog = new THREE.Fog(0xd9b98c, q.fogNear, q.fogFar);
      sun.castShadow = q.shadows;
      sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      grass.visible = q.grass > 0;
      rocks.count = Math.min(rocks.instanceMatrix.count, q.rocks * 3);
      palms.forEach((p) => {
        p.proxy.visible = false;
        if (!q.palmDetail) {
          p.detail.visible = false;
          p.proxy.visible = true;
        }
      });
    },
    update(t: number, camera: THREE.Camera) {
      riftRune.rotation.z = t * 0.22;
      rift.children.forEach((child) => {
        if (child.name === 'riftShard') {
          child.rotation.y = t * 0.9 + child.position.x;
          child.position.y += Math.sin(t * 1.6 + child.position.x) * 0.0016;
        }
      });
      riftLight.intensity = 5 + Math.sin(t * 2.4) * 1.4;
      water.position.y = waterLevel + Math.sin(t * 0.9) * 0.02;
      palms.forEach((p) => {
        const d = Math.hypot(camera.position.x - p.x, camera.position.z - p.z);
        const wantDetail = d < 46;
        p.detail.visible = wantDetail;
        p.proxy.visible = !wantDetail;
      });
    },
    setRiftActive(active: boolean) {
      runeMat.opacity = active ? 0.72 : 0.34;
      ringMat.emissiveIntensity = active ? 1.1 : 0.35;
      riftRune.visible = !active;
    },
  };

  return world;
}
