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

### Known issues / limits

- Generic regions have no camp or villagers (only Ash-Silt Reach does).
- No interiors beyond the dungeon (no houses/shops enterable yet).
- No LOD or occlusion culling beyond palm proxy; performance not benchmarked
  on real hardware.
- Region terrain uses the same noise helpers; visual identity is basic.
- Dungeon has no locked passages or puzzles yet.
- Tideglass Coast water is a flat plane, not the custom shader.
- Still Quarter has no buildings.
- No world-map click-to-travel; travel is on foot via gateways.
- Save still cadence-based (15 s).
