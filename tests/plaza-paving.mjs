// Exercise the shipped meshopt assets, not just the Blender UVs. A previous
// export sampled a single texel and sat below the revised DEM at Seoul Station.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { heightAt } from '../scripts/bake-props.mjs';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const { heroLandmarks, landmarkDemY } = JSON.parse(fs.readFileSync('public/data/world-static.json'));
const dir = 'public/models/heroes/';
const shared = 'tex/plaza-granite.png';
let bytes = fs.statSync(dir + shared).size;
for (const [name, area, outline] of [
  ['ddp', 19304, 3193], ['lotte-mall', 26010, 4614],
  ['seoul-station', 4920, 607], ['coex', 8831, 376],
]) {
  const id = name + '-street';
  const { lat, lon } = heroLandmarks.find(item => item.id === id);
  const ox = (lon - origin.lon) * origin.kx, oz = (origin.lat - lat) * origin.kz;
  const oy = heightAt(ox, oz);
  assert.ok(Math.abs(landmarkDemY[id] - oy) < .01, id);
  const file = dir + id + '.glb', doc = await io.read(file);
  bytes += fs.statSync(file).size;
  const faces = doc.getRoot().listNodes().flatMap(n =>
    (n.getMesh()?.listPrimitives() || []).map(p => [n.getWorldMatrix(), p]));
  assert.ok(faces.length <= 3, id + ' draw budget');
  const [m, p] = faces.find(([, p]) => p.getMaterial().getName() === 'Street_Pave');
  const mat = p.getMaterial(), info = mat.getBaseColorTextureInfo();
  assert.equal(mat.getBaseColorTexture().getURI(), shared);
  const xf = info.getExtension('KHR_texture_transform');
  const offset = xf?.getOffset() ?? [0, 0], scale = xf?.getScale() ?? [1, 1];
  const uv = p.getAttribute('TEXCOORD_0'), pos = p.getAttribute('POSITION');
  assert.equal(uv?.getCount(), pos.getCount());
  const pts = [];
  function grade(x, y, z) {
    const delta = y - heightAt(x, z);
    assert.ok(delta > .035 && delta < .15, id + ' paving clearance ' + delta);
  }
  let phase;
  for (let i = 0; i < pos.getCount(); i++) {
    const [u, v, w] = pos.getElement(i, []);
    const x = ox + m[12] + m[0] * u, y = oy + m[13] + m[5] * v, z = oz + m[14] + m[10] * w;
    pts.push([x, y, z]);
    grade(x, y, z);
    const repeats = uv.getElement(i, []).map((c, k) => c * scale[k] + offset[k] - [x, z][k] / 4.8);
    phase ??= repeats.map(Math.round);
    assert.ok(repeats.every((c, k) => Math.abs(c - phase[k]) < .012), id + ' UV discontinuity');
  }
  const index = p.getIndices().getArray();
  // In the shipped mesh, a disconnected interior edge counts as exposed
  // boundary on both faces. Compare to the original Blender footprints
  // including the cutouts for buildings. Allow for quantized slivers.
  const edges = new Map();
  function edge(i, j) {
    const key = Math.min(i, j) * 65536 + Math.max(i, j);
    if (edges.has(key)) edges.set(key, 0);
    else edges.set(key, Math.hypot(pts[i][0] - pts[j][0], pts[i][2] - pts[j][2]));
  }
  let projected = 0;
  for (let j = 0; j < index.length; j += 3) {
    const a = pts[index[j]], b = pts[index[j + 1]], c = pts[index[j + 2]];
    grade(...a.map((v, k) => (v + b[k] + c[k]) / 3));
    edge(index[j], index[j + 1]);
    edge(index[j + 1], index[j + 2]);
    edge(index[j + 2], index[j]);
    const areaXZ = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
    assert.ok(areaXZ > 0, id + ' inverted or degenerate paving');
    projected += areaXZ;
  }
  const exposed = Array.from(edges.values()).reduce((sum, x) => sum + x, 0);
  assert.ok(Math.abs(exposed - outline) < outline * .015, id + ' open edge length ' + exposed);
  assert.ok(Math.abs(projected - area) < area * .001, id + ' projected area ' + projected);
  console.log(id, Math.round(projected), 'm2,', index.length / 3, 'triangles');
}
assert.ok(bytes < 750000, 'shared plazas over budget');
console.log('Plaza paving and shared granite', bytes, 'bytes');
