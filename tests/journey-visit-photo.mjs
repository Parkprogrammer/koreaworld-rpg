// Run the photo activity through the shutter, the wait for the print and a return visit.
// Only the passer-by, page and clock are simulated. Each visit reads the last saved JSON.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHanbok } from '../public/journey/visit/hanbok.js';
import { SETS } from '../public/journey/visit/core.js';
import { SITES } from '../public/journey/visit/sites.js';
import { PLAYER as uniform } from '../public/visit/reserve/uniform.js';

globalThis.document = { body: { classList: { contains: () => false } }, getElementById: () => ({}) };
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.setTimeout = f => f();
const { createKit } = await import('../public/journey/visit/kit.js');
const { createPhoto } = await import('../public/journey/visit/photo.js');
const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const trip = () => ({ json: '{}', won: 30000 });

async function visit(book, site, { rent, outfit, pose, shot, cancel, hz = 30 } = {}) {
  const saved = JSON.parse(book.json), rewards = [], said = [], messages = [];
  const st = { mode: 'walk', yaw: 0, pos: { y: 0 }, costume: outfit };
  let loop, rows;
  const G = { st, THREE, keys: new Set(), heightAt: () => 0, surfaceAt: () => 0, streamer: { collider: {} },
    interact: { show: (_title, _desc, options) => { rows = options; } },
    ensureQuests: async () => ({ stats: () => ({ won: book.won }), addWon: n => { book.won += n; } }) };
  const kit = createKit({ G, saved, toXZ, toast: t => messages.push(t), save: () => { book.json = JSON.stringify(saved); },
    reward: (xp, won) => { rewards.push([xp, won]); book.won += won; } });
  kit.loop = f => { loop = f; };
  kit.person = async p => ({ ...p, o: { visible: true } });
  kit.speak = (_a, line) => said.push(line);
  const move = ll => { [st.pos.x, st.pos.z] = toXZ(...ll); };
  if (rent) {
    move(site.do.hanbok);
    const rack = createHanbok(kit, site, site.do.hanbok);
    rack.step();
    rack.start();
    await rows[SETS.indexOf(rent)][2]();
    assert.equal(st.costume.id, 'hanbok-' + rent.id);
    rewards.length = 0;
  }
  move(site.do.photo);
  const camera = createPhoto(kit, site, site.do.photo), prompts = [];
  camera.step();
  camera.near(prompts);
  await prompts[0].run();
  for (let i = 0; i < 22 * hz && camera.info(); i++) {
    const { phase, t } = camera.info();
    if (phase === 'pose' && pose) st.costume = pose;
    if (phase === 'shot' && shot) st.costume = shot;
    if (phase === cancel && t > 1) G.keys.add('KeyW');
    st.seat?.(1 / hz);
    loop(1 / hz);
  }
  assert.equal(camera.info(), null);
  assert.ok(!st.seat && !st.airView);
  kit.dispose();
  return { rewards, greeted: said[0].includes('한복'), bonus: messages.some(t => t.includes('한복 입고 찍은 첫 사진')) };
}

const first = [[25, 500]], again = [[5, 0]], extra = [20, 0];
const sites = SITES.filter(s => s.do.hanbok && s.do.photo);
for (const site of sites) {
  const b = trip(), key = 'photo-hanbok:' + site.id;
  assert.deepEqual((await visit(b, site)).rewards, first);
  assert.deepEqual(await visit(b, site, { rent: SETS[0] }), { rewards: [...again, extra], greeted: true, bonus: true });
  const when = JSON.parse(b.json).visit.done[key];
  assert.ok(when);
  assert.deepEqual(await visit(b, site, { rent: SETS[1] }), { rewards: again, greeted: true, bonus: false });
  assert.equal(JSON.parse(b.json).visit.done[key], when);
  assert.equal(b.won, 15500, 'one free rental, one paid rental and one first photo');
  const a = trip();
  assert.deepEqual((await visit(a, site, { rent: SETS[2] })).rewards, [...first, extra]);
  assert.deepEqual((await visit(a, site)).rewards, again);
}
const town = sites.find(s => s.id === 'jeonju');
const towns = trip();
for (const id of ['jeonju', 'gyeongju', 'suwon']) {
  const site = sites.find(s => s.id === id);
  assert.ok(site, id);
  assert.deepEqual((await visit(towns, site, { rent: SETS[0] })).rewards, [...first, extra], id);
}
for (const outfit of [uniform, { id: 'duty-police' }, { id: 'miles-0' }, { id: 'hanbok-unknown' }]) {
  assert.deepEqual(await visit(trip(), town, { outfit }), { rewards: first, greeted: false, bonus: false });
}
for (const cancel of ['call', 'pose', 'shot']) {
  const b = trip();
  assert.deepEqual((await visit(b, town, { rent: SETS[0], cancel })).rewards, []);
  assert.ok(!Object.keys(JSON.parse(b.json).visit.done).some(k => k.startsWith('photo')));
}
// The shutter decides what was worn, not the greeting or the end of the wait.
assert.deepEqual((await visit(trip(), town, { rent: SETS[3], shot: uniform, hz: 60 })).rewards, [...first, extra]);
assert.deepEqual((await visit(trip(), town, { pose: { id: 'hanbok-jade' }, shot: uniform })).rewards, [...first, extra]);
assert.deepEqual((await visit(trip(), town, { rent: SETS[3], pose: uniform, hz: 20 })).rewards, first);
console.log('[PASS] first hanbok photo, revisits, changes of dress and cancellation');
