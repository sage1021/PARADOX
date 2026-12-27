# PARADOX 2D — Pixel Art Direction and Pipeline

This document describes how the 2D build draws its world, where every value
lives, and how to tune it.

## 1. Reference look

The 2D pixel pass follows three reference images supplied for this update:

1. A dark blue stone dungeon with a warm orange torchlit floor and a glowing
   blue crystal.
2. A lush top-down village with outlined clumped trees, a timber and plaster
   house, low stone walls, a pale winding path and flowers.
3. A four-panel set: a beach with pink creatures and teal water, a treehouse
   village with red bunting, an autumn forest with a large hollow tree, and a
   warm desert with ruins and a scorpion.

Shared traits taken from those images:

- Rich, saturated colour, not washed-out pastel.
- Dark ink outlines on silhouettes and on strong light-to-dark edges.
- Trees built from clumped leaf masses with dark, mid, light and bright tones,
  not smooth gradients or flat polygons.
- Houses with a clear roof, timber frame, lit windows, a door, a chimney and a
  flower box.
- Dungeons lit by cold blue shadow and a warm ember pool around the light
  source, with crystal-blue glints on collectibles.
- Ground that reads as meadow green, sea-moss green, ochre sand or violet
  slate, with small hard pixel details instead of soft noise.

The world layout, collision, gameplay coordinates, camera, hit areas, NPCs,
quests and controls did not move. Only presentation changed.

## 2. Pipeline

All of it runs in `ParadoxEngine.render()` (`src/game/engine.ts`) together with
`PixelPass` (`src/game/pixelPass.ts`) and `ParadoxRenderer`
(`src/game/renderer.ts`).

```
world renders -> low-res canvas -> grade + palette snap -> ink outline
              -> nearest-neighbour upscale -> crisp overlay
```

1. **Low-resolution buffer.** `pixelPass.begin(w, h, quality)` sizes a hidden
   canvas to `ceil(w / block) × ceil(h / block)`. The context is scaled so game
   coordinates stay in logical units: the camera, prompts and hit areas are
   unchanged and only raster resolution drops.
2. **World render.** `renderer.render(frame.ctx, w, h, state)` draws the normal
   world (terrain, props, characters, effects, weather, interior) into that
   buffer. In this pass `pixelMode` is on: text that belongs to the world is
   skipped and drawn later.
3. **Grade and palette snap.** `pixelPass.present(ctx)` reads the buffer:
   grades each pixel, snaps it to the 64-colour palette through a 32,768-entry
   RGB 5-5-5 lookup table, then applies the ink outline pass.
4. **Upscale.** The quantised buffer is drawn over the display canvas at 1:1
   canvas pixels with `imageSmoothingEnabled = false`. CSS
   `.pixel-canvas { image-rendering: pixelated; }` keeps zoomed pixels hard.
5. **Crisp overlay.** `renderer.renderOverlay(ctx, w, h, state)` draws prompts,
   floating numbers, NPC tags and speech bubbles, dungeon name labels, the
   `EXIT` label and the plaza road labels at full resolution, unquantised.

### Display canvas and DPR

`handleResize` keeps the display canvas backing store at one canvas pixel per
CSS pixel (device pixel ratio 1). The pixel buffer is already enlarged with
hard edges, so a second high-DPR backing store adds nothing and costs memory.
This also keeps the three quality grids exact at any screen scale.

### Pixel grids

`PIXEL_TARGET_HEIGHT` in `src/game/pixelPass.ts`:

| Quality | Target grid height | Block size at 1280×720 | Grid at 1280×720 |
| --- | --- | --- | --- |
| low | 180 px | `round(720 / 180) = 4` | 320 × 180 |
| medium | 240 px | `round(720 / 240) = 3` | 427 × 240 |
| high | 320 px | `round(720 / 320) = 2` | 640 × 360 |

Block size is rounded to whole canvas pixels so every world pixel becomes an
exact square block. Changing quality rebuilds the buffers and the streamed
region margin.

## 3. Palette

`PIXEL_PALETTE` holds 64 colours in ordered ramps. A nearby colour in the same
ramp is always closer than a far colour in another ramp, so banding stays clean.

| Ramp | Colours | Used for |
| --- | --- | --- |
| Ink, night navy, steel stone, sea-moss | `#0a0c12` `#12141e` `#1c2030` `#2b3044` `#414a5d` `#5d6878` `#87919a` `#4f8672` | Outlines, void, dungeon shadow, steel, moss ground |
| Bone, cream, warm plaza stone | `#e6dfcb` `#fff9ea` `#6f6557` `#9b917f` `#c4b8a0` | Plaster, paths, plaza flagstones, labels |
| Earth, timber, roof umber | `#2a1914` `#3f271b` `#5a3824` `#7a4c2d` `#9c6538` `#c1884c` `#e0ad64` | Trunks, beams, doors, roofs, warm wood |
| Sand, ochre, torch gold | `#f3cf86` `#ffe4a8` `#7a5a2a` | Dunes, gold trim, torch light |
| Meadow olive | `#5a7a3e` `#7ea14f` `#a4c266` | Still Quarter grass and foliage |
| Canopy greens | `#0e2a1d` `#143a27` `#1d5032` `#28683e` `#368447` `#4aa24f` `#97d46a` `#c2e784` | Forest shadow to sunlit leaf, moss, vines |
| Wetland teals | `#0c2b34` `#103d49` `#165763` `#1f7680` `#2d979c` `#52b9b8` `#8cdcd4` | Sea, wetland pools, rivers, foam |
| Crystal blues | `#101f4a` `#173472` `#1f4fa0` `#2c72c9` `#4a99e2` `#7cc2f3` `#b6e3fb` | Dungeon light, deep water, waystone glow, crystals |
| Split Mesa violets | `#20172f` `#322247` `#493163` `#654586` `#8661a8` `#ae92c8` `#d9cbea` | Mesa ground, rifts, rifts glow |
| Ember and firelight | `#6e2418` `#a4341e` `#d44f27` `#f0762b` `#fa9e3e` `#ffc95f` | Torch pools, embers, warm highlights |
| Rose and warning reds | `#8f2740` `#d63f52` `#ff7d86` | Flowers, damage, accents |

### Palette snap

- A 5-5-5 RGB lookup table (32,768 buckets) is built once in the `PixelPass`
  constructor.
- Distance is weighted for perceived luminance:
  `dr² × 2 + dg² × 4 + db² × 3`.

### No dithering

There is no dither pass. Clean colour bands match the reference art and avoid
the flat checker patches that palette snapping produced on mist and ground
washes.

## 4. Colour grade

Applied per pixel before the palette snap, in `PixelPass.present()`:

1. Luminance `lum = 0.299 r + 0.587 g + 0.114 b`.
2. Saturation 1.14: `c = lum + (c - lum) × 1.14`.
3. Contrast 1.07 around pivot 120, plus a small warm bias:
   `(c - 120) × 1.07 + 120`, then `+2` on red and green and `+3` on blue.
4. Clamp to 0–255.
5. Soft S-curve per channel: `c × 0.82 + c² × (3 - 2c) × 0.18`.

The grade is deliberately modest. More saturation turns muted plaza stone and
meadow into neon confetti; less leaves the world grey.

## 5. Ink outline pass

After the snap, a second pass writes the ink outline:

- Luminance of each snapped pixel: `(r × 77 + g × 150 + b × 29) >> 8`.
- A pixel is outlined when its luminance is at least 60 and a 4-neighbour is
  darker by at least `PIXEL_OUTLINE_THRESHOLD` (56).
- The outlined pixel is pulled toward dark navy ink:
  `r = r × 0.18 + 6`, `g = g × 0.18 + 7`, `b = b × 0.18 + 12`.

This gives characters, trees, houses, rocks, crystal glints and bright props a
dark contour in the reference style. Flat areas and low-contrast stone stay
clean.

## 6. World art changes

### Terrain (`src/game/envRenderer.ts`)

- Region washes were retuned: sunlit meadow for the Still Quarter, warmer
  ochre for the desert, sea-moss green for the coast, slate-violet for the
  Split Mesa, deeper emerald for the rainforest.
- Transition washes, canopy dapple and worn-ground patches were made lighter
  so palette snapping does not turn them into flat blobs.
- New hard-edged pixel ground detail is painted into the cached terrain
  texture per biome:
  - desert ripple lines and paired sand/shadow specks;
  - rainforest leaf clumps, highlights and rare bright blossoms;
  - fractured violet-slate slabs, light edges and hairline cracks;
  - coast reed clumps, shallow marsh glints and pale shell specks;
  - meadow and settlement grass variation.
- All detail uses a seeded random generator (`rng(seed)`), so the terrain
  cache is identical every run.

### Trees (`EnvRenderer.getTreeSprite`)

`drawFacetedCrown` was replaced by `drawLeafCrown`: one ink silhouette, then
dark, mid, light and bright blobs, plus small ink notches between clumps.

- **Birch**: ink-outlined pale trunk with bark marks and root flares; six-blob
  clumped crown.
- **Kapok**: buttress-root trunk with ink outline and two-tone wood; seven-blob
  wide canopy; sunlit speckles; two hanging vines with green edges.
- **Oasis palm**: ink-outlined curved trunk with segment rings; drooping
  two-tone fronds and date clusters.

Sprites are painted once into a cache and reused each frame.

### Houses, ruins and bridges

- **Abandoned and coastal houses** (`drawProp`): ink silhouette, plaster walls
  with shading, timber frame and braces, stone foundation, shingled gable roof
  with a lit left plane and shaded right plane, ridge highlight, chimney with
  a curl of smoke, mullioned navy windows with a diagonal glint and brass
  crossbars, an ajar plank door, a flower box with blossom pixels and an attic
  vent with a lit brass cross. Coastal houses use a blue-grey roof and blue
  trim; woodland houses use umber roof and gold trim.
- **Moss ruin**: ink slab with two-tone stone, a mossy top band, mortar cracks
  and small gold flecks; it reads as masonry, not a flat green patch.
- **Bridges** (`src/game/renderer.ts`): decks now draw an ink outline, plank
  or slab seams, edge posts and a shadow band. Bridge palettes were retuned to
  the pixel palette (`cobble`, `sand_trail`, `forest_path`, `broken_slate`,
  `coastal_stone`).

### Characters and enemies

Bodies are unchanged geometry and animation, drawn into the low-res buffer and
snapped to the palette, then outlined by the ink pass. Bosses (desert brute,
rainforest guardian, fractured split torso) and common enemies (vector, hunter,
corrupted) keep their distinct drawn bodies.

## 7. Dungeon lighting

`ParadoxRenderer.renderInterior()` adds three lighting layers after the scene
is drawn and before the pixel pass:

1. **Cool shadow** — multiply fill `rgb(108, 122, 176)` over the viewport.
2. **Ember pool** — overlay blend, radial gradient centred on the player
   (radius 250, `rgba(255,190,96,0.95)` to transparent) and a smaller pool
   around the exit beacon (radius 84).
3. **Crystal glints** — screen blend, tight blue radial glow (radius 42) on
   each uncollected collectible inside the view.

Because these are gradients under the palette snap, they become flat colour
bands: blue stone, warm orange floor, light grey-blue edges. The light stays
inside the halls because the overlay blend leaves the black void unchanged.

Interiors keep the room, corridor, door, trap, puzzle and prop drawing from
`src/game/dungeonRenderer.ts`.

## 8. Crisp overlay

`renderOverlay()` runs after the upscale with `pixelMode = false`.

- Dungeon: `EXIT` label above the entry-room beacon.
- Overworld: settlement plaza road labels (`W • DESERT`, `N • CANOPY`,
  `E • MESA`, `S • COAST`), dungeon entrance names, NPC name tags and speech
  bubbles.
- Always: floating combat and reward numbers, and the world interact prompt
  when playing.

To avoid drawing labels twice, `labelState.suppressInWorld` is set while the
world is rasterised into the low-res buffer. `drawNpc` and
`drawPopulationNpc` skip tags and bubbles in that state; `drawNpcLabel` in
`src/game/characterRenderer.ts` draws them at the same anchors in the overlay.
It is the one shared placement function for both passes, so the low-res and
crisp positions cannot drift.

## 9. Tuning values

| What | Where | Value |
| --- | --- | --- |
| Palette | `src/game/pixelPass.ts` `PIXEL_PALETTE` | 64 colours |
| Grid height | `PIXEL_TARGET_HEIGHT` | low 180, medium 240, high 320 |
| Ink threshold | `PIXEL_OUTLINE_THRESHOLD` | 56 luminance |
| Grade | `PixelPass.present()` | sat 1.14, contrast 1.07, bias +2/+2/+3, S-curve 0.82 / 0.18 |
| Weather mist alpha | `src/game/renderer.ts` `drawWeatherOverlay` | 0.03 haze, 0.035 other |
| Player ground ring | `src/game/renderer.ts` | alpha 0.56, width 2.2 |
| Dungeon shadow | `src/game/renderer.ts` `renderInterior` | multiply `rgb(108,122,176)` |
| Ember pool | `src/game/renderer.ts` `renderInterior` | player radius 250, exit radius 84 |
| Crystal glint | `src/game/renderer.ts` `renderInterior` | radius 42, screen blend |

## 10. Files

| File | Role in the pixel pass |
| --- | --- |
| `src/game/pixelPass.ts` | New. Palette, LUT, grade, snap, ink outline, low-res buffer, upscale |
| `src/game/engine.ts` | Calls `begin` / `render` / `present` / `renderOverlay`; DPR 1 resize; `getDebugPixelInfo()` |
| `src/game/renderer.ts` | `pixelMode` flag, deferred labels and EXIT, `renderOverlay`, dungeon lighting, bridges, mist alpha |
| `src/game/envRenderer.ts` | Region washes, pixel ground detail, clumped trees, both houses, moss ruin |
| `src/game/characterRenderer.ts` | Shared `drawNpcLabel`, inline tag suppression |
| `src/game/populationRenderer.ts` | Split out `drawPopulationNpcLabels`, inline tag suppression |
| `src/game/labelState.ts` | New. Two-line shared switch for label suppression |
| `src/components/TitleMenu.tsx` | PARADOX branding, pixel quality copy, credits, footer |
| `src/components/WorldMapModal.tsx` | Continent Atlas layout, badges, legend, region guide, charted landmarks |
| `src/index.css`, `src/App.tsx` | `.pixel-canvas`, class on the canvas |
| `index.html`, `package.json` | Title, star favicon, package name `paradox-2d` |

## 11. Limits

- Characters keep their existing drawn shapes. The pixel pass outlines and
  recolours them, but it does not redraw their anatomy as fully hand-pixelled
  sprites.
- Interiors keep their simple room blocks; the main new interior look comes
  from the lighting layers.
- The overlay layer is crisp by design. Prompts and labels are not pixelated.
- The 2D build has one map view (the Continent Atlas in React) and its own
  small fog grid; it does not use the 3D build's terrain or set pieces.
