// The stationary parts of the riverside parks share the existing street clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARKS, scenery, followParks, nearBank } from '../public/lib/park-range.js';
import { SIGHTS } from '../public/sights/index.js';

const env = {
  xz: (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950],
  json: async f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url))),
  H: () => 10,
};
{
  const han = await import('../public/nature/han-park.js');
  const grid = await han.load(env);
  const limits = new Map();
  let count = 0;
  for (const sites of grid.values()) for (const { x, z, r } of sites) {
    const d = r + han.R + 150;
    for (let col = Math.floor((x - d) / 500); col <= Math.floor((x + d) / 500); col++) {
      const [lo, hi] = limits.get(col) || [Infinity, -Infinity];
      limits.set(col, [Math.min(lo, Math.floor((z - d) / 100)), Math.max(hi, Math.ceil((z + d) / 100))]);
    }
    for (const dx of [-d,0,d]) for (const dz of [-d,0,d]) {
      assert.ok(nearBank({x:x+dx,z:z+dz}), 'load the banks before reaching any site');
    }
    count++;
  }
  // A rectangle around a whole district would also fetch river furniture
  // blocks inland. Check both edges of each column and the empty gaps.
  for (let col = -32; col <= 29; col++) {
    const x = (col + .5) * 500, [lo, hi] = limits.get(col) || [0, 0];
    if (lo === hi) { assert.ok(!nearBank({ x, z: 0 })); continue; }
    for (const [edge, sign] of [[lo, -1], [hi, 1]]) {
      const z = edge * 100;
      assert.ok(nearBank({ x, z }));
      assert.ok(!nearBank({ x, z: z + sign }));
      assert.ok(nearBank({ x, z: z + sign * 120 }, 120));
      assert.ok(!nearBank({ x, z: z + sign * 121 }, 120));
    }
  }
  assert.ok(count > 1000 && !nearBank({x:0,z:0}) && !nearBank({x:-2200,z:9400}));
}
assert.deepEqual(Object.keys(PARKS), Object.keys(scenery));
for (const [id, [R, fetchModule]] of Object.entries(scenery)) {
  assert.deepEqual(SIGHTS[id], PARKS[id]);
  const m = await fetchModule(), [x, z] = env.xz(...PARKS[id]);
  assert.equal(m.id, id);
  const data = await m.load?.(env);
  const sites = m.sites(data, x, z, 1e4, env);
  assert.ok(sites.length);
  for (const s of sites) {
    const edge = Math.hypot(s.x - x, s.z - z) + (s.r || 0) + m.R;
    assert.ok(edge + 40 < R, id + '/' + s.k + ' must start before the first visible site');
    assert.ok(edge + 160 < R + 120, id + '/' + s.k + ' must keep its old exit range');
  }
}

const scene = { userData: {} }, state = { pos: { x: 14000, z: 0 } }, previous = globalThis.__game;
const tick = x => { state.pos.x = x; scene.userData.nearby.step(.5, state.pos); };
const settle = () => new Promise(resolve => setImmediate(resolve));
let starts = 0, entered = 0, left = 0, redraws = 0;
const pending = [], downloads = [], errors = [];
const demo = { id: 'banpo', load: e => e.json('nature/demo.json') };
const sample = { banpo: [300, () => { starts++; return new Promise(resolve => pending.push(() => resolve(demo))); }] };
const delayed = { xz: () => [0, 0], json: (file, signal) => new Promise(resolve => downloads.push({ resolve, signal })) };
const active = [];
globalThis.__game = { st: state, manifest: { origin: {} } };
function attach(m, n, current) {
  entered++;
  active.push([m.id, n, current]);
  return () => { left++; active.pop(); return true; };
}
const stop = followParks(scene, delayed, attach, (...a) => errors.push(a), () => redraws++, sample);
try {
  tick(14000); tick(6000); tick(301);
  assert.equal(starts, 0, 'no park files across town');
  tick(299); tick(20); tick(390);
  assert.equal(starts, 1);
  tick(800); tick(0);
  pending.shift()(); await settle();
  assert.equal(downloads.length, 0, 'a late import never asks for data');
  pending.shift()(); await settle();
  assert.equal(downloads.length, 1);
  state.metro = true; tick(0);
  assert.ok(downloads[0].signal.aborted);
  state.metro = false; tick(0);
  pending.shift()(); await settle();
  downloads.shift().resolve(1);
  downloads.shift().resolve(2); await settle();
  assert.equal(entered, 1);
  assert.equal(active[0][1], 2);
  tick(419); assert.ok(active[0][2]());
  state.pos.x = 1000;
  assert.equal(active[0][2](), false, 'a queued slice is invalid even before the next scan');
  tick(1000); tick(2000);
  assert.deepEqual([left, active.length, redraws], [1, 0, 1]);
  for (let n = 0; n < 5; n++) {
    tick(0); pending.shift()(); await settle();
    downloads.shift().resolve(n); await settle();
    assert.equal(active.length, 1);
    state.metro = true; tick(0);
    assert.equal(active.length, 0);
    state.metro = false;
  }
  tick(0); pending.shift()(); await settle();
} finally {
  stop();
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
assert.ok(downloads[0].signal.aborted);
downloads[0].resolve(99); await settle();
assert.equal(entered, left);
assert.equal(entered, 6);
assert.equal(scene.userData.nearby, undefined);
assert.deepEqual(errors, []);

// One layout per scene across the two different radii. The smaller activity
// can leave and return while the scenery still owns the layout.
{
  const { load } = await import('../public/nature/ttukseom.js');
  const requests = [], scene = { userData: { nature: {} } };
  const json = (key, signal) => new Promise((resolve, reject) => requests.push({ key, signal, resolve, reject }));
  const join = (reader = json) => {
    const a = new AbortController();
    return { ready: load({ scene, signal: a.signal, json: reader }), stop: () => a.abort() };
  };
  const yard = join(), ride = join(null);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].key, 'nature/ttukseom.json');
  ride.stop();
  await assert.rejects(ride.ready, { name: 'AbortError' });
  assert.ok(!requests[0].signal.aborted);
  requests[0].resolve({});
  const again = join();
  assert.equal(await yard.ready, await again.ready);
  yard.stop();
  assert.ok(!requests[0].signal.aborted);
  again.stop();
  assert.ok(requests[0].signal.aborted);
  const failed = join();
  requests[1].reject(Error('offline'));
  await assert.rejects(failed.ready, /offline/);
  const retry = join();
  failed.stop();
  assert.ok(!requests[2].signal.aborted);
  retry.stop();
  assert.ok(requests[2].signal.aborted);
  requests[2].reject(Error('left'));
  await assert.rejects(retry.ready, { name: 'AbortError' });
}
console.log('[PASS] riverside scenery ranges, lazy imports, aborted fetch, rapid return, travel, subway and disposal');
