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
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return image.complete && image.naturalWidth ? image : null;
}

export function paintActor(ctx: CanvasRenderingContext2D, id:string, state:string, x:number, y:number,
  facing:number, time:number, progress:number, alpha=1, sx=1, sy=1) {
  const set = clips[id];
  if (!set) return false;
  let clip = set[state];
  let image = clip && lookup(id+'-'+state);
  if (!image) {
    clip = set.idle;
    image = lookup(id+'-idle');
  }
  if (!image || image.naturalWidth !== clip.count*192 || image.naturalHeight !== 192) return false;
  const index = clip.loop ? Math.floor(time*clip.fps)%clip.count :
    Math.min(clip.count-1,Math.floor(Math.max(0,progress)*clip.count));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(Math.cos(facing)<0 ? -sx : sx,sy);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(image,index*192,0,192,192,-48,-92,96,96);
  ctx.restore();
  return true;
}
