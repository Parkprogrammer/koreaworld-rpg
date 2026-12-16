// Check the actual compressed Blender meshes and their distant silhouettes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getBounds, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const read = path => readFileSync('public/' + path);
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

for (const id of ['bank-of-korea', 'kyobo-gwanghwamun', 'doota-mall']) {
  const entry = meta.find(m => m.id === id);
  const { h } = heroLandmarks.find(m => m.id === id);
  assert.ok(entry.approxDims && entry.approxFacade && entry.far, id);
  const bytes = read(entry.glb);
  const scene = (await io.readBinary(bytes)).getRoot().getDefaultScene();
  const { min, max } = getBounds(scene);
  const distantTop = Math.max(...farShapes[id].map(s => s[2] + s[s[0] === 'f' ? 8 : 5]));
  assert.ok(min[1] < 0 && Math.abs(max[1] - h) < 1, id);
  // Small aerials disappear at long range.
  assert.ok(Math.abs(max[1] - distantTop) < 5, id);
  let triangles = 0, calls = 0, lights = 0;
  scene.traverse(node => {
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      const mat = p.getMaterial();
      if (mat.getEmissiveFactor().some(x => x > 0)) lights++;
      for (const info of [mat.getEmissiveTextureInfo(), mat.getBaseColorTextureInfo()]) {
        if (info) assert.ok(p.getAttribute('TEXCOORD_' + info.getTexCoord()), id);
      }
      triangles += p.getIndices().getCount() / 3;
      calls++;
    }
  });
  console.log(id, { triangles, calls, bytes: bytes.length });
  assert.ok(lights > 0 && calls <= 6 && triangles < 30000 && bytes.length < 450000, id);
}
