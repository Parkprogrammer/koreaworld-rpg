// Use the original station approach tiles. Check both loaded directions,
// including the short joint north of the B span and the road underpasses.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Scene, Ray, Vector3 } from 'three';
import { buildHanRiverSystem, setHanRiverData } from '../src/hanriver.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { crossings, tileApproach, approachPier } from '../public/props-ext/han-tracks.js';
import { decodeTerrainTile, decodeChunk } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const dem = new Map(), ends = new Map(), towardGround = new Map();
const pointKey = ([x,z]) => x+','+z;
const data = JSON.parse(readFileSync('public/data/han-river.json'));
const [, ,x0,z0,ux,uz] = data.packed[10];
const station = ([x,z]) => (x-x0)*ux+(z-z0)*uz;
const axis = crossings[10][0], middle = (station(axis[0])+station(axis.at(-1)))/2;
const fromMidspan = p => Math.abs(station(p)-middle);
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
      const key = pointKey(q);
      if (ends.has(key)) assert.deepEqual(q,ends.get(key));
      ends.set(key,q);
      const a = path[i-1];
      if (!a || a[3] !== 1 && q[3] !== 1) continue;
      if (a[3] !== q[3]) changes++;
      worst = Math.max(worst,Math.abs(q[2]-a[2])/Math.hypot(q[0]-a[0],q[1]-a[1]));
      // Trace away from the river until the approach reaches a
      // ground-level tile. Adjacent tiles can store paths in reverse.
      const [near,far] = fromMidspan(a) < fromMidspan(q) ? [a,q] : [q,a];
      const start = pointKey(near);
      if (!towardGround.has(start)) towardGround.set(start,[]);
      towardGround.get(start).push(far);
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
// Checking the two bank anchor heights alone misses a disconnected
// intermediate segment. Trace each independent ramp to its first ground point.
function reachesGround(start) {
  const pending = [start], seen = new Set();
  while (pending.length) {
    const q = pending.pop(), key = pointKey(q);
    if (seen.has(key)) continue;
    seen.add(key);
    if (q[3] === 0) return true;
    pending.push(...(towardGround.get(key) || []));
  }
  return false;
}
let clearance = Infinity;
for (const line of crossings[10]) {
  for (const [x,z,h] of [line[0],line.at(-1)]) {
    assert.deepEqual(ends.get(x+','+z),[x,z,h,1]);
    assert.equal(approachPier(x,z),false);
    assert.ok(reachesGround([x,z,h,1]),'disconnected rail approach at '+[x,z]);
  }
  for (let k = 1; k < line.length; k++) {
    const [x,z,h] = line[k-1], [X,Z,H] = line[k], length = Math.hypot(X-x,Z-z);
    for (let d = 0; d <= length; d += .5) {
      const f = d/length, px = x+(X-x)*f, pz = z+(Z-z)*f;
      const s = station([px,pz]);
      if (s > 99 && s < 1052) continue;
      // Deck underside 1.55 m below track base, road crown 0.115 m above DEM.
      clearance = Math.min(clearance,h+(H-h)*f-1.55-ground(px,pz)-.115);
    }
  }
}
console.log({elevated,joins,worst,clearance});
assert.ok(clearance >= 5);

// Compare the actual rendered pier footprints to the road edges. The
// centreline, pier spacing and vertical datum are game estimates.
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
const rows = new Map(), underside = [], caps = [];
const walls = Array.from({length:23},()=>[]);
let minGap = Infinity;
system.group.updateMatrixWorld(true);
system.group.traverseVisible(o => {
  if (!o.isMesh) return;
  const {position:p,normal:n} = o.geometry.attributes;
  if (!n) return;
  const idx = o.geometry.index;
  for (let i=0; i<idx.count; i+=3) {
    const j = idx.getX(i), ny = n.getY(j);
    if (Math.abs((p.getZ(j)-z0)*ux-(p.getX(j)-x0)*uz)>100) continue;
    if (Math.abs(ny)<.99) {
      if (Math.abs(ny)>.01) continue;
      const s = station([p.getX(j),p.getZ(j)]), row = Math.round((s-145)/40);
      if (walls[row] && Math.abs(s-145-40*row)<2) {
        walls[row].push([0,1,2].map(k=>new Vector3().fromBufferAttribute(p,idx.getX(i+k)).applyMatrix4(o.matrixWorld)));
      }
      continue;
    }
    const face = [0,1,2].map(k=>new Vector3().fromBufferAttribute(p,idx.getX(i+k)).applyMatrix4(o.matrixWorld));
    (ny<0 ? underside : caps).push(face);
  }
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
// A foundation can survive even if its column stops short of the deck.
// At each track centre shoot up from below the beam and down from inside
// the beam. The two front-facing surfaces must meet within 1 cm.
const ray = new Ray(), hit = new Vector3();
function cast(x,z,y,dir,faces) {
  ray.origin.set(x,y,z);
  ray.direction.set(0,dir,0);
  let gap = Infinity;
  for (const [a,b,c] of faces) {
    if (ray.intersectTriangle(a,b,c,true,hit)) gap = Math.min(gap,Math.abs(hit.y-y));
  }
  return y+dir*gap;
}
for (const row of rows.keys()) for (const [track,line] of crossings[10].entries()) {
  const s = 145+40*row, i = line.findIndex(q=>station(q)>=s);
  assert.ok(i>0,'track missing at pier row '+row);
  const a = line[i-1], b = line[i], t = (s-station(a))/(station(b)-station(a));
  const [x,z,y] = a.map((v,k)=>v+(b[k]-v)*t);
  const bottom = cast(x,z,y-2,1,underside), top = cast(x,z,y-1,-1,caps);
  assert.ok(Math.abs(y-1.55-bottom)<.01 && Math.abs(top-bottom)<.01,
    'pier contact at row '+row+' track '+track+' top '+top+' underside '+bottom);
  // End caps alone can pass on a hollow gap. Check each visible side
  // above the waterline, at mid-height and just below the beam.
  const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz);
  for (const h of [system.waterY+.1,(system.waterY+top)/2,top-.1]) {
    for (const [vx,vz,radius] of [[dx,dz,1.1],[-dz,dx,1.4]]) for (const sign of [-1,1]) {
      ray.direction.set(vx*sign/len,0,vz*sign/len);
      ray.origin.set(x,h,z).addScaledVector(ray.direction,-2);
      assert.ok(walls[row].some(([p,q,r])=>ray.intersectTriangle(p,q,r,true,hit)
        && Math.abs(ray.origin.distanceTo(hit)+radius-2)<.01),
        'open pier side at row '+row+' track '+track+' height '+h);
    }
  }
}
system.dispose();
assert.equal(rows.size,23);
for (const [row,corners] of rows) assert.equal(corners.size,6*4,'six pier bases in row '+row);
assert.ok(Number.isFinite(minGap) && minGap>20,'pier clearance at bank roads '+minGap);
console.log('[PASS] Hangang rail, 12 connected approaches, 23 rows of six piers, nearest road edge',minGap.toFixed(2),'m');
