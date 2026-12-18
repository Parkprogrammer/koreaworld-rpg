// Replay the regional bridge approaches most exposed to the old 22 m
// tile-edge heuristic. Use the offline atlas, roads, DEM and real worker.
// node scripts/audit-regional-approaches.mjs [--limit=100] [--all]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {regionalChunks} from './lib/paint-regions.mjs';
import {encodeChunk,decodeTerrainTile,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {sampleTri,chunkTerrainOffsets} from '../src/streamer.js';
import {createKoreaStreamer,roadReach} from '../src/korea-stream.js';
import {ROAD_Y,WORKER_TABLES} from '../src/worker-tables.js';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {paintChunk} from '../public/traffic-ext/hd-roads.js';

const limit=Number(process.argv.find(s=>s.startsWith('--limit='))?.slice(8) || Infinity);
const all=process.argv.includes('--all');
const url=p=>new URL('../public/'+p,import.meta.url);
const read=p=>new Uint8Array(fs.readFileSync(url(p))).buffer;
const manifest=JSON.parse(fs.readFileSync(url('chunks/manifest.json')));
const overview=decodeTerrainOverview(read(manifest.terrain.overview));
globalThis.fetch=async u=>{
  const f=u instanceof URL ? u : url(String(u).replace(/^\.?\//,''));
  return f.protocol==='file:' && fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null,{status:404});
};
let msg;
globalThis.self={postMessage:v=>msg=v};
globalThis.postMessage=self.postMessage;
const kr=createKoreaStreamer({scene:null,manifest,assetUrl:p=>p});
await kr.readyP;
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,overview,hanBridges:[],
  roofPalette:ROOF_PALETTE,structs:read('data/road-structures.bin'),sm:url('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
const cache=new Map();
async function terrain(x,z) {
  const key=x+','+z;
  if(!cache.has(key)) {
    const data=await kr.buildTerrain(x,z);
    cache.set(key,{data,t:decodeTerrainTile(data,1)});
    if(cache.size>128)cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
}
const stats={tiles:0,contacts:0,beforeOver25cm:0,afterOver25cm:0,maxBefore:0,maxAfter:0,examples:[]};
for await(const ch of regionalChunks()) {
  const {tx,tz,roads}=ch;
  if(!roads.some(r=>r.flags&1 && r.c<=4 && r.w>=5))continue;
  const paint=await paintChunk(ch);
  if(!paint)continue;
  const checks=[];
  for(const r of roads)if(r.flags===1 && r.c<=4 && r.w>=5) {
    const record=paint.get(paintKey(r.c,r.w,r.flags,r.pts));
    if(!record)continue;
    for(const end of [0,1])if(record[end+1]===1) {
      const k=end?r.pts.length-2:0,x=r.pts[k],z=r.pts[k+1];
      if(!all && Math.max(Math.abs(x-500*tx-250),Math.abs(z-500*tz-250))<=228)continue;
      checks.push({x,z,c:r.c,w:r.w,end});
    }
  }
  if(!checks.length)continue;
  const terrainTiles=[];
  for(const [dx,dz] of chunkTerrainOffsets(tx,tz,roadReach(tx,tz,roads)))
    terrainTiles.push(await terrain((tx>>1)+dx,(tz>>1)+dz));
  const [demBuf,...extraDemBufs]=terrainTiles.map(t=>t.data);
  const buffer=encodeChunk(tx,tz,[],roads);
  function run(hd) {
    self.onmessage({data:{type:'build',lod:'near',buffer,demBuf,extraDemBufs,hd}});
    assert.equal(msg.type,'built',msg.message);
    return msg.roadSegs;
  }
  const before=run(null),after=run({paint});
  assert.equal(before.length,after.length);
  for(const {x,z,c,w,end} of checks) {
    const tile=terrainTiles.map(r=>r.t).find(t=>t.tx===Math.floor(x/1000) && t.tz===Math.floor(z/1000));
    assert.ok(tile,'Missing terrain owner at '+[tx,tz,x,z]);
    const ground=sampleTri(tile.heights,tile.n||tile.nx,tile.n||tile.nz,tile.x0,tile.z0,tile.cell,x,z,tile.cover);
    const gap=paths=>{
      const road=paths.find(r=>r.bridge && r.c===c && r.w===w &&
        r.pts.at(-end)[0]===x && r.pts.at(-end)[1]===z);
      assert.ok(road,'Missing bridge '+[tx,tz,x,z]);
      // Short level crossings use the ground ribbon directly.
      return road.ys ? Math.abs(road.ys.at(-end)-ground-ROAD_Y[c]) : 0;
    };
    const a=gap(before),b=gap(after);
    assert.ok(Number.isFinite(a+b));
    if(a>.25)stats.beforeOver25cm++;
    if(b>.25)stats.afterOver25cm++;
    stats.maxBefore=Math.max(stats.maxBefore,a);
    stats.maxAfter=Math.max(stats.maxAfter,b);
    if(a>1 && stats.examples.length<5)stats.examples.push({tx,tz,x,z,before:a,after:b});
    stats.contacts++;
  }
  stats.tiles++;
  if(stats.tiles%500===0)console.error(stats.tiles,stats.contacts,stats.afterOver25cm);
  if(stats.tiles>=limit)break;
}
console.log(JSON.stringify(stats));
assert.ok(stats.contacts>0);
assert.equal(stats.afterOver25cm,0);
