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
// level 0 to 3. Keep the level route open beside the raised entrance.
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
// Recess the support into the glazed doors at the head of the stairs.
// Extend the existing wall up inside the opaque hall to keep the player
// on the upper landing: the entrance has no playable interior.
const entrance = [-1146, 4124.9, -1162, 4139.2, -1164.7, 4135.8, -1148.9, 4121.6];
const stairs = !isHiddenFootprint(buildings[195].pts), align = Math.round(buildings[196].h * 10) !== 142;
for (const [id, k, pts, before] of steps) {
  const item = buildings[id], current = Array.from(item.pts, v => Math.round(v * 10) / 10);
  assert.equal(item.k, k);
  if (id === 196 && !align) {
    assert.equal(item.hEst, 1);
    assert.deepEqual(current, entrance);
    continue;
  }
  assert.equal(item.h, 7);
  if (stairs) {
    assert.equal(hash(JSON.stringify(current)).toString('hex'), before);
    item.pts = pts;
  } else assert.deepEqual(current, pts);
}
assert.deepEqual(stale.sort(), [stairs && 195, shop && 199].filter(Boolean));
if (align) Object.assign(buildings[196], { pts: entrance, h: 14.2, hEst: 1 });

// The 16.0 m plaza is .792 m above the GLB origin. The upper doors
// and railings follow plaza_entrance() in gen_a56_yongsan_station.py.
// Unlike coll, platformAt uses world-aligned offsets even on a rotated
// building. Both sides of each seam must use exactly the same vertices.
const metaFile = file('data/landmarks-meta.json'), meta = JSON.parse(readFileSync(metaFile));
const lm = meta.meta.find(e => e.id === 'yongsan-station');
assert.equal(lm.ry, .728);
const c = Math.cos(lm.ry), s = Math.sin(lm.ry);
const mm = v => Math.round(v * 1000) / 1000;
const pt = (x, z) => [mm(x * c + z * s), mm(z * c - x * s)];
const level = i => .792 + i * (9.25 - .792) / 54;
const edge = z => [pt(-65.1, z), pt(-45.2, z)];
const plat = [], rails = [];
// Run each plane through the centres of all 18 treads. The maximum
// mismatch before mesh compression is half a riser (7.84 cm). The
// approach starts .25 m before the nosing and levels at its top.
const grade = (9.25 - .792) / 27;
const round = n => Math.round(n * 1e7) / 1e7;
for (let i = 0; i < 3; i++) {
  const front = 95.75 - 10.5 * i, toe = edge(front), head = edge(front - 9);
  const end = edge(i === 2 ? 61.9 : front - 10.5);
  plat.push({ pts: [...toe, head[1], head[0]],
    slope: [round(level(18 * i) + grade * front), round(-grade * c), 0, round(-grade * s)] });
  plat.push({ pts: [...head, end[1], end[0]], h: mm(level(18 * (i + 1))) });
}
// Keep the two outside guards up to the doors and stop the interior
// rails before the upper landing so people can turn and change lanes.
for (const [u, w] of [[-65.1, .15], [-60, .08], [-54.7, .08], [-49.4, .11], [-47.3, .11], [-45.2, .14]]) {
  let front = 95.5;
  for (let i = 9; i <= 54; i += 9) {
    const back = i === 54 ? (w > .11 ? 62.3 : 65.5) : 95.5 - .5 * i - 1.5 * Math.floor(i / 18);
    rails.push([mm(u - w), mm(u + w), back, front, mm(level(i) + 1.22)]);
    front = back;
  }
}
for (const u of [-65.45, -44.85]) rails.push([mm(u - .32), mm(u + .32), 72.48, 73.12, 20.6]);
// The upper facade is wider than its support at street level.
const viewWalls = [[-71, -42, 40.05, 62.12, 9.25, 21.25],
  ...[-65.45, -44.85].map(u => [mm(u - .32), mm(u + .32), 72.48, 73.12, -2, 20.6])];
if (lm.plat) {
  assert.deepEqual(lm.viewWalls, viewWalls);
  assert.deepEqual(lm.plat, plat);
  assert.deepEqual(lm.coll.slice(3), rails);
} else {
  assert.equal(lm.coll.length, 3);
  assert.ok(!process.argv.includes('--check'), 'Missing Yongsan Station stair surfaces');
  lm.plat = plat;
  lm.viewWalls = viewWalls;
  lm.coll.push(...rails);
  assert.ok(JSON.stringify(lm.coll).length < 1500, 'avoid a separate collision request');
  writeFileSync(metaFile, JSON.stringify(meta));
}
if (shop || stairs || align) {
  assert.ok(!process.argv.includes('--check'), 'Yongsan Station plaza is out of sync');
  const out = encode(), sha = hash(out);
  assert.equal(out.length, src.length);
  ref.chunkSha256 = sha.toString('hex');
  // ?arch=1: commercial storefronts retain their original geometry. The
  // archived clustering assignments remain intact, as in filter-arch-storefronts.
  sha.copy(inst, 16);
  inst.writeUInt16LE(keep.length, 12);
  if (stale.length) {
    const cat = JSON.parse(readFileSync(catalog)), m = cat.instanceData;
    const counts = new Map(cat.archetypes.map(a => [a.id, a.activatedAdditional]));
    // Only the shop is counted as storefront protection. A hidden building
    // changes the active instance count, not the number of protected shops.
    updateArchStorefrontCoverage(cat, counts, shop ? { commercial: 1 } : {},
      m.records - stale.length, m.files, m.bytes - 28 * stale.length);
    writeFileSync(catalog, JSON.stringify(cat, null, 2) + '\n');
  }
  writeFileSync(chunk, out);
  writeFileSync(instances, Buffer.concat([inst.subarray(0, 48), ...keep]));
  writeFileSync(index, JSON.stringify(archive));
}
