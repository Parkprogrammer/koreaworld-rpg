// Inspect the deployed Lotte World Tower geometry, including its open crown.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Ray, Vector3 } from 'three';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const id = 'lotte-tower';
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const { meta, radMap, farShapes } = JSON.parse(read('public/data/landmarks-meta.json'));
const { heroLandmarks, landmarkDemY } = JSON.parse(read('public/data/world-static.json'));
const site = heroLandmarks.find(e => e.id === id);
const [entry, ...extras] = meta.filter(e => e.id === id);
assert.equal(extras.length, 0);
assert.deepEqual([site.lat, site.lon, site.h], [37.5125, 127.1025, 555]);
assert.equal(entry.glb, 'models/heroes/lotte-tower.glb');
assert.ok(entry.far && !entry.ry && !entry.coll && entry.approxDims && entry.approxFacade);
assert.equal(farShapes[id].at(-1)[2] + farShapes[id].at(-1)[8], site.h);
assert.deepEqual(radMap[id], [36, 36]);

// The footprint crosses four terrain tiles. On approach the engine snaps
// from the coarse landmark DEM fallback to the height at the tower centre.
const startX = (site.lon - origin.lon) * origin.kx;
const startZ = (origin.lat - site.lat) * origin.kz;
const tiles = new Map();
function ground(x, z) {
  x += startX;
  z += startZ;
  const key = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(key)) tiles.set(key, decodeTerrainTile(read('public/chunks/height_' + key + '.bin'), 1));
  const t = tiles.get(key);
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
const y0 = ground(0, 0);
const bytes = read('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listAnimations().length, 0);
assert.ok(root.listTextures().every(t => !t.getURI() && Math.max(...t.getSize()) <= 1024));

// A sightline aligned with the seam should hit glazing below the roof and
// pass clear through the split above, except for the narrow bridge.
const axis = new Vector3(Math.cos(23 * Math.PI / 180), 0, Math.sin(23 * Math.PI / 180));
const probes = [485, 515, 533, 540.78, 548].map(y => {
  const from = axis.clone().multiplyScalar(-80).setY(y);
  return { ray: new Ray(from, axis), hit: false };
});
const tmp = new Vector3();
const lit = new Set(['Jamsil_Glass', 'Jamsil_Crown']);
let draws = 0, triangles = 0, top = -Infinity, clearance = Infinity, foundations = 0;
for (const node of root.listNodes()) {
  if (!node.getMesh()) continue;
  const m = new Matrix4().fromArray(node.getWorldMatrix());
  for (const p of node.getMesh().listPrimitives()) {
    draws++;
    const mat = p.getMaterial();
    const positions = p.getAttribute('POSITION'), indices = p.getIndices().getArray();
    triangles += indices.length / 3;
    assert.ok(p.getAttribute('NORMAL') && p.getAttribute('COLOR_0'));
    if (lit.delete(mat.getName())) {
      assert.ok(p.getAttribute('TEXCOORD_0') && mat.getBaseColorTexture() && mat.getEmissiveTexture());
      assert.ok(mat.getEmissiveFactor().some(c => c > 0));
    }
    const points = [];
    for (let i = 0; i < positions.getCount(); i++) {
      const pt = new Vector3().fromArray(positions.getElement(i, [])).applyMatrix4(m);
      const { x, y, z } = pt;
      points.push(pt);
      top = Math.max(top, y);
      assert.ok(Math.hypot(x, z) < site.exclusionRadius, 'Outside existing parcel');
      if (y < -8) {
        assert.ok(y + Math.max(y0, landmarkDemY[id]) < ground(x, z), 'Unseated foundation');
        foundations++;
      }
      if (Math.abs(x) > radMap[id][0] + .05 || Math.abs(z) > radMap[id][1] + .05) {
        clearance = Math.min(clearance, y + y0 - ground(x, z));
      }
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]], b = points[indices[i+1]], c = points[indices[i+2]];
      if (Math.max(a.y, b.y, c.y) < 485) continue;
      for (const probe of probes) {
        if (probe.ray.intersectTriangle(a, b, c, false, tmp)) probe.hit = true;
      }
    }
  }
}
assert.deepEqual(probes.map(p => p.hit), [true, false, false, true, false]);
assert.ok(foundations > 0 && tiles.size === 4);
assert.ok(Number.isFinite(clearance) && clearance > 3.25, 'Canopy over pedestrian path: ' + clearance);
assert.ok(Math.abs(top - site.h) < .05);
assert.equal(lit.size, 0);
assert.ok(draws === 3 && triangles <= 20000 && bytes.length <= 320 * 1024);
console.log('[PASS] Jamsil', { draws, triangles, bytes: bytes.length, top, y0, clearance });
