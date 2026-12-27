import { EnemyEntity, GraphicsQuality } from './types';

export type EnemyAnimation = 'idle' | 'movement' | 'running' | 'attack' | 'damage' | 'death' | 'special' | 'phase';

interface Clip {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

interface SheetMeta {
  src: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  scale: number;
  clips: Record<EnemyAnimation, Clip>;
}

// Keep large production sheets as separate static files. This avoids embedding
// dozens of megabytes into the single-file HTML bundle used by PARADOX.
const url = (file: string) => `/assets/enemies/${file}`;
const clips = (specialRow: number, phaseRow: number, frameCounts: Partial<Record<EnemyAnimation, number>> = {}): SheetMeta['clips'] => {
  const make = (row: number, state: EnemyAnimation, loop = true): Clip => ({ row, frames: frameCounts[state] ?? (state === 'idle' ? 4 : 6), fps: state === 'idle' ? 5 : state === 'movement' ? 9 : state === 'running' ? 13 : 10, loop });
  return {
    idle: make(0, 'idle'), movement: make(1, 'movement'), running: make(1, 'running'),
    attack: make(2, 'attack', false), damage: make(3, 'damage', false), death: make(5, 'death', false),
    special: make(specialRow, 'special', false), phase: make(phaseRow, 'phase', false),
  };
};

// The supplied sheets use an 8 by 9 cell layout (2688x1512); each character
// keeps its own frame counts, speed, scale and event rows in this catalog.
export const ENEMY_SHEETS: Partial<Record<EnemyEntity['kind'], SheetMeta>> = {
  elite_desert: { src: url('sand-bound-warden.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.49, clips: clips(7, 8, { idle: 4, movement: 6, running: 6, attack: 4, damage: 3, death: 6, special: 6, phase: 6 }) },
  dune_stalker: { src: url('dune-stalker.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.39, clips: clips(6, 7, { idle: 4, movement: 6, attack: 4, death: 5 }) },
  sand_burrower: { src: url('sand-burrower.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.42, clips: clips(6, 7, { idle: 4, movement: 6, attack: 4, death: 5 }) },
  ash_sentinel: { src: url('ash-sentinel.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.47, clips: clips(7, 8, { idle: 4, movement: 5, attack: 4, death: 5, special: 6, phase: 6 }) },
  thornback: { src: url('thornback.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.40, clips: clips(6, 7, { idle: 4, movement: 6, attack: 4, death: 5 }) },
  root_crawler: { src: url('root-crawler.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.40, clips: clips(6, 7, { idle: 4, movement: 6, attack: 4, death: 5 }) },
  moss_guardian: { src: url('moss-guardian.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.47, clips: clips(7, 8, { idle: 4, movement: 5, attack: 4, death: 5, special: 6, phase: 6 }) },
  elite_rainforest: { src: url('ancient-rootmother.png'), frameWidth: 336, frameHeight: 168, columns: 8, rows: 9, scale: 0.50, clips: clips(7, 8, { idle: 4, movement: 5, attack: 4, death: 6, special: 6, phase: 6 }) },
};

const imageCache = new Map<string, HTMLImageElement>();
const stateStart = new WeakMap<EnemyEntity, { key: string; at: number }>();
const observedPhase = new WeakMap<EnemyEntity, number>();
const observedHitFlash = new WeakMap<EnemyEntity, number>();
const damageAnimationEndsAt = new WeakMap<EnemyEntity, number>();

function imageFor(src: string): HTMLImageElement {
  let image = imageCache.get(src);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = src;
    imageCache.set(src, image);
  }
  return image;
}

function animationFor(enemy: EnemyEntity): EnemyAnimation {
  if (enemy.state === 'dying') return 'death';
  if (enemy.state === 'burrow') return 'special';
  if (enemy.hitFlash > 0) return 'damage';
  if (enemy.state === 'stagger') return 'damage';
  if (enemy.state === 'windup') return enemy.attackPattern > 0 ? 'special' : 'attack';
  if (enemy.state === 'charge') return 'running';
  if (enemy.state === 'chase' || enemy.state === 'patrol' || enemy.state === 'flank' || enemy.state === 'retreat') return enemy.speed > 150 ? 'running' : 'movement';
  return 'idle';
}

/** Draws a production sheet sprite. Returns false while an asset is unavailable so legacy art remains a safe fallback. */
export function drawEnemySprite(ctx: CanvasRenderingContext2D, enemy: EnemyEntity, time: number, quality: GraphicsQuality): boolean {
  const meta = ENEMY_SHEETS[enemy.kind];
  if (!meta) return false;
  const image = imageFor(meta.src);
  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return false;
  let animation = animationFor(enemy);
  const priorPhase = observedPhase.get(enemy);
  if (priorPhase !== undefined && enemy.phase > priorPhase) {
    stateStart.set(enemy, { key: `phase:${enemy.phase}`, at: time });
  }
  observedPhase.set(enemy, enemy.phase);
  const previousHitFlash = observedHitFlash.get(enemy) ?? 0;
  if (enemy.state !== 'dying' && enemy.state !== 'burrow' && enemy.hitFlash > 0 && previousHitFlash <= 0) {
    const damageClip = meta.clips.damage;
    damageAnimationEndsAt.set(enemy, time + damageClip.frames / damageClip.fps);
  }
  observedHitFlash.set(enemy, enemy.hitFlash);
  if (
    enemy.state !== 'dying' &&
    enemy.state !== 'burrow' &&
    time < (damageAnimationEndsAt.get(enemy) ?? Number.NEGATIVE_INFINITY)
  ) {
    animation = 'damage';
  }
  const transition = stateStart.get(enemy);
  if (transition?.key === `phase:${enemy.phase}`) {
    const phaseClip = meta.clips.phase;
    // A phase clip overrides gameplay animation only for its own duration.
    // When it ends, the normal state mapping below resumes (idle, movement,
    // attack, or another active state), including while the boss is guarding.
    if (Math.max(0, time - transition.at) < phaseClip.frames / phaseClip.fps) animation = 'phase';
  }
  const key = animation === 'phase' && transition?.key === `phase:${enemy.phase}` ? transition.key : `${animation}:${enemy.phase}`;
  let start = stateStart.get(enemy);
  if (!start || start.key !== key) {
    start = { key, at: time };
    stateStart.set(enemy, start);
  }
  const clip = meta.clips[animation];
  const elapsed = Math.max(0, time - start.at);
  const rawFrame = Math.floor(elapsed * clip.fps);
  const frame = clip.loop ? rawFrame % clip.frames : Math.min(clip.frames - 1, rawFrame);
  const sx = (frame % meta.columns) * meta.frameWidth;
  const sy = clip.row * meta.frameHeight;
  if (sx + meta.frameWidth > image.naturalWidth || sy + meta.frameHeight > image.naturalHeight || clip.row >= meta.rows) return false;

  const size = meta.frameWidth * meta.scale;
  const height = meta.frameHeight * meta.scale;
  const dir = Math.cos(enemy.facing) < 0 ? -1 : 1;
  const deadAlpha = enemy.state === 'dying' ? Math.max(0, 1 - enemy.deathProgress * 0.86) : enemy.state === 'burrow' ? 0.24 : enemy.nullTimer > 0 ? 0.76 : 1;
  ctx.save();
  ctx.translate(enemy.x, enemy.y + (enemy.state === 'dying' ? enemy.deathProgress * 5 : enemy.state === 'burrow' ? enemy.radius * 0.42 : 0));
  ctx.scale(dir, 1);
  if (enemy.state === 'dying') ctx.rotate(enemy.deathProgress * 0.28);
  if (enemy.hitFlash > 0 && quality !== 'low') ctx.globalAlpha = deadAlpha * 0.83;
  else ctx.globalAlpha = deadAlpha;
  ctx.drawImage(image, sx, sy, meta.frameWidth, meta.frameHeight, -size / 2, -height, size, height);
  ctx.restore();

  if (enemy.state === 'windup') {
    ctx.save(); ctx.strokeStyle = '#e8685c'; ctx.lineWidth = 2.4; ctx.beginPath();
    ctx.arc(enemy.x, enemy.y - enemy.radius * 0.7, enemy.radius * 1.28, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (enemy.isElite && enemy.state !== 'dying') {
    const width = Math.max(60, enemy.radius * 2.4);
    ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = 'rgba(10,12,16,.82)'; ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius * 2.35, width, 6);
    ctx.fillStyle = '#e06458'; ctx.fillRect(enemy.x - width / 2 + 1, enemy.y - enemy.radius * 2.35 + 1, (width - 2) * Math.max(0, enemy.hp / enemy.maxHp), 4); ctx.restore();
  } else if (enemy.state !== 'dying' && (enemy.hp < enemy.maxHp || enemy.ward < enemy.maxWard)) {
    const width = 38; const by = enemy.y - enemy.radius * 2.0;
    ctx.save(); ctx.fillStyle = 'rgba(10,12,16,.84)'; ctx.fillRect(enemy.x - width / 2, by, width, 5); ctx.fillStyle = '#e06458';
    ctx.fillRect(enemy.x - width / 2 + 1, by + 1, (width - 2) * Math.max(0, enemy.hp / enemy.maxHp), 3); ctx.restore();
  }
  return true;
}
