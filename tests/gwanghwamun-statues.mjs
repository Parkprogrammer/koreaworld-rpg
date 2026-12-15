// Decode the shipped, quantized model to check each casting independently.
// Both statues live in one GLB, so a single whole-model bounding box misses drift.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const id = 'gwanghwamun-statues';
const { meta, farShapes } = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const entry = meta.find(e => e.id === id);
assert.ok(entry.far && entry.approxDims && entry.coll.length === 2 && farShapes[id].length === 2);
const bytes = readFileSync('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listAnimations().length, 0);
const [ramp] = root.listTextures();
assert.equal(root.listTextures().length, 1);
assert.deepEqual(ramp.getSize(), [32, 3]);
assert.equal(ramp.getURI(), '', 'Uplight ramp must be embedded');
const draws = root.listNodes().flatMap(node =>
  (node.getMesh()?.listPrimitives() || []).map(prim => ({ matrix: node.getWorldMatrix(), prim })));
assert.equal(draws.length, 6);
const triangles = draws.reduce((n, { prim }) => n + prim.getIndices().getCount() / 3, 0);
assert.ok(triangles <= 30000 && bytes.length <= 240 * 1024, 'Twin monuments exceed local geometry budget');

const peaks = [-Infinity, -Infinity];
const bases = [Infinity, Infinity];
let gaugeTop = -Infinity;
// glTF stores the V coordinate from the top, opposite to Blender's UV editor.
const rampRows = new Map([
  ['Night_Glow_Warm_Uplights', 1 / 6],
  ['Gold_Gilt_Relief', 1 / 2],
  ['Bronze_Statues_Sculptures', 5 / 6],
]);
for (const { matrix: m, prim } of draws) {
  assert.ok(prim.getAttribute('NORMAL') && prim.getAttribute('COLOR_0'));
  const pos = prim.getAttribute('POSITION');
  const name = prim.getMaterial().getName();
  if (rampRows.has(name)) {
    assert.equal(prim.getMaterial().getEmissiveTexture(), ramp);
    const uv = prim.getAttribute('TEXCOORD_0');
    const [max, vMax] = uv.getMaxNormalized([]);
    const [min, vMin] = uv.getMinNormalized([]);
    const row = rampRows.get(name);
    assert.ok(Math.abs(vMax - row) < 0.001 && Math.abs(vMin - row) < 0.001, 'Incorrect ramp for ' + name);
    assert.ok(max - min > 0.2, 'Baked uplight lost its contrast on ' + name);
    rampRows.delete(name);
  }
  const point = [];
  for (let i = 0; i < pos.getCount(); i++) {
    const [a, b, c] = pos.getElement(i, point);
    const x = m[0]*a + m[4]*b + m[8]*c + m[12];
    const y = m[1]*a + m[5]*b + m[9]*c + m[13];
    const z = m[2]*a + m[6]*b + m[10]*c + m[14];
    assert.ok(Number.isFinite(x + y + z));
    const site = z < 0 ? 0 : 1;
    if (z > -101 && z < -99 && Math.abs(x) < 0.6) gaugeTop = Math.max(gaugeTop, y);
    if (y < 4 || name !== (site ? 'Bronze_Statues_Sculptures' : 'Gold_Gilt_Relief')) continue;
    const [left, right, near, far] = entry.coll[site];
    assert.ok(left <= x && x <= right && near <= z && z <= far, 'Casting outside its collision footprint');
    peaks[site] = Math.max(peaks[site], y);
    bases[site] = Math.min(bases[site], y);
  }
}
assert.equal(rampRows.size, 0, 'Missing illumination material');
// World-local metres, including the original DEM adjustment at each plaza.
for (const [site, start, height] of [[0, 4.38, 6.2], [1, 10.96, 6.5]]) {
  assert.ok(Math.abs(bases[site] - start) < 0.015, 'Floating or sunken casting');
  assert.ok(Math.abs(peaks[site] - start - height) < 0.015, 'Incorrect statue height');
}
assert.ok(gaugeTop > 1 && gaugeTop < 1.75, 'Rain gauge should leave the inscription visible at eye level');
console.log('[PASS] Gwanghwamun monuments', { draws: draws.length, triangles, bytes: bytes.length });
