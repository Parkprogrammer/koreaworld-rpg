// Designated banner boards on main road pavements (public/props-ext/banner-boards.js)
//  1. only class 1 to 3 ways at least 8 m wide get candidates, 30 or 60 m back from an end, about 12 % of ends
//  2. banner texts are unique, short enough for a 5.6 m banner, and carry no phone numbers or forbidden punctuation
// Run: node tests/banner-boards.mjs
import assert from 'node:assert/strict';
import { boardSpots, BANNERS } from '../public/props-ext/banner-boards.js';

const way = (c, w, L = 400) => ({ c, w, pts: [[0, 0], [L / 2, 0], [L, 0]] });
let ends = 0, spots = 0;
for (let seed = 0; seed < 2000; seed++) {
  assert.equal(boardSpots(way(4, 12), seed).length, 0, 'class 4 road');
  assert.equal(boardSpots(way(2, 6), seed).length, 0, 'narrow road');
  assert.equal(boardSpots({ ...way(2, 20), bridge: 1 }, seed).length, 0, 'bridge');
  assert.equal(boardSpots(way(2, 20, 40), seed).length, 0, 'short way');
  const S = boardSpots(way(2, 20), seed);
  for (const [x, z, ux, uz, sd] of S) {
    const d = Math.min(x, 400 - x);
    assert.ok(Math.abs(d - 30) < 1e-6 || Math.abs(d - 60) < 1e-6, 'back from the end ' + d);
    assert.equal(z, 0); assert.ok(Math.abs(ux - 1) < 1e-9 && uz === 0); assert.ok(sd === 1 || sd === -1);
  }
  ends += new Set(S.map(s => s[0] < 200)).size; spots += S.length;
}
assert.ok(ends > 330 && ends < 640, 'about 12 % of 4000 ends ' + ends);
assert.equal(new Set(BANNERS.map(b => b[0])).size, BANNERS.length, 'unique texts');
for (const [t] of BANNERS) {
  assert.ok(t.length <= 24, 'fits a banner: ' + t);
  assert.ok(!/\d{2,4}-\d{3,4}/.test(t), 'no phone number: ' + t);
  assert.ok(!/[\u2014\u2013\u00b7]/.test(t), 'no forbidden punctuation: ' + t);
}
console.log('banner-boards: PASS', { ends, spots });
