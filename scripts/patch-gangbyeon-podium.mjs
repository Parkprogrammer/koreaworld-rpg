// Gangbyeon Techno Mart. One 61-vertex streamed building. OSM way 175320352
// also represents the whole complex as one building, with a different outline.
// Only the narrow office wing reaches 39 floors. Keep the shop footprint and
// building index stable. The tower and crown belong to the landmark renderer.
// https://www.skyscrapercenter.com/building/techno-mart-21/2015
// The 10-floor retail roof and the facade geometry are estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const digest = data => createHash('sha256').update(data).digest();
const check = process.argv.includes('--check');
const H = 43.5;
const file = 'c_20_6.bin', key = '20,6';
const source = read('chunks/' + file);
const { tx, tz, roads, buildings } = decodeChunk(source);
const chunkBytes = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert.ok(chunkBytes().equals(source), 'chunk format changed');
const mall = buildings[96];
assert.equal(mall.pts.length, 122);
assert.ok(Math.hypot(mall.pts[0] - 10352.5, mall.pts[1] - 3454.9) < 0.02);
assert.ok(Math.abs(mall.h - 188.7) < .01 || mall.h === H);
const manifest = json('chunks/manifest.json');
const sha = digest(source);
const index = json('data/arch-map/index.json');
const inst = read('data/arch-inst/20_6.bin');
assert.equal(index.chunks[file].chunkSha256, sha.toString('hex'));
assert.ok(inst.subarray(16, 48).equals(sha));
assert.equal(inst.readUInt16LE(14), buildings.length);
mall.h = H;
mall.hEst = 1;
const corrected = chunkBytes(), nextSha = digest(corrected);
nextSha.copy(inst, 16);
index.chunks[file].chunkSha256 = nextSha.toString('hex');
manifest.chunks[key].maxH = Math.round(Math.max(...buildings.map(b => b.h)));

// The phone and delivery quests use this pin. Place it in the office wing.
const pin = manifest.namedBuildings.find(b => b[3] === '강변테크노마트');
assert.ok(pin && Math.hypot(pin[0] - 10375, pin[1] - 3401) < 110);
pin[0] = 10375;
pin[1] = 3477;
// A shop's original point can be deep inside the mall. Reuse the streamed
// footprint to route only its deliveries to the same outside arrival as search.
// Chunk index rows have a fixed seven-column format. Keep the outline in
// the lazy quest catalogue, keyed by the same shop file the quest requests.
const catalog = json('data/quests-catalog.json');
const { sFile } = manifest.chunks[key];
assert.equal(sFile, 's_20_6.json');
const pickupAreas = catalog.pickupAreas ||= {};
const areas = (pickupAreas[sFile] || []).filter(([name]) => name !== pin[3]);
areas.push([pin[3], Array.from(mall.pts, v => Math.round(v * 10) / 10)]);
pickupAreas[sFile] = areas;

const bytes = read(manifest.hlod.file);
const blocks = decodeHLOD(new Uint8Array(bytes).buffer);
const pack = () => Buffer.from(encodeHLOD(blocks));
assert.ok(pack().equals(bytes), 'HLOD format changed');
const near = blocks.filter(b => Math.hypot(b.cx - 10375, b.cz - 3401) < 1);
assert.equal(near.length, 1);
// Keep the source centroid for tile masking and HLOD reconciliation.
Object.assign(near[0], { h: H, w: 113, d: 100, r: 173, g: 171, b: 164 });

// Automatic roof text used the old parcel dimensions and floated over the roof.
const names = json('data/tower-names.json').filter(row =>
  !(row[7] === '테크노마트' && Math.hypot(row[0] - 10375, row[1] - 3401) < 100) &&
  !(row[7] === '아셈타워' && Math.hypot(row[0] - 7217, row[1] - 5942) < 60));
const outputs = {
  ['chunks/' + file]: corrected, [manifest.hlod.file]: pack(),
  'chunks/manifest.json': JSON.stringify(manifest),
  'data/quests-catalog.json': JSON.stringify(catalog),
  'data/arch-inst/20_6.bin': inst, 'data/arch-map/index.json': JSON.stringify(index),
  'data/tower-names.json': JSON.stringify(names) + '\n'
};
for (const [path, data] of Object.entries(outputs)) {
  if (read(path).equals(Buffer.from(data))) continue;
  assert.ok(!check, 'stale file ' + path);
  writeFileSync(new URL('../public/' + path, import.meta.url), data);
}
console.log('Gangbyeon podium', H, 'm,', buildings.length, 'buildings,', roads.length, 'roads');
