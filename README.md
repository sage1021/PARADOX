# PARADOX

An open-world, story-driven action RPG project. The historical Unity plan is
described in `docs/`; the two playable web builds in this repository explore
the world, rules and presentation.

## Project direction
PARADOX focuses on exploration, combat, mystery, discovery, character development, hidden histories, and anomalies. The world and story are being developed incrementally. Unconfirmed story details are intentionally left open rather than treated as canon.

## Playable builds

- `PARADOX-3D/` — an experimental/legacy 3D prototype (Three.js, TypeScript, Vite). It is not the current production direction.
  Docs: [PARADOX-3D/README.md](PARADOX-3D/README.md), [PARADOX-3D/PIXEL_ART.md](PARADOX-3D/PIXEL_ART.md), [PARADOX-3D/ART_PIPELINE.md](PARADOX-3D/ART_PIPELINE.md), [PARADOX-3D/CONTROLS.md](PARADOX-3D/CONTROLS.md), [PARADOX-3D/EVALUATION.md](PARADOX-3D/EVALUATION.md).
- `PARADOX/` — the active 2D game prototype (React 19, Canvas 2D, Vite, TypeScript). Its approved production art direction is lush, hand-drawn illustrated 2D RPG art; pixel-art rendering is deprecated.
  Docs: [PARADOX/README.md](PARADOX/README.md), [PARADOX/CHARACTERS.md](PARADOX/CHARACTERS.md), [PARADOX/PIXEL_ART.md](PARADOX/PIXEL_ART.md), [PARADOX/CONTROLS.md](PARADOX/CONTROLS.md), [PARADOX/QA.md](PARADOX/QA.md).
  Character reference sheet: [PARADOX/assets/characters/character-sheet.png](PARADOX/assets/characters/character-sheet.png).

### What the 2D prototype contains

- A 4800 × 4800 continent with five regions: The Still Quarter, Ash-Silt Reach,
  Emerald Canopy, The Split Mesa and Tideglass Coast.
- Three playable characters (Jon, Vivian, Yu), story NPCs, and scheduled
  regional townsfolk with a population density setting.
- Three common enemy types, three two-phase elites, and a renderer with cached terrain, clumped trees, redrawn houses and torch-lit dungeons. The illustrated asset overhaul is in progress.
- Four dungeons: The Buried Sanctum, Whispering Cavern, Sun-Bleached Sanctum
  and Buried Archive Annex, each with rooms, puzzles, doors, traps, enemies and
  collectibles.
- Combat, abilities, upgrades, equipment bound to each character, a shared
  pack, a merchant, quest lines and chains, a codex, and the Continent Atlas
  with fast travel.
- Local save and load with automatic saves after meaningful actions.

Quick start:

```bash
cd PARADOX
npm ci
npm run dev
```

## Current repository contents
- `docs/PARADOX_Performance_Standard_v1.0.md` — project-wide low-end performance requirements.
- `docs/modules/PARADOX_Module8_EnemyAI_Performance_Updated.md` — Enemy AI design and implementation notes.
- `docs/modules/PARADOX_Module9_Inventory_Performance_Updated.md` — Inventory system design and implementation notes.
- `PARADOX-3D/` — the 3D game build, its documentation and QA screenshots.
- `PARADOX/` — the active 2D prototype, its documentation, QA screenshots and test records.

## Technical baseline
- Engine: Canvas 2D with TypeScript, React and Vite.
- Recommended memory baseline: 8 GB RAM.
- 4 GB RAM systems remain a playability target pending real-device validation.
- Low-end target: 720p and a 30 FPS goal, subject to profiling.
- Integrated graphics must be supported through scalable rendering settings; a dedicated GPU is not a mandatory design assumption.

## Project status
This repository contains project documentation, an experimental 3D prototype and the active 2D game prototype. The Unity module documents are implementation plans and require
integration, compilation, profiling, and testing in the actual Unity project
before their systems can be considered complete. Region names, dungeon content
and several records in the web builds are marked `[Proposal]` and are not
approved canon.

## Canon and design discipline
The Paradox Class is a system, not a conventional superhero team. The established character concepts and story constraints should be preserved. Proposed additions must be labelled as proposals until approved.
