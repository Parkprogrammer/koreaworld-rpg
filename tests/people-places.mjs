// The realistic people at work, at table, at home and on a scooter: their hands do the job, they sit where the seat is and they dress for the place.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createActor } from '../public/people/gestures.js';
import { createHabits } from '../public/people/habits.js';
import { dressFor } from '../public/people/street.js';
import { pickClip } from '../public/people/actor.js';
import { lift } from '../public/people/drape.js';
import { needsShorts, hemOf, shortsFrom, openBelow, covers, sunk } from '../public/people/shorts.js';
import { NAMES } from '../public/people/props.js';
import { keepDoing } from '../public/npc/citizen-double.js';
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

// 5. police: what an officer's hands do starts, follows and ends with its reason; the earlier avatars answer false
{
  const acts = createActor(), n = { d: { acts } }; assert.equal(keepDoing({ d: {} }, 'aim'), false);
  assert.ok(keepDoing(n, 'restrain', { arg: { p: [0, 1.2, .6] } })); const first = n.doing; keepDoing(n, 'restrain', { arg: { p: [0, 1.3, .6] } }); assert.equal(n.doing, first); assert.equal(first.arg.p[1], 1.3);
  keepDoing(n, 'aim'); assert.ok(first.ending); assert.equal(acts.needs().at(-1).name, 'stun-gun'); assert.ok(NAMES.includes('stun-gun'));
  keepDoing(n, null); for (let t = 0; t < 2; t += .1) acts.step(.1); assert.equal(acts.needs().length, 0);
}
assert.equal(dressFor({ duty: true, avatar: { colors: { top: '#287582' } } }).dye.top, '#287582');          // an airport desk has shirts of its own colour

// 6. the hem of a jacket that sank into the lap comes out again, and what already lies on top stays
{
  const joint = (name, bindP) => ({ name, bindP }), list = [joint('Hips', [0, 1, 0]), joint('Skirt.FL', [.1, .95, 0]), joint('Skirt.FR', [-.1, .95, 0])];
  for (const [s, x] of [['L', .1], ['R', -.1]]) list.push(joint(`UpperLeg.${s}`, [x, .95, 0]), joint(`LowerLeg.${s}`, [x, .5, 0]));
  // cloth in front of the left thigh, z metres before it: a grid of points, all on one joint
  const sheet = (z, bone) => { const position = [], index = [], n = 9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) position.push(.04 + i * .015, .9 - j * .03, z); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } return { position: Float32Array.from(position), index, joints: Uint8Array.from(position.flatMap((_, k) => (k % 3 ? [] : [bone, 0, 0, 0]))), weights: Uint8Array.from(position.flatMap((_, k) => (k % 3 ? [] : [255, 0, 0, 0]))) }; };
  const legs = sheet(.08, 3), dirs = [0, .2, .98, 0, .2, .98], gap = delta => Math.min(...Array.from({ length: 81 }, (_, i) => delta[i * 3 + 2]));
  const sunk = new Float32Array(243), [count, left] = lift(sheet(.06, 1), sunk, [legs], list, dirs); assert.ok(count === 81 && left === 0, `${count} lifted, ${left} left`); assert.ok(gap(sunk) > .022 && gap(sunk) < .03, `${gap(sunk)}`);
  const clear = new Float32Array(243); assert.equal(lift(sheet(.10, 1), clear, [legs], list, dirs)[0], 0); assert.ok(clear.every(x => x === 0));
}

// 7. nobody is bare under a skirt: dark shorts that end above its hem, whole skin below them, nothing cut away from below
{
  const ys = [1, .8, .7, .62, .5, .3], n = ys.length, at = ys.flatMap(y => [0, y, 0]), bits = b => new Uint8Array(n).fill(b);
  const body = { bones: ['UpperLeg.L'], tips: [], a: { joint: Float32Array.from([.1, .85, 0]), position: Float32Array.from(at) } }, tris = Uint32Array.from([0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5]);
  const piece = (name, layer, skirt, hem, hides = 1) => ({ name, layer, skirt, a: { position: Float32Array.from(at.map((x, i) => (i % 3 === 1 ? Math.max(x, hem) : x))), hides: bits(hides), shade: new Float32Array(n).fill(.5), lod0: tris } });
  const legs = piece('leggings', .3, 0, 0), short = piece('skirt-short', 1, 1, .55, 5), long = piece('skirt-long', 1, 1, .2, 5), coat = piece('coat-long', 4, 1, .3, 5), top = piece('sweater', 2, 0, .9);
  assert.ok(needsShorts([short, top]) && needsShorts([long, coat])); assert.ok(!needsShorts([legs, short]) && !needsShorts([piece('jeans', 1, 0, 0), coat]));
  const hem = hemOf(body, [short]); assert.ok(Math.abs(hem - .63) < 1e-6); assert.ok(hemOf(body, [piece('skirt-tiered', 1, 1, .64)]) > .67);
  const s = shortsFrom(legs, body, hem), low = Math.min(...[...s.a.lod0].map(i => s.a.position[i * 3 + 1])); assert.ok(Math.abs(low - hem) < 1e-6 && s.a.lod0.length === 9); assert.equal(shortsFrom(legs, body, hem), s); assert.equal(legs.a.lod0.length, 12); assert.ok(legs.a.position[16] < .31);
  assert.deepEqual([...s.a.hides], [0, 1, 1, 0, 0, 0]); assert.deepEqual([...openBelow([short, top], body, hem)[0].a.hides].map(x => x & 1), [1, 1, 1, 0, 0, 0]);
  assert.deepEqual(covers(s, [s, short, coat]), [coat]); assert.deepEqual(covers(short, [short, top, coat]), [top, coat]);
  const v = Float32Array.from(at), out = Float32Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 2)), thin = sunk(v, out, tris, [short]); assert.ok(thin.every((x, i) => (i % 3 === 2 ? x < 0 && x > -.007 : x === v[i]))); assert.deepEqual(sunk(v, out, tris, [coat]), v);
}
console.log('people places ok: shop work, clothes, sofas, scooters, police, laps and skirts');
