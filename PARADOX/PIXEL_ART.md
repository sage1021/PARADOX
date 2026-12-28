# PARADOX — Illustrated 2D Visual Standard

**Status: Official visual direction. Pixel-art rendering is deprecated and prohibited.**

## Visual benchmark

Use the lush, hand-drawn illustrated 2D RPG reference supplied by the project owner as the visual authority. PARADOX should read as a cohesive, professionally illustrated adventure RPG, not as pixel art, low-poly art, or a collection of primitive geometric placeholders.

## Required appearance

- Hand-painted / hand-drawn illustrated environments with layered detail.
- Rich, natural regional colour palettes and controlled atmospheric lighting.
- Organic terrain edges and transitions between sand, grass, soil, stone and water.
- Distinctive regional architecture, vegetation, rocks, props and landmarks.
- Expressive character art with consistent proportions, readable silhouettes and detailed clothing.
- Consistent rendering language across world art, characters, NPCs, enemies, interiors, menus and UI.
- Illustrated outlines and texture should come from the art assets themselves, not from a pixelation or palette-quantisation post-process.

## Prohibited

- Pixel art, 8-bit/16-bit styling and nearest-neighbour pixel enlargement.
- Low-resolution render buffers, pixel-grid snapping or palette quantisation.
- Pixelated CSS canvas rendering.
- Low-poly geometric art as the final visual direction.
- Mixing pixel-art sprites with illustrated backgrounds.
- Repetitive square tile appearance or obvious block-based terrain.
- Treating procedural geometric placeholders as finished production art.

## Rendering and performance

The world is rendered directly to the display canvas at its normal backing resolution. Do not reduce the entire scene to a small raster buffer and upscale it. Preserve the existing gameplay coordinate system, camera, collision, world dimensions, map layout, combat and interaction logic.

Low-end hardware performance must be maintained through efficient asset loading, sprite atlases, caching, controlled texture sizes, culling, batching and lightweight effects—not by pixelating the entire game.

## Asset acceptance checks

Reject an asset if it:
1. Looks pixelated, blocky or low-poly.
2. Does not match the approved illustrated reference.
3. Has inconsistent character proportions or animation frames.
4. Uses a different art style from neighbouring assets.
5. Is a concept poster rather than a usable game asset.
6. Contains an opaque background where transparency is required.

## Implementation status

The pixelation post-processing stage and pixelated canvas CSS are being removed. This is a foundational rendering correction, not the completed art overhaul. Existing terrain and procedural NPC drawings still require replacement or substantial refinement with approved illustrated assets. Do not report the world as fully converted until those assets are integrated and visually verified.

## Required implementation sequence

1. Remove pixelation and palette-quantisation rendering.
2. Replace flat/procedural terrain presentation with layered illustrated regional environment assets.
3. Integrate illustrated vegetation, buildings, props, paths, rocks, water and environmental details.
4. Integrate approved animated sprites for playable characters, named NPCs, ordinary NPCs and enemies.
5. Upgrade dungeon and interior visuals to the same standard.
6. Verify visual consistency and performance on low-end hardware.
7. Preserve gameplay systems and test for regressions after each stage.
