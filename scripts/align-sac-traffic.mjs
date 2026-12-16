// Rebuild the Banpo-daero / Nambusunhwan-ro surface approaches after the
// general simplifier. Keep the 1 m map codec, directed IDs and junctions.
// The finer interior points and widths come from the rendered road tiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const root = new URL('../public/chunks/',import.meta.url);
const file = new URL('manifest.json',root);
const source = fs.readFileSync(file,'utf8');
const map = JSON.parse(source);
const roads = [18,19].flatMap(z => decodeChunk(fs.readFileSync(new URL('c_6_'+z+'.bin',root))).roads)
  .filter(r=>r.c===1 && (r.flags&2));
const link = (a,b) => Math.hypot(a.at(-2)-b[0],a.at(-1)-b[1]) < .8;
const junctions = new Map();
const changed = [];
for (let id = 12008; id <= 12022; id++) {
  const road = map.mapRoads[id], path = road.slice(2);
  assert.equal(road[0],1);
  assert.equal(map.mapOW[id],'1');
  const matches = [];
  for (const a of roads) {
    if (!link(path.slice(0,2),a.pts)) continue;
    const end = path.slice(-2);
    if (link(a.pts,end)) matches.push([a.w,...a.pts]);
    // The four-way split also sits on the edge between tiles 6,18 and 6,19.
    else for (const b of roads) if (a.w === b.w && link(a.pts,b.pts) && link(b.pts,end))
      matches.push([a.w,...a.pts,...b.pts.slice(2)]);
  }
  assert.equal(matches.length,1,'Check the source geometry for road '+id);
  const [width,...points] = matches[0];
  const target = points.map(Math.round);
  assert.deepEqual(target.slice(0,2),path.slice(0,2));
  assert.deepEqual(target.slice(-2),path.slice(-2));
  for (let i=2;i<target.length-2;i+=2) {
    const cell = Math.round(target[i]/4)+','+Math.round(target[i+1]/4);
    const other = junctions.get(cell);
    assert.ok(other==null || other===id,'Accidental junction '+id+' with '+other);
    junctions.set(cell,id);
  }
  const w = Math.round(width*10)/10;
  if (map.mapW[id]===w && String(target)===String(path)) continue;
  assert.ok(map.mapW[id]==null || map.mapW[id]===w,'Check the new traffic width for '+id);
  map.mapRoads[id] = [road[0],road[1],...target];
  map.mapW[id] = w;
  changed.push(id);
}
map.mapRoads.forEach((road,id)=>{
  if (road[0]>4) return;
  for (let i=2;i<road.length;i+=2) {
    const other = junctions.get(Math.round(road[i]/4)+','+Math.round(road[i+1]/4));
    assert.ok(other==null || other===id,'New branch on '+other+' near road '+id);
  }
});
if (process.argv.includes('--check')) assert.deepEqual(changed,[]);
else if (changed.length) {
  assert.equal(fs.readFileSync(file,'utf8'),source);
  fs.writeFileSync(file,JSON.stringify(map));
}
console.log('Seoul Arts Center, updated',changed.length,'roads');
