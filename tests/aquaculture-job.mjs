import assert from 'node:assert/strict';
import { create } from '../public/jobs/aquaculture.js';
import { recordBatch } from '../public/jobs/fishery.js';
import { RULE, resolveSites, startShift, advanceShift, deliverShift, recordShift, restoreShift } from '../public/jobs/aquaculture.js';

let nearestCalls = 0;
const game = {
  portBoats: { nearest: () => { nearestCalls++; return [{ i: 4, x: 12, z: -7 }]; } },
  streamer: { korea: { toXZ: (lat, lon) => [lat * 100, lon * 10] } },
};
const selected = resolveSites(game, { x: 12, z: -7 });
assert.equal(selected.farm.id, 'port:4');
assert.equal(selected.market.source, 'daily-markets:jn');
const s = startShift({ id: 'aquaculture:test', farm: selected.farm, market: selected.market, day: 4 });
advanceShift(s, RULE.seconds[0] + RULE.seconds[1] + RULE.seconds[2]);
assert.equal(s.stage, 3);
assert.ok(s.totalKg >= RULE.harvestKg[0] && s.totalKg <= RULE.harvestKg[1]);
assert.equal(s.batch.source, 'aquaculture');
const state = {};
assert.equal(recordBatch(state, s.batch), s.batch);
assert.equal(recordBatch(state, { ...s.batch }), s.batch);
assert.throws(() => recordBatch(state, { ...s.batch, totalKg: s.totalKg + 1 }));
assert.equal(deliverShift(s, { x: s.market.x - 100, z: s.market.z }), null);
const restored = restoreShift(recordShift(s));
assert.equal(restored.farm.id, selected.farm.id);
const sale = deliverShift(restored, restored.market, 100);
assert.equal(sale.batch.status, 'delivered');
assert.equal(restored.finished, true);
assert.equal(restored.stage, 4);
assert.equal(deliverShift(restored, restored.market, 101), null);
assert.equal(resolveSites({ portBoats: { nearest: () => [] } }, { x: 0, z: 0 }), null);

let pos = { x: 12, z: -7 }, panel = null, paid = 0;
globalThis.__game = game;
const job = create({}, { me: () => pos, count: 0, here() {}, show: value => { panel = value; }, say() {}, done() { paid++; } });
assert.equal(panel, null);
assert.equal(job.start, undefined);
const idle = job.rest();
assert.equal(idle.acts.length, 1);
idle.acts[0][2]();
assert.equal(job.shift.stage, 0);
nearestCalls = 0;
for (let i = 0; i < 600; i++) job.step(1 / 60);
assert.ok(nearestCalls <= 1);
job.step(RULE.seconds.reduce((a, b) => a + b, 0));
assert.equal(job.shift.stage, 3);
assert.equal(nearestCalls, 0);
assert.equal(paid, 0);
pos = { x: job.shift.market.x, z: job.shift.market.z };
const delivery = job.rest();
delivery.acts[0][2]();
assert.equal(paid, 1);
console.log('aquaculture job and duty integration tests passed');
