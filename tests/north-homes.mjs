// Exercise the real chunk worker, including a KR build after a KP trip.
import assert from 'node:assert/strict';
import { encodeChunk, packRoofFlags, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let result;
globalThis.self = { postMessage(m) { result=m; } };
await import('../src/chunk-worker.js');
await self.onmessage({data:{ type:'init', grid:{x0:0,z0:0,nx:2,nz:2,cell:500},
  tables:WORKER_TABLES, roofPalette:ROOF_PALETTE }});
const walls = new URL('../public/app-ext/north-homes.js', import.meta.url).href;
const rectangle = [19,24,35,24,35,32,19,32];
const ell = [19,24,35,24,35,32,29,32,29,28,19,28];
async function build(local, shape=0, idx=8, pts=rectangle, k=2, h=5, lod='near') {
  const flags = packRoofFlags(0,idx+16*shape);
  const buffer=encodeChunk(0,0,[{pts,k,h,flags,hEst:1}],[]);
  result=null;
  await self.onmessage({data:{type:'build',lod,buffer,walls:local ? walls : undefined}});
  assert.equal(result?.type,'built',result?.message);
  for (const mesh of [result.wall,result.det].filter(Boolean)) {
    for (const a of [mesh.pos,mesh.norm,mesh.uv,mesh.col,mesh.detail]) assert(a.every(Number.isFinite));
    assert.equal(mesh.pos.length/3,mesh.uv.length/2);
    assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    assert.equal(mesh.idx.length%3,0);
  }
  return result;
}
const before=await build(false);
for (const pts of [rectangle,ell,[35,32,35,24,19,24,19,32]]) {
  for (const type of [0,1,2,3]) {
    const m=await build(true,type,8,pts);
    assert.equal(m.shop,null);
    assert.equal(m.coll.length,1);
    const b=m.coll[0];
    assert.ok(Math.abs(b.top-5)<.001);
    assert.equal(b.proceduralFacade,type===1?2:type===2?4:0);
    if (type) {
      assert.ok(b.ridge[4]>.5 && Math.abs(b.ridge[5]-4)<.01);
      assert.equal(b.ridge[6]>0,type===2);
      assert.equal(b.ridge[7],type===3);
    } else assert(!b.ridge);
    assert.equal(m.wall.detail.includes(-10000),type===2);
    const mid=await build(true,type,8,pts,2,5,'mid');
    assert.deepEqual(mid.wall.pos,m.wall.pos,'same roofs and facades through LOD change');
    assert(!mid.det && !mid.coll);
    if (pts===ell) {
      const {pos,idx}=m.wall;
      for (let j=0;j<idx.length;j+=3) {
        const avg=d=>(pos[3*idx[j]+d]+pos[3*idx[j+1]+d]+pos[3*idx[j+2]+d])/3;
        assert(!(avg(0)<28.98 && avg(2)>28.02),'re-entrant corner must stay clear');
      }
    }
  }
}
// Both ends of a hipped tile roof lift at the corners. Its middle
// course has a steeper pitch near the ridge than it has at the eaves.
for(const idx of [8,15]) {
  const {wall}=await build(true,2,idx);
  const tile=[];
  for(let i=0;i<wall.detail.length;i++)if(wall.detail[i]===-10000){
    const [x,y,z]=wall.pos.subarray(i*3,i*3+3);
    assert.ok(wall.norm[i*3+1]>0,'inverted tiles');
    tile.push({x,y,z});
  }
  for (const sign of [-1,1]) {
    const end=tile.filter(v=>(v.z-28)*sign>4);
    const mid=end.find(v=>v.x===27);
    assert.ok(mid && end.some(v=>v.x<20 && v.y>mid.y+.1) && end.some(v=>v.x>34 && v.y>mid.y+.1));
    const course=tile.find(v=>v.x===27 && (v.z-28)*sign>1 && (v.z-28)*sign<4);
    assert.ok(course.y<5+(mid.y-5)*(course.z-28)/(mid.z-28)-.05);
  }
}
const rotated=[30,19,42.8,28.6,38,35,25.2,25.4];
const tilted=await build(true,2,15,rotated);
const distant=await build(true,2,15,rotated,2,5,'mid');
assert.deepEqual(tilted.wall,distant.wall);
assert.ok(tilted.wall.detail.includes(-10000));
assert.ok(!distant.det && !distant.coll);

// Three-storey slab. The stairwell and door share an axis between
// two short balcony stacks, leaving windows clear at both ends.
const row=await build(true,1,6,[21,14,57,14,57,24,21,24],1,10.6);
assert.ok(row.wall.detail.includes(7000));
function frontAt(z) {
  const xs=new Set();
  for(let i=0;i<row.det.pos.length;i+=3)
    if(Math.abs(row.det.pos[i+2]-z)<.001)xs.add(row.det.pos[i]);
  return [...xs].sort((a,b)=>a-b);
}
assert.deepEqual(frontAt(24.87),[24,30,48,54]);
const cores=frontAt(24.058),door=frontAt(24.1);
assert.equal(cores.length,4);
assert.ok(cores[0]>30 && cores[3]<48);
assert.ok(Math.abs(door[0]+door[1]-cores[0]-cores[1])<.01);
const slab=await build(true,0,3,rectangle,1,28);
assert.ok(slab.det.idx.length>120 && slab.coll[0].win>20);
const shed=await build(true,1,6,rectangle,6,6);
assert.equal(shed.coll[0].proceduralFacade,2);
assert.deepEqual(await build(false),before,'regional worker must not alter the Seoul build');
delete globalThis.self;
console.log('[PASS] Regional homes, roof profiles, courtyard, slabs, LOD continuity and KR round trip');
