// The realistic people at work, at table, at home and on a scooter: their hands do the job, they sit where the seat is and they dress for the place.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createActor } from '../public/people/gestures.js';
import { createHabits } from '../public/people/habits.js';
import { dressFor } from '../public/people/street.js';
import { pickClip } from '../public/people/actor.js';
import { createScooterPeople } from '../public/traffic-ext/scooter-people.js';

const person = o => ({ npc: { age: 40 }, x: 0, y: 0, _gy: 0, z: 0, yaw: 0, gaitMode: 0, _size: 1, ...o });
function hands(c, line = '') { const acts = createActor(), h = createHabits(acts, { seed: 77 }); for (let t = 0; t < 1; t += .05) { h.step(c, .05, undefined, line); acts.step(.05); } return { acts, h }; }

// 1. every task of the shop staff has its own movement, and it ends with the task
for (const [task, gesture] of [['tray', 'carry_tray'], ['serve', 'give'], ['prep', 'prep'], ['till', 'type']]) {
  const c = person({ task, taskY: .95 }), { acts, h } = hands(c); assert.ok(acts.playing(gesture), task);
  c.task = null; for (let t = 0; t < 3; t += .05) { h.step(c, .05); acts.step(.05); } assert.ok(!acts.playing(gesture), `${task} goes on after work`);
}
assert.ok(hands(person(), 'Hello').acts.playing('talk_hand')); assert.ok(!hands(person()).acts.playing('talk_hand'));

// 2. clothes: an apron where food is made, a white sleeve at the doctor's, the day's own clothes for guests
const chest = duty => dressFor({ duty }).gear.chest.map(x => x[0]);
assert.deepEqual(chest('barista'), ['apron', 'name']); assert.deepEqual(chest('pharmacist'), ['name']); assert.equal(dressFor({}).gear, undefined);

// 3. a deep sofa is leant into; at a table people sit upright
const deep = person({ sit: true, st: { seatHeight: .44, back: true } }), table = person({ sit: true, st: { seatHeight: .45, back: true, tableYaw: 0 } }); let back = 0;
for (let slot = 0; slot < 60; slot++) { back += pickClip(0, deep, { seed: 5, slot }) === 'sitBack'; assert.equal(pickClip(0, table, { seed: 5, slot }), 'sit'); }
assert.ok(back > 20 && back < 60);

// 4. the scooter keeps its plain rider until the person is there, and lets go of the traffic at the end
const scene = new THREE.Scene(), riders = new THREE.Group(), bike = new THREE.Object3D(); riders.name = 'scooter-riders'; bike.name = 'scooter'; scene.add(riders);
const all = createScooterPeople({ THREE, scene }); all.step(); assert.equal(typeof riders.seat, 'function');
assert.equal(riders.seat(bike, 0, new THREE.Matrix4()), false); assert.equal(riders.seat(bike, 0, new THREE.Matrix4()), false); assert.equal(all.count, 1); assert.equal(bike.people(0), null);
all.dispose(); assert.equal(riders.seat, null); assert.equal(bike.people, null); assert.equal(all.count, 0);
console.log('people places ok: shop work, clothes, sofas and scooters');
