import type { NPCEntity, WorldProp } from './types';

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
  if (l>3320 || t>3320 || r<1480 || b<1480) return;
  terrain ??= load('terrain');
  if (terrain.complete && terrain.naturalWidth) ctx.drawImage(terrain,1480,1480,1840,1840);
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

const residents: Record<string, number> = {
  npc_pop_nessa: 0, npc_pop_oru: 1, npc_pop_sada: 2, npc_sable: 3,
  npc_pop_jun: 4, npc_pop_yara: 5, npc_pop_tam: 6, npc_pop_garrick: 7,
  npc_pop_vale: 8, npc_orin: 9, npc_maren: 10, npc_pop_pell: 11,
};
let people: HTMLImageElement | undefined;

export function drawResident(ctx: CanvasRenderingContext2D, n: NPCEntity, time: number) {
  const cell = residents[n.id];
  if (cell === undefined) return false;
  people ??= load('residents');
  if (!people.complete || !people.naturalWidth) return false;
  const size = cell === 4 ? 48 : 68;
  const phase = time * (n.moving ? 12 : 2) + (n.animPhase ?? cell);
  const rise = n.moving ? Math.abs(Math.sin(phase)) * 2 : 0;
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.fillStyle = 'rgba(42,28,17,.3)';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * .18, size * .06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -rise);
  ctx.scale(Math.cos(n.facing) < 0 ? -1 : 1, 1 + .007 * Math.sin(phase));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(people, cell % 4 * 192, Math.floor(cell / 4) * 192, 192, 192,
    -size / 2, -size * 184 / 192, size, size);
  ctx.restore();
  return true;
}
