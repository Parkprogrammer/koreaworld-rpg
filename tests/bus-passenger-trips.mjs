// Track the same local walker through a traffic delay. A second vehicle
// on the same line must never inherit them, even if it reuses the slot.
import assert from 'node:assert/strict';
import { createBusRiders } from '../public/npc/regional-crowd.js';

for (const seoul of [false, true]) {
  const vehicle = () => ({active:true,isBus:true,spawnN:1,doorAt:0,slot:2,len:11,
    lineNo:'143',_dw:10,edge:{id:7,kr:!seoul},motion:[0,0,10,0,0,0,0,0,1]});
  const A = vehicle(), B = vehicle();
  const crowd = Array.from({length:6},(_,i) => ({
    x:-3-i,y:0,z:4,hs0:i*3,wt:1e9,activity:'commute_transit',npc:{uuid:'rider'+i}
  }));
  const riders = createBusRiders({seoul});
  riders.env = {h:19};
  const frame = (t,buses,people=crowd) => riders.frame(.1,t,buses,people,{px:0,pz:0,unseen:()=>true});
  const boarded = [];
  riders.onBoard = (bus,npc) => { assert.equal(bus,A); boarded.push(npc.uuid); };
  frame(0,[A]);
  const rider = crowd.find(a => a._rd === 1);
  rider.ab = 1;
  frame(1,[A]);
  assert.deepEqual(boarded,[rider.npc.uuid]);
  A.motion[2] = 0;
  frame(2,[A]);
  frame(3,[A,B]);
  frame(5,[A,B]);
  assert.equal(rider._rd,3,'no transfer onto the other bus');
  assert.equal(riders.stats.alight,0);
  B.motion[2] = 0;
  frame(6,[A,B]);
  frame(45,[A,B]);
  assert.equal(rider._rd,3,'still aboard in a long queue');
  assert.ok(rider.ab);
  A.motion[4] = 80;
  A.doorAt = 46; A.motion[2] = 10;
  frame(46,[A,B]); frame(47.2,[A,B]);
  assert.equal(rider._rd,2);
  assert.equal(rider.ab,0);
  assert.ok(Math.abs(rider.x - 78.45)<.01,'same actor leaves at the rear door');
  assert.equal(riders.stats.alight,1);
  frame(48,[],[]);
  assert.equal(riders.pending,0);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));

  // The object can be recycled without a tick with closed doors.
  A.motion[4]=0; A.spawnN++; A.doorAt=49;
  frame(49,[A]);
  const next = crowd.find(a=>a._rd === 1);
  next.ab = 1; frame(50,[A]);
  A.spawnN++; A.doorAt=51;
  frame(51,[A]); frame(54,[A]);
  assert.equal(next._rd,3,'different spawn cannot discharge old passengers');
  frame(55,[],[]);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));
}
console.log('[PASS] Seoul and regional passengers stay with the same bus across delays and slot reuse');
