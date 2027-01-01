import { audio } from './audio';
import {
  EQUIPMENT_CATALOG,
  PARADOX_CATALOGUE,
  PLAYABLE_CHARACTERS,
  PLAYABLE_ORDER,
  ROSTER_ORDER,
  SHARED_ITEM_DEFS,
  SHOP_STOCK,
  UPGRADES,
} from './characters';
import {
  buildDialogue,
  buildOpeningDialogue,
  LORE_CATALOG,
  QUEST_DEFS,
  REGION_WHISPERS,
  REGIONS,
  WORLD_SIZE,
} from './narrative';
import { WorldLinkTarget } from './characterVfx';
import { ParadoxRenderer, RenderState } from './renderer';
import { DUNGEON_CATALOG, sanctumPosition, getDungeonBounds } from './dungeons';
import { NPC_ROLE_LINES, REGION_CHAIN_NOTES, REGION_ROLE_LINES } from './population';
import {
  computeCharacterStats,
  createInitialCharacters,
  evaluateQuestChains,
  evaluateQuests,
  resolvePuzzlePress,
  shouldRevealSecret,
  updateEnemiesAI,
} from './systems';
import {
  ActiveDialogue,
  Afterimage,
  AmbientEvent,
  AnomalySite,
  CatalogueCharacterId,
  CharacterAnimState,
  CharacterIntroCard,
  CharacterRuntime,
  DayPhase,
  DungeonDef,
  FloorTrapState,
  DialogueChoice,
  DialogueLine,
  EnemyEntity,
  FacialExpression,
  FloatingText,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  InteractPrompt,
  NPCEntity,
  Particle,
  PopulationDensity,
  PlayableCharacterId,
  Projectile,
  RegionBanner,
  RegionId,
  RosterEntry,
  SaveData,
  SharedItem,
  ShiftTransition,
  ShopEntry,
  SlashEffect,
  ToastMessage,
  WeatherKind,
  ZoneEffect,
} from './types';
import {
  buildWorld,
  createEnemy,
  decodeFog,
  encodeFog,
  getPropGridKey,
  getRegionAt,
  PROP_GRID_CELL,
  waterAt,
  revealFogAt,
  updateLoadedRegions,
  WorldData,
} from './world';

const SAVE_KEY = 'paradox_evolution_save_v2';
const SAVE_VERSION = 3;
const SAVE_BACKUP_KEY = 'paradox_evolution_save_v2_unreadable_backup';
// Staging key: a new save is written here and verified before it replaces SAVE_KEY.
// If a write is interrupted, the last valid primary save (or this verified copy) survives.
const SAVE_PENDING_KEY = 'paradox_evolution_save_v3_pending';
const QUALITY_KEY = 'paradox_evolution_quality_v2';
const POP_DENSITY_KEY = 'paradox_population_density_v1';
const POP_SMALL_TALK = ['…', 'Hm.', 'Aye.', 'Cold tonight.', 'Not yet.', 'True.'];

const MAX_PROJECTILES = 48;
const MAX_SLASHES = 12;
const MAX_PARTICLES = 140;
const MAX_TEXTS = 24;

/** True for plain JSON objects (not null, not an array). Used to validate saves. */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export class ParadoxEngine {
  private dungeons = structuredClone(DUNGEON_CATALOG);
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private renderer = new ParadoxRenderer();
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId = 0;
  private lastTime = 0;
  private nextBackdropFrame = 0;
  private time = 0;
  private playTime = 0;
  private snapshotTimer = 0;
  private minimapTimer = 0;
  private streamTimer = 0;
  private fogTimer = 0;
  private hitstopTimer = 0;

  private interior: {
    activeId: string | null;
    returnX: number;
    returnY: number;
    returnRegion: RegionId;
  } = { activeId: null, returnX: 2400, returnY: 2515, returnRegion: 'settlement' };
  private quality: GraphicsQuality = 'medium';
  private populationDensity: PopulationDensity = 'medium';
  private populationFrame = 0;
  private populationActive: NPCEntity[] = [];
  private populationActiveIds = new Set<string>();
  private fps = 60;
  private fpsFrames = 0;
  private fpsAccum = 0;

  private width = 1280;
  private height = 720;

  private phase: GamePhase = 'title';
  private world: WorldData = buildWorld();
  private region: RegionId = 'settlement';
  private visitedRegions = new Set<RegionId>(['settlement']);

  private activeChar: PlayableCharacterId = 'jon';
  private chars: Record<PlayableCharacterId, CharacterRuntime> = createInitialCharacters();
  private unlockedSet = new Set<PlayableCharacterId>(['jon']);

  private playerX = 2400;
  private playerY = 2515;
  private playerVx = 0;
  private playerVy = 0;
  private playerFacing = -Math.PI * 0.5;
  private readonly playerRadius = 15;
  private playerAnim: CharacterAnimState = 'idle';
  private playerAnimTimer = 0;
  private playerAnimDuration = 0.24;
  private playerExpr: FacialExpression = 'neutral';
  private playerInvuln = 0;
  private playerHitFlash = 0;
  private playerHitDirX = 0;
  private blocking = false;
  private lastBlockStart = -99;
  private counterWindow = 0;
  public perfectEvadeCount = 0;
  public normalDodgeCount = 0;
  private attackBuffer = 0;
  private playerDeathProgress = 0;
  private idleTime = 0;
  private idleLookOffset = 0;
  private idleAdjust = 0;

  private attackCooldown = 0;
  private comboStep = 0;
  private activeComboStep = 0;
  private comboReset = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private readonly dashMaxCooldown = 0.85;
  private dashDirX = 0;
  private dashDirY = -1;
  private afterimageTimer = 0;
  private stepSoundTimer = 0;
  private shiftSurgeWindow = 0;
  private shiftCooldown = 0;
  private shiftFlash = 0;
  private shiftFlashColor = '#e07a68';
  private shiftTransition: ShiftTransition | null = null;
  private yuLinkPool: WorldLinkTarget[] = Array.from({ length: 5 }, () => ({ x: 0, y: 0, kind: 'anchor' }));
  private interiorTrapsByDungeon = new Map<string, { traps: FloorTrapState[] }>(); // [allow-unused]
  private yuLinkTargets: WorldLinkTarget[] = [];
  private scarfTrail: Array<{ x: number; y: number }> = [];

  private cameraX = 2400;
  private cameraY = 2440;
  private cameraFocus: { x: number; y: number; timer: number } | null = null;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;

  private level = 1;
  private xp = 0;
  private shards = 35;
  private insight = 0;
  private upgrades: Record<string, number> = {};
  private sharedItems = new Map<string, number>();
  private discoveredLore = new Set<string>();
  private flags: Record<string, boolean> = {};
  private rewardedQuests = new Set<string>();
  private trackedQuestId = 'q_main_1';
  private cachedObjective: { x: number; y: number; color: string } | null = null;
  private chapterCompleted = false;
  private defeatedCount = 0;
  private projSeq = 0;
  private discoveredChars = new Set<string>(['jon']);

  // Fixed-size Object Pools (low memory, minimal GC churn)
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private zones: ZoneEffect[] = [];
  private afterimages: Afterimage[] = [];

  private ambientEvent: AmbientEvent | null = null;
  private nextEventTimer = 28;

  private keys = new Set<string>();
  private mouseX = 640;
  private mouseY = 360;
  private mouseDown = false;
  private mouseActive = false;

  private dialogue: ActiveDialogue | null = null;
  private introCard: CharacterIntroCard | null = null;
  private introCardTimer = 0;
  private introSeq = 0;
  private interactPrompt: InteractPrompt | null = null;
  private contextualShiftChar: PlayableCharacterId | null = null;
  private banner: RegionBanner | null = null;
  private bannerTimer = 0;
  private bannerSeq = 0;
  private whisper: { id: number; speaker: string; text: string; color: string } | null = null;
  private whisperTimer = 0;
  private whisperSeq = 0;
  private toasts: Array<ToastMessage & { timer: number }> = [];
  private toastSeq = 0;
  private hasSave = false;
  /** Set when Continue could not read an existing save; blocks autosave until the player starts a new game on purpose. */
  private saveLockedByUnreadable = false;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.onSnapshot = onSnapshot;

    this.initPools();
    this.initQuality();
    this.initPopulationDensity();
    this.hasSave = this.checkSave();
    this.handleResize();
    this.bindEvents();
    this.emitSnapshot();
    // Dev-only handle for debugging and automated checks (stripped from production builds).
    const devEnv = (import.meta as unknown as { env?: { DEV?: boolean } }).env;
    if (devEnv?.DEV) (window as unknown as { __paradox?: ParadoxEngine }).__paradox = this;
  }

  /** Read-only position helper used by dev tooling. */
  public getDebugPosition(): { x: number; y: number; inDungeon: boolean } {
    return { x: Math.round(this.playerX), y: Math.round(this.playerY), inDungeon: !!this.interior.activeId };
  }

  /** Read-only render-surface helper retained for dev tooling compatibility. */
  public getDebugPixelInfo(): { lowWidth: number; lowHeight: number; block: number; quality: GraphicsQuality } {
    return { lowWidth: this.width, lowHeight: this.height, block: 1, quality: this.quality };
  }

  private initPools(): void {
    this.projectiles = Array.from({ length: MAX_PROJECTILES }, () => ({
      active: false, id: 0, x: 0, y: 0, vx: 0, vy: 0, radius: 6, damage: 0,
      owner: 'player', color: '#fff', life: 0, maxLife: 1, pierce: 0,
      hitIds: new Set<string>(), prevX: 0, prevY: 0,
    }));
    this.slashes = Array.from({ length: MAX_SLASHES }, () => ({
      active: false, x: 0, y: 0, angle: 0, arc: 1, radius: 60,
      color: '#fff', secondary: '#aaa', life: 0, maxLife: 0.2, flip: false, style: 'duality', heavy: false,
    }));
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 3,
      color: '#fff', alpha: 1, life: 0, maxLife: 0.5, shape: 'poly',
    }));
    this.floatingTexts = Array.from({ length: MAX_TEXTS }, () => ({
      active: false, x: 0, y: 0, vy: -40, text: '', color: '#fff', life: 0, maxLife: 0.8, scale: 1,
    }));
  }

  private initQuality(): void {
    try {
      const saved = localStorage.getItem(QUALITY_KEY) as GraphicsQuality | null;
      if (saved === 'low' || saved === 'medium' || saved === 'high') {
        this.quality = saved;
        return;
      }
      const cores = navigator.hardwareConcurrency ?? 4;
      const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
      this.quality = cores <= 2 || mem <= 4 ? 'low' : cores >= 6 && mem >= 8 ? 'high' : 'medium';
    } catch {
      this.quality = 'medium';
    }
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    try {
      localStorage.setItem(QUALITY_KEY, q);
    } catch {
      // ignore
    }
    this.handleResize();
    updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
    audio.playUi();
    this.emitSnapshot();
  }

  private initPopulationDensity(): void {
    try {
      const saved = localStorage.getItem(POP_DENSITY_KEY) as PopulationDensity | null;
      if (saved === 'low' || saved === 'medium' || saved === 'high') this.populationDensity = saved;
      else this.populationDensity = this.quality === 'low' ? 'low' : this.quality === 'high' ? 'high' : 'medium';
    } catch {
      this.populationDensity = 'medium';
    }
    this.refreshPopulationActive();
  }

  public setPopulationDensity(d: PopulationDensity): void {
    this.populationDensity = d;
    try {
      localStorage.setItem(POP_DENSITY_KEY, d);
    } catch {
      // ignore
    }
    this.refreshPopulationActive();
    audio.playUi();
    this.emitSnapshot();
  }

  /**
   * Density budget: simulate the most important people near the player.
   * People in other regions stay hidden, so adding regions does not thin the Quarter.
   */
  private refreshPopulationActive(): void {
    const cap = this.populationDensity === 'low' ? 7 : this.populationDensity === 'medium' ? 11 : 15;
    const px = Number.isFinite(this.playerX) ? this.playerX : 2400;
    const py = Number.isFinite(this.playerY) ? this.playerY : 2400;
    const here = this.world.npcs.filter((n) => n.population && n.region === this.region);
    here.sort((a, b) => {
      const byPriority = (b.priority ?? 1) - (a.priority ?? 1);
      if (byPriority !== 0) return byPriority;
      return Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py);
    });
    this.populationActive = here.slice(0, cap);
    this.populationActiveIds = new Set(this.populationActive.map((n) => n.id));
  }

  private getStreamMargin(): number {
    return this.quality === 'low' ? 540 : this.quality === 'medium' ? 720 : 880;
  }

  public setMinimapCanvas(el: HTMLCanvasElement | null): void {
    this.minimapCanvas = el;
    this.minimapTimer = 0;
  }

  public startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const raw = (now - this.lastTime) / 1000;
      this.lastTime = now;
      if (raw > 0 && raw < 0.5) {
        this.fpsFrames++;
        this.fpsAccum += raw;
        if (this.fpsAccum >= 0.75) {
          this.fps = Math.round(this.fpsFrames / this.fpsAccum);
          this.fpsFrames = 0;
          this.fpsAccum = 0;
        }
      }
      const dt = Math.min(0.05, Math.max(0.001, raw));
      this.update(dt);
      // Static modal screens can reuse the previous frame between repaints.
      if (this.phase === 'playing' || this.phase === 'dialogue' ||
          this.time >= this.nextBackdropFrame) {
        this.render(dt);
        this.nextBackdropFrame = this.time + 0.1;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  // === PUBLIC UI ACTIONS ===

  public startNewGame(persist = true): void {
    audio.unlock();
    this.saveLockedByUnreadable = false;
    this.world = buildWorld();
    this.dungeons = structuredClone(DUNGEON_CATALOG);
    this.interiorTrapsByDungeon.clear();
    this.interior = { activeId: null, returnX: 2400, returnY: 2515, returnRegion: 'settlement' };
    this.chars = createInitialCharacters();
    this.unlockedSet = new Set(['jon']);
    this.activeChar = 'jon';
    this.level = 1;
    this.xp = 0;
    this.shards = 35;
    this.insight = 0;
    this.upgrades = {};
    this.sharedItems.clear();
    this.sharedItems.set('item_tonic', 2);
    this.discoveredLore.clear();
    this.flags = {};
    this.discoveredChars = new Set(['jon']);
    this.rewardedQuests.clear();
    this.trackedQuestId = 'q_main_1';
    this.chapterCompleted = false;
    this.defeatedCount = 0;
    this.playTime = 0;
    this.playerX = 2400;
    this.playerY = 2515;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerFacing = -Math.PI * 0.5;
    this.playerAnim = 'idle';
    this.playerDeathProgress = 0;
    this.cameraX = 2400;
    this.cameraY = 2450;
    this.cameraFocus = null;
    this.scarfTrail = [];
    this.shiftTransition = null;
    this.zones = [];
    this.afterimages = [];
    this.ambientEvent = null;
    this.nextEventTimer = 24;
    this.clearPools();
    this.region = 'settlement';
    this.visitedRegions = new Set(['settlement']);
    this.refreshStats(true);
    updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
    this.showBanner('settlement');
    this.showIntroCard('jon');
    this.openDialogue('opening', buildOpeningDialogue());
    if (persist) this.saveGame();
    else this.emitSnapshot();
  }

  public continueGame(): void {
    audio.unlock();
    if (!this.loadGame()) {
      // Never silently overwrite an existing save that could not be read.
      // Keep a copy under a backup key, start a fresh state without saving,
      // and let the player know why.
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) localStorage.setItem(SAVE_BACKUP_KEY, raw);
      } catch {
        // storage unavailable; nothing to back up
      }
      this.startNewGame(false);
      // Set after startNewGame, which clears the lock for a deliberate New Game.
      this.saveLockedByUnreadable = true;
      this.addToast('Save Could Not Be Read', 'A backup was kept. Starting a fresh session.', '#e07a68');
      this.emitSnapshot();
      return;
    }
    this.phase = 'playing';
    this.showBanner(this.region);
    this.emitSnapshot();
  }

  public setPhase(p: GamePhase): void {
    if (this.phase === 'title' && p !== 'playing') return;
    audio.unlock();
    audio.playUi();
    this.phase = p;
    this.keys.clear();
    this.mouseDown = false;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    audio.unlock();
    audio.toggleMute();
    this.emitSnapshot();
  }

  public setTrackedQuest(id: string): void {
    this.trackedQuestId = id;
    audio.playUi();
    this.emitSnapshot();
  }

  /** Equips an item strictly owned by `charId` — never transfers or duplicates across characters. */
  public equipItem(charId: PlayableCharacterId, itemId: string): void {
    const rt = this.chars[charId];
    const item = EQUIPMENT_CATALOG[itemId];
    if (!rt || !item || item.owner !== charId) return;
    if (!rt.ownedEquipment.includes(itemId)) return;
    rt.equipped[item.slot] = itemId;
    this.refreshStats(false);
    audio.playUi();
    this.addToast(`${item.name} Equipped`, `Bound to ${PLAYABLE_CHARACTERS[charId].name}`, PLAYABLE_CHARACTERS[charId].accentColor);
    this.saveGame();
    this.emitSnapshot();
  }

  public useSharedItem(itemId: string): void {
    const count = this.sharedItems.get(itemId) ?? 0;
    const def = SHARED_ITEM_DEFS[itemId];
    if (count <= 0 || !def?.usable) return;
    const rt = this.chars[this.activeChar];
    if (def.healAmount) {
      if (rt.hp >= rt.maxHp) {
        this.addToast('Already at Full Health', PLAYABLE_CHARACTERS[this.activeChar].name, '#c8c0b0');
        return;
      }
      const amt = Math.min(def.healAmount, rt.maxHp - rt.hp);
      rt.hp = Math.min(rt.maxHp, rt.hp + def.healAmount);
      if (count - 1 <= 0) this.sharedItems.delete(itemId);
      else this.sharedItems.set(itemId, count - 1);
      audio.playPickup();
      this.spawnText(this.playerX, this.playerY - 54, `+${Math.round(amt)} HP`, '#89d9b2', 1.05);
      this.spawnBurst(this.playerX, this.playerY - 18, '#89d9b2', 10);
      this.saveGame();
      this.emitSnapshot();
    }
  }

  public purchaseUpgrade(upgradeId: string): void {
    const u = UPGRADES.find((x) => x.id === upgradeId);
    if (!u || !this.chars[u.character].unlocked) return;
    const rank = this.upgrades[upgradeId] ?? 0;
    if (rank >= u.maxRank) return;
    const cost = u.costs[rank];
    if (this.shards < cost) return;
    this.shards -= cost;
    this.upgrades[upgradeId] = rank + 1;
    this.refreshStats(true);
    audio.playPickup();
    this.addToast(`${u.name} (${rank + 1}/${u.maxRank})`, PLAYABLE_CHARACTERS[u.character].name, PLAYABLE_CHARACTERS[u.character].accentColor);
    this.saveGame();
    this.emitSnapshot();
  }

  /** Records that the player has met a catalogue character (persists through the flags store). */
  private markDiscovered(id: string): void {
    if (this.discoveredChars.has(id)) return;
    this.discoveredChars.add(id);
    this.flags[`met_${id}`] = true;
  }

  /** Buy one merchant offer by its index in SHOP_STOCK. Returns true on success. */
  public buyShopOffer(index: number): boolean {
    const offer = SHOP_STOCK[index];
    if (!offer) return false;
    if (this.shards < offer.price) {
      this.addToast('Not Enough Shards', `${offer.price} required`, '#e07a68');
      return false;
    }
    if (offer.kind === 'equipment') {
      const item = EQUIPMENT_CATALOG[offer.itemId];
      if (!item) return false;
      const rt = this.chars[item.owner];
      if (!rt) return false;
      if (rt.ownedEquipment.includes(item.id)) {
        this.addToast('Already Owned', item.name, '#c8c0b0');
        return false;
      }
      this.shards -= offer.price;
      rt.ownedEquipment.push(item.id);
      audio.playPickup();
      this.addToast(`Purchased: ${item.name}`, `Bound to ${PLAYABLE_CHARACTERS[item.owner].name}`, PLAYABLE_CHARACTERS[item.owner].accentColor);
    } else {
      this.shards -= offer.price;
      this.addSharedItem(offer.itemId, 1);
      const def = SHARED_ITEM_DEFS[offer.itemId];
      audio.playPickup();
      this.addToast(`Purchased: ${def?.name ?? offer.itemId}`, `-${offer.price} Shards`, '#e8d49c');
    }
    this.saveGame();
    this.emitSnapshot();
    return true;
  }

  /** Removes a piece of equipment from a character without transferring it anywhere. */
  public unequipItem(charId: PlayableCharacterId, slot: 'weapon' | 'garment' | 'keepsake'): void {
    const rt = this.chars[charId];
    if (!rt) return;
    if (!rt.equipped[slot]) return;
    rt.equipped[slot] = '';
    this.refreshStats(false);
    audio.playUi();
    this.addToast('Equipment Removed', `${PLAYABLE_CHARACTERS[charId].name} • ${slot}`, PLAYABLE_CHARACTERS[charId].accentColor);
    this.saveGame();
    this.emitSnapshot();
  }

  private buildShopStock(): ShopEntry[] {
    return SHOP_STOCK.map((offer) => {
      const eq = offer.kind === 'equipment' ? EQUIPMENT_CATALOG[offer.itemId] : undefined;
      const shared = offer.kind !== 'equipment' ? SHARED_ITEM_DEFS[offer.itemId] : undefined;
      // Equipment is a one-time unlock; consumables and resources stay purchasable.
      const owned = eq ? this.chars[eq.owner].ownedEquipment.includes(eq.id) : false;
      return {
        itemId: offer.itemId,
        kind: offer.kind,
        name: eq?.name ?? shared?.name ?? offer.itemId,
        description: eq?.description ?? shared?.description ?? '',
        price: offer.price,
        category: offer.category,
        owner: eq?.owner,
        owned,
        affordable: this.shards >= offer.price,
      };
    });
  }

  private buildRoster(): RosterEntry[] {
    const byId = new Map(PARADOX_CATALOGUE.map((c) => [c.id, c]));
    return ROSTER_ORDER.map((id) => {
      const def = byId.get(id);
      const playable = id === 'jon' || id === 'vivian' || id === 'yu';
      return {
        id,
        name: def?.name ?? id,
        epithet: def?.epithet ?? '',
        portrait: (id === 'jon' || id === 'vivian' || id === 'yu' ? id : id) as RosterEntry['portrait'],
        accentColor: def?.accentColor ?? '#d9ccb2',
        discovered: this.discoveredChars.has(id),
        playable,
        unlocked: playable && this.chars[id as PlayableCharacterId]?.unlocked === true,
      };
    });
  }

  public switchCharacter(target: PlayableCharacterId, forced = false): void {
    if (this.phase !== 'playing' && !forced) return;
    if (target === this.activeChar) return;
    const rt = this.chars[target];
    if (!rt.unlocked) {
      this.addToast(`${PLAYABLE_CHARACTERS[target].name} Not Yet Encountered`, 'Progress the main story to link perspectives', '#c8c0b0');
      return;
    }
    if (rt.downed && !forced) {
      this.addToast(`${PLAYABLE_CHARACTERS[target].name} is Exhausted`, 'Rest at a Waystone or NPC to recover', '#e07a68');
      return;
    }
    if (this.shiftCooldown > 0 && !forced) return;

    const surge = this.shiftSurgeWindow > 0 && !forced;
    const prev = this.activeChar;
    const prevRt = this.chars[prev];
    const prevAnim: CharacterAnimState = this.playerAnim === 'death' ? 'idle' : this.playerAnim;
    this.shiftTransition = {
      active: true,
      fromChar: prev,
      toChar: target,
      fromX: this.playerX,
      fromY: this.playerY,
      fromFacing: this.playerFacing,
      fromAnim: prevAnim,
      fromEquipped: { ...prevRt.equipped },
      fromPressure: prevRt.pressure,
      surge,
      timer: 0.34,
      duration: 0.34,
    };
    this.activeChar = target;
    this.shiftCooldown = 0.35;
    this.shiftFlash = 1.0;
    this.shiftFlashColor = PLAYABLE_CHARACTERS[target].accentColor;
    this.playerInvuln = Math.max(this.playerInvuln, surge ? 0.42 : 0.25);
    this.comboStep = 0;
    this.activeComboStep = 0;
    this.playerDeathProgress = 0;
    this.scarfTrail.length = 0;
    // Preserve movement state for seamless mid-stride switching!
    const spd = Math.hypot(this.playerVx, this.playerVy);
    this.playerAnim = spd > 175 ? 'run' : spd > 24 ? 'walk' : 'idle';
    this.playerAnimTimer = 0;
    audio.playShift(target, surge);

    this.zones.push({
      x: this.playerX,
      y: this.playerY,
      radius: 16,
      maxRadius: surge ? 148 : 84,
      kind: 'shift',
      color: PLAYABLE_CHARACTERS[target].accentColor,
      life: 0.38,
      maxLife: 0.38,
    });
    this.spawnBurst(this.playerX, this.playerY - 18, PLAYABLE_CHARACTERS[target].accentColor, surge ? 16 : 9);

    if (surge) {
      this.shiftSurgeWindow = 0;
      const stats = this.getStats(target);
      this.shakeMag = Math.max(this.shakeMag, 6.5);
      this.spawnText(this.playerX, this.playerY - 58, 'SHIFT SURGE', PLAYABLE_CHARACTERS[target].accentColor, 1.08);
      for (const en of this.world.enemies) {
        if (en.dead || en.state === 'dying') continue;
        if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= 155 + en.radius) {
          this.damageEnemy(en, Math.round(stats.damage * 1.1), target, true, this.playerX, this.playerY);
        }
      }
      rt.abilityTimer = Math.max(0, rt.abilityTimer - 1.0);
    }
    this.emitSnapshot();
  }

  public contextualShift(): void {
    if (this.phase !== 'playing') return;
    if (this.contextualShiftChar && this.chars[this.contextualShiftChar].unlocked && !this.chars[this.contextualShiftChar].downed && this.contextualShiftChar !== this.activeChar) {
      this.switchCharacter(this.contextualShiftChar);
      return;
    }
    const idx = PLAYABLE_ORDER.indexOf(this.activeChar);
    for (let off = 1; off <= 2; off++) {
      const c = PLAYABLE_ORDER[(idx + off) % 3];
      if (this.chars[c].unlocked && !this.chars[c].downed) {
        this.switchCharacter(c);
        return;
      }
    }
  }

  public fastTravel(wsId: string): void {
    if (this.interior.activeId) return;
    const ws = this.world.waystones.find((w) => w.id === wsId && w.discovered);
    if (!ws) return;
    this.playerX = ws.x;
    this.playerY = ws.y + 52;
    this.playerVx = 0;
    this.playerVy = 0;
    this.scarfTrail = [];
    this.shiftTransition = null;
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.shiftFlash = 0.9;
    this.shiftFlashColor = '#6ad9cf';
    this.healAll();
    updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
    revealFogAt(this.world, this.playerX, this.playerY, 360);
    this.region = ws.region;
    audio.setRegion(this.region);
    audio.playShift(this.activeChar, false);
    this.phase = 'playing';
    this.showBanner(ws.region);
    this.saveGame();
    this.emitSnapshot();
  }

  public recoverAfterDefeat(): void {
    // A defeat inside a dungeon resumes in the overworld. Pick the nearest waystone
    // to the dungeon entrance, then leave the interior and clear its encounters.
    const originX = this.interior.activeId ? this.interior.returnX : this.playerX;
    const originY = this.interior.activeId ? this.interior.returnY : this.playerY;
    if (this.interior.activeId) {
      const dungeon = this.getActiveDungeon();
      this.interior.activeId = null;
      if (dungeon) this.despawnDungeonEnemies(dungeon.id);
    }
    let best = this.world.waystones[0];
    let bestD = Infinity;
    for (const ws of this.world.waystones) {
      if (!ws.discovered) continue;
      const d = Math.hypot(ws.x - originX, ws.y - originY);
      if (d < bestD) {
        bestD = d;
        best = ws;
      }
    }
    this.playerX = best.x;
    this.playerY = best.y + 52;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerAnim = 'idle';
    this.playerDeathProgress = 0;
    this.scarfTrail = [];
    this.shiftTransition = null;
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.clearPools();
    this.zones = [];
    this.healAll();
    for (const st of this.world.sites) {
      if (!st.stabilized && st.active) {
        st.active = false;
        this.world.enemies = this.world.enemies.filter((e) => e.siteId !== st.id);
      }
    }
    // Send any ordinary enemy that crossed a region border back to its home post.
    for (const en of this.world.enemies) {
      if (en.isElite || en.siteId || en.dead) continue;
      if (getRegionAt(en.x, en.y) !== getRegionAt(en.homeX, en.homeY)) {
        en.x = en.homeX;
        en.y = en.homeY;
        en.vx = 0;
        en.vy = 0;
        en.awareness = 0;
        en.state = 'idle';
      }
    }
    this.region = getRegionAt(this.playerX, this.playerY);
    this.visitedRegions.add(this.region);
    audio.setRegion(this.region);
    updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
    this.phase = 'playing';
    this.addToast('Timeline Steadied', `Returned to ${best.name}`, '#d9ccb2');
    this.emitSnapshot();
  }

  /** Remove one dungeon's interior encounters and allow them to spawn fresh on the next entry. */
  private despawnDungeonEnemies(dungeonId: string): void {
    const prefix = `dng_${dungeonId}_`;
    this.world.enemies = this.world.enemies.filter((e) => !e.id.startsWith(prefix));
    delete this.flags[`dungeonSpawned_${dungeonId}`];
    delete this.flags[`dungeonSpawned_${dungeonId}_elite`];
  }

  public advanceDialogue(): void {
    if (!this.dialogue) return;
    audio.playUi();
    const line = this.dialogue.lines[this.dialogue.index];
    if (line.choices && line.choices.length > 0) return;
    if (this.dialogue.index < this.dialogue.lines.length - 1) {
      this.dialogue = { ...this.dialogue, index: this.dialogue.index + 1 };
    } else {
      this.dialogue = null;
      this.phase = 'playing';
    }
    this.emitSnapshot();
  }

  public chooseDialogue(choice: DialogueChoice): void {
    audio.playUi();
    if (choice.insightDelta) this.insight += choice.insightDelta;
    if (choice.setFlag) this.flags[choice.setFlag] = true;
    if (choice.nextId) {
      this.dialogue = {
        id: choice.nextId,
        lines: buildDialogue(choice.nextId, this.makeDialogueCtx(1)),
        index: 0,
        perspective: this.activeChar,
        choiceSightAvailable: this.chars.vivian.unlocked,
      };
      this.emitSnapshot();
      return;
    }
    this.dialogue = null;
    this.phase = 'playing';
    if (choice.action) this.handleDialogueAction(choice.action);
    this.checkQuestCompletions();
    this.saveGame();
    this.emitSnapshot();
  }

  private handleDialogueAction(action: NonNullable<DialogueChoice['action']>): void {
    if (action === 'heal') {
      this.healAll();
      this.addToast('Rested', 'Vitality restored', '#89d9b2');
    } else if (action === 'grant_compass') {
      this.addSharedItem('item_compass', 1);
      this.addToast('Item Acquired', 'Drifting Brass Compass (Shared Pack)', '#e8dfc8');
    } else if (action === 'grant_tonic') {
      this.addSharedItem('item_tonic', 1);
      this.addToast('Item Acquired', '+1 Quiet Salt Tonic [R]', '#89d9b2');
    } else if (action === 'set_flag_clue_1') {
      this.flags.clueEasel = true;
      this.addSharedItem('item_paint_chip', 1);
      this.unlockLore('rec_easel_note');
      audio.playPickup();
    } else if (action === 'set_flag_clue_2') {
      this.flags.cluePage = true;
      this.addSharedItem('item_notebook_page', 1);
      this.unlockLore('rec_notebook_trace');
      audio.playPickup();
    } else if (action === 'complete_jon_echo') {
      this.flags.jonEchoDone = true;
      audio.playPickup();
      this.addToast('Memory Logged', 'Jon sensed two overlapping moments', '#e07a68');
    } else if (action === 'unlock_vivian') {
      if (!this.chars.vivian.unlocked) {
        this.chars.vivian.unlocked = true;
        this.unlockedSet.add('vivian');
        this.markDiscovered('vivian');
        this.refreshStats(true);
        audio.playPuzzleClick(true);
        this.addToast('Vivian Smith Linked [2]', 'Choice-Sight & Auroral Paths now accessible', '#6ad9cf');
      }
    } else if (action === 'unlock_yu') {
      if (!this.chars.yu.unlocked) {
        this.chars.yu.unlocked = true;
        this.unlockedSet.add('yu');
        this.markDiscovered('yu');
        this.refreshStats(true);
        // Open the main lockless door directly beside Yu as proof of his paradox
        const mainSeal = this.world.seals.find((s) => s.id === 'seal_east_main');
        if (mainSeal && !mainSeal.opened) {
          mainSeal.opened = true;
          this.spawnBurst(mainSeal.x + 24, mainSeal.y + 90, '#e8e5dd', 18);
        }
        audio.playPuzzleClick(true);
        this.addToast('Yu Van Goh Linked [3]', 'Impossible seals yield to Irrelevance [E]', '#d8d6cf');
      }
    } else if (action === 'complete_karim_talk') {
      this.flags.karimTalked = true;
      audio.playPickup();
      this.addToast('Karim Recorded', 'Temporal echo clue noted for the buried chamber', '#e0b263');
    } else if (action === 'inspect_chamber_desert') {
      const ch = this.world.chambers.find((c) => c.id === 'chamber_desert');
      if (ch && !ch.discovered) {
        ch.discovered = true;
        this.addSharedItem('item_desert_seal', 1);
        this.unlockLore('rec_desert_chamber');
        this.grantRewards(65, 50);
        audio.playPuzzleClick(true);
      }
    } else if (action === 'inspect_chamber_coast') {
      const ch = this.world.chambers.find((c) => c.id === 'chamber_coast');
      if (ch && !ch.discovered) {
        ch.discovered = true;
        this.addSharedItem('item_tide_token', 1);
        this.unlockLore('rec_cistern_tablet');
        this.grantRewards(60, 45);
        audio.playPuzzleClick(true);
      }
    } else if (action === 'inspect_chamber_observatory') {
      const ch = this.world.chambers.find((c) => c.id === 'chamber_observatory');
      if (ch && !ch.discovered) {
        ch.discovered = true;
        this.flags.observatoryOpened = true;
        this.unlockLore('rec_observatory_ledger');
        this.grantEquipment('eq_viv_orrery');
        this.addSharedItem('item_resonance_dust', 3);
        this.grantRewards(120, 70);
        this.insight += 4;
        audio.playPuzzleClick(true);
        this.addToast('Facility Recorded', 'Sunken Observatory • Thread-Ring recovered (Vivian)', '#6ad9cf');
      }
    } else if (action === 'open_secret_shadow') {
      this.completeSecret('secret_shadow_wall', () => {
        this.flags.tessaWallFound = true;
        this.unlockLore('rec_shadow_canvas');
        this.unlockLore('rec_underlane');
        this.grantEquipment('eq_jon_pendant');
      });
    } else if (action === 'open_secret_grotto') {
      this.completeSecret('secret_waterfall_grotto', () => this.unlockLore('rec_rainforest_ruin'));
    } else if (action === 'open_secret_tide') {
      this.completeSecret('secret_tide_recess', () => {
        this.unlockLore('rec_coast_ledger');
        this.grantEquipment('eq_viv_orrery');
      });
    } else if (action === 'open_secret_mesa') {
      this.completeSecret('secret_mesa_fissure', () => {
        this.unlockLore('rec_fractured_vault');
        this.grantEquipment('eq_yu_threshold');
      });
    } else if (action === 'open_secret_reed') {
      this.completeSecret('secret_reed_path', () => this.unlockLore('rec_cistern_tablet'));
    } else if (action === 'open_secret_sun_stair') {
      this.completeSecret('secret_sun_stair', () => this.unlockLore('rec_sun_stair'));
    } else if (action === 'open_secret_warm_door') {
      this.completeSecret('secret_warm_door', () => this.unlockLore('rec_warm_door'));
    } else if (action === 'pop_accept_quest') {
      this.flags.popQuestAccepted_q_pop_ledger = true;
      this.trackedQuestId = 'q_pop_ledger';
      this.addToast('Errand Accepted', 'A Ledger Out of Place — read the plaza stone', '#e0c285');
      audio.playUi();
    } else if (action === 'chain_accept') {
      if (!this.flags.chainTempleHeard) {
        this.flags.chainTempleHeard = true;
        this.trackedQuestId = 'q_chain_temple';
        this.addToast('Rumour Recorded', 'A Temple No One Mentions — western sand', '#e0c285');
        audio.playPickup();
      }
    } else if (action === 'chain_interpret') {
      if (this.discoveredLore.has('rec_temple_invocation') && !this.flags.chainTempleRead) {
        this.flags.chainTempleRead = true;
        this.unlockLore('rec_temple_reading');
        this.trackedQuestId = 'q_chain_reading';
        this.grantRewards(45, 30);
        this.addToast('Reading Complete', 'The column count is a direction, not a prayer', '#6ad9cf');
        audio.playPuzzleClick(true);
      }
    } else if (action === 'chain_survey') {
      if (this.flags.chainTempleRead && !this.flags.chainSurveyed) {
        this.flags.chainSurveyed = true;
        const sec = this.world.secrets.find((s) => s.id === 'secret_sun_stair');
        if (sec && !sec.discovered) {
          sec.discovered = true;
          this.flags.secretFound_secret_sun_stair = true;
        }
        this.grantRewards(20, 10);
        this.addToast('Survey Marked', 'Oru marks the low sand west of the sun-court', '#8fd6cd');
        audio.playUi();
      }
    } else if (action === 'chain_heal') {
      this.healAll();
      this.addSharedItem('item_tonic', 1);
      this.addToast('Treated', 'Vitality restored • +1 Quiet Salt Tonic', '#89d9b2');
      audio.playPickup();
    } else if (action === 'chain_ledger_copy') {
      if (!this.flags.chainLedgerCopied) {
        this.flags.chainLedgerCopied = true;
        this.trackedQuestId = 'q_chain_ledger';
        this.addToast('Copy Taken', 'Kest’s list — show it to Julian on the coast', '#e0c285');
        audio.playPickup();
      }
    } else if (action === 'chain_deliver') {
      if (this.flags.chainLedgerCopied && !this.flags.chainLedgerDelivered) {
        this.flags.chainLedgerDelivered = true;
        this.unlockLore('rec_ledger_chain');
        this.grantRewards(40, 25);
        this.addToast('Margin Note Written', 'Two households on the list are listed as empty', '#6ad9cf');
        audio.playPickup();
      }
    } else if (action === 'chain_warm_ask') {
      if (!this.flags.warmDoorAsked) {
        this.flags.warmDoorAsked = true;
        this.addToast('Yara Remembers', 'The second house was corrected out of the survey', '#c9b9a0');
        audio.playUi();
      }
    } else if (action === 'chain_warm_answer') {
      if (!this.flags.chainWarmDoorAnswered) {
        this.flags.chainWarmDoorAnswered = true;
        this.unlockLore('rec_warm_answer');
        this.grantRewards(35, 20);
        this.addToast('Page Noted', 'The ledger keeps a page for you, unfinished', '#9fb3b8');
        audio.playPickup();
      }
    } else if (action === 'open_chapter_end') {
      this.chapterCompleted = true;
      this.phase = 'chapter_end';
    }
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || !this.interactPrompt) return;
    const p = this.interactPrompt;
    audio.unlock();
    this.playerAnim = 'interact';
    this.playerAnimTimer = 0.35;
    this.playerAnimDuration = 0.35;

    if (p.kind === 'shift_hint' && p.suggestedChar) {
      this.switchCharacter(p.suggestedChar);
      return;
    }
    if (p.kind === 'shop') {
      this.setPhase('shop');
      return;
    }
    if (p.kind === 'npc') {
      const npc = this.world.npcs.find((n) => n.id === p.id);
      if (!npc) return;
      const first = npc.talkedCount === 0;
      npc.talkedCount++;
      this.cameraFocus = { x: (this.playerX + npc.x) * 0.5, y: (this.playerY + npc.y) * 0.5 - 12, timer: 1.4 };
      if (npc.population) {
        this.openPopulationDialogue(npc);
        return;
      }
      if (npc.characterId) this.markDiscovered(npc.characterId);
      if (first && npc.characterId) {
        this.showIntroCard(npc.characterId);
      }
      this.openDialogue(npc.id, buildDialogue(npc.dialogueId, this.makeDialogueCtx(npc.talkedCount)));
      return;
    }
    if (p.kind === 'clue') {
      const cl = this.world.clues.find((c) => c.id === p.id);
      if (!cl) return;
      this.openDialogue(cl.id, buildDialogue(cl.dialogueId, this.makeDialogueCtx(1)));
      return;
    }
    if (p.kind === 'record') {
      const rec = this.world.records.find((r) => r.id === p.id);
      if (!rec) return;

      // Julian's notebook leaf: the cipher wall stays unreadable without it (no reward, clear feedback).
      if (rec.requiresItemId && (this.sharedItems.get(rec.requiresItemId) ?? 0) <= 0) {
        this.openDialogue(rec.id, [
          {
            speaker: rec.title,
            speakerTitle: rec.isProposal ? 'Inscription • [Proposal]' : 'Inscription',
            portrait: 'tablet',
            toneTag: 'UNDECIPHERED',
            text: rec.surfaceText,
            innerThought:
              'The glyphs stack into sentences that will not resolve. A torn notebook leaf with Julian’s hand might make the language physical enough to read. [Decipherment gated]',
            choices: [{ label: 'Leave the glyphs unread for now.', action: 'close' }],
          },
        ]);
        return;
      }
      // Karim's context: the marks are legible, but their meaning needs his memory of a future event.
      if (rec.requiresFlag && !this.flags[rec.requiresFlag]) {
        this.openDialogue(rec.id, [
          {
            speaker: rec.title,
            speakerTitle: rec.isProposal ? 'Inscription • [Proposal]' : 'Inscription',
            portrait: 'tablet',
            toneTag: 'OUT OF SEQUENCE',
            text: rec.surfaceText,
            innerThought:
              'The marks are clear, but they describe something that has not finished happening. Someone who hears events out of order might place them.',
            choices: [{ label: 'Step back and remember the order.', action: 'close' }],
          },
        ]);
        return;
      }

      const first = !rec.discovered;
      rec.discovered = true;
      rec.revealed = true;
      this.discoveredLore.add(rec.id);
      if (first) {
        this.insight += 3;
        this.grantRewards(40, 20);
        audio.playPickup();
        this.addToast('Record Collected', rec.title, '#e8d49c');
      }
      this.checkQuestCompletions();
      const truth = this.computeTruth();
      // Jon's overlapping timelines can read both versions of a dual-layer stone regardless of Truth.
      const jonDual = rec.dualReadingForJon && this.activeChar === 'jon';
      const body = truth >= rec.truthThreshold || jonDual ? `${rec.surfaceText}\n\n${rec.contradictionText}` : rec.surfaceText;
      const sight = rec.choiceSightHint
        ? `Choice-Sight (possibility, not certainty): ${rec.choiceSightHint}`
        : undefined;
      this.openDialogue(rec.id, [
        {
          speaker: rec.title,
          speakerTitle: rec.isProposal ? 'Historical Record • [Proposal]' : 'Historical Record',
          portrait: 'tablet',
          toneTag: jonDual ? 'TWO READINGS · JON' : rec.requiresItemId ? 'DECIPHERED · JULIAN' : undefined,
          text: body,
          innerThought: sight,
          choices: [{ label: 'Close', action: 'close' }],
        },
      ]);
      this.saveGame();
      return;
    }
    if (p.kind === 'waystone') {
      const ws = this.world.waystones.find((w) => w.id === p.id);
      if (!ws) return;
      ws.discovered = true;
      this.healAll();
      audio.playPickup();
      this.zones.push({ x: ws.x, y: ws.y, radius: 12, maxRadius: 110, kind: 'heal', color: '#6ad9cf', life: 0.55, maxLife: 0.55 });
      this.addToast(`${ws.name} Attuned`, 'Vitality restored & progress saved', '#6ad9cf');
      this.saveGame();
      return;
    }
    if (p.kind === 'puzzle') {
      const node = this.world.puzzles.find((n) => n.id === p.id);
      if (!node || this.world.solvedPuzzles.has(node.puzzleId)) return;
      const resolution = resolvePuzzlePress(this.world.puzzles, this.world.solvedPuzzles, this.world.puzzleProgress, node.id);
      const solvedNow = resolution.solvedNow;
      const feedback = resolution.feedback;
      if (resolution.reset) this.spawnText(node.x, node.y - 58, 'OUT OF ORDER', '#e0b263', 1.0);

      audio.playPuzzleClick(solvedNow);
      this.spawnBurst(node.x, node.y - 24, solvedNow ? '#7ee6b2' : '#e8d49c', solvedNow ? 16 : 6);
      if (solvedNow) {
        this.world.solvedPuzzles.add(node.puzzleId);
        this.insight += 4;
        this.grantRewards(65, 40);
        if (node.puzzleId === 'puz_settlement_sun') {
          const cache = this.world.treasures.find((t) => t.id === 'tr_settle_puz');
          if (cache) cache.revealed = true;
          this.addToast('Sundial Aligned', 'A hidden cache appeared south of the marker', '#7ee6b2');
        } else if (node.puzzleId === 'puz_desert_chamber') {
          this.addToast('Chamber Unsealed', 'Stone steps revealed beneath the monument', '#e0b263');
        } else if (node.puzzleId === 'puz_coast_sluice') {
          this.addToast('Sluice Lowered', 'Stepping stones emerged across the channel', '#6ad9cf');
        } else if (node.puzzleId === 'puz_echo_stones') {
          this.addToast('The Stones Answer', 'The dry cenote floor folds open beneath the roots', '#a8f0c8');
        } else if (node.puzzleId === 'puz_mirror_pair') {
          this.addToast('Mirrors Remembered', 'All three plates now hold the same angle', '#dcd4e6');
        }
        this.saveGame();
      } else if (feedback) {
        this.spawnText(node.x, node.y - 54, feedback, '#e8dfc8', 0.95);
      } else {
        const roman = ['I', 'II', 'III'][node.state] ?? `${node.state + 1}`;
        this.spawnText(node.x, node.y - 54, `ALIGN ${roman}`, '#e8dfc8', 0.9);
      }
      this.emitSnapshot();
      return;
    }
    if (p.kind === 'chamber') {
      const ch = this.world.chambers.find((c) => c.id === p.id);
      if (!ch) return;
      if (ch.requiresPuzzle && !this.world.solvedPuzzles.has(ch.requiresPuzzle)) {
        this.addToast('Entrance Sealed', 'Solve the nearby mechanism first', '#c8c0b0');
        return;
      }
      this.openDialogue(ch.id, buildDialogue(ch.id, this.makeDialogueCtx(1)));
      return;
    }
    if (p.kind === 'secret') {
      const sec = this.world.secrets.find((s) => s.id === p.id);
      if (!sec || sec.opened) return;
      this.openDialogue(sec.id, buildDialogue(sec.id, this.makeDialogueCtx(1)));
      return;
    }
    if (p.kind === 'dungeon_puzzle') {
      const dungeon = this.getActiveDungeon();
      if (!dungeon) return;
      const node = dungeon.puzzles.find((n) => n.id === p.id);
      if (!node) return;
      if (this.flags[`puzzleSolved_${node.puzzleId}`]) return;
      const group = dungeon.puzzles.filter((n) => n.puzzleId === node.puzzleId);
      node.state = (node.state + 1) % node.maxStates;
      this.flags[`dungeonPuzzle_${dungeon.id}_${node.id}`] = node.state as unknown as boolean;
      audio.playPuzzleClick(false);
      const solved = group.every((n) => n.state === n.targetState);
      if (solved) {
        this.flags[`puzzleSolved_${node.puzzleId}`] = true;
        for (const n of group) {
          n.state = n.targetState;
          this.flags[`dungeonPuzzle_${dungeon.id}_${n.id}`] = n.state as unknown as boolean;
        }
        this.grantRewards(60, 40);
        audio.playPuzzleClick(true);
        this.addToast('Mechanism Aligned', node.puzzleId.replace(/_/g, ' '), '#7ee6b2');
      } else {
        this.spawnText(node.x, node.y - 46, ['I', 'II', 'III'][node.state] ?? `${node.state + 1}`, '#e8dfc8', 0.9);
      }
      this.saveGame();
      this.emitSnapshot();
      return;
    }
    if (p.kind === 'dungeon' || p.kind === 'dungeon_entry') {
      const dungeonId = p.kind === 'dungeon' ? p.id : (p as { dungeonId?: string }).dungeonId ?? p.id;
      this.enterDungeon(dungeonId);
      return;
    }
    if (p.kind === 'dungeon_exit') {
      this.exitDungeon();
      return;
    }
    if (p.kind === 'dungeon_door') {
      const dungeon = this.getActiveDungeon();
      if (!dungeon) return;
      const door = dungeon.doors.find((d) => d.id === p.id) ?? dungeon.exteriorDoors.find((d) => d.id === p.id);
      if (!door || door.opened) return;
      const canOpen =
        (!door.requiredKey || (this.sharedItems.get(door.requiredKey) ?? 0) > 0) &&
        (!door.requiredPuzzle || this.flags[`puzzleSolved_${door.requiredPuzzle}`]) &&
        (!door.requiredFlag || !!this.flags[door.requiredFlag]);
      if (canOpen) {
        door.opened = true;
        this.flags[`doorOpened_${door.id}`] = true;
        this.flags[`dungeonOpened_${dungeon.id}_${door.id}`] = true;
        for (const outer of dungeon.exteriorDoors) {
          if (outer.id === door.id) outer.opened = true;
        }
        audio.playPickup();
        this.spawnBurst(door.x + door.w * 0.5, door.y + door.h * 0.5, door.color, 12);
        this.addToast('Door Opened', door.id, door.color);
        this.saveGame();
      } else if (door.requiredKey) {
        this.addToast('Locked', `Requires ${door.requiredKey}`, '#8d8578');
      } else if (door.requiredPuzzle) {
        this.addToast('Sealed by Mechanism', 'Align its puzzle to open', '#d8c9a6');
      } else if (door.requiredFlag) {
        this.addToast('Hidden Door', door.id === 'door_secret_hidden' ? 'Read the map in the eastern archive.' :
          door.id === 'door_secret_vault' ? 'Read the prayer in the inner sanctum.' : 'Observe the wall at the correct angle', '#6e6a62');
      }
      return;
    }
    if (p.kind === 'dungeon_collectible') {
      const dungeon = this.getActiveDungeon();
      if (!dungeon) return;
      this.collectDungeonItem(dungeon, p.id);
      return;
    }
    if (p.kind === 'seal') {
      const s = this.world.seals.find((x) => x.id === p.id);
      if (!s || s.opened) return;
      if (this.activeChar === 'yu') {
        this.openSeal(s);
      } else if (this.chars.yu.unlocked) {
        this.switchCharacter('yu');
      } else {
        this.addToast('Impossible Seal', 'No keyhole or hinge. Speak with the quiet stranger nearby.', '#d8d6cf');
      }
      return;
    }
    if (p.kind === 'anomaly') {
      const st = this.world.sites.find((x) => x.id === p.id);
      if (!st || st.stabilized || st.active) return;
      st.active = true;
      audio.playAnomaly();
      this.shakeMag = 8;
      // Spawn clear of the site marker so the boss silhouette stays readable.
      const elite = createEnemy(`elite_${st.id}_${Date.now()}`, st.eliteKind, st.region, st.x, st.y + 150, st.id);
      // Encounter difficulty scales gently with player level (elite + escort), preserving early-game fairness
      const lvlScale = 1 + (this.level - 1) * 0.07;
      elite.maxHp = Math.round(elite.maxHp * lvlScale);
      elite.hp = elite.maxHp;
      elite.maxWard = Math.round(elite.maxWard * lvlScale);
      elite.ward = elite.maxWard;
      elite.damage += Math.floor((this.level - 1) * 0.6);
      this.world.enemies.push(elite);
      this.world.enemies.push(createEnemy(`vec_${Date.now()}`, 'vector_drone', st.region, st.x - 95, st.y + 42, st.id));
      this.zones.push({ x: st.x, y: st.y, radius: 18, maxRadius: 200, kind: 'stabilize', color: st.color, life: 0.7, maxLife: 0.7 });
      this.addToast(st.eliteName, 'Elite Anomaly Encounter', st.color);
      this.emitSnapshot();
      return;
    }
    if (p.kind === 'confluence') {
      this.openDialogue('confluence_gate', buildDialogue('confluence_gate', this.makeDialogueCtx(1)));
    }
  }

  public triggerAbilityFromHud(): void {
    if (this.phase === 'playing') this.useAbility();
  }

  // === INPUT ===

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private handleResize = (): void => {
    // Use a CSS-pixel backing store to bound software rendering costs.
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
  };

  private handleContextMenu = (e: MouseEvent): void => e.preventDefault();

  private handleMouseMove = (e: MouseEvent): void => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    this.mouseActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    audio.unlock();
    if (this.phase !== 'playing') return;
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    this.mouseActive = true;
    this.aimAtMouse();

    if (e.button === 0) {
      if (this.interactPrompt && this.interactPrompt.kind !== 'shift_hint') {
        const wmx = this.cameraX + (this.mouseX - this.width * 0.5);
        const wmy = this.cameraY + (this.mouseY - this.height * 0.5);
        const nearEnemy = this.world.enemies.some((en) => !en.dead && en.state !== 'dying' && Math.hypot(en.x - wmx, en.y - wmy) < 85);
        if (!nearEnemy && Math.hypot(wmx - this.interactPrompt.x, wmy - (this.interactPrompt.y - 24)) < 58) {
          this.triggerInteract();
          return;
        }
      }
      this.mouseDown = true;
      this.performAttack();
    } else if (e.button === 2) {
      this.useAbility();
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    audio.unlock();

    if (this.phase === 'dialogue') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyF') {
        const line = this.dialogue?.lines[this.dialogue.index];
        if (line && (!line.choices || line.choices.length === 0)) this.advanceDialogue();
        else if (line?.choices?.length === 1) this.chooseDialogue(line.choices[0]);
      }
      return;
    }

    if (this.phase === 'title' || this.phase === 'defeated' || this.phase === 'chapter_end') return;

    if (code === 'Escape') { this.setPhase(this.phase === 'playing' ? 'paused' : 'playing'); return; }
    if (code === 'KeyM') { this.setPhase(this.phase === 'map' ? 'playing' : 'map'); return; }
    if (code === 'KeyI' || code === 'KeyC') { this.setPhase(this.phase === 'inventory' ? 'playing' : 'inventory'); return; }
    if (code === 'KeyL' || code === 'KeyJ') { this.setPhase(this.phase === 'codex' ? 'playing' : 'codex'); return; }

    if (this.phase !== 'playing') return;
    this.keys.add(code);

    if (code === 'Digit1') this.switchCharacter('jon');
    else if (code === 'Digit2') this.switchCharacter('vivian');
    else if (code === 'Digit3') this.switchCharacter('yu');
    else if (code === 'KeyQ' || code === 'Tab') this.contextualShift();
    else if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') this.performDodge();
    else if (code === 'KeyE' || code === 'KeyK') this.useAbility();
    else if (code === 'KeyF') this.triggerInteract();
    else if (code === 'KeyR') this.useSharedItem('item_tonic');
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  // === UPDATE LOOP ===

  private update(dt: number): void {
    this.time += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }
    if (this.introCardTimer > 0) {
      this.introCardTimer -= dt;
      if (this.introCardTimer <= 0) {
        this.introCard = null;
        this.emitSnapshot();
      }
    }
    if (this.whisperTimer > 0) {
      this.whisperTimer -= dt;
      if (this.whisperTimer <= 0) this.whisper = null;
    }
    if (this.toasts.length > 0) {
      for (const t of this.toasts) t.timer -= dt;
      const before = this.toasts.length;
      this.toasts = this.toasts.filter((t) => t.timer > 0);
      if (this.toasts.length !== before) this.emitSnapshot();
    }

    if (this.phase === 'title') {
      this.cameraX = 2400 + Math.sin(this.time * 0.2) * 48;
      this.cameraY = 2435 + Math.cos(this.time * 0.16) * 26;
      this.idleLookOffset = Math.sin(this.time * 0.65) * 0.55;
      return;
    }

    if (this.phase === 'dialogue') {
      if (this.cameraFocus) {
        const lerp = 1 - Math.exp(-5 * dt);
        this.cameraX += (this.cameraFocus.x - this.cameraX) * lerp;
        this.cameraY += (this.cameraFocus.y - this.cameraY) * lerp;
      }
      this.shiftFlash = Math.max(0, this.shiftFlash - dt * 2.2);
      return;
    }

    if (this.phase !== 'playing') return;

    this.playTime += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateShake(dt);
      return;
    }

    // Death collapse transition animation
    if (this.playerAnim === 'death') {
      this.playerDeathProgress += dt * 1.9;
      if (this.playerDeathProgress >= 1) {
        const survivor = PLAYABLE_ORDER.find((id) => this.chars[id].unlocked && !this.chars[id].downed);
        if (survivor) {
          this.switchCharacter(survivor, true);
          this.playerInvuln = 1.0;
          this.addToast('Perspective Shifted', `${PLAYABLE_CHARACTERS[survivor].name} stepped forward`, PLAYABLE_CHARACTERS[survivor].accentColor);
        } else {
          this.phase = 'defeated';
          this.keys.clear();
          this.mouseDown = false;
          this.emitSnapshot();
        }
      }
      return;
    }

    // Timers
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
    this.playerAnimTimer = Math.max(0, this.playerAnimTimer - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
    this.shiftSurgeWindow = Math.max(0, this.shiftSurgeWindow - dt);
    this.counterWindow = Math.max(0, this.counterWindow - dt);
    this.attackBuffer = Math.max(0, this.attackBuffer - dt);
    // Blocking (hold Alt): braced guard that greatly reduces damage; well-timed blocks perfect-block
    const wantBlock =
      (this.keys.has('AltLeft') || this.keys.has('AltRight')) &&
      this.dashTimer <= 0 &&
      this.playerAnim !== 'ability' &&
      this.playerAnim !== 'attack';
    if (wantBlock && !this.blocking) this.lastBlockStart = this.time;
    this.blocking = wantBlock;
    if (this.attackBuffer > 0 && this.attackCooldown <= 0 && this.dashTimer <= 0) {
      this.attackBuffer = 0;
      this.performAttack();
    }
    this.shiftFlash = Math.max(0, this.shiftFlash - dt * 2.5);
    if (this.shiftTransition && this.shiftTransition.active) {
      this.shiftTransition.timer -= dt;
      if (this.shiftTransition.timer <= 0) {
        this.shiftTransition.active = false;
      }
    }
    if (this.comboReset > 0) {
      this.comboReset -= dt;
      if (this.comboReset <= 0) this.comboStep = 0;
    }

    // Passive off-field recovery & Jon's Pressure decay/floor
    for (const id of PLAYABLE_ORDER) {
      const c = this.chars[id];
      c.abilityTimer = Math.max(0, c.abilityTimer - dt);
      if (id !== this.activeChar && c.unlocked && !c.downed && c.hp < c.maxHp) {
        c.hp = Math.min(c.maxHp, c.hp + dt * 3.0);
      }
      const lowHpFloor = id === 'jon' ? Math.max(0, (1 - c.hp / Math.max(1, c.maxHp)) * 85) : 0;
      c.pressure = Math.max(lowHpFloor, c.pressure - dt * 7);
    }

    this.updatePlayerMovement(dt);

    if (this.mouseDown && this.attackCooldown <= 0) {
      this.aimAtMouse();
      this.performAttack();
    }

    // Bridge linger timers so player never gets dropped mid-crossing
    if (!this.interior.activeId) for (const b of this.world.bridges) {
      const on =
        this.playerX > b.x - 10 &&
        this.playerX < b.x + b.w + 10 &&
        this.playerY > b.y - 10 &&
        this.playerY < b.y + b.h + 10;
      if (on) b.lingerTimer = Math.max(b.lingerTimer, 1.8);
      else b.lingerTimer = Math.max(0, b.lingerTimer - dt);
    }
    for (const s of this.world.seals) s.hitFlash = Math.max(0, s.hitFlash - dt);

    const inDungeon = !!this.interior.activeId;

    // Modular region streaming check (every 0.6s) — overworld only.
    this.streamTimer -= dt;
    if (this.streamTimer <= 0 && !inDungeon) {
      this.streamTimer = 0.6;
      updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
    }

    // Progressive world-map fog reveal (every 0.35s) — overworld only.
    this.fogTimer -= dt;
    if (this.fogTimer <= 0 && !inDungeon) {
      this.fogTimer = 0.35;
      revealFogAt(this.world, this.playerX, this.playerY, 360);
    }

    // Region transition & first-visit whisper (suppressed inside dungeons)
    if (!inDungeon) {
      const r = getRegionAt(this.playerX, this.playerY);
      if (r !== this.region) {
        this.region = r;
        audio.setRegion(r);
        this.showBanner(r);
        if (!this.visitedRegions.has(r)) {
          const w = REGION_WHISPERS[r];
          this.whisper = { id: ++this.whisperSeq, speaker: w.speaker, text: w.text, color: w.color };
          this.whisperTimer = 5.4;
          this.visitedRegions.add(r);
        }
      }
    }

    // Subtle periodic environmental reality events (controlled, never overwhelming)
    if (!inDungeon) this.updateAmbientEvents(dt);

    // Discover landmarks, waystones, treasures (overworld only)
    if (!inDungeon) {
      this.checkAutoDiscoveries();
      // Observation-driven concealed passages (no map markers)
      this.updateSecretDiscovery();
    }

    // Update 4-category enemy AI (interior rooms use their own encounter pool)
    const enemyPool = inDungeon ? this.getInteriorEnemies() : this.world.enemies;
    updateEnemiesAI(enemyPool, dt, {
      playerX: this.playerX,
      playerY: this.playerY,
      playerSpeed: Math.hypot(this.playerVx, this.playerVy),
      canSee: (x1, y1, x2, y2) => this.hasLineOfSight(x1, y1, x2, y2),
      onSpawnOrb: (x, y, a, spd, dmg, col) => this.spawnProjectile(x, y, a, spd, dmg, 'enemy', col, 0),
      onTelegraphCircle: (x, y, rad, dur, dmg) => {
        this.zones.push({ x, y, radius: rad, maxRadius: rad, kind: 'telegraph_circle', color: '#e06458', life: dur, maxLife: dur, damage: dmg, owner: 'enemy' });
      },
      onTelegraphLine: (x, y, ang, len, dur) => {
        this.zones.push({ x, y, radius: 14, maxRadius: 14, kind: 'telegraph_line', color: '#e06458', angle: ang, length: len, life: dur, maxLife: dur, owner: 'enemy' });
      },
      onDamagePlayer: (dmg, srcX) => this.damagePlayer(dmg, srcX),
      onPlayCharge: () => audio.playEnemyCharge(),
      resolveCollision: (x, y, rad) => this.resolveCollisions(x, y, rad, false),
      sameRegion: (x1, y1, x2, y2) => getRegionAt(x1, y1) === getRegionAt(x2, y2),
    });

    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updatePools(dt);
    this.updatePopulation(dt);
    this.updatePrompts();

    if (this.interior.activeId) {
      this.checkDungeonRoomEntered();
      this.updateDungeonTraps(dt);
    }

    // Smooth camera
    let tx = this.playerX + this.playerVx * 0.14;
    let ty = this.playerY + this.playerVy * 0.14 - 16;
    if (this.cameraFocus) {
      this.cameraFocus.timer -= dt;
      tx = this.cameraFocus.x;
      ty = this.cameraFocus.y;
      if (this.cameraFocus.timer <= 0) this.cameraFocus = null;
    } else if (this.mouseActive) {
      tx += (this.mouseX - this.width * 0.5) * 0.06;
      ty += (this.mouseY - this.height * 0.5) * 0.06;
    }
    const lerp = 1 - Math.exp(-8 * dt);
    this.cameraX += (tx - this.cameraX) * lerp;
    this.cameraY += (ty - this.cameraY) * lerp;
    this.updateShake(dt);

    const inCombat = this.world.enemies.some((e) => !e.dead && e.state !== 'dying' && Math.hypot(e.x - this.playerX, e.y - this.playerY) < 420);
    audio.updateAmbient(dt, inCombat);

    this.snapshotTimer -= dt;
    if (this.snapshotTimer <= 0) {
      this.snapshotTimer = 0.095;
      this.emitSnapshot();
    }
  }

  private updatePlayerMovement(dt: number): void {
    const def = PLAYABLE_CHARACTERS[this.activeChar];
    const stats = this.getStats(this.activeChar);
    const walkMod = this.keys.has('ControlLeft') || this.keys.has('AltLeft');

    let ix = 0;
    let iy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      if (!this.mouseDown) this.playerFacing = Math.atan2(iy, ix);
    }

    const wetZone = this.interior.activeId ? null : waterAt(this.playerX, this.playerY, this.world.water);
    const wading = !!wetZone && wetZone.kind !== 'chasm';

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const spd = wading ? 540 : 760;
      this.playerVx = this.dashDirX * spd;
      this.playerVy = this.dashDirY * spd;
      this.playerAnim = 'dodge';
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0 && this.quality !== 'low') {
        this.afterimageTimer = 0.04;
        this.afterimages.push({
          x: this.playerX,
          y: this.playerY,
          facing: this.playerFacing,
          character: this.activeChar,
          color: def.accentColor,
          life: 0.22,
          maxLife: 0.22,
          offsetX: this.activeChar === 'jon' ? (Math.random() - 0.5) * 8 : 0,
        });
      }
    } else {
      const maxSpd = (walkMod ? def.walkSpeed : stats.speed) * (wading ? 0.55 : 1);
      const accel = 1 - Math.exp(-15 * dt);
      this.playerVx += (ix * maxSpd - this.playerVx) * accel;
      this.playerVy += (iy * maxSpd - this.playerVy) * accel;
    }

    const spd = Math.hypot(this.playerVx, this.playerVy);
    if (this.dashTimer <= 0 && this.playerAnimTimer <= 0) {
      if (spd > 175) {
        this.playerAnim = 'run';
        this.idleTime = 0;
        this.idleAdjust = 0;
      } else if (spd > 24) {
        this.playerAnim = 'walk';
        this.idleTime = 0;
        this.idleAdjust = 0;
      } else {
        this.playerAnim = 'idle';
        this.idleTime += dt;
        // Subtle idle look-around & periodic scarf/coat adjustment
        this.idleLookOffset = this.idleTime > 1.2 ? Math.sin(this.idleTime * 0.9) * 0.7 : 0;
        const cycle = this.idleTime % 7.5;
        this.idleAdjust = cycle > 5.4 && cycle < 6.4 ? Math.sin((cycle - 5.4) * Math.PI) : 0;
      }
    }

    // Expressive face state
    const rt = this.chars[this.activeChar];
    if (this.playerHitFlash > 0) this.playerExpr = 'hurt';
    else if (this.playerAnim === 'attack' || this.playerAnim === 'ability') this.playerExpr = rt.pressure > 50 ? 'strained' : 'focused';
    else if (rt.hp / rt.maxHp < 0.32) this.playerExpr = 'exhausted';
    else if (this.interactPrompt || this.playerAnim === 'interact') this.playerExpr = 'observant';
    else this.playerExpr = 'neutral';

    if (spd > 150 && this.dashTimer <= 0 && !wading) {
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.34;
        if (this.activeChar !== 'yu') audio.playStep(); // Yu walks almost silently!
      }
    }

    // Keep a low-frame-rate dash from crossing a closed gate in one step.
    const steps = this.interior.activeId === 'dungeon_sanctum'
      ? Math.max(1,Math.ceil(Math.hypot(this.playerVx,this.playerVy)*dt/10)) : 1;
    for (let i=0;i<steps;i++) {
      const res = this.resolveCollisions(this.playerX + this.playerVx*dt/steps,
        this.playerY + this.playerVy*dt/steps, this.playerRadius, true);
      this.playerX = res.x;
      this.playerY = res.y;
    }

    if (this.quality !== 'low') {
      this.scarfTrail.push({ x: this.playerX, y: this.playerY });
      if (this.scarfTrail.length > 7) this.scarfTrail.shift();
    } else {
      this.scarfTrail.length = 0;
    }
  }

  private resolveCollisions(x: number, y: number, radius: number, isPlayer: boolean): { x: number; y: number } {
    // Inside a dungeon the overworld props are irrelevant: clamp to the interior footprint.
    const dg = this.getActiveDungeon();
    if (dg?.id === 'dungeon_sanctum') return sanctumPosition(dg, x, y, radius);
    if (dg) {
      const b = getDungeonBounds(dg);
      const pad = 18 + radius;
      return {
        x: Math.max(b.minX + pad, Math.min(b.maxX - pad, x)),
        y: Math.max(b.minY + pad, Math.min(b.maxY - pad, y)),
      };
    }
    const m = 200;
    x = Math.max(m, Math.min(WORLD_SIZE - m, x));
    y = Math.max(m, Math.min(WORLD_SIZE - m, y));

    // Central marker plinth
    const mdx = x - 2400;
    const mdy = y - 2400;
    const md = Math.hypot(mdx, mdy);
    const minM = 34 + radius;
    if (md < minM && md > 0.001) {
      x = 2400 + (mdx / md) * minM;
      y = 2400 + (mdy / md) * minM;
    }

    // Active bridges with smooth rail clamping
    let onBridge = false;
    if (isPlayer) {
      for (const b of this.world.bridges) {
        const solid =
          b.kind === 'wood' ||
          b.kind === 'stone' ||
          (b.kind === 'overlap' && this.activeChar === 'jon') ||
          (b.kind === 'auroral' && this.activeChar === 'vivian') ||
          (b.kind === 'sluice' && !!b.puzzleId && this.world.solvedPuzzles.has(b.puzzleId)) ||
          b.lingerTimer > 0;
        if (!solid) continue;
        if (b.orientation === 'horizontal') {
          if (x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 18 && y <= b.y + b.h + 18) {
            onBridge = true;
            if (x > b.x + 20 && x < b.x + b.w - 20) {
              y = Math.max(b.y + radius * 0.7, Math.min(b.y + b.h - radius * 0.7, y));
            }
            break;
          }
        } else {
          if (y >= b.y - 4 && y <= b.y + b.h + 4 && x >= b.x - 18 && x <= b.x + b.w + 18) {
            onBridge = true;
            if (y > b.y + 20 && y < b.y + b.h - 20) {
              x = Math.max(b.x + radius * 0.7, Math.min(b.x + b.w - radius * 0.7, x));
            }
            break;
          }
        }
      }
    }

    if (!onBridge) {
      for (const w of this.world.water) {
        // Rivers, oasis, sea and wetlands can be waded. Only open chasms stay solid.
        if (w.kind !== 'chasm') continue;
        const r = this.pushOutRect(x, y, radius, w.x, w.y, w.w, w.h);
        x = r.x;
        y = r.y;
      }
    }

    for (const s of this.world.seals) {
      if (s.opened) continue;
      const r = this.pushOutRect(x, y, radius, s.x, s.y, s.w, s.h);
      x = r.x;
      y = r.y;
    }

    // Spatial hash grid check (only loaded regions!)
    const cx0 = Math.floor((x - radius - 52) / PROP_GRID_CELL);
    const cx1 = Math.floor((x + radius + 52) / PROP_GRID_CELL);
    const cy0 = Math.floor((y - radius - 52) / PROP_GRID_CELL);
    const cy1 = Math.floor((y + radius + 52) / PROP_GRID_CELL);
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const bucket = this.world.propGrid.get(getPropGridKey(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          const dx = x - p.x;
          const dy = y - p.y;
          const minD = p.radius + radius;
          if (Math.abs(dx) > minD || Math.abs(dy) > minD) continue;
          const dSq = dx * dx + dy * dy;
          if (dSq < minD * minD && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            x = p.x + (dx / d) * minD;
            y = p.y + (dy / d) * minD;
          }
        }
      }
    }

    return { x, y };
  }

  private pushOutRect(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number): { x: number; y: number } {
    const qx = Math.max(rx, Math.min(cx, rx + rw));
    const qy = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - qx;
    const dy = cy - qy;
    const dSq = dx * dx + dy * dy;
    if (dSq < r * r) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        return { x: qx + (dx / d) * r, y: qy + (dy / d) * r };
      }
      const left = Math.abs(cx - rx);
      const right = Math.abs(rx + rw - cx);
      const top = Math.abs(cy - ry);
      const bottom = Math.abs(ry + rh - cy);
      const m = Math.min(left, right, top, bottom);
      if (m === left) return { x: rx - r, y: cy };
      if (m === right) return { x: rx + rw + r, y: cy };
      if (m === top) return { x: cx, y: ry - r };
      return { x: cx, y: ry + rh + r };
    }
    return { x: cx, y: cy };
  }

  private aimAtMouse(): void {
    const wx = this.cameraX + (this.mouseX - this.width * 0.5);
    const wy = this.cameraY + (this.mouseY - this.height * 0.5);
    this.playerFacing = Math.atan2(wy - this.playerY, wx - this.playerX);
  }

  private performDodge(): void {
    if (this.dashCooldown > 0 || this.dashTimer > 0 || this.playerAnim === 'death') return;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.playerFacing);
      dy = Math.sin(this.playerFacing);
    } else {
      const l = Math.hypot(dx, dy);
      dx /= l;
      dy /= l;
    }

    // Perfect evade: the dodge starts just before an enemy attack reaches the player.
    const nearThreat = this.hasIncomingThreat();

    this.dashDirX = dx;
    this.dashDirY = dy;
    this.dashTimer = 0.16;
    this.dashCooldown = nearThreat ? this.dashMaxCooldown * 0.55 : this.dashMaxCooldown;
    this.playerInvuln = Math.max(this.playerInvuln, nearThreat ? 0.36 : 0.26);
    this.playerAnim = 'dodge';
    this.playerAnimTimer = 0.2;
    this.playerAnimDuration = 0.2;
    audio.playDodge(nearThreat);

    if (nearThreat) {
      this.perfectEvadeCount++;
      this.hitstopTimer = 0.055;
      this.counterWindow = 2.0; // next successful hit becomes a counterattack
      const rt = this.chars[this.activeChar];
      rt.abilityTimer = Math.max(0, rt.abilityTimer - 1.1);
      if (this.activeChar === 'jon') rt.pressure = Math.min(100, rt.pressure + 24);
      this.spawnText(this.playerX, this.playerY - 54, 'PERFECT EVADE', '#ffe8a6', 1.15);
      this.spawnBurst(this.playerX, this.playerY - 14, '#ffe8a6', 14);
      this.spawnBurst(this.playerX, this.playerY - 14, PLAYABLE_CHARACTERS[this.activeChar].accentColor, 8);
    } else {
      this.normalDodgeCount++;
    }
  }

  /** True only when an enemy attack is about to reach the player right now. */
  private hasIncomingThreat(): boolean {
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active || pr.owner !== 'enemy') continue;
      const dx = this.playerX - pr.x;
      const dy = this.playerY - pr.y;
      if (Math.hypot(dx, dy) > 92) continue;
      if (dx * pr.vx + dy * pr.vy > 0) return true; // projectile is heading toward the player
    }
    for (let i = 0; i < this.zones.length; i++) {
      const z = this.zones[i];
      if (z.owner !== 'enemy' || z.kind !== 'telegraph_circle' || z.triggered) continue;
      if (z.life > 0.25) continue;
      if (Math.hypot(this.playerX - z.x, this.playerY - z.y) <= z.maxRadius + 24) return true;
    }
    for (let i = 0; i < this.world.enemies.length; i++) {
      const e = this.world.enemies[i];
      if (e.dead || e.state === 'dying') continue;
      const dx = this.playerX - e.x;
      const dy = this.playerY - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const aimedAtPlayer = Math.cos(e.attackAngle) * (dx / d) + Math.sin(e.attackAngle) * (dy / d) > 0;
      if (e.state === 'charge' && d < 110 && aimedAtPlayer) return true;
      if (e.state === 'windup' && e.stateTimer <= 0.22 && d < 170 && aimedAtPlayer) return true;
    }
    return false;
  }

  private performAttack(): void {
    if (this.attackCooldown > 0) {
      // Input buffering: a press slightly before cooldown ends queues the next swing
      if (this.attackCooldown <= 0.14) this.attackBuffer = 0.16;
      return;
    }
    if (this.playerAnim === 'death') return;
    const c = this.activeChar;
    const def = PLAYABLE_CHARACTERS[c];
    const rt = this.chars[c];
    const stats = this.getStats(c);
    const combo = this.comboStep;
    this.activeComboStep = combo;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboReset = 1.05;
    const animDur = combo === 2 ? 0.28 : 0.23;
    this.playerAnim = 'attack';
    this.playerAnimTimer = animDur;
    this.playerAnimDuration = animDur;

    const pBonus = c === 'jon' ? 1 + (rt.pressure / 100) * 0.45 : 1;
    this.attackCooldown = def.attackCooldown * (combo === 2 ? 1.18 : 1) * (c === 'jon' ? 1 - (rt.pressure / 100) * 0.14 : 1);
    audio.playAttack(c, combo, rt.pressure);

    if (c === 'jon') {
      // Physical heavy 3-hit Duality Strike (scales under Pressure!)
      const fin = combo === 2;
      const hasBlade = rt.equipped.weapon === 'eq_jon_blade';
      const reach = (fin ? 96 : 80) + (hasBlade ? 8 : 0);
      const arc = fin ? Math.PI * 1.3 : Math.PI * 0.92;
      this.playerVx += Math.cos(this.playerFacing) * (fin ? 220 : 125);
      this.playerVy += Math.sin(this.playerFacing) * (fin ? 220 : 125);
      this.spawnSlash(this.playerX + Math.cos(this.playerFacing) * 14, this.playerY + Math.sin(this.playerFacing) * 14, this.playerFacing, arc, reach * 0.78, '#e8e2d5', '#e07a68', combo === 1, 'duality', fin, rt.equipped.weapon);
      this.applyMelee(reach, arc, Math.round(stats.damage * (fin ? 1.42 : 1) * pBonus), 'jon', fin);
    } else if (c === 'vivian') {
      // Branching Lance: 3rd shot forks into alternate auroral paths
      const spd = 620 * (1 + (this.upgrades.viv_precision ?? 0) * 0.1);
      const angles = combo === 2 ? [-0.24, 0, 0.24] : [0];
      for (const off of angles) {
        this.spawnProjectile(this.playerX, this.playerY, this.playerFacing + off, spd, Math.round(stats.damage * (combo === 2 ? 0.9 : 1)), 'player', '#6ad9cf', combo === 2 ? 1 : 0, 'vivian', rt.equipped.weapon);
      }
    } else {
      // Yu Van Goh: restrained Hollow Sweep that mutes enemies & strips wards
      const fin = combo === 2;
      const reach = (fin ? 108 : 92) * (1 + (this.upgrades.yu_sweep ?? 0) * 0.08);
      const arc = fin ? Math.PI * 1.4 : Math.PI * 1.05;
      this.playerVx += Math.cos(this.playerFacing) * 95;
      this.playerVy += Math.sin(this.playerFacing) * 95;
      this.spawnSlash(this.playerX + Math.cos(this.playerFacing) * 14, this.playerY + Math.sin(this.playerFacing) * 14, this.playerFacing, arc, reach * 0.8, '#e8e5dd', '#121418', combo === 1, 'null', fin, rt.equipped.weapon);
      this.applyMelee(reach, arc, Math.round(stats.damage * (fin ? 1.32 : 1)), 'yu', fin);
    }
  }

  private applyMelee(reach: number, arc: number, dmg: number, char: PlayableCharacterId, heavy: boolean): void {
    let hit = false;
    for (const en of this.world.enemies) {
      if (en.dead || en.state === 'dying') continue;
      const dx = en.x - this.playerX;
      const dy = en.y - this.playerY;
      const d = Math.hypot(dx, dy);
      if (d > reach + en.radius) continue;
      const diff = Math.abs(this.normAngle(Math.atan2(dy, dx) - this.playerFacing));
      if (diff <= arc * 0.55 || d < en.radius + 18) {
        this.damageEnemy(en, dmg, char, heavy, this.playerX, this.playerY);
        hit = true;
      }
    }
    // Check impossible seals for Yu
    for (const s of this.world.seals) {
      if (s.opened) continue;
      const cx = Math.max(s.x, Math.min(this.playerX, s.x + s.w));
      const cy = Math.max(s.y, Math.min(this.playerY, s.y + s.h));
      if (Math.hypot(cx - this.playerX, cy - this.playerY) <= reach + 16) {
        if (char === 'yu') {
          this.openSeal(s);
          hit = true;
        } else {
          s.hitFlash = 0.08;
          audio.playHit(false, true);
          this.spawnText(cx, cy - 36, this.chars.yu.unlocked ? 'NEEDS YU [3]' : 'IMPOSSIBLE SEAL', '#d8d6cf', 0.88);
        }
      }
    }
    if (hit) {
      this.hitstopTimer = heavy ? 0.042 : 0.024;
      this.shakeMag = Math.max(this.shakeMag, heavy ? 6.5 : 3.5);
      this.shiftSurgeWindow = 2.4;
      if (char === 'jon') {
        this.chars.jon.pressure = Math.min(100, this.chars.jon.pressure + (heavy ? 12 : 7));
      }
    }
  }

  private useAbility(): void {
    const c = this.activeChar;
    const rt = this.chars[c];
    if (rt.abilityTimer > 0 || this.playerAnim === 'death') return;
    rt.abilityTimer = rt.abilityCooldown;
    this.playerAnim = 'ability';
    this.playerAnimTimer = 0.42;
    this.playerAnimDuration = 0.42;
    const stats = this.getStats(c);
    audio.playAbility(c);

    if (c === 'jon') {
      // OVERLAP RIFT: Immediate dual-reality blast + delayed second-timeline strike + anchors Overlap Span
      const rank = this.upgrades.jon_overlap ?? 0;
      const rad = 185 + rank * 26;
      const pMult = 1 + (rt.pressure / 100) * 0.5;
      const dmg = Math.round(stats.damage * (1.25 + rank * 0.22) * pMult);
      this.zones.push({ x: this.playerX, y: this.playerY, radius: 20, maxRadius: rad, kind: 'overlap', color: '#e8e2d5', life: 0.42, maxLife: 0.42 });
      this.zones.push({ x: this.playerX, y: this.playerY, radius: rad, maxRadius: rad, kind: 'delayed_strike', color: '#e07a68', life: 0.65, maxLife: 0.65, damage: Math.round(dmg * 0.85), owner: 'player' });
      this.spawnBurst(this.playerX, this.playerY - 16, '#e07a68', 16);
      this.shakeMag = Math.max(this.shakeMag, 7);
      for (const en of this.world.enemies) {
        if (en.dead || en.state === 'dying') continue;
        if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= rad + en.radius) {
          this.damageEnemy(en, dmg, 'jon', true, this.playerX, this.playerY);
        }
      }
      for (const b of this.world.bridges) {
        if (b.kind === 'overlap' && Math.hypot(b.x + b.w * 0.5 - this.playerX, b.y + b.h * 0.5 - this.playerY) < 420) {
          b.lingerTimer = Math.max(b.lingerTimer, 8);
        }
      }
    } else if (c === 'vivian') {
      // CHOICE-SIGHT: Luminous branching auroral paths curving toward nearby enemies, secrets & puzzles
      const rank = this.upgrades.viv_sight ?? 0;
      const rad = 285 + rank * 35;
      const sightTargets: WorldLinkTarget[] = [];
      this.spawnBurst(this.playerX, this.playerY - 18, '#6ad9cf', 14);
      for (const en of this.world.enemies) {
        if (en.dead || en.state === 'dying') continue;
        if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= rad + en.radius) {
          en.sightMarkedTimer = Math.max(en.sightMarkedTimer, 6.5 + rank * 1.5);
          if (sightTargets.length < 6) sightTargets.push({ x: en.x, y: en.y, kind: 'enemy' });
          this.damageEnemy(en, Math.round(stats.damage * 1.05), 'vivian', false, this.playerX, this.playerY);
        }
      }
      let revealed = 0;
      for (const rec of this.world.records) {
        if (Math.hypot(rec.x - this.playerX, rec.y - this.playerY) <= rad + 130) {
          if (!rec.revealed) {
            rec.revealed = true;
            revealed++;
            this.spawnBurst(rec.x, rec.y - 16, '#6ad9cf', 12);
          }
          if (!rec.discovered && sightTargets.length < 6) sightTargets.push({ x: rec.x, y: rec.y, kind: 'secret' });
        }
      }
      for (const tr of this.world.treasures) {
        if (!tr.collected && tr.id !== 'tr_settle_puz' && Math.hypot(tr.x - this.playerX, tr.y - this.playerY) <= rad + 130) {
          if (!tr.revealed) {
            tr.revealed = true;
            revealed++;
            this.spawnBurst(tr.x, tr.y - 16, '#6ad9cf', 12);
          }
          if (sightTargets.length < 6) sightTargets.push({ x: tr.x, y: tr.y, kind: 'secret' });
        }
      }
      for (const pn of this.world.puzzles) {
        if (!this.world.solvedPuzzles.has(pn.puzzleId) && Math.hypot(pn.x - this.playerX, pn.y - this.playerY) <= rad + 100 && sightTargets.length < 6) {
          sightTargets.push({ x: pn.x, y: pn.y, kind: 'anchor' });
        }
      }
      this.zones.push({ x: this.playerX, y: this.playerY, radius: 24, maxRadius: rad, kind: 'choice_sight', color: '#6ad9cf', life: 1.05, maxLife: 1.05, targets: sightTargets });
      if (revealed > 0) this.addToast('Choice-Sight', 'Revealed a concealed trace nearby', '#6ad9cf');
      for (const b of this.world.bridges) {
        if (b.kind === 'auroral' && Math.hypot(b.x + b.w * 0.5 - this.playerX, b.y + b.h * 0.5 - this.playerY) < 440) {
          b.lingerTimer = Math.max(b.lingerTimer, 8);
        }
      }
    } else {
      // YU VAN GOH — IRRELEVANCE: Quiet negative-space zone that makes projectiles vanish, strips wards & opens impossible seals
      const rank = this.upgrades.yu_void ?? 0;
      const rad = 225 + rank * 30;
      this.zones.push({ x: this.playerX, y: this.playerY, radius: rad, maxRadius: rad, kind: 'unmake', color: '#e8e5dd', life: 1.6, maxLife: 1.6 });
      let faded = 0;
      for (const pr of this.projectiles) {
        if (pr.active && pr.owner === 'enemy' && Math.hypot(pr.x - this.playerX, pr.y - this.playerY) <= rad + 40) {
          pr.fading = true;
          pr.vx *= 0.12;
          pr.vy *= 0.12;
          pr.life = Math.min(pr.life, 0.35);
          faded++;
        }
      }
      if (faded > 0) this.spawnText(this.playerX, this.playerY - 54, `NULLIFIED ×${faded}`, '#d8d6cf', 1.0);
      for (const en of this.world.enemies) {
        if (en.dead || en.state === 'dying') continue;
        if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= rad + en.radius) {
          if (en.ward > 0) {
            en.ward = 0;
            this.spawnText(en.x, en.y - 48, 'WARD ERASED', '#e8e5dd', 1.0);
          }
          en.nullTimer = Math.max(en.nullTimer, 4.2 + rank * 0.9);
          this.damageEnemy(en, Math.round(stats.damage * 1.15), 'yu', false, this.playerX, this.playerY);
        }
      }
      for (const s of this.world.seals) {
        if (s.opened) continue;
        const cx = Math.max(s.x, Math.min(this.playerX, s.x + s.w));
        const cy = Math.max(s.y, Math.min(this.playerY, s.y + s.h));
        if (Math.hypot(cx - this.playerX, cy - this.playerY) <= rad) {
          this.openSeal(s);
        }
      }
    }
    this.emitSnapshot();
  }

  private openSeal(s: WorldData['seals'][number]): void {
    s.opened = true;
    audio.playShatter();
    this.spawnBurst(s.x + s.w * 0.5, s.y + s.h * 0.5 - 16, '#e8e5dd', 18);
    this.spawnText(s.x + s.w * 0.5, s.y - 24, 'SEAL UNMADE', '#e8e5dd', 1.15);
    this.grantRewards(40, 25);
    this.checkQuestCompletions();
    this.saveGame();
  }

  private damageEnemy(en: EnemyEntity, raw: number, char: PlayableCharacterId, heavy: boolean, sx: number, sy: number): void {
    if (en.dead || en.state === 'dying') return;
    if (this.interior.activeId === 'dungeon_sanctum' &&
        (!en.id.startsWith('dng_dungeon_sanctum_') || !this.hasLineOfSight(this.playerX,this.playerY,en.x,en.y))) return;
    const marked = en.sightMarkedTimer > 0;
    let dmg = Math.round(raw * (marked ? 1.28 : 1.0));
    // Interior counter pressure: a perfect block keeps the dungeon's delayed danger in check.
    if (this.interior.activeId && this.counterWindow > 0) dmg = Math.round(dmg * 1.15);

    // Counterattack opportunities: striking during an enemy windup interrupts it; post-evade/block hits land harder
    const wasWindup = en.state === 'windup';
    if (wasWindup) dmg = Math.round(dmg * 1.45);
    let countered = false;
    if (this.counterWindow > 0) {
      dmg = Math.round(dmg * 1.4);
      this.counterWindow = 0;
      countered = true;
    }

    // Positional combat: rear hits flank for bonus damage; frontal hits into an Elite guard are mostly absorbed
    const toSrc = Math.atan2(sy - en.y, sx - en.x);
    const rel = Math.abs(this.normAngle(toSrc - en.facing));
    const fromBehind = rel > 2.2;
    const guarding = en.state === 'guard';
    if (fromBehind) dmg = Math.round(dmg * 1.3);
    else if (guarding) dmg = Math.round(dmg * 0.35);

    // Damage makes the enemy fully aware of the player and turns it toward the attacker (unless flanked/guarding)
    en.awareness = 1;
    en.lastSeenX = this.playerX;
    en.lastSeenY = this.playerY;
    en.loseSightTimer = 0;
    if (!fromBehind && !guarding && en.state !== 'stagger') {
      en.facing = Math.atan2(this.playerY - en.y, this.playerX - en.x);
    }
    if (guarding && fromBehind) {
      en.state = 'stagger';
      en.stateTimer = 1.1;
      this.spawnText(en.x, en.y - 58, 'GUARD BREAK', '#fff3d6', 1.15);
    } else if (wasWindup && en.ward <= 0 && (!en.isElite || heavy)) {
      en.state = 'stagger';
      en.stateTimer = en.isElite ? 0.5 : 0.8;
    }
    if (countered) this.spawnText(en.x, en.y - 58, 'COUNTER!', '#ffe8a6', 1.18);
    else if (wasWindup) this.spawnText(en.x, en.y - 58, 'INTERRUPT!', '#ffd9b0', 1.05);
    else if (fromBehind && !guarding) this.spawnText(en.x, en.y - 56, 'BEHIND!', '#c9f0ff', 0.98);

    en.hitFlash = 0.12;
    this.shiftSurgeWindow = 2.4;

    const dx = en.x - sx;
    const dy = en.y - sy;
    const d = Math.hypot(dx, dy) || 1;
    const kb = (heavy ? 215 : 110) * (en.isElite ? 0.25 : 1);
    en.vx += (dx / d) * kb;
    en.vy += (dy / d) * kb;

    if (char === 'yu') en.nullTimer = Math.max(en.nullTimer, 2.4);

    if (en.ward > 0) {
      const wd = Math.round(dmg * (char === 'yu' ? 2.8 : 0.9));
      en.ward -= wd;
      if (en.ward <= 0) {
        en.ward = 0;
        en.state = 'stagger';
        en.stateTimer = en.isElite ? 0.65 : 0.95;
        audio.playShatter();
        this.spawnText(en.x, en.y - 46, 'BREAK', '#e8e5dd', 1.12);
      } else {
        audio.playHit(heavy, true);
        this.spawnText(en.x + (Math.random() - 0.5) * 14, en.y - 36, `${wd}`, '#d8d6cf', 0.92);
      }
    } else {
      en.hp -= dmg;
      if (heavy && !en.isElite && en.state !== 'charge') {
        en.state = 'stagger';
        en.stateTimer = 0.28;
      }
      audio.playHit(heavy, false);
      this.spawnBurst(en.x, en.y - 18, PLAYABLE_CHARACTERS[char].accentColor, heavy ? 8 : 5);
      this.spawnText(en.x + (Math.random() - 0.5) * 16, en.y - 38, marked ? `${dmg}!` : `${dmg}`, marked ? '#9bf5ec' : '#f5f0e6', heavy || marked ? 1.1 : 0.94);
    }

    // Elite Phase 2 transition
    if (en.isElite && en.phase === 1 && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
      en.phase = 2;
      en.ward = Math.round(en.maxWard * 0.65);
      this.zones.push({ x: en.x, y: en.y, radius: 24, maxRadius: 210, kind: 'shift', color: en.accent, life: 0.65, maxLife: 0.65 });
      this.addToast(`${en.name} — Phase II`, 'Distortion intensifies', en.accent);
      audio.playAnomaly();
    }

    if (en.hp <= 0) {
      if (en.id === 'dng_dungeon_sanctum_sanctum_optional_elite') this.flags.sanctumGuardianFallen = true;
      en.hp = 0;
      en.state = 'dying';
      en.deathProgress = 0;
      en.respawnTimer = en.isElite || en.siteId ? 999999 : 75;
      this.defeatedCount++;
      audio.playShatter();
      this.shakeMag = Math.max(this.shakeMag, en.isElite ? 11 : 5);
      this.spawnBurst(en.x, en.y - 18, en.accent, en.isElite ? 28 : 12);
      this.grantRewards(en.xp, en.shards);
      this.spawnText(en.x, en.y - 52, `+${en.shards}`, '#e8d49c', 0.96);

      if (en.isElite && en.siteId) {
        const st = this.world.sites.find((s) => s.id === en.siteId);
        if (st && !st.stabilized) this.stabilizeSite(st);
      }
    }
  }

  private stabilizeSite(st: AnomalySite): void {
    st.stabilized = true;
    st.active = false;
    for (const e of this.world.enemies) {
      if (e.siteId === st.id && !e.dead) {
        e.state = 'dying';
        e.deathProgress = 0.4;
      }
    }
    this.healAll();
    this.insight += 5;
    this.addSharedItem('item_resonance_dust', 2);
    this.grantRewards(st.rewardXp, st.rewardShards);
    this.unlockLore(st.loreIdOnClear);
    audio.playPuzzleClick(true);
    this.zones.push({ x: st.x, y: st.y, radius: 24, maxRadius: 280, kind: 'stabilize', color: st.color, life: 1.0, maxLife: 1.0 });
    const count = this.world.sites.filter((s) => s.stabilized).length;
    this.addToast(
      `${st.name} Stabilized (${count}/3)`,
      count >= 3 ? 'The Confluence Passage (SE Coast) is now open.' : `+${st.rewardShards} Shards • +2 Anomalous Silt`,
      st.color
    );
    this.checkQuestCompletions();
    this.saveGame();
  }

  private damagePlayer(amount: number, srcX?: number): void {
    if (this.playerInvuln > 0 || this.phase !== 'playing' || this.playerAnim === 'death') return;
    const rt = this.chars[this.activeChar];

    // Blocking (hold Alt): a well-timed perfect block negates damage and staggers the nearest attacker
    if (this.blocking) {
      const perfect = this.time - this.lastBlockStart < 0.16;
      if (perfect) {
        this.playerInvuln = 0.35;
        audio.playHit(true, true);
        this.spawnText(this.playerX, this.playerY - 52, 'PERFECT BLOCK', '#e8e2d5', 1.1);
        this.spawnBurst(this.playerX + Math.cos(this.playerFacing) * 18, this.playerY - 18, '#e8e2d5', 10);
        const pool = this.interior.activeId ? this.getInteriorEnemies() : this.world.enemies;
        let best: EnemyEntity | null = null;
        let bestD = 180;
        for (const en of pool) {
          if (en.dead || en.state === 'dying') continue;
          const dd = Math.hypot(en.x - this.playerX, en.y - this.playerY);
          if (dd < bestD) {
            bestD = dd;
            best = en;
          }
        }
        if (best) {
          best.state = 'stagger';
          best.stateTimer = best.isElite ? 0.4 : 0.9;
        }
        this.counterWindow = 2.0;
        this.emitSnapshot();
        return;
      }
      amount = Math.max(1, Math.round(amount * 0.3));
      if (this.activeChar === 'jon') rt.pressure = Math.min(100, rt.pressure + 8);
      this.spawnBurst(this.playerX + Math.cos(this.playerFacing) * 16, this.playerY - 18, '#d9ccb2', 6);
    } else if (this.activeChar === 'jon') {
      rt.pressure = Math.min(100, rt.pressure + 26);
    }

    rt.hp = Math.max(0, rt.hp - amount);
    this.playerInvuln = 0.6;
    this.playerHitFlash = 0.16;
    this.playerHitDirX =
      srcX !== undefined ? Math.sign(this.playerX - srcX) || -Math.cos(this.playerFacing) : -Math.cos(this.playerFacing);
    if (!this.blocking) {
      this.playerAnim = 'hit';
      this.playerAnimTimer = 0.24;
      this.playerAnimDuration = 0.24;
    }
    this.shakeMag = Math.max(this.shakeMag, 8);
    audio.playHurt();
    this.spawnText(this.playerX, this.playerY - 50, `-${amount}`, '#e8685c', 1.08);
    this.spawnBurst(this.playerX, this.playerY - 18, '#e8685c', 8);

    if (rt.hp <= 0) {
      rt.downed = true;
      this.playerAnim = 'death';
      this.playerDeathProgress = 0;
      this.playerVx = 0;
      this.playerVy = 0;
    }
    this.emitSnapshot();
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active) continue;
      pr.prevX = pr.x;
      pr.prevY = pr.y;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.active = false;
        continue;
      }
      if (pr.fading) continue;

      if (pr.owner === 'player') {
        for (const en of this.world.enemies) {
          if (en.dead || en.state === 'dying' || pr.hitIds.has(en.id)) continue;
          if (Math.hypot(pr.x - en.x, pr.y - en.y) <= pr.radius + en.radius) {
            pr.hitIds.add(en.id);
            this.damageEnemy(en, pr.damage, pr.character ?? 'vivian', false, pr.x, pr.y);
            if (pr.pierce > 0) pr.pierce--;
            else {
              pr.active = false;
              break;
            }
          }
        }
      } else if (Math.hypot(pr.x - this.playerX, pr.y - this.playerY) <= pr.radius + this.playerRadius) {
        this.damagePlayer(pr.damage, pr.x);
        pr.active = false;
      }
    }
  }

  private updateZones(dt: number): void {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.life -= dt;
      if (z.life <= 0) {
        if (z.kind === 'telegraph_circle' && z.owner === 'enemy' && !z.triggered) {
          z.triggered = true;
          this.spawnBurst(z.x, z.y - 4, '#e06458', 9);
          if (Math.hypot(this.playerX - z.x, this.playerY - z.y) <= z.maxRadius + this.playerRadius * 0.55) {
            this.damagePlayer(z.damage ?? 14, z.x);
          }
        } else if (z.kind === 'delayed_strike' && z.owner === 'player' && !z.triggered) {
          z.triggered = true;
          this.shakeMag = Math.max(this.shakeMag, 6);
          this.spawnBurst(z.x, z.y - 10, '#e8e2d5', 14);
          for (const en of this.world.enemies) {
            if (en.dead || en.state === 'dying') continue;
            if (Math.hypot(en.x - z.x, en.y - z.y) <= z.maxRadius + en.radius) {
              this.damageEnemy(en, z.damage ?? 24, 'jon', true, z.x, z.y);
            }
          }
        }
        this.zones.splice(i, 1);
      }
    }
  }

  private updatePools(dt: number): void {
    for (let i = 0; i < this.slashes.length; i++) {
      const s = this.slashes[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) s.active = false;
    }
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
    }
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) ft.active = false;
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
  }

  private updateAmbientEvents(dt: number): void {
    if (this.ambientEvent) {
      this.ambientEvent.timer -= dt;
      if (this.ambientEvent.timer <= 0) this.ambientEvent = null;
      return;
    }
    this.nextEventTimer -= dt;
    if (this.nextEventTimer <= 0) {
      this.nextEventTimer = 42 + Math.random() * 28;
      const pool: Array<{ kind: AmbientEvent['kind']; label: string }> = [
        { kind: 'reverse_drift', label: 'Anomaly: Dust rising against gravity' },
        { kind: 'shadow_slip', label: 'Anomaly: Shadows tilting out of alignment' },
        { kind: 'auroral_whisper', label: 'Anomaly: Faint auroral thread overhead' },
      ];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.ambientEvent = { kind: pick.kind, label: pick.label, timer: 6.5, maxTimer: 6.5 };
      audio.playAnomaly();
    }
  }

  private checkAutoDiscoveries(): void {
    for (const ws of this.world.waystones) {
      if (!ws.discovered && Math.hypot(ws.x - this.playerX, ws.y - this.playerY) < 92) {
        ws.discovered = true;
        audio.playPickup();
        this.addToast('Waystone Found', `${ws.name} • Fast-travel unlocked [M]`, '#6ad9cf');
        this.saveGame();
      }
    }
    for (const lm of this.world.landmarks) {
      if (!lm.discovered && Math.hypot(lm.x - this.playerX, lm.y - this.playerY) < lm.radius) {
        lm.discovered = true;
        this.grantRewards(lm.xp, 10);
        this.addToast('Landmark Discovered', lm.name, '#e8dfc8');
        this.checkQuestCompletions();
        this.saveGame();
      }
    }
    for (const tr of this.world.treasures) {
      if (tr.collected) continue;
      if (tr.id === 'tr_settle_puz' && !this.world.solvedPuzzles.has('puz_settlement_sun')) continue;
      const vis = tr.revealed || !tr.hiddenForVivian || this.activeChar === 'vivian';
      if (!vis) continue;
      if (Math.hypot(tr.x - this.playerX, tr.y - this.playerY) < 42) {
        tr.collected = true;
        tr.revealed = true;
        this.insight += 1;
        audio.playPickup();
        this.spawnBurst(tr.x, tr.y - 12, '#e8c47a', 14);
        this.grantRewards(tr.xp, tr.shards);
        if (tr.grantEquipmentId) {
          const eq = EQUIPMENT_CATALOG[tr.grantEquipmentId];
          if (eq) {
            const ownerRt = this.chars[eq.owner];
            if (!ownerRt.ownedEquipment.includes(eq.id)) {
              ownerRt.ownedEquipment.push(eq.id);
            }
            this.addToast(`Found: ${eq.name}`, `Bound to ${PLAYABLE_CHARACTERS[eq.owner].name} • Equip in [I]`, PLAYABLE_CHARACTERS[eq.owner].accentColor);
          }
        } else if (tr.grantSharedItem) {
          this.addSharedItem(tr.grantSharedItem.id, tr.grantSharedItem.quantity);
          const def = SHARED_ITEM_DEFS[tr.grantSharedItem.id];
          this.addToast(`${tr.name}`, `+${tr.shards} Shards • +${tr.grantSharedItem.quantity} ${def?.name ?? 'Item'}`, '#e8d49c');
        } else {
          this.addToast(tr.name, `+${tr.shards} Shards`, '#e8d49c');
        }
        this.saveGame();
      }
    }
  }

  private checkQuestCompletions(): void {
    const quests = evaluateQuests(this.world, this.chars, this.flags, this.discoveredLore, this.chapterCompleted);
    for (const q of quests) {
      if (q.status === 'completed' && !this.rewardedQuests.has(q.id)) {
        this.rewardedQuests.add(q.id);
        const def = QUEST_DEFS.find((d) => d.id === q.id);
        if (def) {
          this.grantRewards(def.rewardXp, def.rewardShards);
          this.addToast(`Quest Complete: ${q.title}`, `+${def.rewardShards} Shards • +${def.rewardXp} XP`, '#7ee6b2');
        }
      }
    }
    const cur = quests.find((q) => q.id === this.trackedQuestId);
    if (!cur || cur.status !== 'active') {
      const nextMain = quests.find((q) => q.category === 'main' && q.status === 'active');
      const nextAny = quests.find((q) => q.status === 'active');
      if (nextMain) this.trackedQuestId = nextMain.id;
      else if (nextAny) this.trackedQuestId = nextAny.id;
    }
  }

  private popLine(n: NPCEntity, text: string, tone: string, inner?: string): DialogueLine {
    return {
      speaker: n.name,
      speakerTitle: `${n.title} - ${n.role}`,
      portrait: n.portrait,
      toneTag: tone,
      text,
      innerThought: inner,
    };
  }

  /**
   * Population dialogue. Ordinary inhabitants use role lines; a few NPCs carry
   * connected chains that react to recorded discoveries, world flags and region travel.
   */
  private openPopulationDialogue(n: NPCEntity): void {
    const f = this.flags;
    const lore = this.discoveredLore;
    const templeStone = lore.has('rec_temple_invocation');
    const lines: DialogueLine[] = [];
    const choices: DialogueChoice[] = [];

    if (n.id === 'npc_pop_tam') {
      if (!f.chainTempleHeard) {
        lines.push(this.popLine(n, 'News or goods? I have more news, and it travels better.', 'OPEN'));
        lines.push(
          this.popLine(
            n,
            'There is a temple in the western sand with no road to it. I passed it once. Its columns count against the wind. No one here will say its name.',
            'RUMOUR',
            'He has named a location without being asked. The sand west of the oasis is worth a look.'
          )
        );
        choices.push({ label: 'Ask what he saw there.', action: 'chain_accept', insightDelta: 1, tag: 'FOLLOW THE RUMOUR' });
        choices.push({ label: 'Leave it. Roads are long.', action: 'close' });
      } else if (!templeStone) {
        lines.push(this.popLine(n, 'West, past the oasis, then north into the rock. The sand stops answering your steps near it.', 'POINTING'));
        lines.push(this.popLine(n, 'If you come out with something written, take it to Mira Holt. She reads the old hand.', 'PRACTICAL'));
        choices.push({ label: 'Ask nothing more.', action: 'close' });
      } else {
        lines.push(this.popLine(n, 'You found it. Now the difficulty starts.', 'QUIET'));
        lines.push(
          this.popLine(
            n,
            'Mira will want the invocation. Let her read it, and do not let her keep it. She files things and forgets they were ever loose.',
            'IN CONVERSATION'
          )
        );
        choices.push({ label: 'Thank him for the road.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_mira') {
      if (templeStone && !f.chainTempleRead) {
        lines.push(this.popLine(n, 'You brought temple work into my house. Put it on the desk, not the shelf.', 'DRY'));
        lines.push(
          this.popLine(
            n,
            'The invocation counts to twenty-three. Twenty-two columns remain standing. That is not devotion. That is a survey with the last mark left out.',
            'READING',
            'She has already found the number that matters. The count is a direction.'
          )
        );
        choices.push({ label: 'Lay the invocation on her desk.', action: 'chain_interpret', insightDelta: 2, tag: 'INTERPRET' });
        choices.push({ label: 'Keep the stone for now.', action: 'close' });
      } else if (f.chainTempleRead && !lore.has('rec_sun_stair')) {
        lines.push(this.popLine(n, 'I have copied the count. Twenty-three paces from the sun-court, due west, at the shortest shadow.', 'PRECISE'));
        lines.push(this.popLine(n, 'The sand there sits lower than it should. Ask Oru to mark it. He measures what he cannot explain.', 'DRY'));
        choices.push({ label: 'Ask her to repeat the count.', action: 'close', insightDelta: 1 });
      } else if (lore.has('rec_sun_stair')) {
        lines.push(this.popLine(n, 'So the twenty-third column was a stair. I will write it twice: once as history, once as a warning.', 'SATISFIED'));
        choices.push({ label: 'Leave her to her copying.', action: 'close' });
      } else if (f.chainLedgerDelivered) {
        lines.push(this.popLine(n, 'Julian’s margin note agrees with my ledger. That is rarer than the agreement sounds.', 'DRY'));
        choices.push({ label: 'Ask what the two empty households were.', action: 'close', insightDelta: 1 });
      } else {
        lines.push(this.popLine(n, 'Records are not memory. Do not confuse them.', 'DRY'));
        lines.push(
          this.popLine(
            n,
            'The Quarter’s ledgers have pages cut out, neatly, with a straight edge. If you find temple work in the sand, bring it here. I read what other people guess at.',
            'IN CONVERSATION',
            'She has just named the kind of find she wants. No marker needed.'
          )
        );
        choices.push({ label: 'Ask about the cut pages.', action: 'close', insightDelta: 1 });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_oru') {
      if (f.chainTempleRead && !f.chainSurveyed) {
        lines.push(this.popLine(n, 'Mira sent word. Twenty-three paces, shortest shadow. My survey says the ground there is one hand lower.', 'MEASURING'));
        lines.push(this.popLine(n, 'I can mark it on your map. It is not on mine yet. That is the interesting part.', 'MILD'));
        choices.push({ label: 'Ask him to mark the low sand.', action: 'chain_survey', insightDelta: 1, tag: 'SURVEY' });
        choices.push({ label: 'Find it yourself.', action: 'close' });
      } else if (f.chainSurveyed) {
        lines.push(this.popLine(n, 'The mark is on your map. If the sand moves, the mark does not. That is how I know it is wrong.', 'DRY'));
        choices.push({ label: 'Thank him.', action: 'close' });
      } else {
        const pool = NPC_ROLE_LINES.researcher;
        lines.push(this.popLine(n, pool.greet[0], 'MEASURING', n.background));
        lines.push(this.popLine(n, pool.quarter[0] + ' ' + pool.rumour[0], 'IN CONVERSATION'));
        choices.push({ label: 'Mind the survey line and move on.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_ilsa') {
      if (templeStone || lore.has('rec_lab_log')) {
        lines.push(this.popLine(n, 'You have been under the stone. Sit. Do not argue with me about it.', 'DIRECT'));
        lines.push(this.popLine(n, 'I keep tonics for people who come back from places that were not meant to be entered. You qualify.', 'IN CONVERSATION'));
        choices.push({ label: 'Sit while she works.', action: 'chain_heal', insightDelta: 1, tag: 'TREATMENT' });
        choices.push({ label: 'Decline and move on.', action: 'close' });
      } else {
        const pool = NPC_ROLE_LINES.healer;
        lines.push(this.popLine(n, pool.greet[1], 'DIRECT', n.background));
        lines.push(this.popLine(n, pool.quarter[1] + ' ' + pool.rumour[0], 'IN CONVERSATION'));
        choices.push({ label: 'Thank her.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_kest') {
      if (f.popQuestAccepted_q_pop_ledger && !f.chainLedgerCopied) {
        lines.push(this.popLine(n, 'The stone is read. My list is shorter. That is the whole ceremony.', 'BRISK'));
        lines.push(
          this.popLine(
            n,
            'One more. Mira will not read my list unless a stranger carries it. Take a copy to Julian Rogers on the coast road. He reads margins, and my margins are the honest part.',
            'CONSPIRING',
            'She is handing over a record, not an errand of delivery. Julian will read what she cannot.'
          )
        );
        choices.push({ label: 'Take the copy for Julian.', action: 'chain_ledger_copy', insightDelta: 1, tag: 'CARRY THE LIST' });
        choices.push({ label: 'Not yet.', action: 'close' });
      } else if (f.chainLedgerCopied && !f.chainLedgerDelivered) {
        lines.push(this.popLine(n, 'Julian is on the coast road, west of the harbor. He will be reading. He is always reading.', 'BRISK'));
        choices.push({ label: 'Go.', action: 'close' });
      } else if (f.chainLedgerDelivered) {
        lines.push(this.popLine(n, 'You gave it away. Good. A list that travels comes back changed, and changed is useful.', 'PLEASED'));
        choices.push({ label: 'Ask what changed.', action: 'close', insightDelta: 1 });
      } else if (!f.popQuestAccepted_q_pop_ledger) {
        lines.push(this.popLine(n, 'You look like someone with time. I have a list. You have legs.', 'BRISK'));
        lines.push(
          this.popLine(
            n,
            'Read the old plaza stone and tell me what it says. Not for me. For the list. It has a page that does not match its own date.',
            'IN CONVERSATION',
            'Small work, but the stone is older than the settlement. That is the real errand.'
          )
        );
        choices.push({ label: 'Ask what needs doing. (Accept the errand)', action: 'pop_accept_quest', insightDelta: 1, tag: 'ERRAND' });
        choices.push({ label: 'Thank her and move on.', action: 'close' });
      } else if (lore.has('rec_plaza_disturbance')) {
        lines.push(this.popLine(n, 'You read the stone, then. Good. It is older than the houses, and my list is shorter by one.', 'BRISK'));
        choices.push({ label: 'The stone is older than the ledgers.', action: 'close', insightDelta: 1 });
      } else {
        lines.push(this.popLine(n, 'Still reading? The stone is beside the square. It has waited longer than you.', 'BRISK'));
        choices.push({ label: 'I am still reading the plaza stone.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_yara') {
      if (f.secretFound_secret_warm_door && !f.warmDoorAsked) {
        lines.push(this.popLine(n, 'You touched the wall in the north lane. I saw you do it.', 'SHARP'));
        lines.push(
          this.popLine(
            n,
            'My mother called that the second house. The first house was listed and built. The second was listed, then corrected away. The stone kept the heat anyway.',
            'REMEMBERING',
            'She knows the wall. The record may be a household that was removed from the survey.'
          )
        );
        choices.push({ label: 'Ask her who else remembers.', action: 'chain_warm_ask', insightDelta: 1, tag: 'ASK AROUND' });
        choices.push({ label: 'Leave her to the square.', action: 'close' });
      } else if (f.warmDoorAsked && !f.chainWarmDoorAnswered) {
        lines.push(this.popLine(n, 'The woman in grey sits by the empty houses at dusk. Ask her, not me. I only remember the name of the wall.', 'LOW'));
        choices.push({ label: 'Thank her.', action: 'close' });
      } else if (f.chainWarmDoorAnswered) {
        lines.push(this.popLine(n, 'So the house was built and listed wrong. That explains the warm stone, and nothing else in this quarter.', 'DRY'));
        choices.push({ label: 'Leave her.', action: 'close' });
      } else {
        lines.push(this.popLine(n, 'Slow down. The square is the only thing here that keeps its own pace.', 'LOW', n.background));
        choices.push({ label: 'Ask about the north lane.', action: 'close', insightDelta: 1 });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_vale') {
      if (f.warmDoorAsked && !f.chainWarmDoorAnswered) {
        lines.push(this.popLine(n, 'You found the warm stone. Most people walk past it for years.', 'UNHURRIED'));
        lines.push(
          this.popLine(
            n,
            'A house was listed twice. One list was corrected. The other was built. This is the door of the list that was not corrected.',
            'ANSWERING',
            'She answers the question without being told what it is.'
          )
        );
        choices.push({ label: 'Ask her which list is real.', action: 'chain_warm_answer', insightDelta: 2, tag: 'ASK THE LEDGER' });
        choices.push({ label: 'Say nothing.', action: 'close' });
      } else if (f.chainWarmDoorAnswered) {
        lines.push(this.popLine(n, 'You have the page now. It is still not finished. Neither are you.', 'UNHURRIED'));
        choices.push({ label: 'Leave the corner.', action: 'close' });
      } else {
        const pool = NPC_ROLE_LINES.special;
        lines.push(this.popLine(n, pool.greet[1], 'UNHURRIED', n.background));
        lines.push(
          this.popLine(
            n,
            (f.chainTempleRead ? 'You opened a stair that was counted, not built. The ledger noticed. ' : '') +
              pool.rumour[1],
            'IN CONVERSATION'
          )
        );
        choices.push({ label: 'Leave the corner.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    if (n.id === 'npc_pop_garrick') {
      if (f.chainTempleRead) {
        lines.push(this.popLine(n, 'You went to the temple. That was not yours to find.', 'COLD'));
        lines.push(this.popLine(n, 'The sand keeps what it is given. Do not give it more.', 'COLD', 'His route changed when the record was read. He now watches the square, not the lane.'));
        choices.push({ label: 'Walk away.', action: 'close' });
      } else if (f.chainLedgerDelivered) {
        lines.push(this.popLine(n, 'A list left this quarter today. Lists are how places are claimed.', 'COLD'));
        choices.push({ label: 'Say nothing.', action: 'close' });
      } else {
        const pool = NPC_ROLE_LINES.faction;
        lines.push(this.popLine(n, pool.greet[1], 'COLD', n.background));
        lines.push(this.popLine(n, pool.quarter[0] + ' ' + pool.rumour[0], 'IN CONVERSATION'));
        choices.push({ label: 'Move along.', action: 'close' });
      }
      lines[lines.length - 1].choices = choices;
      this.openDialogue(n.id, lines);
      return;
    }

    // Ordinary inhabitants: role lines with a small reaction to major discoveries.
    const role = n.category ?? 'villager';
    const region = n.baseRegion ?? 'settlement';
    const pool = REGION_ROLE_LINES[`${region}:${role}`] ?? NPC_ROLE_LINES[role] ?? NPC_ROLE_LINES.villager;
    const idx = (Math.abs(Math.floor(n.x)) + n.talkedCount + n.name.length) % pool.greet.length;
    lines.push(this.popLine(n, pool.greet[idx], 'LOCAL VOICE', n.background));
    let spoken = pool.quarter[idx % pool.quarter.length] + ' ' + pool.rumour[idx % pool.rumour.length];
    const notes = REGION_CHAIN_NOTES[region];
    const note = f.chainTempleRead ? notes?.temple : f.chainLedgerDelivered ? notes?.ledger : undefined;
    if (note) spoken += ' ' + note;
    // A second topic and the current daily activity make repeat visits worth it.
    const extra = pool.rumour[(idx + 1) % pool.rumour.length];
    if (extra && extra !== pool.rumour[idx % pool.rumour.length]) {
      lines.push(this.popLine(n, extra, 'IN CONVERSATION'));
    }
    const activity = n.schedule?.[this.getDayPhase()]?.label;
    if (activity) {
      lines.push(this.popLine(n, `I should get back to ${activity}.`, 'GOING ABOUT THE DAY', `Right now: ${activity}.`));
    }
    lines.push(this.popLine(n, spoken, 'IN CONVERSATION'));
    const generic: DialogueChoice[] = [];
    if (n.questId) {
      const accepted = !!this.flags['popQuestAccepted_' + n.questId];
      if (!accepted) generic.push({ label: 'Ask what needs doing. (Accept the errand)', action: 'pop_accept_quest', insightDelta: 1, tag: 'ERRAND' });
      else generic.push({ label: 'I am still reading the plaza stone.', action: 'close' });
    }
    generic.push({ label: 'Thank them and move on.', action: 'close' });
    lines[lines.length - 1].choices = generic;
    this.openDialogue(n.id, lines);
  }

  /** World events that change where NPCs stand. Flags are one-way, so each move applies once. */
  private applyPopulationEvents(): void {
    for (const n of this.world.npcs) {
      const ev = n.eventMove;
      if (!n.population || !ev || n.eventMoveApplied) continue;
      if (!this.flags[ev.flag]) continue;
      n.eventMoveApplied = true;
      const dx = ev.x - (n.homeX ?? n.x);
      const dy = ev.y - (n.homeY ?? n.y);
      n.homeX = ev.x;
      n.homeY = ev.y;
      if (ev.role) n.role = ev.role;
      if (n.schedule) {
        for (const phase of Object.keys(n.schedule) as DayPhase[]) {
          const stop = n.schedule[phase];
          if (!stop || stop.region) continue;
          stop.x += dx;
          stop.y += dy;
        }
      }
    }
  }

  /** Population simulation: LOD tiers, schedules, roaming, small talk, danger reactions. */
  private updatePopulation(dt: number): void {
    this.applyPopulationEvents();
    if (this.interior.activeId) {
      for (const n of this.populationActive) n.hidden = true;
      return;
    }
    this.populationFrame = (this.populationFrame + 1) % 360;
    if (this.populationFrame % 30 === 0) this.refreshPopulationActive();
    const phase = this.getDayPhase();
    const px = this.playerX;
    const py = this.playerY;
    const activeIds = this.populationActiveIds;
    for (const n of this.world.npcs) {
      if (!n.population) continue;
      const stop = n.schedule ? n.schedule[phase] : undefined;
      // Some NPCs appear in more than one region. Snap on arrival or return so they do not walk across the map.
      const baseRegion = n.baseRegion ?? 'settlement';
      const stopRegion = stop?.region ?? baseRegion;
      if (stopRegion !== n.region) {
        n.region = stopRegion;
        n.x = stop ? stop.x : n.homeX ?? n.x;
        n.y = stop ? stop.y : n.homeY ?? n.y;
        n.moving = false;
        n.walkAmount = 0;
        n.bubble = null;
        n.bubbleTimer = 0;
      }
      if (!activeIds.has(n.id)) {
        n.hidden = true;
        continue;
      }
      const dPlayer = Math.hypot(n.x - px, n.y - py);
      if (n.region !== this.region || dPlayer > 1500) {
        n.hidden = true;
        continue;
      }
      n.hidden = !!(n.hiddenAt && n.hiddenAt.includes(phase));
      if (n.hidden) continue;
      const tier = dPlayer < 420 ? 1 : dPlayer < 900 ? 3 : 12;
      if (this.populationFrame % tier !== 0) continue;
      const step = Math.min(0.12, dt * tier);
      const homeX = n.homeX ?? n.x;
      const homeY = n.homeY ?? n.y;
      const radius = n.roamRadius ?? 60;
      let tx = homeX;
      let ty = homeY;
      if (stop) {
        tx = stop.x;
        ty = stop.y;
      } else if (n.moveStyle === 'walker' || n.moveStyle === 'patrol' || n.moveStyle === 'guard') {
        const slot = Math.floor(this.time / 8 + (n.animPhase ?? 0) * 3);
        tx = homeX + Math.cos(slot * 2.399) * radius * 0.6;
        ty = homeY + Math.sin(slot * 2.399) * radius * 0.45;
      }
      let threat = false;
      for (const e of this.world.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - n.x, e.y - n.y) < 240) {
          threat = true;
          break;
        }
      }
      if (threat) {
        tx = homeX;
        ty = homeY;
        n.alertTimer = 1.2;
        n.bubble = '!';
        n.bubbleTimer = 1.0;
      }
      const dx = tx - n.x;
      const dy = ty - n.y;
      const dist = Math.hypot(dx, dy);
      // Even idle people walk to a scheduled activity when the day phase changes.
      const wantsMove =
        dist > 6 && (threat || !!stop || n.moveStyle === 'walker' || n.moveStyle === 'patrol' || n.moveStyle === 'guard');
      if (wantsMove && dist > 0.01) {
        const sp = (n.speed ?? 30) * (threat ? 2.2 : 1) * step;
        const move = Math.min(dist, sp);
        n.x += (dx / dist) * move;
        n.y += (dy / dist) * move;
        n.facing = Math.atan2(dy, dx);
        n.moving = true;
        n.walkAmount = 1;
      } else {
        n.moving = false;
        n.walkAmount = 0;
      }
      if (!threat && n.moveStyle !== 'worker' && dPlayer < 130) {
        n.facing = Math.atan2(py - n.y, px - n.x);
        n.moving = false;
        if ((n.bubbleTimer ?? 0) <= 0 && Math.random() < 0.02) {
          // Show what the person is actually doing at this hour.
          const act = stop?.label;
          n.bubble = act
            ? act.charAt(0).toUpperCase() + act.slice(1) + '…'
            : n.category === 'merchant'
              ? 'Browse if you like.'
              : 'Evening.';
          n.bubbleTimer = 2.6;
        }
      }
      if (this.populationFrame % 30 === 0 && !n.moving && dPlayer < 600 && (n.chatTimer ?? 0) <= 0) {
        const other = this.populationActive.find(
          (m) =>
            m !== n &&
            !m.hidden &&
            !m.moving &&
            (m.chatTimer ?? 0) <= 0 &&
            Math.hypot(m.x - n.x, m.y - n.y) < 62
        );
        if (other) {
          n.chatTimer = 4;
          other.chatTimer = 4;
          n.bubble = POP_SMALL_TALK[Math.floor(Math.random() * POP_SMALL_TALK.length)];
          other.bubble = POP_SMALL_TALK[Math.floor(Math.random() * POP_SMALL_TALK.length)];
          n.bubbleTimer = 3;
          other.bubbleTimer = 3;
          n.facing = Math.atan2(other.y - n.y, other.x - n.x);
          other.facing = Math.atan2(n.y - other.y, n.x - other.x);
        }
      }
      n.bubbleTimer = Math.max(0, (n.bubbleTimer ?? 0) - step);
      if ((n.bubbleTimer ?? 0) <= 0) n.bubble = null;
      n.chatTimer = Math.max(0, (n.chatTimer ?? 0) - step);
      n.alertTimer = Math.max(0, (n.alertTimer ?? 0) - step);
      const dhx = n.x - homeX;
      const dhy = n.y - homeY;
      const dh = Math.hypot(dhx, dhy);
      const maxRange = Math.max(36, radius * 1.5);
      if (dh > maxRange) {
        n.x = homeX + (dhx / dh) * maxRange;
        n.y = homeY + (dhy / dh) * maxRange;
      }
    }
  }

  private updatePrompts(): void {
    // Interior prompts are separate: exits, doors, mechanisms and collectibles.
    const dungeon = this.getActiveDungeon();
    if (dungeon) {
      let best: InteractPrompt | null = null;
      let bestD = 110;
      const entry = dungeon.rooms.find((r) => r.id.includes('entry')) ?? dungeon.rooms[0];
      const ex = entry.x + entry.w * 0.5;
      const ey = entry.y + entry.h * 0.5;
      const dex = Math.hypot(ex - this.playerX, ey - this.playerY);
      if (dex < bestD) {
        bestD = dex;
        best = { id: `${dungeon.id}_exit`, kind: 'dungeon_exit', label: `Leave ${dungeon.name}`, x: ex, y: ey + 18, key: 'F' };
      }
      for (const door of dungeon.doors) {
        if (door.opened) continue;
        const cx = door.x + door.w * 0.5;
        const cy = door.y + door.h * 0.5;
        const d = Math.hypot(cx - this.playerX, cy - this.playerY);
        if (d < bestD) {
          bestD = d;
          const open =
            (!door.requiredKey || (this.sharedItems.get(door.requiredKey) ?? 0) > 0) &&
            (!door.requiredPuzzle || !!this.flags[`puzzleSolved_${door.requiredPuzzle}`]) &&
            (!door.requiredFlag || !!this.flags[door.requiredFlag]);
          best = {
            id: door.id,
            kind: 'dungeon_door',
            label: open ? 'Open Door' : door.kind === 'secret' ? 'Inspect Concealed Seam' : 'Locked Door',
            x: cx,
            y: cy,
            key: 'F',
          };
        }
      }
      for (const node of dungeon.puzzles) {
        if (this.flags[`puzzleSolved_${node.puzzleId}`]) continue;
        const d = Math.hypot(node.x - this.playerX, node.y - this.playerY);
        if (d < bestD) {
          bestD = d;
          best = { id: node.id, kind: 'dungeon_puzzle', label: `Turn ${node.name}`, x: node.x, y: node.y, key: 'F' };
        }
      }
      for (const col of dungeon.collectibles) {
        if (col.collected || (col.id === 'col_sanctum_elite_drop' && !this.flags.sanctumGuardianFallen)) continue;
        const d = Math.hypot(col.x - this.playerX, col.y - this.playerY);
        if (d < bestD) {
          bestD = d;
          best = {
            id: col.id,
            kind: 'dungeon_collectible',
            label: col.kind === 'record' ? 'Read Record' : 'Recover Item',
            x: col.x,
            y: col.y,
            key: 'F',
          };
        }
      }
      this.interactPrompt = best;
      this.contextualShiftChar = null;
      return;
    }

    let best: InteractPrompt | null = null;
    let bestD = 96;
    let suggest: PlayableCharacterId | null = null;

    for (const n of this.world.npcs) {
      if (n.hiddenWhenUnlocked && this.unlockedSet.has(n.hiddenWhenUnlocked)) continue;
      if (n.hidden) continue;
      const d = Math.hypot(n.x - this.playerX, n.y - this.playerY);
      if (d < bestD) {
        bestD = d;
        const merchant = n.id === 'npc_sable' || !!n.shopkeeper;
        best = {
          id: n.id,
          kind: merchant ? 'shop' : 'npc',
          label: merchant ? `Trade with ${n.name}` : `Speak to ${n.name}`,
          x: n.x,
          y: n.y,
          key: 'F',
        };
      }
    }
    for (const cl of this.world.clues) {
      if (this.flags[cl.flagKey]) continue;
      const d = Math.hypot(cl.x - this.playerX, cl.y - this.playerY);
      if (d < bestD) { bestD = d; best = { id: cl.id, kind: 'clue', label: cl.label, x: cl.x, y: cl.y, key: 'F' }; }
    }
    for (const pn of this.world.puzzles) {
      if (this.world.solvedPuzzles.has(pn.puzzleId)) continue;
      const d = Math.hypot(pn.x - this.playerX, pn.y - this.playerY);
      if (d < bestD) { bestD = d; best = { id: pn.id, kind: 'puzzle', label: `Turn ${pn.name}`, x: pn.x, y: pn.y, key: 'F' }; }
    }
    for (const ch of this.world.chambers) {
      const d = Math.hypot(ch.entryX - this.playerX, ch.entryY - this.playerY);
      if (d < bestD) {
        bestD = d;
        const open = !ch.requiresPuzzle || this.world.solvedPuzzles.has(ch.requiresPuzzle);
        const noun = ch.kind === 'facility' ? 'Enter Facility' : ch.kind === 'grotto' ? 'Enter Grotto' : 'Enter';
        best = { id: ch.id, kind: 'chamber', label: open ? `${noun}: ${ch.name}` : `${ch.name} (Sealed)`, x: ch.entryX, y: ch.entryY, key: 'F' };
      }
    }
    for (const rec of this.world.records) {
      const d = Math.hypot(rec.x - this.playerX, rec.y - this.playerY);
      // Lens-gated records stay hidden from other characters (no marker reveals them).
      if (rec.requiresCharacter && rec.requiresCharacter !== this.activeChar) {
        const lens = rec.requiresCharacter;
        if (d < 165 && (lens === 'jon' || lens === 'vivian' || lens === 'yu') && this.chars[lens].unlocked) {
          suggest = lens;
        }
        continue;
      }
      const vis = rec.revealed || !rec.hiddenForVivian || this.activeChar === 'vivian';
      if (vis && d < bestD) {
        bestD = d;
        const undeciphered = !!rec.requiresItemId && (this.sharedItems.get(rec.requiresItemId) ?? 0) <= 0;
        const unplaced = !!rec.requiresFlag && !this.flags[rec.requiresFlag] && !rec.discovered;
        best = {
          id: rec.id,
          kind: 'record',
          label: rec.discovered ? 'Re-read Record' : undeciphered ? 'Examine Undeciphered Glyphs' : unplaced ? 'Examine Out-of-Order Marks' : 'Read Record',
          x: rec.x,
          y: rec.y,
          key: 'F',
        };
      } else if (!vis && d < 165 && this.chars.vivian.unlocked) {
        suggest = 'vivian';
      }
    }
    for (const sec of this.world.secrets) {
      if (!sec.discovered || sec.opened) continue;
      const d = Math.hypot(sec.x - this.playerX, sec.y - this.playerY);
      if (d < bestD) {
        bestD = d;
        best = { id: sec.id, kind: 'secret', label: `Investigate ${sec.name}`, x: sec.x, y: sec.y, key: 'F' };
      }
    }
    for (const ws of this.world.waystones) {
      const d = Math.hypot(ws.x - this.playerX, ws.y - this.playerY);
      if (d < bestD) { bestD = d; best = { id: ws.id, kind: 'waystone', label: 'Rest & Save', x: ws.x, y: ws.y, key: 'F' }; }
    }
    for (const st of this.world.sites) {
      if (st.stabilized || st.active) continue;
      const d = Math.hypot(st.x - this.playerX, st.y - this.playerY);
      if (d < 130 && d < bestD + 36) {
        bestD = d;
        best = { id: st.id, kind: 'anomaly', label: `Investigate ${st.name}`, x: st.x, y: st.y - 16, key: 'F' };
      }
    }
    if (Math.hypot(this.world.confluence.x - this.playerX, this.world.confluence.y - this.playerY) < 125 && !best) {
      best = { id: 'confluence', kind: 'confluence', label: 'Examine Confluence Passage', x: this.world.confluence.x, y: this.world.confluence.y - 16, key: 'F' };
    }
    for (const b of this.world.bridges) {
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;
      if (Math.hypot(cx - this.playerX, cy - this.playerY) < 210 && b.lingerTimer <= 0) {
        if (b.kind === 'overlap' && this.activeChar !== 'jon') suggest = 'jon';
        else if (b.kind === 'auroral' && this.activeChar !== 'vivian' && this.chars.vivian.unlocked) suggest = 'vivian';
      }
    }
    for (const s of this.world.seals) {
      if (s.opened) continue;
      const cx = s.x + s.w * 0.5;
      const cy = s.y + s.h * 0.5;
      if (Math.hypot(cx - this.playerX, cy - this.playerY) < 160) {
        if (this.chars.yu.unlocked && this.activeChar !== 'yu') suggest = 'yu';
        if (!best) {
          best = {
            id: s.id,
            kind: 'seal',
            label: this.activeChar === 'yu' ? 'Unmake Seal' : s.label,
            x: cx,
            y: cy,
            key: 'F',
            suggestedChar: this.chars.yu.unlocked ? 'yu' : undefined,
          };
        }
      }
    }

    // Dungeon entrances in the overworld.
    for (const d of this.dungeons) {
      const dd = Math.hypot(d.entryX - this.playerX, d.entryY - this.playerY);
      if (dd < 120 && dd < bestD) {
        bestD = dd;
        const known = !!this.flags[`dungeonFound_${d.id}`];
        const gate = this.canEnterDungeon(d);
        best = {
          id: d.id,
          kind: 'dungeon',
          label: gate.ok ? `${known ? 'Enter' : 'Investigate'}: ${d.name}` : `Sealed: ${d.name}`,
          x: d.entryX,
          y: d.entryY,
          key: 'F',
          dungeonId: d.id,
        };
      }
    }

    this.interactPrompt = best;
    this.contextualShiftChar = suggest;
  }

  // === HELPERS & POOLS ===

  private getStats(id: PlayableCharacterId) {
    return computeCharacterStats(id, this.chars[id], this.level, this.upgrades);
  }

  private refreshStats(healDiff: boolean): void {
    for (const id of PLAYABLE_ORDER) {
      const rt = this.chars[id];
      const s = this.getStats(id);
      const diff = s.maxHp - rt.maxHp;
      rt.maxHp = s.maxHp;
      if (healDiff && diff > 0 && !rt.downed) rt.hp = Math.min(rt.maxHp, rt.hp + diff);
      else rt.hp = Math.min(rt.maxHp, rt.hp);
      rt.abilityCooldown = s.abilityCooldown;
    }
  }

  private healAll(): void {
    for (const id of PLAYABLE_ORDER) {
      const rt = this.chars[id];
      rt.downed = false;
      rt.hp = rt.maxHp;
      rt.abilityTimer = 0;
    }
  }

  private addSharedItem(id: string, qty: number): void {
    const def = SHARED_ITEM_DEFS[id];
    if (!def) return;
    const cur = this.sharedItems.get(id) ?? 0;
    this.sharedItems.set(id, Math.min(def.maxStack, cur + qty));
  }

  /** Grants a character-bound equipment item to its rightful owner only (never transferred). */
  private grantEquipment(equipmentId: string): void {
    const eq = EQUIPMENT_CATALOG[equipmentId];
    if (!eq) return;
    const ownerRt = this.chars[eq.owner];
    if (!ownerRt.ownedEquipment.includes(eq.id)) {
      ownerRt.ownedEquipment.push(eq.id);
      this.addToast(`Recovered: ${eq.name}`, `Bound to ${PLAYABLE_CHARACTERS[eq.owner].name} • Equip in [I]`, PLAYABLE_CHARACTERS[eq.owner].accentColor);
    }
  }

  /** Marks a concealed passage opened, grants its discovery rewards once, and records it in the journal. */
  private completeSecret(secretId: string, extra?: () => void): void {
    const sec = this.world.secrets.find((s) => s.id === secretId);
    if (!sec || sec.opened) return;
    sec.opened = true;
    sec.discovered = true;
    this.flags[`secretOpened_${sec.id}`] = true;
    this.flags[`secretFound_${sec.id}`] = true;
    this.insight += 3;
    this.grantRewards(sec.rewardXp, sec.rewardShards);
    if (sec.rewardItemId) this.addSharedItem(sec.rewardItemId, 1);
    if (sec.rewardEquipmentId) this.grantEquipment(sec.rewardEquipmentId);
    if (extra) extra();
    audio.playPickup();
    this.spawnBurst(sec.x, sec.y - 18, '#e8d49c', 16);
    this.addToast(`Passage Found: ${sec.name}`, `+${sec.rewardShards} Shards • [Proposal discovery]`, '#e8d49c');
    this.saveGame();
  }

  /** Observation-driven secret detection. No map markers; the player must be near, or use the right lens. */
  private updateSecretDiscovery(): void {
    for (const sec of this.world.secrets) {
      if (sec.discovered) continue;
      const d = Math.hypot(sec.x - this.playerX, sec.y - this.playerY);
      const reveal = shouldRevealSecret(sec, d, this.activeChar, this.flags);
      if (reveal) {
        sec.discovered = true;
        this.flags[`secretFound_${sec.id}`] = true;
        this.insight += 1;
        audio.playAnomaly();
        this.addToast('Something Here Rewards a Closer Look', sec.hint, '#d9ccb2');
        this.saveGame();
      }
    }
  }

  private unlockLore(id: string): void {
    if (this.discoveredLore.has(id)) return;
    this.discoveredLore.add(id);
    const e = LORE_CATALOG.find((l) => l.id === id);
    if (e) this.addToast('Codex Updated', e.title, '#e8d49c');
  }

  private grantRewards(xp: number, shards: number): void {
    this.shards += shards;
    this.xp += xp;
    let need = 110 + (this.level - 1) * 55;
    while (this.xp >= need) {
      this.xp -= need;
      this.level++;
      this.refreshStats(false);
      this.healAll();
      audio.playPuzzleClick(true);
      this.addToast(`Level ${this.level}`, 'Attributes increased & vitality restored', '#e8d49c');
      need = 110 + (this.level - 1) * 55;
    }
  }

  private computeTruth(): number {
    const s = this.world.sites.filter((x) => x.stabilized).length * 14;
    const l = this.discoveredLore.size * 5;
    const p = this.world.solvedPuzzles.size * 5;
    return Math.min(100, s + l + p + this.insight);
  }

  private openDialogue(id: string, lines: ActiveDialogue['lines']): void {
    this.dialogue = {
      id,
      lines,
      index: 0,
      perspective: this.activeChar,
      choiceSightAvailable: this.chars.vivian.unlocked,
    };
    this.phase = 'dialogue';
    this.keys.clear();
    this.mouseDown = false;
    this.emitSnapshot();
  }

  private showIntroCard(id: CatalogueCharacterId): void {
    const def = PARADOX_CATALOGUE.find((c) => c.id === id);
    if (!def) return;
    this.introCard = {
      id: ++this.introSeq,
      name: def.name,
      epithet: def.epithet,
      secondaryTitle: def.secondaryTitle,
      accentColor: def.accentColor,
      portrait: def.id,
    };
    this.introCardTimer = 3.3;
  }

  private showBanner(region: RegionId): void {
    const d = REGIONS[region];
    this.banner = { id: ++this.bannerSeq, name: d.name, subtitle: d.subtitle, color: d.particleColor };
    this.bannerTimer = 4.1;
  }

  private addToast(title: string, subtitle: string, color: string): void {
    this.toasts.push({ id: ++this.toastSeq, title, subtitle, color, timer: 3.6 });
    if (this.toasts.length > 3) this.toasts.shift();
    this.emitSnapshot();
  }

  public getActiveDungeon(): DungeonDef | null {
    if (!this.interior.activeId) return null;
    return this.dungeons.find(d => d.id === this.interior.activeId) ?? null;
  }

  /**
   * Checks whether an entrance is open. Once found, a location stays open.
   * Modes: open, discovery (flag), puzzle (world puzzle solved), key (shared item).
   */
  public canEnterDungeon(d: DungeonDef): { ok: boolean; reason: string } {
    if (this.flags[`dungeonFound_${d.id}`]) return { ok: true, reason: '' };
    const access = d.access;
    if (!access || access.mode === 'open') return { ok: true, reason: '' };
    if (access.mode === 'discovery') {
      if (access.discoveryFlag && !this.flags[access.discoveryFlag]) {
        return { ok: false, reason: access.sealLabel ?? 'A hidden path must be found first' };
      }
      return { ok: true, reason: '' };
    }
    if (access.mode === 'puzzle') {
      if (access.puzzleId && !this.world.solvedPuzzles.has(access.puzzleId)) {
        return { ok: false, reason: access.sealLabel ?? 'A nearby mechanism must be solved first' };
      }
      return { ok: true, reason: '' };
    }
    if (access.mode === 'key') {
      if (access.keyItemId && (this.sharedItems.get(access.keyItemId) ?? 0) <= 0) {
        return { ok: false, reason: access.sealLabel ?? 'A key is required' };
      }
      return { ok: true, reason: '' };
    }
    return { ok: true, reason: '' };
  }

  public enterDungeon(dungeonId: string): void {
    const dungeon = this.dungeons.find(d => d.id === dungeonId);
    if (!dungeon || this.interior.activeId) return;
    const gate = this.canEnterDungeon(dungeon);
    if (!gate.ok) {
      this.addToast('Entrance Sealed', gate.reason, '#e07a68');
      audio.playAnomaly();
      return;
    }
    const alreadyFound = !!this.flags[`dungeonFound_${dungeon.id}`];
    const firstTime = !alreadyFound;
    // Once the gate is open, any exterior seal swings aside on approach.
    if (dungeon.exteriorDoors.length > 0) {
      const ext = dungeon.exteriorDoors[0];
      if (!ext.opened) {
        ext.opened = true;
        this.flags[`dungeonOpened_${dungeon.id}_${ext.id}`] = true;
        if (!firstTime) this.addToast('Seal Yields', dungeon.name, ext.color);
      }
    }
    this.interior.returnX = this.playerX;
    this.interior.returnY = this.playerY;
    this.interior.returnRegion = this.region;
    this.interior.activeId = dungeon.id;
    // Spawn into entry room center (walkable interior coordinate)
    const entry = dungeon.rooms.find((r) => r.id.includes('entry')) ?? dungeon.rooms[0];
    this.playerX = entry.x + entry.w * 0.5;
    this.playerY = entry.y + entry.h * 0.5;
    this.playerVx = 0;
    this.playerVy = 0;
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.scarfTrail.length = 0;
    if (!this.flags[`dungeonFound_${dungeon.id}`]) {
      this.flags[`dungeonFound_${dungeon.id}`] = true;
      this.addToast('Entered', `${dungeon.name} — ${dungeon.subtitle}`, '#e8dfc8');
    }
    this.showBanner(this.region);
    this.saveGame();
    this.emitSnapshot();
  }

  public exitDungeon(): void {
    const dungeon = this.getActiveDungeon();
    if (!dungeon) return;
    // Reward thorough explorers only once per dungeon (all collectibles taken)
    const allTaken = dungeon.collectibles.every((c) => c.collected);
    if (allTaken && !this.flags[`dungeonCleared_${dungeon.id}`]) {
      this.flags[`dungeonCleared_${dungeon.id}`] = true;
      this.grantRewards(80, 50);
      this.addToast('Expedition Logged', `${dungeon.name} explored in full — [Proposal]`, '#7ee6b2');
    }
    this.playerX = this.interior.returnX;
    this.playerY = this.interior.returnY;
    this.playerVx = 0;
    this.playerVy = 0;
    this.interior.activeId = null;
    this.despawnDungeonEnemies(dungeon.id);
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.scarfTrail.length = 0;
    this.region = this.interior.returnRegion;
    audio.setRegion(this.region);
    this.saveGame();
    this.emitSnapshot();
  }

  public collectDungeonItem(dungeon: DungeonDef, collectibleId: string): void {
    const col = dungeon.collectibles.find((c) => c.id === collectibleId);
    if (!col || col.collected) return;
    if (col.id === 'col_sanctum_elite_drop' && !this.flags.sanctumGuardianFallen) return;
    if (col.id === 'col_sanctum_half_map') this.flags.flag_sanctum_secret_seen = true;
    if (col.id === 'col_sanctum_prayer') this.flags.flag_sanctum_vault_seen = true;
    col.collected = true;
    this.flags[`dungeonCol_${dungeon.id}_${col.id}`] = true;
    if (col.kind === 'record') {
      this.discoveredLore.add(col.refId);
      this.insight += 3;
      if (col.id === 'col_sanctum_half_map') this.addToast('Half Map', 'A seam south of the vestibule leads to the ledger cellar. Both dials read III.', '#e8d49c');
      else if (col.id === 'col_sanctum_prayer') this.addToast('Prayer', 'Follow the water south from the refectory to the Echo Vault.', '#e8d49c');
      else this.addToast('Record Inside', col.refId, '#e8d49c');
    } else if (col.kind === 'token') {
      this.addSharedItem(col.refId, 1);
      this.addToast(`Recovered: ${col.refId.replace('item_', '').replace(/_/g, ' ')}`, `+${col.rewardShards} Shards`, '#e8d49c');
    } else if (col.kind === 'equipment') {
      this.grantEquipment(col.refId);
    }
    this.grantRewards(col.rewardXp, col.rewardShards);
    audio.playPickup();
    this.spawnBurst(col.x, col.y - 14, '#e8d49c', 14);
    // Mark room visited for journal progress (one grant per distinct room per dungeon run)
    const room = dungeon.rooms.find((r) => col.x >= r.x && col.x <= r.x + r.w && col.y >= r.y && col.y <= r.y + r.h);
    if (room) this.flags[`dungeonRoom_${dungeon.id}_${room.id}`] = true;
    if (dungeon.collectibles.every((c) => c.collected) && !this.flags[`dungeonCleared_${dungeon.id}`]) {
      this.flags[`dungeonCleared_${dungeon.id}`] = true;
      this.grantRewards(80, 50);
      this.addToast('Expedition Logged', `${dungeon.name} fully explored`, '#7ee6b2');
    }
    this.saveGame();
    this.emitSnapshot();
  }

  private getInteriorEnemies(): EnemyEntity[] {
    const d = this.getActiveDungeon();
    if (!d) return this.world.enemies;
    // Lazily spawn interior enemies on first entry (room-flagged: hasEncounter / hasOptionalElite)
    // Use a per-dungeon flag set so respawns are not duplicated across sessions.
    const key = `dungeonSpawned_${d.id}`;
    if (!this.flags[key]) {
      this.flags[key] = true;
      for (const r of d.rooms) {
        if (r.hasEncounter && typeof r.hasEncounter === 'string') {
          const kind = r.hasEncounter as unknown as never;
          this.world.enemies.push(createEnemy(`dng_${d.id}_${r.id}`, kind, 'settlement', r.x + r.w * 0.5, r.y + r.h * 0.5));
        }
      }
    }
    // A puzzle can unlock the room after the first encounter update.
    const gate = d.id === 'dungeon_temple' ? 'puz_temple_sunlock' :
      d.id === 'dungeon_sanctum' ? 'puz_sanctum_observation' : null;
    const eliteKey = key + '_elite';
    if (gate && this.flags['puzzleSolved_' + gate] && !this.flags[eliteKey]) {
      for (const r of d.rooms) {
        if (!r.hasOptionalElite || (d.id === 'dungeon_sanctum' && this.flags.sanctumGuardianFallen)) continue;
        this.world.enemies.push(createEnemy(`dng_${d.id}_${r.id}_elite`, 'elite_desert', 'settlement', r.x + r.w / 2, r.y + r.h / 2));
      }
      this.flags[eliteKey] = true;
    }
    // Return only this dungeon's own encounters. Other dungeons reuse local
    // room coordinates, so a bounds check would leak leftover enemies between dungeons.
    const prefix = `dng_${d.id}_`;
    return this.world.enemies.filter((e) => e.id.startsWith(prefix));
  }

  private checkDungeonRoomEntered(): void {
    const dungeon = this.getActiveDungeon();
    if (!dungeon) return;
    for (const r of dungeon.rooms) {
      if (this.playerX >= r.x && this.playerX <= r.x + r.w && this.playerY >= r.y && this.playerY <= r.y + r.h) {
        const flag = `dungeonRoom_${dungeon.id}_${r.id}`;
        if (!this.flags[flag]) {
          this.flags[flag] = true;
          if (r.isSecret || r.isHiddenChamber) {
            this.addToast(`Hidden Chamber Found`, r.name, '#d9ccb2');
            audio.playAnomaly();
          }
          // Journal chart progress updates as soon as a new room is reached.
          this.emitSnapshot();
        }
      }
    }
  }

  private updateDungeonTraps(dt: number): void {
    const dungeon = this.getActiveDungeon();
    if (!dungeon || dt <= 0) return;
    const key = dungeon.id;
    let state = this.interiorTrapsByDungeon.get(key);
    if (!state) {
      state = { traps: dungeon.traps.map((t) => ({ ...t })) };
      this.interiorTrapsByDungeon.set(key, state);
      // Keep dungeon def traps synced for save/load via flags
      dungeon.traps = state.traps;
    }
    for (const t of state.traps) {
      t.cooldown = Math.max(0, t.cooldown - dt);
      if (t.armed && t.cooldown <= 0 && Math.hypot(this.playerX - t.hitX, this.playerY - t.hitY) < t.hitR + this.playerRadius) {
        t.cooldown = t.maxCooldown;
        this.damagePlayer(t.damage, t.hitX);
        this.spawnText(t.hitX, t.hitY - 20, `TRAP -${t.damage}`, '#e07a68', 1.05);
        this.spawnBurst(t.hitX, t.hitY - 10, '#e07a68', 10);
        const trapKey = `dungeonTrap_${dungeon.id}_${t.id}`;
        this.flags[trapKey] = (((this.flags[trapKey] as unknown as number | undefined) ?? 0) + 1) as unknown as boolean;
      }
    }
  }

  private makeDialogueCtx(talkedCount: number) {
    return {
      activeChar: this.activeChar,
      unlocked: Array.from(this.unlockedSet),
      flags: this.flags,
      stabilizedCount: this.world.sites.filter((s) => s.stabilized).length,
      truthLevel: this.computeTruth(),
      talkedCount,
    };
  }

  private clearPools(): void {
    for (const p of this.projectiles) p.active = false;
    for (const s of this.slashes) s.active = false;
    for (const pt of this.particles) pt.active = false;
    for (const ft of this.floatingTexts) ft.active = false;
  }

  private spawnProjectile(x: number, y: number, ang: number, spd: number, dmg: number, owner: 'player' | 'enemy', color: string, pierce: number, char?: PlayableCharacterId, weaponId?: string): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.active) continue;
      p.active = true;
      p.id = ++this.projSeq;
      p.x = x + Math.cos(ang) * 18;
      p.y = y + Math.sin(ang) * 18;
      p.prevX = x;
      p.prevY = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.radius = owner === 'player' ? 6 : 7;
      p.damage = dmg;
      p.owner = owner;
      p.character = char;
      p.weaponId = weaponId;
      p.color = color;
      p.life = owner === 'player' ? 1.05 : 2.1;
      p.maxLife = p.life;
      p.pierce = pierce;
      p.fading = false;
      p.hitIds.clear();
      return;
    }
  }

  private spawnSlash(x: number, y: number, angle: number, arc: number, radius: number, color: string, secondary: string, flip: boolean, style: 'duality' | 'null', heavy: boolean, weaponId?: string): void {
    for (let i = 0; i < this.slashes.length; i++) {
      const s = this.slashes[i];
      if (s.active) continue;
      s.active = true;
      s.x = x; s.y = y; s.angle = angle; s.arc = arc; s.radius = radius;
      s.color = color; s.secondary = secondary; s.flip = flip; s.style = style; s.heavy = heavy;
      s.weaponId = weaponId;
      s.life = 0.22; s.maxLife = 0.22;
      return;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const cap = this.quality === 'low' ? 36 : this.quality === 'medium' ? 85 : MAX_PARTICLES;
    const target = this.quality === 'low' ? Math.max(2, Math.ceil(count * 0.4)) : count;
    let spawned = 0;
    for (let i = 0; i < cap && spawned < target; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const a = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 170;
      p.active = true;
      p.x = x; p.y = y; p.z = 5 + Math.random() * 12;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.vz = 20 + Math.random() * 45;
      p.size = 2.4 + Math.random() * 3.2;
      p.color = color;
      p.alpha = 0.92;
      p.life = 0.28 + Math.random() * 0.3;
      p.maxLife = p.life;
      p.shape = spawned % 2 === 0 ? 'poly' : 'spark';
      spawned++;
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, scale: number): void {
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (ft.active) continue;
      ft.active = true;
      ft.x = x; ft.y = y; ft.vy = -42;
      ft.text = text; ft.color = color;
      ft.life = 0.8; ft.maxLife = 0.8; ft.scale = scale;
      return;
    }
  }

  private updateShake(dt: number): void {
    if (this.shakeMag > 0.1) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeMag *= Math.exp(-14 * dt);
    } else {
      this.shakeMag = 0; this.shakeX = 0; this.shakeY = 0;
    }
  }

  private normAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // === SAVE / LOAD ===

  /** A usable save is an object from this build or an older one (future versions are refused). */
  private isUsableSaveRaw(raw: string | null): boolean {
    if (!raw) return false;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) return false;
      if (typeof parsed.version === 'number' && parsed.version > SAVE_VERSION) return false;
      return true;
    } catch {
      return false;
    }
  }

  /** Staged save from an interrupted write, only if it parses as a usable save. */
  private readPendingSaveRaw(): string | null {
    try {
      const raw = localStorage.getItem(SAVE_PENDING_KEY);
      return this.isUsableSaveRaw(raw) ? raw : null;
    } catch {
      return null;
    }
  }

  private checkSave(): boolean {
    try {
      if (localStorage.getItem(SAVE_KEY)) return true; // primary exists (even if unreadable: Continue must offer recovery)
      return !!this.readPendingSaveRaw();
    } catch {
      return false;
    }
  }

  private saveGame(): void {
    if (this.saveLockedByUnreadable) return;
    try {
      const charEquipment = {} as SaveData['charEquipment'];
      for (const id of PLAYABLE_ORDER) {
        charEquipment[id] = {
          equipped: { ...this.chars[id].equipped },
          owned: [...this.chars[id].ownedEquipment],
        };
      }
      // A save always resumes in the overworld. Inside a dungeon, store the
      // entrance position instead of the interior coordinates.
      const resumeX = this.interior.activeId ? this.interior.returnX : this.playerX;
      const resumeY = this.interior.activeId ? this.interior.returnY : this.playerY;
      const characterStates: NonNullable<SaveData['characterStates']> = {};
      for (const id of PLAYABLE_ORDER) {
        const rt = this.chars[id];
        const maxHp = Math.round(rt.maxHp);
        const downed = rt.downed || rt.hp <= 0;
        characterStates[id] = {
          hp: downed ? 0 : Math.max(1, Math.min(maxHp, Math.round(rt.hp))),
          maxHp,
          downed,
        };
      }
      const data: SaveData = {
        version: SAVE_VERSION,
        activeChar: this.activeChar,
        unlockedChars: Array.from(this.unlockedSet),
        playerX: Math.round(resumeX),
        playerY: Math.round(resumeY),
        level: this.level,
        xp: this.xp,
        shards: this.shards,
        insight: this.insight,
        upgrades: this.upgrades,
        charEquipment,
        sharedItems: Array.from(this.sharedItems.entries()).map(([id, quantity]) => ({ id, quantity })),
        stabilizedSites: this.world.sites.filter((s) => s.stabilized).map((s) => s.id),
        discoveredWaystones: this.world.waystones.filter((w) => w.discovered).map((w) => w.id),
        discoveredLandmarks: this.world.landmarks.filter((l) => l.discovered).map((l) => l.id),
        discoveredLore: Array.from(this.discoveredLore),
        collectedTreasures: this.world.treasures.filter((t) => t.collected).map((t) => t.id),
        openedSeals: this.world.seals.filter((s) => s.opened).map((s) => s.id),
        solvedPuzzles: Array.from(this.world.solvedPuzzles),
        solvedDungeonPuzzles: Object.fromEntries(
          this.dungeons.map((d) => [d.id, Object.fromEntries(d.puzzles.map((p) => [p.id, p.state]))])
        ),
        discoveredDungeons: this.dungeons.filter((d) => !!this.flags[`dungeonFound_${d.id}`]).map((d) => d.id),
        clearedDungeons: this.dungeons.filter((d) => !!this.flags[`dungeonCleared_${d.id}`]).map((d) => d.id),
        completedDungeonRooms: Object.fromEntries(
          this.dungeons.map((d) => [d.id, d.rooms.filter((r) => !!this.flags[`dungeonRoom_${d.id}_${r.id}`]).map((r) => r.id)])
        ),
        triggeredDungeonTraps: Object.fromEntries(
          this.dungeons.flatMap((d) => d.traps.map((t) => [`dungeonTrap_${d.id}_${t.id}`, (this.flags[`dungeonTrap_${d.id}_${t.id}`] as unknown as number) ?? 0]))
        ),
        openedDungeonDoors: Object.fromEntries(
          this.dungeons.map((d) => [
            d.id,
            [...d.doors, ...d.exteriorDoors].filter((door) => door.opened).map((door) => door.id),
          ])
        ),
        discoveredChambers: this.world.chambers.filter((c) => c.discovered).map((c) => c.id),
        talkedNpcs: Object.fromEntries(this.world.npcs.map((n) => [n.id, n.talkedCount])),
        flags: this.flags,
        trackedQuestId: this.trackedQuestId,
        fogHex: encodeFog(this.world.fog),
        playTime: this.playTime,
        chapterCompleted: this.chapterCompleted,
        discoveredCharacters: Array.from(this.discoveredChars),
        characterStates,
      };
      const payload = JSON.stringify(data);
      // Never write a save that cannot be read back as a valid current-version record.
      const verify = JSON.parse(payload) as unknown;
      if (!isRecord(verify) || verify.version !== SAVE_VERSION || !isRecord(verify.characterStates)) return;
      // Stage first, verify, then replace the primary save. A failure at any step
      // leaves the previous primary save or the verified staging copy usable.
      localStorage.setItem(SAVE_PENDING_KEY, payload);
      if (localStorage.getItem(SAVE_PENDING_KEY) !== payload) return;
      localStorage.setItem(SAVE_KEY, payload);
      if (localStorage.getItem(SAVE_KEY) !== payload) return;
      try { localStorage.removeItem(SAVE_PENDING_KEY); } catch { /* staging copy can stay */ }
      this.hasSave = true;
    } catch {
      // ignore storage errors (quota, unavailable storage, interrupted write)
    }
  }

  private loadGame(): boolean {
    try {
      const primaryRaw = localStorage.getItem(SAVE_KEY);
      let raw: string | null = null;
      let recoveredFromPending = false;
      if (primaryRaw) {
        let primaryParsed: unknown = null;
        try { primaryParsed = JSON.parse(primaryRaw); } catch { primaryParsed = null; }
        if (isRecord(primaryParsed)) {
          // A newer-format save is refused; never replace it with an older staged copy.
          if (typeof primaryParsed.version === 'number' && primaryParsed.version > SAVE_VERSION) return false;
          raw = primaryRaw;
        } else {
          // Primary is corrupt or partially written: use a verified staged copy if one exists.
          raw = this.readPendingSaveRaw();
          recoveredFromPending = !!raw;
        }
      } else {
        raw = this.readPendingSaveRaw();
        recoveredFromPending = !!raw;
      }
      if (!raw) return false;
      const parsed: unknown = JSON.parse(raw);
      // --- Validation: a save that is not an object, or comes from a newer
      // format than this build understands, is refused instead of half-loaded.
      if (!isRecord(parsed)) return false;
      if (typeof parsed.version === 'number' && parsed.version > SAVE_VERSION) return false;
      const d = parsed;
      if (recoveredFromPending) {
        // Finish the interrupted write by promoting the verified staged copy.
        try {
          localStorage.setItem(SAVE_KEY, raw);
          if (localStorage.getItem(SAVE_KEY) === raw) localStorage.removeItem(SAVE_PENDING_KEY);
        } catch { /* keep playing from the staged copy */ }
      }
      const strArr = (v: unknown): string[] =>
        Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
      const strSet = (v: unknown): Set<string> => new Set(strArr(v));
      const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity): number =>
        typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
      const isPlayableId = (v: unknown): v is PlayableCharacterId =>
        typeof v === 'string' && (PLAYABLE_ORDER as string[]).includes(v);

      this.world = buildWorld();
      this.dungeons = structuredClone(DUNGEON_CATALOG);
      this.interiorTrapsByDungeon.clear();
      this.chars = createInitialCharacters();
      const savedUnlocked = strArr(d.unlockedChars).filter(isPlayableId);
      this.unlockedSet = new Set<PlayableCharacterId>(savedUnlocked.length ? savedUnlocked : ['jon']);
      this.unlockedSet.add('jon');
      const savedEquipment = isRecord(d.charEquipment) ? d.charEquipment : {};
      for (const id of PLAYABLE_ORDER) {
        this.chars[id].unlocked = this.unlockedSet.has(id);
        const savedEq = savedEquipment[id];
        if (isRecord(savedEq)) {
          // Filter strictly by owner so equipment can never cross characters
          const validOwned = strArr(savedEq.owned).filter((eid) => EQUIPMENT_CATALOG[eid]?.owner === id);
          if (validOwned.length) this.chars[id].ownedEquipment = validOwned;
          const equipped = isRecord(savedEq.equipped) ? savedEq.equipped : {};
          for (const slot of ['weapon', 'garment', 'keepsake'] as const) {
            const eid = equipped[slot];
            if (typeof eid === 'string' && EQUIPMENT_CATALOG[eid]?.owner === id && this.chars[id].ownedEquipment.includes(eid)) {
              this.chars[id].equipped[slot] = eid;
            }
          }
        }
      }
      this.activeChar = isPlayableId(d.activeChar) && this.unlockedSet.has(d.activeChar) ? d.activeChar : 'jon';
      this.playerX = num(d.playerX, 2400, 200, WORLD_SIZE - 200);
      this.playerY = num(d.playerY, 2515, 200, WORLD_SIZE - 200);
      this.cameraX = this.playerX;
      this.cameraY = this.playerY;
      this.level = Math.floor(num(d.level, 1, 1, 999));
      this.xp = num(d.xp, 0, 0, 1e9);
      this.shards = num(d.shards, 35, 0, 1e9);
      this.insight = Math.floor(num(d.insight, 0, 0, 1e6));
      // Upgrades: keep only known ids with valid ranks
      this.upgrades = {};
      if (isRecord(d.upgrades)) {
        for (const [uid, rank] of Object.entries(d.upgrades)) {
          const def = UPGRADES.find((u) => u.id === uid);
          if (def && typeof rank === 'number' && Number.isFinite(rank) && rank >= 1) {
            this.upgrades[uid] = Math.min(def.maxRank, Math.floor(rank));
          }
        }
      }
      // Flags: keep boolean story flags and finite numeric dungeon counters only
      this.flags = {};
      if (isRecord(d.flags)) {
        for (const [key, value] of Object.entries(d.flags)) {
          if (typeof value === 'boolean') this.flags[key] = value;
          else if (typeof value === 'number' && Number.isFinite(value)) {
            (this.flags as unknown as Record<string, number>)[key] = value;
          }
        }
      }
      // Interior encounters are re-created on entry, so drop their transient spawn markers.
      for (const key of Object.keys(this.flags)) {
        if (key.startsWith('dungeonSpawned_')) delete this.flags[key];
      }
      this.trackedQuestId = typeof d.trackedQuestId === 'string' && d.trackedQuestId ? d.trackedQuestId : 'q_main_1';
      this.playTime = num(d.playTime, 0, 0, 1e9);
      this.chapterCompleted = d.chapterCompleted === true;
      const savedDiscovered = strArr(d.discoveredCharacters);
      this.discoveredChars = new Set<string>(savedDiscovered.length ? savedDiscovered : ['jon']);
      for (const id of this.unlockedSet) this.discoveredChars.add(id);
      this.discoveredLore = strSet(d.discoveredLore);
      this.sharedItems.clear();
      const savedItems = Array.isArray(d.sharedItems) ? d.sharedItems : [];
      for (const it of savedItems) {
        if (!isRecord(it) || typeof it.id !== 'string') continue;
        const def = SHARED_ITEM_DEFS[it.id];
        const qty = num(it.quantity, 0, 0, 999);
        if (def && qty > 0) this.sharedItems.set(it.id, Math.min(def.maxStack * 99, Math.floor(qty)));
      }
      const stabilized = strSet(d.stabilizedSites);
      for (const s of this.world.sites) if (stabilized.has(s.id)) s.stabilized = true;
      // Restore discoveries from saves made before the canal gates existed.
      if (this.flags.dungeonCol_dungeon_sanctum_col_sanctum_half_map) this.flags.flag_sanctum_secret_seen = true;
      if (this.flags.dungeonCol_dungeon_sanctum_col_sanctum_prayer) this.flags.flag_sanctum_vault_seen = true;
      // Restore interior/dungeon flags
      this.interior.activeId = null; // Always resume in overworld
      // Rehydrate dungeon collections from flag-backed storage (no schema break)
      for (const dungeon of this.dungeons) {
        for (const col of dungeon.collectibles) {
          if (this.flags[`dungeonCol_${dungeon.id}_${col.id}`]) col.collected = true;
        }
        for (const door of [...dungeon.doors, ...dungeon.exteriorDoors]) {
          if (this.flags[`dungeonOpened_${dungeon.id}_${door.id}`] || this.flags[`doorOpened_${door.id}`]) door.opened = true;
        }
        for (const p of dungeon.puzzles) {
          const saved = this.flags[`dungeonPuzzle_${dungeon.id}_${p.id}`];
          if (typeof saved === 'number' && Number.isFinite(saved)) {
            p.state = Math.min(p.maxStates - 1, Math.max(0, Math.floor(saved)));
          }
        }
      }
      const waystones = strSet(d.discoveredWaystones);
      for (const w of this.world.waystones) if (waystones.has(w.id)) w.discovered = true;
      const landmarks = strSet(d.discoveredLandmarks);
      for (const l of this.world.landmarks) if (landmarks.has(l.id)) l.discovered = true;
      for (const r of this.world.records) if (this.discoveredLore.has(r.id)) { r.discovered = true; r.revealed = true; }
      const treasures = strSet(d.collectedTreasures);
      for (const t of this.world.treasures) if (treasures.has(t.id)) { t.collected = true; t.revealed = true; }
      const seals = strSet(d.openedSeals);
      for (const sl of this.world.seals) if (seals.has(sl.id)) sl.opened = true;
      for (const pid of strArr(d.solvedPuzzles)) this.world.solvedPuzzles.add(pid);
      const chambers = strSet(d.discoveredChambers);
      for (const c of this.world.chambers) if (chambers.has(c.id)) c.discovered = true;
      // Secret passages: discovered/opened state lives in flags (no save-schema change needed).
      for (const sec of this.world.secrets) {
        sec.discovered = !!this.flags[`secretFound_${sec.id}`];
        sec.opened = !!this.flags[`secretOpened_${sec.id}`];
      }
      const talked = isRecord(d.talkedNpcs) ? d.talkedNpcs : {};
      for (const n of this.world.npcs) n.talkedCount = Math.max(0, Math.floor(num(talked[n.id], 0, 0, 1e6)));
      if (typeof d.fogHex === 'string' && /^[0-9a-fA-F]+$/.test(d.fogHex)) decodeFog(d.fogHex, this.world.fog);
      revealFogAt(this.world, this.playerX, this.playerY, 360);
      this.refreshStats(false);
      // Health / downed state: version 3 stores it; older saves default to full HP.
      this.applySavedCharacterStates(d);
      // Mark already-completed quests as rewarded so they don't double-grant
      this.rewardedQuests.clear();
      for (const q of evaluateQuests(this.world, this.chars, this.flags, this.discoveredLore, this.chapterCompleted)) {
        if (q.status === 'completed') this.rewardedQuests.add(q.id);
      }
      this.region = getRegionAt(this.playerX, this.playerY);
      this.visitedRegions = new Set<RegionId>([this.region]);
      updateLoadedRegions(this.world, this.playerX, this.playerY, this.getStreamMargin());
      audio.setRegion(this.region);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Restore per-character HP and downed state from a validated save.
   * Older saves (no characterStates) and invalid entries default to full HP.
   * maxHp always comes from the live progression stats; a stored maxHp is checked
   * for sanity only, and stored HP is clamped to the real maximum.
   */
  private applySavedCharacterStates(d: Record<string, unknown>): void {
    const saved = isRecord(d.characterStates) ? d.characterStates : null;
    for (const id of PLAYABLE_ORDER) {
      const rt = this.chars[id];
      const st = saved && isRecord(saved[id]) ? (saved[id] as Record<string, unknown>) : null;
      const storedMax = st && typeof st.maxHp === 'number' && Number.isFinite(st.maxHp) ? st.maxHp : null;
      const maxSane = storedMax === null || (storedMax > 0 && storedMax <= 1e6);
      const hpRaw = st ? st.hp : undefined;
      const hasValidHp = typeof hpRaw === 'number' && Number.isFinite(hpRaw);
      if (!rt.unlocked || !st || !maxSane) {
        // New, locked, missing or nonsensical entry: full HP and alive.
        rt.downed = false;
        rt.hp = rt.maxHp;
        continue;
      }
      const downed = st.downed === true || (hasValidHp && (hpRaw as number) <= 0);
      if (downed) {
        rt.downed = true;
        rt.hp = 0;
      } else if (!hasValidHp) {
        rt.downed = false;
        rt.hp = rt.maxHp;
      } else {
        rt.downed = false;
        rt.hp = Math.min(rt.maxHp, Math.max(1, Math.round(hpRaw as number)));
      }
    }
    // The active character must be alive. If not, switch to another living character.
    if (this.chars[this.activeChar].downed) {
      const survivor = PLAYABLE_ORDER.find((id) => id !== this.activeChar && this.chars[id].unlocked && !this.chars[id].downed);
      if (survivor) this.activeChar = survivor;
    }
    // Never restore a state where every unlocked character is downed (unwinnable).
    const anyAlive = PLAYABLE_ORDER.some((id) => this.chars[id].unlocked && !this.chars[id].downed);
    if (!anyAlive) {
      const rt = this.chars[this.activeChar];
      rt.downed = false;
      rt.hp = Math.max(1, Math.round(rt.maxHp * 0.25));
    }
  }

  // === RENDER & SNAPSHOT ===

  /** Lightweight deterministic day cycle (7-minute loop) starting in daylight. */
  private getDayPhase(): DayPhase {
    const f = (this.time / 420 + 0.18) % 1;
    if (f < 0.08) return 'dawn';
    if (f < 0.58) return 'day';
    if (f < 0.68) return 'dusk';
    return 'night';
  }

  /** Deterministic regional weather windows (75s each); no per-frame allocation. */
  private getWeather(): WeatherKind {
    const window = Math.floor(this.time / 75);
    const patterns: Record<RegionId, WeatherKind[]> = {
      settlement: ['clear', 'clear', 'mist', 'clear', 'drizzle'],
      desert: ['clear', 'desert_haze', 'clear', 'desert_haze', 'clear'],
      rainforest: ['canopy_mist', 'drizzle', 'canopy_mist', 'drizzle', 'clear'],
      fractured: ['clear', 'mist', 'clear', 'desert_haze', 'clear'],
      coast: ['sea_mist', 'clear', 'drizzle', 'sea_mist', 'clear'],
    };
    const offsets: Record<RegionId, number> = {
      settlement: 0,
      desert: 1,
      rainforest: 2,
      fractured: 3,
      coast: 4,
    };
    const list = patterns[this.region];
    return list[(window + offsets[this.region]) % list.length];
  }

  /** Cheap sampled line-of-sight: blocked by closed seals, the central marker, and solid props (spatial grid). */
  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    if (this.interior.activeId === 'dungeon_sanctum') {
      const dungeon = this.getActiveDungeon()!;
      const count = Math.ceil(Math.hypot(x2-x1,y2-y1)/8);
      for (let i=1;i<count;i++) {
        const x=x1+(x2-x1)*i/count, y=y1+(y2-y1)*i/count;
        const p=sanctumPosition(dungeon,x,y,0);
        if (p.x !== x || p.y !== y) return false;
      }
      return true;
    }
    if (this.interior.activeId) return Math.hypot(x2 - x1, y2 - y1) < 1400;
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (Math.hypot(px - 2400, py - 2400) < 44) return false;
      for (const s of this.world.seals) {
        if (s.opened) continue;
        if (px > s.x - 6 && px < s.x + s.w + 6 && py > s.y - 6 && py < s.y + s.h + 6) return false;
      }
      const bucket = this.world.propGrid.get(getPropGridKey(Math.floor(px / PROP_GRID_CELL), Math.floor(py / PROP_GRID_CELL)));
      if (bucket) {
        for (let b = 0; b < bucket.length; b++) {
          const p = bucket[b];
          const rr = p.radius * 0.8;
          const dx = px - p.x;
          const dy = py - p.y;
          if (dx * dx + dy * dy < rr * rr) return false;
        }
      }
    }
    return true;
  }

  private collectYuLinkTargets(): void {
    this.yuLinkTargets.length = 0;
    if (this.activeChar !== 'yu' || this.quality === 'low' || this.phase !== 'playing') return;
    const maxR = 420;
    const maxRSq = maxR * maxR;
    const tryAdd = (tx: number, ty: number) => {
      const idx = this.yuLinkTargets.length;
      if (idx >= 5) return;
      const dx = tx - this.playerX;
      const dy = ty - this.playerY;
      if (dx * dx + dy * dy <= maxRSq) {
        const slot = this.yuLinkPool[idx];
        slot.x = tx;
        slot.y = ty;
        slot.kind = 'anchor';
        this.yuLinkTargets.push(slot);
      }
    };
    for (const s of this.world.seals) if (!s.opened) tryAdd(s.x + s.w * 0.5, s.y + s.h * 0.5);
    for (const ws of this.world.waystones) tryAdd(ws.x, ws.y);
    for (const pn of this.world.puzzles) tryAdd(pn.x, pn.y);
    for (const st of this.world.sites) tryAdd(st.x, st.y);
  }

  private render(dt: number): void {
    this.collectYuLinkTargets();
    const animProg =
      this.playerAnimDuration > 0 && this.playerAnimTimer > 0
        ? 1 - this.playerAnimTimer / this.playerAnimDuration
        : 0;
    const activeRt = this.chars[this.activeChar];

    const renderState: RenderState = {
      phase: this.phase,
      quality: this.quality,
      dayPhase: this.getDayPhase(),
      weather: this.getWeather(),
      time: this.time,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      region: this.region,
      activeChar: this.activeChar,
      unlockedChars: this.unlockedSet,
      playerX: this.playerX,
      playerY: this.playerY,
      playerVx: this.playerVx,
      playerVy: this.playerVy,
      playerFacing: this.playerFacing,
      playerAnim: this.playerAnim,
      playerAnimProgress: animProg,
      playerCombo: this.activeComboStep,
      playerExpr: this.playerExpr,
      playerInvuln: this.playerInvuln,
      playerHitFlash: this.playerHitFlash,
      playerHitDirX: this.playerHitDirX,
      playerBlocking: this.blocking,
      playerPressure: activeRt.pressure,
      playerDeathProgress: this.playerDeathProgress,
      playerEquipped: activeRt.equipped,
      shiftTransition: this.shiftTransition,
      yuLinkTargets: this.yuLinkTargets,
      idleLookOffset: this.idleLookOffset,
      idleAdjust: this.idleAdjust,
      dashTimer: this.dashTimer,
      dashCooldown: this.dashCooldown,
      dashMaxCooldown: this.dashMaxCooldown,
      shiftFlash: this.shiftFlash,
      shiftFlashColor: this.shiftFlashColor,
      scarfTrail: this.scarfTrail,
      world: this.world,
      flags: this.flags,
      projectiles: this.projectiles,
      slashes: this.slashes,
      zones: this.zones,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      afterimages: this.afterimages,
      ambientEvent: this.ambientEvent,
      interactPrompt: this.interactPrompt,
      stabilizedCount: this.world.sites.filter((s) => s.stabilized).length,
      objectiveTarget: this.cachedObjective,
      inInterior: !!this.interior.activeId,
      dungeon: this.getActiveDungeon(),
    };

    // Render the illustrated scene directly at the display canvas resolution.
    // The overlay remains a separate pass so labels and prompts are drawn once.
    this.renderer.render(this.ctx, this.width, this.height, renderState);
    this.renderer.renderOverlay(this.ctx, this.width, this.height, renderState);

    if (this.minimapCanvas && this.phase === 'playing' && !this.interior.activeId) {
      this.minimapTimer -= dt;
      if (this.minimapTimer <= 0) {
        this.minimapTimer = this.quality === 'low' ? 0.16 : 0.09;
        const mctx = this.minimapCanvas.getContext('2d');
        if (mctx) {
          this.renderer.renderMinimap(mctx, this.minimapCanvas.width, this.world, this.playerX, this.playerY, this.activeChar);
        }
      }
    }
  }

  private emitSnapshot(): void {
    const elite = this.world.enemies.find((e) => e.isElite && !e.dead && e.state !== 'dying' && Math.hypot(e.x - this.playerX, e.y - this.playerY) < 900) ?? null;
    const charsSnap = {} as HudSnapshot['characters'];
    for (const id of PLAYABLE_ORDER) {
      const c = this.chars[id];
      charsSnap[id] = {
        unlocked: c.unlocked,
        hp: Math.ceil(c.hp),
        maxHp: c.maxHp,
        abilityReady: c.abilityTimer <= 0 ? 1 : Math.max(0, 1 - c.abilityTimer / c.abilityCooldown),
        downed: c.downed,
        pressure: Math.round(c.pressure),
        equipped: { ...c.equipped },
        ownedEquipment: [...c.ownedEquipment],
      };
    }

    const sharedItems: SharedItem[] = [];
    for (const [id, quantity] of this.sharedItems.entries()) {
      const def = SHARED_ITEM_DEFS[id];
      if (def && quantity > 0) sharedItems.push({ ...def, quantity });
    }

    const quests = evaluateQuests(this.world, this.chars, this.flags, this.discoveredLore, this.chapterCompleted);
    const tracked = quests.find((q) => q.id === this.trackedQuestId && q.status === 'active') ?? quests.find((q) => q.status === 'active');
    this.cachedObjective = tracked ? { x: tracked.target.x, y: tracked.target.y, color: '#e8d49c' } : null;

    this.onSnapshot({
      phase: this.phase,
      hasSave: this.hasSave,
      activeChar: this.activeChar,
      characters: charsSnap,
      dashReady: this.dashCooldown <= 0 ? 1 : Math.max(0, 1 - this.dashCooldown / this.dashMaxCooldown),
      shiftSurgeActive: this.shiftSurgeWindow > 0,
      contextualShiftChar: this.contextualShiftChar,
      level: this.level,
      xp: this.xp,
      xpToNext: 110 + (this.level - 1) * 55,
      shards: this.shards,
      tonicCount: this.sharedItems.get('item_tonic') ?? 0,
      truthLevel: this.computeTruth(),
      region: this.region,
      loadedRegions: Array.from(this.world.loadedChunks.keys()),
      playerX: this.playerX,
      playerY: this.playerY,
      playerAnim: this.playerAnim,
      quests,
      questChains: evaluateQuestChains(this.flags, this.discoveredLore, quests),
      trackedQuestId: this.trackedQuestId,
      stabilizedCount: this.world.sites.filter((s) => s.stabilized).length,
      loreCount: this.discoveredLore.size,
      totalLore: LORE_CATALOG.length,
      landmarkCount: this.world.landmarks.filter((l) => l.discovered).length,
      totalLandmarks: this.world.landmarks.length,
      treasureCount: this.world.treasures.filter((t) => t.collected).length,
      totalTreasures: this.world.treasures.length,
      dungeons: this.dungeons.map((d) => ({
        id: d.id,
        name: d.name,
        subtitle: d.subtitle,
        category: d.category,
        discovered: !!this.flags[`dungeonFound_${d.id}`],
        cleared: !!this.flags[`dungeonCleared_${d.id}`],
        completedRoomCount: d.rooms.filter((r) => !!this.flags[`dungeonRoom_${d.id}_${r.id}`]).length,
        totalRoomCount: d.rooms.length,
        isProposal: d.isProposal,
      })),
      journal: this.dungeons.map((d) => ({
        id: d.id,
        name: d.name,
        subtitle: d.subtitle,
        category: d.category,
        discovered: !!this.flags[`dungeonFound_${d.id}`],
        cleared: !!this.flags[`dungeonCleared_${d.id}`],
        roomsFound: d.rooms.filter((r) => !!this.flags[`dungeonRoom_${d.id}_${r.id}`]).length,
        roomsTotal: d.rooms.length,
        note: d.journalNote,
        isProposal: !!d.isProposal,
      })),
      dungeonCount: this.dungeons.filter((d) => !!this.flags[`dungeonFound_${d.id}`]).length,
      totalDungeons: this.dungeons.length,
      clearedDungeonCount: this.dungeons.filter((d) => !!this.flags[`dungeonCleared_${d.id}`]).length,
      sharedItems,
      upgrades: { ...this.upgrades },
      interactPrompt: this.interactPrompt,
      elite: elite
        ? {
            name: elite.name,
            category: elite.category,
            hp: Math.max(0, Math.ceil(elite.hp)),
            maxHp: elite.maxHp,
            ward: Math.max(0, Math.ceil(elite.ward)),
            maxWard: elite.maxWard,
            phase: elite.phase,
            color: elite.accent,
          }
        : null,
      dialogue: this.dialogue,
      introCard: this.introCard,
      banner: this.banner,
      whisper: this.whisper,
      ambientEventLabel: this.ambientEvent?.label ?? null,
      toasts: this.toasts.map(({ id, title, subtitle, color }) => ({ id, title, subtitle, color })),
      muted: audio.isMuted(),
      quality: this.quality,
      populationDensity: this.populationDensity,
      dayPhase: this.getDayPhase(),
      weather: this.getWeather(),
      fps: this.fps,
      fogGrid: Array.from(this.world.fog),
      waystones: this.world.waystones.map((w) => ({ ...w })),
      landmarks: this.world.landmarks.map((l) => ({ id: l.id, name: l.name, region: l.region, x: l.x, y: l.y, discovered: l.discovered })),
      sites: this.world.sites.map((s) => ({ id: s.id, name: s.name, region: s.region, x: s.x, y: s.y, stabilized: s.stabilized, color: s.color })),
      discoveredLoreIds: Array.from(this.discoveredLore),
      solvedPuzzleIds: Array.from(this.world.solvedPuzzles),
      secrets: this.world.secrets.map((s) => ({
        id: s.id,
        name: s.name,
        region: s.region,
        discovered: s.discovered,
        opened: s.opened,
        hint: s.hint,
        revealMode: s.revealMode,
      })),
      secretCount: this.world.secrets.filter((s) => s.discovered).length,
      totalSecrets: this.world.secrets.length,
      chamberCount: this.world.chambers.filter((c) => c.discovered).length,
      totalChambers: this.world.chambers.length,
      chapterCompleted: this.chapterCompleted,
      playTime: this.playTime,
      defeatedCount: this.defeatedCount,
      encounteredKarim: !!this.flags.karimTalked,
      inInterior: !!this.interior.activeId,
      activeDungeonName: this.getActiveDungeon()?.name ?? null,
      shopStock: this.buildShopStock(),
      roster: this.buildRoster(),
      discoveredCharacterCount: this.discoveredChars.size,
      totalCharacters: ROSTER_ORDER.length,
    });
  }
}
