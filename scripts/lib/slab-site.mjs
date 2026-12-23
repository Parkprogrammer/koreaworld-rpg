// Correct the massing of a lot that was extruded to the height of its tower.
// The street parcels keep their index, use and roads. Only the listed ones are
// lowered to the real podium, and a parcel that stands inside a detailed model
// may be drawn in to its wall line so that it carries the collision unseen.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, decodeTerrainTile, encodeTerrainTile } from '../../src/chunk-format.js';
import { heightAt } from '../bake-props.mjs';
import { fixed, installRetail } from './retail-install.mjs';

const read=path=>readFileSync('public/'+path);
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const centre=pts=>[0,1].map(axis=>pts.reduce((s,v,i)=>s+(i%2===axis?v:0),0)*2/pts.length);

// parcels: [{index, was, key, h, pts?}] of one tile. key is the hash of the source record.
function lowerParcels({tile,parcels},manifest,updates) {
  const info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file;
  const raw=read(path), {tx,tz,buildings,roads}=decodeChunk(raw);
  const encode=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.ok(raw.equals(encode()) && raw.length===info.bytes);
  const far=manifest.hlod.file, sky=read(far), blocks=decodeHLOD(Uint8Array.from(sky).buffer);
  const packed=()=>Buffer.from(encodeHLOD(blocks));
  assert.ok(packed().equals(sky));
  for(const {index,was,key,h,pts,at,tint} of parcels) {
    const b=buildings[index];
    if(hash(JSON.stringify(b))!==key)
      assert.ok(b.hEst && Math.abs(b.h-h)<.051,'review parcel '+index+' '+hash(JSON.stringify(b)));
    b.h=h;
    b.hEst=1;
    if(pts)b.pts=Float32Array.from(pts.flat());
    // The skyline proxy keeps its place. "at" is the centre of the source outline.
    const proxies=blocks.filter(t=>Math.hypot(t.cx-at[0],t.cz-at[1])<.2 && [was,h].some(v=>Math.abs(v-t.h)<.06));
    assert.ok(proxies.length<=1);
    for(const proxy of proxies) {
      proxy.h=h;
      // Same wall colour as public/data/building-colors.json, dulled by distance.
      if(tint)[proxy.r,proxy.g,proxy.b]=tint;
    }
  }
  updates.set(far,packed());
  const next=encode();
  assert.deepEqual(decodeChunk(next).roads,roads);
  updates.set(path,next);
  info.bytes=next.length;
  info.maxH=Math.round(Math.max(...buildings.map(t=>t.h)));

  const table='data/arch-map/index.json', data=read(table).toString();
  const inst='data/arch-inst/'+tile+'.bin', bytes=read(inst);
  const from=hash(raw),to=hash(next);
  assert.equal(JSON.parse(data).chunks[info.file].chunkSha256,from);
  assert.equal(data.split(from).length,2);
  assert.equal(bytes.toString('hex',16,48),from);
  for(let i=48;i<bytes.length;i+=28)
    assert.ok(!parcels.some(p=>p.index===bytes.readUInt16LE(i+26)),'review facade instance');
  bytes.write(to,16,'hex');
  updates.set(table,Buffer.from(data.replace(from,to)));
  updates.set(inst,bytes);
}

// Remove false peaks of the elevation grid in a forecourt.
// levels: [[x, z, source, level]] in metres at the 10 m nodes.
function regrade(levels,updates) {
  const [[x0,z0]]=levels, file=`chunks/height_${Math.floor(x0/1000)}_${Math.floor(z0/1000)}.bin`;
  const raw=read(file), tile=decodeTerrainTile(raw), heights=tile.heights.slice();
  assert.ok(raw.equals(Buffer.from(encodeTerrainTile(tile))));
  for(const [x,z,source,level] of levels) {
    const u=(x-tile.x0)/tile.cell,v=(z-tile.z0)/tile.cell,i=u+v*tile.n;
    // Keep clear of the shared border and of the 100 m overview nodes.
    assert.ok(u>4&&v>4&&u<tile.n-5&&v<tile.n-5 && (x%100||z%100));
    assert.ok([source,level].some(h=>Math.abs(h-heights[i])<.051),'review ground '+heights[i]);
    heights[i]=level;
  }
  updates.set(file,Buffer.from(encodeTerrainTile({...tile,heights})));
}

export function installSlab(site,asset,coll,shapes,walls) {
  const {id,name,english,x,z,h,r}=site;
  const source=read('chunks/manifest.json').toString(), manifest=JSON.parse(source);
  assert.equal(JSON.stringify(manifest),source,'preserve manifest formatting');
  const fitHeight=updates=>{
    lowerParcels(site,manifest,updates);
    if(site.levels)regrade(site.levels,updates);
    // Map pins: {name, x, z, h, previous?} where previous is the name on record.
    for(const p of site.pins) {
      const row=[Math.round(p.x),Math.round(p.z),Math.round(p.h),p.name];
      const old=manifest.namedBuildings.find(([a,b,,n])=>
        (n===p.name||n===p.previous) && Math.hypot(a-p.x,b-p.z)<40);
      if(old)old.splice(0,old.length,...row);
      else manifest.namedBuildings.push(row);
    }
    updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));
    if(site.oldLabel) {
      const file='data/tower-names.json', text=read(file).toString(), rows=JSON.parse(text);
      assert.equal(JSON.stringify(rows)+'\n',text);
      const kept=rows.filter(v=>!(v[7]===site.oldLabel && Math.hypot(v[0]-x,v[1]-z)<60));
      assert.ok(rows.length-kept.length<=1);
      updates.set(file,Buffer.from(JSON.stringify(kept)+'\n'));
    }
  };
  installRetail({x,z,dem:heightAt(x,z),fitHeight,origin:manifest.origin,addresses:site.pins},{
    id,name,gu:site.gu,h,r,near:1250,pre:330,ev:750,emissiveNight:1.05,walkableRoof:true,
    coll:coll.map(c=>({...c,pts:c.pts.map(p=>p.map(v=>+v.toFixed(2)))})),
  },asset,shapes.map(([cx,y,cz,w,H,d,ry,color])=>
    ['b',fixed(cx),y,fixed(cz),fixed(w),fixed(H),fixed(d),fixed(ry),color]),english,walls);
}
export { centre };
