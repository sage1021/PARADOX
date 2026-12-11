# PARADOX — 3D vertical slice (experiment)

A separate 3D experiment for PARADOX. It does **not** replace or modify the playable
web build in `../PARADOX/`. The 2D/2.5D build stays the production version.

## Run

```bash
cd PARADOX-3D
npm ci
npm run dev
```

Build: `npm run build` (runs `tsc --noEmit` then Vite).

## What is in the slice

- One region: **Ash-Silt Reach** (desert). Rolling terrain with an oasis, palms,
  rocks, ruins, grass and a distant cliff ring. Dusk lighting, fog, sun shadows.
- Three playable characters rebuilt as 3D models: **Jon Lee Han**, **Vivian Smith**,
  **Yu Van Goh**. Distinct palettes and silhouettes, procedural idle, walk, run,
  attack, dodge and hit poses.
- Two enemies and one boss: **Vector drone** (ordinary), **Hunter stalker**
  (advanced), **Sand-Bound Warden** (elite, two phases).
- Combat: movement, enemy detection and pursuit, basic attacks, dodge, damage
  reactions, telegraphs, third-person camera with orbit and zoom.
- 3D title menu: the camera drifts around the oasis while the three characters
  stand at the water. Working options for Enter, Character, Graphics, Controls and
  Credits.
- Quality tiers (low, medium, high) change pixel ratio, shadows, shadow map size,
  grass count, rock count and palm level of detail. FPS and triangle count show in
  the HUD.

## Controls

WASD move · Shift run · right-drag orbit · wheel zoom · LMB or J attack · Space
dodge · Q ability · E touch the rift · 1 2 3 switch character · Esc menu.

## Scope limits

- Meshes are built from primitives in code. There are no authored model or texture
  files, no skeletal animation and no environment map.
- Only one region, three characters, two enemies and one boss. No save, quests,
  dialogue, shops, dungeons or NPC population.
- The experiment runs beside the production project. Nothing is shared with
  `../PARADOX/` at runtime.

See `EVALUATION.md` for screenshots, comparison, performance numbers, limitations
and the recommendation.
