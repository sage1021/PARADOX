export type RegionId =
  | 'ash_silt_reach'
  | 'emerald_canopy'
  | 'split_mesa'
  | 'tideglass_coast'
  | 'still_quarter'
  | 'dungeon_buried_archive';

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
    ],
    enemies: [
      { kind: 'drone', x: 14, z: 4 },
      { kind: 'drone', x: 11, z: 15 },
      { kind: 'hunter', x: 18, z: 10 },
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
    ],
    enemies: [],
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
};

export const ALL_REGIONS: RegionId[] = [
  'ash_silt_reach',
  'emerald_canopy',
  'split_mesa',
  'tideglass_coast',
  'still_quarter',
];

export function regionDef(id: RegionId): RegionDef {
  return REGION_DEFS[id];
}
