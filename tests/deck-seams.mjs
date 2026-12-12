// 노량진 고가 진출입부. 실제 Near 워커가 그린 노면과 차량의 높이 질의를 비교한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, createDeckSampler, initTerrainOverview } from '../src/streamer.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain, mapRoads } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
let msg;
globalThis.self = { postMessage: r => { msg = r; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
assert.equal(msg.type, 'ready');
const loaded = new Map(), coll = new ChunkCollider();
for (let tx=-8; tx<=-6; tx++) for (let tz=10; tz<=11; tz++) {
  const key = tx + ',' + tz;
  self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(msg.type, 'built');
  loaded.set(key, {tx, tz, lod:'near', rs:msg.roadSegs});
  coll.setRoad(key, msg.road);
  coll.setChunk(key, msg.coll);
}
const deck = createDeckSampler(loaded, () => loaded.size);
let n = 0, maxStep = 0, maxError = 0;
for (const [sx, sz, ex, ez] of [[-3590,5608,-3348,5636], [-3228,5616,-2943,5455]]) {
  const path = mapRoads.find(p => p[2]===sx && p[3]===sz && p.at(-2)===ex && p.at(-1)===ez);
  assert.ok(path);
  let prev = Infinity;
  for (let i=2; i+3<path.length; i+=2) {
    const dx = path[i+2]-path[i], dz = path[i+3]-path[i+1], L = Math.hypot(dx,dz);
    const tx = dx/L, tz = dz/L, steps = Math.ceil(L);
    for (let j=0; j<steps; j++) {
      const x = path[i]+dx*j/steps, z = path[i+1]+dz*j/steps;
      const y = deck(x,z,prev,2.8,tx,tz,1.5);
      assert.ok(Number.isFinite(y), 'missing viaduct at '+[x,z]);
      if (Number.isFinite(prev)) maxStep = Math.max(maxStep,Math.abs(y-prev));
      prev = y;
      for (const offset of [-1.875,1.875]) {
        const u = x-tz*offset, v = z+tx*offset;
        maxError = Math.max(maxError, Math.abs(coll.roadAt(u,v,y+2.8,y)-y));
        assert.ok(!coll.push({x:u,z:v},1.7,y+.6), 'blocked lane at '+[u,v]);
        n++;
      }
    }
  }
}
console.log('Noryangjin ramp lanes', {n, maxStep, maxError});
assert.ok(n>=1156 && maxStep<.15 && maxError<.2);

// 같은 평면 좌표를 지나는 두 도로. 청크 격자의 위치가 주행 방향을 대신하면 안 된다.
for (const [tx,tz] of [[0,0],[-8,11],[19,-1]]) {
  const x=tx*500+100, z=tz*500+100;
  const rs=[
    {pts:[[x-10,z],[x+10,z]],w:7.5,ys:[12,12]},
    {pts:[[x,z-10],[x,z+10]],w:7.5,ys:[19,19]}
  ];
  const sample = createDeckSampler(new Map([[1,{tx,tz,lod:'near',rs}]]), () => 1);
  for (const d of [-1,1]) {
    assert.equal(sample(x,z,Infinity,2.8,d,0),12);
    assert.equal(sample(x,z,Infinity,2.8,0,d),19);
  }
  assert.equal(sample(x,z,12),12);
  assert.equal(sample(x,z),19);
  assert.equal(sample(x,z,4),-Infinity);
}
