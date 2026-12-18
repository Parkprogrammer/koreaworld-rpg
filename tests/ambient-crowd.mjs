#!/usr/bin/env node
// Far street crowd (public/npc/ambient-crowd.js): density target, keep right, walk light, spacing, cost. Synthetic pavement grid.
// node tests/ambient-crowd.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, weidmann, AMB } from '../public/npc/ambient-crowd.js';

let sd = 12345; const rand = () => ((sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296);
// A 4 x 4 block grid (120 m blocks), pavement both sides of every street, crossings at every corner.
const chain = (pts, c = 2) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
const B = 120, W = 9, chs = [];
for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
  const x0 = (k - 2) * B + W, x1 = (k - 1) * B - W, zz = (r - 2) * B + s * W;
  chs.push(Object.assign(chain([x0, zz, x1, zz]), { ax: 'x', r, k, s }));
  const z0 = (k - 2) * B + W, z1 = (k - 1) * B - W, xx = (r - 2) * B + s * W;
  chs.push(Object.assign(chain([xx, z0, xx, z1]), { ax: 'z', r, k, s }));
}
// link chain ends that lie within 2 W + 1 (corner turns and crossings): crossing when the line goes over a street centre
const ends = []; for (const c of chs) for (const e of [0, 1]) ends.push([c, e, e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1]]);
for (const [A, ea, ax, az] of ends) for (const [Bc, eb, bx, bz] of ends) {
  if (A === Bc) continue;
  const d = Math.hypot(ax - bx, az - bz); if (d > 2 * W + .5) continue;
  const cross = Math.abs(Math.round(ax / B) * B - ax) < W + .1 && Math.abs(Math.round(ax / B) * B - bx) < W + .1 && Math.sign(ax - Math.round(ax / B) * B) !== Math.sign(bx - Math.round(bx / B) * B)
    || Math.abs(Math.round(az / B) * B - az) < W + .1 && Math.sign(az - Math.round(az / B) * B) !== Math.sign(bz - Math.round(bz / B) * B) && Math.abs(Math.round(az / B) * B - bz) < W + .1;
  (ea ? A.n1 : A.n0).push([Bc, eb, cross]);
}
// signal: x-direction crossings walk in the first 30 s of a 60 s cycle, z-direction in the second half
let T = 0;
const green = (dx, dz) => (Math.abs(dx) > Math.abs(dz)) === (T % 60 < 30) && (T % 60) % 30 < 25; // 5 s of the 30 count as flashing (no start)
let redStarts = 0, crosses = 0;
const E = {
  nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => .3, ground: () => 0,
  walk: (mx, mz, dx, dz) => green(dx, dz),
  red: (mx, mz, dx, dz) => !green(dx, dz),
};
const N = 360, sim = createAmbientSim(N, rand);
const dt = 1 / 30;
let keep = 0, keepN = 0, close = 0, pairsN = 0, worst = 0;
const t0 = performance.now(); let frames = 0;
for (let f = 0; f < 30 * 240; f++) {
  T += dt; const a = performance.now(); sim.frame(dt, E); worst = Math.max(worst, performance.now() - a); frames++;
  if (f > 30 * 20 && f % 15 === 0) {
    const { x, z, ch, st, d, lat, s, mate } = sim;
    const idx = []; for (let i = 0; i < N; i++) if (ch[i] && st[i] === 1) idx.push(i);
    for (const i of idx) if (mate[i] < 0) { keepN++; if (lat[i] * d[i] > .05) keep++; }
    for (let p = 0; p < idx.length; p++) for (let q = p + 1; q < idx.length; q++) {
      const i = idx[p], j = idx[q]; if (ch[i] !== ch[j]) continue; pairsN++;
      if (Math.hypot(x[i] - x[j], z[i] - z[j]) < .38) close++;
    }
  }
}
const ms = (performance.now() - t0) / frames, S = sim.stats;
const totalL = chs.reduce((t, c) => t + c.l, 0);
console.log(`[ambient] live ${sim.live}/${S.target} (chains ${Math.round(totalL)} m), keepRight ${(keep / keepN * 100).toFixed(1)}%, close pairs ${close}/${pairsN}, crossings ${S.crossings}, red starts ${S.redStarts}, left ${S.left}, ${ms.toFixed(3)} ms/frame (worst ${worst.toFixed(1)})`);
assert.ok(S.target === Math.min(N, Math.round(totalL * .3)) || S.target > 300, `target ${S.target}`);
assert.ok(sim.live >= S.target * .9 && sim.live <= S.target * 1.12 + 4, `live ${sim.live} near target ${S.target}`);
assert.ok(keep / keepN > .65, 'most people keep right');
assert.ok(S.crossings > 50, `people cross streets (${S.crossings})`);
assert.equal(S.redStarts, 0, 'nobody starts crossing on red or flashing');
assert.ok(close / Math.max(1, pairsN) < .01, `people do not walk through each other (${close} of ${pairsN})`);
assert.ok(ms < 1.2, `cost ${ms.toFixed(3)} ms per frame for ${sim.live} walkers`);
// Weidmann: free at low density, slow in a crush
assert.ok(weidmann(.1) > .97 && weidmann(2) < .65 && weidmann(4.5) < .15);
// Determinism
const run = () => { let q = 7; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296); const m = createAmbientSim(64, r); T = 0; for (let f = 0; f < 600; f++) { T += dt; m.frame(dt, E); } return Array.from(m.x).join(); };
assert.equal(run(), run(), 'same seed, same crowd');
assert.ok(AMB.rIn >= 25 && AMB.rOut <= 260);
console.log('[ambient] ok');
