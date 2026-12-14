// Same line, different bus. A passenger must reach the door before the
// player can give up their seat. No DOM, camera or world-clock dependency.
import assert from 'node:assert/strict';
import { createBusRiders, createBusSeats } from '../public/npc/regional-crowd.js';
import { citizenMemory, canThankForSeat, TTL } from '../public/npc/citizen-memory.js';

const vehicle = () => ({
  active:true, isBus:true, doorAt:5, spawnN:3, slot:2, len:11, _dw:9, edge:{kr:1,id:7},
  lineNo:'1', motion:[0,0,9,0,0,0,0,0,1]
});
const bus = vehicle(), next = vehicle(), trip = bus => ({bus, spawn:bus.spawnN});
let ride = trip(bus), memory = citizenMemory(), now = 10000;
const seats = createBusSeats({trip:() => ride, journal:() => memory, self:() => 'self', now:() => now});
const riders = createBusRiders(), crowd = Array.from({length:6}, (_,i) => ({
  x:-3-i, y:0, z:4, hs0:i*3, npc:{uuid:'kr:local:'+i,displayName:'Rider '+i},
  activity:'commute_transit', wt:1e9
}));
riders.onBoard = seats.board;
const step = t => riders.frame(.1,t,[bus],crowd,{unseen:() => false,px:0,pz:0});
step(0);
assert.equal(seats.view(),null);
const first = crowd.find(a => a.st?.h);
assert.ok(first);
first.ab = 1;
step(.1);
const button = seats.view();
assert.equal(button.name,first.npc.displayName);
assert.equal(seats.view(),button);
const neighbor = crowd.find(a => a !== first).npc;
seats.board(bus,neighbor);
assert.equal(seats.view(),button,'a later boarder cannot change the pending offer');
ride = trip(next);
assert.equal(seats.view(),null);
assert.ok(!button.offer());
assert.equal(memory.snapshot().people.length,0);

ride = trip(bus);
assert.ok(!button.offer(),'old tap after leaving and reboarding');
const offer = seats.view();
assert.ok(offer.offer());
assert.ok(!offer.offer());
assert.equal(seats.view().offer,undefined);
bus.doorAt++;
seats.board(bus,neighbor);
assert.equal(seats.view().offer,undefined,'only one seat per ride');
ride = null;
assert.equal(seats.view(),null);
assert.equal(memory.recall(neighbor.uuid),undefined);

const id = first.npc.uuid;
memory = citizenMemory(JSON.parse(JSON.stringify(memory.snapshot())));
const thank = at => memory.apply({type:'thankSeat',id,at});
assert.ok(!canThankForSeat(memory.recall(id).seat,now+1000));
assert.ok(!thank(now+1000));
assert.ok(!canThankForSeat(memory.recall(id).seat,now+7*TTL));
assert.ok(canThankForSeat(memory.recall(id).seat,now+31000));
assert.ok(thank(now+31000));
assert.ok(!thank(now+32000));
assert.ok(!memory.apply({type:'seat',id,at:now}));
assert.equal(memory.recall(id).visits,0);
assert.deepEqual(memory.recall(id).news,[]);
assert.deepEqual(citizenMemory(memory.snapshot()).snapshot(),memory.snapshot());

ride = trip(bus);
const stale = seats.view();
bus.doorAt = null;
assert.ok(!stale.offer(),'doors closed');
bus.doorAt = 6;
bus.spawnN++;
assert.equal(seats.view(),null,'reused vehicle');
ride = trip(bus);
assert.equal(seats.view(),null,'a new spawn cannot inherit the passenger');
seats.board(bus,{uuid:'self',displayName:'Me'});
assert.equal(seats.view(),null);
seats.board(bus,neighbor);
const oldBody = seats.view();
seats.reset();
memory = citizenMemory();
assert.equal(seats.view(),null);
assert.ok(!oldBody.offer());
assert.equal(memory.snapshot().people.length,0);
console.log('[PASS] Seat offers use real boarding, same vehicle, one per ride, saved thanks, body isolation');
