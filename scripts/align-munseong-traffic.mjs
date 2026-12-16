#!/usr/bin/env node
// After snap-map-roads.mjs. Restore only the missing one-way paths on
// Munseong-ro. Leave the existing indices and the near meshes in place.
// Widths are traffic envelopes. Paired roads share some of their pavement.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { roadSig, busLaneRoads } from './lib/map-road-data.mjs';
import { paintKey } from '../public/traffic-ext/paint-key.js';

const root = new URL('../public/', import.meta.url);
const files = ['chunks/manifest','data/road-lanes','data/speed-limits','data/bus-lane-roads']
  .map(name => new URL(name+'.json',root));
const raw = files.map(path => readFileSync(path,'utf8'));
const [map,lanes,speed,bus] = raw.map(s => JSON.parse(s));
const roads = map.mapRoads;
const base = 14557;
const append = [
  [9,-5664,9874,-5534,9853],        // c_-12_19[41] east
  [8.5,-5534,9853,-5521,9850],      // c_-12_19[90] through the junction
  [8.3,-5521,9850,-5433,9837],      // c_-11_19[17] east
  // Keep the short bend on the westbound through road. An extra node here
  // would attach a second stop to a single signal and split the kerb probe.
  [7.8,-5667,9870,-5676,9872,-5934,9912], // c_-12_19[25] west
];
const pending = roads.length === base;
assert.equal(map.worldId,'seoul-world');
assert.ok(pending || roads.length >= base+append.length,'Review changed Munseong-ro map');
assert.equal(map.mapOW.length,roads.length);
const oldSig = roadSig(roads);
for (const j of [lanes,speed,bus]) {
  assert.equal(j.sig,oldSig,'Rebuild stale road metadata before aligning Munseong-ro');
  assert.equal(j.v.length,roads.length*(j===lanes ? 2 : 1));
  if (j!==lanes) assert.equal(j.n,roads.length);
}
assert.equal(speed.s.length,roads.length);
// The regular sparse signature can miss a changed endpoint or a width.
// Recheck the preceding Banpo and Seoul Arts Center corrections and the
// Munseong-ro approach before carrying per-index data into a longer map.
// The last field is forward/backward lane counts, speed code, speed source,
// bus-lane kind, in that order. Never copy these over a new OSM match.
if (pending) assert.equal(oldSig,'1qxq8h3:14557','Review the input map before appending traffic');
if (pending || oldSig==='j0qq9h:14561') {
  for (const [i,key,values] of [
    [11794,1248931976,'406o0'], [11795,71148470,'406o0'], [11815,1609013779,'404e0'],
    [12011,3974194973,'005e0'], [12012,486945452,'006o0'], [12013,2541596343,'005e0'],
    [12015,473435039,'006o0'], [12017,1136700090,'006o0'], [12019,4131921848,'005e0'],
    [12020,3614883002,'005e0'], [10895,pending ? 1257528291 : 3250651063,'005e0'],
  ]) {
    const [c,w,...pts] = roads[i];
    assert.equal(paintKey(c,map.mapW[i]??w,+map.mapOW[i],pts),key,'Review road '+i);
    assert.equal(lanes.v.slice(2*i,2*i+2)+speed.v[i]+speed.s[i]+bus.v[i],values,'Review metadata '+i);
  }
}
for (const [tx,keys] of [
  [-12, [1336936468,2979103663,952757524,3865095537,187263269,3229269284,2670964380]],
  [-11, [1273766609,4278639163]],
]) {
  const chunk = decodeChunk(readFileSync(new URL('chunks/'+map.chunks[tx+',19'].file,root)));
  const ids = chunk.roads.map(r=>paintKey(r.c,r.w,r.flags,r.pts));
  for (const key of keys) assert.ok(ids.includes(key),'Review changed pavement '+key);
}
const check = (i,w,...p) => {
  assert.deepEqual(roads[i],[2,14,...p],'Review changed road '+i);
  assert.equal(map.mapOW[i],'1','Review direction '+i);
  assert.equal(map.mapW[i],w,'Review width '+i);
};
check(9392,9,-5934,9912,-6074,9933);
check(9393,9,-5931,9917,-5675,9876);
check(10888,9,-5535,9848,-5667,9870);
check(10889,9,-5675,9876,-5664,9874);
check(10894,7.6,-5432,9837,-5323,9819);
check(10897,8.7,-5523,9847,-5535,9848);
check(10898,undefined,-5521,9850,-5523,9847);
check(10896,pending ? undefined : 11,-5544,9794,-5535,9848);
check(10899,pending ? undefined : 11,-5534,9853,-5520,9898);
if (pending) {
  check(10895,8.5,-5432,9834,-5523,9847);
  // A newer export might already include the missing carriageway.
  for (const [,x,z,X,Z] of append)
    assert.ok(!roads.some(r=>Math.hypot(r[2]-x,r[3]-z)<3 && Math.hypot(r[4]-X,r[5]-Z)<3),
      'Review a possible duplicate approach '+[x,z]);
  // The original integer endpoints make the two paths just 3.1 m apart,
  // below the 4 m pairing threshold. Keep the graph node and use the
  // north side for the westbound path. Bound the pre-streaming outer lane.
  roads[10895] = [2,14,-5433,9832,-5523,9847];
  map.mapW[10895] = 7.5;
  map.mapW[10896] = map.mapW[10899] = 11;
  for (const [w,...pts] of append) {
    map.mapW[roads.length] = w;
    map.mapOW += '1';
    roads.push([2,14,...pts]);
  }
  // Keep unknown OSM counts unknown. Use the existing speed builder's
  // unmatched-road estimates. Only the western path meets the school
  // threshold (17 of 27 samples). Check OA-22396 with
  // node scripts/build-bus-lane-roads.mjs --check after this pass.
  lanes.v += '00'.repeat(append.length);
  speed.v += '5553';
  speed.s += 'eeee';
  const bytes = readFileSync(new URL('../data/roads/seoul-bus-lanes-oa22396.bin',root));
  Object.assign(bus,busLaneRoads(roads,bytes));
  speed.n = roads.length;
  speed.sig = lanes.sig = bus.sig;
  assert.equal(lanes.sig,'j0qq9h:14561');
}
check(10895,7.5,-5433,9832,-5523,9847);
append.forEach((r,i)=>check(base+i,...r));
if (process.argv.includes('--check')) {
  assert.ok(!pending,'Run node scripts/align-munseong-traffic.mjs');
} else if (pending) {
  files.forEach((p,i)=>assert.equal(readFileSync(p,'utf8'),raw[i],'Input changed during alignment'));
  [map,lanes,speed,bus].forEach((j,i)=>writeFileSync(files[i],JSON.stringify(j)+(raw[i].endsWith('\n')?'\n':'')));
}
console.log('Munseong-ro',pending ? 'aligned' : 'current',lanes.sig);
