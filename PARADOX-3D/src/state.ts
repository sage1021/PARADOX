import { CharId } from './models';
import { EquipmentSlot } from './content';

export interface CharProgress {
  unlocked: boolean;
  hp: number;
  equipped: Record<EquipmentSlot, string>;
  ownedEquipment: string[];
}

export interface SharedItem {
  id: string;
  quantity: number;
}

export interface QuestProgress {
  id: string;
  status: 'locked' | 'active' | 'completed';
  step: number;
}

export interface GameState {
  version: number;
  activeChar: CharId;
  characters: Record<CharId, CharProgress>;
  sharedItems: SharedItem[];
  shards: number;
  xp: number;
  level: number;
  insight: number;
  upgrades: Record<string, number>;
  quests: QuestProgress[];
  trackedQuestId: string;
  flags: Record<string, boolean>;
  discoveredLandmarks: string[];
  discoveredRegions: string[];
  currentRegion: string;
  discoveredLore: string[];
  stabilizedSites: string[];
  clearedDungeons: string[];
  talkedNpcs: Record<string, number>;
  playTime: number;
  chapterCompleted: boolean;
}

const CHARS: CharId[] = ['jon', 'vivian', 'yu'];

export function defaultState(): GameState {
  const characters: Record<CharId, CharProgress> = {} as Record<CharId, CharProgress>;
  for (const c of CHARS) {
    characters[c] = {
      unlocked: c === 'jon',
      hp: 0, // filled from stats
      equipped: { weapon: '', garment: '', keepsake: '' },
      ownedEquipment: [],
    };
  }
  // starting equipment
  characters.jon.equipped = { weapon: 'eq_jon_knuckles', garment: 'eq_jon_coat', keepsake: 'eq_jon_pendant' };
  characters.jon.ownedEquipment = ['eq_jon_knuckles', 'eq_jon_coat', 'eq_jon_pendant'];
  characters.vivian.equipped = { weapon: 'eq_viv_stylus', garment: 'eq_viv_trench', keepsake: 'eq_viv_prism' };
  characters.vivian.ownedEquipment = ['eq_viv_stylus', 'eq_viv_trench', 'eq_viv_prism'];
  characters.yu.equipped = { weapon: 'eq_yu_band', garment: 'eq_yu_drape', keepsake: 'eq_yu_key' };
  characters.yu.ownedEquipment = ['eq_yu_band', 'eq_yu_drape', 'eq_yu_key'];

  return {
    version: 2,
    activeChar: 'jon',
    characters,
    sharedItems: [{ id: 'item_tonic', quantity: 2 }],
    shards: 0,
    xp: 0,
    level: 1,
    insight: 0,
    upgrades: {},
    quests: [
      { id: 'q_reach_rift', status: 'active', step: 0 },
      { id: 'q_defeat_warden', status: 'locked', step: 0 },
      { id: 'q_visit_camp', status: 'active', step: 0 },
      { id: 'q_talk_all_villagers', status: 'active', step: 0 },
    ],
    trackedQuestId: 'q_reach_rift',
    flags: {},
    discoveredLandmarks: [],
    discoveredRegions: ['ash_silt_reach'],
    currentRegion: 'ash_silt_reach',
    discoveredLore: [],
    stabilizedSites: [],
    clearedDungeons: [],
    talkedNpcs: {},
    playTime: 0,
    chapterCompleted: false,
  };
}

export function getSharedItem(state: GameState, id: string): SharedItem | undefined {
  return state.sharedItems.find((i) => i.id === id);
}

export function addSharedItem(state: GameState, id: string, qty: number): void {
  const existing = state.sharedItems.find((i) => i.id === id);
  if (existing) existing.quantity += qty;
  else state.sharedItems.push({ id, quantity: qty });
}

export function removeSharedItem(state: GameState, id: string, qty: number): boolean {
  const existing = state.sharedItems.find((i) => i.id === id);
  if (!existing || existing.quantity < qty) return false;
  existing.quantity -= qty;
  if (existing.quantity <= 0) state.sharedItems = state.sharedItems.filter((i) => i.id !== id);
  return true;
}

export function setFlag(state: GameState, flag: string, value = true): void {
  state.flags[flag] = value;
}

export function hasFlag(state: GameState, flag: string): boolean {
  return !!state.flags[flag];
}
