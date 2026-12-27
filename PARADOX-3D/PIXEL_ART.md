# PARADOX — Pixel Art World

This pass moves the continent's presentation to a pixel-art style. The world is
still real 3D with the same regions, characters, enemies, quests, menus and
controls. The change is in how the world is drawn and what stands in it.

References used:

- `PARADOX - The Continent` map: coastline, five regions, road links, sea, and the
  landmarks named on the map.
- `paradox phase 4 prototype.html`: region layout, landmark list, biome colours
  and terrain heights.

## 1. How the pixel look works

The pipeline lives in `src/pixel.ts` (`PixelArtRenderer`).

1. The active 3D scene is drawn into a small render target:
   - LOW: about 180 px high, MEDIUM: 270 px, HIGH: 350 px (rounded to
     whole-pixel steps for the window height).
   - Each target pixel is enlarged to an exact integer square (for example 3×3
     screen pixels at 1280×720 on MEDIUM).
2. A second pass runs over that small image:
   - ACES tone mapping and sRGB encoding.
   - Ordered 4×4 Bayer dither at 0.05 strength. This is intentionally light; the
     strong checkerboards from the first test were removed.
   - Every pixel is snapped to a fixed 32-colour continent palette.
3. The canvas backing store is the pixel grid × integer scale. CSS stretches it
   to the window with `image-rendering: pixelated`.

Important details:

- The pixel pass owns tone mapping. The scene renderer uses `NoToneMapping`, and
  the target holds linear colour, so there is no double conversion.
- `renderer.info.autoReset` is off. The HUD triangle and draw-call counts include
  both passes instead of only the final 2-triangle quad.
- Antialiasing is off. Edges are meant to be hard pixel steps.
- Sharpness and pixel chunkiness are a quality setting, not a new graphics menu:
  LOW / MEDIUM / HIGH change `pixelHeight` in `QUALITY_SETTINGS` (`src/world.ts`).
- The 2D HUD, menus, text, prompts and damage numbers stay at native resolution
  above the canvas.

### Palette

`PIXEL_PALETTE` in `src/pixel.ts` holds 32 colours taken from the map:

- sea and night: navy, slate, teal and aqua
- canopy: deep pine, forest, leaf and jade greens
- Ash-Silt and stone: dark earth, brown, terracotta, clay, gold sand, cream
- sky: pale blue
- Split Mesa: dusty violet, deep violet, purple and lilac
- accents: ember red, crimson, stone grey and near-white

Two colour slots were corrected after the first screenshots. The original
yellow-green pair turned sunlit desert into grass; it is now warm tan and cream.
Stone grey also replaces the old pale lilac sky slot so all regions get a cool
sky.

## 2. Pixel textures

`src/textures.ts` adds four 16×16 tiles with nearest filtering:

| Function | Used for | Look |
| --- | --- | --- |
| `pixelSand` | Ash-Silt ground, paths, coast beach, Split Mesa ground | warm base, ripple lines, hard specks |
| `pixelGrass` | Emerald Canopy ground | chunky leaf clusters and two bright flower pixels |
| `pixelStone` | Still Quarter paving, dungeon floors, rocks and ruins | block courses with mortar pixels |
| `pixelWood` | reserved for timber props | board grain |

`pixelSand`, `pixelGrass`, `pixelStone` and `pixelWood` return a clone with its
own repeat value, so two materials never change each other's tiling. They are
gated by the existing terrain-texture quality option: off on LOW, on for
MEDIUM and HIGH.

## 3. World build from the map and prototype

New set pieces stand in the existing play spaces. Spawns, gateways, enemies and
quests did not move. Each has a landmark entry in `src/regions.ts`, so walking
near it gives the normal discovery toast and reward.

| Region | Set piece | Position | What is built |
| --- | --- | --- | --- |
| Ash-Silt Reach | Sun-Split Arch Ruins | (32, -30) | two-column sandstone gate, gold lintel and emblem, steps, broken wall, rubble |
| Emerald Canopy | Temple of the Emerald Canopy | (-42, -23) | stepped stone and gold temple, pillar porch, dark doorway, pyramid roof, finial, hanging vines |
| Emerald Canopy | Crystal Basin Falls | (-52, -8) pool, cliff at z = -19.4 | five-column mossy cliff, scrolling pixel waterfall, pulsing foam at the pool edge |
| The Split Mesa | Void Citadel & Floating Isles | (64, -26) | dark platform with violet inlay, two-pillar portal gate, pulsing portal disc and ring, six bobbing floating isles with crystals, violet light |
| Tideglass Coast | Tideglass Harbor & Lighthouse | pier at x = -19, lighthouse at (-25, -9) | plank pier with posts and crates, red-and-white lighthouse with lit lamp room, bobbing sail boat |
| Tideglass Coast | Tideglass Sea Arch | (22, 8) | stone arch standing in the shallows with moss collars and gold keystone |
| Tideglass Coast | Old Wreck | (-14, -63) | tilted broken hull, ribs, snapped mast and torn sail |
| The Still Quarter | Still Quarter Obelisk | (0, 32) | round plaza, gold and teal inlay rings, four-step obelisk with glyph strips, eight-column ring with one broken pillar, two teal braziers |

Scatter rules keep random rocks, trees, grass and coast debris out of these
footprints (`inSetpieceFootprint` in `src/world.ts`).

The harbor pier is also walkable: `walkTerrainFn` lifts the player to deck height
over the planks while the visible terrain stays unchanged under them.

## 4. What stayed the same

- All five outdoor regions, both interiors, the Buried Archive and the Vault.
- Gateways, doorways, region state, save/load, discoveries and enemies.
- Ash-Silt camp, day phases, oasis shader, palms, grass, quality tiers.
- Third-person camera, pointer lock, right-drag orbit, wheel zoom and all keys.
- Character models, rigs, combat, inventory, quests, shop, dialogue and map.

## 5. Files changed

- `src/pixel.ts` — new pixel renderer and palette.
- `src/textures.ts` — new pixel tile generators.
- `src/world.ts` — pixel terrain maps, eight set pieces, animation hooks,
  pier walk height, scatter exclusions, `pixelHeight` in quality settings
  (180 / 270 / 350).
- `src/regions.ts` — new landmark entries.
- `src/main.ts` — wires the pixel renderer, quality resize, window resize and a
  `__slice.pixel()` debug getter.
- `src/style.css` — `image-rendering: pixelated` on the canvas; stronger menu scrim.
- `index.html` — title, menu kicker, note and inline favicon.

## 6. Checks and limits

- `tsc --noEmit` passes. `npm run build` passes (about 769 kB JS, 210 kB gzip).
- Checked in the cloud browser at 1280×720, MEDIUM: menu, New Game, region
  changes to Emerald Canopy, Split Mesa, Tideglass Coast, Still Quarter and back
  to Ash-Silt Reach, and screenshots of every set piece.
- Cloud FPS is software rendering (about 2–24 fps on the pixel pass depending on
  view). It is not a real-hardware result.
- The full continent is still split into loadable regions joined by gateways, not
  one seamless 560 m map like the prototype. The map and prototype were used for
  landmark design and geography, not to replace the region system.
- Enemies, villagers, characters and UI are not hand-drawn pixel sprites. They
  are 3D models shown through the pixel pass.
- Boss fight, saves and all key bindings were not re-tested in full after this
  pass; they were left untouched and use the same code paths.
