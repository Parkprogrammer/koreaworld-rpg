// North channel at Bamseom. Exercise the actual worker, walking sampler
// and rail collision grid together, including the tiles owning the ends.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { paintedCrossings } from '../public/npc/crosswalk.js';
import { roadWorker, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { createDeckSampler, ChunkCollider, triHitY } from '../src/streamer.js';

const { abs, hypot, ceil }=Math;
const b=getWorkerBridges()[7], build=await roadWorker();
const s=(x,z)=>(x-b.x1)*b.ux+(z-b.z1)*b.uz;
const l=(x,z)=>(z-b.z1)*b.ux-(x-b.x1)*b.uz;
const tiles=new Map(), collider=new ChunkCollider(terrainY);
const deck=createDeckSampler(tiles,()=>0), walks=[], faces=[], streets=[], stripes=[0,0], fades=[0,0];
let pillars=0, landings=0, probes=0;
for (const [tx,tz] of [[-9,4],[-9,5],[-10,5],[-10,6]]) {
  const {road,roadSegs:rs}=build(tx,tz,true), key=tx+','+tz;
  tiles.set(key,{tx,tz,lod:'near',rs});
  collider.setRoad(key,road,rs);
  for (const r of rs) if (r.c===7 && r.bridge && r.ys &&
      r.pts.some(([x,z])=>s(x,z)>880 && s(x,z)<1520 && abs(l(x,z))<36)) walks.push(r);
  const {pos,idx,detail,col,norm}=road;
  for (let i=0;i<pos.length;i+=3) {
    const x=pos[i], y=pos[i+1], z=pos[i+2], a=s(x,z), d=l(x,z);
    if (a>959 && a<1091 && abs(d)<14 && y<20 && detail[i/3]<0) pillars++;
    if (detail[i/3]>=10 && y>23.5 && y<23.95 && abs(d)>12 && abs(d)<26 &&
        abs(a-(d<0 ? 1221.65 : 1224.05))<1.7 && abs(d-(d<0 ? -19.94 : 17.16))<5) {
      assert.ok(col[i+1]*24-6<.6,'leave zebra free of generated lane markings');
      fades[+(d>0)]++;
    }
    if (a>1217 && a<1229 && abs(d)>12 && abs(d)<27 && y>22 && abs(col[i]-.78)<.003) {
      assert.ok(abs(a-(d<0 ? 1221.65 : 1224.05))<1.9 && y<24);
      stripes[+(d>0)]++;
    }
  }
  // Only collect upper faces near the two zebra crossings. A valid
  // collision height by itself can conceal a missing piece of floor.
  for(let i=0;i<idx.length;i+=3) {
    const a=3*idx[i];
    if (tz===4 && norm[a+1]>.45 && pos[a+1]<15 && abs(s(pos[a],pos[a+2])-1501)<32)
      streets.push([pos,a,3*idx[i+1],3*idx[i+2],detail[idx[i]]]);
    if (norm[a+1]>.45 && pos[a+1]>21 && abs(s(pos[a],pos[a+2])-1223)<12)
      faces.push([pos,a,3*idx[i+1],3*idx[i+2]]);
  }
}
assert.ok(fades.every(n=>n>=2),'ramp edge rows on each arm');
assert.equal(pillars,0,'clear channel between the springings');
assert.deepEqual(stripes,[6*4,7*4],'B3238C800446 and B3238C800447 on the ramps');
assert.equal(walks.filter(w=>w.w===3.08).length,2);
for(const {pts,ys,w} of walks) {
  const [x,z]=pts.at(-1);
  if (s(x,z)>1480 && ys.at(-1)<15) {
    // A path can pass all deck probes and still land on a live lane.
    // Include the kerb or footway below each last tread.
    const h=ys.at(-1);
    assert.ok(abs(h-terrainY(x,z))<.3);
    assert.ok(streets.some(([p,a,b,c,d])=>d>=0 && d<2 &&
      abs(triHitY(p,a,b,c,x,z)-h)<.14),'landing meets pavement');
    landings++;
  }
  for(let j=1;j<pts.length;j++) {
    const [x,z]=pts[j-1], dx=pts[j][0]-x, dz=pts[j][1]-z, len=hypot(dx,dz);
    const n=ceil(len/(w===2.6 ? 2 : .17));
    for(let i=0;i<=n;i++) for(const off of [-.49,0,.49]) {
      const u=x+dx*i/n-dz*off/len, v=z+dz*i/n+dx*off/len;
      const y=ys[j-1]+i/n*(ys[j]-ys[j-1]);
      assert.ok(abs(deck(u,v,y,1.6)-y)<.22,'walkway height at '+[u,v]);
      assert.ok(!collider.push({x:u,z:v,y},.38,y+.12,y),'blocked by a rail at '+[u,v]);
      if(y<18 && s(u,v)>1480) {
        assert.ok(!streets.some(([p,a,b,c,d])=>(d>=9.5 || d===2) &&
          triHitY(p,a,b,c,u,v)>y-4.9),'stair fouls traffic at '+[u,v]);
      }
      if(w===3.08) {
        assert.ok(faces.some(([p,a,b,c])=>abs(triHitY(p,a,b,c,u,v)-y)<.2),'gap beside the ramp');
        const g=terrainY(u,v);
        assert.ok(deck(u,v,g,1.6)<y-3,'lower path jumped to the ramp');
      }
      probes++;
    }
  }
}
assert.equal(landings,3);

// B3239C702052/053 and 060/061 are separate stripes on each side.
// Read the faces pedestrians actually use, including a grade-separated
// overlap at the edge of the west deck. Neither raised road gets a bar.
const fetchFile=globalThis.fetch;
let data;
try {
  globalThis.fetch=async url=>new Response(fs.readFileSync(new URL(url)));
  data=await hdChunk({tx:-9,tz:4});
} finally { globalThis.fetch=fetchFile; }
const {road,roads}=build(-9,4,true,data);
const bars=paintedCrossings(road);
let result;
do result=bars.next(); while(!result.done);
const near=result.value.filter(({x,z})=>s(x,z)>1485 && s(x,z)<1533 && abs(l(x,z))<22);
assert.equal(near.length,4,'only the four ground bands, no estimates beside the stairs');
for(const [a,d] of [[1519.2,-16.8],[1516,-16.8],[1526.1,13.4],[1529.3,13.4]]) {
  const match=near.filter(({x,z})=>abs(s(x,z)-a)<.6 && abs(l(x,z)-d)<.6);
  assert.equal(match.length,1,'ground crossing at '+[a,d]);
}
for(const i of [9,16,18,74,80,81,82,83,89]){
  assert.equal(roads[i].flags,2);
  assert.equal(roads[i].w,5,'one lane beside the bridge');
}

for (const [a,d,y] of [[1000,-13.9,24],[1000,11.9,24],[1380,-15.45,22.7],[1380,9.65,22.7]]) {
  const x=b.x1+b.ux*a-b.uz*d, z=b.z1+b.uz*a+b.ux*d;
  assert.ok(abs(deck(x,z,y)-y)<.25,'north-bank connection');
}
// The 50 m survey starts at z=2350. Check the whole inner verge
// against the unmodified 10 m terrain edge and the first two metres.
for(let x=-4199;x<=-4185;x++)for(const z of [2350,2351]){
  const y=terrainY(x,z);
  assert.ok(y>11 && y<13 && abs(terrainY(x,z+1)-y)<.101,'high seam under the viaduct '+[x,z]);
}
// A height jump can also move sideways or to the other end of the
// island. Include all four neighbours, even outside the fitted area.
for(let z=2351;z<=2406;z++)for(let x=-4230;x<=-4182;x++){
  const a=s(x,z), d=l(x,z);
  if(a-.76*d<1452 || a>1515 || d< -9 || d>8)continue;
  const y=terrainY(x,z);
  for(const h of [terrainY(x-1,z),terrainY(x+1,z),terrainY(x,z-1),terrainY(x,z+1)])
    assert.ok(abs(h-y)<.101,'steep ground beside the turn '+[x,z]);
}
const [x,z]=walks[0].pts[0];
for(const k of tiles.keys()) collider.setRoad(k,null);
tiles.clear();
assert.equal(deck(x,z),-Infinity);
console.log('Seogang walk',probes,'samples,',landings,'landings');
