#!/usr/bin/env node
// Controlled tests of actual MindService /tick, /social-tick and MacroEngine /micro handlers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { MacroEngine } from '../research/seoulsim/macro-service.mjs';

const make = () => new MindService({ personaCorpusPath: null });
const id = i => 'nsim:' + i + ':0';
const stop = (i, t, patch) => ({
  nsim: i, activity: 'out', age: 38, job: '자영업', region: '서울/동작구', place: '서울 동작구',
  stopX: i, stopZ: 1, stopStart: t - 0.15, stopEnd: t + 0.5, seenAt: t, ...patch,
});
async function visit(ms, t, patches = [{}, {}], reverse = false) {
  const entries = patches.map((p, i) => [id(i), stop(i, t, p)]);
  const profiles = Object.fromEntries(reverse ? entries.reverse() : entries);
  await ms.tick(t, Object.keys(profiles), profiles);
}
const round = (ms, t) => ms.socialTick(t, { maxPairs: 1, seed: 41 });

async function scenario(patch, expected, t = 12) {
  const ms = make();
  await visit(ms, 12, [{}, patch]);
  const first = round(ms, t);
  assert.equal(first.pairs, expected);
  assert.equal(first.layerCounts.community, expected);
  for (let i = 1; i < 8; i++) assert.equal(round(ms, t).pairs, 0);
  assert.equal(ms.mind(id(0)).ties[id(1)] || 0, expected * 0.15);
  assert.equal(ms.sentiment().meanMood, expected * 0.03);
  return ms;
}

const near = await scenario({}, 1);
const far = await scenario({ stopX: 100 }, 0);
await scenario({ activity: 'transit' }, 0);
await scenario({}, 0, 14);
await scenario({ stopEnd: 12.1 }, 0, 12.1);
await scenario({ stopStart: 11.99 }, 0);
await scenario({ nsim: 8 }, 0);
await scenario({ stopX: -1 }, 1); // also meet across a grid boundary
await scenario({ stopStart: 12.01 }, 0);
await scenario({}, 0, 11.99);

// Missing fields must not inherit position, and a delayed packet cannot undo departure.
const moved = make();
await visit(moved, 12);
await visit(moved, 12.03, [{}, { stopX: undefined }]);
assert.equal(round(moved, 12.03).pairs, 0);
await visit(moved, 12.04, [{}, { activity: 'transit' }]);
await visit(moved, 12.01);
assert.equal(round(moved, 12.04).pairs, 0);
const partial = make();
await partial.tick(12, [id(0)], { [id(0)]: stop(0, 12) });
await partial.tick(12.1, [id(1)], { [id(1)]: stop(1, 12.1, { stopStart: 12.01 }) });
assert.equal(round(partial, 12.1).pairs, 0); // no common observed interval

// A prior mutual choice changes whom both people choose at a later stop.
const triad = [{}, {}, { stopX: 0 }];
const fresh = make();
await visit(fresh, 36, triad);
assert.equal(round(fresh, 36).pairs, 1);
assert.equal(fresh.mind(id(0)).encounter.peer, id(2));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-shared-stops-'));
try {
  const checkpoint = path.join(dir, 'minds.jsonl');
  near.save(checkpoint);
  assert.doesNotMatch(fs.readFileSync(checkpoint, 'utf8'), /"(stopX|stopZ|stopStart|stopEnd|seenAt)"/);
  const restore = () => {
    const ms = make();
    assert.equal(ms.load(checkpoint).loaded, 2);
    return ms;
  };
  for (const reverse of [false, true]) {
    const ms = restore();
    await visit(ms, 12);
    assert.equal(round(ms, 12).pairs, 0);
    await visit(ms, 36, triad, reverse);
    assert.equal(round(ms, 36).pairs, 1);
    assert.equal(ms.mind(id(0)).encounter.peer, id(1));
    assert.equal(ms.mind(id(1)).ties[id(0)], 0.3);
  }
  const short = [{}, { stopStart: 36 - 2 / 60 }];
  const familiar = restore(), strangers = make();
  await visit(familiar, 36, short);
  await visit(strangers, 36, short);
  assert.equal(round(familiar, 36).pairs, 1);
  assert.equal(round(strangers, 36).pairs, 0);
  const distant = restore();
  await visit(distant, 36, [{}, { stopX: 100 }, { stopX: 0 }]);
  assert.equal(round(distant, 36).pairs, 1);
  assert.equal(distant.mind(id(0)).encounter.peer, id(2));
  const faded = restore();
  await visit(faded, 12 + 8 * 24, triad);
  assert.equal(round(faded, 12 + 8 * 24).pairs, 1);
  assert.equal(faded.mind(id(0)).encounter.peer, id(2));
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
const midnight = make();
await visit(midnight, 23.95);
assert.equal(round(midnight, 23.95).pairs, 1);
await visit(midnight, 24.06, [0, 1].map(() => ({ stopStart: 23.8, stopEnd: 24.45 })));
assert.equal(round(midnight, 24.06).pairs, 0);

// One crowded centroid should not direct everyone's first choice to ID zero.
const crowd = make();
await visit(crowd, 12, Array.from({ length: 64 }, () => ({ stopX: 0, stopZ: 0 })));
const batch = crowd.socialTick(12);
assert.ok(batch.pairs > 2 && batch.pairs <= 32);
assert.equal(crowd.socialTick(12).pairs, 0);
assert.equal([...crowd.hot.values()].filter(m => m.encounter).length, 2 * batch.pairs);

// Aggregate feedback only. The existing, bounded weekly response must neither
// vanish nor turn into an additional per-pair economic reward.
function week(ms) {
  const engine = new MacroEngine({ seed: 4242 });
  const result = engine.ingestMicro({ gameDay: 7, hour: 12, agents: 2, sentiment: ms.sentiment() });
  assert.equal(result.weeksAdvanced, 1);
  assert.equal(engine.micro.sentiment.meanMood, ms.sentiment().meanMood);
  return [engine.seoulEconState.agg, engine.natEconState.agg];
}
const base = week(far), paired = week(near);
for (const [i, v] of paired.entries()) assert.ok(v > base[i] && v - base[i] <= 0.03 * 0.008);

// Posting the same completed slot after a lost reply or restart must not
// replay a week or move opinions again. A different instance has no authority.
{
  const a = new MacroEngine({ seed: 4242 });
  const served = { v: 1, instance: 'b'.repeat(32), rev: 7 * 96 };
  const report = { served, gameDay: 7, hour: 0, agents: 2, sentiment: near.sentiment() };
  assert.equal(a.ingestMicro(report).weeksAdvanced, 1);
  const checkpoint = a.exportCheckpoint();
  const b = new MacroEngine({ seed: 4242 });
  assert.equal(b.importCheckpoint(checkpoint), true);
  for (const m of [a, b]) {
    const before = m.exportCheckpoint();
    assert.equal(m.ingestMicro({ ...report, sentiment: far.sentiment() }).duplicate, true);
    assert.equal(m.ingestMicro({ ...report, served: { ...served, instance: 'a'.repeat(32) } }).ok, false);
    assert.equal(m.ingestMicro({ ...report, served: { ...served, rev: 0 } }).ok, false);
    assert.equal(m.ingestMicro({ ...report, gameDay: 14 }).ok, false);
    const after = m.exportCheckpoint();
    assert.deepEqual({ ...after, savedUtcMs: 0 }, { ...before, savedUtcMs: 0 });
  }
}
console.log('mind-shared-plans ok: contact replay, reciprocal choices, expiry, checkpoint, city and national feedback');
