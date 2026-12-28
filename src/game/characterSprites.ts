import type { PlayableCharacterId } from './types';

const url = (id: string, file: string) => `/assets/characters/${id}/${file}`;

export const CHARACTER_SPRITE_FILES: Record<PlayableCharacterId, string[]> = {
  jon: [
    '1798339927055.png',
    '1798339944353 (1).png',
    '1798339965318.png',
    '1798339987594.png',
    '1798340011290.png',
    '1798340049772.png',
    '1798340075105 (1).png',
    '1798340097897.png',
    '1798340125727 (1).png',
    '1798340256486.png',
    '1798340279675.png',
    '1798340308452.png',
  ],
  vivian: [
    '1798364342329.png',
    '1798364381714.png',
    '1798364441921.png',
    '1798364602813.png',
    '1798364632992.png',
    '1798364662854.png',
    '1798364713996.png',
    '1798364759286.png',
    '1798364965447.png',
    '1798365012907.png',
  ],
  yu: [
    '1798338745386.png',
    '1798338785134.png',
    '1798338814922.png',
    '1798338836962.png',
    '1798338874516.png',
    '1798338891062.png',
    '1798338924356.png',
    '1798338943065.png',
    '1798339001372.png',
    '1798339192284.png',
    '1798339216559.png',
    '1798339247508.png',
  ],
};

const imageCache = new Map<string, HTMLImageElement>();

function imageFor(src: string): HTMLImageElement {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    imageCache.set(src, img);
  }
  return img;
}

// The uploaded sheets are reference/turnaround images, not animation grids.
// Until per-sheet frame maps are defined, fall back to the procedural models.
export function drawCharacterSprite(
  _ctx: CanvasRenderingContext2D,
  _id: PlayableCharacterId,
  _time: number
): boolean {
  return false;
}

export function preloadCharacterSprites(): void {
  for (const id of Object.keys(CHARACTER_SPRITE_FILES) as PlayableCharacterId[]) {
    for (const file of CHARACTER_SPRITE_FILES[id]) {
      imageFor(url(id, file));
    }
  }
}
