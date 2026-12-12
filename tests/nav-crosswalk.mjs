// A narrow Seoul street fixture. Only the map knows of the crossing at x=125.
// The junction halo also discounts the asphalt 25 m west of it.
import assert from 'node:assert/strict';
import { plan, walker, cellOf } from '../public/nav/nav.js';

const bytes = new ArrayBuffer(24), d = new DataView(bytes);
d.setUint32(6, 1, true);
d.setInt32(10, 1250, true); d.setInt32(14, 500, true);
d.setInt16(20, 10000, true); d.setUint8(22, 40);
globalThis.document = { baseURI: 'https://example.invalid/' };
globalThis.fetch = async () => ({ ok: true, arrayBuffer: () => bytes, json: () => ({ rows: [[0,0,114,50]] }) });
globalThis.requestAnimationFrame = f => setTimeout(f, 0);

const pos = [], detail = [], idx = [];
function strip(lo, hi, type) {
  const i = pos.length / 3;
  pos.push(0,0,lo, 220,0,lo, 220,0,hi, 0,0,hi);
  detail.push(type,type,type,type);
  idx.push(i,i+1,i+2,i,i+2,i+3);
}
strip(46, 54, 0); strip(42, 46, 1); strip(54, 58, 1);
const norm = pos.map((v, i) => +(i % 3 === 1));
const collider = { _p: new Map([[0, { pos, norm, idx, detail }]]), byChunk: new Map(), extra: [] };
const st = { mode: 'walk', pos: { x: 125, z: 30 }, camYaw: -Math.PI };
const g = { streamer: { collider }, st, keys: new Set(), heightAt: () => 0, coverAt: () => 0 };
let safe = 0;
for (const x of [100,105,110,115,120,125]) {
  const route = await plan(g, x, 43, x, 57, { cache: false });
  assert.ok(route.ok);
  const a = route.pts.findIndex(p => p[1] >= 50);
  const [x1,z1] = route.pts[a-1], [x2,z2] = route.pts[a];
  const mid = x1 + (x2-x1) * (50-z1)/(z2-z1);
  if (Math.abs(mid - 125) <= 2.5) safe++;
}
let calls = 0;
g.traffic = { pedGo() { calls++; return false; } };
const w = walker(g, { pace: true, budget: 1e9 }), trip = w.go(125, 80);
while (w.job.busy) await new Promise(r => setTimeout(r, 1));
const grid = w.job.grid;
assert.equal(grid.cost[cellOf(grid, 125, 50)], 21);
st.pos.z = 45.4;
w.step(1/30); w.run(true);
console.log('Map-only crossing', { safe, calls, waiting: w.waiting, running: w.running });
assert.equal(safe, 6);
assert.ok(calls && w.waiting && !g.keys.size, 'a mapped crossing still has a signal');
g.traffic.pedGo = () => true;
w.step(1/30); w.run(true);
assert.ok(g.keys.has('KeyW') && !w.running, 'walk into the crossing');
w.stop();
assert.equal(await trip, 'stopped');
const remote = await plan(g, 5, 43, 5, 57, { cache: false });
assert.ok(remote.ok, 'missing links must not strand walkers');

// The faster gait needs a clear stretch ahead, not just a sidewalk underfoot.
st.pos = { x: 60, z: 44 };
st.camYaw = -Math.PI / 2;
const along = w.go(180, 44);
while (w.job.busy) await new Promise(r => setTimeout(r, 1));
w.step(1/30);
assert.ok(w.job.pavement && w.job.canRun);
w.job.grid.kind[cellOf(w.job.grid, 67, 44)] = 3;
w.step(1/30);
assert.equal(w.job.pavement, false, 'do not start a short sprint just before the crossing');
w.stop();
await along;
