import { strict as assert } from 'node:assert';
import { vectorSlots, unpackField } from '../public/app-ext/north-world.js';

// An occupied root waits for its first clear visit. Once present, it
// remains solid even when the player walks right up to it.
{
  const {createRows}=await import('../public/app-ext/north-windbreaks.js');
  const T=await import('three');
  const before=globalThis.document,clock=Date.now;
  const scene=new T.Scene(),held=new Set();
  const collider={
    roadAt:x=>x===32?3:undefined,
    push:p=>p.x===40,
    addExtra(a){for(const t of a){assert.ok(!held.has(t));held.add(t);}},
    removeExtra(a){for(const t of a)assert.ok(held.delete(t));},
  };
  let now=3000,year='summer',freed=0;
  const empty=()=>{};
  const ctx={beginPath:empty,moveTo:empty,lineTo:empty,quadraticCurveTo:empty,stroke:empty,
    fill:empty,clip:empty,rect:empty,save:empty,restore:empty,fillRect:empty,clearRect:empty};
  const buf=new ArrayBuffer(4+6*16),v=new DataView(buf);
  v.setUint32(0,0x4b545231);
  for(let i=0;i<6;i++){
    const at=4+i*16;
    v.setInt32(at,i*80,true);
    v.setInt32(at+4,1200,true);
    v.setInt32(at+12,73|(i<2?32768:0)|(25<<16)|(-50<<24),true);
  }
  const rows=createRows({T,scene,buf,blocked:x=>x===24});
  try{
    globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(){return ctx;}};}};
    Date.now=()=>now;
    const visit=x=>rows.update({x,z:0},collider,()=>({k:year}));
    visit(-198);
    assert.equal(scene.children.length,0);
    visit(0);
    assert.equal(held.size,2);
    const [lane,field]=scene.children;
    assert.equal(lane.count,1);
    assert.equal(field.count,1);
    assert.equal(lane.material,field.material);
    const first=lane.material.map.version;
    const watch=o=>o.addEventListener('dispose',()=>freed++);
    for(const o of [lane,field,lane.geometry,field.geometry,lane.material,lane.material.map])watch(o);
    visit(-2);
    assert.equal(held.size,3);
    assert.equal(lane.count,2);
    const copy=lane.instanceMatrix.array.slice();
    for(const i of [0,8,16,24])assert.ok(Math.abs(copy[i]*.1-copy[i+2]*.2-copy[i+1])<1e-6);
    for(const m of [lane,field]){
      assert.ok(m.geometry.index.count/3<400);
      assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
      assert.ok(m.geometry.attributes.uv.array.every(u=>u>=0&&u<=1));
    }
    visit(8);
    assert.equal(held.size,3);
    assert.ok(Array.from(held).some(q=>q.x0<8&&q.x1>8&&q.low<12&&q.top>15));
    visit(-2);
    assert.deepEqual(lane.instanceMatrix.array,copy);
    year='bare';now+=800;visit(-2);
    assert.equal(lane.material.map.version,first+1);
    assert.equal(held.size,3);
    now+=800;visit(-2);
    assert.equal(lane.material.map.version,first+1);
    visit(240);
    assert.equal(freed,6);
    assert.equal(scene.children.length,0);
    assert.equal(held.size,0);
    visit(1.7);
    assert.equal(held.size,3);
    rows.dispose();visit(-2);
    assert.equal(held.size,0);
    assert.equal(scene.children.length,0);
  }finally{
    rows.dispose();
    Date.now=clock;
    if(before===undefined)delete globalThis.document;
    else globalThis.document=before;
  }
}
// Tiny hand-checkable records in cells 0 and 947. The building has a
// nonrectangular last corner and wraps through zero in the second axis.
// The road starts below zero and has both positive and negative steps.
for (const [type,magic,record,wire] of [
  ['KPB2','SKRB',
   [4,0,33,1,20,0,232,253,22,0,236,253,184,0,43,2,183,0,40,2],
   [4,4,0,0,33,33,1,1,20,232,20,232,0,253,0,253,
    4,8,68,126,2,2,4,8,68,126,2,2,0,0,1,8,0,0,0,0,1,8,0,0]],
  ['KPR2','SKRR',
   [3,4,72,0,3,0,0,255,222,254,247,255,237,255,224,252,89,2],
   [3,3,4,4,72,72,0,0,3,3,0,0,0,222,0,222,255,254,255,254,
    238,30,45,216,238,30,45,216,1,2,6,4,1,2,6,4]],
]){
  const cell=Buffer.from([1,0,...record]);
  const a=Buffer.alloc(2060+wire.length);
  a.write(type);
  a.writeUInt32LE(4104+2*cell.length,4);
  a.writeUInt32LE(2,8);
  a.writeUInt16LE(1,12);
  a.writeUInt16LE(1,12+2*947);
  a.set(wire,2060);
  const buildings=type==='KPB2', pick=vectorSlots(a.buffer,buildings);
  const {dv,u8}=pick(947);
  const at=i=>dv.getUint32(4+i*4,true);
  assert.equal(at(1),at(947));
  assert.equal(at(948),u8.length);
  assert.deepEqual([...u8.subarray(at(947))],[...cell]);
  assert.equal(dv.getUint16(at(0),true),0,'Unvisited slots stay empty');
  assert.equal(pick(1).dv,dv);
  assert.equal(pick(947).u8,u8);
  assert.equal(pick(0).u8,u8);
  assert.deepEqual([...u8.subarray(at(0),at(1))],[...cell]);
  assert.equal(Buffer.from(u8.subarray(0,4)).toString('ascii'),magic);
  assert.equal(vectorSlots(u8.buffer,buildings)(947).dv.buffer,u8.buffer);
  assert.throws(()=>vectorSlots(a.buffer,!buildings),/type/);
  assert.throws(()=>vectorSlots(a.buffer.slice(0,-1),buildings),/planes/);
  a.writeUInt16LE(2,12);
  assert.throws(()=>vectorSlots(a.buffer,buildings),/cell count/);
}

const elevation=[14,-2,0,10,-3,-5,0,7,-1];
function field(tag,v) {
  return Buffer.from([...Buffer.from(tag),64,31,64,31,...v,...v.map(x=>x>>8),0,1,2,3,4,5,6,7,8]);
}
const legacy=field('KPT1',elevation), packed=field('KPT2',[28,3,0,20,5,9,0,14,1]);
const grid=unpackField(Uint8Array.from(packed).buffer);
assert.deepEqual(grid,unpackField(Uint8Array.from(legacy).buffer));
assert.deepEqual([...grid.values],[14,12,12,24,19,14,24,26,20]);
assert.deepEqual([...grid.cover],[0,1,2,3,4,5,6,7,8]);
assert.throws(()=>unpackField(Uint8Array.from(packed.subarray(0,-1)).buffer),/size/);
console.log('[PASS] Northern page formats, signed terrain, random access and legacy cells');
