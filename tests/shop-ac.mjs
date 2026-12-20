// Shop outdoor air conditioner units (public/props-ext/shop-ac.js): which wall face a unit goes on
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { frontFace, share } from '../public/props-ext/shop-ac.js';

// a 12 x 10 m shop building; street (road) along its south side at z = 14 to 20 with a 4 m pavement, a 1 m gap to a neighbour on the east
const P = [0, 0, 12, 0, 12, 10, 0, 10];
const road = (x, z) => z >= 14 && z <= 20;
const free = (x, z) => !road(x, z) && !(x >= 0 && x <= 12 && z >= 0 && z <= 10) && !(x >= 13 && x <= 30);
for (const Q of [P, [0, 0, 0, 10, 12, 10, 12, 0]]) {
  const f = frontFace(Q, 6, 5, free, road);
  assert.ok(f, 'a street face');
  const [ax, az, ux, uz, nx, nz, t] = f;
  assert.ok(Math.abs(nz - 1) < 1e-9, 'faces the street (south, +z)');
  assert.ok(Math.abs(az + uz * t - 10) < 1e-9 && Math.abs(ax + ux * t - 6) < 1e-9, 'nearest point of that face');
}
// shop point near the back: still the street face, not the back yard (no road within 10 m there)
const back = frontFace(P, 6, 1, free, road);
assert.ok(back && back[5] > .99, 'back yard is not a front');
// no street within 10 m: none
assert.equal(frontFace(P, 6, 5, free, () => false), null);
// the street face blocked by a neighbour right against it: none
assert.equal(frontFace(P, 6, 5, (x, z) => free(x, z) && !(z > 10 && z < 12), road), null);
assert.equal(share(0), .45); assert.equal(share(2), .3); assert.equal(share(6), 0);
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('acu?.dispose()'));
console.log('shop-ac: PASS');
