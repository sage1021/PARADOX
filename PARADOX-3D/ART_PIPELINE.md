# PARADOX 3D — Art Pipeline and Asset Management

Date: 11 December 2026. Build: `PARADOX-3D/`.

## 1. Model formats

- Runtime: GLTF/GLB (`.gltf`/`.glb`) via `THREE.GLTFLoader`. FBX and OBJ are
  supported by loaders in `three/examples/jsm/loaders/` but GLTF is the preferred
  runtime format.
- Source (authored): Blender `.blend`, or any DCC export that can round-trip to
  GLTF. Keep source files outside the runtime bundle.
- Current build: one GLTF benchmark character (`char_hero_benchmark_lod0.glb`,
  see section 11). All other meshes are still built from primitives in code
  (`src/models.ts`, `src/world.ts`).

## 2. Texture formats and resolutions

- Formats: PNG for colour/normal/roughness/metallic (lossless), JPEG for large
  diffuse albedo where banding is not visible, WebP optional.
- Resolutions: 256 px for small props, 512 px for characters and hero props,
  1024 px for terrain and sky. Cloud/browser target keeps textures at or below
  512 px.
- Current build: procedural canvas textures at 64–128 px (`src/textures.ts`),
  generated at runtime and cached. No texture files are shipped.

## 3. Material conventions

- Use `MeshStandardMaterial` (PBR) for all surfaces. `MeshBasicMaterial` is
  reserved for UI-like effects (rings, telegraphs, particles).
- Channels: `map` (base colour), `normalMap`, `roughnessMap`, `metalnessMap`,
  `aoMap`, `emissiveMap`. Set `metalness`/`roughness` scalars as well.
- Cloth: roughness 0.7–0.9, metalness 0.0–0.05, fabric normal map.
- Metal: roughness 0.15–0.45, metalness 0.6–0.95, env map applied when
  `metalness >= 0.35` (`applyEnvironment` in `src/world.ts`).
- Skin: roughness 0.55–0.7, metalness 0.0, skin normal map, subtle variation.
- Leather: roughness 0.6–0.8, metalness 0.05–0.2.
- Emissive parts use `emissiveIntensity` driven by game state (boss phase, rift).
- Environment map is applied only to metal parts to protect weak GPUs.

## 4. Rigging requirements

- Skeleton: root → hips → spine → chest → neck → head; hips → legs (thigh →
  knee → shin → foot); chest → arms (upper → elbow → forearm → hand).
- Bone names: `Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Arm_L`, `Arm_R`,
  `ForeArm_L`, `ForeArm_R`, `Hand_L`, `Hand_R`, `Leg_L`, `Leg_R`,
  `Shin_L`, `Shin_R`, `Foot_L`, `Foot_R`.
- Current build uses nested `THREE.Group` hierarchies as a stand-in rig
  (`CharacterRig` in `src/models.ts`). No skeletal skinning yet.

## 5. Animation requirements

- Clips: Idle, Walk, Run, Attack, Dodge, Hit, Death, and character-specific
  abilities. Blend via `THREE.AnimationMixer` when GLTF clips are available.
- Current build uses procedural animation in `animateCharacter`/`animateEnemy`
  (`src/models.ts`) driven by a `CharacterPose`/`EnemyPose`.

## 6. Asset naming conventions

- Models: `char_<id>_<lod>.glb`, `enemy_<kind>_<lod>.glb`, `prop_<name>_<lod>.glb`.
- Textures: `tex_<material>_<channel>_<size>.png` (e.g. `tex_skin_base_512.png`).
- LOD suffixes: `_lod0` (near), `_lod1` (mid), `_lod2` (far/proxy).

## 7. Import settings

- GLTF: `DRACOLoader` for compressed geometry when available; otherwise plain.
- Set `castShadow`/`receiveShadow` per mesh; disable shadows on tiny props.
- Scale: 1 unit = 1 metre. Characters ~1.7 m tall.

## 8. Level-of-detail requirements

- LOD0 (0–25 m): full detail.
- LOD1 (25–60 m): reduced geometry, no fingers/toes, simpler hair.
- LOD2 (60 m+): proxy (capsule + head sphere), no animation.
- Current build: distance culling only (enemies >46 m, villagers >42 m, decor
  >55 m). Palm proxy at 46 m. No multi-LOD meshes yet.

## 9. Asset optimisation rules

- Separate high-quality source assets from runtime-optimised assets.
- Prefer instancing for repeated props (grass, rocks, trees) — already used for
  vegetation in `src/world.ts`.
- Keep draw calls low; merge static geometry where possible.
- Texture compression (KTX2/Basis) recommended for production; not wired yet.
- Scalable graphics settings (`low`/`medium`/`high`) gate pixel ratio, shadows,
  shadow map size, grass/rock counts and palm LOD.

## 10. High-quality vs runtime

- Source assets live in `assets/src/` (not in repo yet).
- Runtime assets live in `public/assets/` and are loaded by Vite.
- Current build ships no asset files; all content is code-generated.

---

## 11. First real GLTF asset (Prompt 13)

- Asset: `public/assets/models/char_hero_benchmark_lod0.glb`
- Source: `Vuena/free-low-poly-characters-cc0` (GitHub), CC0 1.0.
- Licence: `assets/licenses/CC0-1.0.txt`, `assets/licenses/CC0-1.0-dedication.txt`.
- Loader: `src/gltfCharacter.ts` (`loadBenchmarkCharacter`) using
  `THREE.GLTFLoader`, `THREE.AnimationMixer`.
- Skeleton: 22 Mixamo-named bones; skinned mesh, rigid skinning.
- Clips: idle, walk, run, jump, fall, wave, punch, death, cheer, dance.
- Texture: one embedded 256×256 palette.
- Triangles: 2,976. Height 1.8 m, feet at origin, facing +Z.
- This asset is a technical integration benchmark, not the final Jon Lee Han
  model. Custom characters follow the same pipeline: export GLB, place in
  `public/assets/models/`, load with `loadBenchmarkCharacter`-style code, map
  clips by name, drive via `AnimationMixer` + `applyPose`.

---

## 12. Pixel-art presentation pass

- Runtime look is now pixel art: low-resolution scene render, ACES tone map,
  sRGB encode, 4x4 ordered dither, 32-colour palette, nearest-neighbour integer
  upscale. Code: `src/pixel.ts`. The HUD and menus are not pixelated.
- Terrain and prop maps use 16x16 nearest-filtered tiles: `pixelSand`,
  `pixelGrass`, `pixelStone`, `pixelWood` in `src/textures.ts`. They replace the
  128 px smooth noise maps on terrain and ruins; the PBR character maps are
  unchanged.
- Quality tiers choose the pixel grid height: LOW 180, MEDIUM 270, HIGH 350.
- Landmark set pieces are built from flat-shaded primitives in `src/world.ts`
  and listed in `regions.ts`. Full details and the landmark table are in
  `PIXEL_ART.md`.
- No new asset files are shipped. The palette, tiles and set pieces are code.

