import type { WorldProp } from './types';

let terrain: HTMLImageElement | undefined;
let props: HTMLImageElement | undefined;
function load(file:string) {
  const image = new Image();
  image.decoding = 'async';
  image.src = '/quarter/' + file + '.webp';
  return image;
}

// Transparent edge blends back into the original world and its four roads.
export function quarterSurface(ctx:CanvasRenderingContext2D,l:number,t:number,r:number,b:number) {
  if (l>2890 || t>2890 || r<1910 || b<1910) return;
  terrain ??= load('terrain');
  if (terrain.complete && terrain.naturalWidth) ctx.drawImage(terrain,1910,1910,980,980);
}

export function quarterProp(ctx:CanvasRenderingContext2D,p:WorldProp,shadow:number) {
  if (p.region !== 'settlement') return false;
  let index:number, width:number;
  switch (p.kind) {
    case 'house_abandoned': index=p.x<2400?0:1; width=174; break;
    case 'house_ruined': index=2; width=152; break;
    case 'tree_birch': index=3+Math.abs(Math.floor(p.seed*193))%3; width=116; break;
    case 'lamp_iron': index=7; width=70; break;
    case 'lowpoly_rock': index=8; width=86; break;
    default: return false;
  }
  props ??= load('props');
  if (!props.complete || !props.naturalWidth) return false;
  const size=width*p.scale;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.fillStyle='rgba(40,38,16,0.28)';
  ctx.beginPath();
  ctx.ellipse(shadow,3,size*.38,size*.105,-.12,0,Math.PI*2);
  ctx.fill();
  const ruined = p.kind === 'house_ruined';
  if (ruined) {
    if (p.x > 2400) ctx.scale(-1,1);
    ctx.save();
    ctx.scale(size,size);
    ctx.beginPath();
    ctx.moveTo(-.5,-.36);
    ctx.lineTo(-.22,-.61);
    ctx.lineTo(-.17,-.42);
    ctx.lineTo(-.11,-.45);
    ctx.lineTo(-.06,-.32);
    ctx.lineTo(.18,-.28);
    ctx.lineTo(.22,-.37);
    ctx.lineTo(.5,-.31);
    ctx.lineTo(.5,.12);
    ctx.lineTo(-.5,.12);
    ctx.clip();
    ctx.scale(1/size,1/size);
  }
  ctx.drawImage(props,index%3*320,Math.floor(index/3)*320,320,320,-size/2,-size*.89,size,size);
  if (ruined) {
    ctx.restore();
    ctx.drawImage(props,640,640,320,320,size*.1,-size*.29,size*.43,size*.43);
  }
  ctx.restore();
  return true;
}
