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
  if (l>3552 || t>3552 || r<1248 || b<1248) return;
  terrain ??= load('terrain');
  if (terrain.complete && terrain.naturalWidth) ctx.drawImage(terrain,1248,1248,2304,2304);
}

export function quarterProp(ctx:CanvasRenderingContext2D,p:WorldProp,shadow:number,time:number) {
  if (p.region !== 'settlement' && p.kind !== 'kapok_tree' && p.kind !== 'tree_birch') return false;
  let index:number, width:number;
  let detail = true;
  switch (p.kind) {
    case "buried_pillar": index=7; width=70; break;
    case "arch_unfinished": index=0; width=115; break;
    case "table_abandoned": index=1; width=67; break;
    case "easel_clue": index=2; width=64; break;
    case "out_of_place_clock": index=3; width=101; break;
    case "house_ruined": index=6; width=180; break;
    case 'house_abandoned': detail=false; index=p.x<2400?0:1; width=210; break;
    case 'kapok_tree': detail=false; index=5; width=139; break;
    case 'tree_birch': detail=false; index=3+Math.abs(Math.floor(p.seed*193))%3; width=116; break;
    case 'lamp_iron': detail=false; index=7; width=70; break;
    case "lowpoly_rock":
      // Market pitches beside the west and east lanes use existing solid anchors.
      if ((p.x === 2055 && p.y === 2485) || (p.x === 2740 && p.y === 2265)) {
        detail=false; index=6; width=100;
      } else {
        index=8; width=64;
      }
      break;
    default: return false;
  }
  const sheet = detail ? getDetails() : (props ??= load("props"));
  if (!sheet || !sheet.complete || !sheet.naturalWidth) return false;
  const size=width*p.scale;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.fillStyle='rgba(40,38,16,0.28)';
  ctx.beginPath();
  ctx.ellipse(shadow,3,size*.38,size*.105,-.12,0,Math.PI*2);
  ctx.fill();
  if (p.kind === "house_ruined" && p.x > 2400) ctx.scale(-1,1);
  ctx.drawImage(sheet,index%3*320,Math.floor(index/3)*320,320,320,-size/2,-size*.89,size,size);
  if (p.kind === "out_of_place_clock") {
    ctx.translate(0,-size*.64);
    ctx.rotate(-time*.9);
    ctx.strokeStyle="#332412";
    ctx.lineWidth=1.7;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-size*.11); ctx.stroke();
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

let details: HTMLImageElement | undefined;
function getDetails() {
  details ??= load('landmarks');
  return details.complete && details.naturalWidth ? details : undefined;
}

// Called in local coordinates so the existing gameplay overlays stay anchored.
export function landmark(ctx: CanvasRenderingContext2D, cell: number, size: number, split = 0) {
  const sheet = getDetails();
  if (!sheet) return false;
  const x = cell % 3 * 320, y = Math.floor(cell / 3) * 320;
  if (split) {
    for (const side of [-1,1]) {
      ctx.drawImage(sheet,x+(side+1)*80,y,160,320,side*split+(side-1)*size/4,-size*.89,size/2,size);
    }
  } else {
    ctx.drawImage(sheet,x,y,320,320,-size/2,-size*.89,size,size);
  }
  return true;
}

