import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { clock, decodeTile, schedule, tileKey, SCHOOL, HOME } from '../public/npc/population-clock.js';
import { populationStream } from '../public/npc/population-stream.js';

function load(k) {
  const raw = gunzipSync(readFileSync(new URL('../public/population-v1/'+k+'.bin',import.meta.url)));
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
}
const meta = JSON.parse(new TextDecoder().decode(load('index')));
const codes = new Uint8Array(load('clock')), sim = clock(codes);
assert.equal(meta.count,400000);
const ids = new Uint32Array(meta.count), households = new Map();
const refs = new Set();
let sample;
for (const k of meta.tiles) {
  const t = decodeTile(load(k));
  for (let i=0; i<t.id.length; i++) {
    const j=t.index[i], id=t.id[i], h=t.household[i];
    assert.ok(id>0 && id<=4000000 && j<ids.length);
    const x=Math.floor(t.x[i]/500), z=Math.floor(t.z[i]/500);
    if (tileKey(x,z)!==k) {
      assert.equal(tileKey(Math.floor(t.dx[i]/500),Math.floor(t.dz[i]/500)),k);
      continue;
    }
    assert.equal(ids[j],0);
    ids[j]=id;
    const family = households.get(h) || {size:t.unit[i]&7,count:0,home:t.home[i]};
    family.count++;
    assert.equal(family.home,t.home[i]);
    households.set(h,family);
    for (const a of [t.mother[i],t.father[i],t.spouse[i]]) if (a) refs.add(a);
    const role = codes[j]>>6;
    assert.equal(role===1,!!t.work[i]);
    assert.equal(role===2,!!t.school[i]);
    if (!sample && role===1) sample={x,z,id,j};
  }
}
const unique = new Set(ids);
assert.equal(unique.size,400000);
assert(!unique.has(0));
for (const r of refs) assert(unique.has(r));
for (const h of households.values()) assert.equal(h.size,h.count);
for (let c=0;c<256;c++) {
  const plan=schedule(c,0,false,false);
  assert.equal(plan.at(-1)[0],96);
  assert(plan.every(([end],i)=>end>(plan[i-1]?.[0]||0)));
  assert(!schedule(c,0,false,true).some(([,a])=>a===SCHOOL));
}
const times=[];
for (let slot=0;slot<96;slot++) {
  const before=performance.now();
  const s=sim.advance({day:1,slot,weekend:false,vacation:false});
  times.push(performance.now()-before);
  assert.equal(s.home+s.work+s.outside+s.transit+s.school,400000);
  if (!slot) assert(sim.state.every(a=>a===HOME));
}
let response;
const stream=populationStream(m=>{response=m;},load);
const {x,z,id,j}=sample;
const slot=schedule(codes[j],1,false,false)[0][0];
const query={tiles:[[x,z]],key:'here',slot,day:1,weekend:false,vacation:false};
await stream(query);
assert(response.rows[x+','+z].some(r=>r.id===id && r.name && r.act==='commute_transit'));
await stream({...query,slot:0});
assert.deepEqual(response.rows,{});
await Promise.all([stream(query),stream({...query,key:'away',tiles:[[10000,10000]]})]);
assert.equal(response.key,'away');
assert.deepEqual(response.rows,{});
times.sort((a,b)=>a-b);
console.log('Population',ids.length,'households',households.size,'median/p95 ms',times[48],times[91]);
