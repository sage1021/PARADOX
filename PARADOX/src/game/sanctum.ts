import type { DungeonDef } from './types';
import { landscapeReady, material } from './landscape';

let art: HTMLImageElement | undefined;
let masonry: HTMLCanvasElement | undefined;
const torches: [number,number][] = [];
const falls = [[553,142],[1140,164],[1180,480]];

function sprite(g:CanvasRenderingContext2D, index:number, x:number, y:number, size:number) {
  g.drawImage(art!,index%3*256,Math.floor(index/3)*256,256,256,x-size/2,y-size*.98,size,size);
}

// Only the stonework is cached. Gates, actors, traps and rewards remain live.
function build(d:DungeonDef) {
  const c=document.createElement('canvas');
  c.width=1700; c.height=1320;
  const g=c.getContext('2d')!;
  g.translate(0,80);
  for(const [x,y,w,h] of [[490,91,145,820],[1080,90,128,400],[510,380,1100,95],[1130,462,100,433],[620,840,970,78],[260,355,114,160]]) {
    g.fillStyle='#756453';
    g.fillRect(x-6,y-6,w+12,h+12);
    g.fillStyle=material(g,4)!;
    g.fillRect(x,y,w,h);
    g.fillStyle='rgba(10,50,63,.52)';
    g.fillRect(x,y,w,h);
  }
  for(const [x,y] of falls) sprite(g,3,x,y,116);
  for(const r of d.rooms) {
    const {x,y,w,h}=r;
    g.fillStyle='#554537';
    g.fillRect(x-8,y-6,w+16,h+28);
    g.fillStyle='#b9a686';
    g.fillRect(x,y,w,h);
    g.globalAlpha=.46;
    g.fillStyle=material(g,11)!;
    g.fillRect(x,y,w,h);
    g.globalAlpha=1;
    g.strokeStyle='#74624a';
    g.lineWidth=3;
    g.strokeRect(x+9,y+9,w-18,h-18);
    const count=Math.round(w/110);
    for(let j=0;j<count;j++){
      const mid=x+(j+.5)*w/count;
      if(d.corridors.some(a=>a.y<y && a.y+a.h>=y && Math.abs(a.x+a.w/2-mid)<w/count*.5+a.w/2)) continue;
      sprite(g,r.id==='sanctum_library'?4:0,mid,y+19,w/count+6);
    }
    for(const tx of [x+24,x+w-24]){
      sprite(g,2,tx,y+65,62);
      torches.push([tx,y+12]);
    }
    const shade=g.createLinearGradient(0,y,0,y+h);
    shade.addColorStop(0,'#21180d77');
    shade.addColorStop(.32,'#21180d00');
    shade.addColorStop(1,'#21180d38');
    g.fillStyle=shade;
    g.fillRect(x,y,w,h);
  }
  for(const b of d.corridors) {
    g.fillStyle='#524331';
    g.fillRect(b.x-4,b.y-4,b.w+8,b.h+8);
    g.fillStyle=material(g,11)!;
    g.fillRect(b.x,b.y,b.w,b.h);
    g.strokeStyle='#ecd2a6';
    g.lineWidth=3;
    g.beginPath();
    for(const side of [0,1]){
      if(b.h>b.w){
        g.moveTo(b.x+b.w*side,b.y); g.lineTo(b.x+b.w*side,b.y+b.h);
      }else{
        g.moveTo(b.x,b.y+b.h*side); g.lineTo(b.x+b.w,b.y+b.h*side);
      }
    }
    g.stroke();
  }
  sprite(g,6,290,135,120);
  for(const x of [152,428,695,1005,700,1060]) sprite(g,1,x,x<500?156:x===695||x===1005?132:549,104);
  sprite(g,7,145,307,84);
  sprite(g,7,1500,730,98);
  sprite(g,4,460,568,83);
  for(const x of [1280,1540]) sprite(g,5,x,1120,102);
  sprite(g,8,1270,946,94);
  return c;
}

export function drawSanctum(ctx:CanvasRenderingContext2D,d:DungeonDef,time:number,low:boolean,
  l:number,r:number,t:number,b:number) {
  if(!art){ art=new Image(); art.src='/quarter/sanctum.webp'; }
  if(!landscapeReady() || !art.complete || !art.naturalWidth) return false;
  masonry ??= build(d);
  ctx.save();
  ctx.fillStyle="#272425";
  ctx.fillRect(l,t,r-l,b-t);
  ctx.globalAlpha=.23;
  ctx.fillStyle=material(ctx,7)!;
  ctx.fillRect(l,t,r-l,b-t);
  ctx.globalAlpha=1;
  ctx.drawImage(masonry,0,-80);
  for(const [x,y] of torches){
    if(x<l-90||x>r+90||y<t-90||y>b+90) continue;
    const glow=ctx.createRadialGradient(x,y,1,x,y,90);
    glow.addColorStop(0,'#ffe195ee');
    glow.addColorStop(.24,'#ff992854');
    glow.addColorStop(1,'#ff982000');
    ctx.fillStyle=glow;
    ctx.globalAlpha=low?1:.91+.08*Math.sin(time*7+x);
    ctx.fillRect(x-90,y-90,180,180);
  }
  if(!low){
    ctx.strokeStyle='#adf4ff99';
    ctx.lineWidth=1.5;
    for(const [x,y] of falls){
      for(let i=0;i<5;i++){
        const a=(time*1.3+i/5)%1;
        ctx.globalAlpha=1-a;
        ctx.beginPath();
        ctx.ellipse(x,y+4+a*24,8+a*34,2+a*7,0,0,Math.PI*2);
        ctx.stroke();
        ctx.fillStyle='#c9ffff';
        ctx.fillRect(x-6+3*i,y-49+24*a,1.6,8);
      }
    }
  }
  ctx.restore();
  return true;
}
