// Static painted details. Seeded independently of combat and world generation.
function brush(seed:number) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function dab(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string,a=0) {
  g.fillStyle=color;
  g.beginPath();
  g.ellipse(x,y,w,h,a,0,Math.PI*2);
  g.fill();
}

export function birchCrown(g:CanvasRenderingContext2D) {
  const rand=brush(83);
  for(const [x,y,r] of [[-22,-46,19],[19,-51,22],[-11,-67,24],[10,-78,20],[4,-44,22],[-21,-56,16],[21,-62,17],[-5,-76,16]]) {
    for(let i=0;i<30;i++){
      const a=i*2.4, d=Math.sqrt(rand())*r*.83;
      const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
      dab(g,u,v,8,6,'#213b2a',a);
      dab(g,u-1,v-2,7,5,'#37603b',a);
    }
    for(let i=0;i<95;i++){
      const a=i*2.4,d=Math.sqrt(rand())*r;
      const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
      const light=rand()*.45-(dy+dx*.45)/r;
      dab(g,x+dx,y+dy,2+rand()*3,1.2+rand()*1.8,
        light>.94?'#c3cd65':light>.52?'#8db347':light>.08?'#608f3c':'#376539',a);
    }
  }
}

export class QuarterArt {
  private meadow?: CanvasPattern;
  private stones?: HTMLCanvasElement;

  ground(ctx:CanvasRenderingContext2D,l:number,t:number,r:number,b:number) {
    if(r<1500 || l>3300 || b<1500 || t>3300) return;
    if(!this.meadow) {
      const c=document.createElement('canvas');
      c.width=c.height=512;
      const g=c.getContext('2d')!,rand=brush(353);
      for(let i=0;i<440;i++){
        const x=rand()*512,y=rand()*512;
        const flower=rand()<.09;
        const color=rand()<.55?'#34582530':'#c9c86533';
        // Repeat across the texture boundary to keep the brushwork continuous.
        for(const u of [x,x>256?x-512:x+512]) for(const v of [y,y>256?y-512:y+512]){
          dab(g,u,v,17,6,color,-.2);
          for(let j=-2;j<=2;j++) dab(g,u+j*2,v-3+Math.abs(j),1,4-0.6*Math.abs(j),j%2?'#38562999':'#cbdb7288',j*.32);
          if(flower) {
            dab(g,u-3,v-5,2,1.6,'#ffdc79');
            dab(g,u+3,v-7,1.7,1.6,'#fff0cd');
          }
        }
      }
      this.meadow=ctx.createPattern(c,'repeat')!;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(2400,2400,900,0,Math.PI*2);
    ctx.clip();
    ctx.fillStyle=this.meadow;
    ctx.fillRect(l,t,r-l,b-t);
    ctx.restore();
  }

  plaza(ctx:CanvasRenderingContext2D) {
    if(!this.stones){
      const c=document.createElement('canvas');
      c.width=c.height=480;
      const g=c.getContext('2d')!,rand=brush(719);
      g.translate(240,240);
      dab(g,0,0,222,222,'#615542');
      for(let row=0;row<11;row++){
        const outer=220-row*18,inner=outer-17;
        const count=Math.round(outer*.15),step=Math.PI*2/count;
        for(let i=0;i<count;i++){
          const a=(i+row*.47)*step,z=a+step-1.25/outer;
          g.beginPath();
          g.arc(0,0,outer,a,z);
          g.arc(0,0,inner,z,a,true);
          g.closePath();
          g.fillStyle=(row===1||row===8)?'#957447':['#b6a083','#bfa888','#c7b591','#b5a38d','#cbb691'][Math.floor(rand()*5)];
          g.fill();
          g.strokeStyle='#ffe4ae80';
          g.lineWidth=.75;
          g.stroke();
        }
      }
      dab(g,0,0,22,22,'#c49c62');
      for(let i=0;i<4300;i++){
        const a=rand()*Math.PI*2,d=Math.sqrt(rand())*219;
        dab(g,Math.cos(a)*d,Math.sin(a)*d,rand()*2+.2,.6,rand()<.5?'#553c292e':'#ffedb644',a);
      }
      this.stones=c;
    }
    ctx.drawImage(this.stones,-240,-240);
  }
}
// Static grain and weathering are baked once for the north footbridge.
let timber: HTMLCanvasElement | undefined;
export function timberCrossing(ctx: CanvasRenderingContext2D, x:number, y:number, w:number, h:number) {
  if (!timber) {
    timber = document.createElement('canvas');
    timber.width = 194;
    timber.height = 180;
    const g = timber.getContext('2d')!;
    const rand = brush(81);
    g.translate(12,16);
    g.fillStyle = '#412914';
    g.fillRect(1,0,168,155);
    for (let j=0;j<10;j++) {
      const top = j*15.2, left = rand()*5;
      const grain = g.createLinearGradient(0,top,0,top+15);
      grain.addColorStop(0,'#efc489');
      grain.addColorStop(.18, j%3 ? '#c18a52' : '#ac7344');
      grain.addColorStop(1,'#86542e');
      g.fillStyle = grain;
      g.beginPath();
      g.roundRect(left,top,170-left-rand()*4,14.5,2);
      g.fill();
      for (let i=0;i<17;i++) {
        const u=rand()*132+8, v=top+rand()*11+2;
        g.strokeStyle=i%2 ? '#562e2059' : '#ffe6ab57';
        g.beginPath();
        g.moveTo(u,v);
        g.quadraticCurveTo(u+8,v+rand()*3-1.5,u+rand()*22+3,v);
        g.stroke();
      }
      for(const u of [19,151]) dab(g,u,top+7,1.8,1.6,'#422e21');
    }
    for (const u of [7,163]) {
      g.fillStyle='#492f20';
      g.fillRect(u-6,-4,12,158);
      g.fillStyle='#b37d46';
      g.fillRect(u-4,-4,7,157);
      for(const v of [0,76,149]) {
        dab(g,u,v,10,8,'#412e22');
        for(let r=9;r>0;r-=2) dab(g,u,v-5,r,r*.8,r%4===1?'#80502c':'#d7a66a');
        for(let i=0;i<16;i++) dab(g,u+rand()*17-8,v+rand()*9+3,4,2,i%2?'#547034':'#939f46',rand()*3);
      }
    }
  }
  ctx.drawImage(timber,x-12,y-16,w+24,h+28);
}
