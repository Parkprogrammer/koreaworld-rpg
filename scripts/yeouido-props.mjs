// Run once with the pre-refinement bake directory, after writing YDM1.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {heightAt} from './bake-props.mjs';
import cells from '../public/hanriver/yeouido-grid-data.js';
import {tileHeight} from '../public/hanriver/yeouido-grid.js';
const coarse=new Map(cells.map(([i,j,h])=>[i*2048+j,h]));
const src=process.argv[2];
if(!src)throw Error("Expected a baseline chunks directory");
const paths=new Set(['bake.json']);
for(const [i,j] of cells)paths.add('bake_'+Math.floor(i/20)+'_'+Math.floor(j/20)+'.json');
for(const name of paths){
  const data=JSON.parse(readFileSync(join(src,name)));
  let count=0;
  for(const r of data){
    const [,x,y,z]=r,i=Math.floor(x/50),j=Math.floor(z/50);
    if(x<-6150||x>-2750||z<3300||z>5750)continue;
    const h=coarse.get(i*2048+j);
    if(!h)continue;
    const old=tileHeight(h,x-i*50,z-j*50);
    if(Math.abs(y-old)>1.5)continue;
    const next=Math.round((heightAt(x,z)+y-old)*10)/10;
    if(next!==y){r[2]=next;count++;}
  }
  if(count)writeFileSync(new URL('../public/chunks/'+name,import.meta.url),JSON.stringify(data));
  console.log(name,count);
}
