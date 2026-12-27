import { LORE_CATALOG, WORLD_SIZE } from './narrative';
import { STILL_QUARTER_POPULATION } from './population';
import {
  AnomalySite,
  Bridge,
  EnemyCategory,
  EnemyEntity,
  EnemyKind,
  GrassTuft,
  Landmark,
  LoreRecord,
  NPCEntity,
  PropKind,
  PuzzleNode,
  RegionId,
  RoadSegment,
  SealBarrier,
  SecretPassage,
  SubChamber,
  TreasureCache,
  WaterZone,
  Waystone,
  WildlifeEntity,
  WorldProp,
} from './types';

export const PROP_GRID_CELL = 256;
export const FOG_RES = 24; // 24x24 progressive world-map discovery grid (200x200 world units per cell)

export function getPropGridKey(cx: number, cy: number): number {
  return ((cx + 64) << 8) | (cy + 64);
}

export interface ClueSpot {
  id: string;
  label: string;
  dialogueId: string;
  region: RegionId;
  x: number;
  y: number;
  flagKey: string;
  color: string;
}

export interface RegionChunk {
  id: RegionId;
  props: WorldProp[];
  grass: GrassTuft[];
  wildlife: WildlifeEntity[];
}

export interface WorldData {
  roads: RoadSegment[];
  water: WaterZone[];
  bridges: Bridge[];
  seals: SealBarrier[];
  /** Currently loaded region chunks (distant regions are unloaded to save RAM & CPU!) */
  loadedChunks: Map<RegionId, RegionChunk>;
  /** Merged active props & collision grid from loaded chunks only */
  activeProps: WorldProp[];
  activeGrass: GrassTuft[];
  activeWildlife: WildlifeEntity[];
  propGrid: Map<number, WorldProp[]>;
  waystones: Waystone[];
  landmarks: Landmark[];
  puzzles: PuzzleNode[];
  solvedPuzzles: Set<string>;
  records: LoreRecord[];
  treasures: TreasureCache[];
  chambers: SubChamber[];
  clues: ClueSpot[];
  /** Concealed passages/grottos: never marked on the map before discovery. [Proposal content] */
  secrets: SecretPassage[];
  /** Persistent progress for ordered/linked puzzles (e.g. echo-stone sequence). */
  puzzleProgress: Record<string, number>;
  npcs: NPCEntity[];
  sites: AnomalySite[];
  enemies: EnemyEntity[];
  confluence: { x: number; y: number; radius: number };
  fog: Uint8Array; // FOG_RES * FOG_RES (0 = unexplored, 1 = explored)
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getRegionAt(x: number, y: number): RegionId {
  const dx = x - 2400;
  const dy = y - 2400;
  if (Math.abs(dx) < 690 && Math.abs(dy) < 690) return 'settlement';
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'desert' : 'fractured';
  }
  return dy < 0 ? 'rainforest' : 'coast';
}

const REGION_SEEDS: Record<RegionId, number> = {
  settlement: 104729,
  desert: 224737,
  rainforest: 350377,
  fractured: 479909,
  coast: 611953,
};

const REGION_BOXES: Record<RegionId, { x0: number; y0: number; x1: number; y1: number }> = {
  settlement: { x0: 1680, y0: 1680, x1: 3120, y1: 3120 },
  desert: { x0: 210, y0: 1120, x1: 1710, y1: 3680 },
  rainforest: { x0: 210, y0: 210, x1: 4590, y1: 1710 },
  fractured: { x0: 3090, y0: 1120, x1: 4590, y1: 3680 },
  coast: { x0: 210, y0: 3090, x1: 4590, y1: 4590 },
};

export function createEnemy(
  id: string,
  kind: EnemyKind,
  region: RegionId,
  x: number,
  y: number,
  siteId?: string
): EnemyEntity {
  const regionNames: Record<RegionId, Record<'vector' | 'hunter' | 'corrupted', string>> = {
    settlement: { vector: 'Hollow Vector', hunter: 'Lane Hunter', corrupted: 'Stray Hound' },
    desert: { vector: 'Silt Vector', hunter: 'Canyon Hunter', corrupted: 'Dune Jackal' },
    rainforest: { vector: 'Spore Vector', hunter: 'Canopy Hunter', corrupted: 'Root Stalker' },
    fractured: { vector: 'Shard Vector', hunter: 'Ridge Hunter', corrupted: 'Rift Brute' },
    coast: { vector: 'Brine Vector', hunter: 'Marsh Hunter', corrupted: 'Tide Hound' },
  };

  const regionPalette: Record<RegionId, { col: string; acc: string }> = {
    settlement: { col: '#3a3e47', acc: '#d99a78' },
    desert: { col: '#7a5c38', acc: '#f0c378' },
    rainforest: { col: '#2a4d3c', acc: '#89e0b5' },
    fractured: { col: '#3b3242', acc: '#dcd4e6' },
    coast: { col: '#2c4c57', acc: '#7ad8e3' },
  };

  const pal = regionPalette[region];

  const defs: Record<
    EnemyKind,
    {
      category: EnemyCategory;
      name: string;
      radius: number;
      hp: number;
      ward: number;
      speed: number;
      damage: number;
      xp: number;
      shards: number;
      isElite: boolean;
      color: string;
      accent: string;
    }
  > = {
    vector_drone: {
      category: 'vector',
      name: regionNames[region].vector,
      radius: 17,
      hp: 68,
      ward: 0,
      speed: 172,
      damage: 11,
      xp: 26,
      shards: 13,
      isElite: false,
      color: pal.col,
      accent: pal.acc,
    },
    hunter_stalker: {
      category: 'hunter',
      name: regionNames[region].hunter,
      radius: 19,
      hp: 86,
      ward: 18,
      speed: 145,
      damage: 14,
      xp: 36,
      shards: 18,
      isElite: false,
      color: pal.col,
      accent: pal.acc,
    },
    corrupted_beast: {
      category: 'corrupted',
      name: regionNames[region].corrupted,
      radius: 23,
      hp: 118,
      ward: 0,
      speed: 158,
      damage: 19,
      xp: 44,
      shards: 22,
      isElite: false,
      color: pal.col,
      accent: '#e06e5c',
    },
    elite_desert: {
      category: 'elite',
      name: 'Sand-Bound Warden',
      radius: 36,
      hp: 460,
      ward: 90,
      speed: 122,
      damage: 22,
      xp: 165,
      shards: 85,
      isElite: true,
      color: '#6e502d',
      accent: '#f0c473',
    },
    elite_rainforest: {
      category: 'elite',
      name: 'Ancient Rootmother',
      radius: 37,
      hp: 450,
      ward: 75,
      speed: 128,
      damage: 21,
      xp: 165,
      shards: 85,
      isElite: true,
      color: '#224536',
      accent: '#7ce8b8',
    },
    dune_stalker: {
      category: 'corrupted', name: 'Dune Stalker', radius: 20, hp: 92, ward: 12, speed: 170, damage: 15, xp: 42, shards: 20, isElite: false,
      color: '#87623a', accent: '#e9bd70',
    },
    sand_burrower: {
      category: 'corrupted', name: 'Sand Burrower', radius: 23, hp: 124, ward: 0, speed: 155, damage: 20, xp: 48, shards: 24, isElite: false,
      color: '#76533b', accent: '#df9c59',
    },
    ash_sentinel: {
      category: 'elite', name: 'Ash Sentinel', radius: 31, hp: 310, ward: 110, speed: 105, damage: 18, xp: 110, shards: 56, isElite: true,
      color: '#6e6254', accent: '#e5a86d',
    },
    thornback: {
      category: 'corrupted', name: 'Thornback', radius: 25, hp: 142, ward: 20, speed: 146, damage: 22, xp: 52, shards: 26, isElite: false,
      color: '#3f5a39', accent: '#9bb76a',
    },
    root_crawler: {
      category: 'corrupted', name: 'Root Crawler', radius: 21, hp: 108, ward: 0, speed: 163, damage: 18, xp: 44, shards: 22, isElite: false,
      color: '#354b37', accent: '#a5b875',
    },
    moss_guardian: {
      category: 'elite', name: 'Moss Guardian', radius: 32, hp: 330, ward: 125, speed: 98, damage: 20, xp: 118, shards: 60, isElite: true,
      color: '#34513d', accent: '#9ac77b',
    },
    elite_fractured: {
      category: 'elite',
      name: 'Fracture Arbiter',
      radius: 38,
      hp: 490,
      ward: 130,
      speed: 120,
      damage: 23,
      xp: 180,
      shards: 95,
      isElite: true,
      color: '#342c3d',
      accent: '#e3dced',
    },
  };

  const d = defs[kind];
  return {
    id,
    category: d.category,
    kind,
    name: d.name,
    region,
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    radius: d.radius,
    hp: d.hp,
    maxHp: d.hp,
    ward: d.ward,
    maxWard: d.ward,
    speed: d.speed,
    damage: d.damage,
    xp: d.xp,
    shards: d.shards,
    siteId,
    isElite: d.isElite,
    phase: 1,
    state: 'idle',
    stateTimer: 0.6 + Math.random() * 0.9,
    attackAngle: 0,
    attackPattern: 0,
    targetX: x,
    targetY: y,
    flankDir: Math.random() < 0.5 ? -1 : 1,
    hitFlash: 0,
    slowTimer: 0,
    nullTimer: 0,
    sightMarkedTimer: 0,
    facing: 0,
    awareness: 0,
    lastSeenX: x,
    lastSeenY: y,
    loseSightTimer: 0,
    patrolX: x,
    patrolY: y,
    stuckTimer: 0,
    lastPosX: x,
    lastPosY: y,
    guardCooldown: 4 + Math.random() * 3,
    lowHpRetreated: false,
    animTime: Math.random() * 10,
    deathProgress: 0,
    dead: false,
    respawnTimer: 0,
    color: d.color,
    accent: d.accent,
  };
}

function pointNearRoad(x: number, y: number, roads: RoadSegment[], margin: number): boolean {
  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const r = roads[rIdx];
    const half = r.width * 0.5 + margin;
    const halfSq = half * half;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      let t = len2 > 0 ? ((x - a.x) * dx + (y - a.y) * dy) / len2 : 0;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const px = a.x + t * dx - x;
      const py = a.y + t * dy - y;
      if (px * px + py * py < halfSq) return true;
    }
  }
  return false;
}

/** Returns the water zone at this point, if any. Chasms are kept separate by kind. */
export function waterAt(x: number, y: number, water: WaterZone[]): WaterZone | null {
  for (let i = 0; i < water.length; i++) {
    const w = water[i];
    if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return w;
  }
  return null;
}

function pointInWater(x: number, y: number, water: WaterZone[], margin: number): boolean {
  for (let i = 0; i < water.length; i++) {
    const w = water[i];
    if (x > w.x - margin && x < w.x + w.w + margin && y > w.y - margin && y < w.y + w.h + margin) {
      return true;
    }
  }
  return false;
}

export function buildWorld(): WorldData {
  // Interconnected continent roads (winding, natural, distinct surface per region)
  const roads: RoadSegment[] = [
    // West — Ancient Desert caravan path
    {
      points: [
        { x: 2400, y: 2400 },
        { x: 1860, y: 2400 },
        { x: 1440, y: 2440 },
        { x: 1120, y: 2380 },
        { x: 640, y: 2400 },
      ],
      width: 96,
      style: 'sand_trail',
    },
    // Desert branch to Oasis & Underground Chamber
    {
      points: [
        { x: 1220, y: 2390 },
        { x: 1180, y: 2150 },
        { x: 960, y: 1820 },
      ],
      width: 68,
      style: 'sand_trail',
    },
    // North — Dense Rainforest trail
    {
      points: [
        { x: 2400, y: 2400 },
        { x: 2400, y: 1780 },
        { x: 2360, y: 1320 },
        { x: 2400, y: 740 },
      ],
      width: 84,
      style: 'forest_path',
    },
    // Rainforest narrow trail to deep cave & waterfall ruins
    {
      points: [
        { x: 2360, y: 1320 },
        { x: 2040, y: 1220 },
        { x: 1620, y: 980 },
      ],
      width: 54,
      style: 'forest_path',
    },
    // East — Fractured Landscape broken slate causeway
    {
      points: [
        { x: 2400, y: 2400 },
        { x: 2980, y: 2400 },
        { x: 3560, y: 2400 },
        { x: 4160, y: 2400 },
      ],
      width: 96,
      style: 'broken_slate',
    },
    // East spur to northern lockless vault
    {
      points: [
        { x: 3740, y: 2400 },
        { x: 3740, y: 1840 },
      ],
      width: 66,
      style: 'broken_slate',
    },
    // South — Coastal & Wetlands highway
    {
      points: [
        { x: 2400, y: 2400 },
        { x: 2400, y: 3120 },
        { x: 2400, y: 3680 },
        { x: 2400, y: 4060 },
      ],
      width: 98,
      style: 'coastal_stone',
    },
    // Coastal east/west channel road (to Cistern & Confluence Passage)
    {
      points: [
        { x: 1640, y: 3920 },
        { x: 2400, y: 3920 },
        { x: 3120, y: 3760 },
        { x: 3520, y: 3680 },
      ],
      width: 72,
      style: 'coastal_stone',
    },
    // Settlement cross-lanes
    {
      points: [
        { x: 2060, y: 2140 },
        { x: 2400, y: 2140 },
        { x: 2740, y: 2140 },
      ],
      width: 58,
      style: 'cobble',
    },
  ];

  // Rivers, oasis, waterfall pools, canyon chasms, and coastal wetlands/sea
  const water: WaterZone[] = [
    // Desert Oasis Pool
    { id: 'w_oasis', x: 1020, y: 2070, w: 185, h: 120, rx: 48, region: 'desert', kind: 'oasis' },
    // Desert shallow dry-canyon rift crossed by Jon's Overlap Bridge
    { id: 'w_desert_canyon', x: 1490, y: 1750, w: 130, h: 1280, rx: 22, region: 'desert', kind: 'chasm' },

    // Rainforest winding river & waterfall plunge pool
    { id: 'w_rf_river_w', x: 1460, y: 1495, w: 860, h: 118, rx: 32, region: 'rainforest', kind: 'river' },
    { id: 'w_rf_river_e', x: 2480, y: 1495, w: 920, h: 118, rx: 32, region: 'rainforest', kind: 'river' },
    {
      id: 'w_rf_waterfall',
      x: 2630,
      y: 780,
      w: 290,
      h: 220,
      rx: 46,
      region: 'rainforest',
      kind: 'waterfall_pool',
      waterfallEdge: 'top',
    },

    // Fractured Landscapes: controlled deep chasms flanking the lockless door
    { id: 'w_fr_n', x: 3440, y: 1620, w: 135, h: 685, rx: 16, region: 'fractured', kind: 'chasm' },
    { id: 'w_fr_s', x: 3440, y: 2495, w: 135, h: 685, rx: 16, region: 'fractured', kind: 'chasm' },
    { id: 'w_fr_pit', x: 4020, y: 1780, w: 260, h: 240, rx: 30, region: 'fractured', kind: 'chasm' },

    // Coastal & Wetland channels + Southern Sea bay
    { id: 'w_coast_channel', x: 1480, y: 3560, w: 1840, h: 125, rx: 28, region: 'coast', kind: 'wetland' },
    { id: 'w_coast_sluice', x: 1810, y: 3720, w: 115, h: 480, rx: 20, region: 'coast', kind: 'river' },
    { id: 'w_coast_sea', x: 520, y: 4230, w: 3760, h: 360, rx: 42, region: 'coast', kind: 'sea', waterfallEdge: 'left' },
  ];

  // Bridges (stone/wood permanent + character-specific + puzzle sluice)
  const bridges: Bridge[] = [
    {
      id: 'br_desert_overlap',
      x: 1468,
      y: 2358,
      w: 174,
      h: 132,
      orientation: 'horizontal',
      kind: 'overlap',
      lingerTimer: 0,
      label: 'Overlap Span (Jon)',
    },
    {
      id: 'br_rf_wood',
      x: 2315,
      y: 1478,
      w: 170,
      h: 152,
      orientation: 'vertical',
      kind: 'wood',
      lingerTimer: 0,
      label: 'Timber Footbridge',
    },
    {
      id: 'br_rf_auroral',
      x: 1960,
      y: 1478,
      w: 120,
      h: 152,
      orientation: 'vertical',
      kind: 'auroral',
      lingerTimer: 0,
      label: 'Auroral Shortcut (Vivian)',
    },
    {
      id: 'br_coast_stone',
      x: 2330,
      y: 3542,
      w: 140,
      h: 162,
      orientation: 'vertical',
      kind: 'stone',
      lingerTimer: 0,
      label: 'Harbor Stone Bridge',
    },
    {
      id: 'br_coast_sluice',
      x: 1792,
      y: 3864,
      w: 152,
      h: 112,
      orientation: 'horizontal',
      kind: 'sluice',
      lingerTimer: 0,
      puzzleId: 'puz_coast_sluice',
      label: 'Tidal Stepping Stones',
    },
  ];

  // Impossible Seals (Yu Van Goh) & Puzzle Gates
  const seals: SealBarrier[] = [
    {
      id: 'seal_east_main',
      x: 3482,
      y: 2305,
      w: 48,
      h: 190,
      kind: 'impossible_lock',
      opened: false,
      hitFlash: 0,
      orientation: 'vertical',
      label: 'Door Without a Lock',
    },
    {
      id: 'seal_east_vault',
      x: 3660,
      y: 1960,
      w: 160,
      h: 42,
      kind: 'impossible_lock',
      opened: false,
      hitFlash: 0,
      orientation: 'horizontal',
      label: 'Lockless Vault Seal',
    },
  ];

  // Waystones (Fast-Travel & Rest)
  const waystones: Waystone[] = [
    { id: 'ws_settlement', name: 'Still Quarter Square', region: 'settlement', x: 2255, y: 2275, discovered: true },
    { id: 'ws_desert', name: 'Silt Oasis', region: 'desert', x: 1320, y: 2305, discovered: false },
    { id: 'ws_rainforest', name: 'Canopy Ford', region: 'rainforest', x: 2515, y: 1340, discovered: false },
    { id: 'ws_fractured', name: 'Split Mesa Pass', region: 'fractured', x: 3660, y: 2285, discovered: false },
    { id: 'ws_coast', name: 'Tideglass Pier', region: 'coast', x: 2530, y: 3425, discovered: false },
  ];

  // 10 Discoverable Landmarks across all 5 regions
  const landmarks: Landmark[] = [
    { id: 'lm_marker', name: 'The Wrong-Shadow Marker', region: 'settlement', x: 2400, y: 2400, radius: 180, discovered: true, xp: 20, note: 'Central plaza stone whose shadow leans toward the sun.' },
    { id: 'lm_old_lane', name: 'Vacated North Lane', region: 'settlement', x: 2110, y: 2140, radius: 170, discovered: false, xp: 30, note: 'Recently left houses resting over much older masonry.' },
    { id: 'lm_oasis', name: 'Ash-Silt Oasis', region: 'desert', x: 1120, y: 2180, radius: 220, discovered: false, xp: 35, note: 'Fresh water and palms encircled by drifting echoes.' },
    { id: 'lm_monument', name: 'Buried Stepped Monument', region: 'desert', x: 960, y: 1820, radius: 210, discovered: false, xp: 40, note: 'Half-sunken sandstone terrace hiding a lower chamber.' },
    { id: 'lm_waterfall', name: 'Jade Falls Basin', region: 'rainforest', x: 2740, y: 980, radius: 220, discovered: false, xp: 40, note: 'Roaring canopy waterfall feeding overgrown ruins.' },
    { id: 'lm_deep_cave', name: 'Root-Bound Grotto', region: 'rainforest', x: 1620, y: 960, radius: 200, discovered: false, xp: 45, note: 'Dark unexplored rainforest pocket sheltering a mossy cave.' },
    { id: 'lm_lockless', name: 'The Lockless Threshold', region: 'fractured', x: 3440, y: 2400, radius: 210, discovered: false, xp: 35, note: 'An impossible barrier dividing the split cliffs.' },
    { id: 'lm_suspended', name: 'Suspended Terrace', region: 'fractured', x: 4080, y: 2380, radius: 220, discovered: false, xp: 45, note: 'Disconnected rock slabs hovering silently beside the mesa.' },
    { id: 'lm_docks', name: 'Tideglass Harbor', region: 'coast', x: 2400, y: 4040, radius: 230, discovered: false, xp: 35, note: 'Quiet wooden piers, moored boats, and a weathered beacon.' },
    { id: 'lm_confluence', name: 'The Confluence Passage', region: 'coast', x: 3520, y: 3680, radius: 220, discovered: false, xp: 50, note: 'Where four disparate landscapes intersect at an open seam.' },
    // Added unusual landmarks. Names/notes are [PROPOSAL] exploration dressing, not approved canon.
    { id: 'lm_underlane', name: 'The Under-Lane', region: 'settlement', x: 2185, y: 2010, radius: 150, discovered: false, xp: 45, note: '[Proposal] A cellar older than the lane built over it. Visible only as a seam where the evening shadow crosses plaster.' },
    { id: 'lm_listening', name: 'The Listening Stones', region: 'rainforest', x: 2035, y: 1418, radius: 210, discovered: false, xp: 55, note: '[Proposal] Three leaning stones around a dry cenote, each carved with a listening ear.' },
    { id: 'lm_observatory', name: 'The Sunken Observatory', region: 'rainforest', x: 1980, y: 1330, radius: 190, discovered: false, xp: 70, note: '[Proposal] A root-covered research station whose instruments face the canopy, not the sky. Hidden until its stones are aligned.' },
    { id: 'lm_paired', name: 'The Paired Mirrors', region: 'fractured', x: 4160, y: 2860, radius: 200, discovered: false, xp: 55, note: '[Proposal] A three-way mirror array with only two linked plates and no visible linkage.' },
    { id: 'lm_reeds', name: 'The Reed-Hidden Causeway', region: 'coast', x: 1500, y: 3755, radius: 170, discovered: false, xp: 45, note: '[Proposal] A dry stone passage through the marsh, screened by reeds taller than the wind can account for.' },
  ];

  // Environmental Puzzles (3 non-combat interactive puzzles!)
  const puzzles: PuzzleNode[] = [
    // Puzzle 1: Settlement Sundial Stones (match all 3 to state 2 = aligned with the inward ring)
    { id: 'pn_sun_1', puzzleId: 'puz_settlement_sun', name: 'West Dial Stone', region: 'settlement', x: 2210, y: 2495, state: 1, maxStates: 3, targetState: 2, kind: 'sundial_stone' },
    { id: 'pn_sun_2', puzzleId: 'puz_settlement_sun', name: 'East Dial Stone', region: 'settlement', x: 2590, y: 2495, state: 0, maxStates: 3, targetState: 2, kind: 'sundial_stone' },
    { id: 'pn_sun_3', puzzleId: 'puz_settlement_sun', name: 'North Dial Stone', region: 'settlement', x: 2400, y: 2210, state: 1, maxStates: 3, targetState: 2, kind: 'sundial_stone' },
    // Puzzle 2: Desert Underground Chamber Sun Mirrors (both to state 1 = facing the stairs)
    { id: 'pn_mir_1', puzzleId: 'puz_desert_chamber', name: 'West Sun Mirror', region: 'desert', x: 845, y: 1850, state: 0, maxStates: 2, targetState: 1, kind: 'sun_mirror' },
    { id: 'pn_mir_2', puzzleId: 'puz_desert_chamber', name: 'East Sun Mirror', region: 'desert', x: 1075, y: 1850, state: 0, maxStates: 2, targetState: 1, kind: 'sun_mirror' },
    // Puzzle 3: Coastal Sluice Wheel (1 turn opens the tidal stepping stones!)
    { id: 'pn_sluice', puzzleId: 'puz_coast_sluice', name: 'Brass Sluice Wheel', region: 'coast', x: 1995, y: 3885, state: 0, maxStates: 2, targetState: 1, kind: 'sluice_wheel' },
    // [PROPOSAL] Puzzle 4: ordered Listening Stones — a wrong order re-silences the whole cenote.
    { id: 'pn_listen_1', puzzleId: 'puz_echo_stones', name: 'Stone of First Hearing', region: 'rainforest', x: 1940, y: 1435, state: 0, maxStates: 2, targetState: 1, sequenceOrder: 1, kind: 'echo_stone' },
    { id: 'pn_listen_2', puzzleId: 'puz_echo_stones', name: 'Stone That Waits', region: 'rainforest', x: 2035, y: 1400, state: 0, maxStates: 2, targetState: 1, sequenceOrder: 2, kind: 'echo_stone' },
    { id: 'pn_listen_3', puzzleId: 'puz_echo_stones', name: 'Stone That Already Heard', region: 'rainforest', x: 2125, y: 1438, state: 0, maxStates: 2, targetState: 1, sequenceOrder: 3, kind: 'echo_stone' },
    // [PROPOSAL] Puzzle 5: linked Paired Mirrors — turning one also turns its partner, so order matters.
    { id: 'pn_mirror_a', puzzleId: 'puz_mirror_pair', name: 'Left Mirror', region: 'fractured', x: 4120, y: 2800, state: 0, maxStates: 2, targetState: 1, linkedNodeId: 'pn_mirror_b', kind: 'mirror_pair' },
    { id: 'pn_mirror_b', puzzleId: 'puz_mirror_pair', name: 'Linked Mirror', region: 'fractured', x: 4215, y: 2830, state: 0, maxStates: 2, targetState: 1, linkedNodeId: 'pn_mirror_a', kind: 'mirror_pair' },
    { id: 'pn_mirror_c', puzzleId: 'puz_mirror_pair', name: 'Remembering Mirror', region: 'fractured', x: 4160, y: 2900, state: 0, maxStates: 2, targetState: 1, kind: 'mirror_pair' },
  ];

  // Historical Records / Lore Tablets in the world
  const getLore = (id: string) => LORE_CATALOG.find((l) => l.id === id)!;
  const records: LoreRecord[] = [
    { ...getLore('rec_plaza_disturbance'), x: 2495, y: 2270, discovered: false, revealed: true },
    { ...getLore('rec_coast_ledger'), x: 2275, y: 3430, discovered: false, revealed: true },
    { ...getLore('rec_desert_stele'), x: 1295, y: 2530, discovered: false, revealed: true },
    { ...getLore('rec_rainforest_ruin'), x: 2130, y: 1240, discovered: false, hiddenForVivian: true, revealed: false },
    { ...getLore('rec_fractured_vault'), x: 3320, y: 2515, discovered: false, revealed: true },
    { ...getLore('rec_system_fragment'), x: 3740, y: 1790, discovered: false, revealed: true },
    // [PROPOSAL] Gated discovery records. These are not announced on the map.
    { ...getLore('rec_listening_stones'), x: 2190, y: 1470, discovered: false, revealed: true },
    { ...getLore('rec_cipher_wall'), x: 3345, y: 2705, discovered: false, revealed: true },
    { ...getLore('rec_paired_mirrors'), x: 4250, y: 2890, discovered: false, revealed: true },
  ];

  // Hidden Treasures & Character-Bound Equipment Caches
  const treasures: TreasureCache[] = [
    { id: 'tr_settle_1', name: 'Traveller’s Satchel', region: 'settlement', x: 2780, y: 2190, shards: 30, xp: 40, collected: false, revealed: true, grantSharedItem: { id: 'item_tonic', quantity: 1 } },
    { id: 'tr_settle_puz', name: 'Sundial Cache', region: 'settlement', x: 2400, y: 2630, shards: 45, xp: 60, collected: false, revealed: false, grantEquipmentId: 'eq_jon_blade' },
    { id: 'tr_desert_1', name: 'Caravan Coffer', region: 'desert', x: 760, y: 2760, shards: 42, xp: 55, collected: false, revealed: true, grantEquipmentId: 'eq_jon_coat_heavy' },
    { id: 'tr_desert_2', name: 'Oasis Jar', region: 'desert', x: 1085, y: 2275, shards: 30, xp: 45, collected: false, revealed: true, grantSharedItem: { id: 'item_tonic', quantity: 1 } },
    { id: 'tr_rf_cave', name: 'Grotto Reliquary', region: 'rainforest', x: 1620, y: 995, shards: 55, xp: 75, collected: false, revealed: true, grantEquipmentId: 'eq_viv_lens' },
    { id: 'tr_rf_falls', name: 'Mossy Survey Case', region: 'rainforest', x: 2770, y: 1065, shards: 42, xp: 60, collected: false, hiddenForVivian: true, revealed: false, grantSharedItem: { id: 'item_resonance_dust', quantity: 2 } },
    { id: 'tr_fr_vault', name: 'Unmarked Lockbox', region: 'fractured', x: 3740, y: 1855, shards: 60, xp: 80, collected: false, revealed: true, grantEquipmentId: 'eq_yu_ring' },
    { id: 'tr_fr_south', name: 'Slate Outcrop Pack', region: 'fractured', x: 3860, y: 2760, shards: 40, xp: 55, collected: false, revealed: true, grantSharedItem: { id: 'item_tonic', quantity: 1 } },
    { id: 'tr_coast_dock', name: 'Harbor Chest', region: 'coast', x: 2620, y: 4070, shards: 45, xp: 65, collected: false, revealed: true, grantEquipmentId: 'eq_viv_compass_rod' },
    { id: 'tr_coast_west', name: 'Marsh Cache', region: 'coast', x: 1615, y: 3840, shards: 50, xp: 70, collected: false, hiddenForVivian: true, revealed: false, grantSharedItem: { id: 'item_resonance_dust', quantity: 2 } },
  ];

  // Underground / Hidden Sub-Chambers
  const chambers: SubChamber[] = [
    {
      id: 'chamber_desert',
      name: 'Underground Desert Chamber',
      region: 'desert',
      entryX: 960,
      entryY: 1745,
      exitX: 960,
      exitY: 1835,
      requiresPuzzle: 'puz_desert_chamber',
      discovered: false,
      loreId: 'rec_desert_chamber',
      treasureId: 'item_desert_seal',
      description: 'Carved sandstone steps descending into a silent chamber of twenty-three empty alcoves.',
    },
    {
      id: 'chamber_coast',
      name: 'Sunken Tidal Cistern',
      region: 'coast',
      entryX: 1650,
      entryY: 3940,
      exitX: 1715,
      exitY: 3940,
      requiresPuzzle: 'puz_coast_sluice',
      discovered: false,
      loreId: 'rec_cistern_tablet',
      treasureId: 'item_tide_token',
      description: 'A recessed underground water channel where footsteps echo slightly ahead of movement.',
    },
    {
      // [PROPOSAL] Hidden research facility. Gated by the ordered Listening Stones puzzle.
      id: 'chamber_observatory',
      name: 'The Sunken Observatory',
      region: 'rainforest',
      entryX: 1980,
      entryY: 1330,
      exitX: 1980,
      exitY: 1268,
      requiresPuzzle: 'puz_echo_stones',
      discovered: false,
      loreId: 'rec_observatory_ledger',
      treasureId: 'eq_viv_orrery',
      description: 'A root-covered research station beneath the cenote. Instruments hang aimed at the canopy.',
      kind: 'facility',
      isProposal: true,
    },
  ];

  // [PROPOSAL] Concealed passages. Never marked on the map before discovery; several
  // need the correct lens or a prior observation rather than a quest marker.
  const secrets: SecretPassage[] = [
    {
      id: 'secret_shadow_wall',
      name: 'The Under-Lane',
      region: 'settlement',
      x: 2185,
      y: 2010,
      revealMode: 'tessa_shadow',
      revealRadius: 120,
      requiresFlag: 'clueEasel',
      loreId: 'rec_shadow_canvas',
      description: 'The seam opens onto cellar stairs older than the lane above.',
      hint: 'The lane shadow crosses the plaster here. The easel painting showed a door that does not exist—except at this angle.',
      rewardShards: 55,
      rewardXp: 80,
      rewardItemId: 'item_notebook_page',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      id: 'secret_waterfall_grotto',
      name: 'Behind the Jade Falls',
      region: 'rainforest',
      x: 2790,
      y: 1045,
      revealMode: 'observation',
      revealRadius: 95,
      loreId: 'rec_rainforest_ruin',
      description: 'A dry ledge between falling water and wet stone, with a stacked stone seat.',
      hint: 'The spray does not reach the rock directly behind the falls.',
      rewardShards: 45,
      rewardXp: 70,
      rewardItemId: 'item_resonance_dust',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      id: 'secret_tide_recess',
      name: 'The Unresolved Harbor',
      region: 'coast',
      x: 3180,
      y: 4100,
      revealMode: 'vivian_sight',
      revealRadius: 140,
      loreId: 'rec_coast_ledger',
      description: 'A shallow recess in wet stone, holding a dry tin box and an unfinished tide chart.',
      hint: 'Vivian’s sight forks on the wet stone: sealed wall in one branch, shallow recess in the other.',
      rewardShards: 60,
      rewardXp: 85,
      rewardEquipmentId: 'eq_viv_orrery',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      id: 'secret_mesa_fissure',
      name: 'The Seam That Isn’t',
      region: 'fractured',
      x: 3255,
      y: 2790,
      revealMode: 'yu_absence',
      revealRadius: 130,
      loreId: 'rec_fractured_vault',
      description: 'A hairline fracture with no depth; beyond it, a dry survey nook and an empty brass frame.',
      hint: 'The fracture refuses measurement. Standing near it, the seam stops insisting that it is closed.',
      rewardShards: 65,
      rewardXp: 95,
      rewardEquipmentId: 'eq_yu_threshold',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      id: 'secret_reed_path',
      name: 'Reed-Hidden Causeway',
      region: 'coast',
      x: 1500,
      y: 3755,
      revealMode: 'observation',
      revealRadius: 90,
      loreId: 'rec_cistern_tablet',
      description: 'A dry stone causeway through the marsh, screened by unreasonable reeds.',
      hint: 'The reeds stand taller than the wind allows.',
      rewardShards: 40,
      rewardXp: 65,
      rewardItemId: 'item_tonic',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      // [PROPOSAL] Hidden location opened by the temple record chain. Mira's reading names the count.
      id: 'secret_sun_stair',
      name: 'The Stair Cut at Noon',
      region: 'desert',
      x: 1080,
      y: 2010,
      revealMode: 'observation',
      revealRadius: 96,
      requiresFlag: 'chainTempleRead',
      loreId: 'rec_sun_stair',
      description: 'A stair cut into the dune rock, wide enough for one person, going down into cool air.',
      hint: 'Twenty-three paces west of the court, where the shadow is shortest: the sand here sits lower than it should.',
      rewardShards: 55,
      rewardXp: 85,
      rewardItemId: 'item_resonance_dust',
      discovered: false,
      opened: false,
      isProposal: true,
    },
    {
      // [PROPOSAL] Hidden quest seed. Found by walking the north lane, never marked first.
      id: 'secret_warm_door',
      name: 'The Warm Stone',
      region: 'settlement',
      x: 2085,
      y: 2260,
      revealMode: 'observation',
      revealRadius: 74,
      loreId: 'rec_warm_door',
      description: 'One plastered wall in the north lane is warm, with no hearth behind it.',
      hint: 'This wall keeps a heat that the hour and the weather do not explain.',
      rewardShards: 25,
      rewardXp: 40,
      discovered: false,
      opened: false,
      isProposal: true,
    },
  ];

  // Environmental Storytelling Clue Spots (non-combat discovery!)
  const clues: ClueSpot[] = [
    {
      id: 'clue_easel',
      label: 'Inspect Abandoned Easel',
      dialogueId: 'clue_easel',
      region: 'settlement',
      x: 2565,
      y: 2330,
      flagKey: 'clueEasel',
      color: '#c97b63',
    },
    {
      id: 'clue_page',
      label: 'Inspect Torn Page',
      dialogueId: 'clue_page',
      region: 'settlement',
      x: 2295,
      y: 2545,
      flagKey: 'cluePage',
      color: '#8d9cb0',
    },
    {
      id: 'clue_jon_table',
      label: 'Examine Dining Table',
      dialogueId: 'clue_jon_table',
      region: 'settlement',
      x: 2110,
      y: 2180,
      flagKey: 'jonEchoDone',
      color: '#e07a68',
    },
  ];

  // In-World NPCs & Original PARADOX Character Encounters
  const npcs: NPCEntity[] = [
    {
      id: 'npc_orin',
      name: 'Orin',
      title: 'Settlement Caretaker',
      region: 'settlement',
      x: 2290,
      y: 2395,
      portrait: 'orin',
      dialogueId: 'npc_orin',
      talkedCount: 0,
      facing: 0.4,
      coatColor: '#5c5346',
      accentColor: '#d9c69e',
    },
    {
      id: 'npc_maren',
      name: 'Maren',
      title: 'Surveyor',
      region: 'settlement',
      x: 2525,
      y: 2450,
      portrait: 'maren',
      dialogueId: 'npc_maren',
      talkedCount: 0,
      facing: 2.5,
      coatColor: '#3f6359',
      accentColor: '#b9ded1',
    },
    {
      id: 'npc_vivian',
      name: 'Vivian Smith',
      title: 'The Auroral Witness',
      region: 'coast',
      x: 2400,
      y: 3420,
      portrait: 'vivian',
      characterId: 'vivian',
      dialogueId: 'npc_vivian',
      talkedCount: 0,
      facing: 1.5,
      hiddenWhenUnlocked: 'vivian',
      coatColor: '#1c1d24',
      accentColor: '#6ad9cf',
    },
    {
      id: 'npc_yu',
      name: 'Yu Van Goh',
      title: 'The One Who Holds Nothing',
      region: 'fractured',
      x: 3340,
      y: 2340,
      portrait: 'yu',
      characterId: 'yu',
      dialogueId: 'npc_yu',
      talkedCount: 0,
      facing: 0,
      hiddenWhenUnlocked: 'yu',
      coatColor: '#ecebe4',
      accentColor: '#d8d6cf',
    },
    {
      id: 'npc_karim',
      name: 'Karim',
      title: 'The Child of Echo',
      region: 'desert',
      x: 1210,
      y: 2235,
      portrait: 'karim',
      characterId: 'karim',
      dialogueId: 'npc_karim',
      talkedCount: 0,
      facing: 0.9,
      coatColor: '#a87d42',
      accentColor: '#e0b263',
      isEcho: true,
    },
    {
      id: 'npc_dax',
      name: 'Dax',
      title: 'Harbor Guard',
      region: 'coast',
      x: 2295,
      y: 3865,
      portrait: 'dax',
      dialogueId: 'npc_dax',
      talkedCount: 0,
      facing: -0.7,
      coatColor: '#4c5863',
      accentColor: '#d4c39e',
    },
    {
      id: 'npc_sable',
      name: 'Sable',
      title: 'Settlement Provisioner',
      region: 'settlement',
      x: 2458,
      y: 2318,
      portrait: 'orin',
      dialogueId: 'npc_sable',
      talkedCount: 0,
      facing: 1.1,
      coatColor: '#6b5a3e',
      accentColor: '#e0c285',
    },
    {
      id: 'npc_tessa',
      name: 'Tessa Gibbins',
      title: 'The Shadow Reader',
      region: 'settlement',
      x: 2340,
      y: 2585,
      portrait: 'tessa',
      characterId: 'tessa',
      dialogueId: 'npc_tessa',
      talkedCount: 0,
      facing: 0.2,
      coatColor: '#2f3a44',
      accentColor: '#e6dcc8',
    },
    {
      id: 'npc_julian',
      name: 'Julian Rogers',
      title: 'The Notebook Witness',
      region: 'coast',
      x: 2010,
      y: 3600,
      portrait: 'julian',
      characterId: 'julian',
      dialogueId: 'npc_julian',
      talkedCount: 0,
      facing: -0.3,
      coatColor: '#2a323e',
      accentColor: '#7689a1',
    },
    {
      id: 'npc_milo',
      name: 'Milo',
      title: 'The Fragment Keeper',
      region: 'rainforest',
      x: 2320,
      y: 1420,
      portrait: 'milo',
      characterId: 'milo',
      dialogueId: 'npc_milo',
      talkedCount: 0,
      facing: 2.0,
      coatColor: '#e9e8e2',
      accentColor: '#74cfff',
    },
  ];

  // Non-playable inhabitants (population system) in all five regions.
  // Clone the population so runtime state (positions, event moves) never leaks between worlds.
  npcs.push(
    ...STILL_QUARTER_POPULATION.map((n) => ({
      ...n,
      look: n.look ? { ...n.look } : undefined,
      hiddenAt: n.hiddenAt ? [...n.hiddenAt] : undefined,
      eventMove: n.eventMove ? { ...n.eventMove } : undefined,
      schedule: n.schedule
        ? (Object.fromEntries(Object.entries(n.schedule).map(([phase, stop]) => [phase, stop ? { ...stop } : stop])) as typeof n.schedule)
        : undefined,
    }))
  );

  // 3 Regional Anomaly Disturbances (guarded by distinct Elites — NO invented ultimate final villain)
  const sites: AnomalySite[] = [
    {
      id: 'site_desert',
      name: 'Buried Meridian Rift',
      region: 'desert',
      x: 640,
      y: 2400,
      stabilized: false,
      active: false,
      eliteName: 'Sand-Bound Warden',
      eliteKind: 'elite_desert',
      color: '#e0b263',
      rewardShards: 85,
      rewardXp: 140,
      loreIdOnClear: 'rec_desert_stele',
    },
    {
      id: 'site_rainforest',
      name: 'Overgrown Fault',
      region: 'rainforest',
      x: 2400,
      y: 740,
      stabilized: false,
      active: false,
      eliteName: 'Ancient Rootmother',
      eliteKind: 'elite_rainforest',
      color: '#6ad9a8',
      rewardShards: 85,
      rewardXp: 140,
      loreIdOnClear: 'rec_rainforest_ruin',
    },
    {
      id: 'site_fractured',
      name: 'Suspended Seam',
      region: 'fractured',
      x: 4160,
      y: 2400,
      stabilized: false,
      active: false,
      eliteName: 'Fracture Arbiter',
      eliteKind: 'elite_fractured',
      color: '#d8d6cf',
      rewardShards: 95,
      rewardXp: 155,
      loreIdOnClear: 'rec_system_fragment',
    },
  ];

  // Open-world encounters showcasing the 4 enemy categories (Vectors, Hunters, Corrupted Creatures, Elites)
  const enemies: EnemyEntity[] = [
    // Desert (safe distance from Karim at 1210, 2235)
    createEnemy('en_d1', 'vector_drone', 'desert', 1760, 2480),
    createEnemy('en_d2', 'vector_drone', 'desert', 1730, 2340),
    createEnemy('en_d3', 'sand_burrower', 'desert', 860, 2460),
    createEnemy('en_d4', 'dune_stalker', 'desert', 810, 2280),
    createEnemy('en_d5', 'ash_sentinel', 'desert', 820, 2720),

    // Rainforest
    createEnemy('en_r1', 'vector_drone', 'rainforest', 2310, 1790),
    createEnemy('en_r2', 'vector_drone', 'rainforest', 2480, 1760),
    createEnemy('en_r3', 'thornback', 'rainforest', 2280, 1120),
    createEnemy('en_r4', 'root_crawler', 'rainforest', 1860, 1110),
    createEnemy('en_r5', 'moss_guardian', 'rainforest', 2690, 1160),

    // Fractured (safe distance from Yu at 3340, 2340)
    createEnemy('en_f1', 'vector_drone', 'fractured', 2980, 2490),
    createEnemy('en_f2', 'hunter_stalker', 'fractured', 3780, 2460),
    createEnemy('en_f3', 'corrupted_beast', 'fractured', 3870, 2270),
    createEnemy('en_f4', 'vector_drone', 'fractured', 3850, 2690),
    createEnemy('en_f5', 'hunter_stalker', 'fractured', 3740, 2090),

    // Coastal & Wetlands (safe distance from Vivian at 2400, 3420 and Dax at 2295, 3865)
    createEnemy('en_c1', 'vector_drone', 'coast', 2480, 2970),
    createEnemy('en_c2', 'vector_drone', 'coast', 2330, 2995),
    createEnemy('en_c3', 'hunter_stalker', 'coast', 2820, 3820),
    createEnemy('en_c4', 'corrupted_beast', 'coast', 3090, 3720),
  ];

  const fog = new Uint8Array(FOG_RES * FOG_RES);

  const world: WorldData = {
    roads,
    water,
    bridges,
    seals,
    loadedChunks: new Map(),
    activeProps: [],
    activeGrass: [],
    activeWildlife: [],
    propGrid: new Map(),
    waystones,
    landmarks,
    puzzles,
    solvedPuzzles: new Set(),
    records,
    treasures,
    chambers,
    clues,
    secrets,
    puzzleProgress: {},
    npcs,
    sites,
    enemies,
    confluence: { x: 3520, y: 3680, radius: 55 },
    fog,
  };

  // Load initial regions around the player spawn & clear starting fog
  updateLoadedRegions(world, 2400, 2500, 820);
  revealFogAt(world, 2400, 2450, 420);
  return world;
}

/** Generate a single modular region chunk on demand (unloaded when player travels far away). */
function generateRegionChunk(world: WorldData, region: RegionId): RegionChunk {
  const rand = seededRandom(REGION_SEEDS[region]);
  const props: WorldProp[] = [];
  const grass: GrassTuft[] = [];
  const wildlife: WildlifeEntity[] = [];
  let idx = 0;

  const add = (
    kind: PropKind,
    x: number,
    y: number,
    radius: number,
    scale = 1,
    solid = true,
    uncannyShadow = false,
    floorOnly = false
  ) => {
    props.push({
      id: `${region}_p_${idx++}`,
      kind,
      x,
      y,
      radius,
      scale,
      region,
      solid,
      seed: rand(),
      uncannyShadow,
      floorOnly,
    });
  };

  // Hand-authored landmarks & environmental storytelling per region
  if (region === 'settlement') {
    // Recently abandoned houses + older ruined foundations
    add('house_abandoned', 2020, 2060, 42, 1.0, true, false);
    add('house_abandoned', 2740, 2050, 42, 1.0, true, true); // uncanny reversed shadow!
    add('house_ruined', 2020, 2670, 38, 1.0, true, false);
    add('house_ruined', 2770, 2650, 38, 0.95, true, false);
    add('arch_unfinished', 2400, 1980, 18, 1.05, false, true);
    add('table_abandoned', 2110, 2145, 16, 1.0, true, false);
    add('easel_clue', 2588, 2310, 12, 1.0, true, false);
    // [PROPOSAL] Under-Lane dressing: a ruined foundation old enough to predate the lane.
    add('house_ruined', 2240, 1955, 38, 0.92, true);
    add('lowpoly_rock', 2118, 1938, 15, 0.85, true);
    add('out_of_place_clock', 2690, 2330, 14, 1.0, true, true);
    add('strange_symbol', 2400, 2400, 0, 1.6, false, false, true);
    // Hand-placed lane trees & worn stones framing the vacated north lane (proposal dressing)
    add('tree_birch', 2225, 2055, 18, 1.08, true);
    add('tree_birch', 2585, 2665, 18, 1.02, true);
    add('lowpoly_rock', 2055, 2485, 16, 1.0, true);
    add('lowpoly_rock', 2740, 2265, 16, 0.9, true);
    // Iron lamps along plaza edges (kept well clear of NPCs/clues!)
    for (const [lx, ly] of [
      [2190, 2340],
      [2625, 2410],
      [2325, 2070],
      [2475, 2070],
      [2315, 2720],
      [2485, 2720],
    ]) {
      add('lamp_iron', lx, ly, 9, 1.0, true);
    }
  } else if (region === 'desert') {
    // Original Egyptian-inspired desert monuments, buried houses, oasis palms & underground chamber
    add('sand_monument', 960, 1650, 52, 1.15, true, true);
    add('chamber_entrance', 960, 1745, 0, 1.0, false, false, true);
    add('buried_house', 1295, 1980, 38, 1.0, true);
    add('buried_house', 790, 2120, 38, 0.95, true);
    add('buried_house', 1140, 2680, 38, 1.0, true);
    // Oasis palms
    for (const [px, py] of [
      [990, 2080],
      [1040, 2030],
      [1235, 2085],
      [1005, 2220],
    ]) {
      add('oasis_palm', px, py, 16, 1.0 + rand() * 0.2, true);
    }
    // Weathered colonnade around the western disturbance
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.45;
      if (Math.cos(a) > 0.72) continue;
      add('buried_pillar', 640 + Math.cos(a) * 205, 2400 + Math.sin(a) * 205, 16, 1.1, true, i % 2 === 0);
    }
    add('dune_ridge', 720, 1980, 0, 1.4, false, false, true);
    add('dune_ridge', 1020, 2860, 0, 1.5, false, false, true);
    // Eroded framing stones around the buried monument approach (proposal dressing)
    add('mesa_rock', 695, 2175, 24, 1.05, true);
    add('dune_ridge', 1175, 1635, 0, 1.25, false, false, true);
    add('buried_pillar', 838, 1628, 15, 0.95, true, true);
  } else if (region === 'rainforest') {
    // Amazon-inspired waterfall cliff, cave mouth, overgrown ruins & thick roots
    add('waterfall_cliff', 2775, 760, 48, 1.2, true);
    add('cave_mouth', 1585, 920, 34, 1.15, true);
    // [PROPOSAL] Listening Stones cenote: leaning carved stones and the Observatory's root-covered entry.
    add('cave_mouth', 1900, 1250, 34, 0.95, true);
    add('buried_pillar', 1888, 1396, 15, 1.0, true);
    add('buried_pillar', 2118, 1352, 15, 0.95, true);
    add('lowpoly_rock', 2258, 1390, 16, 0.9, true);
    add('moss_ruin', 1838, 1452, 24, 0.85, true);
    add('moss_ruin', 2080, 1130, 30, 1.05, true);
    add('moss_ruin', 2610, 1180, 28, 1.0, true);
    add('moss_ruin', 2220, 610, 28, 1.05, true);
    add('moss_ruin', 2580, 610, 28, 1.05, true);
    add('unusual_flora', 1730, 960, 12, 1.1, false);
    add('unusual_flora', 2225, 1265, 12, 1.0, false);
    add('thick_roots', 2380, 1260, 0, 1.2, false, false, true);
    add('thick_roots', 1840, 1020, 0, 1.1, false, false, true);
    // Layered understory framing the waterfall approach and deep grotto path (proposal dressing)
    add('fern_cluster', 2660, 925, 0, 1.15, false);
    add('fern_cluster', 1745, 905, 0, 1.1, false);
    add('kapok_tree', 1910, 765, 22, 1.12, true);
    add('thick_roots', 2055, 1330, 0, 1.05, false, false, true);
  } else if (region === 'fractured') {
    // Controlled fractured geometry: floating islands, tilted basalt, inverted obelisk, broken stairs
    add('floating_isle', 3505, 1940, 0, 1.15, false, false, true);
    add('floating_isle', 3505, 2780, 0, 1.2, false, false, true);
    add('floating_isle', 4150, 1900, 0, 1.3, false, false, true);
    add('broken_stair', 3295, 2240, 20, 1.05, true, true);
    add('inverted_obelisk', 3990, 2230, 18, 1.15, true, true);
    add('inverted_obelisk', 4320, 2230, 18, 1.15, true, true);
    add('inverted_obelisk', 4160, 2610, 18, 1.1, true, true);
    add('suspended_block', 3640, 2110, 0, 1.0, false);
    add('suspended_block', 3980, 2560, 0, 1.15, false);
    add('suspended_block', 3915, 2055, 0, 0.95, false);
    add('floating_isle', 4360, 2665, 0, 1.15, false, false, true);
    // [PROPOSAL] Cipher marker & Paired Mirrors framing (no new named lore beyond the survey record).
    add('tilted_basalt', 3270, 2730, 28, 1.0, true);
    add('suspended_block', 3410, 2680, 0, 0.95, false);
    add('inverted_obelisk', 4100, 2925, 18, 1.05, true, true);
    add('suspended_block', 4250, 2750, 0, 1.0, false);
    add('broken_stair', 4085, 2810, 20, 0.9, true);
    // Flanking walls around northern lockless vault
    add('tilted_basalt', 3625, 1945, 28, 1.05, true);
    add('tilted_basalt', 3855, 1945, 28, 1.05, true);
    add('tilted_basalt', 3625, 1815, 28, 1.05, true);
    add('tilted_basalt', 3855, 1815, 28, 1.05, true);
    add('tilted_basalt', 3740, 1690, 34, 1.2, true);
  } else if (region === 'coast') {
    // Coastal settlement, docks, moored boats, lighthouse ruin, sunken cistern & confluence archway
    add('coastal_house', 2160, 4050, 40, 1.0, true);
    add('coastal_house', 2740, 3980, 40, 0.95, true);
    add('lighthouse_ruin', 2920, 4120, 32, 1.15, true, true);
    add('wooden_dock', 2400, 4215, 0, 1.25, false, false, true);
    add('wooden_dock', 2680, 4215, 0, 1.0, false, false, true);
    add('moored_boat', 2495, 4305, 0, 1.05, false, false, true);
    add('moored_boat', 2260, 4325, 0, 0.95, false, false, true);
    add('cistern_entrance', 1650, 3940, 0, 1.0, false, false, true);
    add('strange_symbol', 3520, 3680, 0, 1.8, false, false, true);
    // [PROPOSAL] Reed-hidden causeway & unresolved-harbor recess dressing.
    add('wetland_reeds', 1450, 3720, 0, 1.15, false);
    add('wetland_reeds', 1552, 3718, 0, 1.05, false);
    add('lowpoly_rock', 1565, 3790, 17, 0.95, true);
    add('lowpoly_rock', 3120, 4160, 17, 1.0, true);
    add('wetland_reeds', 3250, 4050, 0, 1.1, false);
    // Wetland fringe dressing along the channel and harbor approach (proposal dressing)
    add('wetland_reeds', 2195, 3745, 0, 1.1, false);
    add('lowpoly_rock', 2805, 4205, 17, 1.0, true);
    add('tree_birch', 2045, 4110, 17, 0.95, true);
    add('lamp_iron', 2315, 4050, 9, 1.0, true);
    add('lamp_iron', 2485, 4050, 9, 1.0, true);
  }

  const isClear = (x: number, y: number, pad: number): boolean => {
    if (x < 240 || x > WORLD_SIZE - 240 || y < 240 || y > WORLD_SIZE - 240) return false;
    if (getRegionAt(x, y) !== region) return false;
    if (Math.hypot(x - 2400, y - 2400) < 340) return false;
    if (Math.hypot(x - world.confluence.x, y - world.confluence.y) < 190) return false;
    for (const s of world.sites) if (Math.hypot(x - s.x, y - s.y) < 280) return false;
    for (const n of world.npcs) if (Math.hypot(x - n.x, y - n.y) < 105) return false;
    for (const ws of world.waystones) if (Math.hypot(x - ws.x, y - ws.y) < 110) return false;
    for (const p of world.puzzles) if (Math.hypot(x - p.x, y - p.y) < 95) return false;
    for (const rec of world.records) if (Math.hypot(x - rec.x, y - rec.y) < 95) return false;
    for (const tr of world.treasures) if (Math.hypot(x - tr.x, y - tr.y) < 95) return false;
    for (const ch of world.chambers) if (Math.hypot(x - ch.entryX, y - ch.entryY) < 120) return false;
    for (const cl of world.clues) if (Math.hypot(x - cl.x, y - cl.y) < 95) return false;
    for (const sec of world.secrets) if (Math.hypot(x - sec.x, y - sec.y) < 105) return false;
    for (const en of world.enemies) if (Math.hypot(x - en.homeX, y - en.homeY) < 90) return false;
    for (const b of world.bridges) {
      if (x > b.x - 65 && x < b.x + b.w + 65 && y > b.y - 65 && y < b.y + b.h + 65) return false;
    }
    for (const sl of world.seals) {
      if (x > sl.x - 85 && x < sl.x + sl.w + 85 && y > sl.y - 85 && y < sl.y + sl.h + 85) return false;
    }
    if (pointNearRoad(x, y, world.roads, pad)) return false;
    if (pointInWater(x, y, world.water, pad)) return false;
    for (const pr of props) {
      if (pr.solid && Math.hypot(x - pr.x, y - pr.y) < pr.radius + pad + 24) return false;
    }
    return true;
  };

  const box = REGION_BOXES[region];
  const attempts = region === 'rainforest' ? 145 : region === 'settlement' ? 75 : 95;

  // Hand-authored grove/clearing anchors (proposal dressing on existing geography):
  // most scatter clusters around landmarks & region-transition edges, the rest remains sparse wilderness.
  const clusterCenters: Record<RegionId, Array<[number, number]>> = {
    settlement: [
      [2050, 2350],
      [2750, 2450],
      [2400, 2050],
      [2400, 2750],
      [2140, 2200],
      [2660, 2620],
      [1920, 2400],
      [2880, 2400],
    ],
    desert: [
      [1120, 2180],
      [960, 1820],
      [640, 2400],
      [1295, 1980],
      [760, 2760],
      [1520, 2400],
      [840, 3020],
    ],
    rainforest: [
      [2775, 920],
      [1630, 980],
      [2200, 1150],
      [2400, 1450],
      [1900, 720],
      [2400, 1640],
    ],
    fractured: [
      [3505, 1950],
      [4150, 2380],
      [3740, 1850],
      [3520, 2780],
      [4000, 2850],
      [3210, 2400],
    ],
    coast: [
      [2400, 4050],
      [1650, 3940],
      [2450, 3650],
      [2900, 4100],
      [3100, 3750],
      [2400, 3190],
    ],
  };
  const clusterSpread: Record<RegionId, number> = {
    settlement: 300,
    desert: 500,
    rainforest: 430,
    fractured: 430,
    coast: 470,
  };
  const centers = clusterCenters[region];
  const spread = clusterSpread[region];
  const samplePoint = (): [number, number] => {
    if (centers.length > 0 && rand() < 0.58) {
      const c = centers[Math.floor(rand() * centers.length)];
      const ox = (rand() + rand() - 1) * spread;
      const oy = (rand() + rand() - 1) * spread;
      return [
        Math.max(box.x0, Math.min(box.x1, c[0] + ox)),
        Math.max(box.y0, Math.min(box.y1, c[1] + oy)),
      ];
    }
    return [box.x0 + rand() * (box.x1 - box.x0), box.y0 + rand() * (box.y1 - box.y0)];
  };

  for (let i = 0; i < attempts; i++) {
    const [x, y] = samplePoint();
    const r = rand();
    if (region === 'settlement') {
      if (!isClear(x, y, 40)) continue;
      if (r < 0.65) add('tree_birch', x, y, 18, 0.88 + rand() * 0.38, true);
      else if (r < 0.85) add('lowpoly_rock', x, y, 16, 0.85 + rand() * 0.4, true);
      else add('buried_pillar', x, y, 14, 0.85, true);
    } else if (region === 'desert') {
      if (!isClear(x, y, 44)) continue;
      if (r < 0.45) add('mesa_rock', x, y, 24, 0.9 + rand() * 0.5, true);
      else if (r < 0.72) add('buried_pillar', x, y, 15, 0.85 + rand() * 0.35, true, rand() < 0.2);
      else if (r < 0.86) add('dune_ridge', x, y, 0, 0.9 + rand() * 0.6, false, false, true);
      else add('buried_house', x, y, 36, 0.85, true);
    } else if (region === 'rainforest') {
      if (!isClear(x, y, 42)) continue;
      if (r < 0.58) add('kapok_tree', x, y, 22, 0.92 + rand() * 0.48, true);
      else if (r < 0.78) add('fern_cluster', x, y, 0, 0.9 + rand() * 0.4, false);
      else if (r < 0.9) add('moss_ruin', x, y, 24, 0.85 + rand() * 0.25, true);
      else add('unusual_flora', x, y, 0, 0.95 + rand() * 0.3, false);
    } else if (region === 'fractured') {
      if (!isClear(x, y, 44)) continue;
      if (r < 0.5) add('tilted_basalt', x, y, 22, 0.9 + rand() * 0.45, true, rand() < 0.25);
      else if (r < 0.76) add('lowpoly_rock', x, y, 18, 0.9 + rand() * 0.45, true);
      else if (r < 0.92) add('suspended_block', x, y, 0, 0.85 + rand() * 0.4, false);
      else add('inverted_obelisk', x, y, 16, 0.9, true, true);
    } else {
      if (!isClear(x, y, 38)) continue;
      if (r < 0.48) add('wetland_reeds', x, y, 0, 0.9 + rand() * 0.45, false);
      else if (r < 0.76) add('tree_birch', x, y, 17, 0.85 + rand() * 0.35, true);
      else add('lowpoly_rock', x, y, 17, 0.85 + rand() * 0.4, true);
    }
  }

  // Ground vegetation tufts for this region
  const grassCount = region === 'rainforest' ? 230 : region === 'desert' ? 85 : region === 'fractured' ? 85 : 155;
  for (let i = 0; i < grassCount; i++) {
    const [x, y] = samplePoint();
    if (getRegionAt(x, y) !== region) continue;
    if (Math.hypot(x - 2400, y - 2400) < 220) continue;
    if (pointNearRoad(x, y, world.roads, 4)) continue;
    if (pointInWater(x, y, world.water, 8)) continue;
    grass.push({
      x,
      y,
      scale: 0.72 + rand() * 0.68,
      seed: rand() * Math.PI * 2,
      region,
      accent: rand() < 0.22,
    });
  }

  // Ambient regional wildlife (lightweight decorative motion, disabled on Low quality)
  const wCount = region === 'rainforest' ? 12 : region === 'coast' ? 8 : region === 'settlement' ? 5 : 4;
  for (let i = 0; i < wCount; i++) {
    const wx = box.x0 + 200 + rand() * Math.max(200, box.x1 - box.x0 - 400);
    const wy = box.y0 + 200 + rand() * Math.max(200, box.y1 - box.y0 - 400);
    wildlife.push({
      id: `${region}_w_${i}`,
      kind: region === 'rainforest' ? (i % 2 === 0 ? 'bird' : 'forest_moth') : region === 'coast' ? 'bird' : 'forest_moth',
      x: wx,
      y: wy,
      homeX: wx,
      homeY: wy,
      phase: rand() * Math.PI * 2,
      color:
        region === 'rainforest'
          ? i % 3 === 0
            ? '#e86f5c'
            : i % 3 === 1
            ? '#64d9c9'
            : '#f0d878'
          : region === 'coast'
          ? '#e8f4f8'
          : '#e6dcc5',
      region,
    });
  }

  return { id: region, props, grass, wildlife };
}

const ALL_REGIONS: RegionId[] = ['settlement', 'desert', 'rainforest', 'fractured', 'coast'];

/** Dynamically load nearby regions and unload distant regions to keep memory and CPU low. */
export function updateLoadedRegions(
  world: WorldData,
  playerX: number,
  playerY: number,
  margin: number
): boolean {
  let changed = false;

  for (let i = 0; i < ALL_REGIONS.length; i++) {
    const id = ALL_REGIONS[i];
    const b = REGION_BOXES[id];
    const shouldLoad =
      playerX >= b.x0 - margin &&
      playerX <= b.x1 + margin &&
      playerY >= b.y0 - margin &&
      playerY <= b.y1 + margin;

    const isLoaded = world.loadedChunks.has(id);
    if (shouldLoad && !isLoaded) {
      world.loadedChunks.set(id, generateRegionChunk(world, id));
      changed = true;
    } else if (!shouldLoad && isLoaded) {
      world.loadedChunks.delete(id);
      changed = true;
    }
  }

  if (!changed) return false;

  // Rebuild active merged arrays and spatial hash grid from ONLY loaded regions
  world.activeProps.length = 0;
  world.activeGrass.length = 0;
  world.activeWildlife.length = 0;
  world.propGrid.clear();

  for (const chunk of world.loadedChunks.values()) {
    for (let i = 0; i < chunk.props.length; i++) {
      const p = chunk.props[i];
      world.activeProps.push(p);
      if (!p.solid || p.radius <= 0) continue;
      const minCx = Math.floor((p.x - p.radius) / PROP_GRID_CELL);
      const maxCx = Math.floor((p.x + p.radius) / PROP_GRID_CELL);
      const minCy = Math.floor((p.y - p.radius) / PROP_GRID_CELL);
      const maxCy = Math.floor((p.y + p.radius) / PROP_GRID_CELL);
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const key = getPropGridKey(cx, cy);
          let bucket = world.propGrid.get(key);
          if (!bucket) {
            bucket = [];
            world.propGrid.set(key, bucket);
          }
          bucket.push(p);
        }
      }
    }
    for (let i = 0; i < chunk.grass.length; i++) world.activeGrass.push(chunk.grass[i]);
    for (let i = 0; i < chunk.wildlife.length; i++) world.activeWildlife.push(chunk.wildlife[i]);
  }

  return true;
}

export function revealFogAt(world: WorldData, x: number, y: number, radius: number): void {
  const cellSize = WORLD_SIZE / FOG_RES;
  const rCells = Math.ceil(radius / cellSize);
  const cx = Math.floor(x / cellSize);
  const cy = Math.floor(y / cellSize);
  for (let dy = -rCells; dy <= rCells; dy++) {
    const gy = cy + dy;
    if (gy < 0 || gy >= FOG_RES) continue;
    for (let dx = -rCells; dx <= rCells; dx++) {
      const gx = cx + dx;
      if (gx < 0 || gx >= FOG_RES) continue;
      const wx = (gx + 0.5) * cellSize;
      const wy = (gy + 0.5) * cellSize;
      if ((wx - x) * (wx - x) + (wy - y) * (wy - y) <= radius * radius) {
        world.fog[gy * FOG_RES + gx] = 1;
      }
    }
  }
}

export function encodeFog(fog: Uint8Array): string {
  let out = '';
  for (let i = 0; i < fog.length; i += 4) {
    const nibble =
      (fog[i] ? 8 : 0) |
      (fog[i + 1] ? 4 : 0) |
      (fog[i + 2] ? 2 : 0) |
      (fog[i + 3] ? 1 : 0);
    out += nibble.toString(16);
  }
  return out;
}

export function decodeFog(hex: string, fog: Uint8Array): void {
  fog.fill(0);
  for (let i = 0; i < hex.length && i * 4 < fog.length; i++) {
    const n = parseInt(hex[i], 16) || 0;
    const base = i * 4;
    fog[base] = n & 8 ? 1 : 0;
    if (base + 1 < fog.length) fog[base + 1] = n & 4 ? 1 : 0;
    if (base + 2 < fog.length) fog[base + 2] = n & 2 ? 1 : 0;
    if (base + 3 < fog.length) fog[base + 3] = n & 1 ? 1 : 0;
  }
}
