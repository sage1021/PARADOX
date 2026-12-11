# PARADOX — playable web build

Playable browser build of PARADOX. The module docs in `paradox-docs/` describe the
Unity target. This folder holds the web prototype.

## Run

```bash
npm ci
npm run dev
```

Build: `npm run build` (output in `dist/`). Stack: Vite, React 19, TypeScript,
Tailwind 4. The game world is drawn on a canvas; UI is React.

## What this update adds

### Bosses

The three elites now have their own bodies, not scaled copies of normal enemies.
They are drawn by `kind` in `src/game/characterRenderer.ts`.

- **Desert elite** — armoured brute with halo, spear, cloak and spikes.
- **Rainforest elite** — rooted guardian with antlers, vines and a seed core.
- **Fractured elite** — split floating torso with a light seam, mask and
  orbiting shards.

All elites are 1.32x scale. They share a ground rune, phase-2 effects, a hit shake,
an attack windup and a death fall. The spawn point sits at `st.y + 150`, so the
anomaly marker does not cover the boss head.

### Enemies

The three common enemy types have readable silhouettes:

- **Vector** — hovering drone with a lens, vanes, antenna and orbit ring.
- **Hunter** — hooded stalker with a mask slit, split coat and a blade that pulls
  back during windup.
- **Corrupted** — four-legged spined beast with horn, tail and ribs.

Charge lines, recoil and death fall show intent. Behaviour and difficulty did not
change.

### Main menu

`src/components/TitleMenu.tsx` is a cinematic title screen: dark wash, emblem,
wordmark, tagline, premise and numbered rows.

Options: New Game, Continue, Settings, Credits. Continue is disabled when no save
exists. Settings has quality (low / medium / high), density and audio toggles.
Credits lists the stack. Exit is not shown: a web page cannot close itself.

The menu is responsive. At small widths the rows stack and all options stay
visible.

### Water

`waterAt()` in `src/game/world.ts` reports the water type under the player.
The player can wade in any water except chasm zones.

- Wading speed is 0.55x normal (dash 540).
- Non-chasm water no longer pushes the player out.
- The footstep sound is suppressed and wade rings are drawn.

There is no drowning and no new stamina system.

### NPC daily life and dialogue

Regional NPCs keep their existing schedules, but now walk to activity stops.
A speech bubble shows the stop label, and a line tells the player to come back
later. Generic dialogue adds a second rumour and a line about the current
activity. Region role lines and quest chain notes remain.

No new quests or quest markers were added.

## QA

`npx tsc --noEmit` and `npm run build` pass. Screenshots in `qa/`:

| File | Content |
| --- | --- |
| `menu-title.png` | Title menu |
| `menu-mobile.png` | Menu at 375 px |
| `menu-settings.png` | Settings panel |
| `menu-settings-mobile.png` | Settings at 375 px |
| `menu-credits.png` | Credits panel |
| `boss-desert.png` | Desert elite |
| `boss-rainforest.png` | Rainforest elite |
| `boss-fractured.png` | Fractured elite |
| `enemies-standard.png` | Vector, hunter and corrupted |
| `water-wade.png` | Player wading |

Checked by hand: New Game creates a save, reload shows Continue, Continue
restores position, Settings changes quality, low quality runs at 60 FPS in the
cloud browser.

Not checked in motion: boss attack and death animation, NPC activity bubble on a
live schedule. Landscape and wide-screen menu layouts are not checked.

## Save data

Save key `paradox_evolution_save_v2`. Density key `paradox_population_density_v1`.
Save format and controls are unchanged.
