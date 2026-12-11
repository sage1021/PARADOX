# PARADOX 3D experiment — evaluation

Experiment date: 11 December 2026. Build: `PARADOX-3D/` (separate from the production
build in `PARADOX/`). Nothing in the production project was deleted, moved or rewritten.

---

## 1. Existing presentation (2D / 2.5D, production build)

| | |
| --- | --- |
| ![Title menu (2D)](../PARADOX/qa/menu-title.png) | ![Desert elite (2D)](../PARADOX/qa/play-boss-warden.png) |
| Title menu: cinematic overlay over the live Still Quarter canvas | Sand-Bound Warden, phase 1 HUD |
| ![Wading (2D)](../PARADOX/qa/play-water.png) | ![Town NPCs (2D)](../PARADOX/qa/play-npc-quarter.png) |
| Wading in the coastal wetland | Still Quarter population and activity bubble |

The production build draws a stylised 2.5D world on a 2D canvas. Bosses, enemies,
water and NPC life were added in the previous update. It runs at 60 FPS on low
graphics in the same cloud browser.

## 2. 3D experiment (this slice)

| | |
| --- | --- |
| ![3D menu](qa/menu-3d.png) | ![3D gameplay](qa/game-3d.png) |
| Title menu: orbiting camera, oasis, three characters, working options | Third-person exploration in Ash-Silt Reach |
| ![Jon](qa/char-3d-jon.png) | ![Vivian](qa/char-3d-vivian.png) |
| Jon Lee Han — dark coat, ivory yoke, scarf, twin-ring pendant | Vivian Smith — teal trench, auburn hair, prism and compass rod |
| ![Yu](qa/char-3d-yu.png) | ![Boss](qa/boss-3d.png) |
| Yu Van Goh — charcoal and off-white drape, floating ring | Sand-Bound Warden — armour, halo, crown, spear, rift arena |
| ![Drone](qa/enemy-drone-3d.png) | ![Hunter](qa/enemy-hunter-3d.png) |
| Vector drone — hovering core, lens, orbit ring | Hunter stalker — hood, mask slits, long blade |
| ![Combat](qa/combat-3d.png) | ![Phase 2](qa/boss-defeat-3d.png) |
| Combat: telegraph rings, damage numbers, boss bar | Phase 2 and death state |

## 3. Visual quality comparison

| Area | 2D / 2.5D build | 3D slice | Verdict |
| --- | --- | --- | --- |
| Depth and place | Hand-drawn planes, strong silhouettes, camera fixed | Real terrain relief, parallax, horizon, shadows | 3D wins on depth |
| Character identity | Illustration with fine costume detail | Distinct colour and silhouette, but blocky, low detail, blank faces | 2D wins |
| Boss presence | Large, detailed sprite with drawn effects | True scale in the world, moves around the player, but simple shapes | Tie |
| Readability | Very high. Silhouettes and hit effects are clear at any size | Lower. Dark characters on dark ground, thin telegraphs at distance | 2D wins |
| Atmosphere | Painted fog, weather and colour scripts | Real light, shadows and moving palms, but flat sky and sparse props | Tie |
| Animation | 2D frames and effects, cheap and expressive | Procedural limbs. Walk and attack read, but no authored clips | 2D wins |
| Menu | Layered art, fast | Live 3D scene with orbit, but characters overlap the text | Tie |
| Performance | 60 FPS on low settings | 10–18 FPS in this cloud browser (see below) | 2D wins |

The 3D slice proves the concept. It does not yet look better than the 2D art. Its
models are placeholders built from primitives, not production art.

## 4. Performance measurements

Measured in the same cloud browser, 1280 × 720, one scene with three enemies, camera
in gameplay. Numbers are from `window.__slice.state()` after each setting settled.

| Setting | Pixel ratio | Shadows | Visible triangles | Draw calls | FPS |
| --- | --- | --- | --- | --- | --- |
| Low | 1.0 | off | 30,568 | 51 | 18 |
| Medium | 1.2 | 1024 map | 31,536 | 49 | 13 |
| High | 1.5 | 2048 map | 31,664 | 51 | 10 |

Other measurements:

- Per-frame JavaScript: update 0.1–0.35 ms, render submit 1.3–3.3 ms.
- Hiding the canvas raises the page to 61 FPS. The limit is presenting and
  streaming the WebGL canvas in this remote browser, not the scene work.
- Model triangle counts: player 488, drone 296, warden 638.
- Shader programs: 12. Textures: 5 (one sky gradient, one sun sprite, rest generated).

**Honest limit:** these FPS numbers describe the cloud preview, not a real low-end
PC or phone. They cannot confirm or reject 60 FPS on low-end hardware. A local
benchmark on the target devices is still needed.

What the tiers change: pixel ratio, shadows on/off, shadow map size, grass count
(140 / 380 / 820), rock count (24 / 42 / 60), fog distance and palm level of detail.
Palm detail also switches by camera distance at runtime (level of detail).

## 5. Technical limitations of the slice

- **No authored assets.** All meshes are primitives combined in code. No textures,
  normal maps or environment maps, so metal reads flat and dark.
- **No skeletal animation.** Limbs rotate as groups. There are no clips, blends,
  root motion or hit reactions beyond a flinch and knockback.
- **Placeholder art quality.** Characters are blocky, faces are almost blank, and
  the hunter reads as a dark cone at distance.
- **One region only.** No streaming, no second biome, no interiors, no dungeons.
- **No game systems.** No save, inventory, quests, dialogue, shops, NPC schedules,
  party AI or character progression. Only combat and the menu are present.
- **Collision is circles and a flat height field.** No slopes blocking movement, no
  jump, no navigation mesh (enemies walk straight at the player).
- **Presentation-bound in the cloud preview.** FPS is low there for reasons outside
  the scene; this masks real device performance.
- **Menu art.** The three characters can overlap the menu text, and the oasis water
  reads as a flat coloured disc.

## 6. Estimated work for a full 3D conversion

Assumes the existing design, writing and systems stay and only presentation changes.
Estimates are rough and carry high uncertainty.

| Work | Scope | Effort |
| --- | --- | --- |
| Art production | 10 characters, 5 regions, ~15 enemy types, 3+ bosses, props | 8–12 person-months |
| Rigging and animation | Skeletons, clips, blends, VFX hooks | 3–5 person-months |
| Environment tech | Streaming, collision, lighting bake, LOD pipeline | 2–4 person-months |
| Systems port | Save, inventory, quests, dialogue, population, dungeons, UI | 6–10 person-months |
| Tools and pipeline | Asset import, material standards, build size | 1–2 person-months |
| QA and optimisation | Device matrix, low-end targets, accessibility | 2–3 person-months |
| **Total** | | **~22–36 person-months** |

With a team of four to five people this is roughly **9–14 months**. A solo developer
would need far longer. This slice took one session and shows the shape, not the cost.

## 7. Recommendation

**Adopt a hybrid, keep 2D/2.5D as the production presentation.**

Reasons:

1. The 2D build already delivers the art direction, boss identity and 60 FPS target.
   The 3D slice, with placeholder art, does not beat it on visual quality.
2. Full 3D costs 22–36 person-months and adds animation, art pipeline and
   performance risk. This experiment gives no measured player benefit to justify it.
3. The strongest 3D gains are depth and camera presence. Those can be used in small
   places without converting the game: a 3D title menu, boss introduction shots and
   key story moments, with the 2D world underneath.
4. Keep this slice as a test bed. Run a playtest that compares the 2D boss fight and
   the 3D boss fight with the same players, and measure clarity, tension and
   preference before spending on art.

Next step, if approved: art-test one character and one boss at production quality in
3D, then re-compare. Do not convert the rest of PARADOX.
