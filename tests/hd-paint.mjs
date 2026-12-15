import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';
import { encodeChunk, encodeTerrainTile, RFLAG_ONEWAY, RFLAG_CURBBUS } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';

// Run the actual worker, with a known sloping ribbon and one estimated crosswalk.
let msg, transfers;
globalThis.self = { postMessage: (m, t) => { msg = m; transfers = t; } };
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0:0, z0:0, nx:2, nz:2, cell:500 }, tables: WORKER_TABLES } });
function build(offset=0, hd=null, c=2, w=14, flags=0) {
  const tx = offset/500, x=100+offset;
  const road = { c, w, flags, pts:[x,40,x,180] };
  const heights = Float32Array.from({length:105*105}, (_,i) => 4 + .15*(i%105) + .42*Math.floor(i/105));
  const demBuf = encodeTerrainTile({ tx:tx/2, tz:0, heights, cover:new Uint8Array(heights.length) });
  self.onmessage({ data:{type:'build', lod:'near', buffer:encodeChunk(tx,0,[],[road]), demBuf,
    hd,xw:Float32Array.of(x,80,0,1,7,2)} });
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
function collider(mesh,offset=0) {
  const coll=new ChunkCollider();
  coll.setRoad(offset/500+',0',mesh);
  return coll;
}
for (const offset of [0,180000]) {
  const x=offset+100, road=build(offset), before=collider(road,offset), n=road.detail.length;
  assert.ok(Number.isFinite(before.sidewalkAt(x,81,2)));
  const stats = applyHdPaint(road, {
    stops:[[x+1,90,x+6,90],[x+1,90,x+6,90],[x,98,x,100]],
    crossings:[[x,86,0,1,7,2],[x,150,0,-1,7,2],[x+40,90,0,1,7,2]],
    bumps:[[x-3,100,0,1,2.7,1.5]],
    lanes:[[x,110,x,130,501,111],[x+3,110,x+3,130,503,212],[x,155,x+8,155,501,111]],
  });
  assert.deepEqual(stats,{ stops:1, crossings:2, bumps:1, lanes:2, replaced:1 });
  const after=collider(road,offset);
  assert.equal(after.sidewalkAt(x,81,2),-Infinity,'retired estimated crossing');
  for (let u=-6.8;u<=6.8;u+=.2) for (const z of [84.1,86,87.9,150]) {
    assert.ok(Number.isFinite(after.sidewalkAt(x+u,z,2)),'continuous measured crossing');
    assert.equal(after.sidewalkAt(x+u,z,1),-Infinity);
  }
  for (const [u,z] of [[3,90],[-3,100],[0,120],[3,120]]) {
    assert.equal(after.sidewalkAt(x+u,z,2),-Infinity,'non-crossing paint is not a pedestrian path');
  }
  assert.ok(road.detail.includes(4) && road.detail.includes(5));
  assert.ok(road.col.some((v,i)=>i%3===2 && v===6),'both fallback stripe masks on same asphalt');
  for (const [key,width] of Object.entries({pos:3,norm:3,col:3,uv:2,detail:1})) {
    assert.equal(road[key].length,road.detail.length*width);
    assert.ok(road[key] instanceof Float32Array && road[key].every(Number.isFinite));
  }
  assert.ok(road.idx instanceof Uint32Array && road.idx.every(i=>i<road.detail.length));
  for (let i=n;i<road.detail.length;i++) {
    const y=before.roadAt(road.pos[i*3],road.pos[i*3+2],road.pos[i*3+1]); // ignore curb top
    assert.ok(Math.abs(road.pos[i*3+1]-y-.022)<.003,'paint follows road height '+[i,road.pos.slice(i*3,i*3+3),y]);
  }
  for (let i=0;i<road.idx.length;i+=3) if (road.idx[i]>=n) {
    const a=3*road.idx[i], b=3*road.idx[i+1], c=3*road.idx[i+2], p=road.pos;
    const ny=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);
    assert.ok(ny>0,'front face points up');
  }
}
// Sample the same vertex bits and barycentric weights as the road shader.
// One white survey stripe used to erase others across a shared ribbon row.
function checkDividers(width, lanes, samples, flags=0, baked=0) {
  const road=build(0,null,2,width,flags);
  if (baked) for (let i=0;i<road.detail.length;i++) if (road.detail[i]>=10)
    road.detail[i]=Math.floor(road.detail[i])+baked/32;
  assert.equal(applyHdPaint(road,{lanes}).lanes,lanes.length);
  const geom=new BufferGeometry();
  geom.setAttribute('position',new BufferAttribute(road.pos,3));
  geom.setIndex(new BufferAttribute(road.idx.filter(i=>road.detail[i]>=10),1));
  const mesh=new Mesh(geom), ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for (const [x,z,bit,replaced] of samples) {
    ray.ray.origin.set(x,100,z);
    const {face:{a,b,c},barycoord:w}=ray.intersectObject(mesh)[0];
    const active=i=>(road.col[3*i+2]&bit) ? 1 : 0;
    const value=w.x*active(a)+w.y*active(b)+w.z*active(c);
    assert.equal(value>=.5,replaced,'divider at '+[x,z]+' bit '+bit+' weight '+value);
  }
  geom.dispose();
  mesh.material.dispose();
}
checkDividers(14,[[96.75,100,96.75,140,503,212]],[
  [96.75,120,16,true], [103.25,120,4,false]
]);
checkDividers(22,[[103.5,100,103.5,140,503,212]],[
  [103.5,120,4,true], [107,120,8,false], [96.5,120,16,false]
]);
// A shallow taper crosses two slots. Assign the clipped portion on each
// triangle, independent of survey direction or the whole stripe's midpoint.
checkDividers(22,[[106.3,140,104.2,100,503,212]],[
  [103.5,105,4,true], [107,105,8,false], [103.5,135,4,false], [107,135,8,true]
]);
// The one-way road is baked with three lanes. Width alone suggests four.
checkDividers(14,[[97.83,100,97.83,140,503,212]],[
  [97.83,120,8,true], [102.17,120,4,false]
],RFLAG_ONEWAY,3);
// A curbside bus lane shares a flag with roundabouts but keeps two directions.
checkDividers(22,[[96.5,100,96.5,140,503,212]],[
  [96.5,120,16,true], [103.5,120,4,false]
],RFLAG_CURBBUS);
// The clipped lane crosses many worker triangles. A flat incline needs just
// four corners. The same footprint on a crest must keep its interior samples.
for (const crest of [false,true]) {
  const road = build(), n = road.detail.length;
  for (let i=0; i<n; i++) if (road.detail[i]>=10) {
    const x=road.pos[i*3], z=road.pos[i*3+2];
    road.pos[i*3+1]=10+.02*z+.01*x+(crest ? .18*Math.max(0,1-Math.abs(z-120)/10) : 0);
  }
  const before=collider(road);
  assert.equal(applyHdPaint(road,{lanes:[[103,100,103,140,503,212]]}).lanes,1);
  if (crest) assert.ok(road.detail.length>n+4);
  else assert.equal(road.detail.length,n+4,'do not spend the paint budget on flat interior cuts');
  const geom=new BufferGeometry();
  geom.setAttribute('position',new BufferAttribute(road.pos,3));
  geom.setIndex(new BufferAttribute(road.idx.filter(i=>i>=n),1));
  const mesh=new Mesh(geom), ray=new Raycaster(new Vector3(103,100,0),new Vector3(0,-1,0));
  for (let z=100; z<=140; z+=.5) {
    ray.ray.origin.z=z;
    const h=ray.intersectObject(mesh)[0]?.point.y;
    assert.ok(Math.abs(h-before.roadAt(103,z)-.022)<.001,'preserve the road profile at '+z);
  }
  geom.dispose();
  mesh.material.dispose();
}
const phased = build();
const accepted = applyHdPaint(phased,{ lanes:[
  [103,100,103,102,503,212], [103,102,103,106,503,212],
  [103,106,103,102,503,212], // same survey segment, opposite order
  [97,108,97,112,503,311], [97,115,97,120,503,999],
  [106.6,100,106.6,110,503,212], [96,110,96,115,501,111],
  [100,115,100,121,501,121]
] });
assert.equal(accepted.lanes,3,'skip duplicate, unsupported and implausibly aligned paint');
for (let i=0; i<phased.detail.length; i++) {
  if (phased.detail[i]===4) assert.ok(Math.abs(phased.uv[i*2+1]-(phased.pos[i*3+2]-100))<.001,'dashes continue across joins');
}
// A reverse survey cut can overlap the same yellow stripe for its entire
// length. Preserve a distinct parallel stripe and a change from solid to dash.
const turn=build();
assert.equal(applyHdPaint(turn,{lanes:[
  [100,99,101.5,104,501,111], [101.5,104,100,109,501,111]
]}).lanes,2);
let joined=0;
for(let j=0;j<turn.detail.length;j++) {
  if(turn.detail[j]<10 || Math.abs(turn.pos[3*j]-100)>.01 || Math.abs(turn.pos[3*j+2]-104)>2)continue;
  assert.ok(turn.col[3*j+2]&2,'no second centre line at a joint between surveyed segments');
  joined++;
}
assert.equal(joined,2);

const centres=build(), centreStart=centres.detail.length;
assert.equal(applyHdPaint(centres,{lanes:[
  [100,100,100,125,501,111], [100.04,125.5,99.97,100.3,501,111],
  [100.3,125,100.3,100,501,111], [100,125,100,145,501,112]
]}).lanes,3);
assert.ok(centres.detail.includes(3) && centres.detail.includes(4));
for (let i=centreStart; i<centres.detail.length; i++) {
  assert.ok(centres.col[3*i+2]<.05,'surveyed yellow paint');
}
// Two parallel ends meet the inferred pair at the same gap in either
// survey order. A staggered endpoint or a divergent fork must stay separate.
function endCode(lanes) {
  const m=build();
  applyHdPaint(m,{lanes});
  let k=-1;
  for(let i=0;i<m.detail.length;i++) {
    if(m.detail[i]<10 || Math.abs(m.pos[3*i]-100)>.01 || m.pos[i*3+2]>=110)continue;
    if(k<0 || m.pos[3*i+2]>m.pos[3*k+2])k=i;
  }
  assert.ok(k>=0);
  return m.col[k*3+2]>>5;
}
const near=[100.8,110,100.8,138,501,111], far=[101.2,135,101.2,110,501,111];
const pairCode=endCode([near,far]);
assert.equal(pairCode,endCode([far,near]));
assert.equal(Math.abs(pairCode>>7),1000);
assert.equal(pairCode&127,111);
assert.equal(endCode([near,[101.2,135,101.2,115,501,111]])&127,100);
assert.equal(endCode([near,[102.7,135,101.2,110,501,111]])&127,100);

// The same stripe can arrive out of order, even with a reverse duplicate.
// The shader's longitudinal UV repeats every 8 metres, in either direction.
function checkDash(road, lanes, expected) {
  const start=road.detail.length;
  applyHdPaint(road,{lanes});
  let checked=0;
  for (let i=start; i<road.detail.length; i++) if (road.detail[i]===4) {
    const x=road.pos[i*3], z=road.pos[i*3+2], distance=expected(x,z);
    if (distance==null) continue;
    const diff=road.uv[i*2+1]-distance;
    assert.ok(Math.abs(diff-8*Math.round(diff/8))<.001,'dash phase at '+[x,z]);
    checked++;
  }
  assert.ok(checked>=4,'sample projected paint');
}
checkDash(build(), [
  [103,106,103,118,503,212], [103,100,103,102,503,212],
  [103,102,103,106,503,212], [103,106,103,102,503,212],
  [103,90,103,100,503,211], [97,106,97,100,503,212], [97,118,97,106,503,212]
], (x,z)=>x>100 ? z-100 : 118-z);
// A neighbour may not see the start of a stripe through its 40 m halo.
// Both chunks must place the same dashes along the shared seam segment.
for (const start of [445,470]) {
  const road=build();
  for (let i=2; i<road.pos.length; i+=3) road.pos[i]+=400;
  const lanes=[[103,470,103,495,503,212], [103,495,103,505,503,212], [103,505,103,515,503,212]];
  if (start===445) lanes.unshift([103,445,103,470,503,212]);
  checkDash(road,lanes,(_,z)=>z>=470 ? z-495 : null);
}
// One through stripe spans two seams. Keep both 40 m halos at true
// scale and fit the 2 m residual into the 350 m between them. A worker
// that sees only the second seam must agree with the middle worker.
{
  const cuts=[-6,8,58,108,158,208,258,308,358,408,458,496,515,550];
  const lanes=cuts.slice(1).map((z,i)=>[103,cuts[i],103,z,503,212]);
  checkDash(build(),lanes,(_,z)=>z+6+2*Math.max(0,z-58)/350);
  for (const strip of [lanes,lanes.slice(-3)]) {
    const road=build();
    for (let i=2; i<road.pos.length; i+=3) road.pos[i]+=400;
    checkDash(road,strip,(_,z)=>z>=458 ? z-496 : null);
  }
}
const bridge=build();
for (let i=0;i<bridge.detail.length;i++) if (bridge.detail[i]>=10) bridge.detail[i]|=8;
const prev=structuredClone(bridge);
applyHdPaint(bridge,{ crossings:[[100,86,0,1,7,2]] });
assert.deepEqual(bridge,prev,'no ground markings on raised, ambiguous or unsupported roads');
// On the production path the extra arrays must be in the worker transfer list.
await self.onmessage({ data:{ type:'init', sm:new URL('../public/structs/road-structs.js',import.meta.url).href,
  structs:Uint8Array.from(readFileSync(new URL('../public/data/road-structures.bin',import.meta.url))).buffer } });
const express=build(0,{lanes:[[103,110,103,130,503,212]],bumps:[[100,105,0,1,5,1.5]]},0);
assert.ok(express.detail.includes(4) && !express.detail.includes(5),'surface expressway lane, no hump');
const deckZone=build();
const blocked=applyHdPaint(deckZone,{lanes:[[103,110,103,130,503,212]]},deckZone.detail.length,
  [{x0:70,x1b:140,z0:70,z1b:160,x1:75,z1:120,ux:1,uz:0,w:20,sA:0,sB:55}]);
assert.equal(blocked.lanes,0,'Han deck absent from the ground worker grid');
const wired=build(0,{ crossings:[[100,86,0,1,7,2]], lanes:[[100,120,100,126,501,111]] });
assert.ok(Number.isFinite(collider(wired).sidewalkAt(100,86,2)));
for (const key of ['pos','norm','uv','col','detail','idx']) assert.ok(transfers.includes(wired[key].buffer),key);
assert.equal(new Set(transfers).size,transfers.length);
console.log('[PASS] HD road markings on worker ribbons, zebra collision, slopes and regional coordinates');
