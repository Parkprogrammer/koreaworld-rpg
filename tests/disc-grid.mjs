// The platform lookup grid (src/disc-grid.js) never leaves out a disc that holds the point, and keeps index order.
// node tests/disc-grid.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { discGrid } from '../src/disc-grid.js';

let seed = 20261223; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
let points = 0, holding = 0, tested = 0, all = 0;
for (const [n, span, rMax, cell] of [[400, 30000, 220, 64], [60, 900, 400, 64], [900, 250000, 60, 64], [300, 5000, 5, 16], [1, 10, 3, 64]]) {
  const items = Array.from({ length: n }, () => ({ x: (rnd() - .5) * span, z: (rnd() - .5) * span, r: rnd() * rMax }));
  const at = discGrid(items, cell);
  for (let k = 0; k < 40000; k++) {
    // half the points near a disc edge, half anywhere
    const e = items[(rnd() * n) | 0], a = rnd() * 6.2832, d = e.r * (.9 + .2 * rnd());
    const x = k & 1 ? e.x + Math.cos(a) * d : (rnd() - .5) * span * 1.1, z = k & 1 ? e.z + Math.sin(a) * d : (rnd() - .5) * span * 1.1;
    const near = at(x, z) || []; points++; tested += near.length; all += n;
    for (let i = 1; i < near.length; i++) assert.ok(near[i] > near[i - 1], 'indices ascend');
    for (let i = 0; i < n; i++) {
      const lx = x - items[i].x, lz = z - items[i].z;
      if (!(lx * lx + lz * lz > items[i].r * items[i].r)) { holding++; assert.ok(near.includes(i), `disc ${i} holds ${x},${z} but the grid left it out`); }
    }
  }
}
assert.equal(discGrid([{ x: 0, z: 0, r: 5 }])(NaN, 0), undefined, 'a point that is not a number meets no disc');
assert.deepEqual(discGrid([{ x: 0, z: 0, r: 5 }, { x: 1e6, z: 0, r: NaN }])(123456, 9), [0, 1], 'an item without a finite size keeps the full test');
const src = fs.readFileSync(new URL('../src/landmarks/index.js', import.meta.url), 'utf8');
assert.ok(/const platNear = discGrid\(platE\);/.test(src) && src.includes('for (const index of platNear(x, z) || []) {'), 'platformAt reads its candidates from the grid');
console.log(`[PASS] disc-grid: ${points} points, ${holding} holding discs all found, ${(tested / all * 100).toFixed(2)}% of the discs tested`);
