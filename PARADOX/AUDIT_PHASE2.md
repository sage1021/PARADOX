# PARADOX 2D — Phase 2 Comprehensive Audit, Correction and Validation

Date: 26 December 2026. Scope: `PARADOX/` 2D test harness only. `PARADOX-3D/`
was not modified.

Environment used for every browser test below: cloud browser (Chromium) driven
with Playwright against the dev server (`npm run dev -- --port 3001 --host
0.0.0.0`) through the preview hostname, viewport 1280 × 720 unless stated. Engine
state was read or set through the dev-only handle `window.__paradox` where a
test needed a specific setup. Real keyboard and mouse events were used for
movement, switching, attacks, blocks, dodges, `F` interactions and menu keys.
No real hardware or low-end device was available.

## 1. Repository Baseline

- Repository: `sage1021/PARADOX`, branch `main` at commit `54577e3`
  (`Allow preview host suffixes in Vite config so the 2D preview survives
  workspace resets`). Earlier phase commits in history: `ceb855a`, `b06e248`.
- All Phase 2 changes are **uncommitted** in the working tree; nothing was pushed.
- Target project: `PARADOX/` — React + TypeScript + Vite, canvas game engine
  (`src/game/engine.ts` ~4,180 lines), single-file production build
  (`dist/index.html`), pixel-art low-resolution pass over a crisp overlay.
  `package.json` scripts: `dev`, `build`, `preview`. No test runner is configured.
- Key files: `src/game/engine.ts`, `systems.ts`, `renderer.ts`, `world.ts`,
  `dungeons.ts`, `characters.ts`, `characterModels.ts`,
  `characterCatalogueRenderer.ts`, `characterRenderer.ts`, `types.ts`;
  `src/components/Portraits.tsx`, `CharacterPreview.tsx`,
  `CodexModal.tsx`, `InventoryModal.tsx`; `src/App.tsx`.
- Reference docs read: `README.md`, `CHARACTERS.md`, `QA.md`, `PIXEL_ART.md`,
  `CONTROLS.md`, `assets/characters/character-sheet.png`.
- Starting condition: working title/continue flow, 3 playable characters
  (Jon, Yu, Vivian), 36 world NPCs, 19 enemies, 4 dungeons, 5 regions, map and
  fast travel, inventory/equipment/shop, codex/roster/quests, localStorage save
  `paradox_evolution_save_v2` (version 2). The build was clean before edits.

## 2. Problems Discovered

Verified issues (only issues confirmed in code or a live test):

1. **Yu Van Goh drawn in black clothing.** `characterModels.ts`, the catalogue
   renderer, `Portraits.tsx`, `characters.ts` notes/palette and world NPC
   `npc_yu` all used a black tunic/trousers version. The project owner's
   direction (and the required canon) is white clothing.
   (`character-sheet.png` itself depicts Yu in black; the written direction
   overrides the sheet for Yu.)
2. **Mera did not match canon.** Portrait and catalogue model showed pale skin
   and an ivory/column dress instead of a dark-skinned woman with long wavy
   deep-blue hair, golden eyes and a royal-blue off-the-shoulder gown with gold
   trim, chain belt and patterned hem.
3. **Eelder Myrin read weakly as a wolf.** Eyes/muzzle and portrait did not
   clearly carry the amber-yellow wolf eyes and lighter grey muzzle from canon.
4. **Milo's catalogue model/portrait were wrong.** He showed goggles and a green
   jacket. Canon: no goggles anywhere; white cropped jacket, dark shorts, silver
   mechanical limbs, bright blue eyes. (Grep found no goggles in the old models;
   the redesign removes the old generic look and guarantees no goggles in the
   catalogue/preview/portrait.)
5. **Tessa's catalogue model/portrait were wrong.** She wore a generic
   adventurer tunic. Canon: dark bib overalls with paint stains over a cream
   shirt, sketchbook, no bow. (Grep found no bow or arrow in the 2D source; she
   now carries a sketchbook in the catalogue model and portrait.)
6. **Ma Caroline lacked her identifying items.** The catalogue model/portrait
   had no brown shoulder bag, no necklace and no walking stick.
7. **World NPCs Julian, Milo and Tessa used generic NPC bodies** with palettes
   that did not match their roster/portrait look.
8. **Cross-region enemy chase.** Live test: a coastal enemy chased the idle
   player from Tideglass Coast into the Still Quarter and killed them at spawn.
   Enemy detection/chase had no region check.
9. **Save loading had no validation.** A corrupt, wrong-shape or future-version
   save could be loaded into broken state and then silently overwritten by the
   next save. There was no backup and no way to start fresh without destroying
   the unreadable file.
10. **Hidden NPC name tag remained visible.** At Tideglass Coast an unlocked
    Vivian NPC was hidden, but her name label still drew in the world.
11. **Save-lock ordering bug introduced during fix and caught in retest:**
    the fresh-session fallback inside `continueGame()` cleared
    `saveLockedByUnreadable` after it had been set, so autosave could overwrite
    the preserved unreadable save. Fixed by setting the lock after the fresh
    start.
12. **Unfinished / non-existent content:** Boris is absent from the 2D build
    (no model, portrait, NPC, dialogue or doc reference; also not found in
    `PARADOX-3D/src`). Nothing was invented. There are no separate
    "perfect evade" or manual menu-save systems distinct from the mechanics
    listed in section 5.

## 3. Corrections Implemented

Source changes (all uncommitted):

- `src/game/characters.ts`: Yu `visualNotes` and palette set to white
  (`coatColor '#ecebe4'`, `innerColor '#d8d4c8'`); Milo notes "no goggles";
  Tessa notes "(no bow or arrow)"; Caroline necklace added. Names, titles, lore
  and stats unchanged.
- `src/game/characterModels.ts`: Yu renderer recoloured white/ivory — tunic,
  trousers, sash, sleeves, gloves, pale boots, brass frog clasps, grey key.
- `src/components/Portraits.tsx`: Yu white tunic; Mera dark skin + royal-blue
  off-shoulder gown with gold trim/belt/hem and wavy deep-blue hair; Myrin
  amber wolf eyes and grey wolf muzzle; Milo white cropped jacket, dark straps,
  silver limbs, blue eyes, no goggles; Tessa dark bib overalls + cream shirt +
  paint stains + sketchbook (no bow); Caroline brown cardigan/shawl, grey-teal
  top, tan skirt, brown bag/strap, necklace, walking stick, white hair.
- `src/game/characterCatalogueRenderer.ts`: Mera, Myrin, Milo, Tessa and
  Caroline models rewritten to the canon above (Mera gown, wolf features, no
  goggles, overalls + sketchbook, bag/necklace/stick). This one `id`-keyed
  renderer now drives the Codex inspector, the inventory preview and the three
  world NPCs.
- `src/game/renderer.ts`: imports `drawCatalogueCharacter`; world NPCs Julian,
  Milo and Tessa draw through it and use the same label function. Hidden NPC
  name tags now skip NPCs that are `hidden` or `hiddenWhenUnlocked` and already
  unlocked (the only renderer change not tied to characters).
- `src/game/world.ts`: NPC palettes aligned: `npc_yu` white, `npc_tessa` dark
  overalls/cream, `npc_julian` navy-charcoal, `npc_milo` white/blue.
- `src/game/engine.ts`:
  - `SAVE_VERSION = 2`, `SAVE_BACKUP_KEY = 'paradox_evolution_save_v2_unreadable_backup'`,
    `saveLockedByUnreadable`.
  - `startNewGame(persist = true)`: explicit New Game replaces the old save and
    clears the lock; internal fresh-session fallback (`persist = false`) does not.
  - `continueGame()`: if `loadGame()` rejects the stored save, the raw save is
    copied to the backup key, a fresh session starts without saving, the lock is
    set **after** the fresh start, and a "Save Could Not Be Read" toast is shown.
    The original save is left in place and never overwritten while locked.
  - `loadGame()`: strict validation and sanitising — refuses non-object JSON and
    future versions (`version > 2`); older/partial valid saves load with
    defaults; clamps numbers; filters unknown characters/equipment/upgrades/
    items/lore/landmarks; rejects equipment not owned by its character;
    reconstructs world flags and fog safely. Save format and key unchanged.
  - `recoverAfterDefeat()` returns cross-region ordinary enemies to their home
    positions.
  - Enemy AI hooks now pass `sameRegion`.
- `src/game/systems.ts`: `EnemyAIHooks.sameRegion`; detection (`seesPlayer`)
  requires the same region; chase cancels/changes to patrol when the player is
  in another region.
- `CHARACTERS.md`: Yu white, Milo no goggles, Tessa no bow, Caroline necklace,
  stale catalogue accent fields corrected, new "Phase 2 canon audit notes"
  section with Boris absence and the data-architecture map.
- `QA.md`: Phase 2 summary added; the earlier black-Yu preview row marked
  superseded.
- `AUDIT_PHASE2.md`: this report.

Nothing in gameplay stats, rigs, poses, VFX, controls, region layout, dungeon
layout, quests or lore was changed. No new characters, dungeons or systems were
added. `PARADOX-3D/` was not touched.

## 4. Character Canon Audit

Representations checked: in-world models (player sprites, world NPCs), Codex
catalogue inspector (live model + poses/angles), inventory preview, roster and
Codex text (`visualNotes`), HUD portrait, dialogue portraits (code + prior
phase screenshots), reference sheet image, `CHARACTERS.md`. Evidence
screenshots in `qa/phase2-catalogue-*.png`, `phase2-inventory-*.png`.

| Character | Canon requirement | Result |
| --- | --- | --- |
| Jon Lee Han | Black clothing kept; hair, face, accessories, tattoo/zips preserved | **Compliant (unchanged).** Catalogue, inventory, world sprites still black jacket/shirt/trousers; hair/face/pendant/gloves unchanged. |
| Yu Van Goh | Clothing must be white; preserve identity/silhouette | **Corrected.** White tunic with brass frog clasps, white sash, baggy white trousers, pale boots/gloves, grey key. Black version removed from playable model, catalogue, inventory, portrait, notes and world NPC palette. |
| Vivian Smith | Black woman; keep dark skin and hairstyle | **Compliant (unchanged).** Dark skin, black locs in high ponytail, gold hoops, cream sleeves, black vest/skirt with gold; verified in catalogue, inventory and world NPC. |
| Boris | Clothing not all black; orange/brown hair; no invented accessories | **Not present in the 2D build.** No representation exists to correct; nothing added. Documented in `CHARACTERS.md`. |
| Mera | Gown, not adventurer clothing; preserve identity | **Corrected.** Royal-blue off-the-shoulder gown with gold trim, chain belt and patterned hem; dark skin, wavy deep-blue hair, golden eyes, gold jewellery in portrait and catalogue model. |
| Eelder Myrin | Wolf, not human | **Corrected / confirmed wolf.** Broad humanoid wolf, dark grey fur, lighter muzzle/chest, amber-yellow eyes, brown hooded cloak; portrait and model aligned. |
| Milo | No goggles anywhere | **Corrected.** White cropped jacket, dark straps/under-shirt, dark shorts, silver mechanical arms/legs, bright blue eyes, no goggles in catalogue model, inventory preview or portrait. World NPC uses the catalogue model. |
| Tessa Gibbins | No bow and arrow | **Corrected.** Dark bib overalls with blue/orange paint stains, cream shirt, sketchbook, no bow/arrow in catalogue model, inventory preview, portrait or world NPC. |
| Ma Caroline | Brown bag, necklace, walking stick, older look | **Corrected.** Brown cardigan/shawl, grey-teal top, tan skirt, white hair pulled back, lined older face, brown shoulder bag with strap, necklace, dark walking stick — portrait and catalogue model. |
| Karim, Julian Rogers | Canon looks | Verified in catalogue screenshots; Julian's world NPC now uses the catalogue model; Karim remains the oasis echo using his own sprite. |

Remaining canon notes: `assets/characters/character-sheet.png` still depicts Yu
in black; the code, docs and screenshots follow the owner's white direction.
The image itself was not redrawn (it is a reference asset). Boris has no 2D
presence at all; adding him would be new content and needs approval.

## 5. Gameplay Regression Results

All rows are browser tests in the cloud Chromium session unless marked
"automated" or "not tested".

| System | Test and observed result | Result |
| --- | --- | --- |
| Movement | Real keys: D +154 x (facing 0°), A −149 x, W blocked by plinth at 49 px (34+15 collision), S +154 y, diagonal (+130, +130); world boundary clamped at y=200; facing direction correct, no reversal. | Pass |
| Movement after switching | Position preserved at (2515, 2515) across Vivian → Yu → Jon → Vivian; no animation/control reversal. | Pass |
| Combat: basic attack | Mouse attack as Yu on dummy `en_d1` (hp 500): 500 → 471. | Pass |
| Combat: three-hit combo | Two more timed clicks: 500 → 471 → 442 → 404; combo step 0 → 1 → 2. | Pass |
| Combat: interruption | Hit during enemy windup: 500 → 458 (1.45×), enemy state `stagger`. | Pass |
| Combat: ability | Yu "Irrelevance" (`E`): 500 → 467 and one zone created. Jon/Vivian ability mechanics were verified in earlier phases; their current numbers were not re-measured in this pass. | Pass (Yu); others not re-measured |
| Combat: enemy windup / telegraph | Windup state observed and interruptible; full enemy moveset not re-tested. | Partial |
| Combat: blocking | Hold Alt, incoming 100 damage → 30 (150 → 120 HP, 70% reduction). | Pass |
| Combat: perfect block | Tap Alt then damage: HP unchanged, `counterWindow` 1.88 s, invulnerability 0.23 s. | Pass |
| Combat: dodge | Space sets `dashTimer` and invulnerability; no damage taken during window. | Pass |
| Perfect evasion | No separate "perfect evade" state/feedback distinct from the dodge invulnerability window was found or measured. | Not separately verified |
| Defeat and recovery | Downed character auto-switches ("Perspective Shifted"); all three downed → phase `defeated` with `RETURN TO WAYSTONE`; button click → phase `playing`, all healed, moved to waystone (2255, 2327). | Pass |
| Character switching | Real keys 2/3/1 after `unlock_vivian` / `unlock_yu`: active Vivian → Yu → Jon → Vivian; position and HP preserved (off-field Jon regenerates 2/s); NPC count 36 and enemy count 19 unchanged; distinct stats (Jon 150/26, Vivian 118/21, Yu 132/29 at level 1). | Pass |
| XP / level progression | Collecting dungeon collectibles and quest rewards raised XP and levels; HUD level updated; stats refreshed. | Pass |
| Shard collection | Dungeon collectibles granted shards (270 → 305 for first, 500 after all); stored and restored. | Pass |
| Shop / equipment | Buy offer 0 at 500 shards: -120, item owned, second purchase returns false with no extra charge and no duplicate; equip blade raised Jon damage 26 → 43 at level 3; equipping Vivian's item on Jon was rejected (blade stayed equipped). | Pass |
| Upgrades | `jon_force` rank 1 cost 35 (380 → 345); ranking up to max rank 3; further purchase at max rank charged nothing; rank and equipment persisted across reload. | Pass |
| Inventory | Inventory panel opens; shows items, equipment, stats and live character preview with equip/unequip; shared items listed. No item-use or unequip edge cases were exercised. | Pass (inspection) |
| Quest reward once | Completing `q_char_tessa` (flag `met_tessa`) granted +105 shards and +65 XP once; repeated `checkQuestCompletions()` and a call after reload granted nothing more. | Pass |
| Boss rewards | Not re-tested in Phase 2 (verified in an earlier pass). | Not tested |
| Enemy AI region gating | Ordinary enemies no longer detect or chase across region boundaries; after defeat, cross-region enemies return home. | Pass (code + live defeat checks) |

## 6. World and Dungeon Results

**Regions.** All five regions loaded and rendered through real teleport/travel
during screenshots and play: Still Quarter (`settlement`), Ash-Silt Reach
(`desert`), Emerald Canopy (`rainforest`), Split Mesa (`fractured`), Tideglass
Coast (`coast`). Each has its own terrain/landmarks look (plaza and houses,
sand/oasis/palms, canopy/waterfall/ruins, fractured rifts/mesa, harbour/bridge).
The region chunk loader loaded the expected neighbours in each location. No
inaccessible area or collision trapping occurred in the tested routes. Full
walk-through of every boundary and route was not repeated in this pass; the
earlier pixel-pass traversal was not contradicted by anything observed here.

**Fast travel / atlas.** `M` opens the Continent Atlas; the Silt Oasis button
was clicked: phase returned to `playing`, player moved to (1320, 2357),
region `desert`, and the game auto-saved at that waystone position. Other
destinations were not separately travelled to during this pass.

**Dungeons.** Each dungeon entered with a real `F` at its overworld entrance,
moved with real `D`, and left with a real `F` at the entry-room beacon:

| Dungeon | Gate used | Entry prompt | Spawn | Exit prompt | Exit position |
| --- | --- | --- | --- | --- | --- |
| The Buried Sanctum | none | `Investigate: The Buried Sanctum` | (290, 210) | `Leave The Buried Sanctum` | (2185, 2010), `settlement` |
| Whispering Cavern | none | `Investigate: Whispering Cavern` | (240, 170) | `Leave Whispering Cavern` | (1634, 920), `rainforest` |
| Sun-Bleached Sanctum | solved `puz_desert_chamber` (set for test) | `Investigate: Sun-Bleached Sanctum` | (310, 220) | `Leave Sun-Bleached Sanctum` | (1180, 1750), `desert` |
| Buried Archive Annex | `item_sanctum_key` in shared pack (set for test) | `Investigate: Buried Archive Annex` | (250, 170) | `Leave Buried Archive Annex` | (2525, 2220), `settlement` |

**Dungeon content checks (Buried Sanctum):**

- Real `F` on collectible `col_sanctum_half_map`: prompt `Read Record`, item
  collected, flag `dungeonCol_dungeon_sanctum_col_sanctum_half_map` set, shards
  +35, lore entry added. Remaining collectibles collected through the same
  `collectDungeonItem` path: shards reached 500, level 5, key token granted
  `item_sanctum_key = 1`, `dungeonCleared_dungeon_sanctum` set.
- Re-entering and exiting grants no second reward (shards stayed 500).
- After reload + Continue: found/cleared/collectible flags, key item and shard
  total all persisted.
- Save inside dungeon: entered Buried Sanctum, moved to (600, 210), saved; the
  stored position was the entrance (2185, 2010); after reload + Continue the
  player stood at the entrance in `settlement`, not in an interior coordinate.
  (This fixed issue is also documented in `QA.md`.)
- Room transitions beyond the entry room, traps, dungeon enemy encounters,
  puzzle solving sequences and the other three dungeons' internal rooms were
  **not** re-tested in this pass; the earlier QA pass verified entry rooms and
  puzzle device prompts (`Turn Sunlet A`, `Turn Cog A`). The save system stores
  dungeon progress only as flags/items; it never reloads inside an interior.

## 7. Save System Results

Storage key: `paradox_evolution_save_v2`; backup key:
`paradox_evolution_save_v2_unreadable_backup`. Save schema/version unchanged
(version 2).

| Scenario | Observed result | Result |
| --- | --- | --- |
| Missing save | `localStorage.clear()` + reload: title phase, `hasSave = false`, no Continue button. | Pass |
| New Game | Starts fresh, writes version 2 save, clears any unreadable-save lock, sets active Jon. | Pass |
| Save + reload + Continue (exact round trip) | Stored and restored exactly: active Vivian, unlocked `[jon, vivian]`, position (2390, 2330), shards 4321, insight 7, level 3, XP 55, custom flag, lore marker, waystone discovery, owned/equipped Vivian lens and keepsake. | Pass |
| Dungeon save | Stores entrance position; Continue resumes at the entrance in the overworld with dungeon flags intact. | Pass |
| Fast-travel auto-save | Fast travel to Silt Oasis wrote the save at (1320, 2357) with no input beyond the map click. | Pass |
| "Rest & Save" prompt | Prompt and key hint observed at the Silt Oasis well in world screenshots; the save write through that exact prompt was not separately triggered (save writes were verified through the engine's save path and fast travel). | Partial |
| Malformed JSON | `{not valid json`: Continue keeps the original raw save, copies it to the backup key, starts a fresh session with a "Save Could Not Be Read" toast, locks saving (`saveLockedByUnreadable = true`), and calling `saveGame()` afterward leaves the original untouched. Explicit New Game replaces it and unlocks saving. | Pass (after lock-order fix; re-tested) |
| Missing fields (`{}`) | Loads safely with defaults: Jon, level 1, 35 shards, position (2400, 2515), default equipment, 150 HP. | Pass |
| Invalid values | Hostile values sanitised: `activeChar: 'hacker'` → Jon; unknown/unlocked characters filtered; `playerX:'abc'`/`playerY:null` → (2400, 2515); negative level → 1; negative shards → 0; `jon_force:99` clamped to max 3; bogus upgrade ignored; invalid equipment arrays rejected per owner; unknown shared items dropped; non-object maps/arrays replaced; fog/strings rejected; tracked quest reset to a valid main quest; playTime negative clamped. | Pass |
| Future version (`version: 3`) | Refused: original kept, copied to backup, fresh session with toast, saving locked; original remains after a subsequent `saveGame()` call. | Pass (after lock-order fix; re-tested) |
| Storage unavailable | With `window.localStorage` replaced by a throwing getter, `saveGame()`, `checkSave()` and `continueGame()` raised no uncaught exception; the session stayed playable and fallback started fresh without persisting. | Pass (no crash) |
| Interrupted save | A mid-write interruption was not simulated. Writes are single `localStorage.setItem` calls; the unreadable-save backup/lock guard covers a truncated or corrupt result on the next load. | Not simulated |
| HP / downed state | The save format has no per-character HP or downed fields; `loadGame()` calls `healAll()`, so Continue always restores full HP. This is existing design; it was documented, not changed, because adding HP to the schema is a design change. | Known limitation |

## 8. Performance Results

Environment: **cloud browser (Chromium), cloud VM, unknown shared CPU/GPU**,
dev server, viewport 1280 × 720, high-quality pixel grid 640 × 360 block 2,
canvas 1280 × 720. Frame counts measured with `requestAnimationFrame` over
~2 s; heap from Chromium's approximate `performance.memory`.

| Scenario | rAF fps | Engine `fps` | JS heap |
| --- | --- | --- | --- |
| Idle / roam, low quality | 60 (121 frames / 2.0 s) | 60 | 32.4 MB |
| Idle / roam, medium quality | 60 | 60 | 91.2 MB |
| Idle / roam, high quality | 60 | 60 | 175.5 MB |
| Combat stress, 6 enemies, high quality, attack + movement | 60 (151 frames / 2.5 s) | 60 | 184.9 MB |

- Pool sizes observed during combat: projectiles 48, particles 140, slashes 12,
  floating texts 24; 36 NPCs with 15 active population NPCs. Pools are
  pre-sized/reused; no growth was seen during the 2.5 s stress.
- Console: no `error` or `warning` messages and no page errors in the perf run
  or the final build validation.
- The heap rise from low → medium → high quality most likely reflects quality
  buffers/terrain caches being rebuilt on `setQuality`; no long-duration leak
  test or GC-forced measurement was done, so this is an observation, not proof
  of a leak.
- These numbers show the 2D build is light on this cloud browser, **not** that
  it meets a low-end hardware target. No physical low-end device, integrated
  GPU, phone, or offline production build was benchmarked in Phase 2.
- Automated build output: `npx tsc --noEmit` exit 0; `npm run build` exit 0,
  single-file `dist/index.html` 789.26 kB (231.40 kB gzip). No automated test
  suite exists.

## 9. Screenshots

All in `PARADOX/qa/`, 1280 × 720 unless stated. New Phase 2 evidence (27 files;
`phase2-dimcheck.png` is a layout-debug frame and not evidence):

Regions (all five):

- `phase2-region-still-quarter.png` — Still Quarter plaza, NPC crowd, HUD.
- `phase2-region-ash-silt-reach.png` — Ash-Silt Reach, oasis/well, waystone toast.
- `phase2-region-emerald-canopy.png` — Emerald Canopy, waterfall, ruins, Milo NPC.
- `phase2-region-split-mesa.png` — Split Mesa, rifts, waystone, Yu NPC.
- `phase2-region-tideglass-coast.png` — Tideglass Coast harbour and bridge.

Characters and selection/catalogue (10 catalogue entries + inventory per playable
character + roster):

- `phase2-catalogue-jon.png`, `phase2-catalogue-yu.png` (Atk pose),
  `phase2-catalogue-vivian.png`, `phase2-catalogue-karim.png`,
  `phase2-catalogue-julian.png`, `phase2-catalogue-mera.png` (Walk pose),
  `phase2-catalogue-myrin.png`, `phase2-catalogue-milo.png`,
  `phase2-catalogue-tessa.png`, `phase2-catalogue-caroline.png`
- `phase2-inventory-jon.png`, `phase2-inventory-vivian.png`,
  `phase2-inventory-yu.png` — inventory panel, items and live preview.
- `phase2-character-roster.png` — Codex Roster tab (linked playable characters).
- `phase2-codex-system-default.png` — Codex Paradox System tab.

Interfaces and gameplay:

- `phase2-map-atlas.png` — Continent Atlas map with waystones.
- `phase2-quest-interface.png` — Codex Quests tab.
- `phase2-dungeon-interior.png` — inside The Buried Sanctum, entry room and HUD.
- `phase2-combat.png` — Yu attacking the test dummy in Ash-Silt Reach with
  damage number, "INTERRUPT!" and subtitle; HUD visible.

Resolution checks:

- `phase2-resolution-1920x1080.png`
- `phase2-resolution-800x600.png`

Visual review notes: screenshots were inspected directly. Character canon
looks matched the requirements in the catalogue cards and inventory preview
(Yu white with brass clasps/key, Mera blue gown, Myrin wolf, Milo white jacket
no goggles, Tessa overalls/sketchbook, Caroline bag/necklace/walking stick).
HUD, prompt bar, quest tracker, minimap and atlas did not hide the player at
1280 × 720, 1920 × 1080 or 800 × 600. Known cosmetic observation: during
interiors the top-centre region banner still names the overworld region
(e.g. "THE STILL QUARTER") while the toast/dungeon HUD names the dungeon; not
changed because it is presentation polish, not a functional fault.

## 10. Remaining Problems

1. **Save HP/downed state is not persisted.** Continue heals all characters.
   Fixing this needs a save-schema addition (design change), so it was left and
   is documented.
2. **Boris is absent from the 2D build.** No representation exists; nothing was
   added without approval.
3. **Reference image conflict for Yu.** `assets/characters/character-sheet.png`
   still shows Yu in black. Code/docs follow the owner's written direction
   (white). The image was not edited.
4. **Catalogue status metadata is inconsistent for Julian, Milo and Tessa.**
   `PARADOX_CATALOGUE` marks them `planned_catalogue` ("preview only") while
   they exist as in-world NPCs in the 2D build. Their visuals are now
   consistent; the status text was left unchanged to avoid altering
   progression/codex logic in this pass.
5. **Full elite boss fights and boss rewards** were not re-run in Phase 2
   (verified in an earlier pass only).
6. **Dungeon interiors beyond the entry room**, traps, room transitions,
   in-dungeon enemy encounters and puzzle completion sequences were not walked
   end-to-end in Phase 2; earlier passes verified entry rooms and device
   prompts only.
7. **Perfect evade** was not confirmed as a distinct outcome/feedback from
   ordinary dodge invulnerability.
8. **"Rest & Save" prompt save trigger** was not exercised via its own key
   press in the final tests; engine save, fast-travel auto-save and dungeon
   save paths were verified.
9. **Interrupted-save write** was not simulated; guarded on next load by
   backup/lock logic.
10. **Low-end hardware unverified.** Only cloud Chromium was measured; no real
    hardware, mobile/touch layout, audio listening or long-duration memory
    leak test was done.
11. **Cosmetic:** overworld region banner shown during dungeon interiors; JS
    heap readings grew when switching quality (unconfirmed whether retained
    caches or leak).

## 11. Final Assessment

**CONDITIONAL PASS** — the 2D test harness is usable for continued gameplay
validation, with the documented limitations above.

Reasons for CONDITIONAL PASS rather than PASS:

- All character canon corrections requested were implemented across catalogue,
  portraits, inventory preview and world NPCs and verified visually; however the
  reference sheet still contradicts Yu's required white clothing, and Boris has
  no 2D representation at all.
- Core gameplay, four dungeon entry/exit flows, world-save behaviour, shop /
  equipment / upgrade / once-only quest rewards and every tested save-corruption
  scenario pass in browser tests, and typecheck + production build pass.
- Coverage gaps remain honest: elite boss fights/rewards, deeper dungeon
  content, a distinct perfect-evade check, save-write interruption, audio,
  mobile and real low-end performance were not re-verified in this phase.
- The save schema does not store HP/downed state, so Continue full-heals; that
  is an existing design limitation requiring approval to change.

No claim of real-hardware performance is made. All Phase 2 changes remain
uncommitted and unpushed.
