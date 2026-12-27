export type PlayableCharacterId = 'jon' | 'vivian' | 'yu';

export type CatalogueCharacterId =
  | PlayableCharacterId
  | 'karim'
  | 'julian'
  | 'mera'
  | 'myrin'
  | 'milo'
  | 'tessa'
  | 'caroline';

export type PortraitId =
  | CatalogueCharacterId
  | 'orin'
  | 'maren'
  | 'dax'
  | 'tablet'
  | 'anomaly';

export type RegionId =
  | 'settlement' // Environment E: Forgotten Settlements (Center)
  | 'desert'     // Environment A: Ancient Desert Region (West)
  | 'rainforest' // Environment B: Dense Rainforest Region (North)
  | 'fractured'  // Environment C: Fractured Landscapes (East)
  | 'coast';     // Environment D: Water & Coastal Regions (South)

export type GamePhase =
  | 'title'
  | 'playing'
  | 'dialogue'
  | 'paused'
  | 'map'
  | 'inventory'
  | 'codex'
  | 'shop'
  | 'defeated'
  | 'chapter_end';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export type WeatherKind =
  | 'clear'
  | 'drizzle'
  | 'mist'
  | 'sea_mist'
  | 'canopy_mist'
  | 'desert_haze';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'attack'
  | 'dodge'
  | 'ability'
  | 'hit'
  | 'death'
  | 'interact';

export type FacialExpression =
  | 'neutral'
  | 'focused'
  | 'strained'
  | 'hurt'
  | 'observant'
  | 'exhausted';

export type CharacterStatus =
  | 'playable_start'
  | 'playable_story'
  | 'in_world_echo'
  | 'planned_catalogue';

export type EquipmentSlot = 'weapon' | 'garment' | 'keepsake';

export interface EquipmentItem {
  id: string;
  name: string;
  owner: PlayableCharacterId; // Strictly character-bound; never transferred or duplicated
  slot: EquipmentSlot;
  description: string;
  bonusDamage?: number;
  bonusMaxHp?: number;
  bonusSpeed?: number;
  bonusCooldownPct?: number; // e.g. 0.1 = -10% cooldown
  isProposal?: boolean;
}

export interface SharedItem {
  id: string;
  name: string;
  category: 'quest' | 'consumable' | 'resource' | 'clue';
  description: string;
  quantity: number;
  maxStack: number;
  usable?: boolean;
  healAmount?: number;
}

export interface CatalogueCharacterDef {
  id: CatalogueCharacterId;
  index: number; // 1..10 of 23
  name: string;
  epithet: string;
  secondaryTitle: string;
  status: CharacterStatus;
  domain: string;
  accentColor: string;
  secondaryColor: string;
  personality: string;
  visualNotes: string;
  systemRole: string; // How this failure-point balances the Paradox System
  canonNote?: string;
}

export interface PlayableCharacterDef extends CatalogueCharacterDef {
  id: PlayableCharacterId;
  keyHint: string;
  baseMaxHp: number;
  baseDamage: number;
  moveSpeed: number;
  walkSpeed: number;
  attackCooldown: number;
  attackName: string;
  attackDesc: string;
  abilityName: string;
  abilityDesc: string;
  abilityCooldown: number;
  passiveName: string;
  passiveDesc: string;
  coatColor: string;
  innerColor: string;
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  startingEquipment: Record<EquipmentSlot, string>;
}

export interface CharacterRuntime {
  id: PlayableCharacterId;
  unlocked: boolean;
  hp: number;
  maxHp: number;
  abilityTimer: number;
  abilityCooldown: number;
  downed: boolean;
  pressure: number; // 0..100 (primarily drives Jon's escalating duality under pressure)
  equipped: Record<EquipmentSlot, string>;
  ownedEquipment: string[]; // Strictly owned by this character only
}

export interface UpgradeDef {
  id: string;
  character: PlayableCharacterId;
  name: string;
  description: string;
  maxRank: number;
  costs: number[];
  statTag: string;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  isProposalName?: boolean;
  center: { x: number; y: number };
  bounds: { x: number; y: number; w: number; h: number };
  groundColor: string;
  groundAccent: string;
  grassColor: string;
  ambientTint: string;
  particleColor: string;
  chordRoot: number;
}

export interface WaterZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  region: RegionId;
  kind: 'river' | 'oasis' | 'sea' | 'wetland' | 'chasm' | 'waterfall_pool';
  waterfallEdge?: 'top' | 'left' | 'right';
}

export interface Bridge {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
  kind: 'wood' | 'stone' | 'overlap' | 'auroral' | 'sluice';
  lingerTimer: number;
  puzzleId?: string;
  label?: string;
}

export interface SealBarrier {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'impossible_lock' | 'puzzle_gate' | 'story_gate';
  opened: boolean;
  hitFlash: number;
  orientation: 'horizontal' | 'vertical';
  puzzleId?: string;
  label: string;
}

export interface RoadSegment {
  points: Array<{ x: number; y: number }>;
  width: number;
  style: 'cobble' | 'sand_trail' | 'forest_path' | 'broken_slate' | 'coastal_stone';
}

export type PropKind =
  // Settlement / Forgotten
  | 'house_abandoned'
  | 'house_ruined'
  | 'arch_unfinished'
  | 'table_abandoned'
  | 'easel_clue'
  | 'lamp_iron'
  | 'tree_birch'
  | 'out_of_place_clock'
  // Desert (Egyptian-inspired original)
  | 'mesa_rock'
  | 'sand_monument'
  | 'buried_pillar'
  | 'buried_house'
  | 'oasis_palm'
  | 'dune_ridge'
  | 'chamber_entrance'
  // Rainforest (Amazon-inspired)
  | 'kapok_tree'
  | 'fern_cluster'
  | 'thick_roots'
  | 'moss_ruin'
  | 'cave_mouth'
  | 'unusual_flora'
  | 'waterfall_cliff'
  // Fractured
  | 'floating_isle'
  | 'tilted_basalt'
  | 'suspended_block'
  | 'inverted_obelisk'
  | 'broken_stair'
  // Coastal & Wetland
  | 'coastal_house'
  | 'wooden_dock'
  | 'moored_boat'
  | 'wetland_reeds'
  | 'lighthouse_ruin'
  | 'cistern_entrance'
  // Generic stylized
  | 'lowpoly_rock'
  | 'strange_symbol';

export interface WorldProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  radius: number;
  scale: number;
  region: RegionId;
  solid: boolean;
  seed: number;
  uncannyShadow?: boolean; // Subtle "something feels slightly wrong" inverted shadow
  floorOnly?: boolean;
  label?: string;
}

export interface WildlifeEntity {
  id: string;
  kind: 'bird' | 'desert_scarab' | 'fish_ripple' | 'forest_moth';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  phase: number;
  color: string;
  region: RegionId;
}

export interface GrassTuft {
  x: number;
  y: number;
  scale: number;
  seed: number;
  region: RegionId;
  accent: boolean;
}

export interface Landmark {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  radius: number;
  discovered: boolean;
  xp: number;
  note: string;
}

export interface Waystone {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  discovered: boolean;
}

export interface PuzzleNode {
  id: string;
  puzzleId: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  state: number;
  maxStates: number;
  targetState: number;
  kind: 'sundial_stone' | 'sun_mirror' | 'sluice_wheel' | 'echo_stone' | 'mirror_pair';
  /** For ordered puzzles: the 1-based press order this node expects. */
  sequenceOrder?: number;
  /** For linked puzzles: interacting this node also toggles its partner(s). */
  linkedNodeId?: string;
}

export interface LoreRecord {
  id: string;
  title: string;
  region: RegionId;
  x: number;
  y: number;
  discovered: boolean;
  hiddenForVivian?: boolean;
  revealed: boolean;
  isProposal: boolean;
  surfaceText: string;
  contradictionText: string;
  truthThreshold: number;
  relatedCharacter?: CatalogueCharacterId;
  /** Only visible while this character is the active lens (no map marker). */
  requiresCharacter?: CatalogueCharacterId;
  /** Only readable once this story flag is set (e.g. spoke with Karim). */
  requiresFlag?: string;
  /** Julian decipherment: needs this shared item held to read the glyphs. */
  requiresItemId?: string;
  /** Jon's dual timeline: the second reading is available to him regardless of Truth level. */
  dualReadingForJon?: boolean;
  /** Vivian's Choice-Sight offers a possibility, never a certainty. */
  choiceSightHint?: string;
}

/**
 * A concealed place that is never marked on the world map before it is found.
 * Revealed by observation or the correct character lens, then opened deliberately.
 * [PROPOSAL] All PARADOX-lore content attached to secrets is unapproved draft material.
 */
export interface SecretPassage {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  revealMode: 'observation' | 'tessa_shadow' | 'vivian_sight' | 'yu_absence';
  revealRadius: number;
  requiresFlag?: string;
  loreId: string;
  description: string;
  hint: string;
  rewardShards: number;
  rewardXp: number;
  rewardItemId?: string;
  rewardEquipmentId?: string;
  discovered: boolean;
  opened: boolean;
  isProposal: boolean;
}

export interface TreasureCache {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  shards: number;
  xp: number;
  collected: boolean;
  hiddenForVivian?: boolean;
  revealed: boolean;
  grantEquipmentId?: string;
  grantSharedItem?: { id: string; quantity: number };
}

export interface SubChamber {
  id: string;
  name: string;
  region: RegionId;
  entryX: number;
  entryY: number;
  exitX: number;
  exitY: number;
  requiresPuzzle?: string;
  discovered: boolean;
  loreId: string;
  treasureId: string;
  description: string;
  /** Hidden facilities/grottos use the same entry flow but different presentation. */
  kind?: 'chamber' | 'facility' | 'grotto' | 'vault';
  isProposal?: boolean;
  requiresFlag?: string;
}

export type NpcCategory =
  | 'villager'
  | 'merchant'
  | 'traveller'
  | 'guard'
  | 'researcher'
  | 'historian'
  | 'questgiver'
  | 'blacksmith'
  | 'healer'
  | 'faction'
  | 'special';

export type NpcMoveStyle = 'idle' | 'walker' | 'patrol' | 'worker' | 'guard';

export interface NpcLook {
  skin: string;
  hair: string;
  hairStyle: number;
  coat: string;
  accent: string;
  trousers: string;
  age: number; // 0 young, 1 adult, 2 old
  head: number; // head size multiplier
  height: number; // body height multiplier
  build: number; // torso width multiplier
}

export interface NpcScheduleStop {
  x: number;
  y: number;
  label: string;
  /** When set, the NPC spends this phase in another region (appears in more than one place). */
  region?: RegionId;
}

/** A world event moves an NPC to a new place when a story flag becomes true. */
export interface NpcEventMove {
  flag: string;
  x: number;
  y: number;
  role?: string;
}

export interface NPCEntity {
  id: string;
  name: string;
  title: string;
  region: RegionId;
  /** The region this NPC returns to when the phase has no remote stop. */
  baseRegion?: RegionId;
  x: number;
  y: number;
  portrait: PortraitId;
  characterId?: CatalogueCharacterId; // If this NPC is one of the 10 PARADOX characters
  dialogueId: string;
  talkedCount: number;
  facing: number;
  hiddenWhenUnlocked?: PlayableCharacterId; // Hide world NPC once unlocked as playable
  coatColor: string;
  accentColor: string;
  isEcho?: boolean;

  // --- Population NPC fields (non-playable inhabitants) ---
  population?: boolean;
  category?: NpcCategory;
  role?: string;
  personality?: string;
  background?: string;
  look?: NpcLook;
  homeX?: number;
  homeY?: number;
  roamRadius?: number;
  moveStyle?: NpcMoveStyle;
  speed?: number;
  schedule?: Partial<Record<DayPhase, NpcScheduleStop>>;
  hiddenAt?: DayPhase[];
  shopkeeper?: boolean;
  questId?: string;
  /** Service the NPC can offer after the player finds the right thing. */
  service?: 'survey' | 'heal' | 'interpret';
  /** Moves once, when its flag turns true. */
  eventMove?: NpcEventMove;
  eventMoveApplied?: boolean;
  /** 1 = filler, 2 = useful, 3 = important. Used by population density settings. */
  priority?: number;
  /** Runtime AI state (not saved). */
  animPhase?: number;
  walkAmount?: number;
  moving?: boolean;
  bubble?: string | null;
  bubbleTimer?: number;
  chatTimer?: number;
  alertTimer?: number;
  hidden?: boolean;
  workPulse?: number;
}

export interface AnomalySite {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  stabilized: boolean;
  active: boolean;
  eliteName: string;
  eliteKind: EnemyKind;
  color: string;
  rewardShards: number;
  rewardXp: number;
  loreIdOnClear: string;
}

export type EnemyCategory = 'vector' | 'hunter' | 'corrupted' | 'elite';

export type EnemyKind =
  | 'vector_drone'
  | 'hunter_stalker'
  | 'corrupted_beast'
  | 'elite_desert'
  | 'elite_rainforest'
  | 'elite_fractured'
  | 'dune_stalker'
  | 'sand_burrower'
  | 'ash_sentinel'
  | 'thornback'
  | 'root_crawler'
  | 'moss_guardian';

export interface EnemyEntity {
  id: string;
  category: EnemyCategory;
  kind: EnemyKind;
  name: string;
  region: RegionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  radius: number;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  speed: number;
  damage: number;
  xp: number;
  shards: number;
  siteId?: string;
  isElite: boolean;
  phase: number; // 1 or 2 for Elites
  state:
    | 'idle'
    | 'patrol'
    | 'investigate'
    | 'chase'
    | 'flank'
    | 'retreat'
    | 'guard'
    | 'windup'
    | 'charge'
    | 'recover'
    | 'stagger'
    | 'burrow'
    | 'dying';
  stateTimer: number;
  attackAngle: number;
  attackPattern: number;
  targetX: number;
  targetY: number;
  flankDir: number; // -1 or 1
  hitFlash: number;
  slowTimer: number;
  nullTimer: number; // Yu Van Goh's "losing meaning" desaturation/weakened effect
  sightMarkedTimer: number; // Vivian's Choice-Sight vulnerability/trajectory reveal
  facing: number;
  awareness: number; // 0..1 detection meter (distance, speed, facing cone, LOS)
  lastSeenX: number;
  lastSeenY: number;
  loseSightTimer: number;
  patrolX: number;
  patrolY: number;
  stuckTimer: number;
  lastPosX: number;
  lastPosY: number;
  guardCooldown: number;
  lowHpRetreated: boolean;
  animTime: number;
  deathProgress: number; // 0..1 collapse animation
  dead: boolean;
  respawnTimer: number;
  color: string;
  accent: string;
}

export interface Projectile {
  active: boolean;
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  owner: 'player' | 'enemy';
  character?: PlayableCharacterId;
  weaponId?: string;
  color: string;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: Set<string>;
  fading?: boolean; // Yu's erasure fade
  prevX: number;
  prevY: number;
}

export interface SlashEffect {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  arc: number;
  radius: number;
  color: string;
  secondary: string;
  life: number;
  maxLife: number;
  flip: boolean;
  style: 'duality' | 'null';
  weaponId?: string;
  heavy: boolean;
}

export interface ZoneEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  kind:
    | 'overlap'
    | 'choice_sight'
    | 'unmake'
    | 'shift'
    | 'telegraph_circle'
    | 'telegraph_line'
    | 'stabilize'
    | 'heal'
    | 'delayed_strike';
  color: string;
  life: number;
  maxLife: number;
  angle?: number;
  length?: number;
  damage?: number;
  owner?: 'player' | 'enemy';
  triggered?: boolean;
  targets?: Array<{ x: number; y: number; kind: 'enemy' | 'secret' | 'anchor' }>;
}

export interface ShiftTransition {
  active: boolean;
  fromChar: PlayableCharacterId;
  toChar: PlayableCharacterId;
  fromX: number;
  fromY: number;
  fromFacing: number;
  fromAnim: CharacterAnimState;
  fromEquipped: Record<EquipmentSlot, string>;
  fromPressure: number;
  surge: boolean;
  timer: number;
  duration: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'poly' | 'spark' | 'circle' | 'ring';
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: number;
  character: PlayableCharacterId;
  color: string;
  life: number;
  maxLife: number;
  offsetX: number;
}

export interface AmbientEvent {
  kind: 'reverse_drift' | 'shadow_slip' | 'still_echo' | 'auroral_whisper';
  timer: number;
  maxTimer: number;
  label: string;
}

export interface DialogueChoice {
  label: string;
  nextId?: string;
  /** Shown only when Vivian's Choice-Sight is available (possible outcome, NOT certainty) */
  choiceSightHint?: string;
  action?:
    | 'close'
    | 'heal'
    | 'unlock_vivian'
    | 'unlock_yu'
    | 'complete_karim_talk'
    | 'complete_jon_echo'
    | 'complete_vivian_quest'
    | 'complete_yu_quest'
    | 'grant_tonic'
    | 'grant_compass'
    | 'open_chapter_end'
    | 'inspect_chamber_desert'
    | 'inspect_chamber_coast'
    | 'inspect_chamber_observatory'
    | 'open_secret_shadow'
    | 'open_secret_grotto'
    | 'open_secret_tide'
    | 'open_secret_mesa'
    | 'open_secret_reed'
    | 'open_secret_sun_stair'
    | 'open_secret_warm_door'
    | 'set_flag_clue_1'
    | 'set_flag_clue_2'
    | 'pop_accept_quest'
    | 'chain_accept'
    | 'chain_interpret'
    | 'chain_survey'
    | 'chain_heal'
    | 'chain_ledger_copy'
    | 'chain_deliver'
    | 'chain_warm_ask'
    | 'chain_warm_answer';
  tag?: string;
  insightDelta?: number;
  setFlag?: string;
}

export interface DialogueLine {
  speaker: string;
  speakerTitle: string;
  portrait: PortraitId;
  toneTag?: string; // e.g. "GUARDED", "UNCOMFORTABLE", "DETACHED", "OBSERVANT"
  text: string;
  innerThought?: string;
  choices?: DialogueChoice[];
}

export interface ActiveDialogue {
  id: string;
  lines: DialogueLine[];
  index: number;
  perspective: PlayableCharacterId;
  choiceSightAvailable: boolean;
}

export interface CharacterIntroCard {
  id: number;
  name: string;
  epithet: string;
  secondaryTitle: string;
  accentColor: string;
  portrait: PortraitId;
}

export type QuestCategory = 'main' | 'character' | 'exploration';

export interface QuestDef {
  id: string;
  title: string;
  category: QuestCategory;
  summary: string;
  target: { x: number; y: number; region: RegionId };
  rewardShards: number;
  rewardXp: number;
  relatedChar?: CatalogueCharacterId;
  isProposal?: boolean;
  /** Hidden quests stay out of the journal until this flag is set by exploring. */
  hiddenUntilFlag?: string;
}

export interface QuestState {
  id: string;
  title: string;
  category: QuestCategory;
  summary: string;
  stepText: string;
  status: 'locked' | 'active' | 'completed';
  target: { x: number; y: number; region: RegionId };
  relatedChar?: CatalogueCharacterId;
}

export interface QuestChainStepState {
  /** Beat text, kept empty while the step is still sealed. */
  text: string;
  done: boolean;
  current: boolean;
  /** Later steps stay unnamed until the chain reaches them. */
  sealed: boolean;
  questId?: string;
}

export interface QuestChainState {
  id: string;
  title: string;
  premise: string;
  steps: QuestChainStepState[];
  complete: boolean;
  /** Trackable quest that matches the step the chain stands on. */
  currentQuestId?: string;
}

export interface InteractPrompt {
  id: string;
  kind:
    | 'npc'
    | 'record'
    | 'waystone'
    | 'anomaly'
    | 'puzzle'
    | 'chamber'
    | 'seal'
    | 'clue'
    | 'secret'
    | 'dungeon'
    | 'dungeon_entry'
    | 'dungeon_exit'
    | 'dungeon_door'
    | 'dungeon_collectible'
    | 'dungeon_puzzle'
    | 'shop'
    | 'shift_hint'
    | 'confluence';
  label: string;
  x: number;
  y: number;
  key: string;
  suggestedChar?: PlayableCharacterId;
  dungeonId?: string;
}

/** One merchant offer. Equipment stays bound to its owner once bought. */
export interface ShopEntry {
  itemId: string;
  kind: 'equipment' | 'consumable' | 'resource';
  name: string;
  description: string;
  price: number;
  category: 'weapons' | 'armour' | 'character' | 'upgrades' | 'powerups' | 'consumables' | 'recovery' | 'exploration';
  owner?: PlayableCharacterId;
  owned: boolean;
  affordable: boolean;
}

/** A member of the PARADOX catalogue as the player currently knows them. */
export interface DungeonJournalEntry {
  id: string;
  name: string;
  subtitle: string;
  category: DungeonInteriorKind;
  discovered: boolean;
  cleared: boolean;
  roomsFound: number;
  roomsTotal: number;
  note: string;
  isProposal: boolean;
}

export interface RosterEntry {
  id: CatalogueCharacterId;
  name: string;
  epithet: string;
  portrait: PortraitId;
  accentColor: string;
  discovered: boolean;
  playable: boolean;
  unlocked: boolean;
}

export interface ToastMessage {
  id: number;
  title: string;
  subtitle?: string;
  color: string;
}

export interface RegionBanner {
  id: number;
  name: string;
  subtitle: string;
  color: string;
}

export type DungeonInteriorKind =
  | 'temple'
  | 'dungeon'
  | 'tomb'
  | 'dungeon_ruins'
  | 'laboratory'
  | 'cave'
  | 'sanctuary'
  | 'anomalous';

export interface DungeonWall {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DungeonRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  theme: DungeonInteriorKind;
  wallColor: string;
  floorColor: string;
  accentColor: string;
  /** Environmental storytelling snippet shown on Codex discovery. [Proposal] */
  storyNote: string;
  hasTrap?: boolean;
  hasEncounter?: EnemyKind;
  encounterName?: string;
  hasOptionalElite?: boolean;
  isSecret?: boolean;
  isHiddenChamber?: boolean;
}

export interface DungeonCorridor {
  x: number;
  y: number;
  w: number;
  h: number;
  theme: DungeonInteriorKind;
}

export interface DungeonConnection {
  from: string; // Room id / 'entry' / 'exit'
  to: string;
  kind: 'corridor' | 'secret';
}

export interface DungeonDoor {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'locked' | 'puzzle' | 'secret';
  requiredKey?: string;
  requiredPuzzle?: string;
  requiredFlag?: string;
  opened: boolean;
  color: string;
}

export interface DungeonPuzzleDevice {
  id: string;
  puzzleId: string;
  name: string;
  x: number;
  y: number;
  state: number;
  maxStates: number;
  targetState: number;
  kind: 'sundial_stone' | 'sun_mirror' | 'sluice_wheel' | 'echo_stone' | 'mirror_pair' | 'prism_lock' | 'cog_lock';
  sequenceOrder?: number;
  linkedNodeId?: string;
  isProposal?: boolean;
}

export interface DungeonCollectible {
  id: string;
  kind: 'record' | 'token' | 'equipment';
  x: number;
  y: number;
  refId: string; // Lore id / Shared item id / Equipment id
  rewardShards: number;
  rewardXp: number;
  collected: boolean;
}

export interface FloorTrapState {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'spike' | 'falling_sand';
  cooldown: number;
  maxCooldown: number;
  armed: boolean;
  hitX: number;
  hitY: number;
  hitR: number;
  damage: number;
  isProposal?: boolean;
}

export interface DungeonLayout {
  corridorWidth: number;
  secretCorridorWidth: number;
  wallThickness: number;
  roomMargin: number;
}

export interface DungeonAccess {
  mode: 'open' | 'discovery' | 'key' | 'puzzle';
  keyItemId?: string;
  discoveryFlag?: string;
  puzzleId?: string;
  sealLabel?: string;
}

export interface DungeonDef {
  id: string;
  name: string;
  subtitle: string;
  category: DungeonInteriorKind;
  /** How the entrance opens. Undefined means always open. */
  access?: DungeonAccess;
  entryX: number;
  entryY: number;
  previewSize: number;
  layout: DungeonLayout;
  rooms: DungeonRoom[];
  corridors: DungeonCorridor[];
  connections: DungeonConnection[];
  doors: DungeonDoor[];
  puzzles: DungeonPuzzleDevice[];
  exteriorDoors: DungeonDoor[]; // Locked doors in the overworld (require this dungeon's key)
  collectibles: DungeonCollectible[];
  traps: FloorTrapState[];
  journalNote: string;
  isProposal: boolean;
}

export interface SavedCharacterCondition {
  hp: number;
  maxHp: number;
  downed: boolean;
}

export interface SaveData {
  version: number;
  activeChar: PlayableCharacterId;
  unlockedChars: PlayableCharacterId[];
  playerX: number;
  playerY: number;
  level: number;
  xp: number;
  shards: number;
  insight: number;
  upgrades: Record<string, number>;
  charEquipment: Record<PlayableCharacterId, { equipped: Record<EquipmentSlot, string>; owned: string[] }>;
  sharedItems: Array<{ id: string; quantity: number }>;
  stabilizedSites: string[];
  discoveredWaystones: string[];
  discoveredLandmarks: string[];
  discoveredLore: string[];
  collectedTreasures: string[];
  openedSeals: string[];
  solvedPuzzles: string[];
  solvedDungeonPuzzles: Record<string, Record<string, number>>;
  discoveredChambers: string[];
  discoveredDungeons: string[];
  clearedDungeons: string[];
  completedDungeonRooms: Record<string, string[]>;
  triggeredDungeonTraps: Record<string, number>;
  openedDungeonDoors: Record<string, string[]>;
  talkedNpcs: Record<string, number>;
  flags: Record<string, boolean>;
  trackedQuestId: string;
  fogHex: string; // Compact encoded 24x24 discovery map
  playTime: number;
  chapterCompleted: boolean;
  discoveredCharacters?: string[];
  /** Version 3+: per-character condition. Absent in version 2 saves (defaults to full HP). */
  characterStates?: Partial<Record<PlayableCharacterId, SavedCharacterCondition>>;
}

export type PopulationDensity = 'low' | 'medium' | 'high';

export interface HudSnapshot {
  phase: GamePhase;
  hasSave: boolean;
  activeChar: PlayableCharacterId;
  characters: Record<
    PlayableCharacterId,
    {
      unlocked: boolean;
      hp: number;
      maxHp: number;
      abilityReady: number; // 0..1
      downed: boolean;
      pressure: number; // 0..100
      equipped: Record<EquipmentSlot, string>;
      ownedEquipment: string[];
    }
  >;
  dashReady: number;
  shiftSurgeActive: boolean;
  contextualShiftChar: PlayableCharacterId | null;
  level: number;
  xp: number;
  xpToNext: number;
  shards: number;
  tonicCount: number;
  truthLevel: number;
  region: RegionId;
  loadedRegions: RegionId[];
  playerX: number;
  playerY: number;
  playerAnim: CharacterAnimState;
  quests: QuestState[];
  questChains: QuestChainState[];
  trackedQuestId: string;
  stabilizedCount: number;
  loreCount: number;
  totalLore: number;
  landmarkCount: number;
  totalLandmarks: number;
  treasureCount: number;
  totalTreasures: number;
  sharedItems: SharedItem[];
  upgrades: Record<string, number>;
  interactPrompt: InteractPrompt | null;
  elite: {
    name: string;
    category: EnemyCategory;
    hp: number;
    maxHp: number;
    ward: number;
    maxWard: number;
    phase: number;
    color: string;
  } | null;
  dialogue: ActiveDialogue | null;
  introCard: CharacterIntroCard | null;
  banner: RegionBanner | null;
  whisper: { id: number; speaker: string; text: string; color: string } | null;
  ambientEventLabel: string | null;
  toasts: ToastMessage[];
  muted: boolean;
  quality: GraphicsQuality;
  populationDensity: PopulationDensity;
  dayPhase: DayPhase;
  weather: WeatherKind;
  fps: number;
  fogGrid: number[]; // 24*24 0/1 array for progressive World Map reveal
  waystones: Array<{ id: string; name: string; region: RegionId; x: number; y: number; discovered: boolean }>;
  landmarks: Array<{ id: string; name: string; region: RegionId; x: number; y: number; discovered: boolean }>;
  sites: Array<{ id: string; name: string; region: RegionId; x: number; y: number; stabilized: boolean; color: string }>;
  discoveredLoreIds: string[];
  solvedPuzzleIds: string[];
  secrets: Array<{
    id: string;
    name: string;
    region: RegionId;
    discovered: boolean;
    opened: boolean;
    hint: string;
    revealMode: SecretPassage['revealMode'];
  }>;
  secretCount: number;
  totalSecrets: number;
  chamberCount: number;
  totalChambers: number;
  dungeons: Array<{
    id: string;
    name: string;
    subtitle: string;
    category: DungeonInteriorKind;
    discovered: boolean;
    cleared: boolean;
    completedRoomCount: number;
    totalRoomCount: number;
    isProposal: boolean;
  }>;
  dungeonCount: number;
  totalDungeons: number;
  clearedDungeonCount: number;
  chapterCompleted: boolean;
  playTime: number;
  defeatedCount: number;
  encounteredKarim: boolean;
  inInterior: boolean;
  activeDungeonName: string | null;
  shopStock: ShopEntry[];
  roster: RosterEntry[];
  discoveredCharacterCount: number;
  totalCharacters: number;
  journal: DungeonJournalEntry[];
}
