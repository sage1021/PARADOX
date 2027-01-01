# PARADOX

A story-driven, illustrated 2D action RPG built with TypeScript, React and Canvas 2D. Explore five regions, switch between Jon, Vivian and Yu, and uncover the buried history of the continent.

## Start here

The active game lives in [PARADOX/](PARADOX/). Use Node 22.12 or newer and keep the full checkout so the art preparation script can read the original sheets.

```sh
cd PARADOX
npm ci
npm run dev
```

Run `npm test`, `npm run build` and `npm run typecheck` from that same folder. Serve all of `dist/` at the web root. The HTML loads artwork from separate files.

## Project guide

| Location | Purpose |
| --- | --- |
| [Game overview](PARADOX/README.md) · [Controls](PARADOX/CONTROLS.md) | Gameplay, progression, controls and saves |
| [Game systems](PARADOX/src/game/) · [Interface](PARADOX/src/components/) | Engine, rendering, combat, dungeons, menus and HUD |
| [Characters](PARADOX/CHARACTERS.md) · [Art standard](PARADOX/PIXEL_ART.md) | Character references and the approved hand-drawn style |
| [Source artwork](public/assets/characters/) · [Environment designs](PARADOX/assets/environment-designs/) | Original sheets and regional concepts |
| [Art preparation](PARADOX/scripts/) · [Runtime assets](PARADOX/public/) | Clip definitions, optimized exports and enemy sheets |
| [Tests](PARADOX/tests/) · [Build workflow](.github/workflows/game-checks.yml) | Dungeon regression tests and web build checks |
| [Engineering notes](docs/) · [Agent instructions](AGENTS.md) | Performance goals, historical proposals and contributor guidance |

## Current scope

The illustrated transition covers the three playable heroes, six townspeople, title artwork and atlas. Other NPCs, landscapes and interiors still use procedural drawings. The target is stable 30 FPS at 720p on low-end hardware. Physical 4 GB testing remains outstanding.

The Paradox Class is a system. Content marked `[Proposal]` remains draft material. Preserve existing save compatibility and established character identities.

## Archived work and references

[PARADOX-3D](PARADOX-3D/) is the earlier Three.js experiment. The outer `src/game/characterSprites.ts` is an early prototype. The active renderer is [illustrated.ts](PARADOX/src/game/illustrated.ts). Root-level JPEGs and design ZIPs are source references. Historical screenshots and test notes in [QA.md](PARADOX/QA.md) describe earlier builds.
