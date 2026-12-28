import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, prepare, sites, R, build } from '../public/countryside/substation/index.js';
import { world } from '../public/countryside/substation/plan.js';
import { sculpt } from '../public/nature/kit.js';

const source = readFileSync(new URL('../public/data/country/substations.json', import.meta.url), 'utf8');
const inventory = () => prepare(JSON.parse(source));
const stream = () => load({ async json(name) {
  assert.equal(name, 'country/substations.json');
  return JSON.parse(source);
} });
const reach = R + 40;
const env = { low: false, H: () => 35 };
const view = list => list.map(({ k, was, x, z, r, lod, level, s, q }) =>
  [k, was, x, z, r, lod, level, s.i, q.id, s.road, s.gate, s.duct]);

test('the packed survey waits until the inclusive sight radius and stays warm at its edge', async () => {
  const packed = await stream();
  const all = inventory();
  assert.equal(packed.length, all.length);
  assert.ok(all.reduce((n, s) => n + s.units.length, 0) > 5000);
  for (const slot of packed) {
    const s = all[slot.i];
    assert.deepEqual([slot.x, slot.z, slot.r], [s.x, s.z, s.r]);
    assert.equal(slot.current, null);
    const at = distance => sites([slot], s.x + distance, s.z, reach, env);
    at(reach + s.r + .001);
    assert.equal(slot.current, null);
    const edge = reach + s.r;
    assert.deepEqual(view(at(edge)), view(sites([s], s.x + edge, s.z, reach, env)));
    at(edge - .001);
    const entered = slot.current;
    assert.ok(entered);
    at(edge + 1);
    assert.equal(slot.current, entered);
    at(edge + 1000);
    assert.equal(slot.current, null);
    assert.ok(slot.history);
  }
});

test('all real substations retain the same unit order, level hysteresis and replacement keys on return', async t => {
  const packed = await stream();
  const all = inventory();
  let height = 0, total = 0, peak = 0;
  const context = { low: false, H: () => height };
  function compare(x, z) {
    const expected = sites(all, x, z, reach, context);
    const seen = sites(packed, x, z, reach, context);
    assert.deepEqual(view(seen), view(expected));
    total += seen.length;
    peak = Math.max(peak, packed.filter(slot => slot.current).length);
  }
  for (const s of all) {
    for (const low of [false, true]) {
      context.low = low;
      height = NaN;
      compare(s.x, s.z);
      height = 40;
      for (const d of [900, 240, 3, 27, 12]) compare(...world(s, s.w / 2 + d, 0));
      compare(0, 0);
      assert.equal(packed[s.i].current, null);
      height = 42;
      for (const d of [27, 255, 2, 1]) compare(...world(s, s.w / 2 + d, 0));
    }
  }
  compare(0, 0);
  assert.equal(packed.filter(slot => slot.current).length, 0);
  assert.ok(total > 10000 && peak < 10);
  t.diagnostic(JSON.stringify({ yards: all.length, total, peak }));
});

test('retiring a yard does not detach units from a ground job that has yielded', async () => {
  const packed = await stream();
  const s = packed[0];
  const ground = sites(packed, s.x, s.z, reach, env).find(site => site.s.i === s.i && site.q.kind === 'ground');
  assert.ok(ground.lod > 0);
  const out = { far: sculpt(), coll: [], text() {} };
  const job = build(ground, env, out);
  assert.equal(job.next().done, false);
  sites(packed, 0, 0, reach, env);
  assert.equal(s.current, null);
  const returning = sites(packed, s.x, s.z, reach, env);
  assert.ok(returning.some(site => site.k === ground.k));
  assert.notEqual(s.current, ground.s);
  assert.equal(job.next().done, true);
  assert.ok(out.coll.length > 0);
});
