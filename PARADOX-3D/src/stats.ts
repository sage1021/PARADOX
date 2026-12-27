import { CharId } from './models';
import { GameState } from './state';
import { EQUIPMENT_CATALOG, EquipmentItem } from './content';

export interface BaseCharStats {
  name: string;
  domain: string;
  maxHp: number;
  damage: number;
  run: number;
  walk: number;
  range: number;
  cooldown: number;
  ranged: boolean;
  accent: string;
}

export const CHAR_STATS: Record<CharId, BaseCharStats> = {
  jon: { name: 'JON LEE HAN', domain: 'DUALITY', maxHp: 150, damage: 26, run: 5.8, walk: 2.9, range: 2.35, cooldown: 0.28, ranged: false, accent: '#e07a68' },
  vivian: { name: 'VIVIAN SMITH', domain: 'CHOICE-SIGHT', maxHp: 118, damage: 21, run: 6.1, walk: 3.0, range: 3.4, cooldown: 0.26, ranged: true, accent: '#6ad9cf' },
  yu: { name: 'YU VAN GOH', domain: 'EMPTINESS', maxHp: 132, damage: 29, run: 5.6, walk: 2.8, range: 2.5, cooldown: 0.34, ranged: false, accent: '#d8d6cf' },
};

export interface EffectiveStats {
  name: string;
  domain: string;
  maxHp: number;
  damage: number;
  run: number;
  walk: number;
  range: number;
  cooldown: number;
  ranged: boolean;
  accent: string;
}

export function effectiveStats(id: CharId, state: GameState): EffectiveStats {
  const base = CHAR_STATS[id];
  const char = state.characters[id];
  let damage = base.damage;
  let maxHp = base.maxHp;
  let run = base.run;
  let walk = base.walk;
  let cooldown = base.cooldown;
  for (const slot of ['weapon', 'garment', 'keepsake'] as const) {
    const itemId = char.equipped[slot];
    const item = EQUIPMENT_CATALOG[itemId];
    if (!item) continue;
    damage += item.bonusDamage ?? 0;
    maxHp += item.bonusMaxHp ?? 0;
    run += item.bonusSpeed ?? 0;
    walk += (item.bonusSpeed ?? 0) * 0.5;
    if (item.bonusCooldownPct) cooldown *= 1 - item.bonusCooldownPct;
  }
  return { name: base.name, domain: base.domain, maxHp, damage, run, walk, range: base.range, cooldown, ranged: base.ranged, accent: base.accent };
}

export function equipmentItem(id: string): EquipmentItem | undefined {
  return EQUIPMENT_CATALOG[id];
}
