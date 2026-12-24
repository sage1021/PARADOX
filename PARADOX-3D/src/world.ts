import * as THREE from 'three';
import { Gateway, Landmark, RegionId, regionDef } from './regions';
import { pixelGrass, pixelSand, pixelStone } from './textures';

export type Quality = 'low' | 'medium' | 'high';

export interface QualitySettings {
  label: string;
  dpr: number;
  /** Target image height in pixel-art pixels. Lower is chunkier. */
  pixelHeight: number;
  shadows: boolean;
  shadowMap: number;
  terrainTextures: boolean;
  grass: number;
  rocks: number;
  bushes: number;
  flowers: number;
  trees: number;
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
    pixelHeight: 180,
    shadows: false,
    terrainTextures: false,
    shadowMap: 512,
    grass: 260,
    rocks: 24,
    bushes: 24,
    flowers: 40,
    trees: 16,
    fogNear: 34,
    fogFar: 105,
    palmDetail: false,
  },
  medium: {
    label: 'MEDIUM',
    dpr: 1.2,
    pixelHeight: 270,
    shadows: true,
    terrainTextures: true,
    shadowMap: 1024,
    grass: 520,
    rocks: 42,
    bushes: 48,
    flowers: 110,
    trees: 28,
    fogNear: 48,
    fogFar: 155,
    palmDetail: true,
  },
  high: {
    label: 'HIGH',
    dpr: 1.5,
    pixelHeight: 350,
    shadows: true,
    terrainTextures: true,
    shadowMap: 2048,
    grass: 900,
    rocks: 60,
    bushes: 72,
    flowers: 180,
    trees: 40,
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
  const dunes = fbm(x * 0.021 + 8.3, z * 0.021 - 4.1) * 9.0;
  const ripples = noise(x * 0.11, z * 0.11) * 0.55;
  const ridges = Math.sin((x + z) * 0.045) * 1.1;
  // Volcanic mounds and fissures give the desert an eroded, baked look.
  const volcanic = Math.max(0, fbm(x * 0.015 + 20, z * 0.015 - 10) - 0.58) * 5.5;
  const fissure = (1 - Math.abs(noise(x * 0.09 + 4, z * 0.09 - 7) - 0.5) * 4) * -1.2;
  const mesa = Math.max(0, 1 - Math.abs(Math.sin(x * 0.035) * Math.cos(z * 0.035))) * 1.8;
  const oasisDip = 5.4 * Math.exp(-((x - OASIS.x) ** 2 + (z - OASIS.z) ** 2) / (2 * 10 * 10));
  const rim = Math.max(0, Math.hypot(x, z) - 74) * 0.42;
  const arenaBlend = smooth(Math.min(1, Math.max(0, (Math.hypot(x, z) - 18) / 22)));
  const wild = dunes + ripples + ridges + volcanic + fissure + mesa + rim;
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
  grad.addColorStop(0, '#6a92c0');
  grad.addColorStop(0.18, '#8fa9c8');
  grad.addColorStop(0.32, '#b8c4d0');
  grad.addColorStop(0.44, '#d9c9a8');
  grad.addColorStop(0.5, '#f2d8a8');
  grad.addColorStop(0.56, '#e8c89a');
  grad.addColorStop(0.7, '#c49a6e');
  grad.addColorStop(0.86, '#9a7a58');
  grad.addColorStop(1, '#6e5438');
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
  // Ring bands on the trunk so it reads as stacked growth, not a plain tube.
  for (let i = 1; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42 - i * 0.04, 0.03, 4, 8), trunkMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = (height / 5) * i;
    detail.add(band);
  }

  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + rng() * 0.4;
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
  // Hanging dates under the crown.
  for (let i = 0; i < 3; i++) {
    const dates = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), new THREE.MeshStandardMaterial({ color: 0xd98a4a, roughness: 0.7 }));
    const a = (i / 3) * Math.PI * 2 + rng();
    dates.position.set(Math.cos(a) * 0.45, height - 0.35, Math.sin(a) * 0.45);
    dates.scale.y = 1.5;
    detail.add(dates);
  }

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

/** Shared animated water material. Waves, sky glint and a soft edge.
 * Used by the oasis and by the generic regions (coast, canopy pools). */
interface WaterUniforms {
  [uniform: string]: { value: any };
  uTime: { value: number };
  uDeep: { value: THREE.Color };
  uShallow: { value: THREE.Color };
  uSky: { value: THREE.Color };
  uSkyHigh: { value: THREE.Color };
  uSkyLow: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
}

function makeWaterMaterial(deep: number, shallow: number, skyHigh: number, skyLow: number): { material: THREE.ShaderMaterial; uniforms: WaterUniforms } {
  const uniforms: WaterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(deep) },
    uShallow: { value: new THREE.Color(shallow) },
    uSky: { value: new THREE.Color(skyHigh) },
    uSkyHigh: { value: new THREE.Color(skyHigh) },
    uSkyLow: { value: new THREE.Color(skyLow) },
    uSunDir: { value: new THREE.Vector3(0.56, 0.7, -0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xffe7bb) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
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
  return { material, uniforms };
}

/** Merge non-indexed geometries into one (position, normal, uv). Used for grass tufts. */
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let o = 0;
  for (const p of parts) {
    const pa = p.attributes.position;
    const na = p.attributes.normal;
    const ua = p.attributes.uv;
    for (let i = 0; i < pa.count; i++) {
      pos[(o + i) * 3] = pa.getX(i); pos[(o + i) * 3 + 1] = pa.getY(i); pos[(o + i) * 3 + 2] = pa.getZ(i);
      if (na) { nor[(o + i) * 3] = na.getX(i); nor[(o + i) * 3 + 1] = na.getY(i); nor[(o + i) * 3 + 2] = na.getZ(i); }
      if (ua) { uv[(o + i) * 2] = ua.getX(i); uv[(o + i) * 2 + 1] = ua.getY(i); }
    }
    o += pa.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/* ---------------- continent landmark set pieces ----------------
 * These are the landmarks drawn on the continent map. They sit beside the
 * existing play space, so travel, quests and encounters do not move.
 */

interface SetpieceCtx {
  root: THREE.Group;
  terrain: (x: number, z: number) => number;
  obstacles: Obstacle[];
  animate: Array<(t: number) => void>;
}

function setMat(
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    ...opts,
  });
}

function addBlock(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  ry = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function pixelWaterfallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 32;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#4aa9bd';
  ctx.fillRect(0, 0, 16, 32);
  const bands = ['#8fe0dc', '#d8f8ef', '#63c2cf', '#b6f0e7', '#f4fffb', '#72cdd4', '#a6e8e2', '#59b8c8'];
  for (let x = 0; x < 16; x++) {
    ctx.fillStyle = bands[x % bands.length];
    ctx.fillRect(x, 0, 1, 32);
  }
  for (let i = 0; i < 26; i++) {
    const x = (i * 5 + 1) % 16;
    const y = (i * 11 + 3) % 32;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#cdf4ee';
    ctx.fillRect(x, y, 1, 3 + (i % 4));
  }
  ctx.fillStyle = '#e8fbf4';
  for (let x = 0; x < 16; x += 2) ctx.fillRect(x, 30 + (x % 4 === 0 ? 0 : 1), 2, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.repeat.set(1, 1.6);
  return tex;
}

function buildAshArchSetpiece(ctx: SetpieceCtx): void {
  const cx = 32;
  const cz = -30;
  const g = new THREE.Group();
  g.position.set(cx, ctx.terrain(cx, cz) - 0.05, cz);
  g.rotation.y = -0.35;
  ctx.root.add(g);

  const stone = setMat(0xd99a5a);
  const dark = setMat(0x9a5f38);
  const gold = setMat(0xf0c36a, 0x8a5a18, 0.5);

  for (const side of [-1, 1]) {
    addBlock(g, dark, 2.4, 0.5, 2.4, side * 3.0, 0.25, 0);
    addBlock(g, stone, 1.7, 4.2, 1.7, side * 3.0, 2.6, 0);
    addBlock(g, dark, 1.9, 0.35, 1.9, side * 3.0, 4.87, 0);
    addBlock(g, gold, 2.1, 0.35, 2.1, side * 3.0, 5.22, 0);
  }
  addBlock(g, stone, 8.2, 1.0, 2.0, 0, 5.89, 0);
  addBlock(g, gold, 2.2, 0.45, 0.16, 0, 5.89, 1.06);
  addBlock(g, dark, 8.6, 0.25, 2.3, 0, 6.5, 0);
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), gold);
  emblem.position.set(0, 6.95, 0);
  emblem.castShadow = true;
  g.add(emblem);

  addBlock(g, stone, 5.8, 0.22, 1.3, 0, 0.11, 2.25);
  addBlock(g, dark, 4.8, 0.22, 1.1, 0, 0.11, 3.15);
  addBlock(g, stone, 3.6, 1.4, 1.0, 5.4, 0.7, -1.1, 0.35);
  addBlock(g, dark, 1.3, 0.7, 1.0, 6.9, 0.35, 0.2, -0.2);
  addBlock(g, stone, 1.0, 0.5, 0.9, -5.2, 0.25, 1.2, 0.5);

  ctx.obstacles.push(
    { x: cx - 3.1, z: cz - 0.9, r: 1.3 },
    { x: cx + 3.1, z: cz + 0.9, r: 1.3 },
    { x: cx + 5.2, z: cz - 1.4, r: 1.2 }
  );
}

function buildStillQuarterSetpiece(ctx: SetpieceCtx): void {
  const cx = 0;
  const cz = 32;
  const y0 = ctx.terrain(cx, cz);
  const g = new THREE.Group();
  g.position.set(cx, y0, cz);
  ctx.root.add(g);

  const stone = setMat(0xc4c4c8);
  const pale = setMat(0xe6e2d6);
  const dark = setMat(0x6e707c);
  const gold = setMat(0xf2cc78, 0x8a5c18, 0.45);
  const teal = setMat(0x3fa7a2, 0x164a48, 0.35);

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.9, 0.22, 12), stone);
  plaza.position.y = 0.11;
  plaza.receiveShadow = true;
  g.add(plaza);
  const inlay = new THREE.Mesh(new THREE.RingGeometry(6.4, 7.0, 16), gold);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.235;
  g.add(inlay);
  const spoke = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.25, 12), teal);
  spoke.rotation.x = -Math.PI / 2;
  spoke.position.y = 0.24;
  g.add(spoke);

  // Four-step obelisk with glowing record glyphs.
  addBlock(g, dark, 3.8, 0.45, 3.8, 0, 0.45, 0);
  addBlock(g, pale, 3.0, 0.5, 3.0, 0, 0.92, 0);
  addBlock(g, stone, 2.2, 0.45, 2.2, 0, 1.4, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 8.2, 4), pale);
  shaft.position.y = 5.72;
  shaft.rotation.y = Math.PI / 4;
  shaft.castShadow = true;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.2, 4), gold);
  tip.position.y = 10.42;
  tip.rotation.y = Math.PI / 4;
  tip.castShadow = true;
  g.add(tip);
  for (const side of [-1, 1]) {
    addBlock(g, teal, 0.09, 2.6, 0.36, side * 0.66, 5.6, 0);
    addBlock(g, teal, 0.36, 2.6, 0.09, 0, 5.6, side * 0.66);
  }

  // Ring of pillars. The +z gap faces the road from the spawn.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 8.2;
    const pz = Math.sin(a) * 8.2;
    if (i === 2) continue; // entrance gap
    const broken = i === 5;
    const h = broken ? 1.8 : 3.9;
    addBlock(g, dark, 1.25, 0.3, 1.25, px, 0.37, pz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, h, 6), stone);
    col.position.set(px, 0.52 + h / 2, pz);
    col.castShadow = true;
    g.add(col);
    if (broken) {
      const fallen = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.85), stone);
      fallen.position.set(px + 1.4, 0.5, pz + 0.4);
      fallen.rotation.y = 0.7;
      fallen.castShadow = true;
      g.add(fallen);
    } else {
      addBlock(g, pale, 1.15, 0.32, 1.15, px, 0.52 + h + 0.16, pz);
      addBlock(g, teal, 0.5, 0.65, 0.06, px, 0.52 + h + 0.65, pz + 0.42);
    }
    ctx.obstacles.push({ x: cx + px, z: cz + pz, r: 0.55 });
  }

  // Two record braziers at the entrance.
  for (const side of [-1, 1]) {
    const bx = side * 4.7;
    const bz = 6.3;
    addBlock(g, dark, 1.1, 0.95, 1.1, bx, 0.7, bz);
    addBlock(g, gold, 0.95, 0.22, 0.95, bx, 1.28, bz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 4), teal);
    flame.position.set(bx, 1.85, bz);
    g.add(flame);
    const light = new THREE.PointLight(0x7fe0d0, 7, 13, 1.8);
    light.position.set(bx, 2.1, bz);
    g.add(light);
    ctx.obstacles.push({ x: cx + bx, z: cz + bz, r: 0.7 });
  }
  ctx.obstacles.push({ x: cx, z: cz, r: 2.3 });
}

function buildCanopySetpiece(ctx: SetpieceCtx): void {
  const { root, terrain, obstacles } = ctx;

  // --- stepped temple on the rise above the pool ---
  const tx = -42;
  const tz = -23;
  const temple = new THREE.Group();
  temple.position.set(tx, terrain(tx, tz), tz);
  root.add(temple);
  const goldStone = setMat(0xd8b36a);
  const templeStone = setMat(0xb9a57a);
  const moss = setMat(0x6b8f5a);
  const templeGold = setMat(0xf2c96c, 0x8a5c18, 0.55);
  const shadow = setMat(0x1c2420, 0x000000, 0);

  addBlock(temple, moss, 10.6, 0.5, 10.6, 0, 0.25, 0);
  addBlock(temple, templeStone, 9.6, 1.2, 9.6, 0, 0.8, 0);
  addBlock(temple, goldStone, 7.4, 1.2, 7.4, 0, 2.0, 0);
  addBlock(temple, templeStone, 5.2, 1.2, 5.2, 0, 3.2, 0);
  addBlock(temple, goldStone, 2.9, 0.8, 2.9, 0, 4.2, 0);
  addBlock(temple, moss, 10.9, 0.22, 1.0, 0, 1.48, 4.95);
  addBlock(temple, moss, 8.6, 0.22, 0.9, 0, 2.7, 4.05);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.2, 4), templeGold);
  roof.position.y = 5.7;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  temple.add(roof);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.38), templeGold);
  finial.position.y = 7.15;
  temple.add(finial);

  addBlock(temple, shadow, 1.9, 2.7, 0.3, 0, 1.95, 4.86);
  for (const side of [-1, 1]) {
    addBlock(temple, goldStone, 0.95, 0.36, 0.95, side * 2.7, 1.58, 4.55);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 3.6, 6), goldStone);
    col.position.set(side * 2.7, 3.56, 4.55);
    col.castShadow = true;
    temple.add(col);
    addBlock(temple, templeGold, 0.9, 0.34, 0.9, side * 2.7, 5.53, 4.55);
    addBlock(temple, templeGold, 0.86, 0.24, 0.86, side * 2.7, 1.28, -4.9);
    addBlock(temple, templeGold, 0.86, 0.24, 0.86, side * 2.7, 2.48, -3.9);
  }
  // Hanging vines on the lower steps.
  for (const [vx, vz, vh] of [[-4.7, 4.7, 1.5], [4.7, 4.4, 1.1], [-4.4, -4.8, 1.8], [4.9, -4.5, 1.3]] as const) {
    addBlock(temple, moss, 0.45, vh, 0.18, vx, 1.1 - vh / 2, vz);
  }
  obstacles.push({ x: tx, z: tz, r: 3.2 }, { x: tx - 3.8, z: tz, r: 2.2 }, { x: tx + 3.8, z: tz, r: 2.2 });

  // --- waterfall cliff behind the existing crystal pool ---
  const poolX = -52;
  const poolZ = -8;
  const waterY = terrain(poolX, poolZ) + 0.55;
  const cliff = new THREE.Group();
  cliff.position.set(poolX, 0, -19.4);
  root.add(cliff);
  const cliffDark = setMat(0x4f6458);
  const cliffMid = setMat(0x708b74);
  const cliffLit = setMat(0x93a888);
  const capMoss = setMat(0x5f9a55);
  const columns: Array<[number, number, number, THREE.Material]> = [
    [-5.4, 2.8, 7.0, cliffDark],
    [-2.7, 3.0, 9.0, cliffMid],
    [0, 3.2, 10.8, cliffDark],
    [2.7, 3.0, 8.8, cliffMid],
    [5.4, 2.8, 7.2, cliffLit],
  ];
  for (const [x, w, h, mat] of columns) {
    const base = terrain(poolX + x, -19.4) - 0.4;
    addBlock(cliff, mat, w, h, 3.6, x, base + h / 2, 0);
    addBlock(cliff, capMoss, w + 0.2, 0.55, 3.8, x, base + h + 0.27, 0);
  }
  // Extra boulders on the cliff shoulders.
  for (const [bx, bz, bs] of [[-6.8, 1.6, 1.5], [6.6, 1.3, 1.3], [-3.8, 2.0, 1.0], [4.2, 2.1, 1.1]] as const) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(bs, 0), cliffDark);
    b.position.set(bx, terrain(poolX + bx, -19.4 + bz) + bs * 0.35, bz);
    b.castShadow = true;
    cliff.add(b);
  }

  const fallTex = pixelWaterfallTexture();
  const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
  const fallBottom = waterY - 0.05;
  const fallHeight = 8.8;
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.7, fallHeight), fallMat);
  fall.position.set(poolX, fallBottom + fallHeight / 2, -17.5);
  root.add(fall);
  ctx.animate.push((t) => {
    fallTex.offset.y = -((t * 0.9) % 1);
  });
  const foam = new THREE.Mesh(new THREE.CircleGeometry(2.1, 12), new THREE.MeshBasicMaterial({ color: 0xe8fbf4, transparent: true, opacity: 0.8, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(poolX, waterY + 0.04, -15.6);
  foam.scale.set(1.2, 0.6, 1);
  root.add(foam);
  ctx.animate.push((t) => {
    const s = 1 + Math.sin(t * 3.2) * 0.08;
    foam.scale.set(1.2 * s, 0.6 * s, 1);
  });
  obstacles.push({ x: poolX - 5.2, z: -19.4, r: 2.3 }, { x: poolX, z: -19.4, r: 2.6 }, { x: poolX + 5.2, z: -19.4, r: 2.3 });
}

function buildMesaSetpiece(ctx: SetpieceCtx): void {
  const root = ctx.root;
  const cx = 64;
  const cz = -26;
  const y0 = ctx.terrain(cx, cz);
  const g = new THREE.Group();
  g.position.set(cx, y0, cz);
  ctx.root.add(g);

  const obsidian = setMat(0x2e2444);
  const violet = setMat(0x5d3b8c);
  const violetLit = setMat(0x8a5cc9);
  const gold = setMat(0xf2c96c, 0x8a5c18, 0.4);
  const portalGlow = new THREE.MeshBasicMaterial({ color: 0xb07cff });
  const portalCore = new THREE.MeshBasicMaterial({ color: 0xf0d4ff });

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.2, 0.26, 12), obsidian);
  platform.position.y = 0.13;
  platform.receiveShadow = true;
  g.add(platform);
  const inlay = new THREE.Mesh(new THREE.RingGeometry(4.7, 5.25, 20), violetLit);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.28;
  g.add(inlay);
  addBlock(g, obsidian, 5.8, 0.16, 1.6, 0, 0.07, 8.4);
  addBlock(g, violet, 4.8, 0.16, 1.4, 0, 0.15, 7.4);

  // The portal gate faces the camp (+z).
  const pz = -3.9;
  for (const side of [-1, 1]) {
    addBlock(g, obsidian, 2.0, 0.7, 2.0, side * 3.3, 0.62, pz);
    addBlock(g, violet, 1.25, 5.7, 1.25, side * 3.3, 3.62, pz);
    addBlock(g, gold, 0.32, 4.6, 0.16, side * 3.3, 3.8, pz + 0.68);
    addBlock(g, obsidian, 1.9, 0.55, 1.9, side * 3.3, 6.75, pz);
  }
  addBlock(g, obsidian, 8.4, 1.15, 1.6, 0, 7.6, pz);
  addBlock(g, violetLit, 3.0, 0.3, 1.7, 0, 7.3, pz + 0.05);
  for (const sx of [-2.2, -0.7, 0.7, 2.2]) addBlock(g, gold, 0.3, 0.4, 1.5, sx, 8.35, pz);

  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.65, 16), portalGlow);
  disc.position.set(0, 4.05, pz - 0.05);
  g.add(disc);
  const core = new THREE.Mesh(new THREE.CircleGeometry(1.6, 12), portalCore);
  core.position.set(0, 4.05, pz + 0.02);
  g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.86, 0.17, 6, 20), gold);
  ring.position.set(0, 4.05, pz + 0.15);
  g.add(ring);
  const key = new THREE.Mesh(new THREE.OctahedronGeometry(0.62), portalGlow);
  key.position.set(0, 8.95, pz);
  g.add(key);
  const purpleLight = new THREE.PointLight(0xa46cff, 17, 26, 1.8);
  purpleLight.position.set(0, 4.3, pz + 1.4);
  g.add(purpleLight);
  ctx.animate.push((t) => {
    const pulse = 1 + Math.sin(t * 2.2) * 0.07;
    core.scale.set(pulse, pulse, 1);
    ring.rotation.z = t * 0.25;
    key.rotation.y = t * 0.8;
    key.position.y = 8.95 + Math.sin(t * 1.7) * 0.18;
    purpleLight.intensity = 17 + Math.sin(t * 2.6) * 3;
  });
  ctx.obstacles.push(
    { x: cx - 3.3, z: cz + pz, r: 1.3 },
    { x: cx + 3.3, z: cz + pz, r: 1.3 },
    { x: cx, z: cz + pz, r: 2.1 }
  );

  // Floating isles around the citadel, each with a violet crystal.
  const isles: Array<[number, number, number, number, number]> = [
    [-9, 10.5, -8, 2.4, 0.4],
    [8.5, 12, -9, 2.1, 1.3],
    [0.5, 14, -15, 2.8, 2.2],
    [-7.5, 9, 1.5, 1.7, 3.0],
    [9.5, 9.5, -1, 1.6, 4.1],
    [3.5, 15.5, -22, 2.0, 5.3],
  ];
  for (const [dx, dy, dz, scale, phase] of isles) {
    const isle = new THREE.Group();
    isle.position.set(cx + dx, y0 + dy, cz + dz);
    root.add(isle);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 0), phase % 2 === 0 ? obsidian : violet);
    rock.scale.set(1.3, 0.72, 1.1);
    rock.rotation.y = phase;
    isle.add(rock);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(scale * 0.82, scale * 0.7, 0.28, 6), violetLit);
    cap.position.y = scale * 0.7;
    isle.add(cap);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(scale * 0.36), portalGlow);
    crystal.position.y = scale * 0.7 + scale * 0.55;
    crystal.scale.y = 1.6;
    isle.add(crystal);
    const baseY = isle.position.y;
    ctx.animate.push((t) => {
      isle.position.y = baseY + Math.sin(t * 0.6 + phase) * 0.35;
      crystal.rotation.y = t * 0.8 + phase;
    });
  }
}

function buildCoastSetpiece(ctx: SetpieceCtx): void {
  const { root, terrain, obstacles } = ctx;
  const wood = setMat(0x9a6a3e);
  const woodDark = setMat(0x5a3a24);
  const plank = setMat(0xc08a52);
  const stone = setMat(0xd8d2b8);
  const moss = setMat(0x4f9a8a);
  const white = setMat(0xf4ecd8);
  const red = setMat(0xc4553f);
  const teal = setMat(0x3f8f96);
  const glow = setMat(0xffe08a, 0xffc050, 1.7);

  // --- harbor pier ---
  const pierX = -19;
  const deckY = 0.62;
  for (let i = 0; i < 9; i++) {
    const z = -1.8 + i * 1.75;
    addBlock(root, i % 2 === 0 ? plank : wood, 3.7, 0.18, 1.55, pierX, deckY - 0.09, z);
  }
  for (const z of [-1.8, 3.45, 8.7, 12.2]) {
    for (const side of [-1, 1]) {
      const top = deckY + 0.65;
      const bottom = -1.1;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, top - bottom, 5), woodDark);
      post.position.set(pierX + side * 1.65, (top + bottom) / 2, z);
      post.castShadow = true;
      root.add(post);
    }
  }
  addBlock(root, wood, 0.9, 0.8, 0.9, pierX - 1.1, deckY + 0.4, 6.9, 0.2);
  addBlock(root, woodDark, 0.8, 0.7, 0.8, pierX + 1.05, deckY + 0.35, 2.9, -0.3);

  // --- lighthouse on the rise above the pier ---
  const lx = -25;
  const lz = -9;
  const lh = new THREE.Group();
  lh.position.set(lx, terrain(lx, lz), lz);
  root.add(lh);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.5, 1.5, 8), stone);
  base.position.y = 0.75;
  base.castShadow = true;
  base.receiveShadow = true;
  lh.add(base);
  const towerParts: Array<[number, number, number, THREE.Material]> = [
    [1.9, 1.45, 3.2, white],
    [1.52, 1.42, 1.0, red],
    [1.42, 1.2, 3.0, white],
    [1.23, 1.16, 0.85, red],
    [1.16, 1.05, 1.15, white],
  ];
  let ty = 1.5;
  for (const [bottomR, topR, h, mat] of towerParts) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(topR, bottomR, h, 8), mat);
    seg.position.y = ty + h / 2;
    seg.castShadow = true;
    seg.receiveShadow = true;
    lh.add(seg);
    ty += h;
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.28, 8), woodDark);
  gallery.position.y = ty + 0.14;
  gallery.castShadow = true;
  lh.add(gallery);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.65, 8), glow);
  lamp.position.y = ty + 1.1;
  lh.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.7, 8), teal);
  roof.position.y = ty + 2.78;
  roof.castShadow = true;
  lh.add(roof);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.8, 5), setMat(0xf2c96c, 0x8a5c18, 0.5));
  finial.position.y = ty + 3.95;
  lh.add(finial);
  const lampLight = new THREE.PointLight(0xffd58a, 16, 28, 1.7);
  lampLight.position.y = ty + 1.15;
  lh.add(lampLight);
  ctx.animate.push((t) => {
    lampLight.intensity = 16 + Math.sin(t * 1.8) * 4;
  });
  obstacles.push({ x: lx, z: lz, r: 3.1 });

  // --- small sail boat by the pier ---
  const boat = new THREE.Group();
  boat.position.set(-12.4, -0.05, 10.2);
  boat.rotation.y = 0.22;
  root.add(boat);
  addBlock(boat, woodDark, 4.4, 0.85, 1.55, 0, 0.3, 0);
  addBlock(boat, wood, 3.8, 0.18, 1.25, 0, 0.8, 0);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.8, 4), woodDark);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(3.0, 0.36, 0);
  boat.add(bow);
  addBlock(boat, woodDark, 0.9, 0.7, 1.1, -2.55, 0.42, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 5), woodDark);
  mast.position.set(0.2, 3.0, 0);
  boat.add(mast);
  addBlock(boat, woodDark, 2.6, 0.1, 0.1, 0.2, 4.15, 0);
  addBlock(boat, white, 2.2, 2.3, 0.07, 0.2, 2.95, 0);
  addBlock(boat, red, 2.2, 0.3, 0.09, 0.2, 3.55, 0);
  ctx.animate.push((t) => {
    boat.position.y = -0.05 + Math.sin(t * 0.9) * 0.08;
    boat.rotation.z = Math.sin(t * 0.7) * 0.03;
  });

  // --- sea arch standing in the shallows ---
  const arch = new THREE.Group();
  arch.position.set(22, 0, 8);
  root.add(arch);
  for (const side of [-1, 1]) {
    addBlock(arch, stone, 1.5, 1.0, 1.5, side * 2.9, -0.4, 0);
    addBlock(arch, moss, 1.4, 0.45, 1.4, side * 2.9, 0.35, 0);
    addBlock(arch, stone, 1.25, 4.4, 1.25, side * 2.9, 2.75, 0);
    addBlock(arch, moss, 1.45, 0.36, 1.45, side * 2.9, 4.95, 0);
  }
  const arcMat = setMat(0xcfd2be, 0x000000, 0, { side: THREE.DoubleSide });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.62, 6, 16, Math.PI), arcMat);
  arc.position.set(0, 5.1, 0);
  arc.castShadow = true;
  arch.add(arc);
  addBlock(arch, setMat(0xf2c96c, 0x8a5c18, 0.4), 0.7, 0.6, 0.5, 0, 8.15, 0);
  addBlock(arch, stone, 1.6, 0.6, 1.4, -4.6, -0.2, 1.0, 0.6);
  addBlock(arch, stone, 1.2, 0.5, 1.2, 4.4, -0.25, 1.4, -0.4);
  obstacles.push({ x: 19.1, z: 8, r: 1.0 }, { x: 24.9, z: 8, r: 1.0 });

  // --- old wreck on the high sand near the spawn ---
  const wx = -14;
  const wz = -63;
  const wreck = new THREE.Group();
  wreck.position.set(wx, terrain(wx, wz), wz);
  wreck.rotation.y = 0.5;
  root.add(wreck);
  const hull = addBlock(wreck, woodDark, 5.2, 1.0, 1.9, 0, 0.65, 0);
  hull.rotation.z = 0.28;
  addBlock(wreck, wood, 4.0, 0.2, 1.35, -0.3, 1.14, 0, 0).rotation.z = 0.28;
  for (const x of [-1.6, -0.4, 0.9, 2.0]) {
    addBlock(wreck, wood, 0.22, 1.35, 2.0, x, 0.95, 0).rotation.z = 0.28;
  }
  const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 4.4, 5), woodDark);
  brokenMast.position.set(-0.8, 2.3, 0);
  brokenMast.rotation.z = 0.95;
  brokenMast.castShadow = true;
  wreck.add(brokenMast);
  const rag = addBlock(wreck, setMat(0xd8ccb0), 1.9, 1.25, 0.07, -2.5, 2.25, 0.15);
  rag.rotation.z = 0.45;
  obstacles.push({ x: wx, z: wz, r: 2.2 });
}

/** Scatter helpers keep rocks, trees and grass out of the landmark footprints. */
function inSetpieceFootprint(regionId: RegionId, x: number, z: number): boolean {
  if (regionId === 'emerald_canopy') {
    return Math.hypot(x + 42, z + 23) < 9.5 || Math.hypot(x + 52, z + 19.4) < 7 || Math.hypot(x + 52, z + 8) < 9.5;
  }
  if (regionId === 'split_mesa') return Math.hypot(x - 64, z + 26) < 10;
  if (regionId === 'tideglass_coast') {
    return (
      (x > -22.5 && x < -15.5 && z > -4 && z < 14.8) ||
      Math.hypot(x + 25, z + 9) < 7 ||
      Math.hypot(x - 22, z - 8) < 7 ||
      Math.hypot(x + 14, z + 63) < 7 ||
      Math.hypot(x + 12.4, z - 10.2) < 6
    );
  }
  if (regionId === 'still_quarter') return Math.hypot(x, z - 32) < 10.8;
  return false;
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
  sun.shadow.radius = 2;
  root.add(sun);
  root.add(sun.target);

  const ambient = new THREE.AmbientLight(0x9a8f85, 0.55);
  root.add(ambient);
  scene.backgroundIntensity = 1;

  // Cool fill from behind the camera keeps characters readable on dark ground.
  const fill = new THREE.DirectionalLight(0xa9c8ff, 0.95);
  fill.position.set(-34, 24, 42);
  root.add(fill);
  // Warm rim light lifts character silhouettes against the dusty ground.
  const rim = new THREE.DirectionalLight(0xffd8a8, 0.45);
  rim.position.set(24, 18, -40);
  root.add(rim);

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
    const volcanicPatch = Math.max(0, fbm(x * 0.015 + 20, z * 0.015 - 10) - 0.58);
    c.lerp(new THREE.Color(0x3a342c), volcanicPatch * 0.7);
    const fissurePatch = Math.max(0, 1 - Math.abs(noise(x * 0.09 + 4, z * 0.09 - 7) - 0.5) * 4);
    c.lerp(new THREE.Color(0x2a2420), fissurePatch * 0.35);
    const oasis = Math.exp(-((x - OASIS.x) ** 2 + (z - OASIS.z) ** 2) / (2 * 12 * 12));
    c.lerp(grassTint, oasis * 0.2);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, metalness: 0, map: quality.terrainTextures ? pixelSand(18, 18) : null });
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
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: quality.terrainTextures ? pixelStone(4, 4) : null });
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
    if (Math.hypot(x - 32, z + 30) < 8) continue;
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
  const ruinMat = new THREE.MeshStandardMaterial({ color: 0x8d7f66, roughness: 0.92, map: quality.terrainTextures ? pixelStone(3, 3) : null });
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

  // --- volcanic spires ---
  const spireMat = new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 8; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const r = 26 + hash(i, 2) * 52;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r + 4) continue;
    const h = 1.6 + hash(i, 3) * 3.4;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, h, 5), spireMat);
    spire.position.set(x, terrainHeight(x, z) + h / 2, z);
    spire.rotation.y = hash(i, 4) * Math.PI;
    spire.castShadow = true;
    spire.receiveShadow = true;
    root.add(spire);
  }

  // --- dry scrub bushes ---
  const bushGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x7a6a4a, roughness: 1, flatShading: true });
  const bushCount = quality.bushes;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  const brng = makeRng(777);
  let bplaced = 0;
  for (let i = 0; i < bushCount; i++) {
    const a = brng() * Math.PI * 2;
    const r = 12 + brng() * 62;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r + 2) continue;
    const s = 0.4 + brng() * 0.9;
    dummy.position.set(x, terrainHeight(x, z) + s * 0.3, z);
    dummy.rotation.set(0, brng() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.7 + brng() * 0.5), s);
    dummy.updateMatrix();
    bushes.setMatrixAt(bplaced, dummy.matrix);
    bplaced++;
  }
  bushes.count = bplaced;
  bushes.instanceMatrix.needsUpdate = true;
  root.add(bushes);

  // --- more ruins: broken walls ---
  const wallMat = ruinMat;
  const wallSpots: Array<[number, number, number, number]> = [
    [22, -22, 6, -0.3],
    [-18, 28, 4.5, 0.6],
    [38, 12, 5, 0.1],
  ];
  wallSpots.forEach(([x, z, w, rot]) => {
    const h = terrainHeight(x, z);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, 0.5), wallMat);
    wall.position.set(x, h + 0.8, z);
    wall.rotation.y = rot;
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);
    obstacles.push({ x, z, r: w * 0.5 });
  });

  // --- sand paths ---
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc9a876, roughness: 1, map: quality.terrainTextures ? pixelSand(6, 6) : null });
  const makePath = (pts: Array<[number, number]>, width: number) => {
    const vertices: number[] = [];
    const indices: number[] = [];
    const left: number[][] = [];
    const right: number[][] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[1] - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      const lx = x + nx * (width / 2);
      const lz = z + nz * (width / 2);
      const rx = x - nx * (width / 2);
      const rz = z - nz * (width / 2);
      left.push([lx, terrainHeight(lx, lz) + 0.08, lz]);
      right.push([rx, terrainHeight(rx, rz) + 0.08, rz]);
    }
    for (let i = 0; i < left.length; i++) {
      vertices.push(...left[i], ...right[i]);
    }
    for (let i = 0; i < left.length - 1; i++) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, pathMat);
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  makePath([[0, -6], [0, 17]], 1.6);
  makePath([[0, 1], [-12, 1]], 1.4);

  // --- Sun-Split Arch ruins (map landmark) ---
  const setpieceAnimate: Array<(t: number) => void> = [];
  buildAshArchSetpiece({ root, terrain: terrainHeight, obstacles, animate: setpieceAnimate });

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

  // --- cacti for desert flavour ---
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x6b8a4a, roughness: 0.9, flatShading: true });
  const cactusSpots: Array<[number, number]> = [
    [34, -12], [-28, 24], [52, 38], [-46, -30], [12, -44],
  ];
  cactusSpots.forEach(([x, z], i) => {
    const h = terrainHeight(x, z);
    const cactus = new THREE.Group();
    cactus.position.set(x, h, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.6 + (i % 3) * 0.3, 6), cactusMat);
    stem.position.y = 0.8 + (i % 3) * 0.15;
    stem.castShadow = true;
    cactus.add(stem);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 5), cactusMat);
    arm.position.set(0.32, 1.0, 0);
    arm.rotation.z = -0.6;
    arm.castShadow = true;
    cactus.add(arm);
    root.add(cactus);
    obstacles.push({ x, z, r: 0.35 });
  });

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
      terrainMat.map = q.terrainTextures ? pixelSand(18, 18) : null;
      terrainMat.needsUpdate = true;
      palms.forEach((p) => {
        p.proxy.visible = false;
        if (!q.palmDetail) {
          p.detail.visible = false;
          p.proxy.visible = true;
        }
      });
    },
    update(t: number, camera: THREE.Camera) {
      setpieceAnimate.forEach((fn) => fn(t));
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
      if (terrainMat.map) {
        terrainMat.map.offset.x += dt * 0.006;
        terrainMat.map.offset.y += dt * 0.004;
      }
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
        // Shoreline falls toward -z so the sea plane meets the sand.
        const slope = -z * 0.08;
        const dunes = fbm(x * 0.025 + 7, z * 0.025 + 2) * 2.5;
        return Math.max(-0.5, slope + dunes - 1.2);
      },    },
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

  // Cool fill from behind the camera keeps characters readable on any ground.
  const fill = new THREE.DirectionalLight(0xa9c8ff, regionId.startsWith('interior_') || regionId.includes('dungeon') ? 1.1 : 0.85);
  fill.position.set(-30, 24, 40);
  root.add(fill);

  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 2;

  const terrainFn = (x: number, z: number) => P.terrain(x, z);
  // The harbor pier is a walkable deck: stand on it even where the sand dips
  // below the sea. The terrain mesh stays unchanged under the planks.
  const walkTerrainFn = (x: number, z: number) => {
    const h = terrainFn(x, z);
    if (regionId === 'tideglass_coast' && x > -20.95 && x < -17.05 && z > -2.8 && z < 13.0) {
      return Math.max(h, 0.60);
    }
    return h;
  };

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
    const detailNoise = noise(x * 0.35 + 40, z * 0.35 - 20);
    c.copy(c2).lerp(c0, Math.min(1, 0.35 + m * 0.9));
    c.lerp(c1, Math.max(0, (h) / 6) * 0.5);
    c.lerp(c3, 0.1);
    // Fine speckle so the ground does not read as one flat wash.
    const speck = 0.9 + detailNoise * 0.2;
    // Height bands: rock on high ground, pale sand at the water line.
    if (regionId === 'split_mesa') {
      const band = 0.5 + 0.5 * Math.sin(h * 2.4 + m * 2);
      c.lerp(new THREE.Color(0x8a5a3a), band * 0.35);
    } else if (regionId === 'tideglass_coast' && h < 0.15) {
      c.lerp(new THREE.Color(0xf2e8c8), 0.55);
    } else if (regionId === 'emerald_canopy') {
      c.lerp(new THREE.Color(0x5a8a4a), detailNoise * 0.3);
    }
    colors[i * 3] = c.r * speck; colors[i * 3 + 1] = c.g * speck; colors[i * 3 + 2] = c.b * speck;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainTex = regionId === 'emerald_canopy'
    ? pixelGrass(16, 16)
    : regionId === 'tideglass_coast'
    ? pixelSand(14, 14)
    : regionId.startsWith('interior_') || regionId.includes('dungeon')
    ? pixelStone(8, 8)
    : regionId === 'still_quarter'
    ? pixelStone(10, 10)
    : pixelSand(12, 12);
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, map: quality.terrainTextures ? terrainTex : null });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // water
  let water: THREE.Mesh;
  let genericWater: { material: THREE.ShaderMaterial; uniforms: WaterUniforms } | null = null;
  if (P.water) {
    const waterLevel = (regionId === 'tideglass_coast') ? -0.2 : 0.6;
    if (regionId === 'tideglass_coast') {
      genericWater = makeWaterMaterial(0x0d4a6b, 0x3a9fd8, 0x9fd4f0, 0xd8ecf8);
      water = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.95, size * 0.65, 24, 16), genericWater.material);
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, waterLevel, -size * 0.18);
    } else {
      // canopy pools: one pool disc near the spawn area
      genericWater = makeWaterMaterial(0x0d3a2e, 0x2e8a6a, 0x9fc8a8, 0xd8ecd8);
      water = new THREE.Mesh(new THREE.CircleGeometry(9, 28), genericWater.material);
      water.rotation.x = -Math.PI / 2;
      water.position.set(-52, terrainFn(-52, -8) + 0.55, -8);
    }
    root.add(water);
  } else {
    water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  }

  // rocks
  const rockGeo = makeRockGeometry();
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, map: quality.terrainTextures ? pixelStone(2, 2) : null });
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
    if (inSetpieceFootprint(regionId, x, z)) continue;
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
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x3f7a4a, roughness: 0.85, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x5a9a58, roughness: 0.85, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x2e6b3e, roughness: 0.85, flatShading: true }),
    ];
    const makeTree = (x: number, z: number, s: number) => {
      const h = terrainFn(x, z);
      const tree = new THREE.Group();
      tree.position.set(x, h, z);
      const trunkH = 3 + rng() * 2;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, trunkH, 7), trunkMat);
      trunk.position.y = trunkH / 2;
      trunk.castShadow = true;
      tree.add(trunk);
      // Root flare.
      const roots = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 0.5, 7), trunkMat);
      roots.position.y = 0.22;
      tree.add(roots);
      const leafMat = leafMats[Math.floor(rng() * leafMats.length)];
      const layers = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < layers; i++) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry((1.7 - i * 0.35) * (0.8 + rng() * 0.4), 2.6, 8), leafMat);
        crown.position.y = trunkH + 1.1 + i * 1.3;
        crown.castShadow = true;
        tree.add(crown);
      }
      // Side branch blobs for an uneven silhouette.
      for (let i = 0; i < 2; i++) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(0.7 + rng() * 0.5, 7, 6), leafMat);
        const a = rng() * Math.PI * 2;
        blob.position.set(Math.cos(a) * 1.1, trunkH + 0.8 + rng(), Math.sin(a) * 1.1);
        blob.scale.y = 0.75;
        blob.castShadow = true;
        tree.add(blob);
      }
      tree.scale.setScalar(s);
      tree.rotation.y = rng() * Math.PI * 2;
      root.add(tree);
    };
    for (let i = 0; i < quality.trees; i++) {
      const a = rng() * Math.PI * 2;
      const r = 12 + rng() * 48;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (inSetpieceFootprint(regionId, x, z)) continue;
      makeTree(x, z, 0.85 + rng() * 0.5);
      obstacles.push({ x, z, r: 0.6 });
    }
    // The Heart Tree landmark: one large layered tree at (-60, 18).
    makeTree(-60, 18, 1.9);
    obstacles.push({ x: -60, z: 18, r: 1.1 });
  }

  // mesas for split mesa
  if (regionId === 'split_mesa') {
    const mesaMats = [
      new THREE.MeshStandardMaterial({ color: 0x9a6a4a, roughness: 1, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0xb07a55, roughness: 1, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x7a4a32, roughness: 1, flatShading: true }),
    ];
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const r = 15 + rng() * 40;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = terrainFn(x, z);
      const s = 4 + rng() * 6;
      // Layered butte: stacked slabs, alternating shades, narrower top.
      const mesa = new THREE.Group();
      mesa.position.set(x, h, z);
      mesa.rotation.y = rng() * Math.PI;
      const layers = 3 + Math.floor(rng() * 2);
      let ly = 0;
      for (let li = 0; li < layers; li++) {
        const lh = s * (0.28 + rng() * 0.15);
        const lw = s * (1 - li * 0.13) * (0.9 + rng() * 0.25);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, lw * (0.75 + rng() * 0.3)), mesaMats[(li + i) % mesaMats.length]);
        slab.position.set((rng() - 0.5) * s * 0.15, ly + lh / 2, (rng() - 0.5) * s * 0.15);
        slab.castShadow = true; slab.receiveShadow = true;
        mesa.add(slab);
        ly += lh;
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(s * 0.55, s * 0.18, s * 0.5), mesaMats[1]);
      cap.position.y = ly + s * 0.09;
      cap.castShadow = true; cap.receiveShadow = true;
      mesa.add(cap);
      root.add(mesa);
      obstacles.push({ x, z, r: s * 0.5 });
    }
    // Fallen slabs around the crack landmark.
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2;
      const rr = 3 + rng() * 6;
      const x = 50 + Math.cos(a) * rr;
      const z = 14 + Math.sin(a) * rr;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2 + rng() * 1.6, 0.5 + rng() * 0.6, 0.9 + rng()), mesaMats[Math.floor(rng() * 3)]);
      slab.position.set(x, terrainFn(x, z) + 0.3, z);
      slab.rotation.set(rng() * 0.4, rng() * Math.PI, rng() * 0.3);
      slab.castShadow = true; slab.receiveShadow = true;
      root.add(slab);
      if (rng() > 0.5) obstacles.push({ x, z, r: 0.9 });
    }
  }

  // coast: driftwood and shells
  if (regionId === 'tideglass_coast') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6a5a3a, roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const x = (rng() - 0.5) * 80;
      const z = (rng() - 0.5) * 80;
      if (inSetpieceFootprint(regionId, x, z)) continue;
      const h = terrainFn(x, z);
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2 + rng() * 2, 6), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(x, h + 0.2, z);
      log.castShadow = true;
      root.add(log);
    }
    // Glass shards: flat sparkling stones along the shore.
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8e8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true, emissive: 0x11303a });
    for (let i = 0; i < 26; i++) {
      const x = (rng() - 0.5) * 90;
      const z = (rng() - 0.5) * 90;
      if (inSetpieceFootprint(regionId, x, z)) continue;
      const h = terrainFn(x, z);
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.25 + rng() * 0.3, 0.35 + rng() * 0.4, 4), glassMat);
      shard.position.set(x, h + 0.12, z);
      shard.rotation.set(rng() - 0.5, rng() * Math.PI, rng() - 0.5);
      root.add(shard);
    }
    // Tide pools near the shore spikes.
    const pool = makeWaterMaterial(0x0d3a4a, 0x2a7a8a, 0x9fc8d8, 0xd8ecf0);
    genericWater = genericWater ?? pool;
    const poolMesh = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), genericWater.material);
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.set(-45, terrainFn(-45, -40) + 0.35, -40);
    root.add(poolMesh);
  }

  // still quarter: stone pillars
  if (regionId === 'still_quarter') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a9aa2, roughness: 0.95 });
    for (let i = 0; i < 14; i++) {
      const x = (rng() - 0.5) * 60;
      const z = (rng() - 0.5) * 60;
      if (inSetpieceFootprint(regionId, x, z)) continue;
      const h = terrainFn(x, z);
      const pillar = new THREE.Group();
      pillar.position.set(x, h, z);
      pillar.rotation.y = rng() * Math.PI;
      const ph = 2 + rng() * 2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), stoneMat);
      base.position.y = 0.2; base.castShadow = true; base.receiveShadow = true;
      pillar.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, ph, 8), stoneMat);
      shaft.position.y = 0.4 + ph / 2; shaft.castShadow = true;
      pillar.add(shaft);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), stoneMat);
      cap.position.y = 0.4 + ph + 0.17; cap.castShadow = true;
      pillar.add(cap);
      // Some pillars are broken short.
      if (rng() > 0.6) {
        shaft.scale.y = 0.45;
        shaft.position.y = 0.4 + ph * 0.225;
        cap.visible = false;
      }
      root.add(pillar);
      obstacles.push({ x, z, r: 0.7 });
    }
    // Orderly stone blocks: the Quarter is built in straight lines.
    const blockMat = new THREE.MeshStandardMaterial({ color: 0x8a8a92, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const x = -24 + i * 7;
      const z = -22 - (i % 2) * 4;
      const h = terrainFn(x, z);
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2 + rng(), 1.6), blockMat);
      block.position.set(x, h + 0.6, z);
      block.rotation.y = (rng() - 0.5) * 0.12;
      block.castShadow = true; block.receiveShadow = true;
      root.add(block);
      obstacles.push({ x, z, r: 1.2 });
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
    // Warm torch light so the player stays readable in the dark archive.
    const torch = new THREE.PointLight(0xffc473, 14, 26, 1.4);
    torch.position.set(0, 2.6, 0);
    root.add(torch);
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

  // Instanced vegetation: grass tufts, leafy bushes and flowers.
  // Counts come from the quality preset; interiors and the vault get none.
  const vegScatter = (regions: string[]) => !isInteriorLike && regions.includes(regionId);
  const dummyVeg = new THREE.Object3D();
  let grassInst: THREE.InstancedMesh | null = null;
  if (vegScatter(['emerald_canopy', 'tideglass_coast', 'split_mesa', 'ash_silt_reach'])) {
    const tuft = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 3), bladeMat);
      blade.position.set((rng() - 0.5) * 0.16, 0.22, (rng() - 0.5) * 0.16);
      blade.rotation.set((rng() - 0.5) * 0.3, rng() * Math.PI, (rng() - 0.5) * 0.3);
      tuft.add(blade);
    }
    // Instancing needs one geometry: merge the three blades manually.
    const parts: THREE.BufferGeometry[] = [];
    tuft.children.forEach((ch) => {
      if (ch instanceof THREE.Mesh) {
        const g = ch.geometry.clone();
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(ch.position.x, ch.position.y, ch.position.z),
          new THREE.Quaternion().setFromEuler(ch.rotation),
          ch.scale.clone(),
        );
        g.applyMatrix4(m);
        parts.push(g.index ? g.toNonIndexed() : g);
      }
    });
    const tuftGeo = mergeParts(parts);
    const isCoast = regionId === 'tideglass_coast';
    const baseColor = isCoast ? new THREE.Color(0xb8a888) : regionId === 'split_mesa' ? new THREE.Color(0x9a8a5a) : new THREE.Color(0x5a9a58);
    grassInst = new THREE.InstancedMesh(tuftGeo, bladeMat, quality.grass);
    const tc = new THREE.Color();
    let gi = 0; let gGuard = 0;
    while (gi < quality.grass && gGuard < quality.grass * 14) {
      gGuard++;
      const x = (rng() - 0.5) * size * 0.85;
      const z = (rng() - 0.5) * size * 0.85;
      if (inSetpieceFootprint(regionId, x, z)) continue;
      const h = terrainFn(x, z);
      if (isCoast && h < -0.1) continue; // keep grass out of the water
      dummyVeg.position.set(x, h, z);
      dummyVeg.rotation.set(0, rng() * Math.PI * 2, 0);
      const s = 0.8 + rng() * 0.9;
      dummyVeg.scale.set(s, s, s);
      dummyVeg.updateMatrix();
      grassInst.setMatrixAt(gi, dummyVeg.matrix);
      tc.copy(baseColor).offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.12);
      grassInst.setColorAt(gi, tc);
      gi++;
    }
    grassInst.count = gi;
    root.add(grassInst);

    // Bushes: two shades of leafy blobs.
    const bushCount = quality.bushes;
    const bushGeo = new THREE.SphereGeometry(0.7, 7, 6);
    const bushMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
    const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    const bushDark = new THREE.Color(regionId === 'emerald_canopy' ? 0x2e6b3e : regionId === 'tideglass_coast' ? 0x7a8a6a : 0x8a7a4a);
    const bushLight = new THREE.Color(regionId === 'emerald_canopy' ? 0x5a9a58 : regionId === 'tideglass_coast' ? 0xa8b898 : 0xa8986a);
    for (let i = 0; i < bushCount; i++) {
      const x = (rng() - 0.5) * size * 0.8;
      const z = (rng() - 0.5) * size * 0.8;
      const h = terrainFn(x, z);
      dummyVeg.position.set(x, h + 0.45, z);
      dummyVeg.rotation.set(0, rng() * Math.PI * 2, 0);
      const s = 0.8 + rng() * 1.1;
      dummyVeg.scale.set(s, s * 0.75, s);
      dummyVeg.updateMatrix();
      bushes.setMatrixAt(i, dummyVeg.matrix);
      bushes.setColorAt(i, bushDark.clone().lerp(bushLight, rng()));
    }
    root.add(bushes);

    // Flowers: little bright heads (canopy and coast only).
    if (regionId === 'emerald_canopy' || regionId === 'tideglass_coast') {
      const flGeo = new THREE.SphereGeometry(0.12, 6, 5);
      const flMat = new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x221108 });
      const flowers = new THREE.InstancedMesh(flGeo, flMat, quality.flowers);
      const palette = [new THREE.Color(0xf2c94c), new THREE.Color(0xf28ab2), new THREE.Color(0xf2f0e0), new THREE.Color(0xd86a4a)];
      for (let i = 0; i < quality.flowers; i++) {
        const x = (rng() - 0.5) * size * 0.8;
        const z = (rng() - 0.5) * size * 0.8;
        const h = terrainFn(x, z);
        dummyVeg.position.set(x, h + 0.3 + rng() * 0.2, z);
        dummyVeg.rotation.set(0, 0, 0);
        const s = 0.8 + rng() * 0.7;
        dummyVeg.scale.set(s, s, s);
        dummyVeg.updateMatrix();
        flowers.setMatrixAt(i, dummyVeg.matrix);
        flowers.setColorAt(i, palette[Math.floor(rng() * palette.length)]);
      }
      root.add(flowers);
    }
  }

  // --- continent landmarks from the map ---
  const setpieceAnimate: Array<(t: number) => void> = [];
  const setpieceCtx: SetpieceCtx = { root, terrain: terrainFn, obstacles, animate: setpieceAnimate };
  if (regionId === 'emerald_canopy') buildCanopySetpiece(setpieceCtx);
  if (regionId === 'split_mesa') buildMesaSetpiece(setpieceCtx);
  if (regionId === 'tideglass_coast') buildCoastSetpiece(setpieceCtx);
  if (regionId === 'still_quarter') buildStillQuarterSetpiece(setpieceCtx);

  // water mesh (handle null)
  if (!water) {
    water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ visible: false }));
  }

  const grass = grassInst ?? new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.3, 3), new THREE.MeshStandardMaterial({ color: P.ground[1] }), 0);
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
    terrainHeight(x: number, z: number) { return walkTerrainFn(x, z); },
    get phase() { return 'day' as DayPhase; },
    setPhase(_p: DayPhase) {},
    applyQuality(q: QualitySettings) {
      scene.fog = new THREE.Fog(P.fog, q.fogNear, q.fogFar);
      sun.castShadow = q.shadows;
      sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      grass.visible = q.grass > 0;
      rocks.count = Math.min(rocks.instanceMatrix.count, q.rocks * 2);
      terrainMat.map = q.terrainTextures ? terrainTex : null;
      terrainMat.needsUpdate = true;
    },
    update(_t: number, _camera: THREE.Camera) {
    setpieceAnimate.forEach((fn) => fn(_t));
    if (genericWater) genericWater.uniforms.uTime.value = _t;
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
