# PARADOX 3D — state and evaluation

Date: 11 December 2026. Build: `PARADOX-3D/`.

PARADOX is a 3D game. The 2D build in `../PARADOX/` is a test harness for rules and
content. It is not the target presentation.

---

## 1. What this pass fixed

| Problem from the last review | Change |
| --- | --- |
| Blank faces | Rounded skull, jaw, nose, ears, eyes with pupils, brows, mouth. Hair is a cap with a curved fringe, so the face stays clear. Yu keeps a mask with glowing slits. |
| Blocky models | Capsule limbs with hands and boots, shoulder and collar shapes, smooth-shaded cloth. Armour stays faceted on purpose. |
| Flat metal | A pre-filtered sky map (PMREM) now lights metal: drone shell, orbit ring, hunter blade, pendant. Only metal materials get the map, so the cost stays low. |
| Flat water | New water shader: moving waves, fresnel sky reflection, sun glints, foam edge, deeper colour in the middle. The oasis basin is deeper, so it is a real pond. |
| Water you cannot touch | The player wades at the water surface inside the oasis. |
| Dark menu | The overlay is a light scrim on the left only. The camera sits at eye level on the sun side, so the characters are lit and the sky shows. |
| Characters over the menu text | The camera aims left of the group in screen space, so the group sits in the right third. |

## 2. Screenshots

| | |
| --- | --- |
| ![3D menu](qa/menu-3d.png) | ![Gameplay](qa/game-3d.png) |
| Title menu: eye-level camera, lit characters, working options | Third-person exploration in Ash-Silt Reach |
| ![Jon](qa/char-3d-jon.png) | ![Vivian](qa/char-3d-vivian.png) |
| Jon Lee Han — navy coat, ivory placket, coral scarf | Vivian Smith — teal trench, auburn hair, compass rod |
| ![Yu](qa/char-3d-yu.png) | ![Boss](qa/boss-3d.png) |
| Yu Van Goh — charcoal drape, mask with lit slits | Sand-Bound Warden — armour, halo, crown, spear, rift arena |
| ![Drone](qa/enemy-drone-3d.png) | ![Hunter](qa/enemy-hunter-3d.png) |
| Vector drone — metal shell, lens, orbit ring | Hunter stalker — hood, cowl, mask, long blade |
| ![Water](qa/water-3d.png) | ![Combat](qa/combat-3d.png) |
| Oasis: waves, foam edge, wading player | Combat: telegraph rings, damage numbers, boss bar |

## 3. Performance

Measured in the cloud browser at 1280 × 720, after warm-up, with three enemies in
the scene. Numbers come from `window.__slice.state()`.

| Setting | Pixel ratio | Shadows | Triangles | Draw calls | FPS |
| --- | --- | --- | --- | --- | --- |
| Low | 1.0 | off | 35.6k | 85 | 5.6 |
| Medium | 1.2 | 1024 map | 36.7k | 85 | 3.8–13.7 |
| High | 1.5 | 2048 map | 36.6k | 85 | 4.7 |
| Menu (medium) | 1.2 | 1024 map | 42.5k | 133 | 4.5 |

Other numbers:

- Per-frame JavaScript: update 0.1–0.25 ms, render submit 2–3 ms.
- Model triangles: player about 2.4k, drone about 300, warden about 700.
- The FPS range is wide because the cloud browser renders WebGL in software and
  throttles when the tab is not focused. The same scene measured 3.8 and 13.7 FPS
  minutes apart. Treat these numbers as "the scene is light on the CPU" and nothing
  more.

**Honest limit:** this environment cannot tell you the frame rate on a real low-end
PC or phone. A local benchmark on the target devices is still needed.

## 4. Limits of the build

- **No authored assets.** All meshes are primitives in code. No textures, normal
  maps or skeletal clips. Animation is procedural.
- **Placeholder art quality.** Faces and bodies read now, but they are still simple.
  The hunter is a hooded cone at distance.
- **One region.** No streaming, no second biome, no interiors, no dungeons.
- **No game systems in 3D yet.** No save, inventory, quests, dialogue, shops, NPC
  population or progression. The 2D harness holds those rules.
- **Collision is circles and a height field.** No slopes blocking movement, no jump,
  no navigation mesh.
- **Menu camera** is fixed to one orbit. It does not react to the chosen character.

## 5. Plan

1. Move the rules and content that the 2D harness proves into this build: save,
   inventory, dialogue, NPC schedules, quests.
2. Replace primitive characters with authored models and skeletal clips, one
   character and one boss first, then compare.
3. Add the remaining regions and enemy types.
4. Benchmark on real low-end hardware before art lock.

The 2D harness stays until the 3D build covers the same systems. It is the fast
place to test a rule change.
