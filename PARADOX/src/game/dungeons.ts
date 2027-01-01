// Dungeon catalog: proposal content below; types are imported lazily to avoid circular refs
import type { DungeonDef, DungeonInteriorKind, DungeonRoom } from './types';

/**
 * [PROPOSAL] All dungeons, names, architecture proposals, and lore notes herein are UNAPPROVED
 * draft material for PARADOX Prototype 2. They expand exploration without defining
 * approved canon, ultimate antagonist, or final explanation.
 */

function room(
  id: string,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: DungeonInteriorKind,
  opts: Partial<DungeonRoom> = {}
): DungeonRoom {
  const palettes: Record<DungeonInteriorKind, { wall: string; floor: string; accent: string }> = {
    temple: { wall: '#7a6044', floor: '#d8c9a6', accent: '#e8d8a8' },
    dungeon: { wall: '#4a4540', floor: '#c2b6a0', accent: '#8d8578' },
    tomb: { wall: '#6b6055', floor: '#d4c9b8', accent: '#c8b49e' },
    dungeon_ruins: { wall: '#7a7066', floor: '#ded4c2', accent: '#c9bcb6' },
    laboratory: { wall: '#4d5460', floor: '#d6dde4', accent: '#6ad9cf' },
    cave: { wall: '#3d3a35', floor: '#c9bfb0', accent: '#7a9a7a' },
    sanctuary: { wall: '#6e6a62', floor: '#e8e6dc', accent: '#d9ccb2' },
    anomalous: { wall: '#3d3440', floor: '#e8dfcc', accent: '#e07a68' },
  };
  const p = palettes[theme];
  return {
    id,
    name,
    x,
    y,
    w,
    h,
    theme,
    wallColor: p.wall,
    floorColor: p.floor,
    accentColor: p.accent,
    storyNote: opts.storyNote ?? '',
    hasTrap: opts.hasTrap,
    hasEncounter: opts.hasEncounter,
    encounterName: opts.encounterName,
    hasOptionalElite: opts.hasOptionalElite,
    isSecret: opts.isSecret,
    isHiddenChamber: opts.isHiddenChamber,
  };
}

/**
 * Sample complete dungeon: The Buried Sanctum — a hidden sanctuary beneath the settlement's north lane.
 * This is the reference implementation for the reusable interior system.
 *
 * Supports: multiple connected rooms, branching corridors, secret entrance, locked doors,
 * traps, interactive objects, puzzles, hidden chambers, enemy encounters, optional elite,
 * collectibles, historical records, multiple exploration routes.
 */
const buriedSanctum: DungeonDef = {
  id: 'dungeon_sanctum',
  name: 'The Buried Sanctum',
  subtitle: 'Still Quarter • The Under-Lane',
  category: 'sanctuary',
  access: { mode: 'open' },
  entryX: 2185,
  entryY: 2010, // Coincides with secret_shadow_wall reveal spot
  previewSize: 220,
  layout: { corridorWidth: 52, secretCorridorWidth: 32, wallThickness: 18, roomMargin: 8 },
  rooms: [
    room('sanctum_entry', 'Vestibule of Dust', 80, 80, 420, 260, 'sanctuary', {
      storyNote:
        'Stairs cut into packed earth descend to a low vestibule. The plaster above bears two layers: a recent whitewash over an older, soot-stained coat. Footprints cross in opposite directions.',
    }),
    room('sanctum_confluence', 'Hall of Two Doors', 620, 60, 460, 300, 'sanctuary', {
      storyNote:
        'A broad hall where a northern stone door and a western iron door face each other. Between them, a dry cistern holds a single floating leaf that never drifts.',
    }),
    room('sanctum_library', 'Scriptorium Antechamber', 1200, 100, 380, 240, 'sanctuary', {
      storyNote:
        'Shelves lined with empty pigeonholes, each numbered. One hole still holds a folded leaf of vellum with a half-drawn map.',
      hasEncounter: 'vector_drone',
      encounterName: 'Restless Archivist',
    }),
    room('sanctum_inner', 'Sanctum Proper', 620, 480, 520, 360, 'sanctuary', {
      storyNote:
        'The sanctum’s far wall is a single slab of dark stone that reflects the room incorrectly—its doorway appears on the opposite side.',
      hasTrap: true,
    }),
    room('sanctum_refectory', 'Refectory Niche', 1220, 520, 360, 260, 'sanctuary', {
      storyNote: 'A small side room where meals were taken together. Bowls remain stacked, each holding a smoothed river stone.',
      hasEncounter: 'vector_drone',
    }),
    room('sanctum_hidden', 'Under-Lane Ledger Cellar', 300, 520, 220, 200, 'sanctuary', {
      storyNote:
        'A low cellar older than the lane above. A ledger lies open to a list of rations for three names struck through in different ink.',
      isHiddenChamber: true,
    }),
    room('sanctum_optional', 'Echo Vault', 1220, 920, 380, 280, 'sanctuary', {
      storyNote:
        'A deeper vault where sound returns a half-second late. An ancient guardian stands between the visitor and the resonance dust.',
      hasOptionalElite: true,
      isSecret: true,
    }),
  ],
  corridors: [
    { x: 500, y: 175, w: 120, h: 60, theme: 'sanctuary' }, // entry -> confluence
    { x: 1080, y: 195, w: 120, h: 50, theme: 'sanctuary' }, // confluence -> library
    { x: 820, y: 360, w: 60, h: 130, theme: 'sanctuary' }, // confluence -> inner
    { x: 1140, y: 550, w: 80, h: 60, theme: 'sanctuary' }, // inner -> refectory (branch)
    { x: 300, y: 340, w: 48, h: 190, theme: 'sanctuary' }, // entry -> hidden (secret, narrow)
    { x: 1345, y: 780, w: 50, h: 145, theme: 'sanctuary' }, // refectory -> optional elite vault (secret corridor)
  ],
  connections: [
    { from: 'sanctum_entry', to: 'sanctum_confluence', kind: 'corridor' },
    { from: 'sanctum_confluence', to: 'sanctum_library', kind: 'corridor' },
    { from: 'sanctum_confluence', to: 'sanctum_inner', kind: 'corridor' },
    { from: 'sanctum_inner', to: 'sanctum_refectory', kind: 'corridor' },
    { from: 'sanctum_entry', to: 'sanctum_hidden', kind: 'secret' },
    { from: 'sanctum_refectory', to: 'sanctum_optional', kind: 'secret' },
  ],
  doors: [
    {
      id: 'door_sanctum_north',
      x: 820,
      y: 411,
      w: 60,
      h: 18,
      kind: 'puzzle',
      requiredPuzzle: 'puz_sanctum_observation',
      opened: false,
      color: '#e8d8a8',
    },
    {
      id: 'door_sanctum_west',
      x: 1171,
      y: 550,
      w: 18,
      h: 60,
      kind: 'locked',
      requiredKey: 'item_sanctum_key',
      opened: false,
      color: '#8d8578',
    },
    // Secret passages appear as hidden doors that open by observation/shadow.
    {
      id: 'door_secret_hidden',
      x: 300,
      y: 421,
      w: 48,
      h: 18,
      kind: 'secret',
      requiredFlag: 'flag_sanctum_secret_seen',
      opened: false,
      color: '#6e6a62',
    },
    {
      id: 'door_secret_vault',
      x: 1345,
      y: 843,
      w: 50,
      h: 18,
      kind: 'secret',
      requiredFlag: 'flag_sanctum_vault_seen',
      opened: false,
      color: '#6e6a62',
    },
  ],
  puzzles: [
    {
      id: 'puz_sanctum_obs_1',
      puzzleId: 'puz_sanctum_observation',
      name: 'Observation Focus',
      x: 1380,
      y: 190,
      state: 0,
      maxStates: 3,
      targetState: 2,
      kind: 'sundial_stone',
      isProposal: true,
    },
    {
      id: 'puz_sanctum_obs_2',
      puzzleId: 'puz_sanctum_observation',
      name: 'Shadow Angle',
      x: 1450,
      y: 190,
      state: 1,
      maxStates: 3,
      targetState: 2,
      kind: 'sundial_stone',
      isProposal: true,
    },
  ],
  exteriorDoors: [
    {
      id: 'ext_sanctum_underlane_seal',
      x: 2140,
      y: 1965,
      w: 90,
      h: 18,
      kind: 'locked',
      requiredKey: 'item_sanctum_key',
      opened: false,
      color: '#6e6a62',
    },
  ],
  collectibles: [
    {
      id: 'col_sanctum_half_map',
      kind: 'record',
      x: 1290,
      y: 280,
      refId: 'rec_sanctum_half_map',
      rewardShards: 35,
      rewardXp: 50,
      collected: false,
    },
    {
      id: 'col_sanctum_prayer',
      kind: 'record',
      x: 1030,
      y: 752,
      refId: 'rec_sanctum_prayer',
      rewardShards: 30,
      rewardXp: 40,
      collected: false,
    },
    {
      id: 'col_sanctum_token',
      kind: 'token',
      x: 410,
      y: 620,
      refId: 'item_desert_seal',
      rewardShards: 40,
      rewardXp: 45,
      collected: false,
    },
    {
      id: 'col_sanctum_key',
      kind: 'token',
      x: 1000,
      y: 560,
      refId: 'item_sanctum_key',
      rewardShards: 15,
      rewardXp: 25,
      collected: false,
    },
    {
      id: 'col_sanctum_equipment',
      kind: 'equipment',
      x: 1400,
      y: 620,
      refId: 'eq_jon_coat_heavy',
      rewardShards: 0,
      rewardXp: 30,
      collected: false,
    },
    {
      id: 'col_sanctum_elite_drop',
      kind: 'token',
      x: 1405,
      y: 1050,
      refId: 'item_resonance_dust',
      rewardShards: 60,
      rewardXp: 80,
      collected: false,
    },
  ],
  traps: [
    {
      id: 'trap_sanctum_inner',
      x: 780,
      y: 640,
      w: 160,
      h: 60,
      kind: 'spike',
      cooldown: 0,
      maxCooldown: 2.4,
      armed: true,
      hitX: 860,
      hitY: 670,
      hitR: 38,
      damage: 28,
      isProposal: true,
    },
  ],
  journalNote:
    'A hidden sanctuary beneath the Still Quarter where a plaster wall records two different dates for the same lane. Align both archive stones to open the southern canal crossing. The map and prayer reveal concealed doors.',
  isProposal: true,
};

/**
 * Additional template dungeons reusing the same interior system.
 * Each is intentionally distinct in theme, pacing, and encounter design.
 */
const cavernDepths: DungeonDef = {
  id: 'dungeon_cavern',
  name: 'Whispering Cavern',
  subtitle: 'Cave System • Emerald Canopy • [Proposal]',
  category: 'cave',
  access: { mode: 'open' },
  entryX: 1620,
  entryY: 920,
  previewSize: 170,
  layout: { corridorWidth: 46, secretCorridorWidth: 30, wallThickness: 16, roomMargin: 8 },
  rooms: [
    room('cave_entry', 'Damp Threshold', 60, 60, 360, 220, 'cave', {
      storyNote: 'Cool air carries the sound of dripping water. Roots hang like curtains across an older cut-stone frame.',
    }),
    room('cave_echo', 'Echoing Hollow', 540, 50, 420, 280, 'cave', {
      storyNote: 'Your own footsteps return doubled, as if another passage runs parallel just out of sight.',
    }),
    room('cave_pool', 'Still Pool Grotto', 1080, 100, 340, 260, 'cave', {
      storyNote: 'An underground pool reflects the ceiling without ripple. A faint outline of a doorway shivers on its surface.',
      hasEncounter: 'corrupted_beast',
    }),
    room('cave_hidden', 'Root-Wrapped Nook', 540, 420, 260, 200, 'cave', {
      storyNote: 'A nook completely enclosed by living roots. Something was left here where water could not reach it.',
      isSecret: true,
      isHiddenChamber: true,
    }),
  ],
  corridors: [
    { x: 420, y: 155, w: 120, h: 44, theme: 'cave' },
    { x: 960, y: 175, w: 120, h: 44, theme: 'cave' },
    { x: 640, y: 330, w: 44, h: 105, theme: 'cave' },
  ],
  connections: [
    { from: 'cave_entry', to: 'cave_echo', kind: 'corridor' },
    { from: 'cave_echo', to: 'cave_pool', kind: 'corridor' },
    { from: 'cave_echo', to: 'cave_hidden', kind: 'secret' },
  ],
  doors: [
    {
      id: 'door_cave_hidden',
      x: 630,
      y: 330,
      w: 44,
      h: 14,
      kind: 'secret',
      requiredFlag: 'flag_cavern_secret_seen',
      opened: false,
      color: '#6e6a62',
    },
  ],
  puzzles: [],
  exteriorDoors: [],
  collectibles: [
    { id: 'col_cave_note', kind: 'record', x: 760, y: 180, refId: 'rec_cavern_note', rewardShards: 25, rewardXp: 35, collected: false },
    { id: 'col_cave_hidden', kind: 'token', x: 670, y: 520, refId: 'item_tide_token', rewardShards: 30, rewardXp: 40, collected: false },
  ],
  traps: [
    {
      id: 'trap_cave_pool_edge',
      x: 1100,
      y: 300,
      w: 120,
      h: 40,
      kind: 'spike',
      cooldown: 0,
      maxCooldown: 3.0,
      armed: true,
      hitX: 1160,
      hitY: 320,
      hitR: 28,
      damage: 18,
      isProposal: true,
    },
  ],
  journalNote: 'A winding cave behind the Canopy waterfall where an echo doubles your steps. Its nook only appears when the pool is still. [Proposal]',
  isProposal: true,
};

const sunTemple: DungeonDef = {
  id: 'dungeon_temple',
  name: 'Sun-Bleached Sanctum',
  subtitle: 'Ancient Temple • Ash-Silt Reach • [Proposal]',
  category: 'temple',
  access: {
    mode: 'puzzle',
    puzzleId: 'puz_desert_chamber',
    sealLabel: 'Align both sun mirrors in the desert chamber',
  },
  // Offset east of the desert chamber mouth: that spot snaps the player to y=1717,
  // which kept the chamber prompt closer and hid the temple entrance.
  entryX: 1180,
  entryY: 1750,
  previewSize: 200,
  layout: { corridorWidth: 50, secretCorridorWidth: 30, wallThickness: 18, roomMargin: 8 },
  rooms: [
    room('temple_court', 'Sun Court', 70, 70, 480, 300, 'temple', {
      storyNote: 'Open to the sky. The sun strikes a single flagstone at noon, even on overcast days.',
      hasTrap: true,
    }),
    room('temple_hall', 'Columned Hall', 680, 80, 420, 260, 'temple', {
      storyNote: 'Rows of columns, half toppled, all carved with the same repeated phrase in different hands.',
      hasEncounter: 'corrupted_beast',
    }),
    room('temple_sanctum', 'Inner Sanctum', 680, 460, 420, 280, 'temple', {
      storyNote: 'A single stone seat faces an empty plinth. The air is still, as if waiting for a name.',
      hasOptionalElite: true,
      isSecret: false,
    }),
    room('temple_hidden', 'Side Vestry', 120, 480, 220, 180, 'temple', {
      storyNote: 'A narrow vestry behind a fallen column, holding a folded linen with a pressed desert flower.',
      isHiddenChamber: true,
      isSecret: true,
    }),
  ],
  corridors: [
    { x: 550, y: 190, w: 130, h: 44, theme: 'temple' },
    { x: 760, y: 340, w: 44, h: 130, theme: 'temple' },
    { x: 340, y: 380, w: 44, h: 110, theme: 'temple' },
  ],
  connections: [
    { from: 'temple_court', to: 'temple_hall', kind: 'corridor' },
    { from: 'temple_hall', to: 'temple_sanctum', kind: 'corridor' },
    { from: 'temple_court', to: 'temple_hidden', kind: 'secret' },
  ],
  doors: [
    { id: 'door_temple_inner', x: 740, y: 460, w: 18, h: 70, kind: 'puzzle', requiredPuzzle: 'puz_temple_sunlock', opened: false, color: '#d8c9a6' },
    {
      id: 'door_temple_hidden',
      x: 340,
      y: 430,
      w: 18,
      h: 60,
      kind: 'secret',
      requiredFlag: 'flag_temple_secret_seen',
      opened: false,
      color: '#6e6a62',
    },
  ],
  puzzles: [
    {
      id: 'puz_temple_1',
      puzzleId: 'puz_temple_sunlock',
      name: 'Sunlet A',
      x: 500,
      y: 170,
      state: 0,
      maxStates: 3,
      targetState: 2,
      kind: 'prism_lock',
      isProposal: true,
    },
    {
      id: 'puz_temple_2',
      puzzleId: 'puz_temple_sunlock',
      name: 'Sunlet B',
      x: 600,
      y: 170,
      state: 1,
      maxStates: 3,
      targetState: 2,
      kind: 'prism_lock',
      isProposal: true,
    },
  ],
  exteriorDoors: [],
  collectibles: [
    { id: 'col_temple_record', kind: 'record', x: 880, y: 180, refId: 'rec_temple_invocation', rewardShards: 35, rewardXp: 45, collected: false },
    { id: 'col_temple_hidden_token', kind: 'token', x: 230, y: 570, refId: 'item_notebook_page', rewardShards: 30, rewardXp: 40, collected: false },
  ],
  traps: [
    {
      id: 'trap_temple_court',
      x: 220,
      y: 200,
      w: 140,
      h: 50,
      kind: 'falling_sand',
      cooldown: 0,
      maxCooldown: 2.8,
      armed: true,
      hitX: 290,
      hitY: 225,
      hitR: 36,
      damage: 22,
      isProposal: true,
    },
  ],
  journalNote:
    'An open sun-court leading to a columned hall whose inner sanctum only opens when both sunlets align. A side vestry reveals itself at a certain shadow angle. [Proposal]',
  isProposal: true,
};

const abandonedLab: DungeonDef = {
  id: 'dungeon_lab',
  name: 'Buried Archive Annex',
  subtitle: 'Underground Laboratory • Settlement Fringe • [Proposal]',
  category: 'laboratory',
  access: { mode: 'key', keyItemId: 'item_sanctum_key', sealLabel: 'The archive seal needs the sanctum key' },
  entryX: 2525,
  entryY: 2220,
  previewSize: 190,
  layout: { corridorWidth: 48, secretCorridorWidth: 28, wallThickness: 16, roomMargin: 8 },
  rooms: [
    room('lab_lobby', 'Decon Antechamber', 60, 60, 380, 220, 'laboratory', {
      storyNote: 'Glass airlocks, all open. Trays hold labeled vials filled with clear water and a single grey grain.',
    }),
    room('lab_hall', 'Observation Corridor', 560, 60, 520, 240, 'laboratory', {
      storyNote: 'One-way mirrors line both walls. The rooms beyond are empty except for chairs facing inward.',
      hasEncounter: 'hunter_stalker',
    }),
    room('lab_core', 'Archive Core', 560, 400, 480, 320, 'laboratory', {
      storyNote: 'A circular console surrounds a sealed cylinder. Its gauge rests exactly halfway between full and empty.',
      hasTrap: true,
    }),
    room('lab_secret', 'Maintenance Niche', 60, 400, 220, 180, 'laboratory', {
      storyNote: 'A service niche behind a ventilation grate. Maintenance tools hang in exact size order.',
      isSecret: true,
      isHiddenChamber: true,
    }),
  ],
  corridors: [
    { x: 440, y: 155, w: 120, h: 40, theme: 'laboratory' },
    { x: 650, y: 300, w: 40, h: 110, theme: 'laboratory' },
    { x: 280, y: 320, w: 40, h: 85, theme: 'laboratory' },
  ],
  connections: [
    { from: 'lab_lobby', to: 'lab_hall', kind: 'corridor' },
    { from: 'lab_hall', to: 'lab_core', kind: 'corridor' },
    { from: 'lab_lobby', to: 'lab_secret', kind: 'secret' },
  ],
  doors: [
    { id: 'door_lab_core', x: 650, y: 360, w: 18, h: 60, kind: 'puzzle', requiredPuzzle: 'puz_lab_cogs', opened: false, color: '#6ad9cf' },
    {
      id: 'door_lab_secret',
      x: 280,
      y: 360,
      w: 18,
      h: 52,
      kind: 'secret',
      requiredFlag: 'flag_lab_secret_seen',
      opened: false,
      color: '#6e6a62',
    },
  ],
  puzzles: [
    {
      id: 'puz_lab_cog_a',
      puzzleId: 'puz_lab_cogs',
      name: 'Cog A',
      x: 400,
      y: 160,
      state: 0,
      maxStates: 3,
      targetState: 1,
      kind: 'cog_lock',
      isProposal: true,
    },
    {
      id: 'puz_lab_cog_b',
      puzzleId: 'puz_lab_cogs',
      name: 'Cog B',
      x: 460,
      y: 160,
      state: 2,
      maxStates: 3,
      targetState: 1,
      kind: 'cog_lock',
      isProposal: true,
    },
  ],
  exteriorDoors: [],
  collectibles: [
    { id: 'col_lab_record', kind: 'record', x: 820, y: 560, refId: 'rec_lab_log', rewardShards: 40, rewardXp: 55, collected: false },
    { id: 'col_lab_niche', kind: 'token', x: 170, y: 490, refId: 'item_resonance_dust', rewardShards: 35, rewardXp: 45, collected: false },
  ],
  traps: [
    {
      id: 'trap_lab_core',
      x: 700,
      y: 550,
      w: 140,
      h: 50,
      kind: 'spike',
      cooldown: 0,
      maxCooldown: 2.6,
      armed: true,
      hitX: 770,
      hitY: 575,
      hitR: 32,
      damage: 24,
      isProposal: true,
    },
  ],
  journalNote:
    'A buried laboratory annex whose observation corridor and sealed core open only when both cogs align. A service niche hides behind a vent. [Proposal]',
  isProposal: true,
};

export const DUNGEON_CATALOG: DungeonDef[] = [buriedSanctum, cavernDepths, sunTemple, abandonedLab];

export function getDungeonById(id: string): DungeonDef | undefined {
  return DUNGEON_CATALOG.find((d) => d.id === id);
}

export function isInsideDungeonRoom(d: DungeonDef, x: number, y: number): boolean {
  for (const r of d.rooms) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
  }
  return false;
}

export function isInsideDungeonCorridor(d: DungeonDef, x: number, y: number): boolean {
  for (const c of d.corridors) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return true;
  }
  return false;
}

export function isInsideDungeonWalkable(d: DungeonDef, x: number, y: number, margin = 0): boolean {
  if (isInsideDungeonRoom(d, x, y)) return true;
  for (const c of d.corridors) {
    if (x >= c.x - margin && x <= c.x + c.w + margin && y >= c.y - margin && y <= c.y + c.h + margin) return true;
  }
  return false;
}

export function getDungeonBounds(d: DungeonDef): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of d.rooms) {
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.w);
    maxY = Math.max(maxY, r.y + r.h);
  }
  for (const c of d.corridors) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x + c.w);
    maxY = Math.max(maxY, c.y + c.h);
  }
  return { minX, minY, maxX, maxY };
}

// Project onto the nearest floor. Extend bridges into rooms by the actor
// radius so the inset walkable rectangles meet without lips at the ends.
export function sanctumPosition(d: DungeonDef, x:number, y:number, radius:number) {
  const pad = Math.min(radius, 20);
  let px=x, py=y, best=Infinity;
  function consider(left:number, top:number, right:number, bottom:number) {
    const a=Math.max(left,Math.min(right,x)), b=Math.max(top,Math.min(bottom,y));
    const dist=(a-x)**2+(b-y)**2;
    if (dist<best) { best=dist; px=a; py=b; }
  }
  for (const r of d.rooms) consider(r.x+pad,r.y+pad,r.x+r.w-pad,r.y+r.h-pad);
  for (const c of d.corridors) {
    const dx=c.w>c.h ? -pad : pad;
    consider(c.x+dx,c.y-dx,c.x+c.w-dx,c.y+c.h+dx);
  }
  for (const door of d.doors) {
    if (door.opened || px<=door.x-pad || px>=door.x+door.w+pad ||
        py<=door.y-pad || py>=door.y+door.h+pad) continue;
    if (door.w>door.h) py=py<door.y+door.h/2 ? door.y-pad : door.y+door.h+pad;
    else px=px<door.x+door.w/2 ? door.x-pad : door.x+door.w+pad;
  }
  return {x:px,y:py};
}
