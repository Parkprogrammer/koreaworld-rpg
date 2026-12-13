// Regression test for real Seoul pavement directional turn arrows (T-GIS A055_P).
// Verifies binary format, spatial cell index, Gangnam/Teheran-ro orientation,
// public/app-ext/road-arrows.js runtime + dispose, and punctuation hygiene.
// Run: node tests/seoul-turn-arrows.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { wgs84ToLocal } from '../scripts/lib/ngii-hdmap.js';
import { buildBinary } from '../scripts/build-seoul-turn-arrows.mjs';
import makeRoadArrows from '../public/app-ext/road-arrows.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN_PATH = path.join(ROOT, 'public', 'data', 'seoul-turn-arrows.bin');

// 1. Verify binary file exists and passes header + cell-index + record validation
assert.ok(fs.existsSync(BIN_PATH), 'public/data/seoul-turn-arrows.bin must exist');
const rawBuf = fs.readFileSync(BIN_PATH);
const mod = makeRoadArrows({ THREE, assetUrl: p => p });
const data = mod.parseArrowsBinary(rawBuf);

assert.equal(data.version, 1, 'binary version must be 1');
assert.ok(data.count > 100000, `expected > 100,000 real Seoul arrows, got ${data.count}`);
assert.ok(data.cellCount > 1000, `expected > 1,000 spatial cells, got ${data.cellCount}`);
assert.equal(rawBuf.byteLength, 16 + data.cellCount * 12 + data.count * 12, 'exact binary size');

// Validate every record in binary
const seenKinds = new Set();
let totalFromCells = 0;
for (const cell of data.cells.values()) {
  totalFromCells += cell.cnt;
  for (let i = cell.start; i < cell.start + cell.cnt; i++) {
    const o = data.recBase + i * 12;
    const x = data.dv.getInt32(o, true) * 0.1;
    const z = data.dv.getInt32(o + 4, true) * 0.1;
    const deg = data.dv.getUint16(o + 8, true) * 0.1;
    const kind = data.dv.getUint8(o + 10);
    const len = data.dv.getUint8(o + 11) * 0.1;
    assert.ok(Number.isFinite(x) && Math.abs(x) < 22000, `valid x=${x}`);
    assert.ok(Number.isFinite(z) && Math.abs(z) < 18000, `valid z=${z}`);
    assert.ok(deg >= 0 && deg < 360, `valid deg=${deg}`);
    assert.ok(kind >= 0 && kind <= 11, `valid kind=${kind}`);
    assert.ok(len >= 2.5 && len <= 8.0, `valid len=${len}`);
    seenKinds.add(kind);
  }
}
assert.equal(totalFromCells, data.count, 'cell directory counts sum to header count');
assert.equal(seenKinds.size, 12, 'all 12 arrow kinds 0..11 must be present');

// 2. Verify Gangnam / Teheran-ro real arrows and road-aligned DRN angles
const [gx, , gz] = wgs84ToLocal(37.498, 127.028, 0);
const gangnamArrows = mod.queryCells(data, gx, gz, 130, 600);
assert.ok(gangnamArrows.length >= 20, `expected >= 20 arrows near Gangnam/Teheran-ro, got ${gangnamArrows.length}`);

// Teheran-ro (37.4993, 127.0320): eastbound ~21 deg, westbound ~201 deg (CCW from East)
const [tx, , tz] = wgs84ToLocal(37.4993, 127.0320, 0);
const teheranArrows = mod.queryCells(data, tx, tz, 80, 200);
assert.ok(teheranArrows.length >= 10, `expected >= 10 arrows on Teheran-ro, got ${teheranArrows.length}`);
const alignedTeheran = teheranArrows.filter(a => {
  const d1 = Math.min(Math.abs(a.deg - 21), 360 - Math.abs(a.deg - 21));
  const d2 = Math.min(Math.abs(a.deg - 201), 360 - Math.abs(a.deg - 201));
  return d1 < 12 || d2 < 12;
});
assert.ok(alignedTeheran.length >= 6, `expected Teheran-ro arrows aligned near 21/201 deg, got ${alignedTeheran.length}`);

// 3. Verify synthetic buildBinary -> parseArrowsBinary -> queryCells roundtrip
const synth = [
  { x: 123.4, z: -567.8, deg: 90.0, kind: 0, len: 5.0 },
  { x: 130.0, z: -560.0, deg: 270.5, kind: 5, len: 6.2 },
];
const built = buildBinary(synth);
const parsedSynth = mod.parseArrowsBinary(built.buf);
assert.equal(parsedSynth.count, 2);
const qSynth = mod.queryCells(parsedSynth, 125, -565, 50, 10);
assert.equal(qSynth.length, 2);
assert.ok(Math.abs(qSynth[0].x - 123.4) < 0.11 && Math.abs(qSynth[0].z - (-567.8)) < 0.11);

// 4. Verify createRoadArrows runtime, slope-tilted matrices, out-of-Seoul culling, and dispose()
const scene = new THREE.Scene();
const ra = mod.createRoadArrows({
  scene,
  heightAt: (x, z) => 20 + x * 0.01 - z * 0.005,
  binaryData: rawBuf,
});
assert.equal(ra.loaded, true);
assert.equal(ra.disposed, false);
assert.ok(scene.children.includes(ra.mesh), 'mesh added to scene');

// Update at Gangnam
ra.update(gx, gz);
assert.ok(ra.count >= 20 && ra.count <= 600, `expected 20..600 visible instances at Gangnam, got ${ra.count}`);
assert.equal(ra.mesh.visible, true);
const m4 = new THREE.Matrix4();
ra.mesh.getMatrixAt(0, m4);
for (let i = 0; i < 16; i++) {
  assert.ok(Number.isFinite(m4.elements[i]), `matrix element ${i} must be finite`);
}
const aCell = ra.mesh.geometry.getAttribute('aCell');
assert.ok(aCell && aCell.getX(0) >= 0 && aCell.getX(0) <= 11, 'aCell attribute in 0..11');

// Update via (dt, {x, z}) signature used by streetProps loop
ra.update(0.016, { x: tx, z: tz });
assert.ok(ra.count >= 10, 'streetProps (dt, pos) update works');

// Outside Seoul hides mesh
ra.update(50000, 50000);
assert.equal(ra.count, 0);
assert.equal(ra.mesh.visible, false);

// Dispose cleans up scene and marks disposed
ra.dispose();
assert.equal(ra.disposed, true);
assert.ok(!scene.children.includes(ra.mesh), 'mesh removed from scene on dispose');
ra.update(gx, gz);
assert.equal(ra.disposed, true);

// 5. Verify zero banned punctuation (U+2014, U+2013, U+00B7) in all new/changed files
const BANNED = /[\u2014\u2013\u00b7]/;
for (const rel of [
  'scripts/build-seoul-turn-arrows.mjs',
  'public/app-ext/road-arrows.js',
  'tests/seoul-turn-arrows.mjs',
  'src/lazy-entry.js',
]) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!BANNED.test(txt), `banned punctuation found in ${rel}`);
}

console.log(`[PASS] seoul-turn-arrows: ${data.count} arrows in ${data.cellCount} cells (${(rawBuf.byteLength / 1024).toFixed(1)} KB), Gangnam=${gangnamArrows.length}, Teheran-ro aligned=${alignedTeheran.length}`);
process.exit(0);
