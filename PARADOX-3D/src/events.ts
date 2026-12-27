// Small event bus so systems can talk without direct dependencies.
export type GameEvent =
  | { type: 'enemyKilled'; kind: string; isBoss: boolean; x: number; z: number }
  | { type: 'bossDefeated' }
  | { type: 'characterSwitched'; id: string }
  | { type: 'itemAcquired'; id: string; qty: number }
  | { type: 'equipmentChanged'; charId: string; slot: string; itemId: string }
  | { type: 'questProgress'; questId: string; step: number }
  | { type: 'questCompleted'; questId: string }
  | { type: 'flagSet'; flag: string }
  | { type: 'discovery'; id: string }
  | { type: 'npcTalked'; npcId: string }
  | { type: 'regionChanged'; regionId: string };

type Listener = (e: GameEvent) => void;

export class EventBus {
  private listeners = new Map<string, Set<Listener>>();

  on(type: string, fn: Listener): () => void {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
    return () => this.listeners.get(type)?.delete(fn);
  }

  emit(e: GameEvent): void {
    const set = this.listeners.get(e.type);
    if (set) for (const fn of set) fn(e);
    const all = this.listeners.get('*');
    if (all) for (const fn of all) fn(e);
  }
}
