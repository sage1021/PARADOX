import catalogue from './illustrated.json';

type Clips = Record<string, Record<string,{ count:number; fps:number; loop:boolean }>>;
const clips: Clips = catalogue;
const cache = new Map<string, HTMLImageElement>();

function lookup(key: string) {
  let image = cache.get(key);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.onerror = () => console.warn('Missing illustrated clip', key);
    image.src = '/illustrated/' + key + '.webp';
  }
  cache.delete(key);
  cache.set(key, image);
  if (cache.size > 42) cache.delete(cache.keys().next().value!);
  return image.complete && image.naturalWidth ? image : null;
}

// The source turnaround is a pose reference, not a breathing cycle.
// The engine applies melee damage / releases projectiles on attack entry.
const profiles: Record<string, {idle:number; breath:number; strike:number; right:string[]}> = {
  jon: {idle:1, breath:2.2, strike:2, right:['attack']},
  yu: {idle:0, breath:1.7, strike:1, right:[]},
  vivian: {idle:0, breath:2.0, strike:2, right:[]},
};

if (typeof Image !== 'undefined') {
  for (const id of Object.keys(profiles)) lookup(id+'-idle');
  for (const id of Object.keys(profiles))
    for (const action of ['walk','run','attack','dodge','hit','ability']) lookup(id+'-'+action);
}

export function paintActor(ctx: CanvasRenderingContext2D, id:string, state:string, x:number, y:number,
  facing:number, time:number, progress:number, alpha=1, sx=1, sy=1) {
  const set = clips[id];
  if (!set) return false;
  let clip = set[state];
  let image = clip && lookup(id+'-'+state);
  if (!image) {
    state = 'idle';
    clip = set.idle;
    image = lookup(id+'-idle');
  }
  if (!image || image.naturalWidth !== clip.count*192 || image.naturalHeight !== 192) return false;
  const profile = profiles[id];
  const start = profile && state === 'attack' ? profile.strike : 0;
  let index = clip.loop ? Math.floor(time*clip.fps)%clip.count :
    Math.min(clip.count-1,start + Math.floor(Math.max(0,progress)*(clip.count-start)));
  let flip = Math.cos(facing) < 0;
  if (profile) {
    if (state === 'idle') {
      index = profile.idle;
      sy *= 1 + .009 * Math.sin(time * profile.breath);
    }
    // Most hero sheets face west. Jon's punch sheet faces east.
    if (!profile.right.includes(state)) flip = !flip;
  }
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(flip ? -sx : sx,sy);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(image,index*192,0,192,192,-48,-92,96,96);
  ctx.restore();
  return true;
}
