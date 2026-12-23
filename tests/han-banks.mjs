import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeTerrainTile,fineHeight} from '../src/chunk-decode.js';
import {buildTerrainTileMesh} from '../src/streamer.js';
import {setHanRiverData} from '../src/hanriver.js';

const data=new URL('../public/',import.meta.url);
const han=JSON.parse(fs.readFileSync(new URL('data/han-river.json',data)));
setHanRiverData(han);
const dir=new URL('chunks/',data), edges=new Map();
let count=0,tiles=0,joins=0,old=0,max=0,largest;
for(const f of fs.readdirSync(dir)){
  if(!/^height_.*\.bin$/.test(f))continue;
  const buf=fs.readFileSync(new URL(f,dir));
  if(buf.length===33091)continue;
  const t=decodeTerrainTile(buf);
  let n=0;
  for(const [key,h] of t.fine){
    if(h.length===2601){old++;continue;}
    n++;count++;
    const i=Math.round(key/2048),j=key-2048*i,x=i*50+25,z=j*50+25;
    assert.equal(Math.floor(x/1000),t.tx);
    assert.equal(Math.floor(z/1000),t.tz);
    assert.equal(fineHeight(t,x,z),h[1300]/100);
    assert.equal(fineHeight(t,x,z,true),undefined);
    for(const row of han.packed){
      const [,width,a,b,u,v]=row;
      const s=(x-a)*u+(z-b)*v,l=(z-b)*u-(x-a)*v;
      if(s>=Math.min(0,row[9])-145 && s<=row[13]+145)assert(Math.abs(l)>width/2+80,'bridge '+key);
    }
    for(const [edge,start,d] of [[key+'h',0,1],[(key+1)+'h',2550,1],[key+'v',0,51],[(key+2048)+'v',50,51]]){
      const border=Array.from({length:51},(_,q)=>h[start+q*d]);
      if(edges.has(edge)){
        assert.deepEqual(border,edges.get(edge),edge);
        joins++;edges.delete(edge);
      }else edges.set(edge,border);
    }
  }
  if(n){
    tiles++;
    if(n>max){max=n;largest=buf;}
  }
}
assert.equal(joins,19990);
assert.equal(han.packed.length,27);
assert.equal(old,1241);
// These are calibration residuals, not unseen elevation error.
// Re-run scripts/han_bank.py with --holdout for the 69 excluded points.
const anchors=JSON.parse(fs.readFileSync(new URL('./han-bank-anchors.json',import.meta.url)));
assert.equal(anchors.length,348);
const extension=JSON.parse(fs.readFileSync(new URL('./han-bank-extension.json',import.meta.url)));
assert.equal(extension.length,49);
const cache=new Map();
let peak=0;
for(const [x,z,y] of [...anchors,...extension]){
  const f='height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin';
  if(!cache.has(f))cache.set(f,decodeTerrainTile(fs.readFileSync(new URL(f,dir))));
  const error=Math.abs(fineHeight(cache.get(f),x,z)-y);
  assert(error<0.5,'bank anchor '+[x,z,y,error]);
  peak=Math.max(peak,error);
}
console.log({peak});
assert.equal(count,11139);
assert.equal(tiles,105);
assert.throws(()=>decodeTerrainTile(largest.subarray(0,-1)));
const mesh=await buildTerrainTileMesh(largest,true,true);
assert.equal(mesh.idx.length,60000+14850*decodeTerrainTile(largest).fine.size);
for(const a of [mesh.pos,mesh.norm,mesh.col])assert(a.every(Number.isFinite));
console.log({count,tiles,joins,old,max});
