// Track the same local walker through a traffic delay. A second vehicle
// on the same line must never inherit them, even if it reuses the slot.
import assert from 'node:assert/strict';
import { createBusRiders, createShelterWait } from '../public/npc/regional-crowd.js';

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
  const keep = (x, agents) => {
    const travelers = [];
    riders.travelers(x,0,agents,a => travelers.push(a));
    return travelers;
  };
  A.motion[4] = 750;
  assert.deepEqual(keep(750,[A,B]),[rider], 'retain by bus position, not boarding tile');
  assert.deepEqual(keep(0,[A,B]),[], 'the bus left the detail area');
  assert.deepEqual(keep(750,[B]),[], 'the vehicle was removed');
  A.motion[4] = 80;
  A.doorAt = 46; A.motion[2] = 10;
  frame(46,[A,B]);
  assert.deepEqual(keep(80,[A]),[rider], 'still aboard waiting for the rear door');
  frame(47.2,[A,B]);
  assert.equal(rider._rd,2);
  assert.equal(rider.ab,0);
  assert.ok(Math.abs(rider.x - 78.45)<.01,'same actor leaves at the rear door');
  const goal = rider.vi * 2;
  assert.ok(Math.abs(rider.pts[goal] - rider.x + 2.2) < .01 && rider.pts[goal+1] === rider.z,
    'the first waypoint is on the pavement, never a rest at the rear door');
  assert.equal(riders.stats.alight,1);
  assert.deepEqual(keep(80,[]),[rider], 'the walker is independent of the departing bus');
  frame(48,[],[]);
  assert.equal(riders.pending,0);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));

  // The object can be recycled without a tick with closed doors.
  A.motion[4]=0; A.spawnN++; A.doorAt=49;
  frame(49,[A]);
  const next = crowd.find(a=>a._rd === 1);
  next.ab = 1; frame(50,[A]);
  A.spawnN++; A.doorAt=51;
  assert.deepEqual(keep(0,[A]),[],'a reused bus slot cannot reserve the old seat');
  frame(51,[A]); frame(54,[A]);
  assert.equal(next._rd,3,'different spawn cannot discharge old passengers');
  frame(55,[],[]);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));
}

// The shelter queue used to borrow its last boarder again at the very
// next shelter. No other pedestrians are available in this scene.
{
  const riders = createBusRiders(), wait = createShelterWait(riders);
  riders.env = {h:19};
  const a = {x:-3,z:4,hs0:0,npc:{uuid:'commuter'}};
  const bus = {slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
    edge:{kr:true,id:7},motion:[0,0,9,0,0,0,0,0,1]};
  const ctx = {px:0,pz:0,unseen:()=>true};
  const queue = t => wait.frame(1,t,18,[{x:ctx.px-2,z:4,tx:0,tz:1}],[bus],[a],ctx);
  for (let t = 1; t <= 6; t++) {
    queue(t);
    if (a._rd === 11) a.ab = 1;
  }
  assert.equal(wait.stats.boarded,1);
  assert.equal(wait.pool,0);
  assert.equal(riders.pool,1);
  bus.motion[2] = 0;
  for (let t = 7; t <= 70; t++) {
    ctx.px = bus.motion[4] = (t-6)*10;
    riders.frame(1,t,[bus],[a],ctx);
    queue(t);
  }
  assert.equal(wait.stats.joined,1);
  assert.ok(a.ab);
  bus.doorAt = 71; bus.motion[2] = 10;
  riders.frame(1,71,[bus],[a],ctx);
  riders.frame(1,72,[bus],[a],ctx);
  assert.equal(riders.stats.alight,1);
  assert.ok(!a.ab && Math.abs(a.x-638.45)<.01);
  assert.equal(a.npc.uuid,'commuter');
  assert.equal(wait.pending,0);

  // The traffic manager can retire a vehicle with its doors still open.
  // A person walking toward that door must stay at the shelter.
  const other = {x:-3,z:4,hs0:0,npc:{uuid:'waiting'}};
  const line = createShelterWait(riders), stop = [{x:-2,z:4,tx:0,tz:1}];
  ctx.px = bus.motion[4] = 0;
  for (let t = 1; t <= 6; t++) line.frame(1,t,18,stop,[bus],[other],ctx);
  assert.equal(other._rd,11);
  line.frame(1,7,18,stop,[],[other],ctx);
  assert.equal(line.pending,0);
  assert.equal(other._rd,10);
  assert.equal(other._bus,null);
  assert.equal(line.stats.boarded,0);
}
console.log('[PASS] Seoul and regional passengers stay with the same bus across delays and slot reuse');
