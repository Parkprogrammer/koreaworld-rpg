// Seoul small parks (public/props-ext/small-parks-seoul.js): data file and outline helpers
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { area, edgeD, axis, plan, edgeWalk } from '../public/props-ext/small-parks-seoul.js';

const J = JSON.parse(fs.readFileSync(new URL('../public/data/seoul-small-parks.json', import.meta.url), 'utf8'));
assert.ok(J.p.length > 2000, 'parks ' + J.p.length);
assert.match(J.src, /ODbL/);
assert.ok(/estimat/i.test(J.note));
for (const [nm, a, P] of J.p) {
  assert.ok(P.length >= 6 && P.length % 2 === 0, nm);
  assert.ok(a >= 300 && a <= 30000, nm + ' ' + a);
  assert.ok(Math.abs(area(P) - a) < Math.max(80, a * .25), nm + ' simplified area ' + area(P) + ' vs ' + a);
}
// a 40 x 20 m park, both windings
const Pa = [0, 0, 40, 0, 40, 20, 0, 20], Pb = [0, 0, 0, 20, 40, 20, 40, 0];
assert.equal(area(Pa), 800);
assert.equal(edgeD(20, 10, Pa), 10);
assert.ok(Math.abs(Math.abs(axis(Pa)) - Math.PI / 2) < 1e-9, 'longest edge along x');
for (const P of [Pa, Pb]) {
  const w = edgeWalk(P, 7, 1.8);
  assert.ok(w.length >= 14, 'edge points ' + w.length);
  for (const [x, z, yaw] of w) {
    assert.ok(x > 0 && x < 40 && z > 0 && z < 20, 'inside ' + x + ',' + z);
    const d = Math.min(x, 40 - x, z, 20 - z);
    assert.ok(d > 1 && d < 1.8 + 1e-9, 'set in about 1.8 m: ' + d);
    // facing in: a step along the yaw lands inside
    const fx = x + Math.sin(yaw), fz = z + Math.cos(yaw);
    if (Math.abs(d - 1.8) < 1e-9 && Math.min(x, 40 - x, z, 20 - z, 5) === Math.min(x, 40 - x, z, 20 - z) && [x, 40 - x, z, 20 - z].filter(v => v < 3).length === 1) assert.ok(edgeD(fx, fz, P) > d, 'faces in');
  }
}
const small = plan([0, 0, 20, 0, 20, 20, 0, 20], 1), big = plan([0, 0, 100, 0, 100, 60, 0, 60], 1);
assert.equal(small.yard, false, 'no exercise yard under 1,000 m2');
assert.equal(small.benches, 2);
assert.equal(big.benches, 6);
let yards = 0; for (let s = 0; s < 400; s++) yards += plan([0, 0, 100, 0, 100, 60, 0, 60], s).yard;
assert.ok(yards > 260 && yards < 340, 'about 75 % of big parks get a yard: ' + yards);
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('sp?.dispose()'));
console.log('small-parks-seoul: PASS (' + J.p.length + ' parks)');
