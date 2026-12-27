export type RegionId =
  | 'ash_silt_reach'
  | 'emerald_canopy'
  | 'split_mesa'
  | 'tideglass_coast'
  | 'still_quarter'
  | 'dungeon_buried_archive'
  | 'interior_camp_hut'
  | 'interior_archive_reading_room'
  | 'dungeon_archive_vault';

export interface Gateway {
  x: number;
  z: number;
  r: number;
  label: string;
  target: RegionId;
  spawnX: number;
  spawnZ: number;
}

export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
  r: number;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  isDungeon: boolean;
  spawn: { x: number; z: number };
  gateways: Gateway[];
  landmarks: Landmark[];
  enemies: Array<{ kind: 'drone' | 'hunter' | 'warden'; x: number; z: number }>;
  interactables?: Array<{
    id: string;
    x: number; z: number; r: number;
    label: string;
    kind: 'door';
    target: RegionId;
    spawnX: number; spawnZ: number;
  }>;
}

export const REGION_DEFS: Record<RegionId, RegionDef> = {
  ash_silt_reach: {
    id: 'ash_silt_reach',
    name: 'Ash-Silt Reach',
    subtitle: 'Sand, oasis and the rift',
    isDungeon: false,
    spawn: { x: 0, z: -6 },
    gateways: [
      { x: 70, z: 0, r: 3, label: 'GATE TO EMERALD CANOPY', target: 'emerald_canopy', spawnX: -60, spawnZ: 0 },
      { x: -70, z: 0, r: 3, label: 'GATE TO SPLIT MESA', target: 'split_mesa', spawnX: 60, spawnZ: 0 },
      { x: 0, z: 70, r: 3, label: 'GATE TO TIDEGLOSS COAST', target: 'tideglass_coast', spawnX: 0, spawnZ: -60 },
      { x: 0, z: -70, r: 3, label: 'GATE TO STILL QUARTER', target: 'still_quarter', spawnX: 0, spawnZ: 60 },
    ],
    landmarks: [
      { id: 'oasis', name: 'The Oasis', x: -21, z: -11, r: 6 },
      { id: 'rift', name: 'Buried Meridian Rift', x: 0, z: 17, r: 6 },
      { id: 'camp', name: 'The Camp', x: -12, z: 1, r: 6 },
      { id: 'sun_arch', name: 'Sun-Split Arch Ruins', x: 32, z: -30, r: 7 },
    ],
    enemies: [
      { kind: 'drone', x: 14, z: 4 },
      { kind: 'drone', x: 11, z: 15 },
      { kind: 'hunter', x: 18, z: 10 },
    ],
    interactables: [
      { id: 'camp_hut_door', x: -10.6, z: 2.6, r: 2.2, label: 'ENTER CAMP HUT', kind: 'door', target: 'interior_camp_hut', spawnX: 0, spawnZ: 8 },
    ],
  },
  emerald_canopy: {
    id: 'emerald_canopy',
    name: 'Emerald Canopy',
    subtitle: 'Green forest and old stone',
    isDungeon: false,
    spawn: { x: -60, z: 0 },
    gateways: [
      { x: -70, z: 0, r: 3, label: 'GATE TO ASH-SILT REACH', target: 'ash_silt_reach', spawnX: 70, spawnZ: 0 },
      { x: 0, z: 60, r: 3, label: 'GATE TO BURIED ARCHIVE', target: 'dungeon_buried_archive', spawnX: 0, spawnZ: -18 },
    ],
    landmarks: [
      { id: 'canopy_heart', name: 'Heart Tree', x: -60, z: 18, r: 6 },
      { id: 'canopy_ruins', name: 'Moss Ruins', x: -48, z: -14, r: 5 },
      { id: 'canopy_temple', name: 'Temple of the Emerald Canopy', x: -42, z: -23, r: 9 },
      { id: 'crystal_basin', name: 'Crystal Basin Falls', x: -52, z: -11, r: 9 },
    ],
    enemies: [
      { kind: 'drone', x: -52, z: 8 },
      { kind: 'hunter', x: -68, z: 12 },
    ],
  },
  split_mesa: {
    id: 'split_mesa',
    name: 'The Split Mesa',
    subtitle: 'Red rock and broken ground',
    isDungeon: false,
    spawn: { x: 60, z: 0 },
    gateways: [
      { x: 70, z: 0, r: 3, label: 'GATE TO ASH-SILT REACH', target: 'ash_silt_reach', spawnX: -70, spawnZ: 0 },
    ],
    landmarks: [
      { id: 'mesa_peak', name: 'Split Peak', x: 62, z: -18, r: 6 },
      { id: 'mesa_crack', name: 'The Crack', x: 50, z: 14, r: 5 },
      { id: 'void_citadel', name: 'Void Citadel & Floating Isles', x: 64, z: -26, r: 9 },
    ],
    enemies: [
      { kind: 'hunter', x: 52, z: 6 },
      { kind: 'drone', x: 66, z: 10 },
    ],
  },
  tideglass_coast: {
    id: 'tideglass_coast',
    name: 'Tideglass Coast',
    subtitle: 'Shore, glass and tide',
    isDungeon: false,
    spawn: { x: 0, z: -60 },
    gateways: [
      { x: 0, z: -70, r: 3, label: 'GATE TO ASH-SILT REACH', target: 'ash_silt_reach', spawnX: 0, spawnZ: 70 },
    ],
    landmarks: [
      { id: 'coast_tidepool', name: 'Glass Tidepool', x: 12, z: -58, r: 5 },
      { id: 'coast_wreck', name: 'Old Wreck', x: -14, z: -62, r: 5 },
      { id: 'harbor', name: 'Tideglass Harbor & Lighthouse', x: -22, z: -6, r: 10 },
      { id: 'sea_arch', name: 'Tideglass Sea Arch', x: 22, z: 8, r: 8 },
    ],
    enemies: [
      { kind: 'drone', x: 6, z: -54 },
    ],
  },
  still_quarter: {
    id: 'still_quarter',
    name: 'The Still Quarter',
    subtitle: 'Quiet stone and records',
    isDungeon: false,
    spawn: { x: 0, z: 60 },
    gateways: [
      { x: 0, z: 70, r: 3, label: 'GATE TO ASH-SILT REACH', target: 'ash_silt_reach', spawnX: 0, spawnZ: -70 },
    ],
    landmarks: [
      { id: 'quarter_archive', name: 'The Archive', x: 8, z: 62, r: 5 },
      { id: 'quarter_obelisk', name: 'Still Quarter Obelisk', x: 0, z: 32, r: 9 },
    ],
    enemies: [],
    interactables: [
      { id: 'reading_room_door', x: 8, z: 62, r: 3, label: 'ENTER READING ROOM', kind: 'door', target: 'interior_archive_reading_room', spawnX: 0, spawnZ: 8 },
    ],
  },
  dungeon_buried_archive: {
    id: 'dungeon_buried_archive',
    name: 'Buried Archive',
    subtitle: 'Dungeon beneath the canopy',
    isDungeon: true,
    spawn: { x: 0, z: -18 },
    gateways: [
      { x: 0, z: -22, r: 2.5, label: 'EXIT TO EMERALD CANOPY', target: 'emerald_canopy', spawnX: 0, spawnZ: 60 },
    ],
    landmarks: [
      { id: 'archive_core', name: 'Archive Core', x: 0, z: 10, r: 4 },
    ],
    enemies: [
      { kind: 'drone', x: -8, z: 0 },
      { kind: 'hunter', x: 8, z: 4 },
    ],
  },
  interior_camp_hut: {
    id: 'interior_camp_hut',
    name: 'Camp Hut',
    subtitle: 'Interior by the oasis',
    isDungeon: false,
    spawn: { x: 0, z: 8 },
    gateways: [{ x: 0, z: 10, r: 2.5, label: 'EXIT CAMP HUT', target: 'ash_silt_reach', spawnX: -10.6, spawnZ: 2.6 }],
    landmarks: [{ id: 'hut_table', name: 'Camp Hut Table', x: 0, z: 0, r: 3 }],
    enemies: [],
  },
  interior_archive_reading_room: {
    id: 'interior_archive_reading_room',
    name: 'Archive Reading Room',
    subtitle: 'Interior in the Still Quarter',
    isDungeon: false,
    spawn: { x: 0, z: 8 },
    gateways: [{ x: 0, z: 10, r: 2.5, label: 'EXIT READING ROOM', target: 'still_quarter', spawnX: 8, spawnZ: 62 }],
    landmarks: [{ id: 'reading_shelf', name: 'Reading Shelf', x: 0, z: 0, r: 3 }],
    enemies: [],
  },
  dungeon_archive_vault: {
    id: 'dungeon_archive_vault',
    name: 'Archive Vault',
    subtitle: 'Locked chamber below the Buried Archive',
    isDungeon: true,
    spawn: { x: 0, z: -6 },
    gateways: [{ x: 0, z: -8, r: 2.5, label: 'BACK TO BURIED ARCHIVE', target: 'dungeon_buried_archive', spawnX: 0, spawnZ: 10 }],
    landmarks: [{ id: 'vault_core', name: 'Vault Core', x: 0, z: 6, r: 4 }],
    enemies: [{ kind: 'hunter', x: 6, z: 2 }],
  },
};

export const ALL_REGIONS: RegionId[] = [
  'ash_silt_reach',
  'emerald_canopy',
  'split_mesa',
  'tideglass_coast',
  'still_quarter',
  'interior_camp_hut',
  'interior_archive_reading_room',
  'dungeon_archive_vault',
];

export function regionDef(id: RegionId): RegionDef {
  return REGION_DEFS[id];
}
