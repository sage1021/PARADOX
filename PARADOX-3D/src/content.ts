import { CharId } from './models';

export type EquipmentSlot = 'weapon' | 'garment' | 'keepsake';

export interface EquipmentItem {
  id: string;
  name: string;
  owner: CharId;
  slot: EquipmentSlot;
  description: string;
  bonusDamage?: number;
  bonusMaxHp?: number;
  bonusSpeed?: number;
  bonusCooldownPct?: number;
}

export interface SharedItemDef {
  id: string;
  name: string;
  category: 'quest' | 'consumable' | 'resource' | 'clue';
  description: string;
  maxStack: number;
  usable?: boolean;
  healAmount?: number;
}

export const EQUIPMENT_CATALOG: Record<string, EquipmentItem> = {
  eq_jon_knuckles: { id: 'eq_jon_knuckles', name: 'Wrapped Iron Knuckles', owner: 'jon', slot: 'weapon', description: 'Worn linen wraps and dark iron guard.', bonusDamage: 0 },
  eq_jon_blade: { id: 'eq_jon_blade', name: 'Split-Edge Shortblade', owner: 'jon', slot: 'weapon', description: 'A utilitarian blade whose edge appears doubled under dim light.', bonusDamage: 10 },
  eq_jon_coat: { id: 'eq_jon_coat', name: 'Layered Charcoal Coat', owner: 'jon', slot: 'garment', description: 'Heavy dark coat with a pale inner lapel.', bonusMaxHp: 0 },
  eq_jon_coat_heavy: { id: 'eq_jon_coat_heavy', name: 'Mended Traveller’s Greatcoat', owner: 'jon', slot: 'garment', description: 'Reinforced weatherproof lining.', bonusMaxHp: 35 },
  eq_jon_pendant: { id: 'eq_jon_pendant', name: 'Two-Halves Tag', owner: 'jon', slot: 'keepsake', description: 'Two thin metal tags on one cord.', bonusCooldownPct: 0.05 },
  eq_viv_stylus: { id: 'eq_viv_stylus', name: 'Glass Surveyor’s Stylus', owner: 'vivian', slot: 'weapon', description: 'An analytical drafting instrument.', bonusDamage: 0 },
  eq_viv_compass_rod: { id: 'eq_viv_compass_rod', name: 'Refracted Brass Caliper', owner: 'vivian', slot: 'weapon', description: 'Splits light into sharper branching angles.', bonusDamage: 9 },
  eq_viv_trench: { id: 'eq_viv_trench', name: 'Slate-Teal Field Trench', owner: 'vivian', slot: 'garment', description: 'Clean weather coat.', bonusMaxHp: 0 },
  eq_viv_prism: { id: 'eq_viv_prism', name: 'Auroral Collar Brooch', owner: 'vivian', slot: 'keepsake', description: 'Catches faint shifting light.', bonusCooldownPct: 0.08 },
  eq_yu_band: { id: 'eq_yu_band', name: 'Empty Hands (No Weapon)', owner: 'yu', slot: 'weapon', description: 'Yu carries nothing into combat.', bonusDamage: 0 },
  eq_yu_ring: { id: 'eq_yu_ring', name: 'Unmarked Silver Band', owner: 'yu', slot: 'weapon', description: 'Strips every engraving.', bonusDamage: 11 },
  eq_yu_drape: { id: 'eq_yu_drape', name: 'Plain Linen & Ash Drape', owner: 'yu', slot: 'garment', description: 'Unadorned, quiet cloth.', bonusMaxHp: 0 },
  eq_yu_key: { id: 'eq_yu_key', name: 'Blank Key-Blank', owner: 'yu', slot: 'keepsake', description: 'An uncut piece of metal.', bonusCooldownPct: 0.08 },
};

export const SHARED_ITEM_DEFS: Record<string, SharedItemDef> = {
  item_tonic: { id: 'item_tonic', name: 'Quiet Salt Tonic', category: 'consumable', description: 'Restores 55 HP to the active character.', maxStack: 12, usable: true, healAmount: 55 },
  item_resonance_dust: { id: 'item_resonance_dust', name: 'Anomalous Silt', category: 'resource', description: 'Fine gray-gold dust from stabilized sites.', maxStack: 99 },
  item_archive_key: { id: 'item_archive_key', name: 'Archive Key', category: 'quest', description: 'Opens the vault gate in the Buried Archive.', maxStack: 1 },
  item_compass: { id: 'item_compass', name: 'Drifting Brass Compass', category: 'quest', description: 'Found in the Forgotten Settlement.', maxStack: 1 },
};

export interface QuestDef {
  id: string;
  title: string;
  summary: string;
  category: 'main' | 'character' | 'exploration';
  rewardShards: number;
  rewardXp: number;
}

export const QUEST_DEFS: QuestDef[] = [
  { id: 'q_reach_rift', title: 'Touch the Buried Meridian Rift', summary: 'Walk to the rift at the centre of the arena and touch it.', category: 'main', rewardShards: 0, rewardXp: 0 },
  { id: 'q_defeat_warden', title: 'Stabilise the Anomaly', summary: 'Defeat the Sand-Bound Warden that guards the rift.', category: 'main', rewardShards: 25, rewardXp: 60 },
  { id: 'q_visit_camp', title: 'Visit the Camp', summary: 'Walk to the camp by the oasis and speak with a villager.', category: 'exploration', rewardShards: 5, rewardXp: 15 },
  { id: 'q_talk_all_villagers', title: 'Meet the Camp', summary: 'Speak with all six villagers.', category: 'exploration', rewardShards: 10, rewardXp: 25 },
];

export const STARTING_EQUIPMENT: Record<CharId, Record<EquipmentSlot, string>> = {
  jon: { weapon: 'eq_jon_knuckles', garment: 'eq_jon_coat', keepsake: 'eq_jon_pendant' },
  vivian: { weapon: 'eq_viv_stylus', garment: 'eq_viv_trench', keepsake: 'eq_viv_prism' },
  yu: { weapon: 'eq_yu_band', garment: 'eq_yu_drape', keepsake: 'eq_yu_key' },
};
