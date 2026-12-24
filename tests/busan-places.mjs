// The hand built places of Busan: every site builds from any ground, stays inside its cost limit, keeps clear of houses and does nothing far away.
import assert from 'node:assert/strict';
import { shapes, walk, X, Z } from '../public/props-ext/site-kit.js';
import { PLACES } from '../public/props-ext/busan-places.js';
import { hillHome, hillView, VIEW, paintHill } from '../public/structs/hill-paint.js';
import { envelope, profile } from '../public/props-ext/blueline.js';

const LIMIT = 20500; // triangles of one place
const hills = (x, z) => 14 + 5 * Math.sin(x / 60) * Math.cos(z / 45) + 2 * Math.sin((x + z) / 17);
const block = (x, z, w, h, top) => ({ k: 2, top, pts: Float32Array.from([x, z, x + w, z, x + w, z + h, x, z + h]), x0: x, x1: x + w, z0: z, z1: z + h });
for (const [name, lon, lat, radius, load] of PLACES) {
  const { site } = await load(), d = Math.hypot(site.x - X(lon), site.z - Z(lat));
  assert.ok(site.show + d <= radius + 60, `${name}: its file is fetched before it has to show (${site.show} + ${d.toFixed(0)} > ${radius})`);
  // a grid of small houses round the middle, listed under every tile the site asks for
  const list = []; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) list.push(block(site.x + i * 23, site.z + j * 21, 8, 7, hills(site.x + i * 23, site.z + j * 21) + 5));
  const tiles = new Map(); for (const b of list) { const k = Math.floor(b.x0 / 500) + ',' + Math.floor(b.z0 / 500); tiles.set(k, [...(tiles.get(k) || []), b]); }
  for (const [label, ground] of [['hills', hills], ['flat', () => 3]]) {
    const K = shapes(site.x, site.z); site.build(K, { ground, streamer: { collider: { byChunk: tiles } }, THREE: {}, hero: () => undefined });
    assert.ok(K.tris > 200 && K.tris < LIMIT, `${name} on ${label}: ${K.tris} triangles`);
    for (const L of [K.lists.far, K.lists.near]) { assert.ok(L.P.every(Number.isFinite) && L.N.every(Number.isFinite), `${name} on ${label}: finite corners`); assert.ok(L.I.every(i => i < L.P.length / 3), `${name}: indices in range`); }
    assert.ok(K.solids.every(s => s.pts.every(Number.isFinite) && s.x1 > s.x0 && s.z1 > s.z0), `${name}: solids`);
  }
  assert.ok(site.probes.length >= 3 && site.probes.every(([x, z]) => Math.hypot(x - site.x, z - site.z) < site.show), `${name}: probes near the site`);
}
// blueline: no steep climbs, cabins always clear of the ground
assert.deepEqual(envelope([0, 10, 0], 10, .1), [9, 10, 9]);
const L = profile(hills);
for (let i = 1; i < L.n; i++) { assert.ok(Math.abs(L.sky[i] - L.sky[i - 1]) < 8 * .036); assert.ok(L.sky[i] - L.G(i, -3.7) > 4 && L.sky[i] - L.tram[i] > 5.5); }
// paint: only houses of the village, deterministic, the statue looks over a free slope
assert.ok(hillHome(179230, 273950) && !hillHome(181000, 273950));
assert.ok([5, 12, 20].some(d => hillView(VIEW.x + VIEW.ux * d, VIEW.z + VIEW.uz * d) > 0));
const paint = (x, z) => { const w = [.4, .4, .4], r = [.3, .3, .3]; paintHill(w, r, x, z, 5); return [...w, ...r]; };
assert.deepEqual(paint(179230, 273950), paint(179230, 273950)); assert.deepEqual(paint(181000, 273950), [.4, .4, .4, .3, .3, .3]);
assert.equal(walk([[0, 0], [10, 0]], 5).length, 2);
console.log('busan-places ok');
