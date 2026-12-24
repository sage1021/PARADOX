# PARADOX — 3D build

PARADOX is a 3D game. This folder holds the game build: Three.js, TypeScript and Vite.

The 2D build in `../PARADOX/` is a **test harness**. It is fast to change and it checks
rules, content and numbers. It is not the game.

## Run

```bash
cd PARADOX-3D
npm ci
npm run dev
```

Build: `npm run build` (runs `tsc --noEmit` then Vite).

## Pixel-art world (current presentation pass)

The world now uses a pixel-art presentation layer. The 3D scene is drawn at low
resolution (about 180 / 270 / 350 px high for LOW / MEDIUM / HIGH), dithered and
snapped to a fixed 32-colour continent palette, then enlarged with exact square
pixels. Terrain uses new 16x16 pixel tiles. The 2D HUD and menus stay sharp above
the canvas.

Five regions now hold the landmarks from the continent map: the Sun-Split Arch
ruins, the Emerald Canopy temple and waterfall, the Split Mesa Void Citadel with
floating isles, the Tideglass lighthouse, pier, sail boat, sea arch and wreck, and
the Still Quarter obelisk plaza. Each has a discovery landmark; spawns, gateways,
quests, enemies and controls did not move.

See `PIXEL_ART.md` for the pipeline, palette, set-piece table, files and limits.

## What is in the build

- One region: **Ash-Silt Reach** (desert). Rolling terrain with an oasis, palms,
  rocks, ruins, grass and a distant cliff ring. Dusk lighting, fog, sun shadows.
- Three playable characters: **Jon Lee Han**, **Vivian Smith**, **Yu Van Goh**.
  Distinct palettes and silhouettes. Idle, walk, run, attack, dodge and hit poses.
- Two enemies and one boss: **Vector drone** (ordinary), **Hunter stalker**
  (advanced), **Sand-Bound Warden** (elite, two phases).
- Combat: movement, enemy pursuit, attacks, dodge, damage reactions, telegraphs,
  third-person camera with orbit and zoom.
- 3D title menu: the camera drifts at the oasis while the three characters stand at
  the water. Working options for Enter, Character, Graphics, Controls and Credits.
- Quality tiers (low, medium, high) change pixel ratio, shadows, shadow map size,
  grass count, rock count and palm level of detail. FPS and triangle count show in
  the HUD.

## The camp and the day

A camp sits by the oasis: a well, a provision stall, a forge, a brazier, crates,
two lamps and a herb bed. Six villagers live there: **Pell** the cart hand,
**Nessa Vale** the provisioner, **Brann Ost** the blacksmith, **Ilsa Renn** the
herb keeper, **Sada** the lamp lighter and **Jun** the camp child.

- Each villager follows a schedule for dawn, day, dusk and night. They walk to
their work spot, work there and take small steps around it. At night they gather
by the fire.
- A bubble above the head shows what the villager is doing. Walk close and press
**E** to talk.
- The light moves through the same four phases (120 s each). Sun, sky, fog,
water colour and the rift light all change. A toast names each new phase.

## Fixes in this pass

- **Faces.** Heads are now rounded with a jaw, nose, ears, eyes with pupils, brows
  and a mouth. The hair is a cap with a curved fringe, so the face is not covered.
- **Blocky bodies.** Limbs are capsules with hands and boots. Torsos have shoulders
  and a collar. Cloth is smooth shaded. Armour stays faceted on purpose.
- **Flat metal.** A pre-filtered sky map now lights metal parts: drone shell, orbit
  ring, hunter blade, pendant. Only metal gets the map, so weak GPUs stay fast.
- **Flat water.** The oasis uses its own shader: moving waves, a fresnel sky
  reflection, sun glints, a foam edge and a deeper colour in the middle. The basin
  is deeper, so the oasis is a real pond.
- **Water contact.** The player wades at the water surface inside the oasis.
- **Dark menu.** The menu overlay is a light scrim on the left only. The camera sits
  at eye level on the sun side, so the characters are lit and the sky shows.

## Controls

WASD move (camera-relative) · Shift run · mouse look/camera (click canvas to capture; horizontal orbits, vertical looks up/down) · right-drag orbit · wheel zoom · LMB or J attack · Space
dodge · Q ability · E talk, touch the rift, enter a door, or open a locked gate · 1 2 3 switch
character · I inventory and shop · K quests · C character · M world map · R use tonic · Esc menu.

Third-person camera changes in this pass:
- Camera follows behind the character at a comfortable distance and smooths yaw, pitch and position to avoid sudden direction changes.
- Mouse horizontal movement orbits around the character; vertical movement looks up and down within sensible limits.
- Movement is relative to the camera facing; the character turns smoothly toward the direction of travel.
- Mouse capture releases on menus, panels and pause, and returns when play resumes or the canvas is clicked.
- Free-look mouse-follow is disabled; use pointer lock or right-drag to orbit, avoiding unwanted spinning.
- Camera now checks walls, rocks and terrain and pulls in to avoid clipping.
- No lock-on or targeting system exists in this build, so none was changed.
- Combat, interaction and character-switch bindings (J, Space, Q, E, 1/2/3, I, K, C, M, R, Esc) are unchanged.

## Core systems (Prompt 10)

The 3D build now carries the first connected gameplay layer on top of the slice.

- **State.** A versioned `GameState` (characters, equipment, shared items, shards,
  XP, quests, flags, discoveries) replaces scattered locals. Each character keeps
  its own equipment; switching characters never transfers gear.
- **Equipment and stats.** Equipment bonuses change damage, HP, speed and cooldown.
  The HUD shows effective damage. Items are character-bound.
- **Inventory and shop.** `I` opens inventory: shared items, owned equipment,
  equip buttons and a small shop. Purchases update shards and inventory.
- **Quests.** `K` opens the quest journal. Quests progress from real play:
  touching the rift, defeating the Warden, visiting the camp, talking to all six
  villagers, discovering the oasis and the rift.
- **Dialogue.** Talking to a villager opens a dialogue panel with their lines.
- **Save and load.** Progress saves to local storage every 15 s, on pause and on
  unload. The menu shows CONTINUE when a save exists. Load validates and merges
  missing fields.
- **Events.** An event bus lets systems react without direct calls.
- **Discovery.** Walking near the oasis or the rift records a landmark and grants
  a small reward.

Systems still missing in 3D: dungeons/interiors, multiple regions, full dialogue
 trees, merchants with stock, world map, settings persistence, audio. See
 EVALUATION.md.

## World expansion (Prompt 11)

Five overworld regions plus one dungeon are now reachable:

- Ash-Silt Reach (sand, oasis, rift, camp)
- Emerald Canopy (forest, river, heart tree)
- The Split Mesa (red rock, mesas)
- Tideglass Coast (beach, water, driftwood)
- The Still Quarter (stone, records)
- Buried Archive (dungeon under the canopy)

Regions connect through gateways (stone arches). Walking into a gateway
fades and loads the new region. Player state, inventory, shards and quests
are preserved. Only the current region is loaded, to save memory.

Press M to open the world map. It shows discovered regions, the current
region, discovered landmarks, and cleared dungeons. Undiscovered regions
appear as unknown.

Landmarks are discovered by walking near them. Dungeons have an exit
gateway that returns to the parent region.

## Scope limits

- Meshes are built from primitives in code. There are no model or texture files and
  no skeletal animation yet.
- One region, three characters, two enemies and one boss. No save, quests,
  dialogue trees, shops or dungeons in this build. Villagers have one line each.
- Villagers walk straight to their spot. There is no navigation mesh, no crowd
  avoidance and no reaction to enemies.
- The 2D harness is separate. Nothing is shared with `../PARADOX/` at runtime.

See `EVALUATION.md` for screenshots, measurements, limits and the plan.
