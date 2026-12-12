// Han River Bridge lower roads. OSM way IDs and directions identify the
// five expressway links in this build. Elevations are game estimates.
import { placeStreetlights, POLE_H } from '../src/props/streetlight-placement.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { nodeulOffset, bridgeSurfaceAt, setHanBridgePacked, HAN_BRIDGE_PROFILES, getWorkerBridges } from '../src/han-geo.js';
import { ChunkCollider, initTerrainOverview, pickY } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const ab = name => new Uint8Array(read(name)).buffer;
const m = JSON.parse(read('chunks/manifest.json'));
const river = JSON.parse(read('data/han-river.json'));
setHanBridgePacked(river.packed,river.rail);
const {x1,z1,ux,uz,decks:[upper]} = HAN_BRIDGE_PROFILES[river.bridges.findIndex(b => b[0] === '한강대교')];
const at = (s,l) => ({ x:x1+ux*s-uz*l, z:z1+uz*s+ux*l });
const ov = ab(m.terrain.overview);
initTerrainOverview(m.grid, ov);
let res;
globalThis.self = {postMessage:r => {res=r;}};
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid:m.grid, overview:decodeTerrainOverview(ov),
  hanBridges:getWorkerBridges(), roofPalette:ROOF_PALETTE, tables:WORKER_TABLES,
  structs:ab('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
assert.equal(res.type, 'ready');
const roads = [];
const coll = new ChunkCollider();
for (const [tx,tz] of [[-5,11],[-4,11],[-4,9],[-3,9],[-3,10]]) {
  const key = tx + ',' + tz;
  self.onmessage({data:{type:'build',id:1,key,lod:'near',buffer:ab('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:ab('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(res.type, 'built');
  roads.push(...res.roadSegs.filter(r=>r.c===0));
  coll.setRoad(key,res.road);
  coll.setChunk(key,res.coll);
}
// Each western Olympic-daero seam must join an incoming and an outgoing
// link at the same height, with a drivable grade on both sides of the cut.
let maxGrade = 0;
for (const [x,z] of [[-1990.6,5754.9], [-1996.6,5769.7], [-2003.1,5778.8]]) {
  const ends = [];
  for (const {pts,ys} of roads) {
    if (!ys) continue;
    for (const index of [0,pts.length-1]) {
      if (Math.hypot(pts[index][0]-x,pts[index][1]-z) > .2) continue;
      ends.push({entry:index===0, y:ys[index]});
      for (let i=1; i<pts.length; i++) {
        const [a,b] = pts[i-1], [c,d] = pts[i];
        const grade = Math.abs(ys[i]-ys[i-1])/Math.hypot(c-a,d-b);
        assert.ok(grade <= .06, 'Olympic-daero grade '+grade+' at '+a+','+b);
        maxGrade = Math.max(maxGrade,grade);
      }
    }
  }
  const seam = 'Olympic-daero seam at '+x+','+z;
  assert.equal(ends.length,2,seam);
  assert.notEqual(ends[0].entry,ends[1].entry,seam);
  assert.ok(Math.abs(ends[0].y-ends[1].y)<.02,seam);
}

// The worker retains directions but drops OSM IDs. Use bridge-local station
// and heading to locate the source ways, then sample their actual polylines.
// The southern approaches run obliquely across the bridge axis. Tracking
// that slope keeps the two parallel eastbound carriageways apart.
const sl = ([x,z]) => [(x-x1)*ux+(z-z1)*uz,(z-z1)*ux-(x-x1)*uz];
const segments = [];
for (const r of roads) for (let i=1;i<r.pts.length;i++) {
  const [u,v]=sl(r.pts[i-1]), [m,n]=sl(r.pts[i]);
  if (Math.abs(n-v) > Math.abs(m-u)) segments.push({u,v,m,n,r,i});
}
const specs = [
  [228476234,36,1],[1384129336,48,1],[228476242,63,-1], // Olympic-daero
  [474954574,987,1],[37395723,1006,-1] // Gangbyeonbuk-ro
];
const failures=[];
let total=0, south=Infinity, north=Infinity;
// Drive the center and both flanks, leaving 2.4m to each outer edge.
// Every step uses the previous elevation to avoid switching decks.
for (const [way,station,dir] of specs) for (const side of [0,-1,1]) {
  let prior = null, min = Infinity, worst=0, gaps=0, covered=0, blocks=0, missing=0;
  const samples=[];
  for (let t=-80;t<=80;t++) {
    const l = -12 + dir*t;
    let best, delta=6;
    const axis = station<100 ? station+.075*(l+12) : station+.02*(l+12);
    for (const {u,v,m,n,r,i} of segments) {
      const f=(l-v)/(n-v);
      if (f<0 || f>1 || (n-v)*dir<0) continue;
      const s=u+f*(m-u), d=Math.abs(s-axis);
      if (d>=delta) continue;
      best={s:s+side*(r.w/2-2.4),y:r.ys && r.ys[i-1]+f*(r.ys[i]-r.ys[i-1])};
      delta=d;
    }
    if (!best) { missing++; continue; }
    const p=at(best.s,l), h=heightAt(p.x,p.z), base=prior ?? best.y ?? h+.105;
    const y=coll.roadAt(p.x,p.z,base+3.2,base), deck=bridgeSurfaceAt(p.x,p.z,0);
    if (!Number.isFinite(y)) { gaps++; continue; }
    total++;
    const ceiling = coll.roadCeilAt(p.x,p.z,y,y+10);
    if (deck!=null) {
      covered++;
      min=Math.min(min,deck-upper.t-y,ceiling-y);
      if (ceiling > deck-upper.t+.01) gaps++;
    }
    if (h>y+.1 || ceiling<y+4.5) gaps++;
    if (coll.push({...p},1.7,y+.6)) blocks++;
    const next=pickY(h,y,prior ?? y);
    if (prior!=null) worst=Math.max(worst,Math.abs(next-prior));
    prior=next;
    if (!(t%20)) samples.push([l,best.s,h,y,deck??0].map(a=>a.toFixed(1)).join(','));
  }
  if (station<100) south=Math.min(south,min);
  else north=Math.min(north,min);
  const report={way,side,clearance:+min.toFixed(2),step:+worst.toFixed(2),gaps,covered,blocks,missing};
  if (min<4.5 || worst>.15 || gaps || covered<50 || blocks || missing) failures.push(report);
  if (process.env.BANK_DEBUG) console.log(JSON.stringify(report));
  if(process.env.BANK_DEBUG) console.log('l,s,h,y,deck',samples.join(' '));
}
assert.deepEqual(failures,[]);

// A low camera looking north saw 10 m poles sticking through the deck.
// Isolate the real lower-road fill pass from unrelated pavement exclusions.
const lampsAt = (ways, ground) => placeStreetlights({
  roads:ways, cx:-1473, cz:4997, R:120, maxCount:500, heightAt:ground,
  coverAt:()=>0, isBlocked:()=>false, requireSidewalk:true
});
const lamps = lampsAt(roads,heightAt);
assert.ok(lamps.length > 0, 'nearby expressway lights disappeared');
for (const {x,z,y} of lamps) {
  const top = bridgeSurfaceAt(x,z,0);
  assert.ok(top == null || y >= top || y+POLE_H < top-upper.t, 'pole intersects Han deck at '+x+','+z);
}
// Exercise the regular sidewalk pass with identical plan geometry on three
// levels. Keep lights on an overpass and where the underpass is tall enough.
const across = [{c:1,w:16,pts:[-21,1].map(l=>{const {x,z}=at(992,l);return [x,z];})}];
assert.equal(lampsAt(across,()=>12.4).length,0,'regular poles penetrate deck');
assert.ok(lampsAt(across,()=>24).length>0,'overpass lost lights');
assert.ok(lampsAt(across,()=>6).length>0,'high clearance lost lights');
console.log('[PASS] Han banks: '+total+' lower-road samples, south '+south.toFixed(2)+' m, north '+north.toFixed(2)+' m minimum clearance, 3 western joins, peak grade '+(100*maxGrade).toFixed(2)+'%, '+lamps.length+' clear lamps');

// Stay on the main deck in both directions while crossing the bank roads.
// Carry forward the player's elevation rather than picking the highest surface.
for (const side of [-1,1]) {
  let prior, worst=0, blocks=0, step=0, n=0;
  for (let i=-8;i<=upper.sB-upper.sA+8;i++) {
    const s=side>0 ? upper.sA+i : upper.sB-i;
    const p=at(s,nodeulOffset(s)+side*7);
    const deck=bridgeSurfaceAt(p.x,p.z,0,prior==null ? Infinity : prior+2.8);
    const onDeck=s>=upper.sA && s<=upper.sB;
    if (onDeck) assert.ok(Number.isFinite(deck),'main deck missing at '+s);
    const base=prior ?? heightAt(p.x,p.z);
    const road=coll.roadAt(p.x,p.z,base+2.8,base);
    const next=pickY(heightAt(p.x,p.z),road,base);
    // The ramp feet are embedded in the approach terrain.
    if (onDeck && s>upper.sA+15 && s<upper.sB-15) worst=Math.max(worst,Math.abs(next-deck));
    step=Math.max(step,Math.abs(next-base));
    if (coll.push({...p},1.7,next+.6)) blocks++;
    prior=next;
    n++;
  }
  assert.ok(step<=.2 && worst<=.1 && blocks===0,JSON.stringify({side,n,worst,step,blocks}));
  console.log('Hangang main deck',side,n,'samples, peak step',step.toFixed(2),'m');
}
