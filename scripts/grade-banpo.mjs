#!/usr/bin/env node
// Banpo Bridge south, chunk 3,12. Run after terrain and road structures,
// then run scripts/build-han-bridges.mjs to anchor the upper deck.
// Inputs are game assets only. The RNM2 road names identify Banpo-daero
// and Olympic-daero. HD lane links and paired 501/111 lines locate the
// two-way Jamsu approach. Its portals, widths and all Z are game estimates.
// https://v.daum.net/v/20261026200143451 confirms the southern underpass
// leading to the rotary. This does not route vehicles across Jamsu Bridge.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const check = process.argv.includes('--check');
const tilePath = new URL('../public/chunks/height_1_6.bin', import.meta.url);
const roadPath = new URL('../public/data/road-structures.bin', import.meta.url);

// Local terrain controls in decimetres. Each row starts with world x,z (m)
// then steps east at 10 m. Lower the roundabout below Olympic-daero. Blend
// east and west into the existing road and footpath grades, preserving the
// upper road's ground anchors, building corners, cover bytes and tile halo.
const rows = [
  [1910,6110,138,148],
  [1890,6120,116,129,143,150],
  [1850,6130,99,104,109,117,127,142],
  [1830,6140,93,99,104,112,123,135,149],
  [1780,6150,80,81,83],
  [1830,6150,99,107,117,128,140],
  [1770,6160,82,85,87,90,93,100,109,125,135,141,147,153,160,166],
  [1760,6170,87,89,97,102,108,98,117,125,130,137,143,150,160,185,192],
  [1760,6180,98,101,99,104,110,117,117,120,127,131,144,187,197,204,210],
  [1750,6190,103,109,107,104,106,106,106,108,115,125,171,190,193,197,203,207,211],
  [1750,6200,113,114,112,107,107,107,107,108,134,178,180,188,191,195,200,211],
  [1750,6210,119,124,117,112,108,108,109,114,175,177,178,186,189,204],
  [1760,6220,124,122,113,109,109,109,114,174,177,178,190],
  [1760,6230,114,124,117,110,110,110,115,169,175,211],
  [1770,6240,117,120,113,111,111,124,191],
  [1770,6250,122,119,118,140,198],
  [1770,6260,128,142],
];
const tile = decodeTerrainTile(readFileSync(tilePath));
assert.equal(tile.cell, 10);
const slots = [];
for (const [x,z,...heights] of rows) {
  const i = (x - tile.x0) / tile.cell, j = (z - tile.z0) / tile.cell;
  assert.ok(i >= tile.halo && j >= tile.halo && i + heights.length <= tile.n - tile.halo && j < tile.n - tile.halo);
  heights.forEach((h,k) => slots.push([j * tile.n + i + k,h]));
}
const digest = () => createHash('sha256').update(slots.map(([k]) => Math.round(10 * tile.heights[k])).join(',')).digest('hex');
const before = '9b791df60f9729c4a6339485ed3006c4a4f52f0bc13496b04e5d107c16f4498a';
const previous = '4c0a1b9a61b02f2d215eb20dc030f9741a8b64430d4dacc710c804fc16c8e146';
const after = 'f1d8ba62a344bcee1e978ebef6187925f3d85fc5f5fe6046e26099c57fa7ed12';
const current = digest();
assert.ok([before, previous, after].includes(current), 'Review new terrain at the Banpo south approaches before regrading');
for (const [k,h] of slots) tile.heights[k] = h / 10;
assert.equal(digest(), after);

// RSTR type 3 from each portal out to grade, type 4 between portals.
// The new records go before the existing name appendix. Its indices stay
// stable. Derive the two openings from the same endpoints as the tube.
const width = 6.9;
const south = [1864.8,6372.3,14.9], north = [1818.1,6252.1,9.3];
const routes = [
  [3, [south,[1874.9,6398.4,16.5],[1887.2,6430.1,19.2]]],
  [4, [south,[1846.3,6325.9,12.6],[1822.4,6263.3,9.6],north]],
  [3, [north,[1817.0,6249.3,9.4],[1809.5,6230.2,11.0]]],
];
function record([type, points]) {
  const b = Buffer.alloc(4 + 10 * points.length);
  b[0] = type;
  b[1] = Math.round(width * 10);
  b.writeUInt16LE(points.length, 2);
  points.forEach(([x,z,h],i) => {
    const o = 4 + i * 10;
    b.writeInt32LE(Math.round(x * 10), o);
    b.writeInt32LE(Math.round(z * 10), o + 4);
    b.writeInt16LE(Math.round(h * 10), o + 8);
  });
  return b;
}
const roads = readFileSync(roadPath);
assert.equal(roads.toString('ascii',0,4), 'RSTR');
const n = roads.readUInt32LE(4);
const wanted = routes.map(record);
const found = new Set();
let end = 8;
for (let k = 0; k < n; k++) {
  const start = end;
  end += 4 + 10 * roads.readUInt16LE(start + 2);
  assert.ok(end <= roads.length);
  const b = roads.subarray(start,end);
  if (b[0] !== 3 && b[0] !== 4) continue;
  const hit = wanted.findIndex(r => r.equals(b));
  if (hit >= 0) {
    assert.ok(!found.has(hit), 'Duplicate Jamsu segment');
    found.add(hit);
    continue;
  }
  for (let j = 4; j < b.length; j += 10) {
    const x = b.readInt32LE(j) / 10, z = b.readInt32LE(j + 4) / 10;
    const lateral = (x - 1831.8) * -.93434 + (z - 6288.6) * .35637;
    assert.ok(z < 6229 || z > 6432 || Math.abs(lateral) > 5, 'Review competing Jamsu approach');
  }
}
assert.ok(found.size === 0 || found.size === wanted.length, 'Incomplete Jamsu approach');
if (check) {
  assert.equal(current, after, 'Reapply Banpo terrain controls');
  assert.equal(found.size, wanted.length, 'Reapply Jamsu approaches');
} else {
  if (current !== after) writeFileSync(tilePath, Buffer.from(encodeTerrainTile(tile)));
  if (!found.size) {
    roads.writeUInt32LE(n + wanted.length,4);
    writeFileSync(roadPath, Buffer.concat([roads.subarray(0,end), ...wanted, roads.subarray(end)]));
  }
}
console.log('Banpo south', slots.length, 'terrain controls,', wanted.length, 'road sections');
