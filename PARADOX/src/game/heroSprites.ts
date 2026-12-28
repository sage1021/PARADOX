import type { CharacterAnimState, GraphicsQuality } from './types';
import { HERO_CLIPS, type HeroClipData } from './heroSheetData';

export interface HeroSpriteParams {
  id: string;
  x: number;
  y: number;
  facing: number;
  time: number;
  anim: CharacterAnimState;
  /** One-shot progress 0..1 (animation progress, or death progress for 'death'). */
  progress?: number;
  alpha?: number;
  flicker?: boolean;
  /** > 0 while the character is flashing white from a hit. */
  hitFlash?: number;
  quality?: GraphicsQuality;
}

const imageCache = new Map<string, HTMLImageElement>();
const flashCache = new Map<string, HTMLCanvasElement>();

/** White silhouette of one sheet frame, cached for the hit flash. */
function flashFor(image: HTMLImageElement, sx: number, sy: number, sw: number, sh: number): HTMLCanvasElement | null {
  const key = `${image.src}|${sx}|${sy}|${sw}|${sh}`;
  let canvas = flashCache.get(key);
  if (canvas) return canvas;
  if (flashCache.size > 160) flashCache.clear();
  canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, sw, sh);
  flashCache.set(key, canvas);
  return canvas;
}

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

/** Clip lookup order when a character sheet has no dedicated row for a state. */
const FALLBACK_CHAIN: Record<CharacterAnimState, string[]> = {
  idle: ['idle', 'idle2'],
  walk: ['walk', 'run', 'idle'],
  run: ['run', 'walk', 'idle'],
  attack: ['attack', 'ability', 'idle'],
  ability: ['ability', 'attack', 'idle'],
  dodge: ['dodge', 'run', 'walk', 'idle'],
  hit: ['hit', 'idle'],
  death: ['death', 'hit', 'idle'],
  interact: ['interact', 'idle2', 'idle'],
};

const SHADOW_RX: Record<string, number> = { myrin: 19, jon: 15, vivian: 14, yu: 14 };

function clipFor(id: string, anim: CharacterAnimState): HeroClipData | null {
  const clips = HERO_CLIPS[id];
  if (!clips) return null;
  for (const key of FALLBACK_CHAIN[anim] ?? ['idle']) {
    const clip = clips[key];
    if (clip && clip.frames.length > 0) return clip;
  }
  return null;
}

/**
 * Draws a painted animation-sheet frame for one of the ten PARADOX characters.
 * Returns false while the sheet image is not ready, so the articulated vector
 * model stays in place as a safe fallback.
 */
export function drawHeroSprite(ctx: CanvasRenderingContext2D, p: HeroSpriteParams): boolean {
  const clip = clipFor(p.id, p.anim);
  if (!clip) return false;
  const image = imageFor(clip.src);
  if (!image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return false;

  const count = clip.frames.length;
  let index: number;
  if (clip.loop) {
    index = Math.floor(Math.max(0, p.time) * clip.fps) % count;
  } else {
    const prog = p.progress ?? 0;
    index = prog > 0
      ? Math.min(count - 1, Math.floor(prog * count))
      : Math.min(count - 1, Math.max(0, Math.floor(p.time * clip.fps) % count));
  }
  const frame = clip.frames[index];
  const sx = frame[0], sy = frame[1], sw = frame[2], sh = frame[3], ax = frame[4], ay = frame[5];
  if (sx < 0 || sy < 0 || sx + sw > image.naturalWidth || sy + sh > image.naturalHeight) return false;

  let alpha = p.alpha ?? 1;
  if (p.flicker && Math.floor(p.time * 18) % 2 === 0) alpha *= 0.6;
  if (p.anim === 'death') alpha *= Math.max(0.25, 1 - (p.progress ?? 0) * 0.65);
  if (alpha <= 0.02) return true;

  const scale = clip.scale;
  // Sheet art is painted facing left; mirror it when the character faces right.
  const dir = Math.cos(p.facing) < 0 ? 1 : -1;
  const rx = SHADOW_RX[p.id] ?? 13;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(12, 14, 15, 0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1.5, rx, rx * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(p.x, p.y);
  ctx.scale(dir, 1);
  ctx.drawImage(image, sx, sy, sw, sh, -ax * scale, -ay * scale, sw * scale, sh * scale);
  if ((p.hitFlash ?? 0) > 0) {
    // Hit flash: paint the same frame as a white silhouette over the sprite.
    const flash = flashFor(image, sx, sy, sw, sh);
    if (flash) ctx.drawImage(flash, 0, 0, sw, sh, -ax * scale, -ay * scale, sw * scale, sh * scale);
  }
  ctx.restore();
  return true;
}
