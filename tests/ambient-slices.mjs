#!/usr/bin/env node
// Far crowd paths over squares, parks and yards are found a slice a frame (public/npc/ambient-crowd.js plazaChains, yardChains). However
// thin the slices, the paths are the ones found in one go, no slice runs past its budget by more than a sample, nobody can turn in to a
// half joined path, and a footway added late is still read.
// node tests/ambient-slices.mjs
import assert from 'node:assert/strict';
import { plazaChains, yardChains, ambRand } from '../public/npc/ambient-crowd.js';

const chain = (pts, c, zn) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn, tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
const late = { c: 6, w: 2, pts: [[300, 118], [300, 200]] };
const city = () => ({ tx: 0, tz: 0, chs: [chain([20, 100, 240, 100], 1, 'subway'), chain([260, 100, 470, 104], 1, 'commercial'), chain([20, 300, 470, 300], 3, 'residential')],
  fw: [{ c: 6, w: 2, pts: [[60, 104], [60, 180], [200, 190], [200, 104]] }, { c: 5, w: 4, pts: [[100, 305], [100, 390], [180, 392], [180, 305]] }, { c: 6, w: 2, pts: [[200, 190], [330, 260], [330, 297]] }] });
// The clock moves only when the ground is asked, so a slice's length is the number of samples it took.
let t = 0, asked = 0; performance.now = () => t;
const ask = v => { t += 1; asked++; return v; };
const pave = (x, z) => ask(z > 100 && z < 140 && x > 30 && x < 420 && !(x > 150 && x < 165)), A = { CS: 500, ground: () => 0, park: x => x < 400, foot: (x, z) => ask(!(x > 110 && x < 125)) };
// A whole net in slices of `ms`; add: the late footway comes in as soon as the paths are being joined up.
function find(ms, add) {
  const net = city(), rnd = ambRand(4), out = []; let r, slices = 0, longest = 0;
  const slice = f => { const a = t; r = f(); longest = Math.max(longest, t - a); out.push(...r); slices++; assert.ok(slices < 1e4, 'comes to an end'); };
  do slice(() => plazaChains(net.chs, pave, () => 0, rnd, ms)); while (r.more);
  const squares = net.chs.map(c => c._pz?.length | 0);
  do {
    if (add && net._ydI === 3 && net.fw.length === 3) net.fw.push(late);
    slice(() => yardChains(net, A, ms));
    if (r.more && !out.some(c => c.yd)) assert.deepEqual(net.chs.map(c => c._pz?.length | 0), squares, 'no way in before the paths are joined up');
  } while (r.more);
  return { net, out, slices, longest };
}
const text = ({ net, out }) => { const all = [...net.chs, ...out], id = new Map(all.map((c, i) => [c, '#' + i])); return all.map(c => JSON.stringify(c, (k, v) => v !== c && id.get(v) || (ArrayBuffer.isView(v) ? [...v] : v))).join('\n'); };
const whole = find(Infinity);
assert.equal(whole.slices, 2); assert.ok(whole.out.filter(c => c.plaza).length > 5 && whole.out.filter(c => c.yd).length > 4, 'the sample town has squares and yards');
for (const ms of [1, 7, 60]) {
  const cut = find(ms);
  assert.ok(cut.slices > 4 && text(cut) === text(whole), 'same paths in slices of ' + ms);
  assert.ok(cut.longest <= ms + 60, `a slice of ${ms} took ${cut.longest}`); // one step across a square asks up to 30 times, a line over it about as often
}
const more = find(Infinity); more.net.fw.push(late); const again = yardChains(more.net, A);
assert.ok(again.length > 0, 'a footway added afterwards is read');
performance.now = () => t += .3; // the clock moves in the joining phase too
const mid = find(.4, true);
assert.equal(mid.net._ydI, 4); assert.equal(mid.out.filter(c => c.yd).length, whole.out.filter(c => c.yd).length + again.length, 'and so is one that comes in the middle');
console.log(`[ambient-slices] ${whole.out.length} paths, the same in one go and in ${find(1).slices} slices`);
