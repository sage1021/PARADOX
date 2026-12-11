import * as THREE from 'three';
import { Gateway, Landmark, RegionId, regionDef } from './regions';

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

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export const DAY_PHASES: DayPhase[] = ['dawn', 'day', 'dusk', 'night'];

interface PhaseLook {
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  background: number;
  waterHigh: number;
  waterLow: number;
  waterDeep: number;
  riftBoost: number;
}

/** Light for each part of the day. The camp schedule follows the same phases. */
export const PHASE_LOOKS: Record<DayPhase, PhaseLook> = {
  dawn: {
    sunColor: 0xffd2a8,
    sunIntensity: 1.15,
    hemiSky: 0xffdcc4,
    hemiGround: 0x7a6450,
    hemiIntensity: 1.15,
    ambientColor: 0x9a8b82,
    ambientIntensity: 0.5,
    fog: 0xe0c5a4,
    fogNear: 44,
    fogFar: 150,
    background: 0.85,
    waterHigh: 0x8ba6b8,
    waterLow: 0xf0d2a8,
    waterDeep: 0x14302f,
    riftBoost: 1,
  },
  day: {
    sunColor: 0xfff2d6,
    sunIntensity: 2.05,
    hemiSky: 0xe8f1ff,
    hemiGround: 0x9a886a,
    hemiIntensity: 1.6,
    ambientColor: 0xa89c90,
    ambientIntensity: 0.6,
    fog: 0xe4d6b8,
    fogNear: 60,
    fogFar: 210,
    background: 1,
    waterHigh: 0x86b6cf,
    waterLow: 0xeadcb8,
    waterDeep: 0x0d3330,
    riftBoost: 0.7,
  },
  dusk: {
    sunColor: 0xffe2b4,
    sunIntensity: 1.95,
    hemiSky: 0xffe8c8,
    hemiGround: 0x8a7452,
    hemiIntensity: 1.45,
    ambientColor: 0x9a8f85,
    ambientIntensity: 0.55,
    fog: 0xd9b98c,
    fogNear: 64,
    fogFar: 215,
    background: 1,
    waterHigh: 0x6f93ad,
    waterLow: 0xd8c39c,
    waterDeep: 0x0d3330,
    riftBoost: 1.2,
  },
  night: {
    sunColor: 0x9fb6d8,
    sunIntensity: 0.4,
    hemiSky: 0x33445f,
    hemiGround: 0x1e1c1a,
    hemiIntensity: 0.55,
    ambientColor: 0x3a465c,
    ambientIntensity: 0.4,
    fog: 0x28313f,
    fogNear: 26,
    fogFar: 95,
    background: 0.22,
    waterHigh: 0x22384c,
    waterLow: 0x2e4055,
    waterDeep: 0x06171a,
    riftBoost: 2.2,
  },
};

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
  const oasisDip = 5.4 * Math.exp(-((x - OASIS.x) ** 2 + (z - OASIS.z) ** 2) / (2 * 10 * 10));
  const rim = Math.max(0, Math.hypot(x, z) - 74) * 0.42;
  const arenaBlend = smooth(Math.min(1, Math.max(0, (Math.hypot(x, z) - 18) / 22)));
  const wild = dunes + ripples + ridges + rim;
  return wild * arenaBlend - oasisDip + 0.6;
}

/** Surface height of the oasis water. */
export const WATER_LEVEL = terrainHeight(OASIS.x, OASIS.z) + 0.95;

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
  regionId: RegionId;
  regionName: string;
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
  gateways: Gateway[];
  landmarks: Landmark[];
  interactables?: Array<{ id: string; x: number; z: number; r: number; label: string; target: string; spawnX: number; spawnZ: number }>;
  terrainHeight(x: number, z: number): number;
  root: THREE.Group;
  phase: DayPhase;
  setPhase(p: DayPhase): void;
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

/** Equirectangular sky: used as the background and as the reflection source. */
function skyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#5c81a8');
  grad.addColorStop(0.3, '#96a9bb');
  grad.addColorStop(0.45, '#cbbfa6');
  grad.addColorStop(0.5, '#f2d5a4');
  grad.addColorStop(0.56, '#e2c296');
  grad.addColorStop(0.76, '#b1906a');
  grad.addColorStop(1, '#7d6244');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // sun glow above the horizon
  const sx = 762;
  const sy = 208;
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 300);
  glow.addColorStop(0, 'rgba(255,248,220,0.98)');
  glow.addColorStop(0.08, 'rgba(255,232,186,0.72)');
  glow.addColorStop(0.35, 'rgba(255,208,152,0.24)');
  glow.addColorStop(1, 'rgba(255,200,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);

  // thin cloud bands for reflections and depth
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const y = 40 + hash(i, 2) * 190;
    const x = hash(i, 4) * 1024;
    const w = 90 + hash(i, 6) * 240;
    const h = 4 + hash(i, 8) * 11;
    const band = ctx.createLinearGradient(x - w, y, x + w, y);
    band.addColorStop(0, 'rgba(255,240,214,0)');
    band.addColorStop(0.5, `rgba(255,242,220,${0.1 + hash(i, 9) * 0.22})`);
    band.addColorStop(1, 'rgba(255,240,214,0)');
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/**
 * Pre-filtered environment map. Metal needs it: without one, every metal
 * surface has only the sky light and reads as flat grey.
 */
let activeEnv: THREE.Texture | null = null;

export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(skyTexture()).texture;
  pmrem.dispose();
  activeEnv = env;
  return env;
}

/**
 * Give the map only to metal parts. Applying it to every material is correct
 * but costly on weak GPUs, and cloth does not need reflections.
 */
export function applyEnvironment(root: THREE.Object3D): void {
  if (!activeEnv) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      if (std.isMeshStandardMaterial && std.metalness >= 0.35) {
        std.envMap = activeEnv;
        std.envMapIntensity = 0.8;
        std.needsUpdate = true;
      }
    }
  });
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

function buildAshSiltReach(quality: QualitySettings, target?: THREE.Scene): World {
  const scene = target ?? new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xd9b98c, quality.fogNear, quality.fogFar);

  const hemi = new THREE.HemisphereLight(0xffe8c8, 0x8a7452, 1.45);
  root.add(hemi);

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
  root.add(sun);
  root.add(sun.target);

  const ambient = new THREE.AmbientLight(0x9a8f85, 0.55);
  root.add(ambient);
  scene.backgroundIntensity = 1;

  // Cool fill from behind the camera keeps characters readable on dark ground.
  const fill = new THREE.DirectionalLight(0xa9c8ff, 0.95);
  fill.position.set(-34, 24, 42);
  root.add(fill);

  root.add(sunSprite());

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
  const grassTint = new THREE.Color(0xa39a6b);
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
    c.lerp(grassTint, oasis * 0.2);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0 });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // --- oasis water ---
  const waterLevel = WATER_LEVEL;
  const waterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x0d3330) },
    uShallow: { value: new THREE.Color(0x3d8f84) },
    uSky: { value: new THREE.Color(0x9db3ae) },
    uSkyHigh: { value: new THREE.Color(0x6f93ad) },
    uSkyLow: { value: new THREE.Color(0xd8c39c) },
    uSunDir: { value: new THREE.Vector3(0.56, 0.7, -0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xffe7bb) },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec2 vUv;
      varying float vEdge;

      void main() {
        vec3 p = position;
        float t = uTime;
        float h1 = sin(p.x * 0.9 + t * 1.2) * 0.12;
        float h2 = sin(p.y * 1.35 - t * 0.95) * 0.1;
        float h3 = sin((p.x * 1.9 + p.y * 1.5) + t * 2.2) * 0.045;
        p.z += h1 + h2 + h3;
        float dx = cos(p.x * 0.9 + t * 1.2) * 0.108 + cos((p.x * 1.9 + p.y * 1.5) + t * 2.2) * 0.0855;
        float dy = cos(p.y * 1.35 - t * 0.95) * 0.135 + cos((p.x * 1.9 + p.y * 1.5) + t * 2.2) * 0.0675;
        vec3 n = normalize(vec3(-dx, -dy, 1.0));
        vNormalW = normalize(mat3(modelMatrix) * n);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vUv = uv;
        vEdge = length(uv * 2.0 - 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSky;
      uniform vec3 uSkyHigh;
      uniform vec3 uSkyLow;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec2 vUv;
      varying float vEdge;

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 detail = vec3(
          sin(vWorldPos.x * 2.2 + uTime * 1.3) * 0.06,
          0.0,
          cos(vWorldPos.z * 2.6 - uTime * 1.0) * 0.06
        );
        vec3 N = normalize(vNormalW + detail);
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
        // The basin is deepest at the middle, so the colour deepens there too.
        float basin = 1.0 - smoothstep(0.0, 0.92, vEdge);
        vec3 deep = mix(uShallow, uDeep, basin * 0.9);
        vec3 base = mix(deep, uShallow, clamp(N.y * 0.9, 0.0, 1.0) * 0.5);
        vec3 R = reflect(-V, N);
        vec3 skyCol = mix(uSkyLow, uSkyHigh, clamp(R.y * 1.8, 0.0, 1.0));
        vec3 col = mix(base, skyCol, 0.06 + fres * 0.38);
        vec3 H = normalize(uSunDir + V);
        col += uSunColor * pow(max(dot(N, H), 0.0), 60.0) * 0.9;
        float rip = sin(vWorldPos.x * 2.6 + uTime * 1.1) * sin(vWorldPos.z * 2.2 - uTime * 0.9);
        col += uSunColor * smoothstep(0.9, 1.0, rip) * 0.035;
        float foam = smoothstep(0.9, 1.0, vEdge) * (0.55 + 0.45 * sin(uTime * 1.8 + vEdge * 24.0));
        col = mix(col, vec3(0.82, 0.87, 0.8), foam * 0.32);
        float alpha = mix(0.97, 0.82, smoothstep(0.62, 1.0, vEdge));
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(OASIS.r, 72), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(OASIS.x, waterLevel, OASIS.z);
  root.add(water);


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
  root.add(rocks);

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
    root.add(palm.group);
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
  root.add(grass);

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
    root.add(pillar);
    obstacles.push({ x, z, r: 0.8 });
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 1.1), ruinMat);
  lintel.position.set(15.9, terrainHeight(16.5, -16) + 3.9, -16.2);
  lintel.rotation.y = -0.42;
  lintel.castShadow = true;
  root.add(lintel);

  // --- anomaly rift ---
  const rift = new THREE.Group();
  rift.position.set(RIFT.x, terrainHeight(RIFT.x, RIFT.z) + 0.05, RIFT.z);
  root.add(rift);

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
  root.add(riftLight);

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
    root.add(cliff);
  }

  let phase: DayPhase = 'dusk';
  let look = PHASE_LOOKS[phase];
  let lastT = 0;
  const tmpColor = new THREE.Color();

  const rd = regionDef('ash_silt_reach');
  const world: World = {
    regionId: 'ash_silt_reach',
    regionName: 'Ash-Silt Reach',
    scene,
    sun,
    hemi,
    water,
    get phase() {
      return phase;
    },
    setPhase(p: DayPhase) {
      phase = p;
      look = PHASE_LOOKS[p];
    },
    rift,
    riftRune,
    riftLight,
    grass,
    rocks,
    palms,
    obstacles,
    root,
    gateways: rd.gateways,
    landmarks: rd.landmarks,
    interactables: (rd as any).interactables ?? [],
    terrainHeight(x: number, z: number) {
      return terrainHeight(x, z);
    },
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
      // Ease the light toward the current part of the day. Time based, so the
      // change has the same speed on a fast and a slow machine.
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      const k = 1 - Math.exp(-dt * 1.4);
      sun.color.lerp(tmpColor.set(look.sunColor), k);
      sun.intensity += (look.sunIntensity - sun.intensity) * k;
      hemi.color.lerp(tmpColor.set(look.hemiSky), k);
      hemi.groundColor.lerp(tmpColor.set(look.hemiGround), k);
      hemi.intensity += (look.hemiIntensity - hemi.intensity) * k;
      ambient.color.lerp(tmpColor.set(look.ambientColor), k);
      ambient.intensity += (look.ambientIntensity - ambient.intensity) * k;
      (scene.fog as THREE.Fog).color.lerp(tmpColor.set(look.fog), k);
      (scene.fog as THREE.Fog).near += (look.fogNear - (scene.fog as THREE.Fog).near) * k;
      (scene.fog as THREE.Fog).far += (look.fogFar - (scene.fog as THREE.Fog).far) * k;
      scene.backgroundIntensity += (look.background - scene.backgroundIntensity) * k;
      waterUniforms.uSkyHigh.value.lerp(tmpColor.set(look.waterHigh), k);
      waterUniforms.uSkyLow.value.lerp(tmpColor.set(look.waterLow), k);
      waterUniforms.uDeep.value.lerp(tmpColor.set(look.waterDeep), k);

      riftLight.intensity = (5 + Math.sin(t * 2.4) * 1.4) * look.riftBoost;
      waterUniforms.uTime.value = t;
      water.position.y = waterLevel + Math.sin(t * 0.9) * 0.015;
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

// ---------------- additional regions ----------------

function buildGenericRegion(regionId: RegionId, quality: QualitySettings, target?: THREE.Scene): World {
  const rd = regionDef(regionId);
  const scene = target ?? new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);

  // Per-region look presets.
  const presets: Record<string, any> = {
    emerald_canopy: {
      fog: 0xcfe6d4, fogNear: 40, fogFar: 160,
      sunColor: 0xfff2d6, sunIntensity: 1.9, hemiSky: 0xdff0e0, hemiGround: 0x4a5a3a, hemiIntensity: 1.5,
      ambientColor: 0x9ab090, ambientIntensity: 0.55, background: 0.95,
      ground: [0x3f6b4a, 0x6fa06f, 0x2a4a32, 0x7a8a5a],
      water: 0x3a7f7a,
      terrain: (x: number, z: number) => {
        const n = fbm(x * 0.03 + 5, z * 0.03 - 2) * 4.5;
        const ridges = Math.sin((x + z) * 0.06) * 1.2;
        return n + ridges + 0.4;
      },
    },
    split_mesa: {
      fog: 0xe8c8a8, fogNear: 50, fogFar: 180,
      sunColor: 0xffd8a0, sunIntensity: 2.1, hemiSky: 0xf0d8b8, hemiGround: 0x8a5a3a, hemiIntensity: 1.4,
      ambientColor: 0xb09070, ambientIntensity: 0.5, background: 1,
      ground: [0xb07a55, 0xd4a07a, 0x8a5a3a, 0x9a6a4a],
      water: null,
      terrain: (x: number, z: number) => {
        const base = fbm(x * 0.02 + 1, z * 0.02 + 3) * 3.0;
        const mesa = Math.max(0, 1 - Math.abs(Math.sin(x * 0.08) * Math.cos(z * 0.08))) * 6;
        return base + mesa * 0.35 + 0.6;
      },
    },
    tideglass_coast: {
      fog: 0xd4e4f0, fogNear: 45, fogFar: 200,
      sunColor: 0xfff6e0, sunIntensity: 2.0, hemiSky: 0xe8f4ff, hemiGround: 0xb8a888, hemiIntensity: 1.5,
      ambientColor: 0xa8b8c8, ambientIntensity: 0.6, background: 1,
      ground: [0xe0d4b0, 0xf2e8c8, 0xc8b890, 0xd8cca0],
      water: 0x3a8fcf,
      terrain: (x: number, z: number) => {
        // beach slope toward -z water
        const slope = -z * 0.08;
        const dunes = fbm(x * 0.025 + 7, z * 0.025 + 2) * 2.5;
        return Math.max(-0.5, slope + dunes + 0.8);
      },
    },
    still_quarter: {
      fog: 0xc8c8d0, fogNear: 35, fogFar: 140,
      sunColor: 0xe8e0d0, sunIntensity: 1.4, hemiSky: 0xd8d8e0, hemiGround: 0x6a6a70, hemiIntensity: 1.2,
      ambientColor: 0x9a9aa0, ambientIntensity: 0.5, background: 0.7,
      ground: [0x8a8a92, 0xa8a8b0, 0x6a6a72, 0x9a9aa2],
      water: null,
      terrain: (x: number, z: number) => 0.2 + fbm(x * 0.04 + 3, z * 0.04 + 9) * 0.8,
    },
    dungeon_buried_archive: {
      fog: 0x2a2420, fogNear: 8, fogFar: 60,
      sunColor: 0xffc473, sunIntensity: 0.6, hemiSky: 0x4a3a2a, hemiGround: 0x2a2018, hemiIntensity: 0.7,
      ambientColor: 0x6a5a48, ambientIntensity: 0.4, background: 0.15,
      ground: [0x3a342c, 0x4a4438, 0x2a2420, 0x3a342c],
      water: null,
      terrain: (_x: number, _z: number) => 0.0,
    },
    interior_camp_hut: {
      fog: 0x2a2018, fogNear: 6, fogFar: 55,
      sunColor: 0xffd9a0, sunIntensity: 1.3, hemiSky: 0x8a6a4a, hemiGround: 0x3a2a1c, hemiIntensity: 1.7,
      ambientColor: 0x6a5240, ambientIntensity: 1.0, background: 0.25,
      ground: [0x5a4632, 0x6d5740, 0x4a3828, 0x5a4632],
      water: null,
      terrain: (_x: number, _z: number) => 0.0,
    },
    interior_archive_reading_room: {
      fog: 0x232838, fogNear: 6, fogFar: 60,
      sunColor: 0xaac4e8, sunIntensity: 1.3, hemiSky: 0x5a6a92, hemiGround: 0x2c241c, hemiIntensity: 1.7,
      ambientColor: 0x4a5678, ambientIntensity: 1.0, background: 0.2,
      ground: [0x4a4038, 0x63564a, 0x383028, 0x4a4038],
      water: null,
      terrain: (_x: number, _z: number) => 0.0,
    },
    dungeon_archive_vault: {
      fog: 0x1e2432, fogNear: 6, fogFar: 70,
      sunColor: 0x7a86b8, sunIntensity: 1.2, hemiSky: 0x4a5678, hemiGround: 0x241e18, hemiIntensity: 1.6,
      ambientColor: 0x3e4a66, ambientIntensity: 0.9, background: 0.15,
      ground: [0x322c24, 0x4a4236, 0x26202a, 0x322c24],
      water: null,
      terrain: (_x: number, _z: number) => 0.0,
    },
  };

  const P = presets[regionId] ?? presets.emerald_canopy;
  scene.background = new THREE.Color(P.fog);
  scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);

  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemiIntensity);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(P.sunColor, P.sunIntensity);
  sun.position.set(30, 50, -20);
  sun.castShadow = quality.shadows;
  sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
  sun.shadow.camera.left = -40; sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 150;
  root.add(sun);
  root.add(sun.target);
  const ambient = new THREE.AmbientLight(P.ambientColor, P.ambientIntensity);
  root.add(ambient);

  const terrainFn = (x: number, z: number) => P.terrain(x, z);

  // terrain mesh
  const isInteriorLike = regionId.startsWith('interior_') || regionId === 'dungeon_archive_vault';
  const size = isInteriorLike ? 40 : regionId === 'dungeon_buried_archive' ? 60 : 140;
  const segments = isInteriorLike ? 16 : regionId === 'dungeon_buried_archive' ? 24 : 72;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);
  const tpos = terrainGeo.attributes.position;
  const colors = new Float32Array(tpos.count * 3);
  const c0 = new THREE.Color(P.ground[0]);
  const c1 = new THREE.Color(P.ground[1]);
  const c2 = new THREE.Color(P.ground[2]);
  const c3 = new THREE.Color(P.ground[3]);
  const c = new THREE.Color();
  for (let i = 0; i < tpos.count; i++) {
    const x = tpos.getX(i);
    const z = tpos.getZ(i);
    const h = terrainFn(x, z);
    tpos.setY(i, h);
    const m = noise(x * 0.06 + 11, z * 0.06 - 3);
    c.copy(c2).lerp(c0, Math.min(1, 0.35 + m * 0.9));
    c.lerp(c1, Math.max(0, (h) / 6) * 0.5);
    c.lerp(c3, 0.1);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // water
  let water: THREE.Mesh;
  if (P.water) {
    const waterLevel = (regionId === 'tideglass_coast') ? -0.2 : 0.6;
    const wmat = new THREE.MeshStandardMaterial({ color: P.water, transparent: true, opacity: 0.75, roughness: 0.2, metalness: 0.1 });
    water = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.9, size * 0.9, 1, 1), wmat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, waterLevel, 0);
    root.add(water);
  } else {
    water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  }

  // rocks
  const rockGeo = makeRockGeometry();
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
  const rockCount = quality.rocks * 2;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const rng = makeRng(2000 + regionId.length);
  const dummy = new THREE.Object3D();
  const rockColor = new THREE.Color();
  const obstacles: Obstacle[] = [];
  let placed = 0; let guard = 0;
  while (placed < rockCount && guard < 3000) {
    guard++;
    const a = rng() * Math.PI * 2;
    const r = 8 + rng() * (size * 0.35);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const s = 0.4 + rng() * 1.4;
    const h = terrainFn(x, z);
    dummy.position.set(x, h + s * 0.18, z);
    dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
    dummy.scale.set(s, s * 0.7, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(placed, dummy.matrix);
    rockColor.setHSL(0.08 + rng() * 0.05, 0.25, 0.35 + rng() * 0.15);
    rocks.setColorAt(placed, rockColor);
    if (s > 1.2) obstacles.push({ x, z, r: s * 0.6 });
    placed++;
  }
  rocks.count = placed;
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  root.add(rocks);

  // simple trees for canopy
  if (regionId === 'emerald_canopy') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a4a, roughness: 0.85, flatShading: true });
    for (let i = 0; i < 28; i++) {
      const a = rng() * Math.PI * 2;
      const r = 12 + rng() * 45;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = terrainFn(x, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3 + rng() * 2, 6), trunkMat);
      trunk.position.set(x, h + 1.5, z);
      trunk.castShadow = true;
      root.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.6 + rng() * 1.2, 3.2, 7), leafMat);
      crown.position.set(x, h + 4.5, z);
      crown.castShadow = true;
      root.add(crown);
      obstacles.push({ x, z, r: 0.6 });
    }
  }

  // mesas for split mesa
  if (regionId === 'split_mesa') {
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0x9a6a4a, roughness: 1, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const r = 15 + rng() * 40;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = terrainFn(x, z);
      const s = 4 + rng() * 6;
      const mesa = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.9, s * 0.8), mesaMat);
      mesa.position.set(x, h + s * 0.45, z);
      mesa.castShadow = true; mesa.receiveShadow = true;
      root.add(mesa);
      obstacles.push({ x, z, r: s * 0.5 });
    }
  }

  // coast: driftwood and shells
  if (regionId === 'tideglass_coast') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6a5a3a, roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const x = (rng() - 0.5) * 80;
      const z = (rng() - 0.5) * 80;
      const h = terrainFn(x, z);
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2 + rng() * 2, 6), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(x, h + 0.2, z);
      log.castShadow = true;
      root.add(log);
    }
  }

  // still quarter: stone pillars
  if (regionId === 'still_quarter') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a9aa2, roughness: 0.95 });
    for (let i = 0; i < 14; i++) {
      const x = (rng() - 0.5) * 60;
      const z = (rng() - 0.5) * 60;
      const h = terrainFn(x, z);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2 + rng() * 2, 6), stoneMat);
      pillar.position.set(x, h + 1, z);
      pillar.castShadow = true;
      root.add(pillar);
      obstacles.push({ x, z, r: 0.7 });
    }
  }

  // dungeon: walls
  if (regionId === 'dungeon_buried_archive') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a4438, roughness: 0.95 });
    // four walls
    const w = 28;
    const wallH = 4;
    const walls = [
      { pos: [0, wallH / 2, -w / 2], size: [w, wallH, 0.6] },
      { pos: [0, wallH / 2, w / 2], size: [w, wallH, 0.6] },
      { pos: [-w / 2, wallH / 2, 0], size: [0.6, wallH, w] },
      { pos: [w / 2, wallH / 2, 0], size: [0.6, wallH, w] },
    ];
    for (const wd of walls) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(wd.size[0], wd.size[1], wd.size[2]), wallMat);
      mesh.position.set(wd.pos[0], wd.pos[1], wd.pos[2]);
      mesh.receiveShadow = true; mesh.castShadow = true;
      root.add(mesh);
    }
    // pillars inside
    for (let i = 0; i < 6; i++) {
      const px = -8 + (i % 3) * 8;
      const pz = -6 + Math.floor(i / 3) * 12;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 3.5, 8), wallMat);
      pillar.position.set(px, 1.75, pz);
      pillar.castShadow = true;
      root.add(pillar);
      obstacles.push({ x: px, z: pz, r: 0.7 });
    }
    // a chest/reward
    const chestMat = new THREE.MeshStandardMaterial({ color: 0xe0b263, metalness: 0.3, roughness: 0.4 });
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), chestMat);
    chest.position.set(0, 0.25, 10);
    root.add(chest);
  }

  // cullable decor: hidden when far from the player camera position
  const cullables: THREE.Object3D[] = [];

  // interiors: enclosed room with furniture
  if (regionId.startsWith('interior_') || regionId === 'dungeon_archive_vault') {
    const wallMat = new THREE.MeshStandardMaterial({ color: regionId === 'interior_camp_hut' ? 0x6a5138 : 0x4c463e, roughness: 0.9 });
    const w = 18; const wallH = 4;
    const mkWall = (px: number, pz: number, sx: number, sz: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, wallH, sz), wallMat);
      m.position.set(px, wallH / 2, pz); m.castShadow = true; m.receiveShadow = true; root.add(m);
    };
    mkWall(0, -w / 2, w, 0.6); mkWall(-w / 2, 0, 0.6, w); mkWall(w / 2, 0, 0.6, w);
    mkWall(-w / 4 - 1, w / 2, w / 2 - 2, 0.6); mkWall(w / 4 + 1, w / 2, w / 2 - 2, 0.6); // door gap at centre
    const floorGlow = new THREE.PointLight(0xffc473, 40, 24, 1.2);
    floorGlow.position.set(0, 2.4, 0); root.add(floorGlow);
    if (regionId === 'interior_camp_hut') {
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a5c3e, roughness: 0.85 });
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 1.2), wood);
      table.position.set(0, 0.8, -2); table.castShadow = true; root.add(table); cullables.push(table);
      for (const [lx, lz] of [[-1, -2.5], [1, -2.5], [-1, -1.5], [1, -1.5]] as const) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), wood);
        leg.position.set(lx, 0.4, lz); root.add(leg);
      }
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 2.2), new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: 0.9 }));
      bed.position.set(-5.5, 0.25, -3); bed.castShadow = true; root.add(bed); cullables.push(bed);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), wood);
      crate.position.set(5, 0.45, -4); crate.castShadow = true; root.add(crate); cullables.push(crate);
      obstacles.push({ x: 0, z: -2, r: 1.4 }, { x: -5.5, z: -3, r: 1.2 }, { x: 5, z: -4, r: 0.8 });
    } else {
      const shelfMat = new THREE.MeshStandardMaterial({ color: regionId === 'dungeon_archive_vault' ? 0x3e4a3a : 0x5a4a38, roughness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.6, 3.2), shelfMat);
        shelf.position.set(-6 + i * 4, 1.3, -6); shelf.castShadow = true; root.add(shelf); cullables.push(shelf);
        obstacles.push({ x: -6 + i * 4, z: -6, r: 1.2 });
      }
      if (regionId === 'dungeon_archive_vault') {
        const coreMat = new THREE.MeshStandardMaterial({ color: 0xe0b263, metalness: 0.5, roughness: 0.3, emissive: 0x664411 });
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), coreMat);
        core.position.set(0, 1.4, 6); root.add(core); cullables.push(core);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1, 8), shelfMat);
        ped.position.set(0, 0.5, 6); root.add(ped);
      }
    }
  }

  // door panels for interior interactables
  for (const it of ((rd as any).interactables ?? []) as Array<{x:number;z:number}>) {
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.85 });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.25), doorMat);
    door.position.set(it.x, 1.3, it.z); door.castShadow = true; root.add(door);
  }

  // gateways as arches
  for (const gw of rd.gateways) {
    const archMat = new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.9 });
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.5, 0.6), archMat);
    left.position.set(gw.x - 1.4, 1.75, gw.z);
    root.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.5, 0.6), archMat);
    right.position.set(gw.x + 1.4, 1.75, gw.z);
    root.add(right);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.6, 0.6), archMat);
    top.position.set(gw.x, 3.5, gw.z);
    root.add(top);
  }

  // water mesh (handle null)
  if (!water) {
    water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  }

  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.3, 3), new THREE.MeshStandardMaterial({ color: P.ground[1] }), 0);
  root.add(grass);

  const world: World = {
    regionId,
    regionName: rd.name,
    scene,
    sun,
    hemi,
    water,
    rift: new THREE.Group(),
    riftRune: new THREE.Mesh(),
    riftLight: new THREE.PointLight(0xffffff, 0),
    grass,
    rocks,
    palms: [],
    obstacles,
    root,
    gateways: rd.gateways,
    landmarks: rd.landmarks,
    interactables: (rd as any).interactables ?? [],
    terrainHeight(x: number, z: number) { return terrainFn(x, z); },
    get phase() { return 'day' as DayPhase; },
    setPhase(_p: DayPhase) {},
    applyQuality(_q: QualitySettings) {},
    update(_t: number, _camera: THREE.Camera) {
    // perf culling: hide decor farther than 55 units from the camera
    const cp = _camera && 'position' in _camera ? (_camera as THREE.Camera).position : null;
    for (const o of cullables) {
      const dx = o.position.x - (cp ? cp.x : 0), dz = o.position.z - (cp ? cp.z : 0);
      o.visible = dx * dx + dz * dz < 55 * 55;
    }
  },
    setRiftActive(_active: boolean) {},
  };
  // fix phase property duplicate: remove the above get/set? We'll instead set properly below.
  return world;
}

export function buildWorld(quality: QualitySettings, target?: THREE.Scene): World {
  return buildAshSiltReach(quality, target);
}

export function buildRegion(regionId: RegionId, quality: QualitySettings, target?: THREE.Scene): World {
  if (regionId === 'ash_silt_reach') return buildAshSiltReach(quality, target);
  return buildGenericRegion(regionId, quality, target);
}
