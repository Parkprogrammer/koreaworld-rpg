// Use the original station approach tiles. Check both loaded directions,
// including the short joint north of the B span and the road underpasses.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Scene } from 'three';
import { buildHanRiverSystem, setHanRiverData } from '../src/hanriver.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { crossings, tileApproach, approachPier } from '../public/props-ext/han-tracks.js';
import { decodeTerrainTile, decodeChunk } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const dem = new Map(), ends = new Map();
function ground(x,z) {
  const key = Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if (!dem.has(key)) {
    const b = readFileSync('public/chunks/height_'+key+'.bin');
    dem.set(key,decodeTerrainTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)));
  }
  const t = dem.get(key);
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
let elevated = 0, worst = 0, joins = 0;
for (const id of ['-1_1','-1_0']) {
  const rows = JSON.parse(readFileSync('public/rail/s_'+id+'.json')).t;
  for (const [cls, raw] of Object.values(rows).flat()) {
    if (cls !== 0) continue;
    let x = 0, z = 0, h = 0;
    const points = [];
    for (let k = 0; k < raw.length; k += 3) {
      x += raw[k]; z += raw[k+1]; h += raw[k+2];
      points.push([x/10,z/10,(h >> 2)/10,h & 3]);
    }
    const path = tileApproach(0,points);
    if (!path.approach) continue;
    let changes = 0;
    for (const [i,q] of path.entries()) {
      const key = q[0]+','+q[1];
      if (ends.has(key)) assert.deepEqual(q,ends.get(key));
      ends.set(key,q);
      const a = path[i-1];
      if (!a || a[3] !== 1 && q[3] !== 1) continue;
      if (a[3] !== q[3]) changes++;
      worst = Math.max(worst,Math.abs(q[2]-a[2])/Math.hypot(q[0]-a[0],q[1]-a[1]));
      elevated++;
    }
    assert.ok(changes <= 1, 'no repeated rise and dip within an approach');
    joins += changes;
  }
}
assert.ok(joins >= 12 && worst < .07, 'bounded grade from both ends to terrain');
for (const p of tileApproach(0,[[-1853.3,4714.7,16.5,0],[-1860.8,4723.8,15.2,0]])) {
  assert.equal(p[3],1);
  assert.deepEqual(p,ends.get(p[0]+','+p[1]));
}
let clearance = Infinity;
for (const line of crossings[10]) {
  for (const [x,z,h] of [line[0],line.at(-1)]) {
    assert.deepEqual(ends.get(x+','+z),[x,z,h,1]);
    assert.equal(approachPier(x,z),false);
  }
  for (let k = 1; k < line.length; k++) {
    const [x,z,h] = line[k-1], [X,Z,H] = line[k], length = Math.hypot(X-x,Z-z);
    for (let d = 0; d <= length; d += .5) {
      const f = d/length, px = x+(X-x)*f, pz = z+(Z-z)*f;
      const station = (px+2638.2)*.66036 - (pz-5584.4)*.75095;
      if (station > 99 && station < 1052) continue;
      // Deck underside 1.55 m below track base, road crown 0.115 m above DEM.
      clearance = Math.min(clearance,h+(H-h)*f-1.55-ground(px,pz)-.115);
    }
  }
}
console.log({elevated,joins,worst,clearance});
assert.ok(clearance >= 5);

// Compare the actual rendered pier footprints to the road edges. The
// centreline, pier spacing and vertical datum are game estimates.
const data = JSON.parse(readFileSync('public/data/han-river.json'));
setHanRiverData(data);
const system = buildHanRiverSystem(new Scene(), SEOUL_ORIGIN);
system.update(0,null,'night',true);
const banks = [];
for (let tx=-6; tx<=-4; tx++) for (let tz=9; tz<=11; tz++) {
  const file = 'public/chunks/c_'+tx+'_'+tz+'.bin';
  if (!existsSync(file)) continue;
  const { roads } = decodeChunk(new Uint8Array(readFileSync(file)).buffer);
  for (const {pts:p,c,w} of roads) if (c<=3) {
    for (let i=2; i<p.length; i+=2) banks.push([p[i-2],p[i-1],p[i],p[i+1],w/2]);
  }
}
const [, ,x0,z0,ux,uz] = data.packed[10];
const rows = new Map();
let minGap = Infinity;
system.group.traverseVisible(o => {
  if (!o.isMesh) return;
  const {position:p,normal:n} = o.geometry.attributes;
  if (!n) return;
  for (let i=0;i<p.count;i++) {
    // Downward-facing foundation caps, 3 m below the water.
    if (n.getY(i)>-.99 || Math.abs(p.getY(i)-(system.waterY-3))>.01) continue;
    const x = p.getX(i), z = p.getZ(i);
    const s = (x-x0)*ux+(z-z0)*uz, lateral = (z-z0)*ux-(x-x0)*uz;
    if (Math.abs(lateral)>100 || s< -50 || s>1150) continue;
    const row = Math.round((s-145)/40);
    assert.ok(row>=0 && row<23 && Math.abs(s-145-40*row)<1.3,'misaligned pier '+[x,z]);
    if (!rows.has(row)) rows.set(row,new Set());
    rows.get(row).add(x+','+z);
    for (const [a,b,A,B,half] of banks) {
      const dx = A-a, dz = B-b;
      const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
      minGap = Math.min(minGap,Math.hypot(x-a-t*dx,z-b-t*dz)-half);
    }
  }
});
system.dispose();
assert.equal(rows.size,23);
for (const [row,corners] of rows) assert.equal(corners.size,6*4,'six pier bases in row '+row);
assert.ok(Number.isFinite(minGap) && minGap>20,'pier clearance at bank roads '+minGap);
console.log('[PASS] Hangang rail, 23 rows of six piers, nearest road edge',minGap.toFixed(2),'m');
