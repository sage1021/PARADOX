# PARADOX — 2D pixel build

PARADOX is an open-world, story-driven action RPG. This folder holds the **2D
pixel build** of PARADOX: a complete, playable pixel-art continent drawn on a
Canvas 2D buffer with React UI on top. It shares the PARADOX name, title
treatment and pixel-art direction with the 3D build in `../PARADOX-3D/`.

Five regions surround one buried record. You explore the Still Quarter and the
four lands around it, fight anomalies, read what the land keeps, and decide
which version of it walks away.

| Document | What it covers |
| --- | --- |
| `README.md` (this file) | Overview, run steps, content, saves, structure |
| [`PIXEL_ART.md`](PIXEL_ART.md) | The pixel pipeline, palette, grade, ink outlines, sprites and dungeon light |
| [`CHARACTERS.md`](CHARACTERS.md) | The ten established characters, their sheet looks, roles and palettes |
| [`CONTROLS.md`](CONTROLS.md) | Every key, mouse button and menu option |
| [`QA.md`](QA.md) | Checks run, results, the bug found and fixed, and open gaps |
| `../PARADOX-3D/README.md` | The 3D game build (the game direction) |
| `../docs/` | Unity target module documents (module 8, module 9, performance standard) |

## Run

```bash
cd PARADOX
npm ci
npm run dev      # Vite dev server, default http://localhost:5173/
npm run build    # production bundle in dist/ (single inlined index.html)
npm run preview  # serve the production bundle
```

Stack: Vite 7, React 19, TypeScript 5.9, Tailwind CSS 4. The world is drawn on
a canvas by `src/game/engine.ts`; menus, HUD and modals are React components.
Use a current Node LTS release (Vite 7 needs Node 20.19+ or 22.12+).

The production build is one self-contained `dist/index.html` (about 769 kB,
226 kB gzip).

## What is in the build

### The continent

The world is 4800 × 4800 world units. A 24 × 24 fog grid records what you have
charted. Regions meet along four cardinal roads out of the Still Quarter.

| Region | Id | Centre | Look | Landmarks and sites |
| --- | --- | --- | --- | --- |
| The Still Quarter | `settlement` | (2400, 2400) | Sunlit olive meadow, warm plaza, lanes, houses, townsfolk | Still Quarter plaza and marker, Buried Sanctum entrance, Ashgate, Overlap Span |
| Ash-Silt Reach | `desert` | (860, 2400) | Ochre dunes, oasis, palms, ruins | Silt Oasis, the Sun-Bleached Sanctum entrance, desert elite |
| Emerald Canopy | `rainforest` | (2400, 860) | Deep emerald canopy, river, waterfall, moss ruins | Canopy pool and falls, Whispering Cavern entrance, rainforest elite |
| The Split Mesa | `fractured` | (3940, 2400) | Slate-violet slabs, cracks, rifts | Mesa waystone, rifts, fractured elite, mirror puzzle |
| Tideglass Coast | `coast` | (2400, 3940) | Sea-moss ground, teal sea, wetlands, harbor | Tideglass harbor, bridges, sea wall, coastal houses |

Each region has its own ground wash, weather pattern (clear, mist, haze,
drizzle, canopy mist, sea mist), ambient tint and colour chord for the audio.

### Characters

The ten established Paradox Class characters are listed with their reference
sheet looks in [`CHARACTERS.md`](CHARACTERS.md), with the sheet image in
`assets/characters/character-sheet.png`. Use that file as the visual authority
for character art and names.

- Three playable characters: **Jon Lee Han** (The Son of Good, ability Overlap
  Rift), **Vivian Smith** (The Auroral Witness, ability Choice-Sight), **Yu Van
  Goh** (The One Who Holds Nothing, ability Irrelevance). Each has a distinct
  model, palette and silhouette, and its own bound equipment.
- **Karim** (The Sands of Borrowed Time) appears as an echo.
- Story NPCs: Orin the caretaker, Maren the surveyor, Dax the harbor guard.
- Regional population NPCs follow daily schedules, walk to activity stops and
  talk about their region and current task. Population density (low / medium /
  high) caps how many are active near the player: 7 / 11 / 15.
- A character roster and codex track everyone you have met.

### Enemies and bosses

- Common enemies: **Vector** drone, **Hunter** stalker, **Corrupted** beast.
  Each has its own body, attack windup, recoil and death fall.
- Elites (bosses) for the desert, rainforest and fractured regions have their
  own drawn bodies: armoured brute, rooted guardian and split floating torso.
  They are 1.32x scale, have two phases, a ground rune, hit shake and death
  fall. Stabilizing all three opens the Confluence Passage on the southeast
  coast.

### Dungeons

Four interiors share one room, corridor, door, puzzle, trap and collectible
system (`src/game/dungeons.ts`, `src/game/dungeonRenderer.ts`).

| Dungeon | Place | Entry (world x, y) | Gate |
| --- | --- | --- | --- |
| The Buried Sanctum | Still Quarter north lane | 2185, 2010 | Open (secret wall reveal) |
| Whispering Cavern | Emerald Canopy, behind the falls | 1620, 920 | Open |
| Sun-Bleached Sanctum | Ash-Silt Reach | 1180, 1750 | Solve the desert chamber puzzle `puz_desert_chamber` |
| Buried Archive Annex | Settlement fringe | 2525, 2220 | Carry `item_sanctum_key` |

Each dungeon has an entry room, connected rooms and corridors, puzzle stones
(sundial, prism, cog), doors, at least one trap, enemies, optional elites,
collectibles (records, tokens, equipment), room-by-room journal progress and a
completion reward. Stand in the entry room and press **F** to leave.

### Systems

- **Combat**: three-hit combo (LMB), ability (E / K / RMB), dodge with perfect
  evade (Space / Shift), block with perfect block (hold Alt), contextual shift
  (Q / Tab), front/rear/guard damage rules, counter windows.
- **Progression**: XP, levels, shards, insight, per-character upgrades, shared
  pack items (Quiet Salt Tonic, keys, tokens).
- **Inventory and shop**: equipment for each character (weapon, garment,
  keepsake), upgrades, merchant stock bought with shards.
- **Quests**: main quest line, character quests, region quests, side quests and
  quest chains. The journal lists active, completed and tracked quests.
- **Codex**: records, lore, roster, dungeon journal, controls reference.
- **Continent Atlas** (`M`): region badges, pixel chart grid with fog, legend,
  current location, region guide, Waystones (fast travel) and charted
  landmarks.
- **World life**: day phases (dawn, day, dusk, night, 7-minute loop), weather
  windows, ambient events, fireflies, canopy and water effects, wading in
  shallow water at 0.55x speed, seals and world puzzles.
- **Audio**: procedural region chords, UI, combat, pickups, puzzle and anomaly
  sounds, mute toggle.

### Pixel presentation

The whole world is drawn through a low-resolution pixel pass, then crisp text
is drawn on top. In short:

- 64-colour continent palette in ordered ramps, no dithering.
- Saturation 1.14, contrast 1.07 with a warm bias, soft S-curve.
- Dark navy ink outline on strong luminance edges.
- Pixel grid height 180 / 240 / 320 px for low / medium / high quality.
- Redrawn clumped trees, timber houses, moss ruins, bridges and pixel ground
  detail.
- Dungeon lighting: blue multiply shadow, warm ember pool around the player and
  exit, cold crystal glints on uncollected objects.
- Crisp full-resolution overlay for prompts, names, speech bubbles, floating
  numbers, EXIT and plaza labels.

Details, values and tuning notes are in [`PIXEL_ART.md`](PIXEL_ART.md).

### Title menu and settings

`src/components/TitleMenu.tsx` is a cinematic title screen over the live Still
Quarter scene: emblem, kicker `PARADOX · 2D PIXEL BUILD`, large `PARADOX`
wordmark, tagline, premise and numbered rows.

- **Continue** appears only when a save exists.
- **New Game** replaces the old save.
- **Settings**: graphics quality (low / medium / high), population density
  (low / medium / high), audio mute.
- **Credits**: stack, build name and draft-content note.

The same settings are reachable from the pause menu (`Esc`) during play.

## Controls

WASD or arrows run · hold Ctrl to walk slowly · LMB combo attack · RMB / E / K
character ability · Space / Shift dodge · hold Alt block · Q / Tab contextual
shift · F interact (NPCs, puzzles, clues, doors, dungeon entrances and exits) ·
R use Quiet Salt Tonic · 1 / 2 / 3 switch Jon / Vivian / Yu · M Continent Atlas
· I or C inventory and shop · L or J journal and codex · Esc pause and
graphics quality.

Full table in [`CONTROLS.md`](CONTROLS.md).

## Save data

Stored in browser `localStorage`.

| Key | Content |
| --- | --- |
| `paradox_evolution_save_v2` | The save file, JSON, `version: 2` |
| `paradox_evolution_quality_v2` | Graphics quality: `low`, `medium`, `high` |
| `paradox_population_density_v1` | Population density: `low`, `medium`, `high` |

The save stores: active character, unlocked characters, position, level, XP,
shards, insight, upgrades, per-character equipment (strictly filtered by owner
on load), shared items, stabilized sites, discovered Waystones, landmarks and
lore, collected caches, opened seals, solved world puzzles, dungeon flags
(found, cleared, rooms, traps, doors, puzzle states, collectibles), discovered
chambers, NPC talk counts, flags, tracked quest, fog grid, play time, chapter
state and discovered characters.

Behaviour:

- The game saves after meaningful actions: dialogue choices, purchases, pickups,
  quest rewards, waystone use, doors, puzzle clicks, dungeon entry and exit,
  region changes, and similar events.
- A save always resumes **in the overworld**. If you save inside a dungeon, the
  entrance position is stored, and Continue puts you back at that entrance.
- Loading rebuilds the world, restores flag-backed dungeon state, re-evaluates
  completed quests so rewards are not granted twice, removes transient interior
  spawn markers, and fails quietly to a fresh state if the stored JSON is
  unreadable.
- To wipe progress, clear the site's local storage in the browser, or press New
  Game.

The save format and keys are unchanged from the earlier 2D build.

## Project structure

```
PARADOX/
  index.html               page shell, title, star favicon, fonts
  package.json             name paradox-2d, scripts: dev / build / preview
  vite.config.ts           Vite + React + Tailwind + single-file build
  README.md                this file
  CHARACTERS.md            character reference sheet roster and looks
  assets/characters/       character-sheet.png (recreated reference sheet)
  PIXEL_ART.md             pixel pipeline and art direction
  CONTROLS.md              full controls reference
  QA.md                    checks, results, known gaps
  qa/                      screenshots from QA passes
  src/
    App.tsx                mounts the canvas and engine, routes modals and HUD
    index.css              Tailwind, fonts, .pixel-canvas, glass panels
    main.tsx               React entry
    components/
      TitleMenu.tsx        PARADOX title menu and settings
      WorldMapModal.tsx    Continent Atlas
      CodexModal.tsx       journal, quests, records, roster, controls
      InventoryModal.tsx   equipment, upgrades, shared pack
      ShopModal.tsx        merchant stock
      CharacterPreview.tsx catalogue character preview
      DialogueBox.tsx / HUD.tsx / Modals.tsx / Portraits.tsx
    game/
      engine.ts            game loop, input, saves, quests, combat, interaction
      renderer.ts          world render, overlay render, interior render, lighting
      envRenderer.ts       terrain cache, washes, trees, houses, ruins, bridges
      pixelPass.ts         low-res buffer, grade, palette snap, ink outline, upscale
      labelState.ts        shared switch that defers world labels to the overlay
      dungeonRenderer.ts   interior rooms, doors, traps, puzzles, floor props
      dungeons.ts          dungeon catalog and layout helpers
      characterRenderer.ts playable, NPC and enemy bodies, name tags, effects
      populationRenderer.ts regional NPC bodies, tags and activity bubbles
      characterAnim.ts / characterVfx.ts / characterCatalogueRenderer.ts
      characters.ts        playable characters, roster, equipment, upgrades
      narrative.ts         regions, quests, dialogue, records, opening
      population.ts        regional NPC catalog, roles, schedules, chain notes
      systems.ts           quest and chain evaluation
      world.ts             world build, terrain, water, fog, regions streamed
      types.ts             shared types
      audio.ts             procedural audio
  dist/                    production build output (not tracked)
  node_modules/            dependencies (not tracked)
```

## QA summary

Latest pass: `npx tsc --noEmit` and `npm run build` pass. In the cloud browser
at 1280×720: save/load round trip restored every checked value; saving inside a
dungeon now resumes at the entrance (a bug found and fixed in this pass); all
four dungeons enter through the real F prompt, move, show crisp prompts and exit
back to their world entrances; no page errors.

Screenshots and full details are in [`QA.md`](QA.md). Not rechecked after the
pixel pass: a full elite boss fight, and touch or mobile layouts.

## Notes and limits

- Region names, dungeon content and several story records are marked
  `[Proposal]` in game and in code. They are draft material, not approved canon.
- The 2D build is the test and reference build for rules and content. The 3D
  build in `../PARADOX-3D/` is the game direction.
- The pixel pass lowers world resolution on purpose. Fine text is never
  rasterised into the pixel buffer; it is drawn afterwards at full resolution.
