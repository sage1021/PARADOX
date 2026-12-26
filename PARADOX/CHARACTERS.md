# PARADOX — Character Reference

This file is the character sheet reference for the 2D pixel build. **Always use
this roster and these visual descriptions when drawing, writing, naming or
adding PARADOX characters.** The ten figures below are the established
characters of the Paradox Class. Names, order and looks follow the reference
sheet supplied by the project owner.

- Reference image in this folder:
  [`assets/characters/character-sheet.png`](assets/characters/character-sheet.png)
- Code data: `src/game/characters.ts` (`PLAYABLE_CHARACTERS`,
  `PARADOX_CATALOGUE`, `ROSTER_ORDER`)
- Planned total: 23 Paradox Class characters; 10 are established and listed
  here.

The supplied sheet carries the name plaques. The PNG in this folder is a clean
recreation of that sheet with the same two-row order and no plaques. If the
original file is added to the folder later, replace the PNG with it; the roster
below does not change.

## Sheet layout

Two rows of five full-body figures on a pale cream background, facing forward.

| Position | Row 1 | Row 2 |
| --- | --- | --- |
| 1 | Jon Lee Han | Mera |
| 2 | Yu Van Goh | Eelder Myrin |
| 3 | Vivian Smith | Milo |
| 4 | Karim | Tessa Gibbins |
| 5 | Julian Rogers | Ma Caroline |

This order matches `PARADOX_CATALOGUE` index 1 to 10 and `ROSTER_ORDER`:
`jon`, `yu`, `vivian`, `karim`, `julian`, `mera`, `myrin`, `milo`, `tessa`,
`caroline`.

## Roster

### 1. Jon Lee Han

- **Epithet:** The Son of Good • **Secondary title:** The Forsaken Paradox
- **Domain:** Duality
- **In the 2D build:** Playable from the start (`1`, key hint 1). Ability:
  Overlap Rift. Attack: Duality Strike. Passive: Under Pressure.
- **Look (sheet):** Young man with messy black hair and dark eyes. Black leather
  biker jacket with silver zips, worn open over a plain black shirt. Silver
  pendant on a chain. Black fingerless gloves. Black cargo trousers with thigh
  pockets. Black lace-up boots.
- **In-game palette (`characters.ts`):** coat `#1f2229`, inner `#121317`, hair
  `#171a20`, skin `#e6ccb5`, eyes `#2a201c`, accent `#e07a68`.
- **Equipment:** Wrapped Iron Knuckles, Layered Charcoal Coat, Two-Halves Tag.

### 2. Yu Van Goh

- **Epithet:** The One Who Holds Nothing • **Secondary title:** The Key to
  Everything
- **Domain:** Emptiness
- **In the 2D build:** Playable story character (`2`). Ability: Irrelevance.
  Attack: Hollow Sweep. Passive: Unbound Key.
- **Look (canon):** Young man with short black hair. **White** high-collar tunic
  with Chinese frog-clasp buttons down the chest, a white sash belt at the waist.
  Baggy white trousers. Pale boots. Pale gloves. No ornament. The clothing must
  stay white; the black-clothing version is retired.
- **In-game palette:** coat `#ecebe4`, inner `#d8d4c8`, hair `#131419`, skin
  `#e5d4c3`, eyes `#3b414a`, accent `#d8d6cf`.
- **Equipment:** hand band, draped garment, keepsake key.

### 3. Vivian Smith

- **Epithet:** The Auroral Witness • **Secondary title:** The Wound of Wisdom
- **Domain:** Choice-Sight
- **In the 2D build:** Playable story character (`3`). Ability: Choice-Sight.
  Attack: Branching Lance. Passive: Divergent Lens.
- **Look (sheet):** Dark-skinned woman with long black locs tied into a high
  ponytail. Gold hoop earrings and gold necklaces. Cream puff-sleeve blouse
  under a fitted black corset-style vest with gold buttons. Long black skirt
  with a gold chain belt and gold embroidery along the hem. Gold bangles.
- **In-game palette:** coat `#1c1d24`, inner `#efe4cd`, hair `#0e0f13`, skin
  `#7a4d38`, eyes `#2b1c15`, accent `#6ad9cf`.
  Note: the sheet above is the visual authority. Their 2D models live in
  `src/game/characterModels.ts`; their portraits are in
  `src/components/Portraits.tsx`.
- **Equipment:** Glass Surveyor's Stylus, Slate-Teal Field Trench, Auroral
  Collar Brooch.

### 4. Karim

- **Epithet:** The Sands of Borrowed Time • **Secondary title:** The Child of
  Echo
- **Domain:** Echoed Time
- **In the 2D build:** In-world echo at the Silt Oasis in Ash-Silt Reach
  (`npc_karim`, world 1210, 2235). Story dialogue and an optional quest. No
  playable kit yet.
- **Look (sheet):** Young teenage boy with short, dark curly hair. Warm tan
  scarf wrapped around the neck with one long end hanging down the chest. Cream
  shirt under a brown sleeveless vest with shoulder straps. Brown belt with a
  pouch. Dark gloves. Baggy brown trousers. Brown boots.
- **In-game fields:** accent `#e0b263`, secondary `#9c7848`.
- **Dialogue / quest note:** Speaks through temporal echoes; full playable kit
  is reserved for a later stage.

### 5. Julian Rogers

- **Epithet:** The Linguistic Blade • **Secondary title:** The Scribe of
  Echoed Futures
- **Domain:** Language
- **In the 2D build:** In-world NPC on the Tideglass Coast (`npc_julian`, world
  2010, 3600), titled The Notebook Witness. Appears in a character quest, the
  ledger chain and the coast records.
- **Look (sheet):** Pale man with wavy dark hair and a serious face. Long dark
  navy-charcoal coat with a high collar over a black shirt. Dark trousers and
  black boots. Dark gloves. Carries a small closed notebook in both hands.
- **In-game fields:** accent `#8d9cb0`, secondary `#cfd6e0`.
- **Equipment (catalogue):** Split-Edge Shortblade.

### 6. Mera

- **Epithet:** The Eternal Witness • **Secondary title:** The One Who Changes
  All By Watching
- **Domain:** Observation
- **In the 2D build:** Established catalogue character (`planned_catalogue`).
  Has a preview rig in the catalogue; in-world appearance and gameplay kit are
  pending a later stage.
- **Look (sheet):** Dark-skinned woman with long, wavy deep-blue hair and
  golden eyes. Gold earrings, necklace and bracelets. Royal-blue off-the-shoulder
  gown with gold trim at the neckline, a gold chain belt and a long skirt with
  a gold pattern along the hem. Composed, still posture.
- **In-game fields:** accent `#d9b44a`, secondary `#253c6e`.

### 7. Eelder Myrin

- **Epithet:** The Absolved Sin • **Secondary title:** The Wolf Who Cannot
  Forgive Himself
- **Domain:** Guilt and Weight
- **In the 2D build:** Established catalogue character (`planned_catalogue`).
  Preview rig only; in-world appearance and gameplay kit pending a later stage.
- **Look (sheet):** Large, broad humanoid wolf. Dark grey fur with lighter
  grey on the muzzle and chest, amber-yellow eyes and a heavy brow. Brown hooded
  cloak clasped over the shoulders. Long belted dark-brown tunic. Brown
  trousers. Big clawed grey paws. Calm, tired, deliberate stance.
- **In-game fields:** accent `#8c7a6b`, secondary `#453e3a`.

### 8. Milo

- **Epithet:** The Wound That Mends • **Secondary title:** The Child of the
  Final Act
- **Domain:** Exchange
- **In the 2D build:** In-world NPC in the Emerald Canopy (`npc_milo`, world
  2320, 1420), titled The Fragment Keeper. Appears in a character quest and the
  canopy records.
- **Look (sheet):** Android boy with an early-teen build and dark hair. Bright
  blue glowing eyes. **No goggles** on the head, in models, portraits or previews.
  White cropped jacket with dark shoulder straps over a dark under-shirt. Dark
  shorts with a belt. Exposed silver mechanical arms and legs with dark joints.
  Grey-silver boots.
- **In-game fields:** accent `#89c4a6`, secondary `#9fb0ba`.

### 9. Tessa Gibbins

- **Epithet:** The Unfinished Erasure • **Secondary title:** The Girl Who
  Refused The End
- **Domain:** Projection
- **In the 2D build:** In-world NPC in the Still Quarter (`npc_tessa`, world
  2340, 2585), titled The Shadow Reader. Appears in a character quest, the
  unfinished easel clue and the hidden-door chain.
- **Look (sheet):** Teenage girl with a short dark bob and blue eyes. Cream
  shirt with rolled sleeves under dark bib overalls with paint stains in blue
  and orange. Dark gloves. Holds a sketchbook. **No bow and arrow.** Dark boots.
- **In-game fields:** accent `#c97b63`, secondary `#546b80`.

### 10. Ma Caroline

- **Epithet:** The Great Silence • **Secondary title:** The One Whose Presence
  Proves Absence
- **Domain:** Silence
- **In the 2D build:** Established catalogue character (`planned_catalogue`).
  Preview rig only; in-world appearance and gameplay kit pending a later stage.
- **Look (sheet):** Elderly woman with white hair pulled back and a lined face.
  Brown cardigan and shawl over a grey-teal top. Long tan skirt. Brown shoulder
  bag with a strap across the chest. A necklace at the collar. Simple dark
  shoes. Holds a dark walking stick in one hand. No ornamental magic.
- **In-game fields:** accent `#cfc9bc`, secondary `#5c5953`.

## Phase 2 canon audit notes

- **Jon Lee Han:** clothing stays black (jacket, shirt, trousers, boots). Hair,
  face, zips, pendant and gloves are unchanged.
- **Vivian Smith:** a Black woman with dark skin and black locs. Skin, hair and
  outfit are unchanged.
- **Mera:** dark-skinned woman in a royal-blue off-the-shoulder **gown** with
  gold trim, gold chain belt and gold-patterned hem. The model and portrait now
  match the gown (the earlier ivory column dress and pale skin were wrong).
- **Eelder Myrin:** a **wolf**, not a human. Dark grey fur, lighter grey muzzle
  and chest, amber-yellow wolf eyes, brown hooded cloak.
- **Milo:** no goggles exist in any 2D model, portrait or preview.
- **Tessa Gibbins:** no bow and arrow exists anywhere in the 2D build. She
  carries a sketchbook.
- **Ma Caroline:** brown bag, necklace and walking stick are drawn in the
  catalogue model and portrait.
- **Boris:** is not present in the 2D build (`PARADOX/`). No model, portrait,
  NPC or document in this folder references Boris. Nothing was added or changed.
- **World NPCs:** Julian, Milo and Tessa now draw with the same catalogue model
  that the roster preview uses, so their look matches their portraits.

### Where character appearance data lives

- `src/game/characters.ts` holds the canonical names, titles, `visualNotes`,
  accent colours and equipment for all ten catalogue entries. Textual identity
  is read from here by the Codex, roster, inventory and catalogue panel.
- `src/game/characterCatalogueRenderer.ts` draws every catalogue entry from
  one `id`-keyed model. The Codex system tab, the inventory preview and the
  world NPCs for Julian, Milo and Tessa all call this one renderer.
- `src/components/Portraits.tsx` draws HUD and dialogue portraits, keyed by
  character id, from the same canon descriptions.
- `src/game/characterModels.ts` draws the three playable characters in the
  world and in the inventory preview. `src/game/world.ts` holds the matching
  NPC palette for each world NPC.
- The reference image `assets/characters/character-sheet.png` still shows Yu
  in black. The project owner's written direction (Yu must be white) overrides
  the sheet for Yu; the sheet remains the reference for the other nine.

## Rules for future work

- Keep the ten names, spellings and index order exactly as listed. The sheet
  spells **Eelder Myrin** and **Ma Caroline**.
- Use the sheet look for new sprites, portraits, renders, UI cards and art
  prompts. Do not invent new outfits for these ten without an updated sheet.
- Jon, Yu and Vivian are the playable characters. Karim, Julian, Milo and Tessa
  are present in the world. Mera, Eelder Myrin and Ma Caroline are catalogue
  entries with preview rigs only.
- Equipment stays bound to its owner character; never transfer or duplicate it.
- Region names, quests and records marked `[Proposal]` are draft material. The
  characters above are established and are not proposals.
