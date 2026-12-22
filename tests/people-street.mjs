// What npc.js decides for a citizen must reach the hands of the realistic people: the right thing in the right hand, once, and put away again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createActor, GESTURES } from '../public/people/gestures.js';
import { createHabits, DRAWN } from '../public/people/habits.js';
import { createHeld } from '../public/people/held.js';
import { createProps, HELD } from '../public/people/props.js';
import { createPoser } from '../public/people/poser.js';
import { openMotion } from '../public/avatar/motion-clips.js';
import { pickClip } from '../public/people/actor.js';
import { STY } from '../public/npc/walk-style.js';

const read = f => readFileSync(new URL(f, import.meta.url)), rigs = JSON.parse(read('./fixtures/people-rigs.json')), file = read('../public/avatar-assets/motion.bin'), bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const citizen = o => ({ npc: { age: 40 }, x: 10, z: -4, y: 2, _gy: 2, yaw: 1.1, gaitMode: 0, _size: 1, ...o }), office = { w: .082, body: 0x7d5643 }, seat = { sit: true, st: { seatHeight: .45 } };
const at = (c, x, z) => ({ x: c.x + Math.cos(c.yaw) * x + Math.sin(c.yaw) * z, z: c.z - Math.sin(c.yaw) * x + Math.cos(c.yaw) * z, y: 4.4 });
function live(c, seconds = 1, options) { const acts = createActor(), h = createHabits(acts, { seed: 77, ...options }), run = s => { for (let t = 0; t < s; t += .05) { h.step(c, .05); acts.step(.05); } return acts.needs().map(x => `${x.name}.${x.side}`).sort().join(' '); }; return { acts, h, run, first: run(seconds) }; }

// 1. one thing for every field, in the hand npc-places.js uses
const umbrella = (x, o) => { const c = citizen(o); c.soloCanopy = at(c, x, .3); return c; };
for (const [c, want, drawn] of [
  [citizen({ carry: office }), 'handbag.R', 0], [citizen({ carry: { ...office, rigid: true } }), 'briefcase.R', 0], [citizen({ carry: { h: .96, body: 0x593822 } }), 'cane.R', 0], [citizen({ carry: { w: .088, body: 0xebe3d2 } }), 'tote.R', 0],
  [umbrella(.2, { carry: office }), 'handbag.R umbrella.L', DRAWN.umbrella], [umbrella(-.2), 'umbrella.R', DRAWN.umbrella], [citizen({ strl: true }), 'stroller.R', DRAWN.stroller], [citizen({ trl: true }), 'trolley.L', DRAWN.trolley],
  [citizen({ sbg: 1 }), 'grocery-bag.L', DRAWN.bag], [citizen({ sbg: 3, carry: office }), 'handbag.R shopping-bag.L', DRAWN.bag], [citizen({ sbg: 4 }), 'cup-iced.L', DRAWN.bag], [citizen({ ws: STY.call }), 'phone.R', 0], [citizen({ ws: STY.screen, carry: office }), 'handbag.R phone.L', 0],
  [citizen({ smk: 1 }), 'cigarette.L', 0], [citizen({ snack: 3 }), 'skewer.R', 0], [citizen({ activity: 'dog_walk', gaitMode: 1 }), 'leash.L', 0], [citizen({ ...seat, sph: true }), 'phone.R', 0], [citizen({ ...seat, spoon: { lift: 0 } }), 'spoon.R', 0],
]) { const r = live(c); assert.equal(r.first, want); assert.equal(r.h.drawn, drawn, want); for (const n of ['strl', 'trl', 'sbg', 'smk', 'snack', 'sph', 'spoon', 'carry', 'soloCanopy', 'ws', 'activity']) c[n] = null; assert.equal(r.run(1.2), '', `${want} is not put away`); }

// 2. nobody uses a hand twice, whatever comes together
const fields = { strl: true, trl: true, sbg: 3, smk: 1, snack: 2, ws: STY.screen, wet: true, vis: true, wv: 1, activity: 'dog_walk', carry: office, hih: true, hH: { x: 10.2, y: 2.7, z: -4 } }, names = Object.keys(fields);
for (let n = 0; n < 2 ** names.length; n += 7) { const c = citizen({ gaitMode: n & 1 }); names.forEach((k, i) => { if (n >> i & 1) c[k] = fields[k]; }); if (n % 3 === 0) c.soloCanopy = at(c, .2, .3); const { acts } = live(c, .6), hands = acts.needs().flatMap(x => (HELD[x.name][0] === 'push' ? ['L', 'R'] : [x.side])); assert.equal(new Set(hands).size, hands.length, `a hand holds two things: ${acts.needs().map(x => x.name + x.side)}`); }

// 3. short gestures run once for each time they are asked for
const w = citizen({ wv: 1 }), a = live(w, .2); assert.ok(a.acts.playing('wave')); w.wv = 0; a.run(3); assert.ok(!a.acts.playing('wave'));
for (const g of ['phone', 'sleeve', 'breathe', 'watch', 'scratch', 'stretch', 'look', 'neck', 'rub', 'warm', 'yawn', 'cough', 'hips', 'bounce', 'shade']) { const c = citizen({ gesture: g }), r = live(c, .2); assert.ok(r.acts.playing(g), g); r.run(GESTURES[g].seconds + 1); assert.ok(!r.acts.playing(g), `${g} starts again by itself`); }
{ const c = citizen({ gesture: 'rub', carry: office }); assert.ok(!live(c, .2).acts.playing('rub'), 'rubs hands with a bag in one of them'); }

// 4. an umbrella folds and opens, and someone knocked down lets go of everything
{ const c = umbrella(.2, { coverPhase: .9 }), r = live(c, .5), u = r.acts.needs().find(x => x.name === 'umbrella'); assert.ok(u.fold > .4 && u.fold < 1 && r.acts.playing('umbrella_fold')); c.coverPhase = -.1; r.run(1); assert.ok(r.acts.playing('umbrella') && !r.acts.needs()[0].fold); c.kdT = 4; assert.equal(r.run(1), ''); assert.ok(r.acts.playing('knocked_down')); }

// 5. seated: things stand beside the seat, and a skirt keeps its knees together
{ const r = live(citizen({ ...seat, strl: true, sbg: 1, carry: office, xl: 1 }), 1, { skirt: true }); assert.deepEqual(r.h.parked.map(x => x[0]), ['stroller', 'handbag', 'grocery-bag']); assert.ok(!r.acts.playing('cross_leg')); assert.ok(live(citizen({ ...seat, xl: 1 })).acts.playing('cross_leg')); }
for (let seed = 1; seed < 400; seed++) assert.notEqual(pickClip(0, citizen(seat), { seed: seed * 7919, slot: seed, skirt: true }), 'sitChin'); assert.equal(pickClip(0, citizen({ ...seat, sph: true }), { seed: 5, skirt: 'short' }), 'sit');
assert.equal(pickClip(1, citizen({ gaitMode: 1, carry: { h: .96, body: 1 } }), { seed: 1 }), 'caneR');

// 6. one draw for everything solid, the thing is at the hand, and a room of things is taken back
const { BatchedMesh, ...lent } = THREE; assert.ok(BatchedMesh);          // the game lends out THREE without it
const props = createProps({ THREE: lent }), group = new THREE.Group(), held = createHeld({ THREE: lent, props, group, vertices: 4000 }); group.position.set(16, 0, -16);
const bodies = Object.values(rigs).map(rig => { const bones = {}, list = []; for (const [n, b] of Object.entries(rig.bones)) { const o = bones[n] = new THREE.Bone(); o.position.fromArray(b.at); list.push({ name: n, parent: b.parent, bindP: b.p, bindQ: b.q }); } return { bones, list, leg: rig.leg, bodyY: rig.bodyY, marks: rig.marks }; }), owners = bodies.map(b => held.owner(b)), spot = new THREE.Vector3(18, 1, -14);
const names2 = Object.keys(HELD); for (let f = 0; f < names2.length; f++) { held.begin(.1); bodies.forEach((b, i) => { createPoser(bank, b).apply({ clip: 'stand', phase: .2 }, []); owners[i].show([{ name: names2[(f + i) % names2.length], side: i & 1 ? 'L' : 'R' }], i ? [] : [['stroller', '#1e3a5f', .45, .75, 1.5, 0]], spot, .4, 1); }); held.end(); assert.equal(held.count, bodies.length + 1); const m = held.meshes[0]; assert.equal(m._multiDrawCount, held.count); for (let k = 0; k < held.count; k++) assert.ok(m._multiDrawCounts[k] > 30 && m._multiDrawStarts[k] / 4 + m._multiDrawCounts[k] <= m.geometry.index.count); }
const m = new THREE.Matrix4(), p = new THREE.Vector3(); held.begin(.1); owners[0].show([{ name: 'cup', side: 'R' }], [], spot, .4, 1); held.end(); m.fromArray(held.meshes[0]._matricesTexture.image.data); p.setFromMatrixPosition(m).add(group.position); assert.ok(p.distanceTo(spot) < 1.1 && p.y > 1.4, `the cup is ${p.toArray().map(x => x.toFixed(2))}`);
assert.ok(group.children.length <= 2 && held.meshes.every(x => x.isBatchedMesh)); owners.forEach(o => o.dispose()); held.begin(30); held.end(); assert.equal(held.count, 0);
console.log(`people street ok: ${names2.length} things, one draw for all of them`);
