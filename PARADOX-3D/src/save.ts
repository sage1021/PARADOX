import { GameState, defaultState } from './state';

const KEY = 'paradox_3d_save_v1';

export function saveGame(state: GameState, playTimeAdd = 0): void {
  state.playTime += playTimeAdd;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('save failed', e);
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.version !== 'number') return null;
    // Basic validation / migration.
    if (parsed.version < 1) return null;
    const base = defaultState();
    // Merge to fill missing fields.
    const merged: GameState = { ...base, ...parsed };
    merged.characters = { ...base.characters, ...parsed.characters };
    for (const c of ['jon', 'vivian', 'yu'] as const) {
      merged.characters[c] = { ...base.characters[c], ...parsed.characters?.[c] };
    }
    merged.quests = parsed.quests ?? base.quests;
    merged.sharedItems = parsed.sharedItems ?? base.sharedItems;
    merged.flags = parsed.flags ?? {};
    merged.discoveredLandmarks = parsed.discoveredLandmarks ?? [];
    merged.discoveredRegions = parsed.discoveredRegions ?? base.discoveredRegions;
    merged.currentRegion = parsed.currentRegion ?? base.currentRegion;
    return merged;
  } catch (e) {
    console.warn('load failed', e);
    return null;
  }
}

export function hasSave(): boolean {
  return !!localStorage.getItem(KEY);
}

export function deleteSave(): void {
  localStorage.removeItem(KEY);
}
