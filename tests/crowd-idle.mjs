// Walking order, props and passenger ownership must survive an empty frame.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { isWeekend } from '../public/npc/citizen-density.js';
import { create as places } from '../public/npc/npc-places.js';
import { pedestrianFlow } from '../public/npc/walking.js';
import { createBusRiders, createMetroFlow, createShelterWait } from '../public/npc/regional-crowd.js';

const midnight = Date.parse('2026-12-25T00:00:00+09:00');
assert.deepEqual([midnight - 1, midnight, new Date(midnight + 1), midnight - 1].map(isWeekend),
  [false, true, true, false], 'the KST holiday changes both ways');

const actor = (x, id) => ({ npc:{uuid:String(id)}, x, z:0, y:0, yaw:0, wt:0, pts:[x,0,x+1,0] });
const flow = pedestrianFlow(() => true), a = actor(0, 1), b = actor(.3, 2);
flow.frame([a,b], 1/30);
assert.ok(flow.steer(a,1,0,1,1/30).scale < 1);
flow.frame([], 0);
flow.frame([a], 1/30);
assert.equal(flow.steer(a,1,0,1,1/30).scale, 1, 'cleared a departed neighbour');

const scene = new THREE.Scene(), pl = await places({
  getJ: async p => JSON.parse(await readFile(new URL('../public/' + p, import.meta.url), 'utf8')),
  toX:x=>x, toZ:x=>x, ok:()=>true, ar:{}, scene, THREE,
});
// The first nudge crosses x=0. The scan encounters the cell again, in the same order.
// A person waiting to cross is not pushed. A different floor and a wrapped cell do not interfere.
const line = [.04,.2,.36,5.1,5.3,5.4,128.2].map(actor);
line[3].xg = true; line[5].y = 3; line[0].activity = 'dog_walk';
pl.props(line, false, 0);
const expected = [-.222836,.10520444,.467165772,5.1,5.42,5.4,128.2];
line.forEach((p,i) => assert.ok(Math.abs(p.x - expected[i]) < 1e-8, 'pedestrian ' + i + ' at ' + p.x));
const dog = scene.children.find(m => m.count === 1 && m.visible);
assert.ok(Math.abs(dog.instanceMatrix.array[12] - (line[0].x + .55)) < 1e-6);
const v = dog.instanceMatrix.version;
pl.props([], false, 0);
assert.equal(dog.instanceMatrix.version, v, 'hidden props stay out of the upload queue');
assert.equal(dog.visible, false);
line[0].x = 8;
pl.props([line[0]], false, 0);
assert.equal(dog.count, 1);
assert.equal(dog.instanceMatrix.version, v + 1, 'the returning prop uploads its new transform');
assert.ok(dog.visible && Math.abs(dog.instanceMatrix.array[12] - 8.55) < 1e-6);
pl.dispose();

const ctx = { px:0, pz:0, h:12, wkEnd:false, unseen:()=>true };
const c = actor(100, 3), people = [c], m = createMetroFlow({rate:()=>[60,0]});
const door = [{x:0,z:0,mx:0,mz:2,yaw:0,y:0}];
m.frame(1,0,door,people,ctx);
assert.equal(m.walking,1);
m.frame(1,41,[],people,ctx);
assert.equal(m.pool,1, 'walker still belongs to the vanished station');
m.frame(1,72,undefined,people,ctx);
assert.ok(!m.pool && !c._rd && !c.ab && c.x === 100);
m.frame(0,73,door,people,ctx);
assert.equal(m.stats.entrances,1);
m.frame(1,74,[],people,ctx);
assert.equal(m.stats.entrances,0);

const bus = createBusRiders(), stop = createShelterWait(bus);
bus.board({spawnN:1},c,0);
bus.frame(1,31,[],people,ctx);
assert.ok(!bus.pool && !c.ab && !c._rd, 'a departed bus returns its passenger');
const shelters = [{x:3,z:0,tx:1,tz:0}];
stop.frame(.1,0,12,[],[],[],ctx);
stop.frame(.6,.6,12,shelters,[],[],ctx);
assert.equal(stop.stats.shelters,0);
stop.frame(.5,1.1,12,shelters,[],[],ctx);
assert.equal(stop.stats.shelters,1, 'waiting area keeps its one-second cadence');
console.log('[PASS] Crowd spacing, prop transforms, empty platforms and Korean midnight');
