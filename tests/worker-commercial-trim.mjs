// Same frontage, two seeds that used to emit blank upper-floor and rooftop ads.
// Exercise worker output, including the floor and bay grid sent to the wall shader.
import assert from 'node:assert/strict';
import { encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

let msg;
globalThis.self = { postMessage(v) { msg = v; } };
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 500 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });

function frontage(x, h, z = 0) {
  const pts = [x - 8, z + 39, x + 8, z + 39, x + 8, z + 51, x - 8, z + 51];
  const buffer = encodeChunk(0, z / 500, [{ k: 3, h, pts }], [{ c: 4, w: 6, pts: [x - 18, z + 55, x + 18, z + 55] }]);
  self.onmessage({ data: { type: 'build', lod: 'near', buffer } });
  assert.equal(msg.type, 'built', msg.message);
  assert.equal(msg.shop.pos.length, 12, 'one shop wall available to the real sign planner');
  assert.ok(Math.abs(msg.coll[0].top - h) < .001);
  assert.ok(!msg.det.uv.some((v, i) => i % 2 && v >= -2 && v <= -1), 'no discarded glyph planes');
  return msg;
}

const roof = frontage(24, 16.4);
assert.ok(!roof.det.pos.some((v, i) => i % 3 === 1 && v > 17.41 && roof.det.pos[i + 1] > 50), 'only the parapet above the shop');
for (const h of [16.4, 17.9]) {
  const { coll, det, wall } = frontage(20, h);
  assert.deepEqual(coll[0].sg, [2], 'keep the same wall reserved for AC clearance');
  const top = h - .9, floor = top / 5;
  const bays = [];
  for (let i = 0; i < wall.pos.length; i += 3)
    if (wall.norm[i + 2] > .99 && Math.abs(wall.pos[i + 1] - top) < .001 && wall.uv[i / 3 * 2 + 1] > 1) bays.push(wall.uv[i / 3 * 2]);
  const n = Math.max(...bays) - Math.min(...bays);
  assert.equal(n, 5, 'fixture wall spans five window bays');
  const courses = new Map();
  for (let i = 0; i < det.pos.length; i += 3) {
    const [x, y, z] = det.pos.subarray(i, i + 3);
    if (z < 51 || y >= top) continue;
    const f = Math.round(y / floor);
    assert.ok(Math.abs(y - f * floor) < .16, 'narrow sill stays between glazed floors');
    assert.ok(z < 51.02, 'glass lettering at 2 cm stays in front');
    const rgb = det.col.subarray(i, i + 3);
    assert.ok(Math.max(...rgb) - Math.min(...rgb) < .12, 'low-chroma metal');
    if (z > 51) {
      const bay = (x - 12) / 16 * n;
      assert.ok(Math.abs(bay - Math.round(bay)) < .001);
      if (!courses.has(f)) courses.set(f, new Set());
      courses.get(f).add(Math.round(bay));
    }
  }
  assert.deepEqual([...courses.keys()].sort(), [2, 3, 4]);
  for (const ends of courses.values()) assert.deepEqual([...ends].sort(), [1, 4], 'aligned with the same piers on each floor');
}

// At 340 km from the origin a Float32 step is 31.25 mm. A nominal 15 mm
// projection onto this axis would collapse into the wall and flicker.
const far = frontage(28, 16.4, 340000);
const projected = new Set();
for (let i = 0; i < far.det.pos.length; i += 3) {
  const [, y, z] = far.det.pos.subarray(i, i + 3);
  if (z > 340051 && y < 15.5) projected.add(Math.round(y / 3.1));
}
assert.deepEqual([...projected].sort(), [2, 4], 'far sills project but leave the third floor window lettering clear');
console.log('worker-commercial-trim OK');
