# PARADOX 2D — Phase 3 Validation Report

Date: 26 December 2026
Build: PARADOX 2D pixel build (`PARADOX/`, `package.json` name `paradox-2d`)
Scope: gameplay validation, save-system integrity, audio validation, mobile
layout validation, performance/regression testing, documentation. No redesign,
no new lore, no 3D systems, no new features beyond the approved save-schema
change and verified defect fixes.

**Method:** all checks below are automated. Gameplay was exercised in cloud
Chromium (Playwright) with real keyboard and mouse input (keys for movement,
dodge, ability, interact, UI hotkeys; mouse for attacks and button clicks).
`window.__paradox` was used only to set up a test state or read state back, as
noted. No human manual playthrough was done. No automated test framework exists
in `PARADOX/package.json`.

**Final assessment: CONDITIONAL PASS.** All required automated and browser
checks passed after fixes, but real mobile/touch hardware, real low-end hardware
performance, and audible audio quality were not verified. Not a full PASS.

---

## 1. Original outstanding issues

From the Phase 2 CONDITIONAL PASS (see `AUDIT_PHASE2.md`):

1. Elite bosses and rewards were not re-tested after the pixel-art pass.
2. Dungeon traps, enemy encounters and optional elites were not re-tested; the
   Buried Sanctum exit/enemy cleanup and defeat handling needed checks.
3. Perfect evade was not proven as a distinct outcome from a normal dodge.
4. Save data did not persist HP/downed state, so loading healed everyone to
   full; interrupted-write protection was not implemented; migration needed
   proof.
5. Audio output, mute and failure handling were not validated.
6. Mobile/phone layouts and landscape views were not validated.
7. Performance and regression checks were not repeated after those fixes.
8. `QA.md` needed a Phase 3 update with honest pass/fail/limitations.

---

## 2. Investigation findings

- **Save architecture before the change:** version 2 save under
  `paradox_evolution_save_v2`, written directly with `setItem`; HP and downed
  state were not stored; `loadGame` called `healAll()`. A corrupt read fell back
  to an unreadable-save backup lock, but an interrupted write could leave the
  primary JSON truncated with no pending copy.
- **Elite bosses:** three overworld elites use the existing boss/enemy system
  (`elite_desert`, `elite_rainforest`, `elite_fractured`) tied to the three
  world sites; defeat calls `stabilizeSite` with shards, XP, insight +5,
  resonance dust +2, lore, healing, quest check and autosave. Bosses scale with
  player level.
- **Dungeons:** four dungeons exist (`dungeon_sanctum`, `dungeon_cavern`,
  `dungeon_temple`, `dungeon_lab`). Interior enemies spawned with `dng_<id>_`
  ids but `getInteriorEnemies` matched by world bounds; exit/defeat did not
  despawn that dungeon's spawned enemies. Defeat inside a dungeon did not leave
  the interior cleanly. All dungeon content is marked `[Proposal]`.
- **Existing design quirks documented, not changed:** the optional elite gate
  in both the sanctum and temple consults
  `puzzleSolved_puz_sanctum_observation`; in the Sun-Bleached Sanctum the entry
  point lies inside `trap_temple_court`'s hit zone, so that trap fires on entry
  and then obeys its 2.8 s cooldown.
- **Perfect evade:** code already had `nearThreat` inside `performDodge`
  (counter window, bonus counter damage, ability cooldown refund, longer
  invulnerability, reduced dash cooldown, Jon pressure, hitstop and a distinct
  sound). The detection window was loose and the feedback did not clearly say
  "perfect". It was tightened to real incoming threats and given clear text and
  visual feedback; existing outcomes were preserved.
- **Audio:** fully synthesised WebAudio (`src/game/audio.ts`), no audio files.
  Region pads start once; `unlock()` is idempotent; effects create short
  oscillators/noise buffers; only a mute toggle exists (no volume slider).
- **Mobile:** modals already scroll, but the HUD had fixed-position overlaps at
  phone width and the title menu was vertically centred at `sm` width, clipping
  the top in short landscape viewports.
- **Unfinished dungeon areas:** all four dungeons are functional; their hidden
  rooms, side vestries and optional elites exist as `[Proposal]` content.
  Nothing required was missing functionality, and no new lore or areas were
  added.

---

## 3. Changes implemented

| File | Change |
| --- | --- |
| `src/game/types.ts` | Added `SavedCharacterCondition { hp, maxHp, downed }` and optional `SaveData.characterStates`. |
| `src/game/engine.ts` | `SAVE_VERSION = 3`; `SAVE_PENDING_KEY`; staged/verified save writes; pending-recovery load path; `applySavedCharacterStates` replaces `healAll()` on load; validation/sanitising of HP/maxHp/downed; downed active character switches to a living character; all-downed save revives active character at 25% max HP; future versions refused; per-dungeon enemy despawn on exit and defeat; `getInteriorEnemies` filters by `dng_<dungeonId>_` prefix; defeat inside a dungeon exits the interior, revives at the nearest waystone to the entrance and clears region audio/dungeon state; perfect-evade detection tightened and renamed to `PERFECT EVADE` with extra burst; public `perfectEvadeCount` / `normalDodgeCount` counters. |
| `src/components/HUD.tsx` | Responsive corrections preserving desktop layout: narrower active-slot text block on phones, minimap and region label hidden below `sm`, region banner moved below the top HUD on phones, quest tracker raised above the action bar on phones, bottom action bar wraps within the viewport width. |
| `src/components/TitleMenu.tsx` | Title content aligned to the top below `lg` width and given vertical padding, so short landscape viewports scroll from the top (logo and all rows reachable) while desktop stays centred. |

No character, boss, dungeon layout, lore, balance or 3D files were changed.
Saves keep key `paradox_evolution_save_v2`; backup key unchanged
(`paradox_evolution_save_v2_unreadable_backup`); pending key
`paradox_evolution_save_v3_pending`.

---

## 4. Elite boss test results — PASS (three overworld elites)

All three overworld elite bosses were defeated in the running game with real
movement keys, mouse attacks and `E` ability. Player HP was topped up each tick
by the test harness so the fight could be observed; damage, rewards and state
checks were read from the engine.

| Site / boss | Start HP / ward | Observed behaviour | Rewards and completion | Persistence |
| --- | --- | --- | --- | --- |
| `site_desert` — Sand-Bound Warden | 460 / 90 | States windup, stagger, recover, chase; phases 1 and 2; telegraphs and projectiles seen; HP dropped; fight took about 51 s in a static loop | Stabilized; shards +298, insight +5, dust +2, lore `rec_desert_stele`; level 1 → 4; XP 36, shards 964 | After reload and Continue: level 4, shards 964, XP 36, insight 5, dust 2, lore true, site stabilized, elites list empty, save version 3; re-interaction gave no prompt and no extra shards |
| `site_rainforest` — Overgrown Sentinel | 545 / 91 | States windup, recover, chase, charge, stagger; phases 1 and 2; up to 9 projectiles; HP dropped; killed in 12.85 s | Stabilized; shards +248, insight +5, dust +2, lore `rec_rainforest_ruin`; level 4 → 5; toasts `Overgrown Fault Stabilized (2/3)`, `Quest Complete: The Unseen Branch`; totals shards 1212, XP 217, insight 10, dust 4 | Included in final reload check below |
| `site_fractured` — Fracture Arbiter | 627 / 166 | States windup, recover, chase, stagger, guard; phases 1 and 2; telegraphs and projectiles; HP dropped; killed in 13.77 s; HUD showed `FRACTURE ARBITER ELITE · PHASE 1` | Stabilized (3/3); shards +213, insight +5, dust +2, lore `rec_system_fragment`; level 5 → 6; totals shards 1435, XP 348, insight 15, dust 6; toast `Suspended Seam Stabilized (3/3)` | Final reload: level 6, XP 348, shards 1435, insight 15, dust 6, all three lore flags true, all three sites stabilized/active false, elites 0, save version 3, all characters full HP (220/188/202), no page errors |

- Bosses did not remain invulnerable; guard/ward was broken by normal attacks.
- Optional dungeon elites were checked for spawning, aggro and damage only: in
  the Buried Sanctum a reload and re-entry spawned
  `dng_dungeon_sanctum_sanctum_optional_elite` (460 HP / 90 ward); a real mouse
  attack reduced ward 90 → 48 and the elite entered recover. A full optional
  elite kill was **not** repeated in Phase 3.
- Screenshots: `qa/phase3-boss-fractured.png`,
  `qa/phase3-dungeon-optional-elite.png`. A `phase3-boss-rainforest.png` was
  not saved; the rainforest encounter evidence is the live test log above.

---

## 5. Dungeon and trap test results — PASS

All four dungeons were entered from the world and exited; dungeons use the
existing layout with no changes.

| Dungeon | Entry / exit | Verified content |
| --- | --- | --- |
| The Buried Sanctum | Prompt `Investigate: The Buried Sanctum`; exit via real `F` at entry returned to overworld (2185, 2010) | Interior enemies spawned (library/refectory vector drones); trap `trap_sanctum_inner` via real `D`: HP 234 → 206 (−28), text `TRAP -28`, flag 1; no retrigger at 700 ms; after 2.4 s cooldown second crossing HP 206 → 178, flag 2; puzzle `obs_1` 0→1→2, `obs_2` 1→2, `puzzleSolved_puz_sanctum_observation` true, toast `Mechanism Aligned`; door prompt `Open Door` and opened flag; collectible `col_sanctum_half_map` real `F`; optional elite spawned on re-entry after puzzle |
| Whispering Cavern | Entered and exited (1634, 920, rainforest) | Enemy `dng_dungeon_cavern_cave_pool` corrupted beast; trap `trap_cave_pool_edge` real `D`: HP 234 → 216 (−18), `TRAP -18`, flag 1; collectible real `F`; all collectibles taken, cleared flag true, repeat rewards none |
| Sun-Bleached Sanctum | Entered with `puz_desert_chamber` solved; exited (1180, 1750, desert) | Corrupted beast and optional elite (temple sanctum); `trap_temple_court` fired on entry because the entry point is inside its hit zone; after its 2.8 s cooldown a real `D` crossing dealt −22 (HP 248 → 226, flag 1 → 2); collectible real `F`; Sunlets A/B solved; door opened; all collectibles, cleared |
| Buried Archive Annex | Entered with `item_sanctum_key`; exited (2525, 2220, settlement) | Hunter enemy in lab hall; trap `trap_lab_core` real `D`: HP 248 → 224 (−24), `TRAP -24`, flag 1; collectible real `F`; Cogs A/B solved; door opened; all collectibles, cleared |

- **State preservation and persistence:** reload kept trap counts (cavern 1,
  temple 2, lab 1), all three collectible flags, temple and lab puzzles, door
  flags and cleared flags; shards 2045, level 8.
- **Enemy cleanup fix verified after reload:** exiting the Sanctum left zero
  `dng_dungeon_sanctum_` enemies and spawn flag false; entering the Cavern
  listed only `dng_dungeon_cavern_cave_pool`.
- **Defeat inside a dungeon fix verified:** with all characters set downed in
  the Cavern, phase became `defeated` with `RETURN TO WAYSTONE`; a real button
  click returned to playing, `interior.activeId = null`, position (2255, 2327)
  in settlement, all revived to full HP (178/146/160), zero cavern enemies and
  spawn flag false. Save, reload and Continue kept `interior = null`, position
  (2255, 2327), phase playing, and save version 3.
- **Not trapped:** each dungeon was left through its exit; defeat exits the
  interior to a waystone.
- Screenshots: `qa/phase3-dungeon-enemies.png`,
  `qa/phase3-dungeon-optional-elite.png`.

---

## 6. Perfect evade test results — PASS

Existing mechanics were kept (counter window 2.0 s, 1.4× counter damage,
ability cooldown −1.1 s, invulnerability 0.36 s vs 0.26 s, dash cooldown
reduced 55%, Jon pressure +24, hitstop, distinct sound). Detection now requires
a real incoming threat and feedback reads `PERFECT EVADE`.

| Case | Result |
| --- | --- |
| Normal dodge away from danger | `normalDodgeCount` +1, `perfectEvadeCount` unchanged, no perfect text or burst |
| Far inbound projectile (220 px) | Normal dodge only |
| Charge away from incoming threat | Normal dodge only |
| Close inbound projectile (84 px, speed 150) | Perfect: `perfectEvadeCount` 1, counter window 1.78 s, ability cooldown 3.0 → 1.52 s, pressure 22, `PERFECT EVADE` text, HP unchanged 220 |
| Counter damage comparison | Normal hit delta 39, counter hit delta 55 (ratio 1.41×), `COUNTER!` shown, counter consumed |
| Aimed enemy windup, pressed at timer 0.34 s | Perfect count 2, counter window 1.77 s, enemy entered recover |
| Late presses after windup ended | Did not trigger perfect evade |

---

## 7. Save-system and migration test results — PASS

Schema change (approved): `characterStates?: Record<characterId, { hp, maxHp,
downed }>`, `SAVE_VERSION = 3`. Write path: build payload → write pending key →
read back and validate → write primary → read back and validate → remove
pending. If the primary write fails, the old primary remains the valid save and
the pending copy holds the newer payload. Load path: valid primary wins; corrupt
primary with valid pending → pending promoted; primary missing with valid
pending → pending promoted; future version → refused; both corrupt → original
kept, unreadable backup written, fresh locked session with `Save Could Not Be
Read`.

The nine requested save scenarios:

1. **Create a new save** — passed: new session writes version 3 with
   `characterStates`.
2. **Save with different HP levels** — passed: HP 120 / 100 / 80 stored;
   after reload/Continue Yu 77 active and Vivian downed 0 restored, Jon 120
   then 123 from normal off-field regeneration.
3. **Save with a character downed** — passed: Vivian downed at 0 HP persisted;
   switching to a downed character is blocked; downed character does not
   regenerate.
4. **Reload and verify conditions** — passed: active and off-field living HP
   and downed state restored correctly; progress and flags unchanged.
5. **Load an older save before the schema change** — passed: a version 2 save
   without `characterStates` (level 4, XP 120, shards 777, insight 9, lore
   flag, blade equipped, seal flag) loaded without error; all characters got
   full HP defaults (192 / 160 / 174 at level 4); progression, lore and
   equipment intact; the next save wrote version 3 with `characterStates`.
   No reset of progression occurred.
6. **Simulate interrupted or failed save writes** — passed: with
   `Storage.prototype.setItem` stubbed to throw for the primary key, the old
   primary stayed intact and a complete new payload remained in the pending
   key; after reload the old valid primary loaded. With all writes throwing, no
   exception surfaced and the old primary stayed intact.
7. **Recovery does not destroy the last valid save** — passed: corrupt primary
   + valid pending restored shards 222 and HP 66, promoted pending to primary
   and removed pending; primary missing + valid pending restored and promoted;
   corrupt primary + corrupt pending kept the original bytes, wrote the
   unreadable backup, and started a fresh locked session without overwriting a
   valid save.
8. **Autosave and manual save interactions** — passed: autosave and manual save
   use the same staged write path. Manual `Rest & Save` via real `F` at the
   Silt Oasis waystone healed all characters to full and saved their states;
   autosaves after boss stabilization and dungeon enter/exit persisted correctly
   after reload and did not damage the valid save. Rapid interleaving was not
   stress-tested.
9. **Inventory, equipment, quests, rewards and dungeon progress intact** —
   passed: v2 migration kept level, XP, shards, insight, lore, equipped blade
   and flags; boss rewards and quests survived reload; dungeon trap/puzzle/
   door/collectible/cleared flags survived reload; shop purchase deducted 120
   shards (270 → 150), added `eq_jon_blade`, and showed
   `Purchased: Split-Edge Shortblade`.

Additional validation checks passed:

- **Invalid values:** HP 9999 clamped; non-number HP defaulted to full; invalid
  `maxHp` defaulted to full; downed/0-HP active character switched to a living
  survivor (Jon 90 HP); all-downed save revived the active character at 25%
  max HP (48/192).
- **Future version:** version 4 save refused, fresh locked session, toast
  `Save Could Not Be Read`.
- **Rest & Save:** real `F` prompt at Silt Oasis waystone (`ws_desert`)
  healed all characters and persisted their states.

---

## 8. Interrupted-write recovery results — PASS

Covered in save scenarios 6 and 7 above. Summary:

- Failed primary write → old primary remains valid; pending holds the new
  payload; reload loads the old valid save; no partial data overwrites it.
- All writes failing → no uncaught error; primary intact.
- Corrupt primary + valid pending → valid pending restored, verified,
  promoted, pending cleared.
- Missing primary + valid pending → restored and promoted; Continue offered.
- Corrupt primary + corrupt pending → no valid data invented; original kept,
  backup stored under `paradox_evolution_save_v2_unreadable_backup`, fresh
  locked session; no valid save destroyed.

---

## 9. Audio test results — PARTIAL / FAIL for audible verification (NOT VERIFIED for quality)

| Check | Result |
| --- | --- |
| Audio context starts | PASS: one `AudioContext` created on Continue, state `running` after real click |
| Background pad | PASS: four oscillators created for the ambient pad; no new context or pad restart on region change |
| Movement / combat effects | PASS: movement created two noise buffers and two oscillators (footstep/ambient); mouse attack created one oscillator and one noise buffer |
| Mute | PASS: HUD `Toggle Audio` and Pause `Audio: Muted/Active` toggle; while muted, attack created no new oscillators or buffers; unmuting restored toggling |
| Volume controls | Not present by design (mute only); no volume slider to test |
| Audio failure handling | PASS: with `AudioContext` / `webkitAudioContext` set to throw, Continue, movement, attack and `E` ability all worked, ability timer 4.55, no page or console errors |
| Resource management | PASS: context reused (count stayed 1), no page errors across region change and repeated effects |
| Audible quality | **NOT VERIFIED:** cloud browser has no audio output; no listening test was possible |

Status for the area: **PASS for implementation, wiring and crash handling;
NOT VERIFIED for audible quality.**

---

## 10. Mobile layout results — PASS for tested viewports (real devices NOT VERIFIED)

Viewports tested in cloud Chromium: 390 × 844, 360 × 740, 768 × 1024 and
844 × 390 (landscape). Desktop 1280 × 720 was rechecked.

| Screen | 390 × 844 / 360 × 740 | Evidence |
| --- | --- | --- |
| Main menu | PASS: all rows visible, no clipping or overflow | `qa/phase3-mobile-title.png` |
| Settings | PASS: rows and options fit, back visible | `qa/phase3-mobile-settings.png` |
| HUD | PASS after fix: no button overlap/offscreen, no document overflow; quest tracker above wrapping action bar | `qa/phase3-mobile-hud.png`, `qa/phase3-mobile-hud-360.png`, `qa/phase3-mobile-hud-768.png`, `qa/phase3-mobile-hud-landscape.png` |
| Inventory / equipment | PASS: modal fits, scrolls, character tabs and preview usable, close visible | `qa/phase3-mobile-inventory.png` |
| Journal / quests / codex tabs | PASS: tabs wrap, list scrolls, Track buttons inside scroll area, close visible | `qa/phase3-mobile-quests.png`, `qa/phase3-mobile-codex-system.png` |
| World map | PASS: atlas and waystone list scroll, close visible | `qa/phase3-mobile-map.png` |
| Shop | PASS: full shop scrolls, close visible, `Buy •` buttons reachable | `qa/phase3-mobile-shop.png` |
| Dialogue | PASS: card fits, choices visible, no clipping | `qa/phase3-mobile-dialogue.png` |
| Pause | PASS: all buttons fit | `qa/phase3-mobile-pause.png` |
| Title, landscape 844 × 390 | Fixed and PASS: top shows logo, container scrolls 278 px, all four menu rows in view when scrolled | `qa/phase3-mobile-title-landscape.png` |

Defects found and fixed:

1. **Phone HUD overlaps.** Before: active character slot overlapped the
   top-right menu column/minimap; region banner crossed the HUD status strip;
   bottom-left quest tracker overlapped the interact prompt and action bar
   (action bar spilled to x = 0); active info block was too wide at 390 px.
   After: active info `min-w-[86px]` on phones, minimap hidden below `sm`,
   region label hidden below `sm`, banner at `top-32` on phones, quest tracker
   at `bottom-28` on phones, action bar
   `max-w-[calc(100vw-2rem)] flex-wrap justify-end`. Automated audits at
   390 × 844, 360 × 740, 768 × 1024 and 844 × 390 returned zero offscreen
   buttons, zero button overlaps and no horizontal document overflow; viewed
   screenshots confirm the layout.
2. **Landscape title clipped.** Before: `sm:items-center` centred content taller
   than 390 px, so the logo and top were clipped with no scroll access. After:
   top-aligned with padding below `lg`; title `PARADOX` at y 82–146 and all
   rows reachable by scrolling.

Character switching, inventory, dialogue, map, shop and pause were opened at
390 × 844; switching keys and shop purchase were exercised at desktop. Touch
gestures, virtual keyboards and real phone browsers were **NOT VERIFIED**
(this is a desktop Chromium viewport test, not a touch-device test).

---

## 11. Performance findings — PASS in cloud Chromium; real low-end hardware NOT VERIFIED

Measured in cloud Chromium at 1280 × 720 unless stated, using
`requestAnimationFrame` and the engine's own fps counter, with audio context
active:

| Scene | rAF fps | Engine fps | JS heap |
| --- | --- | --- | --- |
| Idle, low quality | 60 | 60 | 111.5 MB (includes accumulated test session) |
| Idle, medium quality | 60 | 60 | 80.7 MB |
| Idle, high quality | 60 | 60 | 27.7 MB |
| Combat stress, high (6 enemies, moving + attacking) | 60 | 60 | 64.1 MB |
| Idle, high, 390 × 844 | 60 | 60 | — |

- Console: no errors during final performance and regression run. One existing
  non-fatal Chromium warning about `getImageData` and `willReadFrequently` was
  logged from the pixel/character preview path; it does not stop gameplay.
- `npx tsc --noEmit` exit 0; `npm run build` exit 0; final single-file
  `dist/index.html` 792.68 kB (232.45 kB gzip), 2253 modules.
- No new audio assets were added (audio stays synthesised).
- This does not prove low-end hardware performance; only cloud-browser numbers
  were measured.

---

## 12. Regression test results — PASS after fixes

| Area | Result |
| --- | --- |
| Movement | PASS: real `D` moved x 2400 → 2526, real `A` moved back to 2405; diagonal, collision and movement through doors were covered in earlier passes and dungeon walks in this phase |
| Combat | PASS: normal attacks, aim, damage, counters and boss fights worked; six-enemy stress at 60 fps |
| Character switching | PASS: real keys `2`, `3`, `1` switched Vivian, Yu, Jon in order, same position each time; switching to a downed character blocked; all three unlocked |
| Character abilities | PASS: real `E` started Jon ability (`abilityTimer` 4.73, ability animation); perfect evade also reduced ability cooldown |
| Enemy behaviour | PASS: normal patrol/aggro, boss states/phases/telegraphs, optional elite ward damage, dungeon enemies, dungeon enemy cleanup |
| NPC interactions | PASS: real prompts and dialogue (`Speak to Pell`, `Speak to Orin`), choice list displayed; dialogue opened at mobile width |
| Quests | PASS: boss stabilization advanced objective and completed `The Unseen Branch`; quest tracker and journal lists rendered and scrolled |
| Inventory and equipment | PASS: inventory modal opened, tabs and preview rendered; v2 migration preserved equipped blade; boss rewards, shop purchase added equipment |
| Merchant transactions | PASS: real `F` opened Sable's shop (`phase: shop`), `Buy •` click deducted 120 shards (270 → 150), added `eq_jon_blade`, toast `Purchased: Split-Edge Shortblade` |
| Region transitions | PASS: fast travel to `ws_desert`; dungeon exits returned each region; loading resumes in overworld settlement; region audio did not restart |
| Dungeon entry and exit | PASS: all four entered and exited; cleanup verified; defeat exits to waystone |
| Save and load | PASS: v3, migration, corrupt recovery, failed writes, manual Rest & Save, persistence after boss and dungeon progress |
| Boss encounters | PASS: all three overworld elites defeated; rewards and completion persisted |
| Console / TypeScript / build | PASS: no page errors; one existing `willReadFrequently` warning; tsc exit 0; build exit 0 |
| Unnecessary rendering / leaks / background work | Not instrumented with a profiler. No runaway timers or listeners were found in code inspection: engine stops rAF and removes window/canvas listeners in `destroy()`; audio creates one context and pads are not recreated on region change; no new assets were loaded. Heap numbers stayed modest. This is a limited check, not a memory-leak proof. |

---

## 13. Remaining limitations

- **Real hardware not tested:** no physical phone, touch input, or low-end
  hardware. Mobile results are viewport tests in desktop Chromium; performance
  results are cloud-browser only. Both are **NOT VERIFIED** on real hardware.
- **Audible audio not verified:** no audio output in the cloud browser; music
  and effects were verified by WebAudio node creation, mute behaviour and
  failure handling, not by listening.
- **No human manual playthrough:** all gameplay checks were automated browser
  runs.
- **Optional dungeon elites:** spawn, aggro and damage verified, but a full
  optional-elite kill was not repeated in Phase 3.
- **Visual evidence gap:** `phase3-boss-rainforest.png` and
  `phase3-boss-desert.png` were not saved; the Fracture Arbiter and optional
  elite screenshots exist along with the live test logs in this report.
- **Existing design quirks left unchanged:** optional elite gate shares the
  sanctum puzzle flag in the temple; Sun-Bleached Sanctum entry point lies
  inside the Sun Court trap zone, so the trap fires on entry.
- **No automated test framework:** checks are repeatable via Playwright against
  the dev server (see below) but are not stored as a test suite in the repo.
- **Rapid save interleaving:** not stress-tested beyond the staged-write tests
  above.
- **Uncommitted:** Phase 3 changes are in the worktree only (src/game/engine.ts,
  src/game/types.ts, src/components/HUD.tsx, src/components/TitleMenu.tsx,
  PARADOX/QA.md, PARADOX/AUDIT_PHASE3.md, qa/phase3-*.png). They were not
  committed or pushed. The earlier Phase 2 commit `231b5be` remains on `main`.

---

## 14. Updated QA.md location

- `PARADOX/QA.md` — Phase 3 summary added at the top; Phase 1/2 sections kept
  below.
- `PARADOX/AUDIT_PHASE3.md` — this full report.
- Evidence screenshots: `PARADOX/qa/phase3-*.png` (18 files):
  `phase3-boss-fractured.png`, `phase3-dungeon-enemies.png`,
  `phase3-dungeon-optional-elite.png`, `phase3-shop.png`,
  `phase3-mobile-title.png`, `phase3-mobile-title-landscape.png`,
  `phase3-mobile-settings.png`, `phase3-mobile-hud.png`,
  `phase3-mobile-hud-360.png`, `phase3-mobile-hud-768.png`,
  `phase3-mobile-hud-landscape.png`, `phase3-mobile-inventory.png`,
  `phase3-mobile-quests.png`, `phase3-mobile-codex-system.png`,
  `phase3-mobile-map.png`, `phase3-mobile-shop.png`,
  `phase3-mobile-dialogue.png`, `phase3-mobile-pause.png`.

Repeat checks:

```bash
cd PARADOX
npx tsc --noEmit && npm run build
npm run dev -- --port 3001 --host 0.0.0.0
```

Then open the preview and use the title menu; for test setup/read-back the
dev-only handle `window.__paradox` exposes state used in these checks.
