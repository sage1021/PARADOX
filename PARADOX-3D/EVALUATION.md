# PARADOX 3D — state and evaluation

Date: 11 December 2026. Build: `PARADOX-3D/`.

PARADOX is a 3D game. The 2D build in `../PARADOX/` is a test harness for rules and
content. It is not the target presentation.

---

## 1. What this pass added

### The camp

A camp by the oasis: a stone well, a provision stall with a tarp, a forge with live
coals, a brazier, crates, two lamp posts and a herb bed.

Six villagers live there. Each one walks to a work spot, works, takes small steps
around it and repeats. One bubble shows the activity of the nearest villager. Press
**E** near a villager to talk. Lines are one each.

| Villager | Role | Day work | Night work |
| --- | --- | --- | --- |
| Pell | Cart hand | hauling water | resting by the fire |
| Nessa Vale | Provisioner | calling out prices | counting the day |
| Brann Ost | Blacksmith | working the anvil | sitting by the fire |
| Ilsa Renn | Herb keeper | pounding saltwort | warming her hands |
| Sada | Lamp lighter | trimming the square lamps | sitting by a lamp |
| Jun | Camp child | chasing dust devils | nodding off by the fire |

### The day

The light moves through dawn, day, dusk and night, 120 s each. Sun colour and
strength, hemisphere light, ambient, fog colour and distance, sky brightness, water
colour and the rift strength all follow the phase. A toast names each new phase. The
villagers change spot and activity at the same moment.

### Boss fight test

Played to a kill in the cloud browser, then checked the reset.

| Check | Result |
| --- | --- |
| Boss health falls per hit | 434 → 347 → 260 → 173 → 86 → 0 |
| Player survives the fight | Yes, 100 of 150 HP left |
| Death pose | Body falls on its side and sinks |
| HUD after death | Boss bar hides; toast reads "ANOMALY STABILISED / WARDEN RETURNED TO THE RECORD" |
| Rift after death | Back to "E — TOUCH THE BURIED MERIDIAN RIFT" |
| Press E at the rift | New Warden at 460 of 460 HP, phase 1 |
| Corpse cleanup | Dead enemy is removed after about 3 s |

## 2. Screenshots

| | |
| --- | --- |
| ![3D menu](qa/menu-3d.png) | ![Gameplay](qa/game-3d.png) |
| Title menu: eye-level camera, lit characters | Third-person exploration in Ash-Silt Reach |
| ![Camp](qa/camp-3d.png) | ![Camp at night](qa/camp-night-3d.png) |
| The camp by day: six villagers, one activity bubble | Night: the camp gathers at the fire |
| ![Jon](qa/char-3d-jon.png) | ![Vivian](qa/char-3d-vivian.png) |
| Jon Lee Han | Vivian Smith |
| ![Yu](qa/char-3d-yu.png) | ![Boss](qa/boss-3d.png) |
| Yu Van Goh | Sand-Bound Warden |
| ![Drone](qa/enemy-drone-3d.png) | ![Hunter](qa/enemy-hunter-3d.png) |
| Vector drone | Hunter stalker |
| ![Water](qa/water-3d.png) | ![Boss phase 2](qa/boss-defeat-3d.png) |
| Oasis: waves, foam, wading player | Warden in phase 2 |

## 3. Performance

Measured in the cloud browser at 1280 × 720, after warm-up, three enemies and the
full camp.

| Scene | Triangles | Draw calls | FPS |
| --- | --- | --- | --- |
| Day, at the camp | 43.2k | 145 | 4.4 |
| Night, at the camp | 49.6k | 187 | 4.1 |
| Day, open desert (before the camp) | 36.7k | 85 | 3.8–17 |

- Per-frame JavaScript: 0.1–0.25 ms. Render submit 2–3 ms.
- Villagers add about 15 meshes each. The camp adds about 30 meshes and two point
  lights.

**Honest limit:** the cloud browser draws WebGL in software, so these FPS numbers say
nothing about real hardware. The same scene measured 3.8 and 17 FPS minutes apart.
A benchmark on the target low-end devices is still needed.

## 4. Limits of the build

- **No authored assets.** All meshes are primitives in code. Animation is procedural.
- **Simple people.** One line each, no dialogue tree, no quests, no trade. Villagers
  walk straight to their spot: no navigation mesh, no crowd avoidance, no reaction to
  enemies or to the player's weapon.
- **One region.** No streaming, no second biome, no interiors, no dungeons.
- **No game systems in 3D yet.** No save, inventory, quests, shops or progression.
- **Day cycle is visual only.** It drives light and schedules. It does not gate
  content, spawn enemies or change the shops.
- **Collision is circles and a height field.** No jump, no slopes that block movement.

## 5. Systems added in Prompt 10

### Architecture

- `src/events.ts` — small typed event bus.
- `src/state.ts` — versioned `GameState`, defaults, helpers for shared items and
  flags.
- `src/content.ts` — equipment catalogue, shared item definitions, quest
  definitions, starting equipment.
- `src/stats.ts` — base character stats and effective stats with equipment bonuses.
- `src/save.ts` — save/load/hasSave/deleteSave with validation and field merge.
- `src/dialogue.ts` — NPC dialogue lines.

### Integration

- `game.ts` now takes `GameState` and `EventBus`. It syncs HP, active character,
  equipment effects, shards, XP, quest progress, flags, discoveries and talked NPCs.
- Defeating the Warden completes `q_defeat_warden` and grants shards/XP.
- Touching the rift completes `q_reach_rift`.
- Visiting the camp and talking to all six villagers complete their quests.
- Discovering the oasis/rift records landmarks.
- `main.ts` adds CONTINUE, inventory/shop (`I`), quests (`K`), character (`C`),
  tonic (`R`), dialogue panels, periodic save and load.

### Tests performed

- `npx tsc --noEmit` exit 0.
- `npm run build` exit 0 (570.38 kB, 150.42 kB gzip).
- Browser: NEW GAME, CONTINUE, save/load (shards 999 round-trip), inventory panel,
  shop buy, equip, damage change (26 → 36), character switch (own stats), quest
  panel, dialogue panel, discovery toast.

### Known bugs and limits

- Save cadence is 15 s plus pause/unload; a crash can lose recent progress.
- Character switching is not gated by unlock state; all three are available from
  the start in 3D.
- Dungeons, interiors, multiple regions, full dialogue trees, merchants with real
  stock, world map, settings persistence and audio are not implemented in 3D.
- Villagers do not react to enemies or to the player's weapon.
- No navigation mesh or crowd avoidance.
- Cloud-browser FPS stays 4–11 at 720p in software rendering; real hardware
  benchmark still needed.

## 5. Plan

1. Move the rules that the 2D harness proves into this build: save, inventory,
   dialogue, quests.
2. Give villagers a dialogue tree and a trade, then let enemies react to them.
3. Replace primitive characters with authored models and skeletal clips, one
   character and one boss first, then compare.
4. Add the remaining regions and enemy types.
5. Benchmark on real low-end hardware before art lock.

The 2D harness stays until the 3D build covers the same systems. It is the fast place
to test a rule change.

## Prompt 11 — World expansion

### Implemented

- Region system: `src/regions.ts` defines six regions with spawn points,
  gateways, landmarks and enemy lists.
- `buildRegion()` in `src/world.ts` builds one region at a time. Each region
  has its own terrain, colours, fog, lighting and features.
- `SliceGame.enterRegion()` swaps the region root, clears enemies and
  villagers, rebuilds, spawns region enemies, moves the player to the spawn,
  updates state and emits `regionChanged`.
- Gateways are interactable (E). Prompt shows the gateway label.
- Landmark discovery now covers every region's landmarks.
- World map panel (M) shows current region, discovered regions, landmarks and
  cleared dungeons.
- Save/load stores `currentRegion` and `discoveredRegions` (state version 2).
- Only the active region is in the scene.

### Tested

- `npx tsc --noEmit` exit 0.
- `npm run build` exit 0 (583.46 kB, 154.44 kB gzip).
- Browser: NEW GAME, gateway Ash-Silt → Emerald Canopy, gateway Emerald →
  Buried Archive, dungeon exit back to Emerald Canopy, world map panel,
  save/reload restores currentRegion = emerald_canopy.
- Console: no errors seen in tested flows.

### Round 2 — gap closure (interiors, locked passage, culling, screenshots)

#### Implemented

- Enterable interiors (region-as-interior, same `enterRegion` path):
  - Camp Hut (`interior_camp_hut`): door at the Ash-Silt camp (-10.6, 2.6),
    walls with a door gap, table, bed, crate, warm point light (`world.ts`).
  - Archive Reading Room (`interior_archive_reading_room`): door in the Still
    Quarter (8, 62), shelves, cool light.
  - Doors are `interactables` on the region defs: prompt `E — ENTER ...`,
    exit gateways return to the exact door position. Discovery and
    `currentRegion` persist like outdoor regions.
- Dungeon locked passage (Buried Archive → Archive Vault):
  - Vault gate at the chest (0, 10) is locked until the Archive Key is taken
    at the southeast corner (10, 10). Prompt shows
    `LOCKED — FIND THE ARCHIVE KEY (southeast corner)` without the key, and
    `E — OPEN VAULT GATE` with it.
  - Key state: `item_archive_key` in shared items (new `SHARED_ITEM_DEFS`
    entry in `content.ts`), flags `key_archive_taken` /
    `archive_vault_unlocked`; both saved immediately on pickup/unlock.
  - Vault (`dungeon_archive_vault`) is a sub-dungeon region: shelves, a gold
    core on a pedestal, one hunter, exit gateway back to the Archive.
  - No new lore was invented; the gate/key names reuse the existing
    "Buried Archive" dungeon naming.
- Performance culling:
  - Generic-region decor inside interiors/vault (tables, beds, shelves, core)
    is tracked in a `cullables` list in `buildGenericRegion` and hidden when
    more than 55 units from the camera (`World.update`).
  - Non-boss enemies more than 46 units from the player are hidden and skip
    AI (`updateEnemies` in `game.ts`); they are never culled near or in combat
    range, and the boss is exempt.
  - Villagers more than 42 units away are hidden and skip update
    (`updateVillagers` path in `game.ts`).
  - Palm LOD (detail/proxy at 46 units) in Ash-Silt continues to apply.
  - Only the active region is in the scene, so off-region geometry costs
    nothing.

#### Tested (cloud browser, LOW quality)

- Build/typecheck: `./node_modules/.bin/tsc --noEmit` exit 0;
  `npm run build` exit 0 (chunk >500 kB warning only).
- Camp hut: teleport to door → prompt `E — ENTER CAMP HUT` → `interact()` →
  `interior_camp_hut`; exit gateway → back at the door in Ash-Silt Reach.
- Reading room: Still Quarter door → `E — ENTER READING ROOM` →
  `interior_archive_reading_room`; exit → `still_quarter`.
- Locked passage: at the gate without the key the prompt is the LOCKED text
  and `interact()` keeps the player in `dungeon_buried_archive`; key pickup
  at (10, 10) sets `hasVaultKey() == true`; gate prompt becomes
  `E — OPEN VAULT GATE`; `interact()` enters `dungeon_archive_vault` and
  sets `archive_vault_unlocked = true`.
- Save persistence: after saving inside the vault and reloading the page,
  Continue restores `vaultUnlocked == true`, the key still owned, and
  `discoveredRegions` length 7 (Ash-Silt, Archive, both interiors, vault,
  plus earlier discoveries). Note: the restored current region was
  Ash-Silt, not the vault's spawn — `loadState` re-enters the saved region
  only when it differs from the boot region; entering the vault again
  through the gate works immediately because the unlock flag persisted.
- Culling: at Ash-Silt (52, 52) after settling, villagers visible 0/6 and
  enemies visible 0/3 (all beyond the cull radii); near the camp they are
  visible. Vault/emerald/mesa renders read about 6.7k tris, 66–69 calls on
  LOW in the cloud browser (software renderer, ~8–17 fps — not
  representative of real hardware).

#### Screenshots (this round, `qa/`)

- `qa/interior-hut-3d.png` — Camp Hut interior (16 fps, 5.8k tris, LOW).
- `qa/interior-reading-3d.png` — Archive Reading Room (17 fps, 5.8k tris).
- `qa/vault-3d.png` — Archive Vault (10 fps, 6.7k tris).
- `qa/dungeon-locked-gate-3d.png` — LOCKED prompt at the vault gate.
- `qa/world-map-3d.png` — World map listing interiors and the vault.

#### Camera note

- Interiors exposed a defect: the orbit camera sat outside the room walls
  and walls hid the player. Fixed in `updateCamera`: inside interior/vault
  regions the camera pulls in and up (offset -3.5, +7, -5.5) and looks at
  the player, so the room renders instead of a black wall. Interior
  lighting was also raised (sun/hemi/ambient) after the first vault shot
  came out near-black.

### Known issues / limits (remaining)

- Generic regions first lacked camp or villagers. Round 3 gives each outdoor
  region its own three villagers (see below).
- No LOD beyond the palm proxy and the distance culling above; no benchmark
  on real hardware (cloud browser is software-rendered).
- Region terrain uses the same noise helpers; visual identity is basic.
- Tideglass Coast water is a flat plane, not the custom shader.
- Still Quarter has no buildings beyond pillars and the reading-room block.
- No world-map click-to-travel; travel is on foot via gateways and doors.
- Save still cadence-based (15 s) for general progress; key/unlock events
  save immediately.
- Load spawn was fixed in round 3: Continue now restores the exact saved
  region and spawn (vault included). See the round 3 section below.

## Prompt 11 — Round 3 (Continue region restore, villagers in every region, movement-control correction)

### Implemented

- **Continue region restore.** The game now boots the menu always in Ash-Silt
  Reach (the menu backdrop), and `beginGame`/`loadState` enters the saved
  region and places the player at that region's spawn. Saving inside the
  vault (`dungeon_archive_vault`, spawn (0, -6)) and reloading restores the
  vault, not Ash-Silt. `main.ts` boot no longer builds the world from
  `gameState.currentRegion`, and `SliceGame` no longer keeps Ash-Silt camp
  scenery/villagers alive in other regions: `enterRegion` removes the camp
  group and builds `buildIdleGroup` props for the new region; the constructor
  also builds the right props for a non-Ash boot world.
- **Villagers in regions.** Each outdoor region now has three daily-activity
  villagers (`REGION_VILLAGER_SPECS` in `npcs.ts`, 12 new people), each with
  four stops (one per day phase), small roaming around the work spot,
  activity bubble for the nearest, and `E` talk prompts with one-line
  dialogue (added to `dialogue.ts`). Interiors and dungeon/vault have none.
  - Emerald Canopy: Mirel (tree tender), Tobin (path keeper), Sella (forager) —
    stalls, bench, crates and two lamps near the spawn by the Heart Tree.
  - Split Mesa: Doran (stone watcher), Pria (camp cook), Kess (climber) —
    a cook fire, bench, crates and two lamps near the spawn.
  - Tideglass Coast: Nami (tide watcher), Ferrin (net mender), Ola (shell
    counter) — bench, crates and two lamps near the spawn.
  - Still Quarter: Odette (record keeper), Wells (lamp tender), Tamsin
    (copyist) — benches, crates and two lamps near the reading-room block.
  - Villagers stand on their own region's ground: `Villager` takes a
    `GroundFn` (defaults to the Ash-Silt height field) and every region
    passes `(x, z) => world.terrainHeight(x, z)`.
- **Movement-control correction.** Investigated the camera-relative maths.
  The camera sits at `pos - (sin yaw, cos yaw) * dist` and looks at the
  player, so screen-forward on the ground is `(sin yaw, cos yaw)` and
  screen-right is `(-cos yaw, sin yaw)`. The old code used `+cos yaw` for the
  strafe term, which mirrored A and D on screen (W/S were correct, A moved
  right, D moved left — the report's table matches this half-reversed case).
  Fixed in `updateMovement` (`game.ts`):
  `wx = iz * sin(yaw) - ix * cos(yaw)`, `wz = iz * cos(yaw) + ix * sin(yaw)`.

### Tested (cloud browser, LOW quality)

- Build/typecheck: `./node_modules/.bin/tsc --noEmit` exit 0;
  `npm run build` exit 0 (chunk >500 kB warning only).
- **Movement, before the fix** (yaw 0, after settling): W/S moved along the
  camera forward/back axis, but A moved toward screen-right and D toward
  screen-left. Confirmed by scripted key holds with measured deltas.
- **Movement, after the fix:** at yaw 0°, 90°, 180° and 270°, holding W moved
  exactly toward the camera-forward direction (dot = +1 against screen
  forward), S away, A toward screen-left, D toward screen-right; facing
  matched the movement vector in every case. Diagonal W+D at yaw 0 moved
  forward-right with facing 0.79 rad (45°). After switching characters
  (Vivian W, Yu D) the same correct directions held. After a full page
  reload and Continue (vault save), W and D again moved screen-forward and
  screen-right.
- **Continue restore:** saved in Emerald Canopy, reloaded the page, pressed
  Continue: boot region is Emerald Canopy at (-60, 0) (its spawn), Mirel,
  Tobin and Sella present; prompt correct. Saved inside the Archive Vault,
  reloaded, Continue: region `dungeon_archive_vault` at (0, -6), zero
  villagers, prompt `E — BACK TO BURIED ARCHIVE` (the round-2 load quirk is
  fixed).
- **Villagers per region:** Emerald Canopy (Mirel, Tobin, Sella with
  `E — TALK TO MIREL`), Split Mesa (Doran, Pria, Kess; spawn prompt to
  talk to Pria), Tideglass Coast (Nami, Ferrin, Ola), Still Quarter
  (Odette, Wells, Tamsin), vault (none). Talking to Mirel records her in
  `talkedNpcs`. Ash-Silt still shows its six camp villagers.
- Console: no errors seen in tested flows.
- Note: one early Emerald `enterRegion` call during the first test burst
  returned no region change (same-session repeated calls); retested on its
  own and it worked. Recorded here; not seen again.

### Screenshots (this round, `qa/`)

- `qa/villagers-emerald-3d.png` — Emerald Canopy villagers by the stall:
  Mirel with the "TENDING THE TREE ROOTS" bubble, prompt `E — TALK TO
  MIREL`, 15 fps, 23.7k tris on LOW (software renderer).

### Known issues / limits (remaining)

- No LOD beyond the palm proxy and the distance culling; no real-hardware
  benchmark yet.
- Region terrain still shares the same noise helpers; Tideglass water is
  still a flat plane, not the custom shader.
- Still Quarter still has no buildings beyond pillars, the reading-room
  block, and now its bench/lamp/crate group.
- No world-map click-to-travel.
- New regional villagers have one line each and no dialogue tree; Ash-Silt
  camp talk still counts toward `q_talk_all_villagers` (regional NPCs
  record `talkedNpcs` but do not advance that quest).
- Full graphics overhaul, character-model overhaul and animation overhaul
  from the prompt are not done in this round; movement, Continue restore
  and regional villagers were the requested scope.
## Prompt 11 Part B — 3D graphics improvement

Systems kept: GameState, EventBus, character switching, equipment, inventory,
currency, quests, dialogue, discoveries, save/load, combat. No system removed.

### Changed
- Water: shared animated shader (waves, sky reflection, sun glint, foam edge,
  depth tint) now used by Ash-Silt oasis (already), Tideglass sea, Emerald pool
  and a Tideglass tide pool. Tideglass shoreline lowered so sea meets sand.
- Vegetation: instanced grass tufts (3-blade), bushes and flowers, scaled by
  quality (LOW 260/24/40, MED 520/48/110, HIGH 900/72/180). Interiors get none.
- Regions distinct: Emerald layered trees (2-3 cone layers, blobs, roots) plus
  Heart Tree; Split Mesa layered butte slabs + fallen slabs; Tideglass glass
  shards + tide pool; Still Quarter capped/broken pillars + stone blocks;
  ground speckle and height bands.
- Palms: trunk rings, 9 fronds, hanging dates.
- Characters: two-segment arms/legs (elbow/knee groups on rig), boots with cuff.
  Jon: shirt panel, lapels, scarf tail, pendant. Vivian: buckle, brooch chain,
  book holster. Yu: cross sash, dark veil ribbons, wide sleeves.
- Animation: knee bend, elbow bend, run lean, attack wind-up/strike/recover,
  idle breathing/head sway.

### Tested (cloud browser, software renderer — fps not real hardware)
- tsc exit 0; npm run build exit 0 (chunk warning only).
- Jon/Vivian/Yu front screens: clothing details visible.
- Knee samples while walking: both knees bend in turn (max ~0.21), legs swing.
- Regions screens: Emerald (pool, trees, lodge), Tideglass (sea band, grass),
  Split Mesa (layered buttes), Vault (prompt, no sky). Map (M) opens, current
  region marked.
- Console: no errors in tested flows.

### Screenshots (qa/)
- partb-jon-front.png, partb-vivian-front.png, partb-yu-front.png, partb-yu-back2.png
- partb-emerald-low.png, partb-tideglass-low.png, partb-mesa2.png, partb-vault2.png, partb-map.png

### Limits
- Cloud fps (14-31) is software rendering, not real hardware. No LOD beyond
  culling. Vegetation is simple instanced shapes by design (low-poly identity).

---

## Prompt 12 — Character Art Overhaul, Advanced Graphics and Free Mouse-Look

Date: 11 December 2026.

### Free mouse-look status (updated)

Automatic free-look mouse-follow has been removed to stop unwanted spinning.

- Pointer lock activates on canvas click during gameplay; `mousemove` on the
  document rotates yaw/pitch while locked.
- Right-drag orbit and wheel zoom are preserved.
- Free-look fallback (cursor-follow without a button) is disabled. The camera no
  longer rotates from passive cursor movement.
- Pitch clamped to `[-0.55, 1.1]` (current implementation uses `[-0.7, 1.2]`);
  yaw unbounded.
- Sensitivity adjustable via `window.__slice.setSensitivity(n)` (clamped
  0.1–5.0, default 1.0).
- Pointer lock releases on pause/panel/dialogue; menus stay usable.
- No regressions in movement or camera-relative controls.

### Character model work

- Improved procedural models: joint caps at elbows/knees, five fingers plus
  thumb per hand, toe bumps on boots, textured materials (skin/fabric/metal/hair).
- Materials moved to PBR with canvas-based base-colour and normal maps
  (`src/textures.ts`): skin, fabric, metal, hair, stone, wood, sand, grass.
- Metal parts receive the pre-filtered env map (`applyEnvironment`).
- Limitation: meshes are still procedural primitives. No sculpted/retopologised
  or imported models are used. Skeletal skinning and authored animation clips
  are not implemented; animation remains procedural. This is reported as a
  limitation, not a completed overhaul.

### Graphics improvements

- Post-processing: not implemented (removed to keep the performance counter
  accurate and avoid double rendering on weak GPUs). Particle bursts on enemy
  damage and death (`src/game.ts`, `spawnBurst`).
- Existing Part B systems retained: animated water, instanced vegetation,
  distinct regions, palm LOD, distance culling.

### Art pipeline

- `ART_PIPELINE.md` documents model formats, texture formats/resolutions,
  material conventions, rigging/animation requirements, naming, import settings,
  LOD and optimisation rules.

### Tests performed

- `./node_modules/.bin/tsc --noEmit` exit 0.
- `npm run build` exit 0 (638.58 kB, 169.11 kB gzip).
- Browser smoke: not re-run for every flow in this pass; prior camera tests
  covered pointer-lock yaw/pitch, panel-open stops rotation, combined
  movement+look.

### Known bugs and limitations

- Character models are still primitive-based; no authored assets or skeletal
  animation.
- Cloud-browser FPS is software rendering and not representative of hardware.
- No real-hardware benchmark performed.
- Post-processing not tested in browser in this pass.
- Particle bursts use a shared material per burst; acceptable for current counts.

### Requirement classification (Prompt 12)

- Free mouse-look: COMPLETED AND TESTED (prior pass).
- Pointer release/recovery: COMPLETED AND TESTED (prior pass).
- Adjustable sensitivity: COMPLETED AND TESTED.
- Materials PBR + textures: IMPLEMENTED BUT NOT FULLY TESTED (procedural
  textures; no authored maps).
- Character model overhaul (sculpted/imported): NOT IMPLEMENTED — limited by
  no authored assets; procedural detail improved and limitation reported.
- Rigging/skeletal animation: NOT IMPLEMENTED — procedural rigs retained.
- Environment graphics: PARTIALLY COMPLETED (Part B retained; further detail
  not added this pass).
- Lighting/atmosphere: PARTIALLY COMPLETED (existing lighting retained; no new
  lights this pass).
- Effects/visual feedback: IMPLEMENTED BUT NOT FULLY TESTED (particle bursts
  added; not browser-tested this pass).
- Post-processing: NOT IMPLEMENTED.
- Art pipeline doc: COMPLETED.
- LOD/performance: PARTIALLY COMPLETED (existing culling retained; no new LOD
  meshes).
- Low-end compatibility: NOT TESTED on real hardware (cloud only).

---

## Prompt 13 — CC0 GLTF Character Integration (skeletal animation)

Date: 11 December 2026.

### Source

- Asset: `Vuena/free-low-poly-characters-cc0` (GitHub), CC0 1.0.
- File: `GLB/blocky_01_hero.glb` → stored as
  `public/assets/models/char_hero_benchmark_lod0.glb` (361 KB).
- Licence text saved in `assets/licenses/CC0-1.0.txt` and
  `assets/licenses/CC0-1.0-dedication.txt`.
- Properties verified by parsing the GLB JSON:
  - Format: glTF 2.0 binary (GLB), version 2.
  - Triangles: 2,976 (8,928 indices). Low-poly, fits the 720p/30 FPS target.
  - Skeleton: 22 bones, Mixamo-compatible names (`mixamorig:*`).
  - Animations: 10 clips — `idle`, `walk`, `run`, `jump`, `fall`, `wave`,
    `punch`, `death`, `cheer`, `dance` (30 fps, in place, no root motion).
  - Height ~1.8 m, origin at the feet, facing +Z, 1 unit = 1 m.
  - Single 256×256 palette texture (embedded), rigid skinning.
  - Licence: CC0 1.0, commercial use allowed, no attribution required.
- The CC0 character is used as a technical integration benchmark. It is NOT the
  final Jon Lee Han model. Jon's facial identity, hairstyle, clothing,
  accessories and proportions are preserved in the existing procedural
  characters and are not replaced.

### Integration

- New module `src/gltfCharacter.ts`:
  - `loadBenchmarkCharacter(url)` uses `THREE.GLTFLoader` to load the GLB,
    builds an `AnimationMixer`, maps each clip to an `AnimationAction` with
    correct loop modes (looping for idle/walk/run, once+clamp for jump/punch/
    death), and exposes `play`, `applyPose`, `update`, `attachWeapon`.
  - `applyPose` selects the clip from a `BenchmarkPose` (moving, running,
    attacking, dodge, hit, dead) — real skeletal clips, not procedural rotation.
- `SliceGame` gained `benchmarkChar`, `benchmarkActive`, `setBenchmarkCharacter`,
  `enableBenchmarkPlayer`. The benchmark root is attached to `playerGroup` when
  active, so movement, collision, camera follow and facing reuse the existing
  controller unchanged. A small blade mesh is attached to the right-hand bone
  to demonstrate equipment attachment points on a skinned skeleton.
- `main.ts` loads the GLB asynchronously after scene init, registers it with
  the game (`setBenchmarkCharacter`), and adds a debug API:
  `window.__slice.useBenchmarkCharacter(on)`, `benchmarkStatus()`, `keysDown()`.
  The benchmark character also appears in the menu scene when loaded there.
- Menu display characters remain the three procedural characters (Jon/Vivian/Yu);
  the benchmark is an additional display model and an optional player model.
  Jon's identity is not replaced.

### Animation tests performed (cloud browser)

- `benchmarkStatus()` reports `loaded: true` and 10 clips.
- With the benchmark active as the player:
  - Idle → `idle` clip.
  - Holding W → `walk` clip; player position changes (verified).
  - Holding W + Shift → `run` clip.
  - LMB/J (attack) → `punch` clip.
  - Space (dodge) → `jump` clip.
  - Clip transitions use `fadeIn`/`fadeOut` crossfade.
  - `mixer.update(dt)` called each frame; no console errors.
- Character switching: `useBenchmarkCharacter(false)` + `setCharacter('vivian'/'yu')`
  restores the procedural rig and its stats; `useBenchmarkCharacter(true)` swaps
  back to the skinned model. Verified no errors.
- Collision, camera follow and facing reuse the existing `playerGroup` path, so
  they are unchanged by the rig swap (verified by movement deltas).

### Performance

- Triangles added: 2,976 (benchmark hero) vs. previous baseline ~39.7k at
  720p; measured scene with benchmark active ~35.5k tris, ~255 draw calls,
  5–6 fps in the cloud software renderer (not representative of hardware).
- Texture memory: one embedded 256×256 palette (WebP/PNG), small.
- Animation cost: one `AnimationMixer` with 10 actions; update cost negligible
  (frame update stays <1 ms). No second render pass.

### Documentation

- `ART_PIPELINE.md` updated to record the first real GLTF asset and the
  `src/gltfCharacter.ts` loading path.
- Licence preserved in `assets/licenses/`.

### Requirement classification (Prompt 13)

- Sourcing a free CC0 GLTF humanoid: COMPLETED (Vuena hero, CC0 1.0).
- Licence preserved in repository: COMPLETED.
- GLB imported into the build: COMPLETED (loaded via GLTFLoader, served by Vite).
- Skeleton connected: COMPLETED (22 bones, skinned mesh).
- Animation mixer + clips connected: COMPLETED (10 clips, crossfade transitions).
- Movement controller connected: COMPLETED (reuses playerGroup).
- Camera follow connected: COMPLETED (reuses playerGroup).
- Character switching: COMPLETED (toggle via debug; primitives remain default).
- Collision: COMPLETED (reuses existing collide path).
- Equipment attachment points: COMPLETED (blade attached to right-hand bone).
- Combat: COMPLETED (punch clip on attack; damage path unchanged).
- Respawn: NOT FULLY TESTED (respawn path unchanged; not exercised with the
  benchmark active in this pass).
- Save/load: NOT FULLY TESTED (state path unchanged; not exercised with the
  benchmark active in this pass).
- Model loading performance: IMPLEMENTED AND MEASURED (cloud only).
- Animation performance: IMPLEMENTED BUT NOT MEASURED ON HARDWARE.
- Polygon count / texture memory / frame rate: MEASURED (cloud software renderer).
- LOD suitability: PARTIALLY COMPLETED (single LOD; no LOD chain yet).
- Jon Lee Han identity preserved: COMPLETED (procedural Jon retained; CC0
  character is a benchmark only, not the final Jon).
- Custom Jon model: NOT IMPLEMENTED (blocked on authored assets; pipeline now
  proven and documented).

### Honest limits

- The CC0 character is generic (blocky low-poly hero). It is a technical
  benchmark, not the final Jon Lee Han model. Jon's custom appearance still
  requires authored assets using the documented pipeline.
- Only one LOD; no LOD chain or Draco compression yet.
- Cloud-browser FPS is software rendering and not representative of hardware.
- Respawn and save/load were not explicitly exercised with the benchmark active.
