// node tests/npc-step-spread.mjs
// The citizens' long jobs keep apart: a finished walk graph is handed over one step after its last links, and no path is built in a
// step in which the caller has a long job of its own. The first graph is never held back.
import assert from 'node:assert/strict';
import { sidewalkQueue } from '../public/npc/sidewalk-queue.js';

let clock = 0, work = 0;
function* build(tx, tz, k, pk) { for (let i = 0; i < 3; i++) { work++; clock += 1; yield; } return { tx, tz, pk, chs: [] }; }
function* link(nets) { for (let i = 0; i < 3; i++) { work++; clock += 1; yield; } return new Map(); }
const roads = new Map(), road = (x, z) => { const k = x + ',' + z; return roads.get(k) || roads.set(k, { k }).get(k); };
const q = sidewalkQueue(new Map(), road, build, link, () => clock);
const step = (x, busy) => { const w = work, changed = q.tick(x, 0, true, busy); return { changed, worked: work - w, nets: q.active(x, 0).length }; };

// a busy caller does not delay the first paths
let n = 0, r;
do r = step(0, true); while (!r.changed && ++n < 50);
assert.equal(r.nets, 1, 'first graph while busy');

// with paths on screen a busy step builds nothing
for (let i = 0; i < 5; i++) assert.equal(step(0, true).worked, 0);

// every later graph arrives in a step that did no work, in a busy step too
let graphs = 0;
for (let i = 0; i < 300; i++) {
  r = step(0, i % 7 === 3);
  if (r.changed) { graphs++; assert.equal(r.worked, 0, 'handed over without linking'); }
}
assert.ok(graphs >= 1); assert.equal(r.nets, 9);

// and so across a tile border, where only the tiles left behind go at once
for (let i = 0; i < 300; i++) { r = step(1, false); if (i && r.changed) assert.equal(r.worked, 0); }
assert.equal(r.nets, 9);
console.log('[PASS] walk graphs and long jobs keep apart', { graphs });
