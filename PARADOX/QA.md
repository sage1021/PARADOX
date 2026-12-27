# PARADOX 2D — QA Report

Date: 24 December 2026 (Phase 1/2 passes), 26 December 2026 (Phase 2 comprehensive
audit and Phase 3 validation). Build: PARADOX 2D pixel build, `package.json` name
`paradox-2d`.

## Phase 4B — Regional enemy and boss sprite integration

### Scope and implementation

- Added eight supplied PNG sprite sheets under `public/assets/enemies/` and configured them in `src/game/enemySprites.ts`.
- Added lazy, shared image loading and state-driven idle, movement, running, attack, damage, death, special, and phase-transition clips. Clip rows, frame counts, speed, sheet grid, scale, and looping are metadata; death and event clips are one-shot.
- `characterRenderer.ts` uses the sprite renderer for supported kinds and retains its existing category drawing as an asset-failure/loading fallback.
- Mapped Dune Stalker, Sand Burrower, and Ash Sentinel into Ash-Silt Reach spawns. Mapped Thornback, Root Crawler, and Moss Guardian into Forest Territory spawns.
- Dune Stalker uses the existing aggressive corrupted-creature chase and charge loop with faster regional stats. Sand Burrower has a below-surface approach state, player emergence telegraph, and exposed strike windup. Thornback and Root Crawler retain aggressive corrupted-creature behavior; Ash Sentinel and Moss Guardian use the defensive elite guard cycle.
- Existing anomaly bosses remain in the current encounter/reward flow: Sand-Bound Warden uses `elite_desert`; Ancient Rootmother uses `elite_rainforest`. Both retain the existing 50% phase transition and defeat/reward path. Rootmother has distinct telegraphed root circles, seed volleys, and root-line rushes; Warden retains the existing radial and charge patterns.
- Collision and combat hit areas remain the existing gameplay radii and telegraph/projectile systems. Sprite scale does not change gameplay collision dimensions.
- Sheets are static public assets and load only when a matching enemy is drawn. Keeping them outside the bundled JavaScript avoids inlining about 48 MB of PNG data into the single-file HTML.

### Asset inventory

| Character | Sheet | Status |
| --- | --- | --- |
| Sand-Bound Warden | `assets/enemies/sand-bound-warden.png` | Available; configured |
| Dune Stalker | `assets/enemies/dune-stalker.png` | Available; configured |
| Sand Burrower | `assets/enemies/sand-burrower.png` | Available; configured |
| Ash Sentinel | `assets/enemies/ash-sentinel.png` | Available; configured |
| Thornback | `assets/enemies/thornback.png` | Available; configured |
| Root Crawler | `assets/enemies/root-crawler.png` | Available; configured |
| Moss Guardian | `assets/enemies/moss-guardian.png` | Available; configured |
| Ancient Rootmother | `assets/enemies/ancient-rootmother.png` | Available; configured |

All eight files decode as RGBA PNGs at 2688×1512 with transparent pixels. Their sheet layouts are configured as 8×9 cells with per-character frame counts and animation rows. Runtime image-dimension checks fall back to the existing renderer when a configured frame exceeds the loaded asset.

### Verification and limitations

- `npm ci`: passed.
- `npm run build`: passed after the final correction; single-file HTML is 799.55 kB (234.61 kB gzip), with PNG sheets emitted as separate static files.
- `npx tsc --noEmit`: passed.
- All eight public asset URLs returned HTTP 200. Each PNG was fully zlib-decoded and verified as transparent RGBA 2688×1512 data.
- A stub-canvas sprite-state harness passed for idle, phase one-shot and return, movement, damage one-shot and return, attack, death, Sand Burrower underground/emergence clip selection, image reuse, and horizontal flip. This validates renderer state selection and crop bounds in the harness; it does not validate appearance in the game canvas.
- Source inspection confirms both anomaly sites instantiate their configured bosses, both bosses use the existing 50% phase threshold, defeat grants the existing enemy rewards, and site stabilization grants the existing site rewards. These encounter and reward flows were not played in-game.
- Attack state inspection: windup selects attack/special clips; projectile and telegraph attacks resolve when windup expires; charge damage is handled by the existing charge collision check. Sand Burrower enters its translucent below-surface state, telegraphs emergence, then switches to the strike clip. These timing paths were not verified against live gameplay damage.
- In-game captures are available for all eight characters in `qa/phase4b-*.png`. These show enemy sprites on the game canvas; they are evidence of capture only, not a complete visual review of sprite crop, scale, positioning, facing, layering, or every animation. Some frames include HUD overlays, notifications, or nearby enemies.
- A browser check of the Sand Burrower returned `idle` and then `patrol`; it did not verify a live burrow-to-emergence attack or player damage. Do not treat the idle capture as evidence of emergence timing.
- Full encounter completion and live combat damage timing remain unverified. Save/load and regressions outside these two regions were not rerun.
- PNGs remain large at about 48 MB total. They are lazy-loaded as separate assets, but transfer/storage size has not been reduced.

### Character status

All eight are **PARTIALLY COMPLETE**. In-game captures exist for all eight, but they do not certify animation, alignment, or complete combat behavior.

| Character | Sheet and code status | Combat path | Visual verification / remaining issue |
| --- | --- | --- | --- |
| Sand-Bound Warden | Sheet decodes and URL returns 200; `elite_desert` uses its configured clips. | Existing elite multi-pattern boss, 50% phase change, enemy and site rewards. | Capture exists (`qa/phase4b-sand-bound-warden.png`); crop, scale, telegraph alignment, and phase appearance are not certified. |
| Dune Stalker | Sheet decodes and URL returns 200; regional kind is registered. | Fast corrupted-creature chase and charge. | Capture exists (`qa/phase4b-dune-stalker.png`); scale, facing, and attack timing are not certified. |
| Sand Burrower | Sheet decodes and URL returns 200; underground and emergence clips are selected by state. | Burrow approach, emergence telegraph, strike windup, then existing charge damage. | Idle capture exists (`qa/phase4b-sand-burrower-idle.png`). Browser state returned `idle` then `patrol`; emergence appearance and damage remain unverified. |
| Ash Sentinel | Sheet decodes and URL returns 200; elite kind is registered. | Existing defensive elite guard and multi-pattern attack cycle. | Capture exists (`qa/phase4b-ash-sentinel-idle.png`); sprite anatomy versus collision radius is not certified. |
| Thornback | Sheet decodes and URL returns 200; regional kind is registered. | Existing aggressive corrupted-creature chase and charge, with ward. | Capture exists (`qa/phase4b-thornback-idle.png`); armor silhouette, scale, and contact alignment are not certified. |
| Root Crawler | Sheet decodes and URL returns 200; regional kind is registered. | Existing stalking and telegraphed charge behavior. | Capture exists (`qa/phase4b-root-crawler-idle.png`); crawling silhouette and ambush readability are not certified. |
| Moss Guardian | Sheet decodes and URL returns 200; elite kind is registered. | Existing defensive elite guard and multi-pattern attack cycle. | Capture exists (`qa/phase4b-moss-guardian-idle.png`); scale, facing, and guard animation are not certified. |
| Ancient Rootmother | Sheet decodes and URL returns 200; `elite_rainforest` uses its configured clips. | Distinct seed ring, seed volley, root-line rush, 50% phase change, enemy and site rewards. | Capture exists (`qa/phase4b-ancient-rootmother.png`); crop, phase animation, attack telegraphs, and encounter rewards remain unverified. |

## Phase 3 — Gameplay Validation, Save-System Integrity & Final QA (26 December 2026)

The full report is in [`AUDIT_PHASE3.md`](AUDIT_PHASE3.md). Quick summary:

- **Automated:** `npx tsc --noEmit` exit 0; `npm run build` exit 0, single-file
  `dist/index.html` 792.68 kB (232.45 kB gzip). No automated test framework
  exists in `PARADOX/package.json`.
- **All gameplay checks were automated browser checks** (cloud Chromium driven by
  Playwright, dev server, 1280 × 720 unless a mobile viewport is named; real
  keyboard and mouse input for prompts, movement, attacks, abilities, dodge,
  doors, puzzles, collectibles and UI clicks; `window.__paradox` only for test
  setup and state verification). No human manual playthrough was done.
- **Save schema v3 (approved change):** key stays `paradox_evolution_save_v2`,
  `SAVE_VERSION = 3`, new optional `characterStates` with `{ hp, maxHp, downed }`
  per playable character. Both autosave and manual save stage to
  `paradox_evolution_save_v3_pending`, verify, write the primary and verify,
  then remove the pending copy. Loading prefers a valid primary, promotes a
  valid pending copy when the primary is corrupt or missing, refuses future
  versions, sanitises invalid HP/downed values, migrates v2 saves to full HP and
  keeps all old flags, currency, equipment, lore and progress.
- **Tested and passed:** all three overworld elite bosses defeated with real
  input (states, phases, telegraphs, rewards, completion, persistence); four
  dungeon entrances/exits, traps, puzzles, collectibles, enemy cleanup and
  defeat recovery; perfect evade vs normal dodge timing and outcomes; save
  create, HP/downed restore, v2 migration, invalid values, future version,
  missing/corrupt/failed writes, pending recovery, manual Rest & Save and shop
  purchase; audio context, pad, SFX, mute and audio-failure survival; mobile
  layouts at 390 × 844, 360 × 740, 768 × 1024 and 844 × 390; performance and
  regression checks.
- **Defects found and fixed in Phase 3:** dungeon exit kept spawned interior
  enemies and interior enemy lookup used bounds overlap (now filtered by
  dungeon prefix and despawned on exit/defeat); mobile HUD overlaps at phone
  widths (top character slots vs menu column/minimap, region banner vs HUD,
  quest tracker vs interact prompt/action bar); landscape phone title menu top
  clipped by vertical centring.
- **Not verified:** real phone/touch hardware, real low-end hardware
  performance, audible audio quality (cloud browser has no audio output). A
  human manual playthrough was not done. A full optional dungeon elite kill was
  not repeated (spawn/aggro/damage only); optional elites use the same enemy
  system.
- **Assessment:** CONDITIONAL PASS (all required automated and browser checks
  passed; hardware, touch and audible-audio validation remain unverified).
- **Evidence:** `qa/phase3-*.png` (18 screenshots).

## 0. Phase 2 comprehensive audit (26 December 2026)

The full audit report is in [`AUDIT_PHASE2.md`](AUDIT_PHASE2.md). Quick summary:

- **Automated:** `npx tsc --noEmit` exit 0; `npm run build` exit 0, single-file
  `dist/index.html` 789.26 kB (231.40 kB gzip). No automated test framework
  exists in `PARADOX/package.json` (scripts: dev, build, preview).
- **Browser (cloud Chromium, Playwright, 1280 × 720):** passed for movement,
  character switching, combat basics, shop / equipment / upgrade / quest reward
  once-only, all four dungeon entrances and exits, save/load round trip, and
  save failure handling. Two defects were found and fixed during testing:
  hidden NPC name tags still drawn for unlocked characters, and the unreadable-
  save lock being cleared by the fresh-session fallback. Both were re-tested.
- **Cloud performance:** 60 fps idle at low / medium / high quality and during a
  six-enemy combat stress at high quality; canvas 1280 × 720, pixel grid
  640 × 360 block 2 at high; JS heap 32.4 / 91.2 / 175.5 MB after switching low /
  medium / high, 184.9 MB after combat; no console errors or warnings.
- **Not re-tested in Phase 2:** full elite boss fights and boss rewards, dungeon
  traps and enemy encounters, perfect-evade as a distinct outcome, audio output,
  real low-end hardware, mobile / touch layouts.
- **Character canon:** corrected; see `CHARACTERS.md` and `AUDIT_PHASE2.md`.
  Evidence screenshots: `qa/phase2-*.png` (27 files).
- **Final assessment:** CONDITIONAL PASS.

## 1. Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` in `PARADOX/` | Pass, exit 0 |
| Production build | `npm run build` in `PARADOX/` | Pass, exit 0, `dist/index.html` 768.56 kB (225.78 kB gzip) |

The checks were run after the cleanup and after the save fix described below.

## 2. Browser checks

Environment: cloud browser (Chromium) driven with Playwright, viewport
1280 × 720, dev server `npm run dev -- --port 3001 --host 0.0.0.0`, page loaded
through the preview hostname. Engine state was read and set through the
dev-only handle `window.__paradox` where a test needed a specific setup; all
entrances, prompts, movement and exits used the real input path.

### Title and presentation

| Check | Result |
| --- | --- |
| Browser title | `PARADOX — The Pixel Continent · 2D` |
| Fresh start, empty local storage | Title phase, no save, no Continue button; rows show New Game, Settings, Credits |
| Pixel grid at high quality | 640 × 360, block 2 |
| Pixel grids at low / medium quality (earlier pass) | 320 × 180 block 4; 427 × 240 block 3 |
| Frame rate while playing | 60 fps |

Earlier pass, same build: New Game; movement +140 units; mouse attack;
ability key; `M` opens the atlas and `Esc` returns to play; atlas fast travel
to Silt Oasis lands at (1320, 2357) in `desert`; Buried Sanctum entry with
crisp EXIT and prompt; no page errors.

### Save and load

All checks used save key `paradox_evolution_save_v2`.

1. **Fresh save absent.** After `localStorage.clear()` and reload: title,
   `hasSave = false`, no Continue row, storage key is `null`.
2. **Write and read.** New Game, opening dialogue, pick the first choice
   (Take the drifting compass and inspect the square). Set state through the
   harness to unique values: character Vivian, position (2460, 2385), shards
   777, level 4, XP 321, insight 9, flag `qa_save_marker`, lore marker
   `qa_lore_marker`, Waystone 0 discovered, Vivian unlocked. Call save. Stored
   JSON has `version: 2` and holds every value: `activeChar: vivian`,
   `unlockedChars: [jon, vivian]`, position, shards, level, XP, insight, both
   markers.
3. **Continue.** After reload the title shows `01 CONTINUE`, `02 NEW GAME`,
   `03 SETTINGS`, `04 CREDITS`. Continue restores the saved state: phase
   playing, active character Vivian, position (2460, 2385), region
   `settlement`, both markers true, Waystone 0 discovered, both characters
   unlocked. Shards, level, XP and insight differed from the manual values by a
   known amount because the running game awarded a quest reward and a level-up
   for the fabricated state before the reload; the value in storage and the
   value after Continue match.
4. **Exact round trip.** Stored: shards 4321, insight 7, flag `qa_roundtrip`,
   position (2390, 2330), character Vivian, unlocked `[jon, vivian]`, lore
   marker. After reload and Continue: shards 4321, insight 7, flag true,
   position (2390, 2330), character Vivian, unlocked `[jon, vivian]`, lore
   marker true. Exact match.
5. **Save inside a dungeon.** Found bug, fixed, re-checked. Details below.

#### Bug found and fixed: saving inside a dungeon

- Before: enter the Buried Sanctum, move to interior position (600, 210), save.
  The stored position was the interior coordinate (600, 210). After reload and
  Continue the player appeared in the overworld rainforest at (600, 210),
  far from the entrance, because loading always resumes in the overworld.
- Cause: `saveGame()` stored `playerX` / `playerY` directly, without noting
  that they were interior coordinates.
- Fix in `src/game/engine.ts`: when `interior.activeId` is set, the save stores
  `interior.returnX` / `interior.returnY` (the entrance position) instead. Save
  format, keys and version are unchanged.
- After: enter the Buried Sanctum from (2185, 2010), move to (600, 210), save.
  Stored position is (2185, 2010). After reload and Continue the player is at
  (2185, 2010) in `settlement`, `inDungeon = false`, `dungeonFound_dungeon_sanctum`
  is true and the test flag survives.

### Dungeon sweep

Each dungeon was entered from the world with the real `F` key after placing the
player at its entrance. Movement used the real `D` key for 450 ms. Exit was
used with `F` at the entry-room beacon after walking back.

| Dungeon | Region | Gate used | Entry prompt | Spawn (x, y) | Move Δx | Exit prompt | Exit (x, y) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| The Buried Sanctum | settlement | none | `Investigate: The Buried Sanctum` | 290, 210 | +155 | `Leave The Buried Sanctum` | 2185, 2010 |
| Whispering Cavern | rainforest | none | `Investigate: Whispering Cavern` | 240, 170 | +155 | `Leave Whispering Cavern` | 1634, 920 |
| Sun-Bleached Sanctum | desert | solved `puz_desert_chamber` | `Investigate: Sun-Bleached Sanctum` | 310, 220 | +160 | `Leave Sun-Bleached Sanctum` | 1180, 1750 |
| Buried Archive Annex | settlement | `item_sanctum_key` in shared pack | `Investigate: Buried Archive Annex` | 250, 170 | +156 | `Leave Buried Archive Annex` | 2525, 2220 |

Notes:

- After walking east inside the Sun-Bleached Sanctum and the Buried Archive
  Annex, the prompt changed to `Turn Sunlet A` and `Turn Cog A`, so puzzle
  devices inside the rooms answer the interact key.
- Each exit returned the player to the entrance area in the correct region.
- Pixel grid during interior checks: 640 × 360, block 2, high quality.
- No page errors during the sweep.

### Cleanup review (fresh eyes)

The uncommitted pixel-art changes were reviewed and simplified:

- Removed the dead dither path from `pixelPass.ts` (unused `BAYER4` table,
  `PIXEL_DITHER_STRENGTH`, and per-pixel dither offset) and replaced the
  repeated clamp code with `clamp255` and `sCurve` helpers. The grade output is
  the same; the file is shorter and easier to read.
- `ParadoxRenderer.render()` returns `void` again; its `RenderState` return
  value was ignored everywhere.
- Added `ParadoxRenderer.getEntryRoom()` so the interior EXIT beacon and the
  crisp EXIT label use one lookup instead of two copies.
- NPC tag placement now lives in one shared `drawNpcLabel()` function used by
  both the low-res world pass and the crisp overlay; the three duplicated
  anchor branches are gone.
- Corrected comments that still mentioned dithering.

### Character sheet look pass (sprites and portraits)

Jon, Yu and Vivian draw from the new `src/game/characterModels.ts`; the old
inline models were removed from `characterRenderer.ts`. Their HUD and dialogue
portraits in `src/components/Portraits.tsx` were redrawn to match
`assets/characters/character-sheet.png`. Gameplay, stats, rigs, poses, VFX and
controls were not changed.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` after the renderer swap | Pass, exit 0 |
| Inventory character preview, Jon | Black leather biker jacket open over a black shirt, silver zips and buckle, silver pendant, black cargo trousers |
| Inventory character preview, Vivian | Dark skin, black locs, gold hoops, cream puff sleeves, black vest with gold buttons, gold necklace and chain belt, black skirt with gold hem |
| Inventory character preview, Yu | **Superseded in Phase 2:** this earlier row showed the black outfit. Yu is now white: white high-collar tunic with brass frog-clasp buttons, white sash, baggy white trousers and a grey key at the waist (see `phase2-catalogue-yu.png`, `phase2-inventory-yu.png`) |
| HUD name plate and portrait for the three | Portrait icon matches the new look; name, HP and domain text unchanged |
| World sprites, all three switched in the Still Quarter | New outfits render at 640 × 360 grid, block 2, 60 fps, no page errors |
| World NPC `npc_vivian` at coast (2400, 3420), fresh save, Jon active | New model: dark skin, black locs, cream sleeves, gold accents; prompt `Speak to Vivian Smith` |
| World NPC `npc_yu` at fractured (3340, 2340), fresh save, Jon active | New model: black tunic with sash; prompt `Speak to Yu Van Goh`; fps 60 |
| Dialogue box portrait (talked to both NPCs with `F`) | New Jon and Yu portraits show in the dialogue box; no page errors |

### Pose and equipment pass (new character models)

Checked in the inventory character preview (Front, Side and Back angles; Idle,
Walk, Run, Atk, Skill, Dog and Hit poses) for all three characters, with the
default kit and the alternate equipment equipped through `equipItem`.

| Check | Result |
| --- | --- |
| Jon, default kit (knuckles, jacket, pendant), all poses and angles | Walk, run, attack and ability poses read correctly; knuckles, strike arc and pendant tag draw |
| Jon, Mended Traveller’s Greatcoat, Split-Edge Shortblade, Two-Halves Tag | Long coat hem, shoulder mantle with silver stitch, blade and pendant draw in walk, attack, ability and back view |
| Vivian, default kit (stylus, brooch), all poses and angles | Locs, hoops, puff sleeves, vest, skirt hem and stylus draw in walk, attack and ability (eye flash present) |
| Vivian, Refracted Brass Caliper and Cracked Horizon Lens | Twin brass prongs with prism, chest lens and raised ability pose draw correctly |
| Yu, Empty Hands and Blank Key-Blank, all poses and angles | Tunic, frog clasps, sash tails, key and empty-palm ability circles draw correctly |
| Yu, Unmarked Silver Band | Ring and attack echo ring draw at the right hand in idle, attack and ability |

Fixed in this pass (`src/game/characterModels.ts`):

- Vivian, back view: the hanging locs were drawn behind the body and hidden.
  They are now drawn again over the back.
- Vivian, back view: the gold vest buttons and the necklace showed on her back.
  They are now drawn only in front view.
- Jon, heavy coat: the silver pendant and tag were covered by the shoulder
  mantle. The pendant is now drawn after the mantle.
- Yu, back view: the collar frog button showed on the back of the collar. It is
  now drawn only in front view.

Not rechecked in this pass: in-world pixel-grid screenshots of these poses (the
preview draws the same models without the pixel pass), the death pose, and
blade hit-flash frames.

## 3. Screenshots

All in `PARADOX/qa/`. New this pass (1280 × 720):

| File | Content |
| --- | --- |
| `pixel2d-dungeon-sanctum.png` | Buried Sanctum, entry room, blue shadow and ember pool, crisp prompt and EXIT |
| `pixel2d-dungeon-cavern.png` | Whispering Cavern entry with warm light and cave props |
| `pixel2d-dungeon-temple.png` | Sun-Bleached Sanctum entry, prism device, sun symbol |
| `pixel2d-dungeon-lab.png` | Buried Archive Annex entry with cyan laboratory lights |

Character sheet look pass:

| File | Content |
| --- | --- |
| `sheet-jon-preview.png` | Inventory character preview, Jon |
| `sheet-vivian-preview.png` | Inventory character preview, Vivian |
| `sheet-yu-preview.png` | Inventory character preview, Yu |
| `sheet-jon-hud.png` | HUD name plate and portrait, Jon |
| `sheet-vivian-hud.png` | HUD name plate and portrait, Vivian |
| `sheet-yu-hud.png` | HUD name plate and portrait, Yu |
| `sheet-jon-world.png` | In-world sprite, Jon |
| `sheet-vivian-world.png` | In-world sprite, Vivian |
| `sheet-yu-world.png` | In-world sprite, Yu |
| `sheet-vivian-npc.png` | In-world NPC Vivian at Tideglass harbor, near the player |
| `sheet-yu-npc.png` | In-world NPC Yu at the Split Mesa, near the player |
| `sheet-npc-context.png` | Full-screen Split Mesa view with NPC Yu and the HUD |
| `sheet-vivian-dialogue.png` | Dialogue box portrait during the Vivian conversation |
| `sheet-yu-dialogue.png` | Dialogue box portrait during the Yu conversation |

Pose and equipment pass:

| File | Content |
| --- | --- |
| `sheet-pose-jon-walk.png` | Jon walk pose, default kit |
| `sheet-pose-jon-skill.png` | Jon ability pose, default kit |
| `sheet-pose-jon-heavy-blade.png` | Jon with greatcoat, shortblade and pendant (after pendant fix) |
| `sheet-pose-vivian-walk.png` | Vivian walk pose, default kit |
| `sheet-pose-vivian-caliper-skill.png` | Vivian ability pose with caliper and lens |
| `sheet-pose-vivian-back.png` | Vivian walk pose, back view (after locs fix) |
| `sheet-pose-yu-walk.png` | Yu walk pose, default kit |
| `sheet-pose-yu-skill.png` | Yu ability pose, empty hands |
| `sheet-pose-yu-ring-atk.png` | Yu attack pose with the silver band |
| `sheet-pose-yu-back.png` | Yu idle pose, back view (after collar fix) |

From the earlier pixel pass (same build):

| File | Content |
| --- | --- |
| `pixel2d-title.png` | PARADOX title menu with kicker and footer |
| `pixel2d-settlement.png` | Still Quarter plaza, high quality pixel grid |
| `pixel2d-village.png` | Still Quarter meadow with redrawn houses and trees |
| `pixel2d-rainforest.png` | Emerald Canopy waterfall pool, trees and ruins |
| `pixel2d-desert.png` | Ash-Silt oasis, palms and the Overlap Span |
| `pixel2d-fractured.png` | Split Mesa waystone and rifts |
| `pixel2d-coast.png` | Tideglass harbor, coastal houses and bridge |
| `pixel2d-interior.png` | Buried Sanctum lighting |
| `pixel2d-atlas.png` | Continent Atlas modal |
| `pixel2d-quality-low.png` | Low quality grid (320 × 180) |
| `pixel2d-quality-medium.png` | Medium quality grid (427 × 240) |

Older screenshots in the folder (`menu-*.png`, `boss-*.png`, `dungeon-*.png`,
`play-*.png`, `population-*.png`, `water-wade.png`, `chain-*.png`,
`quest-*.png`, `journal-*.png`, `enemies-standard.png`,
`region-population-*.png`) come from earlier passes before the pixel update.

## 4. Not rechecked after the pixel pass

- A full elite boss fight from start to defeat (the bosses were verified in an
  earlier pass before the pixel-art update).
- Touch and mobile layouts at phone widths (menu and settings were checked in
  an earlier pass).
- Audio output was not listened to in this pass.
- The Codex, inventory, shop, quest chain and mutation flows were not exercised
  again in this pass; their code paths were not changed by this update.

## 5. How to repeat the key checks

```bash
cd PARADOX
npm ci
npx tsc --noEmit && npm run build
npm run dev -- --port 3001 --host 0.0.0.0
```

In the browser at 1280 × 720:

1. Clear site storage and reload. The title must show New Game, Settings,
   Credits and no Continue.
2. Start New Game, finish the opening dialogue, then enter a dungeon, save by
   interacting with anything, reload, press Continue. You must stand at the
   dungeon entrance, not inside or at interior coordinates.
3. Enter each of the four dungeons with `F`, walk, and press `F` at the entry
   room beacon to leave. The prompt must read `Investigate: <name>` outside and
   `Leave <name>` inside.
4. Check the browser console for page errors.
```
