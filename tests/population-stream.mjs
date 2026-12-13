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
const bytes = new Uint8Array(load('clock')), sim = clock(bytes);
const codes = bytes.subarray(0, meta.count), familyDay = bytes.subarray(meta.count);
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
    const family = households.get(h) || {size:t.unit[i]&7,count:0,home:t.home[i],code:familyDay[j]};
    family.count++;
    assert.equal(family.code,familyDay[j]);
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
  if (!slot) assert(codes.every((_,i)=>sim.stateAt(i)===HOME));
}
for (const weekend of [false,true]) {
  const day=12, slot=50, vacation=false;
  const expected = Array.from({length:256},(_,c)=>schedule(c,day,weekend,vacation).find(([end])=>end>slot)[1]);
  const stats = sim.advance({day,slot,weekend,vacation});
  let atHome=0;
  for (const [i,c] of (weekend?familyDay:codes).entries()) {
    assert.equal(sim.stateAt(i),expected[c]);
    if (expected[c]===HOME) atHome++;
  }
  assert.equal(stats.home,atHome);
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

// A slot can have a high original index even if all earlier sidewalk placements failed.
const {create} = await import('../public/npc/npc-sim.js');
const raw = readFileSync(new URL('../public/data/citizens/capacity.bin',import.meta.url));
const prev = globalThis.Worker;
const requests = [];
let worker;
globalThis.Worker = class {
  constructor() { worker=this; }
  postMessage(m) { requests.push(m); }
  terminate() {}
};
try {
  const game=create(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),{econ:false,nationsim:false});
  game.prep([[x,z]],12,false);
  assert.equal(requests.length,1);
  const {key}=requests[0];
  const r={id,age:32,female:false,job:'worker',household:7,home:1,work:4,members:1,name:'A',
    anchors:{home:{label:'A B'},work:{label:'C'}},plan:[],act:'lunch_local'};
  worker.onmessage({data:{t:'census',key:'stale',rows:{}}});
  assert.equal(game.gen,0);
  worker.onmessage({data:{t:'census',key,stats:{total:400000},rows:{[x+','+z]:[r,{...r,id:id+1}]}}});
  const used=new Set([id]);
  const walker = game.who(x,z,80,12,false,[],used);
  assert.equal(walker.npc.npc_id,id+1);
  assert(game.retainWalker({_cid:'cr:'+x+','+z+':80',npc:walker.npc}));
  assert(!game.retainWalker({_cid:'cr:999,999:1',npc:walker.npc}));
  assert.equal(game.who(x,z,70,12,false,[],used),null);
  game.dispose();
} finally {
  if (prev) globalThis.Worker=prev;
  else delete globalThis.Worker;
}
