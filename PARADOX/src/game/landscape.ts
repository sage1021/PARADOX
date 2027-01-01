import type { WaterZone } from './types';

let atlas: HTMLImageElement | undefined;
const patterns = new Map<number, CanvasPattern>();
const shores = new WeakMap<WaterZone, Path2D>();

export function landscapeReady() {
  if (!atlas) {
    atlas = new Image();
    atlas.decoding = 'async';
    atlas.src = '/quarter/landscape.webp';
  }
  return atlas.complete && atlas.naturalWidth > 0;
}

// Reflect the edges of each painted swatch to avoid hard tile seams.
export function material(ctx: CanvasRenderingContext2D, cell: number) {
  const cached = patterns.get(cell);
  if (cached) return cached;
  if (!atlas || !landscapeReady()) return null;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 448;
  const g = tile.getContext('2d')!;
  const unit = atlas.naturalWidth / 4;
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    g.setTransform(x, 0, 0, y, 224, 224);
    g.drawImage(atlas, cell % 4 * unit + 7, Math.floor(cell / 4) * unit + 7,
      unit - 14, unit - 14, 0, 0, 224, 224);
  }
  const paint = ctx.createPattern(tile, 'repeat')!;
  const scale = cell < 4 ? .32 : cell === 11 ? .48 : cell >= 8 ? .73 : 1;
  paint.setTransform(new DOMMatrix().scale(scale));
  patterns.set(cell, paint);
  return paint;
}

// Feather into the existing biome colours once, on the terrain cache.
export function paintBiomes(ctx: CanvasRenderingContext2D, scale: number) {
  const layer = document.createElement('canvas');
  layer.width = layer.height = ctx.canvas.width;
  const g = layer.getContext('2d')!;
  const centers = [[760,2400],[2400,780],[4040,2400],[2400,3960]];
  ctx.save();
  ctx.globalAlpha = .48;
  centers.forEach(([x,y], i) => {
    const paint = material(g, i);
    if (!paint) return;
    g.clearRect(0, 0, layer.width, layer.height);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = paint;
    g.fillRect(0,0,layer.width,layer.height);
    const mask = g.createRadialGradient(x*scale,y*scale,260*scale,x*scale,y*scale,1650*scale);
    mask.addColorStop(0,'black');
    mask.addColorStop(.48,'rgba(0,0,0,.85)');
    mask.addColorStop(1,'transparent');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = mask;
    g.fillRect(0,0,layer.width,layer.height);
    ctx.drawImage(layer,0,0);
  });
  ctx.restore();
}

function shoreline(zone: WaterZone) {
  const saved = shores.get(zone);
  if (saved) return saved;
  const {x,y,w,h} = zone;
  const path = new Path2D();
  // Small deviations stay inside the visible bank around the collision boundary.
  const corners = [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  for (let i=0;i<4;i++) {
    const [a,b] = corners[i], [c,d] = corners[(i+1)%4];
    const length = Math.hypot(c-a,d-b);
    const dx = (c-a)/length, dy = (d-b)/length;
    if (!i) path.moveTo(a,b+12);
    path.quadraticCurveTo(a,b,a+12*dx,b+12*dy);
    for (let t=24;t<length-22;t+=13) {
      const wobble = 4*Math.sin(t*.064+i)+2*Math.cos(t*.17+b);
      path.lineTo(a+t*dx-dy*wobble,b+t*dy+dx*wobble);
    }
    path.lineTo(c-12*dx,d-12*dy);
  }
  path.closePath();
  shores.set(zone,path);
  return path;
}

export function paintWater(ctx: CanvasRenderingContext2D, zone: WaterZone, time: number, low: boolean) {
  const pit = zone.kind === 'chasm';
  const sea = zone.kind === 'sea';
  const water = material(ctx, pit ? 7 : sea ? 5 : zone.kind === 'wetland' ? 6 : 4);
  if (!water) return false;
  const path = shoreline(zone);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = material(ctx, pit ? 13 : sea ? 14 : 12)!;
  ctx.lineWidth = 32;
  ctx.stroke(path);
  ctx.fillStyle = water;
  ctx.fill(path);
  ctx.clip(path);
  ctx.strokeStyle = pit ? '#09051199' : '#19474166';
  ctx.lineWidth = 23;
  ctx.stroke(path);
  if (!pit) {
    ctx.strokeStyle = '#edfff7ad';
    ctx.lineWidth = low ? 3 : 4 + Math.sin(time*1.7);
    ctx.stroke(path);
  }
  ctx.restore();
  return true;
}
