import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const clips = JSON.parse(await readFile('scripts/clips.json','utf8'));
const out = 'public/illustrated';
await mkdir(out,{recursive:true});
const manifest = {};
sharp.cache(false);
for (const [id, states] of Object.entries(clips)) {
  manifest[id] = {};
  for (const [state, clip] of Object.entries(states)) {
    const input = '../public'+clip.src;
    const source = await readFile(input);
    const {width,height,hasAlpha} = await sharp(source).metadata();
    if (!hasAlpha) throw Error('Missing alpha: '+input);
    const cells = [];
    const size = 192;
    for (const [left,top,w,h,ax,ay] of clip.frames) {
      if (left<0 || top<0 || left+w>width || top+h>height) throw Error('Invalid frame: '+input);
      const ratio = Math.min(2*clip.scale, 184/w, 180/h);
      const rw = Math.round(w*ratio), rh = Math.round(h*ratio);
      const frame = await sharp(source).extract({left,top,width:w,height:h}).resize(rw,rh).png().toBuffer();
      cells.push({input:frame,left:cells.length*size+Math.round(96-ax*ratio),top:Math.round(184-ay*ratio)});
    }
    const key = id+'-'+state+'.webp';
    await sharp({create:{width:size*cells.length,height:size,channels:4,background:'#00000000'}})
      .composite(cells).webp({quality:91}).toFile(out+'/'+key);
    manifest[id][state] = {count:cells.length,fps:clip.fps,loop:clip.loop};
  }
}
const menu = sharp('../PARADOX MENU.jpeg');
const {width,height} = await menu.metadata();
await menu.extract({left:Math.round(width*.039),top:Math.round(height*.326),width:Math.round(width*.922),height:Math.round(height*.222)})
  .resize({width:1440,withoutEnlargement:true}).webp({quality:90}).toFile(out+'/continent.webp');
await writeFile('src/game/illustrated.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Prepared',Object.keys(manifest).length,'character sets');
