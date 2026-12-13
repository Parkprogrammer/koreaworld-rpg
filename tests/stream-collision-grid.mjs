import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ChunkCollider } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-format.js';

// Actual footprints from a dense Seoul neighborhood. Count grids, not VM-dependent time.
const collider = new ChunkCollider(), center = { x: -8250, z: 8750 };
let count = 0;
for (let tx = -18; tx <= -16; tx++) for (let tz = 16; tz <= 18; tz++) {
  const bytes = fs.readFileSync(new URL('../public/chunks/c_' + tx + '_' + tz + '.bin', import.meta.url));
  const list = decodeChunk(new Uint8Array(bytes).buffer).buildings.map(({ pts, h }) => {
    const x = pts.filter((_, i) => !(i % 2)), z = pts.filter((_, i) => i % 2);
    return { pts, x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z), top: h };
  });
  count += list.length;
  collider.setChunk(tx + ',' + tz, list);
}
collider.roofAt(center.x, center.z, Infinity);
collider.hits(center, 1);
const grids = [...collider.byChunk.values(), ...collider._gn?.values() || []].filter(l => collider._bg.get(l)?.m).length;
console.log('Seoul footprints', count, 'grids on first roof and street contact', grids);
assert.equal(grids, 1);

// Footprints may protrude over the nominal chunk edge. Ground queries exclude roof props.
const box = (x, top, o) => ({ pts: [x,10,x+4,10,x+4,14,x,14], x0:x, x1:x+4, z0:10, z1:14, top, ...o });
const near = { x: 503, z: 12 };
const chunk = Array.from({ length: 64 }, (_, i) => box(i, 3));
chunk.push(box(501, 10, { bx: 501 }));
collider.setChunk('0,0', chunk);
assert.equal(collider.roofAt(near.x, near.z, Infinity), 10);
assert.equal(collider.hits(near, .3), false);
assert.ok(!collider.push({ ...near }, .3));
collider.setChunk('0,0', [...chunk, box(501, 8)]);
assert.equal(collider.hits(near, .3), true);
assert.equal(collider.hits({ x: 506, z: 12 }, 1.1), true);
assert.ok(collider.push({ ...near }, .3));
collider.setChunk('0,0', null);
assert.equal(collider.roofAt(near.x, near.z, Infinity), -Infinity);
console.log('[PASS] Shared collision grid with cross-chunk overhangs, radius and eviction');
