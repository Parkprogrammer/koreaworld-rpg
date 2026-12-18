// Storm drain grates and manhole covers in the road (public/props-ext/road-covers.js)
//  1. grates on both edges of class 1 to 5 ways about every 25 m, against the kerb, along the road
//  2. manholes about every 45 m inside the carriageway, a square vault cover at about one in four
//  3. nothing on bridges, tunnels, footways, or within 5 m of a segment end
// Run: node tests/road-covers.mjs
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { coverSpots, KIND } = await import('../public/props-ext/road-covers.js');

let gr = 0, mh = 0, vt = 0;
for (let seed = 0; seed < 300; seed++) {
  const w = { c: 3, w: 10, pts: [[0, 0], [500, 0]] };
  for (const [x, z, yaw, k] of coverSpots(w, seed)) {
    assert.ok(x >= 5 && x <= 495, 'away from the ends ' + x);
    assert.ok(Math.abs(yaw) < 1e-9 || Math.abs(Math.abs(yaw) - Math.PI) < 1e-9 || Math.abs(yaw) < 1e-6, 'along the road');
    if (k === 1) { gr++; assert.ok(Math.abs(Math.abs(z) - (5 - .34)) < 1e-6, 'grate against the kerb ' + z); }
    else { k ? vt++ : mh++; assert.ok(Math.abs(z) <= 5 - 1.1 + 1e-9, 'cover inside the carriageway ' + z); }
  }
  for (const c of [6, 7, 0]) assert.equal(coverSpots({ c, w: 6, pts: [[0, 0], [300, 0]] }, seed).length, 0, 'class ' + c);
  assert.equal(coverSpots({ c: 2, w: 12, bridge: 1, pts: [[0, 0], [300, 0]] }, seed).length, 0, 'bridge');
  assert.equal(coverSpots({ c: 2, w: 12, ys: [1, 1], pts: [[0, 0], [300, 0]] }, seed).length, 0, 'tunnel or deck');
}
// per 500 m way: grates 2 x 20 x 0.88 = about 35, manholes + vaults about 11
assert.ok(gr / 300 > 30 && gr / 300 < 40, 'grates per 500 m ' + (gr / 300).toFixed(1));
assert.ok((mh + vt) / 300 > 9 && (mh + vt) / 300 < 12.5, 'covers per 500 m ' + ((mh + vt) / 300).toFixed(1));
assert.ok(vt / (mh + vt) > .18 && vt / (mh + vt) < .32, 'vault share');
assert.equal(KIND.length, 3);
console.log('road-covers: PASS', { grates: gr, manholes: mh, vaults: vt });
