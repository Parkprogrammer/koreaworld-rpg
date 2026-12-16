// The 7 m estimated house split the plaza and hid the Fashion Park shopfronts.
// Fit the existing slot to the plinth of the GLB. Keep indices, roads and signs.
// OSM © OpenStreetMap contributors, ODbL 1.0. Ways 492722395 and 926264165
// share the edge between nodes 3233948866 and 4847110646. In the station axes
// (yaw .728), that is z = 106.957 - .07475 x. The depth and height of this
// ground-floor backing behind the glass are estimates. See gen_a56_yongsan_station.py.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';

const file = name => new URL('../public/' + name, import.meta.url);
const chunk = file('chunks/c_-3_8.bin'), instances = file('data/arch-inst/-3_8.bin');
const index = file('data/arch-map/index.json'), catalog = file('data/building-archetypes.json');
const src = readFileSync(chunk), inst = readFileSync(instances), archive = JSON.parse(readFileSync(index));
const hash = b => createHash('sha256').update(b).digest();
const { tx, tz, buildings, roads } = decodeChunk(src);
const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert.ok(src.equals(encode()));
const ref = archive.chunks['c_-3_8.bin'];
assert.equal(ref.chunkSha256, hash(src).toString('hex'));
assert.ok(inst.subarray(16, 48).equals(hash(src)));
assert.equal(inst.readUInt16LE(14), buildings.length);
const b = buildings[199], xy = Array.from(b.pts, v => Math.round(v * 10) / 10);
const old = [-1044.2, 4096.1, -1078.6, 4127.6, -1081.3, 4124.9, -1046.1, 4094.1];
const target = [-1047.4, 4092.2, -1080.3, 4126.2, -1083.7, 4122.2, -1048.6, 4091.0];
// The two residential shells bisected the photographed entrance stairs
// (Wikimedia Commons, File:Yongsansta01.jpg) and OSM steps 406447428,
// level 0 to 3. Keep the ground route clear below the visual landing.
// As in hide-buildings, coalesce vertices without changing slots or bytes.
// Place both points INSIDE the existing support, so even a point collider
// cannot obstruct the plaza. The exact support depth and width are estimates.
const point = (n, x, z) => Array.from({ length: n }, (_, i) => i % 2 ? z : x);
const steps = [
  [193, 2, point(44, -1154.1, 4131.3), 'e8f3df2a7e9e15d8523a90a13eee3df6293895b362ae008fec4f1b6530a97186'],
  [195, 2, point(8, -1157.2, 4133.7), 'fceccdc4a75066a6dae2e21aa11f466e37a95e0502559936fdbe25d8cf0c208e'],
  [196, 3, [-1145.5, 4129.4, -1159.5, 4142, -1164.7, 4135.8, -1150.8, 4123.3], '863442a7d3d587fab5d339c917f84c5fb8b9280608ee3d747c5c8ead8b94c991'],
];
const keep = [], stale = [];
assert.equal(inst.length, 48 + 28 * inst.readUInt16LE(12));
for (let o = 48; o < inst.length; o += 28) {
  const id = inst.readUInt16LE(o + 26);
  if (id === 199 || id === 195) {
    assert.equal(inst.readUInt16LE(o + 24), id === 199 ? 8 : 2);
    stale.push(id);
  } else {
    assert.ok(id !== 193 && id !== 196);
    keep.push(inst.subarray(o, o + 28));
  }
}
const shop = b.k !== 3;
assert.equal(b.hEst, 1);
assert.deepEqual(xy, shop ? old : target);
assert.equal(b.k, shop ? 2 : 3);
assert.equal(b.h, shop ? 7 : 5.4);
if (shop) Object.assign(b, { pts: target, k: 3, h: 5.4 });
const stairs = !isHiddenFootprint(buildings[195].pts);
for (const [id, k, pts, before] of steps) {
  const item = buildings[id], current = Array.from(item.pts, v => Math.round(v * 10) / 10);
  assert.equal(item.k, k);
  assert.equal(item.h, 7);
  if (stairs) {
    assert.equal(hash(JSON.stringify(current)).toString('hex'), before);
    item.pts = pts;
  } else assert.deepEqual(current, pts);
}
assert.deepEqual(stale.sort(), [stairs && 195, shop && 199].filter(Boolean));
if (shop || stairs) {
  assert.ok(!process.argv.includes('--check'), 'Yongsan Station plaza is out of sync');
  const out = encode(), sha = hash(out);
  assert.equal(out.length, src.length);
  ref.chunkSha256 = sha.toString('hex');
  // ?arch=1: commercial storefronts retain their original geometry. The
  // archived clustering assignments remain intact, as in filter-arch-storefronts.
  sha.copy(inst, 16);
  inst.writeUInt16LE(keep.length, 12);
  const cat = JSON.parse(readFileSync(catalog)), m = cat.instanceData;
  const counts = new Map(cat.archetypes.map(a => [a.id, a.activatedAdditional]));
  // Only the shop is counted as storefront protection. A hidden building
  // changes the active instance count, not the number of protected shops.
  updateArchStorefrontCoverage(cat, counts, shop ? { commercial: 1 } : {},
    m.records - stale.length, m.files, m.bytes - 28 * stale.length);
  writeFileSync(chunk, out);
  writeFileSync(instances, Buffer.concat([inst.subarray(0, 48), ...keep]));
  writeFileSync(index, JSON.stringify(archive));
  writeFileSync(catalog, JSON.stringify(cat, null, 2) + '\n');
}
