// Banpo Hangang Park, Dalbit Square. Run with node tests/nature-dalbit.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../public/nature/banpo.js';
import * as P from '../public/nature/han-park.js';
import { LOW, sculpt } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

const { x, z, r } = B.DISC;
const park = await P.load({ json: async f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url))) });
const square = P.sites(park, x, z, 10).find(s => s.kind === 16);
const places = B.sites(await B.load(), x, z, 42).filter(s => s.kind === 'disc' || s.kind === 'canopy');
assert.deepEqual(places.filter(s => s.kind === 'canopy').map(s => s.count).sort(), [2, 3]);
assert.equal(B.sites(places, x + 500, z, B.R).length, 0);
for (const low of [false, true]) {
  // The ground on the west side is higher. The old platform cleared the lower approach by
  // over half a metre and its crossed rectangles missed the edge along several radii.
  const H = (a, b) => 4.45 - .01 * (a - x) + .005 * (b - z);
  const reg = createSolids(), bodies = [], poles = [];
  let tris = 0;
  for (const s of [square, ...places]) {
    const out = {
      far: sculpt(), near: sculpt(), coll: [], ways: [], text() {},
      solid(a, b, radius, top) { poles.push([a, b, radius, top]); },
      path(a, b, y, angle, profile, w) {
        const c = Math.cos(angle), d = -Math.sin(angle);
        for (const { t, parts } of strip(profile, w)) this.ways.push([parts, a + t * c, y, b + t * d, c, d]);
      },
    };
    for (const _ of (s === square ? P : B).build(s, { H, low, road: () => null }, out));
    for (const g of [out.far.done(s.x, s.z), out.near.done(s.x, s.z)]) {
      assert.ok(g.p.every(Number.isFinite)); tris += g.n / 3;
    }
    if (s === square) assert.equal(out.coll.length, 0, 'treads replace all of the old individual seat walls');
    for (const [parts, ...at] of out.ways) {
      const b = reg.add(parts); reg.move(b, ...at); bodies.push(b);
    }
  }
  assert.equal(poles.length, 10);
  assert.ok(poles.every(([a, b, , y]) => y - H(a, b) >= 2.5 && reg.top(a, b, Infinity) < H(a, b) + .1));
  assert.ok(tris > 0 && tris * 3 <= LOW, 'the entire group fits the low-spec mesh');
  const y = reg.top(x, z, Infinity);
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24, c = Math.cos(angle), d = Math.sin(angle);
    const a = x + (r + .4) * c, b = z + (r + .4) * d;
    assert.ok(y > H(a, b) && y < H(a, b) + .48);
    assert.equal(reg.top(x + (r - .12) * c, z + (r - .12) * d, Infinity), y);
    assert.equal(reg.push({ x: a, z: b }, .4, H(a, b) + .5, H(a, b) + .5, {}), null);
  }
  const rows = bodies.filter(b => b.parts.length === 8);
  assert.ok(rows.length >= 20);
  for (const bay of rows) {
    let prev;
    for (const { pts } of bay.parts) {
      const p = reg.place(bay, [0, 0, 0]);
      for (const [u, v] of pts) { p.x += (bay.fz * u + bay.fx * v) / pts.length; p.z += (bay.fz * v - bay.fx * u) / pts.length; }
      const h = reg.topOf(bay, p.x, p.z, Infinity);
      assert.ok(Number.isFinite(h) && h < H(p.x, p.z) + 1);
      if (prev !== undefined) assert.ok(h - prev < .18, 'no tall step onto the next tread');
      prev = h;
    }
  }
  for (const b of bodies) reg.remove(b);
  assert.equal(reg.top(x, z, Infinity), -Infinity);
  console.log('[PASS] Dalbit Square', { low, tris, bays: rows.length, poles: poles.length });
}
