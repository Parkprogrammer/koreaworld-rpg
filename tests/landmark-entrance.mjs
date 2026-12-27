// Walk up to the paving outside a large landmark. The canopy and upper
// floors project onto the same 2D obstacle grid used by automatic walking.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { createAutoFly } from '../src/autofly.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { taskTravel } from '../src/task-travel.js';
import { phoneDestination } from '../public/nav/landmark-entrance.js';
import { plan } from '../public/nav/nav.js';

const sites = [
  'civic-incheon-city-hall', 'terminal-cheongju', 'civic-suwon-convention',
  'goyang-kintex-1', 'goyang-kintex-2', 'daejeon-national-science-museum',
];
const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
pack.meta = pack.meta.filter(m => sites.includes(m.id));
globalThis.fetch = async url => {
  assert.equal(url, 'data/landmarks-meta.json');
  return Response.json(pack);
};
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const collider = new ChunkCollider(), heightAt = () => 0;
const landmarks = createLandmarkManager({ scene:new Scene(), coll:collider, heightAt, hasTerrainAt:()=>true });
const world = { streamer:{collider}, heightAt, coverAt:()=>0 };

for (const id of sites) {
  const m = landmarks.get(id);
  const pin = { name:m.name, x:m.x, z:m.z, route:true };
  for (const extra of [{daily:true}, {live:true}, {route:false}, {near:true},
    {approach:[1,2]}, {name:'Other'}, {x:m.x+3}])
    assert.equal(phoneDestination({...pin,...extra},null,landmarks).walkTo,undefined,id);
  const goal = phoneDestination(pin,null,landmarks), door = goal.walkTo;
  assert.equal(phoneDestination(goal,goal,landmarks),goal,'taxi within walking range');
  assert.deepEqual(phoneDestination(goal,null,landmarks).walkTo,door,'directions after a taxi ride');
  assert.equal(collider.hits(door,.36,null),false,id);
  assert.ok(door && Math.hypot(door.x-goal.x,door.z-goal.z)>25,id);
  const start = { x:door.x+24*Math.sin(m.ry), z:door.z+24*Math.cos(m.ry) };
  const st = { mode:'walk', pos:start }, map = { phoneGoal:goal, mission:()=>null };
  const fly = createAutoFly(collider,heightAt);
  let dest, found, carGoal;
  const walker = {
    async go(x,z,opts) {
      dest = {x,z};
      found = await plan(world,start.x,start.z,x,z,{cache:false,goalR:opts.goalR});
      if (!found.ok || found.part) return 'failed';
      st.pos = { x:found.end[0], z:found.end[1] };
      return 'arrived';
    },
    stop() {},
  };
  const car = { autopilot(on,x,z) { if (on) carGoal = [x,z]; return this.autopiloting = on; } };
  const trip = taskTravel(map,st,{
    walker:async()=>walker, traffic:()=>car, aircraft:()=>false, loadTraffic:async()=>car,
    fly, stopFly:()=>fly.stop(), fallback() {}, takeoff() { st.mode = 'fly'; },
  });
  await map.travel(goal);
  assert.deepEqual(dest,door,id);
  assert.ok(found.ok && !found.part && !fly.on && !map.moving(),id);
  assert.ok(Math.hypot(st.pos.x-door.x,st.pos.z-door.z)<1,id);
  // The same selected destination still belongs to the road network.
  st.mode = 'drive';
  await map.travel(goal);
  assert.deepEqual(carGoal,[m.x,m.z],id);
  trip.stop();
  // Starting in flight retains the original pin. A long walking trip
  // uses the suit automatically, then lands outside the doors.
  st.mode = 'fly';
  await map.travel(goal);
  assert.deepEqual([fly.dest.x,fly.dest.z],[m.x,m.z],id);
  trip.stop();
  st.mode = 'walk';
  st.pos = { x:door.x+800, z:door.z };
  await map.travel(goal);
  assert.deepEqual([fly.dest.x,fly.dest.z],[door.x,door.z],id);
  // A rotated building's bounding box can cover the plaza. Stop on
  // the paving, never at the height of the roof next to it.
  const out = new Vector3();
  assert.equal(fly.step(.05,{...door,y:3},out),false,id);
  assert.equal(fly.step(.05,{...door,y:.5},out),true,id);
  st.pos = door; st.mode = 'walk'; fly.stop(); trip.landed();
  assert.ok(!map.moving(),id);
}

const index = {name:'고양 킨텍스(KINTEX)',x:-20488.7198,z:-11383.47,route:true};
const hall = landmarks.get('goyang-kintex-1');
const first = phoneDestination({name:hall.name,x:hall.x,z:hall.z,route:true},null,landmarks);
assert.ok(first.walkTo);
const secondHall = landmarks.get('goyang-kintex-2');
const second = phoneDestination({name:secondHall.name,x:secondHall.x,z:secondHall.z,route:true},null,landmarks);
// Integrate the actual flight controller in both directions. An arrival
// high above the plaza or an extra walk towards the roof fails this test.
for (const [from,to] of [[first,second],[second,first]]) {
  const pos = new Vector3(from.walkTo.x,2,from.walkTo.z), velocity = new Vector3();
  const st = {mode:'walk',pos}, map = {phoneGoal:to,mission:()=>null};
  const fly = createAutoFly(collider,heightAt);
  const trip = taskTravel(map,st,{
    fly, traffic:()=>null, stopFly:()=>fly.stop(), takeoff() { st.mode = 'fly'; },
  });
  await map.travel(to);
  assert.ok(fly.on && map.moving(to));
  let frames = 0;
  while (!fly.step(.05,pos,velocity)) {
    assert.ok(++frames < 600,'flight stalled');
    pos.addScaledVector(velocity,.05);
  }
  assert.ok(pos.y < 1.6 && Math.hypot(pos.x-to.walkTo.x,pos.z-to.walkTo.z)<3);
  st.mode = 'walk'; fly.stop(); trip.landed();
  assert.ok(!map.moving(),'the plaza completes the transfer');
}
assert.deepEqual(phoneDestination(index,null,landmarks).walkTo,first.walkTo);
assert.equal(phoneDestination({...index,x:index.x+4},null,landmarks).walkTo,undefined);
console.log('[PASS] Six walkable forecourts, short taxi handoff, ground arrivals and original driving pins');
