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

WASD move · Shift run · right-drag orbit · wheel zoom · LMB or J attack · Space
dodge · Q ability · E touch the rift · 1 2 3 switch character · Esc menu.

## Scope limits

- Meshes are built from primitives in code. There are no model or texture files and
  no skeletal animation yet.
- One region, three characters, two enemies and one boss. No save, quests, dialogue,
  shops, dungeons or NPC population in this build.
- The 2D harness is separate. Nothing is shared with `../PARADOX/` at runtime.

See `EVALUATION.md` for screenshots, measurements, limits and the plan.
