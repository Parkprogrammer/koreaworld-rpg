import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeChunk,decodeTerrainOverview,ROOF_PALETTE} from '../src/chunk-format.js';
import {WORKER_TABLES} from '../src/worker-tables.js';
const read=name=>Uint8Array.from(fs.readFileSync('public/chunks/'+name)).buffer;
const man=JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
let last;
globalThis.self={location:{href:new URL('../src/chunk-worker.js',import.meta.url).href},postMessage:m=>last=m};
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:man.grid,overview:decodeTerrainOverview(read('terrain_overview.bin')),roofPalette:ROOF_PALETTE,tables:WORKER_TABLES}});
for(const tz of [7,8]) {
  const key='-9_'+tz;
  await self.onmessage({data:{type:'build',id:1,key,lod:'near',buffer:read('c_'+key+'.bin'),demBuf:read('height_-5_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(last.type,'built',last.message);
  if(tz===7){
    const chunk=decodeChunk(read('c_'+key+'.bin'));
    const stage=chunk.buildings.findIndex(({pts:p})=>p.length===88 && Math.abs(p[0]+4402.2)<.1 && Math.abs(p[1]-3799.1)<.1);
    assert(stage>=0 && last.archVeto.includes(stage),'duplicate building at water stage');
  }
  const {pos,col,idx}=last.road;
  const expected=tz===7?[[.75,.69,.58]]:[[.59,.29,.24],[.92,.89,.77],[.96,.73,.32]];
  for(const rgb of expected) {
    const values=rgb.map(c=>c**2.2);
    let count=0;
    for(let i=0;i<col.length;i+=3) {
      if(values.every((v,j)=>Math.abs(col[i+j]-v)<1e-5)) count++;
    }
    assert(count>20,'missing path finish '+rgb+' on '+key);
  }
  assert(pos.every(Number.isFinite) && idx.every(i=>i<pos.length/3));
  const start=tz===7?-4562:-4314,end=tz===7?-4250:-4006;
  const ways=last.roadSegs.filter(r=>r.c===7 && Math.abs(r.pts[0][0]-start)<2 && Math.abs(r.pts.at(-1)[0]-end)<2);
  assert.equal(ways.length,1);
  assert(Math.abs(ways[0].w-2.6)<.001);
  console.log('[PASS] Yeouido path',key);
}

// The terminal pontoon meshes replace five distinct building footprints.
const harbour=decodeChunk(read('c_-7_9.bin'));
await self.onmessage({data:{type:'build',id:2,key:'-7_9',lod:'near',
  buffer:read('c_-7_9.bin'),demBuf:read('height_-4_4.bin')}});
assert.equal(last.type,'built',last.message);
for(const [x,z] of [[-3488.6,4536.3],[-3420.6,4604.3],[-3429.1,4618.7],[-3454.4,4592.4],[-3423.9,4625.1]]){
  const id=harbour.buildings.findIndex(({pts:p})=>Math.hypot(p[0]-x,p[1]-z)<.1);
  assert(id>=0 && last.archVeto.includes(id),'duplicate terminal building '+id);
}
console.log('[PASS] Yeouido cruise terminals');

const marina=decodeChunk(read('c_-12_7.bin'));
await self.onmessage({data:{type:'build',id:3,key:'-12_7',lod:'near',
  buffer:read('c_-12_7.bin'),demBuf:read('height_-6_3.bin')}});
const marinaId=marina.buildings.findIndex(({pts:p})=>Math.hypot(p[0]+5863.3,p[1]-3529.8)<.1);
assert(marinaId>=0 && last.archVeto.includes(marinaId),'duplicate Seoul Marina');
