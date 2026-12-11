import {
  CatalogueCharacterId,
  DialogueLine,
  PlayableCharacterId,
  QuestDef,
  RegionDef,
  RegionId,
} from './types';

export const WORLD_SIZE = 4800;

export const REGIONS: Record<RegionId, RegionDef> = {
  settlement: {
    id: 'settlement',
    name: 'The Still Quarter',
    subtitle: 'Forgotten Settlement • Recently Vacated, Ancient Beneath',
    isProposalName: true,
    center: { x: 2400, y: 2400 },
    bounds: { x: 1620, y: 1620, w: 1560, h: 1560 },
    groundColor: '#5c6655',
    groundAccent: '#737c66',
    grassColor: '#85916e',
    ambientTint: 'rgba(218, 206, 178, 0.07)',
    particleColor: '#e8dfc8',
    chordRoot: 220,
  },
  desert: {
    id: 'desert',
    name: 'Ash-Silt Reach',
    subtitle: 'Ancient Desert • Buried Foundations & Oasis',
    isProposalName: true,
    center: { x: 860, y: 2400 },
    bounds: { x: 0, y: 1100, w: 1760, h: 2600 },
    groundColor: '#b59462',
    groundAccent: '#cca973',
    grassColor: '#9c8a56',
    ambientTint: 'rgba(235, 194, 128, 0.1)',
    particleColor: '#f2d59b',
    chordRoot: 196,
  },
  rainforest: {
    id: 'rainforest',
    name: 'Emerald Canopy',
    subtitle: 'Dense Rainforest • Waterfalls & Overgrown Ruins',
    isProposalName: true,
    center: { x: 2400, y: 860 },
    bounds: { x: 0, y: 0, w: 4800, h: 1740 },
    groundColor: '#2f5440',
    groundAccent: '#3e6b50',
    grassColor: '#569464',
    ambientTint: 'rgba(72, 148, 122, 0.09)',
    particleColor: '#a8f0c8',
    chordRoot: 246.94,
  },
  fractured: {
    id: 'fractured',
    name: 'The Split Mesa',
    subtitle: 'Fractured Landscape • Controlled Physical Discrepancy',
    isProposalName: true,
    center: { x: 3940, y: 2400 },
    bounds: { x: 3040, y: 1100, w: 1760, h: 2600 },
    groundColor: '#5c5258',
    groundAccent: '#72656d',
    grassColor: '#8e7d88',
    ambientTint: 'rgba(182, 168, 196, 0.08)',
    particleColor: '#dcd4e6',
    chordRoot: 174.61,
  },
  coast: {
    id: 'coast',
    name: 'Tideglass Coast',
    subtitle: 'Coastal & Wetlands • Channels, Docks & Sunken Cistern',
    isProposalName: true,
    center: { x: 2400, y: 3940 },
    bounds: { x: 0, y: 3060, w: 4800, h: 1740 },
    groundColor: '#536b6e',
    groundAccent: '#6b8587',
    grassColor: '#779e8e',
    ambientTint: 'rgba(116, 186, 198, 0.09)',
    particleColor: '#c4eef2',
    chordRoot: 261.63,
  },
};

export const REGION_WHISPERS: Record<RegionId, { speaker: string; color: string; text: string }> = {
  settlement: {
    speaker: 'Jon Lee Han',
    color: '#e07a68',
    text: 'Bowls still on the table. No signs of a fight. And the plaza shadow is leaning the wrong way.',
  },
  desert: {
    speaker: 'Jon Lee Han',
    color: '#e0b263',
    text: 'The wind blows west, yet the sand around those half-buried walls keeps settling back into footprints.',
  },
  rainforest: {
    speaker: 'Observation',
    color: '#7cd9a8',
    text: 'Under the heavy canopy, older stone rooms sit wrapped in roots thick enough to swallow a street.',
  },
  fractured: {
    speaker: 'Observation',
    color: '#d8d6cf',
    text: 'Only parts of the cliff let go. The rest keeps acting as if gravity hasn’t noticed.',
  },
  coast: {
    speaker: 'Observation',
    color: '#6ad9cf',
    text: 'The tide pauses halfway up the dock posts. Faint pale light forks across the still water.',
  },
};

export interface LoreCatalogEntry {
  id: string;
  title: string;
  region: RegionId;
  isProposal: boolean;
  surfaceText: string;
  contradictionText: string;
  truthThreshold: number;
  relatedCharacter?: CatalogueCharacterId;
  /** [Proposal] Gating: these records are deliberately not readable by everyone or every lens. */
  requiresCharacter?: CatalogueCharacterId;
  requiresFlag?: string;
  requiresItemId?: string;
  dualReadingForJon?: boolean;
  choiceSightHint?: string;
}

export const LORE_CATALOG: LoreCatalogEntry[] = [
  {
    id: 'rec_plaza_disturbance',
    title: '01. Marker at the Still Quarter',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'A municipal survey stone recorded nothing unusual until the morning the shadow ceased to follow the sun. Three streets were found empty by noon; a kettle on the east lane remained warm for four days.',
    contradictionText:
      '[DISCREPANCY] Underneath the current survey date sits a second chisel mark reading forty years later—weathered older than the original.',
    truthThreshold: 25,
    relatedCharacter: 'jon',
    // Jon carries both timelines: he can perceive the older/second layer without waiting for Truth.
    dualReadingForJon: true,
    choiceSightHint: 'Possibility only: one mark may postdate the other, or both may have been cut in the same afternoon.',
  },
  {
    id: 'rec_notebook_trace',
    title: '02. Torn Leaf — On Physical Sentences',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'Found pinned under an iron lamp: "A door defined carefully enough stops needing timber. Do not speak the name of the sealed quarter aloud; the walls still listen for grammar." — J.R.',
    contradictionText:
      '[OBSERVATION] The last line is written in dry ink, yet the paper bends outward along the letters as if resisting weight.',
    truthThreshold: 30,
    relatedCharacter: 'julian',
  },
  {
    id: 'rec_easel_note',
    title: '03. Unfinished Canvas at the Square',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'A small wooden easel abandoned near the northern lane. Paint flecks of ochre and slate still cling to the frame. The painting shows an impossible sealed door standing between floating basalt shelves.',
    contradictionText:
      '[DISCREPANCY] The dust layer proves this canvas was painted weeks before anyone in the settlement reported seeing the eastern cliffs split.',
    truthThreshold: 35,
    relatedCharacter: 'tessa',
  },
  {
    id: 'rec_coast_ledger',
    title: '04. Harbor Watch — Tideglass Notes',
    region: 'coast',
    isProposal: true,
    surfaceText:
      'Margin observations on damp vellum: "Choice is not a single line. Before the lantern is lit or left dark, both harbors exist quietly in the fog. Seeing a branch does not tell you which one carries mercy."',
    contradictionText:
      '[NOTE] Written in Vivian Smith’s calm script. Several alternate routes were drawn, crossed out, and left intentionally unresolved.',
    truthThreshold: 25,
    relatedCharacter: 'vivian',
  },
  {
    id: 'rec_cistern_tablet',
    title: '05. Sunken Cistern Inscription',
    region: 'coast',
    isProposal: true,
    surfaceText:
      'Carved along the flooded lower archway: "We built the channels to carry rainwater to the sea. Some years the water carries voices back from a town nobody remembers founding."',
    contradictionText:
      '[DISCREPANCY] The brass token left on the dry ledge matches a mint that never existed on this continent’s trade maps.',
    truthThreshold: 40,
  },
  {
    id: 'rec_desert_stele',
    title: '06. Silt-Covered Boundary Stele',
    region: 'desert',
    isProposal: true,
    surfaceText:
      'An ancient sandstone marker from an unfamiliar desert civilization. It records an oasis caravan that arrived twice in the same afternoon—the second group carrying letters written by the first to warn themselves.',
    contradictionText:
      '[DISCREPANCY] A young boy’s footprints cross the stele’s base in two overlapping sets; the older set is still sinking into the sand.',
    truthThreshold: 30,
    relatedCharacter: 'karim',
  },
  {
    id: 'rec_desert_chamber',
    title: '07. Underground Vault Cylinder',
    region: 'desert',
    isProposal: true,
    surfaceText:
      'Sealed beneath the sandstone stairs: a dry circular chamber housing empty stone alcoves numbered one through twenty-three. No bodies or crowns were ever placed inside.',
    contradictionText:
      '[OPEN QUESTION] Ten alcoves bear faint dust patterns, as though air shifts inside them when certain individuals breathe elsewhere on the continent.',
    truthThreshold: 45,
  },
  {
    id: 'rec_rainforest_ruin',
    title: '08. Overgrown Settlement Log',
    region: 'rainforest',
    isProposal: true,
    surfaceText:
      'Carved into mossy stone behind the waterfall: "The forest grew over three centuries of road in a single winter. Yet inside the cave, the leaves never fall and the stones never age."',
    contradictionText:
      '[DISCREPANCY] Two different botanical eras grow side by side from the same root system.',
    truthThreshold: 35,
  },
  {
    id: 'rec_fractured_vault',
    title: '09. Survey of the Lockless Door',
    region: 'fractured',
    isProposal: true,
    surfaceText:
      'Engineering report found beside the eastern chasm: "No hinge, no keyhole, no seam deeper than a hair. Three excavation crews failed to scratch the surface. One quiet stranger stood near it, and the wall ceased to object."',
    contradictionText:
      '[NOTE] Witnesses disagreed on whether the stranger pushed the door open or whether the concept of the door simply stopped applying.',
    truthThreshold: 35,
    relatedCharacter: 'yu',
  },
  {
    id: 'rec_system_fragment',
    title: '10. On the Nature of the System',
    region: 'fractured',
    isProposal: true,
    surfaceText:
      'An incomplete philosophical fragment: "Do not mistake them for allies or saviors. A fault line is not a brotherhood. Each represents a different place where logic refuses to hold—and yet, remove any one of them, and the rest begin to slip."',
    contradictionText:
      '[UNRESOLVED] Who—or what—first mapped these twenty-three points of failure remains completely unknown.',
    truthThreshold: 50,
  },

  // --- Added discovery records. Every entry below is [PROPOSAL] draft lore, not approved canon. ---
  {
    id: 'rec_underlane',
    title: '11. The Under-Lane Ledger',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'A slim water-stained ledger hidden in a cellar beneath the north lane. It lists rations, lamp oil and three names, all struck through in a different ink. The final line reads: "The street above us has been rebuilt twice. We were asked not to mention the first one."',
    contradictionText:
      '[DISCREPANCY] The entry dates match the settlement charter, but the paper is older than the houses standing over it.',
    truthThreshold: 30,
    requiresFlag: 'tessaWallFound',
    choiceSightHint: 'Two possible readings: a caretaker covering a famine, or a record deliberately kept from the surface.',
  },
  {
    id: 'rec_listening_stones',
    title: '12. The Listening Stones',
    region: 'rainforest',
    isProposal: true,
    surfaceText:
      'Three leaning stones around a dry cenote, each carved with a single listening ear. One bears a child’s scratched instruction: "Two first. Then the one that waits. Then the one that already heard."',
    contradictionText:
      '[DISCREPANCY] The scratches are described as fresh by three separate surveyors across several years. None of them met the child.',
    truthThreshold: 30,
    requiresFlag: 'karimTalked',
    choiceSightHint: 'Possibility only: pressing in the written order opens something. Reversing it may simply re-close it.',
  },
  {
    id: 'rec_observatory_ledger',
    title: '13. Sunken Observatory — Working Notes',
    region: 'rainforest',
    isProposal: true,
    surfaceText:
      'A research facility built beneath the roots, its instruments pointed at the canopy rather than the sky. The last legible note reads: "We are not recording the stars. We are recording the observers. The difference matters."',
    contradictionText:
      '[DISCREPANCY] The final page lists observation counts for three lenses—time, memory, identity—written in the same hand but in three distinct scripts.',
    truthThreshold: 45,
    relatedCharacter: 'vivian',
  },
  {
    id: 'rec_cipher_wall',
    title: '14. Undeciphered Marker',
    region: 'fractured',
    isProposal: true,
    surfaceText:
      'The marker is covered in tightly stacked glyphs that refuse to resolve into units. Standing close makes the reading feel like a sentence remembered from a conversation you have not had yet.',
    contradictionText:
      '[DECIPHERED] With the torn notebook leaf held against the light, the glyphs resolve into physical sentences: "A wall described precisely enough stops needing stone." [Gated to Julian’s notebook trace.]',
    truthThreshold: 35,
    requiresItemId: 'item_notebook_page',
  },
  {
    id: 'rec_shadow_canvas',
    title: '15. The Painted Shadow',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'A canvas wedged behind a wall panel, still tacky in one corner. It shows the north lane at night with a doorway that the lane does not have, and a shadow standing in front of it that does not match the figure casting it.',
    contradictionText:
      '[DISCREPANCY] The figure casting the shadow is facing away from the painted doorway. The shadow is not.',
    truthThreshold: 35,
    relatedCharacter: 'tessa',
    requiresFlag: 'tessaWallFound',
  },
  {
    id: 'rec_paired_mirrors',
    title: '16. Survey of the Paired Mirrors',
    region: 'fractured',
    isProposal: true,
    surfaceText:
      'A three-way mirror array built into the cliff. A brass plate instructs: "Turn two. The third will remember that it was already turned." Two of the mirrors are linked by a hairline seam of light.',
    contradictionText:
      '[DISCREPANCY] The mechanical counter records eight turns, though the array contains only three plates and no visible linkage.',
    truthThreshold: 40,
    choiceSightHint: 'Possibility only: there is more than one combination that aligns the array.',
  },

  // [PROPOSAL] Dungeon interior records — each category has a distinct visual theme, no approved final lore.
  {
    id: 'rec_sanctum_half_map',
    title: '17. Half-Drawn Map (Sanctum Archive)',
    region: 'settlement',
    isProposal: true,
    surfaceText: 'A folded leaf of vellum tucked into an empty pigeonhole. The northern half shows the Still Quarter as it stands; the southern half shows a different street plan in fainter ink.',
    contradictionText: '[DISCREPANCY] The southern streets do not match any known survey, yet the handwriting is identical.',
    truthThreshold: 30,
    relatedCharacter: 'vivian',
    choiceSightHint: 'Possibilities overlap here; this map alone cannot decide which quarter is remembered and which is imagined.',
  },
  {
    id: 'rec_sanctum_prayer',
    title: '18. Unfinished Prayer',
    region: 'settlement',
    isProposal: true,
    surfaceText: 'Etched into the dark slab of the sanctum: "We asked to be remembered as we were. Not as we might have been." The final line trails off mid-word.',
    contradictionText: '[DISCREPANCY] The reflection in the slab shows the missing word completed in a different hand.',
    truthThreshold: 40,
    dualReadingForJon: true,
  },
  {
    id: 'rec_cavern_note',
    title: '19. Cavern Survey Note',
    region: 'rainforest',
    isProposal: true,
    surfaceText:
      'A waterproof case left at the pool edge holds a single line: "Do not trust the second echo. It answers before you speak."',
    contradictionText: '[DISCREPANCY] The case’s buckle shows wear from two different hands closing it from opposite sides.',
    truthThreshold: 25,
  },
  {
    id: 'rec_temple_invocation',
    title: '20. Invocation on Columned Stone',
    region: 'desert',
    isProposal: true,
    surfaceText: 'Repeated along every intact column: "Let the sun complete what was left undone." The phrase is unfinished on each fallen column.',
    contradictionText: '[DISCREPANCY] The repeated phrase counts to twenty-three when spoken aloud, though only twenty-two columns remain standing.',
    truthThreshold: 35,
    requiresFlag: 'dungeon_discovered_dungeon_temple',
  },
  {
    id: 'rec_temple_reading',
    title: '22. The Column That Counts Back',
    region: 'desert',
    isProposal: true,
    surfaceText:
      'Mira’s reading of the invocation, copied beside the plaza stone: the column prayer counts to twenty-three, yet the temple keeps twenty-two. The missing column was never built. It was said instead.',
    contradictionText:
      '[DISCREPANCY] The count is not a fault. It is a direction: twenty-three paces from the sun-court, due west, at the hour when the shadow is shortest.',
    truthThreshold: 40,
  },
  {
    id: 'rec_sun_stair',
    title: '23. The Stair Cut at Noon',
    region: 'desert',
    isProposal: true,
    surfaceText:
      'A stair cut into the dune rock, wide enough for one person, going down. The sand around it is undisturbed. A line is chiselled above the first step: “Twenty-three were asked. Twenty-two came.”',
    contradictionText: '[NOTE] The stair is cool at noon. Whatever it leads to keeps its own weather.',
    truthThreshold: 35,
  },
  {
    id: 'rec_warm_door',
    title: '24. The Door That Stays Warm',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'In the north lane, one plastered wall is warm to the touch. No hearth stands behind it. The warmth does not change with the hour or the weather.',
    contradictionText: '[DISCREPANCY] The plaster is newer than the wall. Someone repaired a door, then covered it over.',
    truthThreshold: 30,
  },
  {
    id: 'rec_warm_answer',
    title: '25. What the Warm Stone Keeps',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'The Ledger Woman, at dusk: “A house was listed twice. One list was corrected. The other was built. This is the door of the list that was not corrected.”',
    contradictionText: '[NOTE] She gives no name. The ledger holds a page for the player already, unfinished.',
    truthThreshold: 45,
  },
  {
    id: 'rec_ledger_chain',
    title: '26. Margin Note in a Favour Ledger',
    region: 'coast',
    isProposal: true,
    surfaceText:
      'Julian reads Kest’s list and writes in the margin: “Every favour in this quarter is paid twice. Once in coin, once in a name.” He signs it with a date that has not happened.',
    contradictionText: '[DISCREPANCY] Two entries in the list belong to households that the quarter’s own survey calls empty.',
    truthThreshold: 35,
  },
  {
    id: 'rec_lab_log',
    title: '21. Archive Annex Log',
    region: 'settlement',
    isProposal: true,
    surfaceText:
      'A clipped laboratory report: "Subject 07 reports a hallway that is longer returning than going. Subject 08 does not return at all. We have stopped sending subjects through the observation corridor."',
    contradictionText: '[DISCREPANCY] Both subjects are listed under the same case number, dated three weeks apart.',
    truthThreshold: 45,
    relatedCharacter: 'milo',
  },
];

export interface QuestChainStepDef {
  /** Beat shown in the journal once the chain reaches it. */
  text: string;
  flag?: string;
  lore?: string;
  /** Quest that this beat belongs to, used for tracking. */
  questId?: string;
}

export interface QuestChainDef {
  id: string;
  title: string;
  premise: string;
  steps: QuestChainStepDef[];
}

/**
 * Connected threads shown in the journal as linked steps.
 * A step is discovered by playing; later steps stay sealed until reached.
 */
export const QUEST_CHAINS: QuestChainDef[] = [
  {
    id: 'chain_temple',
    title: 'The Count in the Sand',
    premise: 'A rumour about a temple runs into a reading, and the reading points to a place the temple never built.',
    steps: [
      { text: 'Tam Rook’s rumour of a temple with no road', flag: 'chainTempleHeard' },
      { text: 'The invocation kept inside the temple', lore: 'rec_temple_invocation', questId: 'q_chain_temple' },
      { text: 'Mira Holt’s reading of the count', flag: 'chainTempleRead' },
      { text: 'The stair in the lower sand', lore: 'rec_sun_stair', questId: 'q_chain_reading' },
    ],
  },
  {
    id: 'chain_ledger',
    title: 'A Favour List That Travels',
    premise: 'A copied list leaves the Still Quarter and crosses to the coast, where someone reads margins.',
    steps: [
      { text: 'Kest Arlo’s copy of the favour list', flag: 'chainLedgerCopied' },
      { text: 'Julian Rogers’ margin note', flag: 'chainLedgerDelivered', questId: 'q_chain_ledger' },
    ],
  },
  {
    id: 'chain_warm_door',
    title: 'The Door That Stays Warm',
    premise: 'A wall keeps heat with no hearth behind it. No one pointed at it; you found it by looking.',
    steps: [
      { text: 'The warm wall in the north lane', flag: 'secretFound_secret_warm_door' },
      {
        text: 'The Ledger Woman’s answer',
        flag: 'chainWarmDoorAnswered',
        questId: 'q_hidden_warm_door',
      },
    ],
  },
];

export const QUEST_DEFS: QuestDef[] = [
  // MAIN STORY QUESTS (Sequential, grounded in mystery & investigation — no invented final villain)
  {
    id: 'q_main_1',
    title: 'The Wrong Shadow',
    category: 'main',
    summary: 'Investigate the unexplained disturbance in the Still Quarter and examine two out-of-place clues.',
    target: { x: 2400, y: 2400, region: 'settlement' },
    rewardShards: 40,
    rewardXp: 75,
    relatedChar: 'jon',
  },
  {
    id: 'q_main_2',
    title: 'Branches in the Tide',
    category: 'main',
    summary: 'Follow the pale auroral disturbance south to the Tideglass Coast and find Vivian Smith.',
    target: { x: 2400, y: 3420, region: 'coast' },
    rewardShards: 55,
    rewardXp: 95,
    relatedChar: 'vivian',
  },
  {
    id: 'q_main_3',
    title: 'The Door Without a Lock',
    category: 'main',
    summary: 'Travel east into the Split Mesa to inspect an impossible sealed barrier and meet Yu Van Goh.',
    target: { x: 3340, y: 2340, region: 'fractured' },
    rewardShards: 60,
    rewardXp: 105,
    relatedChar: 'yu',
  },
  {
    id: 'q_main_4',
    title: 'Three Points of Failure',
    category: 'main',
    summary: 'Stabilize the three regional disturbances (Desert, Rainforest, Fractured) and examine the opened Confluence Passage.',
    target: { x: 3520, y: 3680, region: 'coast' },
    rewardShards: 120,
    rewardXp: 200,
  },

  // OPTIONAL CHARACTER QUESTS
  {
    id: 'q_char_jon',
    title: 'Two Versions of One Room',
    category: 'character',
    summary: 'Examine the abandoned dining table in the northwest lane of the Still Quarter where Jon senses a second timeline.',
    target: { x: 2110, y: 2180, region: 'settlement' },
    rewardShards: 45,
    rewardXp: 70,
    relatedChar: 'jon',
  },
  {
    id: 'q_char_vivian',
    title: 'The Unseen Branch',
    category: 'character',
    summary: 'Use Vivian’s Choice-Sight [E] in the Emerald Canopy ruins to reveal a hidden record and trace the diverging path.',
    target: { x: 2130, y: 1240, region: 'rainforest' },
    rewardShards: 55,
    rewardXp: 85,
    relatedChar: 'vivian',
  },
  {
    id: 'q_char_yu',
    title: 'What Holds Nothing',
    category: 'character',
    summary: 'Use Yu Van Goh’s Irrelevance [E] to pass the impossible seal guarding the northern Split Mesa vault.',
    target: { x: 3740, y: 1960, region: 'fractured' },
    rewardShards: 60,
    rewardXp: 90,
    relatedChar: 'yu',
  },
  {
    id: 'q_char_karim',
    title: 'Borrowed Footsteps',
    category: 'character',
    summary: 'Travel west to the Ash-Silt Reach Oasis and speak with Karim among his temporal sand echoes.',
    target: { x: 1180, y: 2210, region: 'desert' },
    rewardShards: 65,
    rewardXp: 95,
    relatedChar: 'karim',
  },

  // EXPLORATION & PUZZLE QUESTS
  {
    id: 'q_exp_desert',
    title: 'Beneath the Silt',
    category: 'exploration',
    summary: 'Align the two sun-slit mirrors near the buried desert monument to enter the Underground Chamber.',
    target: { x: 960, y: 1850, region: 'desert' },
    rewardShards: 70,
    rewardXp: 110,
  },
  {
    id: 'q_exp_coast',
    title: 'Sunken Channels',
    category: 'exploration',
    summary: 'Turn the coastal sluice wheel to raise the stepping stones and inspect the underground Tidal Cistern.',
    target: { x: 1840, y: 3920, region: 'coast' },
    rewardShards: 65,
    rewardXp: 100,
  },
  {
    id: 'q_exp_landmarks',
    title: 'Unfamiliar Continent',
    category: 'exploration',
    summary: 'Explore the world and discover at least 6 named landmarks across the five regions.',
    target: { x: 2400, y: 1500, region: 'rainforest' },
    rewardShards: 80,
    rewardXp: 120,
  },

  // SECOND CHAPTER — regional arcs open outward, still no final explanation.
  {
    id: 'q_main_5',
    title: 'The Four Doors Beneath',
    category: 'main',
    summary: 'Enter and explore the buried interiors beneath the continent. Four entrances wait: the Sanctum, the Cavern, the Sun Temple and the Laboratory Annex.',
    target: { x: 2185, y: 2010, region: 'settlement' },
    rewardShards: 140,
    rewardXp: 240,
    relatedChar: 'jon',
  },
  {
    id: 'q_main_6',
    title: 'What the Water Kept',
    category: 'main',
    summary: 'Follow the drowned records of the coast and reconcile the three keepers of the cistern.',
    target: { x: 1840, y: 3920, region: 'coast' },
    rewardShards: 110,
    rewardXp: 190,
  },
  {
    id: 'q_main_7',
    title: 'The Sun’s Unfinished Work',
    category: 'main',
    summary: 'Descend into the desert Sun Temple and align its prism before the columns remember their count.',
    target: { x: 900, y: 1750, region: 'desert' },
    rewardShards: 125,
    rewardXp: 205,
  },

  // CHARACTER-SPECIFIC STORYLINES (discovered in the world)
  {
    id: 'q_char_tessa',
    title: 'What the Shadow Points To',
    category: 'character',
    summary: 'Find Tessa Gibbins in the Still Quarter and follow the shadow that points at a wall which is really a door.',
    target: { x: 2340, y: 2585, region: 'settlement' },
    rewardShards: 50,
    rewardXp: 80,
    relatedChar: 'tessa',
  },
  {
    id: 'q_char_julian',
    title: 'The Page That Writes Itself',
    category: 'character',
    summary: 'Speak with Julian Rogers on the coast and learn which records only he can decipher.',
    target: { x: 2010, y: 3600, region: 'coast' },
    rewardShards: 50,
    rewardXp: 80,
    relatedChar: 'julian',
  },
  {
    id: 'q_char_milo',
    title: 'Fragments of the Fallen Halls',
    category: 'character',
    summary: 'Find Milo in the Emerald Canopy and match the fragments you carry to the rooms they fell from.',
    target: { x: 2320, y: 1420, region: 'rainforest' },
    rewardShards: 50,
    rewardXp: 80,
    relatedChar: 'milo',
  },

  // OPTIONAL PERSONAL QUEST (population NPC)
  {
    id: 'q_pop_ledger',
    title: 'A Ledger Out of Place',
    category: 'character',
    summary:
      'Kest Arlo trades favours in the Still Quarter. She wants someone to read the old plaza stone and bring back what it says.',
    target: { x: 2495, y: 2270, region: 'settlement' },
    rewardShards: 45,
    rewardXp: 70,
    isProposal: true,
  },

  // CONNECTED CHAINS: rumours lead to places, discoveries lead to people.
  {
    id: 'q_chain_temple',
    title: 'A Temple No One Mentions',
    category: 'exploration',
    summary:
      'Tam Rook says a temple stands in the western sand with no road to it. Find it, and see what its columns keep.',
    target: { x: 960, y: 1750, region: 'desert' },
    rewardShards: 60,
    rewardXp: 90,
    isProposal: true,
    hiddenUntilFlag: 'chainTempleHeard',
  },
  {
    id: 'q_chain_reading',
    title: 'The Twenty-Third Column',
    category: 'exploration',
    summary:
      'Mira Holt read the temple invocation and found a count, not a prayer. The count points to a place the temple never built.',
    target: { x: 1080, y: 2010, region: 'desert' },
    rewardShards: 75,
    rewardXp: 110,
    isProposal: true,
    hiddenUntilFlag: 'chainTempleRead',
  },
  {
    id: 'q_chain_ledger',
    title: 'The Copy That Travels',
    category: 'exploration',
    summary:
      'Kest Arlo wants a second opinion on her list of favours. Julian Rogers reads records on the coast, and he reads them closely.',
    target: { x: 2010, y: 3600, region: 'coast' },
    rewardShards: 65,
    rewardXp: 100,
    isProposal: true,
    hiddenUntilFlag: 'chainLedgerCopied',
  },
  {
    id: 'q_hidden_warm_door',
    title: 'The Door That Stays Warm',
    category: 'exploration',
    summary:
      'A wall in the north lane holds heat with no hearth behind it. Someone repaired a door, then hid it.',
    target: { x: 2085, y: 2260, region: 'settlement' },
    rewardShards: 50,
    rewardXp: 80,
    isProposal: true,
    hiddenUntilFlag: 'secretFound_secret_warm_door',
  },

  // DUNGEON NARRATIVES
  {
    id: 'q_dun_sanctum',
    title: 'The Buried Sanctum',
    category: 'exploration',
    summary: 'Descend beneath the north lane into the Sanctum, open its sealed doors, and recover the half-drawn map.',
    target: { x: 2185, y: 2010, region: 'settlement' },
    rewardShards: 90,
    rewardXp: 150,
    isProposal: true,
  },
  {
    id: 'q_dun_lab',
    title: 'The Corridor That Does Not Return',
    category: 'exploration',
    summary: 'Enter the buried Laboratory Annex and align both cogs before the observation corridor claims another subject.',
    target: { x: 2600, y: 2700, region: 'settlement' },
    rewardShards: 90,
    rewardXp: 150,
    isProposal: true,
  },
];

export interface DialogueCtx {
  activeChar: PlayableCharacterId;
  unlocked: PlayableCharacterId[];
  flags: Record<string, boolean>;
  stabilizedCount: number;
  truthLevel: number;
  talkedCount: number;
}

export function buildOpeningDialogue(): DialogueLine[] {
  return [
    {
      speaker: 'Jon Lee Han',
      speakerTitle: 'The Son of Good • The Forsaken Paradox',
      portrait: 'jon',
      toneTag: 'OBSERVANT',
      text: '…A minute ago this street was raining. Now the stone is dry, and the shadow under the central marker points straight toward the sun.',
      innerThought: 'A faint double-outline lingers along the edge of Jon’s hands—like a second version of the moment refusing to settle.',
    },
    {
      speaker: 'Orin',
      speakerTitle: 'Caretaker of the Still Quarter',
      portrait: 'orin',
      toneTag: 'UNEASY',
      text: 'You felt it too, then. Most of the settlement left before dusk—or maybe they left years ago and I only noticed when the bell missed its strike. Nothing here explains itself anymore.',
    },
    {
      speaker: 'Orin',
      speakerTitle: 'Caretaker of the Still Quarter',
      portrait: 'orin',
      toneTag: 'GUARDED',
      text: 'Check the abandoned easel and the torn page beside the square before you leave. And if you want answers—though I doubt you’ll like them—someone named Vivian was watching the water south at the coast. Another quiet stranger walked east toward the broken cliffs.',
      choices: [
        {
          label: 'Take the drifting compass and inspect the square.',
          action: 'grant_compass',
          insightDelta: 2,
          choiceSightHint: 'Likely opens the first trail without drawing attention.',
        },
        {
          label: '“Did you see anyone else walk out of that rain?”',
          nextId: 'orin_rain',
          insightDelta: 3,
          tag: 'PRESS',
          choiceSightHint: 'May unsettle Orin, revealing a slight inconsistency in his memory.',
        },
      ],
    },
  ];
}

export function buildDialogue(id: string, ctx: DialogueCtx): DialogueLine[] {
  if (id === 'orin_rain') {
    return [
      {
        speaker: 'Orin',
        speakerTitle: 'Caretaker of the Still Quarter',
        portrait: 'orin',
        toneTag: 'UNCERTAIN',
        text: 'Only you. …Though for a split second before the light cleared, I could have sworn I saw you standing three paces to the left, wearing a much older coat. Take this compass. Don’t trust the road signs more than you have to.',
        choices: [{ label: 'Take the compass and move on.', action: 'grant_compass' }],
      },
    ];
  }

  if (id === 'npc_sable') {
    return [
      {
        speaker: 'Sable',
        speakerTitle: 'Settlement Provisioner',
        portrait: 'orin',
        toneTag: 'PRACTICAL',
        text: 'Shards for steel, steel for survival. I keep blades, coats, and keepsakes for the three of you—and I do not mix one owner’s gear with another’s. Buy it, and it belongs to them alone.',
        innerThought: 'Open the shop to browse weapons, armour, character equipment, consumables and exploration supplies.',
        choices: [{ label: 'Open the trade ledger.', action: 'close' }],
      },
    ];
  }

  if (id === 'npc_tessa') {
    return [
      {
        speaker: 'Tessa Gibbins',
        speakerTitle: 'The Shadow Reader • The Wound of Certainty',
        portrait: 'tessa',
        toneTag: 'OBSERVANT',
        text: 'Your shadow is late. Not by much—half a breath—but it arrives after you do, as if it took a different route through the lane. Shadows remember the path the body did not.',
        innerThought: 'Tessa marks a concealed seam in the plaster that only appears when the afternoon shadow crosses it.',
        choices: [
          { label: '“Where does my shadow go when I am not looking?”', nextId: 'tessa_shadow', insightDelta: 2 },
          { label: 'Thank her and keep moving.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'tessa_shadow') {
    return [
      {
        speaker: 'Tessa Gibbins',
        speakerTitle: 'The Shadow Reader • The Wound of Certainty',
        portrait: 'tessa',
        toneTag: 'QUIET',
        text: 'Through doors that are drawn but not built. There is one beneath the north lane. Find the shadow that points at nothing, and the wall will remember it was a door.',
        choices: [{ label: 'Record the hint.', action: 'close', setFlag: 'flag_sanctum_secret_seen' }],
      },
    ];
  }

  if (id === 'npc_julian') {
    return [
      {
        speaker: 'Julian Rogers',
        speakerTitle: 'The Notebook Witness • The Wound of Record',
        portrait: 'julian',
        toneTag: 'PRECISE',
        text: 'I write down what the world forgets to keep. Lately the same page fills twice: once in my hand, once in an older script that has not been written yet. If you find glyphs that will not resolve, bring me the leaf.',
        innerThought: ctx.flags.chainLedgerCopied
          ? 'Kest’s favour list is in your pack, folded twice. He would read it without being asked.'
          : 'His notebook leaf is the cipher key for certain inscriptions.',
        choices: [
          ...(ctx.flags.chainLedgerCopied && !ctx.flags.chainLedgerDelivered
            ? [
                {
                  label: 'Hand him Kest’s list. “Tell me what you see in it.”',
                  action: 'chain_deliver' as const,
                  insightDelta: 2,
                  tag: 'SHOW THE LIST',
                },
              ]
            : []),
          { label: '“What have you recorded about the drowned coast?”', nextId: 'julian_coast', insightDelta: 2 },
          { label: 'Leave him to his notebook.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'julian_coast') {
    return [
      {
        speaker: 'Julian Rogers',
        speakerTitle: 'The Notebook Witness • The Wound of Record',
        portrait: 'julian',
        toneTag: 'LOW',
        text: 'The cistern ledger lists three keepers. Two drowned. The third signed the page after the water was already gone. Whatever holds this coast keeps a different tide inside its records.',
        choices: [{ label: 'Noted.', action: 'close', setFlag: 'julianCoastNoted' }],
      },
    ];
  }

  if (id === 'npc_milo') {
    return [
      {
        speaker: 'Milo',
        speakerTitle: 'The Fragment Keeper • The Wound of Memory',
        portrait: 'milo',
        toneTag: 'HUSHED',
        text: 'I keep the pieces nobody else could carry. A shard of a hall that is longer returning than going. A ring that fits a hand I have never seen. Tell me which fragment you found, and I will tell you which room it fell from.',
        innerThought: 'Milo remembers interiors that no longer exist above ground.',
        choices: [
          { label: '“The buried sanctum under the north lane.”', nextId: 'milo_sanctum', insightDelta: 2 },
          { label: '“A laboratory annex with a corridor that does not return.”', nextId: 'milo_lab', insightDelta: 2 },
          { label: 'Keep the fragments to yourself.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'milo_sanctum') {
    return [
      {
        speaker: 'Milo',
        speakerTitle: 'The Fragment Keeper • The Wound of Memory',
        portrait: 'milo',
        toneTag: 'CAREFUL',
        text: 'Then you have stood where the ledger was kept. Three names struck through in different ink—three keepers, three versions of the same vow. The Echo Vault beneath it opens only if you linger too long. Do not linger unless you mean it.',
        choices: [{ label: 'Remember the warning.', action: 'close', setFlag: 'miloSanctumNoted' }],
      },
    ];
  }

  if (id === 'milo_lab') {
    return [
      {
        speaker: 'Milo',
        speakerTitle: 'The Fragment Keeper • The Wound of Memory',
        portrait: 'milo',
        toneTag: 'DISTANT',
        text: 'That annex was sealed twice: once by the archive, once by whatever learned to walk its corridor. Align both cogs before you go deeper. The observation rooms remember who entered last—and they disagree about it.',
        choices: [{ label: 'Remember the warning.', action: 'close', setFlag: 'miloLabNoted' }],
      },
    ];
  }

  if (id === 'npc_orin') {
    const byChar: Record<PlayableCharacterId, string> = {
      jon: 'Still carrying that weight, Jon? The quiet here gets heavier the longer you listen. If you need a place to breathe, the well beside the marker still runs clear.',
      vivian: 'Miss Smith… you always look at a room as if you’re comparing three versions of it. Tell me honestly—is it safer to stay here, or should I pack like the others?',
      yu: '…Oh. I didn’t hear you walk up, sir. Strange—the iron latch on my cellar door popped open the moment you crossed the stones.',
    };
    return [
      {
        speaker: 'Orin',
        speakerTitle: 'Caretaker of the Still Quarter',
        portrait: 'orin',
        toneTag: ctx.activeChar === 'yu' ? 'UNSETTLED' : 'WEARY',
        text: byChar[ctx.activeChar],
        innerThought:
          ctx.stabilizedCount >= 3
            ? 'All three regional disturbances have quieted. The Confluence Passage in the southeast is now accessible.'
            : `Regional disturbances stabilized: ${ctx.stabilizedCount} / 3.`,
        choices: [
          {
            label: 'Rest beside the plaza (Restore vitality)',
            action: 'heal',
            choiceSightHint: 'Steadies all active members; distant threats remain unchanged.',
          },
          ...(ctx.flags.orinTonic
            ? []
            : [
                {
                  label: 'Ask for a spare Quiet Salt Tonic',
                  action: 'grant_tonic' as const,
                  setFlag: 'orinTonic',
                  tag: 'SUPPLY',
                  choiceSightHint: 'Adds a healing draught to the shared pack.',
                },
              ]),
          {
            label: 'Ask about the abandoned houses in the settlement',
            nextId: 'orin_settlement',
            insightDelta: 1,
            choiceSightHint: 'Provides background on the two layers of abandonment.',
          },
          { label: 'Leave him to his watch.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'orin_settlement') {
    return [
      {
        speaker: 'Orin',
        speakerTitle: 'Caretaker of the Still Quarter',
        portrait: 'orin',
        toneTag: 'REFLECTIVE',
        text: 'The timber houses are recent—someone left cups on the table and an easel half-painted. But the stone foundations underneath them? Centuries older, and built in angles nobody here ever learned to measure. Also, three sundial stones stand around the square; turning them to match the inner rings might still unlock whatever they sealed.',
        choices: [{ label: 'Noted.', action: 'close' }],
      },
    ];
  }

  if (id === 'npc_vivian') {
    return [
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness • The Wound of Wisdom',
        portrait: 'vivian',
        toneTag: 'ANALYTICAL',
        text: 'Don’t step on the third plank. It holds in two outcomes, and splinters in the one where you rush.',
        innerThought: 'Thin, pale threads of auroral light briefly branch along the wet boards before fading. She watches them with quiet fatigue, not wonder.',
      },
      {
        speaker: 'Jon Lee Han',
        speakerTitle: 'The Son of Good • The Forsaken Paradox',
        portrait: 'jon',
        toneTag: 'GUARDED',
        text: 'You see the future?',
      },
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness • The Wound of Wisdom',
        portrait: 'vivian',
        toneTag: 'COMPOSED',
        text: 'No. If I knew what was going to happen, this wouldn’t hurt nearly as much. I see possibilities—branches and their likely cost. And looking at you, Jon, gives me a headache. You don’t sit on one timeline; you sit across two.',
      },
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness • The Wound of Wisdom',
        portrait: 'vivian',
        toneTag: 'DISTANT',
        text: 'Let’s be clear: we are not forming a team. Whatever holds this place together has points of failure, and people like us happen to be standing on them. Walk near the anomalies without someone reading the branches and you’ll make things worse. I’ll move with you for now.',
        choices: [
          {
            label: '“Fair enough. I don’t need trust—just perspective.” (Unlock Vivian)',
            action: 'unlock_vivian',
            insightDelta: 4,
            tag: 'SYSTEM LINK',
          },
          {
            label: '“What did you see when you looked east toward the cliffs?”',
            nextId: 'vivian_east',
            insightDelta: 2,
          },
        ],
      },
    ];
  }

  if (id === 'vivian_east') {
    return [
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness • The Wound of Wisdom',
        portrait: 'vivian',
        toneTag: 'UNCOMFORTABLE',
        text: 'Nothing. Literally a blank where branches should be. Whoever is standing by the sealed door in the Split Mesa makes every rule around him stop counting. We should see for ourselves before the ground breaks further.',
        choices: [
          {
            label: 'Proceed together for now. (Unlock Vivian [2])',
            action: 'unlock_vivian',
            insightDelta: 3,
            tag: 'SYSTEM LINK',
          },
        ],
      },
    ];
  }

  if (id === 'npc_yu') {
    return [
      {
        speaker: 'Yu Van Goh',
        speakerTitle: 'The One Who Holds Nothing • The Key to Everything',
        portrait: 'yu',
        toneTag: 'SERENE',
        text: 'The wall has no keyhole, no hinge, and no reason to open. People keep bringing hammers and arguments to it.',
        innerThought: 'Around his plain, unadorned sleeves, the air feels oddly empty—not dark, simply missing its usual weight. Even the wind slows to a hush.',
      },
      {
        speaker: ctx.activeChar === 'vivian' ? 'Vivian Smith' : 'Jon Lee Han',
        speakerTitle: ctx.activeChar === 'vivian' ? 'The Auroral Witness' : 'The Forsaken Paradox',
        portrait: ctx.activeChar === 'vivian' ? 'vivian' : 'jon',
        toneTag: 'WARY',
        text:
          ctx.activeChar === 'vivian'
            ? 'My Choice-Sight can’t even find a seam on you. How did you open the inner seal?'
            : 'That barrier held back the whole canyon. How are you getting through it with empty hands?',
      },
      {
        speaker: 'Yu Van Goh',
        speakerTitle: 'The One Who Holds Nothing • The Key to Everything',
        portrait: 'yu',
        toneTag: 'DETACHED',
        text: 'I didn’t open it. I simply stopped agreeing that it was locked. …You carry too much, both of you. Two timelines pressing on one chest; too many choices crowded behind one pair of eyes. If we leave the disturbances unattended, the pressure will collapse us all.',
      },
      {
        speaker: 'Yu Van Goh',
        speakerTitle: 'The One Who Holds Nothing • The Key to Everything',
        portrait: 'yu',
        toneTag: 'COMPOSED',
        text: 'Call on me when something insists on staying closed. Do not expect friendship. Empty hands are useful only because they hold nothing back.',
        choices: [
          {
            label: 'Accept the uneasy arrangement. (Unlock Yu Van Goh [3])',
            action: 'unlock_yu',
            insightDelta: 4,
            tag: 'SYSTEM LINK',
            choiceSightHint: 'Unlocks passage through impossible seals; deepens the instability between your three perspectives.',
          },
        ],
      },
    ];
  }

  if (id === 'npc_karim') {
    const first = !ctx.flags.karimTalked;
    if (first) {
      return [
        {
          speaker: 'Karim',
          speakerTitle: 'The Sands of Borrowed Time • The Child of Echo',
          portrait: 'karim',
          toneTag: 'STARTLED',
          text: 'Wait—don’t ask me about the stairs yet. You already asked me that ten minutes from now, and you looked a lot more tired when you said it.',
          innerThought: 'A faint ring of sand drifts backward around his boots, leaving a second, half-transparent silhouette of the boy glancing behind you before he actually turns.',
        },
        {
          speaker: ctx.activeChar === 'vivian' ? 'Vivian Smith' : ctx.activeChar === 'yu' ? 'Yu Van Goh' : 'Jon Lee Han',
          speakerTitle: ctx.activeChar === 'vivian' ? 'The Auroral Witness' : ctx.activeChar === 'yu' ? 'The Key to Everything' : 'The Forsaken Paradox',
          portrait: ctx.activeChar,
          toneTag: 'OBSERVANT',
          text:
            ctx.activeChar === 'jon'
              ? 'You’re not travelling through time, are you? The moments are leaking into each other.'
              : ctx.activeChar === 'vivian'
              ? 'Not branches—echoes. A memory of something that hasn’t arrived yet.'
              : 'You are standing in sand that has not fallen yet, child.',
        },
        {
          speaker: 'Karim',
          speakerTitle: 'The Sands of Borrowed Time • The Child of Echo',
          portrait: 'karim',
          toneTag: 'QUIET',
          text: 'Everyone gets that wrong. I can’t go back and fix anything. I just catch the scraps of time before they finish happening. Look north of the oasis—the two stone mirrors by the buried monument both have to face the light (state II) before the underground chamber remembers its doorway.',
          choices: [
            {
              label: '“Stay by the water. We’ll check the buried chamber.”',
              action: 'complete_karim_talk',
              insightDelta: 4,
              tag: 'ECHO LOGGED',
              choiceSightHint: 'Completes Karim’s introduction and records his echo note in the Codex.',
            },
          ],
        },
      ];
    }
    return [
      {
        speaker: 'Karim',
        speakerTitle: 'The Sands of Borrowed Time • The Child of Echo',
        portrait: 'karim',
        toneTag: 'THOUGHTFUL',
        text: 'I heard a strange sound from the underground chamber—like twenty-three quiet steps, though only a few belong to us. …When you’re ready for the bigger road later, I’ll still be here. Or maybe I’ll already be waiting ahead.',
        innerThought: '[Development Note: Karim’s playable combat kit is planned for a later evolution stage.]',
        choices: [
          { label: 'Rest briefly by the oasis (Heal)', action: 'heal' },
          { label: 'Leave Karim by the pool.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'npc_maren') {
    return [
      {
        speaker: 'Maren',
        speakerTitle: 'Surveyor & Mapmaker',
        portrait: 'maren',
        toneTag: 'CURIOUS',
        text: 'My charts refuse to stay honest. Every region feels like a piece of a vast continent—sandstone canyons to the west, dense jungle and waterfalls to the north, split rock to the east, and coastal wetlands to the south. Open your map [M] as you walk; the fog lifts once you set foot in a sector.',
        choices: [
          {
            label: 'Ask about hidden places worth checking',
            nextId: 'maren_secrets',
            choiceSightHint: 'Points toward the desert chamber, rainforest cave, and coastal cistern.',
          },
          { label: 'Keep charting.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'maren_secrets') {
    return [
      {
        speaker: 'Maren',
        speakerTitle: 'Surveyor & Mapmaker',
        portrait: 'maren',
        toneTag: 'OBSERVANT',
        text: 'Watch for things that aren’t on the main road: a sunken chamber northwest of the desert oasis, a mossy cave tucked into the dark northwest pocket of the rainforest, and a flooded tidal cistern west of the coastal docks. And remember—none of those are simply fights.',
        choices: [{ label: 'Thank you.', action: 'close' }],
      },
    ];
  }

  if (id === 'npc_dax') {
    return [
      {
        speaker: 'Dax',
        speakerTitle: 'Stranded Harbor Guard',
        portrait: 'dax',
        toneTag: 'TENSE',
        text: 'If you’re heading into the wetlands, mind the creatures. The small angular ones—Vectors—swarm if you stand still. Hunters flank from the reeds and shoot, and the Corrupted beasts charge straight through cover. Wait for their telegraph, then dodge [SPACE] right before impact.',
        choices: [
          { label: 'Rest beside the watchpost (Heal)', action: 'heal' },
          { label: 'Understood.', action: 'close' },
        ],
      },
    ];
  }

  if (id === 'clue_easel') {
    return [
      {
        speaker: 'Abandoned Easel',
        speakerTitle: 'Environmental Clue • Forgotten Settlement',
        portrait: 'tessa',
        toneTag: 'ANOMALOUS',
        text: 'A small wooden easel rests near the doorway. The canvas shows a broken stone bridge suspended above a chasm and a door with no keyhole—painted with urgent, uneven strokes. A smudge of dried ochre paint stains the edge.',
        innerThought: 'Jon: “Whoever painted this wasn’t here when the cliffs split… or they painted it before seeing it.” [Added Dried Ochre Sketch to Shared Inventory]',
        choices: [{ label: 'Pocket the loose corner sketch.', action: 'set_flag_clue_1', insightDelta: 2 }],
      },
    ];
  }

  if (id === 'clue_page') {
    return [
      {
        speaker: 'Torn Notebook Leaf',
        speakerTitle: 'Environmental Clue • Forgotten Settlement',
        portrait: 'julian',
        toneTag: 'ANOMALOUS',
        text: 'Pinned neatly beneath a cold iron lantern: “A word repeated accurately enough starts keeping the rain out. Do not trust a map that pretends the borders agree.” Signed only “J.R.”',
        innerThought: 'When your fingers brush the ink, the sentence briefly feels hard as metal. [Added Torn Notebook Leaf to Shared Inventory]',
        choices: [{ label: 'Keep the page in the shared pack.', action: 'set_flag_clue_2', insightDelta: 2 }],
      },
    ];
  }

  if (id === 'clue_jon_table') {
    return [
      {
        speaker: 'Abandoned Dining Table',
        speakerTitle: 'Jon Lee Han • Overlapping Impression',
        portrait: 'jon',
        toneTag: 'HEAVY',
        text: 'Two ceramic bowls sit on the weathered wood. One is cracked and covered in ash from a fire that never burned this house. The other is spotless and faintly warm to the touch.',
        innerThought: 'For a breath, Jon’s reflection in the window splits cleanly in two—one standing upright, the other kneeling in the rain. Neither speaks.',
        choices: [
          {
            label: 'Step back and remember both versions.',
            action: 'complete_jon_echo',
            insightDelta: 4,
            tag: 'CHARACTER QUEST',
          },
        ],
      },
    ];
  }

  if (id === 'chamber_desert') {
    return [
      {
        speaker: 'Underground Desert Chamber',
        speakerTitle: 'Hidden Location • Ash-Silt Reach',
        portrait: 'tablet',
        toneTag: 'ANCIENT',
        text: 'Stone steps descend beneath the shifting sand into a cool, silent vault. Around the perimeter stand twenty-three narrow, empty alcoves carved by an unfamiliar hand. Ten hold faint shifting dust; the remaining thirteen are untouched.',
        innerThought: 'On the center plinth rests a Silt-Etched Cylinder and a cache of gear left behind by an earlier traveller. [Proposal — Unfinalized Canon]',
        choices: [{ label: 'Collect the cylinder and return to the surface.', action: 'inspect_chamber_desert', insightDelta: 5 }],
      },
    ];
  }

  if (id === 'chamber_coast') {
    return [
      {
        speaker: 'Sunken Tidal Cistern',
        speakerTitle: 'Hidden Location • Tideglass Coast',
        portrait: 'tablet',
        toneTag: 'MYSTERIOUS',
        text: 'Beyond the lowered sluice, stone arches vanish beneath mirror-still brackish water. Sound travels oddly here—your footsteps echo slightly before your heel strikes the flagstone. A dry brass token and a lens rest atop a submerged pillar.',
        choices: [{ label: 'Retrieve the token and climb back out.', action: 'inspect_chamber_coast', insightDelta: 4 }],
      },
    ];
  }

  // --- [PROPOSAL] Hidden research facility & secret-passage discoveries. Unapproved draft lore. ---
  if (id === 'chamber_observatory') {
    const fromObelisk = ctx.flags.observatoryOpened;
    return [
      {
        speaker: 'The Sunken Observatory',
        speakerTitle: 'Hidden Research Facility • [Proposal]',
        portrait: 'tablet',
        toneTag: 'ABANDONED',
        text: fromObelisk
          ? 'Root-wrapped stone stairs descend into a low circular room. Brass instruments hang from the ceiling, all aimed upward at the canopy. Three desks face three different walls; each has been left mid-sentence.'
          : 'The listening stones settle into a chord, and the floor of the dry cenote folds open onto a stair that has been waiting under the roots.',
        innerThought:
          'Working note, unsigned: “We are not recording the stars. We are recording the observers.” [Proposal — no approved canon attaches to this facility.]',
      },
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness',
        portrait: 'vivian',
        toneTag: 'ANALYTICAL',
        text: 'Look how the instruments are arranged—three lenses, three desks, one room. Whoever built this wasn’t watching the sky. They were watching someone watch the sky. I can see several ways out of this room. None of them tell me who wrote these notes.',
        choices: [
          {
            label: 'Recover the Observatory Thread-Ring and the working notes.',
            action: 'inspect_chamber_observatory',
            insightDelta: 5,
            tag: 'FACILITY',
            choiceSightHint: 'Possibility only: the notes suggest more than one observer was recorded here.',
          },
        ],
      },
    ];
  }

  if (id === 'secret_shadow_wall') {
    return [
      {
        speaker: 'Hidden Wall Panel',
        speakerTitle: 'Secret Passage • Still Quarter • [Proposal]',
        portrait: 'tessa',
        toneTag: 'UNCANNY',
        text: 'Where the lane’s evening shadow crosses the plaster, a seam appears that is invisible from any other angle. The panel swings inward on a hinge with no handle. Below, narrow stairs descend to a bricked cellar that is older than the lane above it.',
        innerThought:
          'Tessa’s canvas showed this doorway before anyone reported the lane’s current houses. The painted shadow still does not match its figure. [Proposal]',
        choices: [
          {
            label: 'Search the under-lane cellar.',
            action: 'open_secret_shadow',
            insightDelta: 4,
            tag: 'OBSERVATION',
          },
        ],
      },
    ];
  }

  if (id === 'secret_waterfall_grotto') {
    return [
      {
        speaker: 'Behind the Jade Falls',
        speakerTitle: 'Secret Passage • Emerald Canopy • [Proposal]',
        portrait: 'anomaly',
        toneTag: 'SHELTERED',
        text: 'A dry ledge runs behind the falling water. Someone has stacked river stones into a low seat and left a survey case wrapped in oilcloth. The roar outside makes the alcove feel like a room with the door held shut.',
        choices: [
          {
            label: 'Open the oilcloth case.',
            action: 'open_secret_grotto',
            insightDelta: 4,
            tag: 'SHELTER',
          },
        ],
      },
    ];
  }

  if (id === 'secret_tide_recess') {
    return [
      {
        speaker: 'The Unresolved Harbor',
        speakerTitle: 'Secret Recess • Tideglass Coast • [Proposal]',
        portrait: 'vivian',
        toneTag: 'UNCERTAIN',
        text: 'Vivian’s sight splits the wet stone into two faint possibilities: a sealed wall in one, a shallow recess in the other. The recess contains a dry tin box and a tide chart marked with three routes, two of them unfinished.',
        innerThought:
          'Choice-Sight shows possible branches, not certainties. The chart does not say which harbor was ever real. [Proposal]',
        choices: [
          {
            label: 'Take the dry tin and leave the routes unfinished.',
            action: 'open_secret_tide',
            insightDelta: 4,
            tag: 'CHOICE-SIGHT',
            choiceSightHint: 'Possibility only: the tin may have been hidden by a keeper, or never hidden at all.',
          },
        ],
      },
    ];
  }

  if (id === 'secret_mesa_fissure') {
    return [
      {
        speaker: 'The Seam That Isn’t',
        speakerTitle: 'Secret Passage • Split Mesa • [Proposal]',
        portrait: 'yu',
        toneTag: 'EMPTY',
        text: 'The hairline fracture in the cliff has no depth. Yu rests one hand beside it and the seam simply stops insisting it is closed. Beyond is a survey nook with a dry desk, an empty chair, and a rectangular brass frame that holds nothing at all.',
        innerThought:
          'The frame is perfectly level and perfectly empty. [Proposal — no approved lore explains the nook or its occupant.]',
        choices: [
          {
            label: 'Take the absence-frame and the survey notes.',
            action: 'open_secret_mesa',
            insightDelta: 4,
            tag: 'ABSENCE',
          },
        ],
      },
    ];
  }

  if (id === 'secret_reed_path') {
    return [
      {
        speaker: 'Reed-Hidden Causeway',
        speakerTitle: 'Secret Passage • Tideglass Coast • [Proposal]',
        portrait: 'anomaly',
        toneTag: 'PATIENT',
        text: 'The reeds stand a hand taller than the wind can account for. Parted, they expose a narrow stone causeway that crosses the channel without any stepping stones, dry from end to end.',
        choices: [
          {
            label: 'Follow the causeway to the far bank cache.',
            action: 'open_secret_reed',
            insightDelta: 3,
            tag: 'PASSAGE',
          },
        ],
      },
    ];
  }

  if (id === 'secret_sun_stair') {
    return [
      {
        speaker: 'The Stair Cut at Noon',
        speakerTitle: 'Hidden Location • Western Desert • [Proposal]',
        portrait: 'tablet',
        toneTag: 'COOL AIR',
        text: 'The sand here sits a hand lower than the dune around it. Brushed aside, it shows a stair cut into rock, wide enough for one person, going down. The air rising from it is cool at noon.',
        innerThought: 'Mira’s count led here: twenty-three paces west of the sun-court. The line above the first step reads “Twenty-three were asked. Twenty-two came.”',
        choices: [
          {
            label: 'Take the first steps down.',
            action: 'open_secret_sun_stair',
            insightDelta: 4,
            tag: 'DESCEND',
          },
        ],
      },
    ];
  }

  if (id === 'secret_warm_door') {
    return [
      {
        speaker: 'The Warm Stone',
        speakerTitle: 'Hidden Location • North Lane • [Proposal]',
        portrait: 'tablet',
        toneTag: 'OUT OF PLACE',
        text: 'One plastered stretch of wall in the north lane holds heat. There is no hearth behind it. The plaster is newer than the brick around it, smooth where a door was closed and covered over.',
        innerThought: 'Yara sits where she can see this wall. Someone in the Quarter remembers why it is warm.',
        choices: [
          {
            label: 'Note the repair and step back.',
            action: 'open_secret_warm_door',
            insightDelta: 3,
            tag: 'OBSERVE',
          },
        ],
      },
    ];
  }

  if (id === 'confluence_gate') {
    if (ctx.stabilizedCount < 3) {
      return [
        {
          speaker: 'The Confluence Passage',
          speakerTitle: `Story-Gated Threshold • ${ctx.stabilizedCount} / 3 Disturbances Stabilized`,
          portrait: 'anomaly',
          toneTag: 'SEALED',
          text: 'A quiet architectural archway where sandstone, rainforest moss, coastal salt, and tilted slate meet in an impossible seam. Three faint geometric indicators remain unaligned until the regional disturbances in the Desert, Rainforest, and Split Mesa are stabilized.',
          choices: [{ label: 'Step back.', action: 'close' }],
        },
      ];
    }
    return [
      {
        speaker: 'The Confluence Passage',
        speakerTitle: 'Prototype Chapter I • Open Threshold',
        portrait: 'anomaly',
        toneTag: 'UNRESOLVED',
        text: 'With the three regional disturbances quieted, the distortion over the archway softens—revealing not a throne or a villain, but an enormous misty road extending farther across the continent than any chart depicts.',
      },
      {
        speaker: 'Vivian Smith',
        speakerTitle: 'The Auroral Witness',
        portrait: 'vivian',
        toneTag: 'QUIET',
        text: 'The branches don’t converge here. They multiply. Whatever started these fractures isn’t standing behind one door waiting to be beaten.',
      },
      {
        speaker: 'Yu Van Goh',
        speakerTitle: 'The One Who Holds Nothing',
        portrait: 'yu',
        toneTag: 'DETACHED',
        text: 'Three points of failure kept the ground from tearing today. That still leaves twenty we have not stood beside.',
      },
      {
        speaker: 'Jon Lee Han',
        speakerTitle: 'The Son of Good • The Forsaken Paradox',
        portrait: 'jon',
        toneTag: 'GUARDED',
        text: '…Then this isn’t the end of anything. Just the first place where we noticed the cracks.',
        choices: [
          {
            label: 'Record Chapter I Milestone & review progress.',
            action: 'open_chapter_end',
            insightDelta: 5,
            tag: 'CHAPTER I',
          },
          { label: 'Keep exploring the continent.', action: 'close' },
        ],
      },
    ];
  }

  return [
    {
      speaker: 'Quiet Trace',
      speakerTitle: 'Unexplained Impression',
      portrait: 'anomaly',
      text: 'The air lingers cold for a moment, carrying the faint sound of distant footsteps that stop when you listen.',
      choices: [{ label: 'Continue', action: 'close' }],
    },
  ];
}
