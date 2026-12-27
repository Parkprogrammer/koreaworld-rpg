// Walk up to the paving outside a large landmark. The canopy and upper
// floors project onto the same 2D obstacle grid used by automatic walking.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { taskTravel } from '../src/task-travel.js';
import { walkEntrance } from '../public/nav/landmark-entrance.js';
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
  const goal = { name:m.name, x:m.x, z:m.z, route:true };
  for (const extra of [{daily:true}, {live:true}, {route:false}, {near:true},
    {approach:[1,2]}, {name:'Other'}, {x:m.x+3}])
    assert.equal(walkEntrance({...goal,...extra},landmarks),undefined,id);
  const door = goal.walkTo = walkEntrance(goal,landmarks);
  assert.ok(door && Math.hypot(door.x-goal.x,door.z-goal.z)>25,id);
  const start = { x:door.x+24*Math.sin(m.ry), z:door.z+24*Math.cos(m.ry) };
  const st = { mode:'walk', pos:start }, map = { phoneGoal:goal, mission:()=>null };
  let dest, found, carGoal, flew = false;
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
    fly:{start() { flew = true; }}, fallback() {}, takeoff() {},
  });
  await map.travel(goal);
  assert.deepEqual(dest,door,id);
  assert.ok(found.ok && !found.part && !flew && !map.moving(),id);
  assert.ok(Math.hypot(st.pos.x-door.x,st.pos.z-door.z)<1,id);
  // The same selected destination still belongs to the road network.
  st.mode = 'drive';
  await map.travel(goal);
  assert.deepEqual(carGoal,[m.x,m.z],id);
  trip.stop();
}
console.log('[PASS] Automatic walking to six forecourts, original driving destinations');
