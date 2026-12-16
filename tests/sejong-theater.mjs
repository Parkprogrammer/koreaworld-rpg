// Decode the distributed model. The forecourt is a public walking route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const read = path => readFileSync('public/' + path);
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
const id = 'sejong-center', entry = meta.find(m => m.id === id);
const { h } = heroLandmarks.find(m => m.id === id);
assert.ok(entry.approxDims && entry.approxFacade && entry.far && entry.coll.length === 4);
const bytes = read(entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.deepEqual(root.listTextures().map(t => t.getSize()), [[1024, 1024]]);

// Sample the night UV at actual triangle centroids in the delivered asset.
// Use relative luminance before the camera exposure and tone mapping.
const atlas = PNG.sync.read(Buffer.from(root.listTextures()[0].getImage()));
const byDoors = [], atSquare = [], eave = [];
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
function emittedLight(p, ids) {
  const slot = p.getAttribute('TEXCOORD_1');
  if (!slot) return 0;
  const uv = ids.map(j => slot.getElement(j, []));
  const x = Math.floor(atlas.width * mean(uv.map(q => q[0])));
  const y = Math.floor(atlas.height * mean(uv.map(q => q[1])));
  const offset = 4*(y*atlas.width + x);
  const intensity = p.getMaterial().getEmissiveFactor();
  return [.2126, .7152, .0722].reduce((sum, w, i) => {
    const v = atlas.data[offset+i] / 255;
    const linear = v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    return sum + w * intensity[i] * linear;
  }, 0);
}
const shafts = [], returns = [];
let tris = 0, calls = 0, glow = 0, top = -Infinity, tread = -Infinity, front = -Infinity;
root.getDefaultScene().traverse(node => {
  const matrix = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() ?? []) {
    calls++;
    const mat = p.getMaterial(), positions = p.getAttribute('POSITION'), points = [];
    if (mat.getEmissiveFactor().some(x => x > 0)) {
      glow++;
      assert.equal(mat.getEmissiveTextureInfo()?.getTexCoord(), 1);
      assert.equal(p.getAttribute('TEXCOORD_1').getCount(), positions.getCount());
    }
    for (let i = 0; i < positions.getCount(); i++) {
      const [u, v, w] = positions.getElement(i, []);
      const q = [0, 1, 2].map(k => matrix[k] * u + matrix[k+4] * v + matrix[k+8] * w + matrix[k+12]);
      const [x, y, z] = q;
      points.push(q);
      top = Math.max(top, y);
      assert.ok(x >= -59.01 && x < 58 && z >= -38.5 && z <= 39.5, 'north service lane and adjacent buildings stay clear');
      assert.ok(x > 33 || z < 35.2, 'no roof across the south alley');
      if (y < 19.6) {
        assert.ok(entry.coll.some(([a, b, c, d]) => x >= a-.01 && x <= b+.01 && z >= c-.01 && z <= d+.01),
          'a wall or step extends beyond its collider');
        front = Math.max(front, x);
        if (x > 51.9 && Math.abs(z) < 25 && y < 6) tread = Math.max(tread, y);
      }
    }
    const indices = p.getIndices();
    tris += indices.getCount() / 3;
    for (let i = 0; i < indices.getCount(); i += 3) {
      const ids = [0, 1, 2].map(j => indices.getScalar(i + j)), tri = ids.map(j => points[j]);
      const center = k => (tri[0][k] + tri[1][k] + tri[2][k])/3;
      const cx = center(0), cy = center(1), cz = center(2);
      const stair = cx > 51.78 && cy < 1.1 && Math.abs(cz) < 25 && tri.every(p => Math.abs(p[1]-cy) < .01);
      const rim = cx > 56 && cy > 22.6 && cy < 26.6 && Math.abs(cz) < 25;
      if (rim) eave.push(emittedLight(p, ids));
      if (stair && cx < 52.09) byDoors.push(emittedLight(p, ids));
      if (stair && cx > 53.62) atSquare.push(emittedLight(p, ids));
      // Horizontal section through the colonnade, well above doors and plinths.
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = tri[j], [u, v, w] = tri[(j + 1) % 3];
        if (y >= 10 || v < 10) continue;
        const t = (10-y) / (v-y), a = x + t*(u-x), b = z + t*(w-z);
        if (a > 48 && a < 51 && Math.abs(b) < 25) shafts.push(b);
        if (b < -30 && b > -33.3 && a > 14 && a < 36) returns.push(a);
      }
    }
  }
});
const groups = points => points.sort((a, b) => a - b).filter((x, i) => !i || x - points[i-1] > 2).length;
assert.equal(groups(shafts), 6, 'east front');
assert.equal(groups(returns), 3, 'north return');
assert.ok(front > 53 && front <= 54 && tread > .95 && tread < 1.2);
assert.ok(Math.abs(top-h) < 1 && Math.abs(top - Math.max(...farShapes[id].map(box => box[2]+box[5]))) < 1);
assert.ok(glow === 2 && calls <= 4 && tris < 15000 && bytes.length < 300000);
assert.ok(mean(eave) > .015 && mean(eave) < .12, 'dimly lit upper eave');
assert.ok(mean(atSquare) > .008 && mean(atSquare) < mean(byDoors)*.8, 'lobby light fades across the steps');
console.log('Sejong Grand Theater', { calls, glow, tris, bytes: bytes.length, front, tread });
