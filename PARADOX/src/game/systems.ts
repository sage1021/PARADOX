import { EQUIPMENT_CATALOG, PLAYABLE_CHARACTERS, PLAYABLE_ORDER } from './characters';
import { QUEST_CHAINS, QUEST_DEFS } from './narrative';
import {
  CharacterRuntime,
  EnemyEntity,
  PlayableCharacterId,
  PuzzleNode,
  QuestChainState,
  QuestState,
  SecretPassage,
} from './types';
import { WorldData } from './world';

export function computeCharacterStats(
  id: PlayableCharacterId,
  rt: CharacterRuntime,
  level: number,
  upgrades: Record<string, number>
): { maxHp: number; damage: number; speed: number; abilityCooldown: number } {
  const def = PLAYABLE_CHARACTERS[id];
  let bonusHp = 0;
  let bonusDmg = 0;
  let bonusSpd = 0;
  let bonusCdr = 0;

  for (const slot of ['weapon', 'garment', 'keepsake'] as const) {
    const eqId = rt.equipped[slot];
    const item = EQUIPMENT_CATALOG[eqId];
    if (item && item.owner === id) {
      bonusHp += item.bonusMaxHp ?? 0;
      bonusDmg += item.bonusDamage ?? 0;
      bonusSpd += item.bonusSpeed ?? 0;
      bonusCdr += item.bonusCooldownPct ?? 0;
    }
  }

  let maxHp = def.baseMaxHp + (level - 1) * 14 + bonusHp;
  let dmgMult = 1 + (level - 1) * 0.1;
  let cdr = bonusCdr;

  if (id === 'jon') {
    maxHp += (upgrades.jon_endure ?? 0) * 28;
    dmgMult += (upgrades.jon_force ?? 0) * 0.18;
  } else if (id === 'vivian') {
    maxHp += (upgrades.viv_poise ?? 0) * 22;
    dmgMult += (upgrades.viv_precision ?? 0) * 0.18;
    cdr += (upgrades.viv_poise ?? 0) * 0.1;
  } else {
    maxHp += (upgrades.yu_still ?? 0) * 26;
    dmgMult += (upgrades.yu_sweep ?? 0) * 0.2;
    cdr += (upgrades.yu_still ?? 0) * 0.1;
  }

  return {
    maxHp: Math.round(maxHp),
    damage: Math.round((def.baseDamage + bonusDmg) * dmgMult),
    speed: def.moveSpeed + bonusSpd,
    abilityCooldown: Math.max(2.4, def.abilityCooldown * (1 - Math.min(0.48, cdr))),
  };
}

export function createInitialCharacters(): Record<PlayableCharacterId, CharacterRuntime> {
  const out = {} as Record<PlayableCharacterId, CharacterRuntime>;
  for (const id of PLAYABLE_ORDER) {
    const def = PLAYABLE_CHARACTERS[id];
    const eq = { ...def.startingEquipment };
    out[id] = {
      id,
      unlocked: id === 'jon', // Jon Lee Han starts as central protagonist; Vivian & Yu unlock via story
      hp: def.baseMaxHp,
      maxHp: def.baseMaxHp,
      abilityTimer: 0,
      abilityCooldown: def.abilityCooldown,
      downed: false,
      pressure: 0,
      equipped: eq,
      ownedEquipment: [eq.weapon, eq.garment, eq.keepsake],
    };
  }
  return out;
}

export function evaluateQuests(
  world: WorldData,
  chars: Record<PlayableCharacterId, CharacterRuntime>,
  flags: Record<string, boolean>,
  discoveredLore: Set<string>,
  chapterCompleted: boolean
): QuestState[] {
  const cluesFound = (flags.clueEasel ? 1 : 0) + (flags.cluePage ? 1 : 0);
  const stabilized = world.sites.filter((s) => s.stabilized).length;
  const landmarksFound = world.landmarks.filter((l) => l.discovered).length;
  const vaultOpened = world.seals.find((s) => s.id === 'seal_east_vault')?.opened ?? false;
  const desertChamberDone = world.chambers.find((c) => c.id === 'chamber_desert')?.discovered ?? false;
  const coastChamberDone = world.chambers.find((c) => c.id === 'chamber_coast')?.discovered ?? false;
  const rfLoreFound = discoveredLore.has('rec_rainforest_ruin');

  const q1Done = cluesFound >= 2;
  const q2Done = chars.vivian.unlocked;
  const q3Done = chars.yu.unlocked;

  const visible = QUEST_DEFS.filter((def) => !def.hiddenUntilFlag || !!flags[def.hiddenUntilFlag]);

  return visible.map((def) => {
    let status: QuestState['status'] = 'active';
    let stepText = def.summary;
    let target = def.target;

    switch (def.id) {
      case 'q_main_1':
        status = q1Done ? 'completed' : 'active';
        stepText = q1Done
          ? 'Inspected the easel and torn notebook leaf.'
          : `Inspect the easel & torn page in the Still Quarter (${cluesFound}/2)`;
        if (!flags.clueEasel) target = { x: 2565, y: 2330, region: 'settlement' };
        else if (!flags.cluePage) target = { x: 2295, y: 2545, region: 'settlement' };
        break;
      case 'q_main_2':
        status = q2Done ? 'completed' : 'active';
        stepText = q2Done
          ? 'Met Vivian Smith at Tideglass Coast.'
          : 'Follow the southern road to Tideglass Coast and speak to Vivian Smith.';
        break;
      case 'q_main_3':
        status = q3Done ? 'completed' : 'active';
        stepText = q3Done
          ? 'Encountered Yu Van Goh by the lockless door.'
          : 'Travel east to the Split Mesa and meet the stranger by the sealed door.';
        break;
      case 'q_main_4':
        status = chapterCompleted ? 'completed' : 'active';
        if (stabilized < 3) {
          stepText = `Stabilize regional disturbances (${stabilized}/3)`;
          const nextSite = world.sites.find((s) => !s.stabilized);
          if (nextSite) target = { x: nextSite.x, y: nextSite.y, region: nextSite.region };
        } else {
          stepText = chapterCompleted
            ? 'Reached the Confluence Passage (Chapter I open).'
            : 'Examine the opened Confluence Passage (Southeast Coast).';
          target = { x: world.confluence.x, y: world.confluence.y, region: 'coast' };
        }
        break;
      case 'q_char_jon':
        status = flags.jonEchoDone ? 'completed' : 'active';
        stepText = flags.jonEchoDone
          ? 'Witnessed the dual impression on the abandoned table.'
          : 'Examine the dining table in the NW lane of the Still Quarter.';
        break;
      case 'q_char_vivian':
        status = rfLoreFound ? 'completed' : chars.vivian.unlocked ? 'active' : 'locked';
        stepText = rfLoreFound
          ? 'Uncovered the obscured rainforest record.'
          : 'Use Vivian’s Choice-Sight [E] in the Emerald Canopy to reveal a hidden record.';
        break;
      case 'q_char_yu':
        status = vaultOpened ? 'completed' : chars.yu.unlocked ? 'active' : 'locked';
        stepText = vaultOpened
          ? 'Opened the lockless vault in the northern Split Mesa.'
          : 'Use Yu’s Irrelevance [E] on the northern vault seal in the Split Mesa.';
        break;
      case 'q_char_karim':
        status = flags.karimTalked ? 'completed' : 'active';
        stepText = flags.karimTalked
          ? 'Spoke with Karim by the Ash-Silt Oasis.'
          : 'Find Karim by the oasis in the western desert.';
        break;
      case 'q_exp_desert':
        status = desertChamberDone ? 'completed' : 'active';
        stepText = desertChamberDone
          ? 'Explored the Underground Desert Chamber.'
          : world.solvedPuzzles.has('puz_desert_chamber')
          ? 'Descend into the opened Underground Chamber.'
          : 'Align both Sun Mirrors (state II) north of the desert oasis.';
        break;
      case 'q_exp_coast':
        status = coastChamberDone ? 'completed' : 'active';
        stepText = coastChamberDone
          ? 'Inspected the Sunken Tidal Cistern.'
          : world.solvedPuzzles.has('puz_coast_sluice')
          ? 'Cross the stepping stones and inspect the Tidal Cistern.'
          : 'Turn the Brass Sluice Wheel west of Tideglass Harbor.';
        break;
      case 'q_exp_landmarks':
        status = landmarksFound >= 6 ? 'completed' : 'active';
        stepText = `Discover landmarks across the continent (${Math.min(6, landmarksFound)}/6)`;
        break;
      case 'q_main_5': {
        const found = ['dungeon_sanctum', 'dungeon_cavern', 'dungeon_temple', 'dungeon_lab'].filter(
          (id) => !!flags[`dungeonFound_${id}`]
        ).length;
        const cleared = ['dungeon_sanctum', 'dungeon_cavern', 'dungeon_temple', 'dungeon_lab'].filter(
          (id) => !!flags[`dungeonCleared_${id}`] || !!flags[`dungeonFound_${id}`]
        ).length;
        status = found >= 4 ? 'completed' : 'active';
        stepText = `Enter the buried interiors (${found}/4 found • ${cleared} explored)`;
        if (!flags.dungeonFound_dungeon_sanctum) target = { x: 2185, y: 2010, region: 'settlement' };
        else if (!flags.dungeonFound_dungeon_cavern) target = { x: 1620, y: 1240, region: 'rainforest' };
        else if (!flags.dungeonFound_dungeon_temple) target = { x: 960, y: 1750, region: 'desert' };
        else if (!flags.dungeonFound_dungeon_lab) target = { x: 2525, y: 2700, region: 'settlement' };
        break;
      }
      case 'q_main_6':
        status = coastChamberDone && !!flags.julianCoastNoted ? 'completed' : 'active';
        stepText = flags.julianCoastNoted
          ? 'The three cistern keepers are reconciled. The tide keeps its own record.'
          : coastChamberDone
          ? 'Bring the cistern ledger to Julian on the coast.'
          : 'Recover the cistern ledger from the Tidal Cistern.';
        break;
      case 'q_main_7':
        status = !!flags.dungeonFound_dungeon_temple ? 'completed' : 'active';
        stepText = flags.dungeonFound_dungeon_temple
          ? 'Entered the Sun-Bleached Sanctum; its prism remains a choice.'
          : 'Find the Sun-Bleached Sanctum and align its prism.';
        break;
      case 'q_char_tessa':
        status = flags.met_tessa ? 'completed' : 'active';
        stepText = flags.met_tessa ? 'Spoke with Tessa about the shadow that arrives late.' : 'Find Tessa Gibbins in the Still Quarter (south lane).';
        break;
      case 'q_char_julian':
        status = flags.met_julian ? 'completed' : 'active';
        stepText = flags.met_julian ? 'Julian’s notebook now tracks the coastal records.' : 'Find Julian Rogers on the western coast road.';
        break;
      case 'q_char_milo':
        status = flags.met_milo ? 'completed' : 'active';
        stepText = flags.met_milo ? 'Milo matched the fragments to their fallen halls.' : 'Find Milo in the Emerald Canopy.';
        break;
      case 'q_pop_ledger':
        if (!flags.popQuestAccepted_q_pop_ledger) {
          status = 'locked';
          stepText = 'Speak with Kest Arlo in the Still Quarter.';
        } else if (discoveredLore.has('rec_plaza_disturbance')) {
          status = 'completed';
          stepText = 'Read the plaza stone and compared it with the ledgers.';
        } else {
          status = 'active';
          stepText = 'Read the old plaza stone beside the square (0/1).';
          target = { x: 2495, y: 2270, region: 'settlement' };
        }
        break;
      case 'q_chain_temple':
        status = discoveredLore.has('rec_temple_invocation') ? 'completed' : 'active';
        stepText = discoveredLore.has('rec_temple_invocation')
          ? 'Recovered the invocation from the Sun Temple. Someone should read it.'
          : 'The temple is in the western sand. Its inner sanctum opens when both sunlets align.';
        break;
      case 'q_chain_reading':
        status = discoveredLore.has('rec_sun_stair') ? 'completed' : 'active';
        stepText = discoveredLore.has('rec_sun_stair')
          ? 'Found the stair the twenty-third column pointed to.'
          : 'Walk twenty-three paces west of the sun-court at the shortest shadow. Look for lower sand.';
        break;
      case 'q_chain_ledger':
        status = flags.chainLedgerDelivered ? 'completed' : 'active';
        stepText = flags.chainLedgerDelivered
          ? 'Julian read Kest’s list and wrote a margin note.'
          : 'Cross to the coast road and show Julian Rogers Kest’s list.';
        break;
      case 'q_hidden_warm_door':
        status = flags.chainWarmDoorAnswered ? 'completed' : 'active';
        stepText = flags.chainWarmDoorAnswered
          ? 'The warm stone has an answer, and it keeps a page.'
          : flags.warmDoorAsked
          ? 'Ask the Ledger Woman about the warm stone. She appears at dusk.'
          : 'Someone in the Quarter remembers the house behind this wall.';
        break;
      case 'q_dun_sanctum':
        status = flags.dungeonFound_dungeon_sanctum ? 'completed' : 'active';
        stepText = flags.dungeonFound_dungeon_sanctum
          ? 'The Buried Sanctum has been opened and mapped.'
          : 'Enter the Buried Sanctum beneath the north lane.';
        break;
      case 'q_dun_lab':
        status = flags.dungeonFound_dungeon_lab ? 'completed' : 'active';
        stepText = flags.dungeonFound_dungeon_lab
          ? 'The Buried Archive Annex has been entered.'
          : 'Enter the Buried Archive Annex and align both cogs.';
        break;
    }

    return {
      id: def.id,
      title: def.title,
      category: def.category,
      summary: def.summary,
      stepText,
      status,
      target,
      relatedChar: def.relatedChar,
    };
  });
}

/**
 * Groups the connected threads for the journal.
 * A chain stays hidden until its first beat happens. Later beats stay sealed.
 */
export function evaluateQuestChains(
  flags: Record<string, boolean>,
  discoveredLore: Set<string>,
  quests: QuestState[]
): QuestChainState[] {
  const activeQuests = new Set(quests.filter((q) => q.status === 'active').map((q) => q.id));

  return QUEST_CHAINS.flatMap((chain) => {
    const done = chain.steps.map(
      (step) => (!step.flag || !!flags[step.flag]) && (!step.lore || discoveredLore.has(step.lore))
    );
    if (!done.some(Boolean)) return [];

    const currentIndex = done.findIndex((d) => !d);
    const complete = currentIndex === -1;
    const currentQuestId = chain.steps.find((s) => s.questId && activeQuests.has(s.questId))?.questId;

    return [
      {
        id: chain.id,
        title: chain.title,
        premise: chain.premise,
        complete,
        currentQuestId,
        steps: chain.steps.map((step, i) => ({
          text: step.text,
          done: done[i],
          current: !complete && i === currentIndex,
          sealed: !complete && i > currentIndex,
          questId: step.questId,
        })),
      },
    ];
  });
}

export interface PuzzleResolution {
  solvedNow: boolean;
  /** Short in-world feedback string (e.g. 'HEARD 2/3', 'ORDER LOST'). Empty when a simple toggle. */
  feedback: string;
  /** True when an ordered puzzle was reset by an incorrect press. */
  reset: boolean;
  state: number;
}

/**
 * Pure, testable resolution of a puzzle interaction.
 * - Ordered puzzles (sequenceOrder): presses must follow the recorded order; a wrong press resets all nodes.
 * - Linked puzzles (linkedNodeId): turning one node also advances its bonded partner (only while unsolved).
 * - Simple puzzles: each press advances state.
 * Mutates node states and the solved set/progress record supplied by the caller.
 */
export function resolvePuzzlePress(
  allNodes: PuzzleNode[],
  solvedPuzzles: Set<string>,
  progress: Record<string, number>,
  nodeId: string
): PuzzleResolution {
  const node = allNodes.find((n) => n.id === nodeId);
  if (!node) return { solvedNow: false, feedback: '', reset: false, state: 0 };
  if (solvedPuzzles.has(node.puzzleId)) return { solvedNow: false, feedback: '', reset: false, state: node.state };

  const group = allNodes.filter((n) => n.puzzleId === node.puzzleId);
  let solvedNow = false;
  let feedback = '';
  let reset = false;

  if (node.sequenceOrder !== undefined) {
    const step = progress[node.puzzleId] ?? 0;
    const expected = step + 1;
    if (node.sequenceOrder === expected) {
      node.state = node.targetState;
      progress[node.puzzleId] = expected;
      feedback = `HEARD ${expected}/${group.length}`;
      solvedNow = expected >= group.length;
    } else {
      for (const n of group) n.state = 0;
      progress[node.puzzleId] = 0;
      feedback = 'ORDER LOST';
      reset = true;
    }
  } else if (node.linkedNodeId) {
    node.state = (node.state + 1) % node.maxStates;
    const partner = group.find((n) => n.id === node.linkedNodeId);
    if (partner && partner.state !== partner.targetState) partner.state = (partner.state + 1) % partner.maxStates;
    solvedNow = group.every((n) => n.state === n.targetState);
  } else {
    node.state = (node.state + 1) % node.maxStates;
    solvedNow = group.every((n) => n.state === n.targetState);
  }

  if (solvedNow) {
    solvedPuzzles.add(node.puzzleId);
    for (const n of group) n.state = n.targetState;
  }
  return { solvedNow, feedback, reset, state: node.state };
}

/**
 * Pure secret-reveal rule. No map markers: a passage reveals only from proximity plus
 * the right observation context, prior clue, or character lens.
 */
export function shouldRevealSecret(
  sec: SecretPassage,
  distance: number,
  activeChar: PlayableCharacterId,
  flags: Record<string, boolean>
): boolean {
  if (sec.discovered || sec.opened) return false;
  if (distance >= sec.revealRadius) return false;
  switch (sec.revealMode) {
    case 'observation':
      // A gated observation stays hidden until the story flag names what to look for.
      return !sec.requiresFlag || !!flags[sec.requiresFlag];
    case 'tessa_shadow':
      return !sec.requiresFlag || !!flags[sec.requiresFlag];
    case 'vivian_sight':
      return activeChar === 'vivian';
    case 'yu_absence':
      return activeChar === 'yu';
    default:
      return false;
  }
}

export interface EnemyAIHooks {
  playerX: number;
  playerY: number;
  playerSpeed: number;
  canSee: (x1: number, y1: number, x2: number, y2: number) => boolean;
  onSpawnOrb: (x: number, y: number, angle: number, speed: number, damage: number, color: string) => void;
  onTelegraphCircle: (x: number, y: number, radius: number, duration: number, damage: number) => void;
  onTelegraphLine: (x: number, y: number, angle: number, length: number, duration: number) => void;
  onDamagePlayer: (damage: number, srcX?: number) => void;
  onPlayCharge: () => void;
  resolveCollision: (x: number, y: number, radius: number) => { x: number; y: number };
  /** Region check for the overworld; enemies do not chase across region borders. Optional for interior pools. */
  sameRegion?: (x1: number, y1: number, x2: number, y2: number) => boolean;
}

function normAngleAI(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp01AI(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Distance + facing-cone + LOS detection range by enemy category (Elites perceive widest, Vectors rely on proximity). */
function detectionRangeFor(en: EnemyEntity): number {
  if (en.isElite) return 560;
  if (en.category === 'hunter') return 430;
  if (en.category === 'corrupted') return 370;
  return 340;
}

function awarenessRateFor(en: EnemyEntity): number {
  if (en.isElite) return 1.6;
  if (en.category === 'hunter') return 1.35;
  if (en.category === 'corrupted') return 1.0;
  return 0.85;
}

// Reused spatial-hash scratch for separation (cleared every tick; allocated once)
const SEP_CELL = 80;
const sepGrid = new Map<number, EnemyEntity[]>();
function sepKey(cx: number, cy: number): number {
  return ((cx + 64) << 8) | (cy + 64);
}

// Frame counter driving staggered distant-AI scheduling
let aiFrame = 0;

/**
 * Updates AI for all 4 PARADOX enemy categories:
 * - Vector: basic melee swarm behavior (loose surrounding arcs)
 * - Hunter: ranged projectile attacks & lateral flanking
 * - Corrupted Creature: animal-like unpredictable pause/feint & telegraphed charging attack
 * - Elite: multi-phase dangerous guardian with varied readable attacks
 */
export function updateEnemiesAI(enemies: EnemyEntity[], dt: number, h: EnemyAIHooks): void {
  aiFrame++;
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en.dead) {
      if (!en.isElite && !en.siteId) {
        en.respawnTimer -= dt;
        const dx = en.homeX - h.playerX;
        const dy = en.homeY - h.playerY;
        if (en.respawnTimer <= 0 && dx * dx + dy * dy > 720 * 720) {
          en.dead = false;
          en.x = en.homeX;
          en.y = en.homeY;
          en.hp = en.maxHp;
          en.ward = en.maxWard;
          en.state = 'idle';
          en.deathProgress = 0;
        }
      }
      continue;
    }

    if (en.state === 'dying') {
      en.deathProgress += dt * 2.4;
      if (en.deathProgress >= 1) {
        en.dead = true;
      }
      continue;
    }

    const dx = h.playerX - en.x;
    const dy = h.playerY - en.y;
    const distSq = dx * dx + dy * dy;

    // Staggered scheduling: near enemies tick every frame; mid-range enemies tick every 4th frame with scaled dt.
    let sdt = dt;
    if (!en.isElite && distSq > 650 * 650) {
      if (distSq > 1500 * 1500) continue;
      if ((aiFrame + i) % 4 !== 0) continue;
      sdt = dt * 4;
    }

    en.hitFlash = Math.max(0, en.hitFlash - sdt);
    en.slowTimer = Math.max(0, en.slowTimer - sdt);
    en.nullTimer = Math.max(0, en.nullTimer - sdt);
    en.sightMarkedTimer = Math.max(0, en.sightMarkedTimer - sdt);
    if (en.isElite) en.guardCooldown = Math.max(0, en.guardCooldown - sdt);

    const timeScale = en.nullTimer > 0 ? 0.55 : en.slowTimer > 0 ? 0.6 : 1.0;
    const edt = sdt * timeScale;

    en.x += en.vx * sdt;
    en.y += en.vy * sdt;
    const damp = Math.exp(-8.5 * sdt);
    en.vx *= damp;
    en.vy *= damp;

    if (en.state === 'stagger') {
      en.stateTimer -= sdt;
      if (en.stateTimer <= 0) {
        if (en.awareness >= 0.99) {
          en.state = en.category === 'hunter' ? 'flank' : 'chase';
          en.stateTimer = 0.5;
        } else {
          en.state = 'investigate';
          en.targetX = 0;
          en.stateTimer = 0;
        }
      }
    } else {
      const dist = Math.sqrt(distSq);
      const ang = Math.atan2(dy, dx);

      // --- Detection: distance + player speed + facing cone + line of sight ---
      const pSpeed = h.playerSpeed ?? 0;
      const speedFactor = pSpeed > 240 ? 1.3 : pSpeed > 120 ? 1.08 : 0.78;
      const baseRange = detectionRangeFor(en);
      const effectiveRange = baseRange * speedFactor;
      const sameRegion = h.sameRegion ? h.sameRegion(en.homeX, en.homeY, h.playerX, h.playerY) : true;
      const seesPlayer = sameRegion && dist < effectiveRange && h.canSee(en.x, en.y, h.playerX, h.playerY);
      const facingDiff = Math.abs(normAngleAI(ang - en.facing));
      const facingFactor = facingDiff < 1.0 ? 1.0 : facingDiff < 2.2 ? 0.62 : 0.32;

      if (seesPlayer) {
        en.lastSeenX = h.playerX;
        en.lastSeenY = h.playerY;
        en.loseSightTimer = 0;
        if (dist < 130) {
          en.awareness = 1;
        } else {
          const rangeFactor = clamp01AI(1.25 - dist / Math.max(1, effectiveRange)) * 0.9 + 0.35;
          en.awareness = Math.min(1, en.awareness + edt * awarenessRateFor(en) * rangeFactor * facingFactor);
        }
      } else {
        en.loseSightTimer += edt;
        const decay = en.state === 'chase' || en.state === 'flank' || en.state === 'investigate' ? 0.16 : 0.3;
        en.awareness = Math.max(0, en.awareness - edt * decay * (en.isElite ? 0.6 : 1));
      }

      if (en.state === 'burrow') {
        // Sand Burrower travels just below the surface toward its marked emergence point.
        en.stateTimer -= edt;
        en.facing = ang;
        en.x += Math.cos(en.attackAngle) * en.speed * 0.58 * edt;
        en.y += Math.sin(en.attackAngle) * en.speed * 0.58 * edt;
        if (en.stateTimer <= 0) {
          en.state = 'windup';
          // Leave the burrow clip and start the exposed strike clip on emergence.
          en.attackPattern = 0;
          en.attackAngle = Math.atan2(h.playerY - en.y, h.playerX - en.x);
          en.stateTimer = 0.34;
          h.onTelegraphCircle(en.x, en.y, 74, en.stateTimer, en.damage);
        }
      } else if (en.state === 'idle' || en.state === 'patrol') {
        if (en.awareness >= 1) {
          en.state = en.category === 'hunter' ? 'flank' : 'chase';
          en.stateTimer = 0.55;
        } else if (en.awareness >= 0.35 && !seesPlayer && dist < effectiveRange * 1.25) {
          // Glimpsed/heard something, then lost sight: investigate the last seen point
          en.state = 'investigate';
          en.targetX = 0;
          en.targetY = 0;
          en.stateTimer = 0;
        } else {
          if (seesPlayer) {
            // Suspicious: gradually turn toward the stimulus while awareness builds (rear approaches stay slow to detect)
            const turn = normAngleAI(ang - en.facing);
            const maxTurn = 2.4 * edt;
            en.facing += Math.max(-maxTurn, Math.min(maxTurn, turn));
            en.stateTimer = Math.max(en.stateTimer, 0.8);
          }
          en.stateTimer -= edt;

          if (en.state === 'patrol') {
            const pdx = en.patrolX - en.x;
            const pdy = en.patrolY - en.y;
            const pd = Math.hypot(pdx, pdy);
            if (pd < 12 || en.stateTimer <= 0) {
              en.state = 'idle';
              en.stateTimer = 1.2 + Math.random() * 1.4;
              en.attackAngle = en.facing;
            } else {
              const pa = Math.atan2(pdy, pdx);
              en.facing = pa;
              en.x += Math.cos(pa) * en.speed * 0.3 * edt;
              en.y += Math.sin(pa) * en.speed * 0.3 * edt;
            }
          } else if (en.stateTimer <= 0) {
            // idle -> pick a nearby patrol waypoint around home
            en.state = 'patrol';
            en.stateTimer = 6;
            const a = Math.random() * Math.PI * 2;
            const r = 60 + Math.random() * 130;
            en.patrolX = en.homeX + Math.cos(a) * r;
            en.patrolY = en.homeY + Math.sin(a) * r;
          }

          if (en.state === 'idle') {
            // Slow scanning drift while waiting (phase from animTime for variety)
            en.facing += Math.sin(en.animTime * 7.3 + en.stateTimer * 1.7) * 0.35 * edt;
          }
        }
      } else if (en.state === 'chase' || en.state === 'flank') {
        if (!en.isElite && (!sameRegion || (Math.hypot(en.x - en.homeX, en.y - en.homeY) > 520 && dist > 360))) {
          en.state = 'patrol';
          en.awareness = Math.min(en.awareness, 0.3);
          en.patrolX = en.homeX;
          en.patrolY = en.homeY;
          en.stateTimer = 6;
        } else {
          en.facing = ang;
          en.stateTimer -= edt;

          // Lost sight for too long -> flow into investigation at the last seen point
          const loseLimit = en.isElite ? 1.6 : 1.15;
          let retreatNow = false;
          let guardNow = false;
          if (!seesPlayer && en.loseSightTimer > loseLimit && en.stateTimer <= 0) {
            en.state = 'investigate';
            en.targetX = 0;
            en.targetY = 0;
            en.stateTimer = 0;
          } else if (en.category === 'hunter' && dist < 150) {
            retreatNow = true; // Hunters reposition away from melee range
          } else if (
            en.category === 'vector' &&
            !en.lowHpRetreated &&
            en.hp < en.maxHp * 0.3 &&
            seesPlayer
          ) {
            en.lowHpRetreated = true; // Wounded Vectors break off once, then re-engage
            retreatNow = true;
          } else if (
            en.isElite &&
            en.guardCooldown <= 0 &&
            dist > 70 &&
            dist < 320 &&
            seesPlayer &&
            facingDiff < 1.1 &&
            en.stateTimer <= 0
          ) {
            guardNow = true; // Elites periodically defend frontally; strike from behind to break it
          }

          if (en.state === 'investigate') {
            // fall through: investigation movement handled by its own state next tick
          } else if (retreatNow) {
            en.state = 'retreat';
            en.stateTimer = en.category === 'vector' ? 0.8 : 0.65;
          } else if (guardNow) {
            en.state = 'guard';
            en.stateTimer = 1.15;
            en.guardCooldown = en.phase >= 2 ? 5 : 7;
          } else if (en.category === 'vector') {
            // Swarm arc approach so multiple Vectors fan out around the player
            const swarmAngle = ang + en.flankDir * (dist > 110 ? 0.42 : 0.12);
            if (dist > en.radius + 36) {
              en.x += Math.cos(swarmAngle) * en.speed * edt;
              en.y += Math.sin(swarmAngle) * en.speed * edt;
            }
            if (dist <= en.radius + 64 && en.stateTimer <= 0) {
              en.state = 'windup';
              en.attackAngle = ang;
              en.stateTimer = 0.48;
              h.onTelegraphCircle(en.x + Math.cos(ang) * 32, en.y + Math.sin(ang) * 32, 48, 0.48, en.damage);
            }
          } else if (en.category === 'hunter') {
            // Lateral flanking + keep mid-range distance
            const strafe = ang + en.flankDir * (Math.PI * 0.48);
            let mx = Math.cos(strafe) * 0.75;
            let my = Math.sin(strafe) * 0.75;
            if (dist < 165) {
              mx -= Math.cos(ang) * 0.85;
              my -= Math.sin(ang) * 0.85;
            } else if (dist > 300) {
              mx += Math.cos(ang) * 0.85;
              my += Math.sin(ang) * 0.85;
            }
            en.x += mx * en.speed * edt;
            en.y += my * en.speed * edt;
            if (dist <= 380 && en.stateTimer <= 0) {
              en.state = 'windup';
              en.attackAngle = ang;
              en.attackPattern = (en.attackPattern + 1) % 3;
              // Pattern 2 (rapid stream) winds up slightly faster than aimed shots
              en.stateTimer = en.attackPattern === 2 ? 0.46 : 0.56;
              h.onTelegraphLine(en.x, en.y, ang, 280, en.stateTimer);
            }
          } else if (en.category === 'corrupted') {
            // Unpredictable animal-like stalking & charging lunge
            const weave = Math.sin(en.animTime + en.stateTimer * 4) * 0.55;
            if (dist > 175) {
              en.x += Math.cos(ang + weave) * en.speed * edt;
              en.y += Math.sin(ang + weave) * en.speed * edt;
            }
            if (en.kind === 'sand_burrower' && dist <= 330 && en.stateTimer <= 0) {
              en.state = 'burrow';
              en.attackAngle = ang;
              en.attackPattern = 1;
              en.stateTimer = 0.72;
              h.onTelegraphCircle(h.playerX, h.playerY, 74, en.stateTimer, en.damage);
              h.onPlayCharge();
            } else if (dist <= 265 && en.stateTimer <= 0) {
              en.state = 'windup';
              en.attackAngle = ang;
              en.stateTimer = 0.58;
              h.onTelegraphLine(en.x, en.y, ang, 230, 0.58);
              h.onPlayCharge();
            }
          } else {
            // Elite multi-phase guardian
            const pMult = en.phase >= 2 ? 1.18 : 1.0;
            if (dist > 140) {
              en.x += Math.cos(ang) * en.speed * pMult * edt;
              en.y += Math.sin(ang) * en.speed * pMult * edt;
            }
            if (dist <= 390 && en.stateTimer <= 0) {
              en.state = 'windup';
              en.attackAngle = ang;
              en.attackPattern = (en.attackPattern + 1) % 3;
              en.stateTimer = en.phase >= 2 ? 0.52 : 0.62;
              if (en.kind === 'elite_rainforest') {
                // Rootmother telegraphs its seed ring, aimed seed line, and root-line rush separately.
                if (en.attackPattern === 0) h.onTelegraphCircle(en.x, en.y, en.phase >= 2 ? 118 : 92, en.stateTimer, Math.round(en.damage * 0.78));
                else h.onTelegraphLine(en.x, en.y, ang, en.phase >= 2 ? 340 : 290, en.stateTimer);
              } else if (en.attackPattern === 0) {
                h.onTelegraphCircle(h.playerX, h.playerY, 86, en.stateTimer, en.damage);
              } else if (en.attackPattern === 1) {
                h.onTelegraphCircle(en.x, en.y, en.phase >= 2 ? 118 : 92, en.stateTimer, en.damage);
              } else {
                h.onTelegraphLine(en.x, en.y, ang, 260, en.stateTimer);
              }
            }
          }
        }
      } else if (en.state === 'investigate') {
        const tx = en.lastSeenX - en.x;
        const ty = en.lastSeenY - en.y;
        const td = Math.hypot(tx, ty);
        if (en.awareness >= 1) {
          en.state = en.category === 'hunter' ? 'flank' : 'chase';
          en.stateTimer = 0.5;
        } else if (td > 30) {
          en.targetX = 0;
          const ta = Math.atan2(ty, tx);
          en.facing = ta;
          en.x += Math.cos(ta) * en.speed * 0.82 * edt;
          en.y += Math.sin(ta) * en.speed * 0.82 * edt;
        } else {
          if (en.targetX !== 1) {
            en.targetX = 1;
            en.stateTimer = 1.5;
            en.attackAngle = en.facing;
          }
          en.stateTimer -= edt;
          en.facing = en.attackAngle + Math.sin((1.5 - Math.max(0, en.stateTimer)) * 2.6) * 0.85;
          if (en.stateTimer <= 0) {
            en.awareness = Math.min(en.awareness, 0.3);
            en.state = 'patrol';
            en.patrolX = en.homeX;
            en.patrolY = en.homeY;
            en.stateTimer = 6;
          }
        }
      } else if (en.state === 'retreat') {
        const ra = Math.atan2(en.y - h.playerY, en.x - h.playerX);
        en.facing = ang;
        en.x += Math.cos(ra) * en.speed * 1.12 * edt;
        en.y += Math.sin(ra) * en.speed * 1.12 * edt;
        en.stateTimer -= edt;
        if (en.stateTimer <= 0) {
          en.state = en.category === 'hunter' ? 'flank' : 'chase';
          en.stateTimer = 0.5;
        }
      } else if (en.state === 'guard') {
        // Elites hold a frontal guard: frontal damage is heavily reduced, rear hits break it (handled in engine)
        en.facing = ang;
        en.stateTimer -= edt;
        if (en.stateTimer <= 0) {
          en.state = 'chase';
          en.stateTimer = 0.45;
        }
      } else if (en.state === 'windup') {
        en.stateTimer -= edt;
        if (en.stateTimer <= 0) {
          if (en.category === 'vector') {
            en.vx += Math.cos(en.attackAngle) * 260;
            en.vy += Math.sin(en.attackAngle) * 260;
            en.state = 'recover';
            en.stateTimer = 0.9;
          } else if (en.category === 'hunter') {
            const dmg = en.nullTimer > 0 ? Math.round(en.damage * 0.6) : en.damage;
            if (en.attackPattern === 1) {
              // Fan volley: three aimed orbs
              for (const off of [-0.17, 0, 0.17]) {
                h.onSpawnOrb(en.x, en.y, en.attackAngle + off, 330, dmg, en.accent);
              }
            } else if (en.attackPattern === 2) {
              // Rapid stream: staggered speeds along nearly the same line (telegraphed by the faster windup)
              h.onSpawnOrb(en.x, en.y, en.attackAngle - 0.06, 300, Math.round(dmg * 0.85), en.accent);
              h.onSpawnOrb(en.x, en.y, en.attackAngle, 345, Math.round(dmg * 0.85), en.accent);
              h.onSpawnOrb(en.x, en.y, en.attackAngle + 0.06, 390, Math.round(dmg * 0.85), en.accent);
            } else {
              h.onSpawnOrb(en.x, en.y, en.attackAngle, 340, dmg, en.accent);
            }
            if (Math.random() < 0.4) en.flankDir *= -1;
            en.state = 'recover';
            en.stateTimer = 1.15;
          } else if (en.category === 'corrupted') {
            if (en.attackPattern === 2) {
              // Feint: sidestep off the telegraphed line, re-aim, then charge
              const side = en.flankDir >= 0 ? 1 : -1;
              const perp = en.attackAngle + (Math.PI / 2) * side;
              en.x += Math.cos(perp) * 44;
              en.y += Math.sin(perp) * 44;
              en.attackAngle = Math.atan2(h.playerY - en.y, h.playerX - en.x);
            }
            en.state = 'charge';
            en.stateTimer = 0.42;
          } else {
            // Elite
            if (en.kind === 'elite_rainforest' && en.attackPattern === 0) {
              // Rootmother's buried roots erupt in a distinct expanding seed ring.
              const count = en.phase >= 2 ? 12 : 8;
              for (let k = 0; k < count; k++) {
                const a = en.attackAngle + (k * Math.PI * 2) / count;
                h.onSpawnOrb(en.x, en.y, a, en.phase >= 2 ? 310 : 270, Math.round(en.damage * 0.78), en.accent);
              }
              en.state = 'recover';
              en.stateTimer = 1.12;
            } else if (en.kind === 'elite_rainforest' && en.attackPattern === 1) {
              // Seed volley follows the aim line; the line telegraph gives players a dodge window.
              const spread = en.phase >= 2 ? 0.34 : 0.24;
              for (const offset of [-spread, -spread / 2, 0, spread / 2, spread]) {
                h.onSpawnOrb(en.x, en.y, en.attackAngle + offset, 320, Math.round(en.damage * 0.68), en.accent);
              }
              en.state = 'recover';
              en.stateTimer = 1.0;
            } else if (en.attackPattern === 1) {
              const count = en.phase >= 2 ? 9 : 6;
              for (let k = 0; k < count; k++) {
                const a = en.attackAngle + (k * Math.PI * 2) / count;
                h.onSpawnOrb(en.x, en.y, a, 270, en.damage, en.accent);
              }
              en.state = 'recover';
              en.stateTimer = 1.05;
            } else if (en.attackPattern === 2) {
              en.state = 'charge';
              en.stateTimer = 0.4;
            } else {
              en.state = 'recover';
              en.stateTimer = 0.95;
            }
          }
        }
      } else if (en.state === 'charge') {
        en.stateTimer -= edt;
        const chargeSpd = en.isElite ? 440 : 480;
        en.x += Math.cos(en.attackAngle) * chargeSpd * edt;
        en.y += Math.sin(en.attackAngle) * chargeSpd * edt;
        if (Math.hypot(h.playerX - en.x, h.playerY - en.y) <= en.radius + 16) {
          const dmg = en.nullTimer > 0 ? Math.round(en.damage * 0.65) : en.damage;
          h.onDamagePlayer(dmg, en.x);
        }
        if (en.stateTimer <= 0) {
          en.state = 'recover';
          // Corrupted Creatures need longer to shake off a committed charge
          en.stateTimer = en.category === 'corrupted' ? 1.3 : 1.05;
        }
      } else if (en.state === 'recover') {
        en.stateTimer -= edt;
        if (en.stateTimer <= 0) {
          if (en.category === 'corrupted' && dist < 130 && seesPlayer) {
            // Brief bounding retreat before re-stalking
            en.state = 'retreat';
            en.stateTimer = 0.5;
          } else {
            en.state = en.category === 'hunter' ? 'flank' : 'chase';
            en.stateTimer = en.isElite ? 0.55 : 0.72 + Math.random() * 0.35;
          }
        }
      }
    }

    const res = h.resolveCollision(en.x, en.y, en.radius);
    en.x = res.x;
    en.y = res.y;

    // Stuck detection: intended movement but almost no displacement => sidestep (or wall-slam after a charge)
    const movedDist = Math.hypot(en.x - en.lastPosX, en.y - en.lastPosY);
    const isMovingState =
      en.state === 'chase' ||
      en.state === 'flank' ||
      // Investigate only counts as "trying to move" while approaching; the look-around phase is intentionally stationary
      (en.state === 'investigate' && en.targetX !== 1) ||
      en.state === 'retreat' ||
      en.state === 'charge' ||
      en.state === 'patrol';
    if (isMovingState) {
      const expected = (en.state === 'charge' ? 440 : en.speed) * sdt * 0.35;
      if (expected > 0.6 && movedDist < expected * 0.35) {
        en.stuckTimer += sdt;
      } else {
        en.stuckTimer = Math.max(0, en.stuckTimer - sdt * 2);
      }
      if (en.stuckTimer > 0.55) {
        en.stuckTimer = 0;
        if (en.state === 'charge') {
          en.state = 'recover';
          en.stateTimer = 1.0;
        } else {
          const side = en.flankDir >= 0 ? 1 : -1;
          const perp = en.facing + (Math.PI / 2) * side;
          en.x += Math.cos(perp) * (en.radius + 16);
          en.y += Math.sin(perp) * (en.radius + 16);
          const r2 = h.resolveCollision(en.x, en.y, en.radius);
          en.x = r2.x;
          en.y = r2.y;
        }
      }
    } else {
      en.stuckTimer = 0;
    }
    en.lastPosX = en.x;
    en.lastPosY = en.y;
  }

  // Spatial-hash separation post-pass: only nearby cells are compared (no O(n^2) scan)
  sepGrid.clear();
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en.dead || en.state === 'dying') continue;
    const key = sepKey(Math.floor(en.x / SEP_CELL), Math.floor(en.y / SEP_CELL));
    let bucket = sepGrid.get(key);
    if (!bucket) {
      bucket = [];
      sepGrid.set(key, bucket);
    }
    bucket.push(en);
  }
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en.dead || en.state === 'dying') continue;
    const cx = Math.floor(en.x / SEP_CELL);
    const cy = Math.floor(en.y / SEP_CELL);
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const bucket = sepGrid.get(sepKey(gx, gy));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const o = bucket[k];
          if (o === en || o.id <= en.id) continue; // each pair once
          const sdx = en.x - o.x;
          const sdy = en.y - o.y;
          const minD = en.radius + o.radius + 6;
          if (Math.abs(sdx) > minD || Math.abs(sdy) > minD) continue;
          const sd = Math.hypot(sdx, sdy);
          if (sd < minD && sd > 0.01) {
            const push = (minD - sd) * 0.5;
            en.x += (sdx / sd) * push;
            en.y += (sdy / sd) * push;
            o.x -= (sdx / sd) * push;
            o.y -= (sdy / sd) * push;
          }
        }
      }
    }
    const res = h.resolveCollision(en.x, en.y, en.radius);
    en.x = res.x;
    en.y = res.y;
    en.lastPosX = en.x;
    en.lastPosY = en.y;
  }
}
