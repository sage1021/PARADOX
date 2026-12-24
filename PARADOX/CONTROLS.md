# PARADOX 2D — Controls

Controls are unchanged by the pixel-art pass. The in-game list is also in the
Codex (`L` or `J`) on the Controls tab, and the on-screen HUD buttons map to the
same actions.

## Movement

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Run in eight directions |
| Hold `Ctrl` | Walk slowly |
| Water (not chasm) | Wade at 0.55x speed; rings show under the feet; no drowning |

The camera follows the player. Aim faces the mouse pointer.

## Combat and abilities

| Input | Action |
| --- | --- |
| Left mouse button | 3-hit combo attack (hold to keep attacking) |
| Right mouse button, `E`, or `K` | Character Paradox ability |
| `Space` or `Shift` | Dodge; a close dodge gives a Perfect Evade and opens a counter window |
| Hold `Alt` | Block (70% damage reduction); a perfectly timed block negates the hit and staggers the attacker |
| `Q` or `Tab` | Contextual switch and Shift Surge |
| `1` / `2` / `3` | Switch character: Jon / Vivian / Yu (when unlocked) |
| `R` | Use Quiet Salt Tonic from the shared pack |

Positional rules: rear hits deal bonus damage; a guarding elite absorbs frontal
hits; striking an enemy during its windup interrupts it.

## Interaction

| Input | Action |
| --- | --- |
| `F` (or left-click the prompt) | Interact: talk to NPCs, read clues, use puzzles, open doors, enter dungeon entrances, leave a dungeon from its entry room |
| Dialogue: `Space`, `Enter`, or `F` | Advance a line; pick a choice with the mouse or the choice buttons |

World prompts show the key and the action, for example `[F] Investigate: The
Buried Sanctum` or `[F] Leave The Buried Sanctum`.

## Menus

| Input | Action |
| --- | --- |
| `M` | Open or close the Continent Atlas (map) |
| `I` or `C` | Open or close Inventory, equipment, upgrades and shop |
| `L` or `J` | Open or close Journal and Codex: quests, chains, records, roster, dungeons, controls |
| `Esc` | Pause and unpause; pause holds Resume, graphics quality (low / medium / high), population density, mute and New Game |

While a modal is open, the game is paused. Fast travel is available from the
Atlas: pick any discovered Waystone.

## Title menu

| Option | Action |
| --- | --- |
| Continue | Load the existing save. Only shown when a save exists |
| New Game | Start a fresh run. Replaces the old save |
| Settings | Graphics quality, population density, mute |
| Credits | Build stack, PARADOX 2D build name, draft-content note |

Graphics quality and population density are saved to local storage as soon as you pick them.

## HUD

The bottom-right buttons mirror keyboard actions: `LMB` attack, `E` ability,
`SPC` dodge, `R×2` tonic count, `Q` contextual shift. The bottom bar shows the
current interact prompt, for example `F Leave The Buried Sanctum`.
