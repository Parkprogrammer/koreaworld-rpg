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
const maps = root.listTextures();
assert.equal(maps.length, 4);
assert.ok(maps.reduce((n, t) => { const [w, h] = t.getSize(); return n+w*h; }, 0) <= 200000);

// Sample the night UV at actual triangle centroids in the delivered asset.
// Use relative luminance before the camera exposure and tone mapping.
const images = new Map(maps.map(t => [t, PNG.sync.read(Buffer.from(t.getImage()))]));
const steps = Array.from({length: 5}, () => []), eave = [], doors = [];
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
function emittedLight(p, ids) {
  const mat = p.getMaterial(), atlas = images.get(mat.getEmissiveTexture());
  if (!atlas) return 0;
  const slot = p.getAttribute('TEXCOORD_' + mat.getEmissiveTextureInfo().getTexCoord());
  const uv = ids.map(j => slot.getElement(j, []));
  const wrap = v => v - Math.floor(v);
  const x = Math.floor(atlas.width * wrap(mean(uv.map(q => q[0]))));
  const y = Math.floor(atlas.height * wrap(mean(uv.map(q => q[1]))));
  const offset = 4*(y*atlas.width + x);
  const intensity = mat.getEmissiveFactor();
  const strength = mat.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
  return [.2126, .7152, .0722].reduce((sum, w, i) => {
    const v = atlas.data[offset+i] / 255;
    const linear = v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    return sum + w * intensity[i] * strength * linear;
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
      const uv = mat.getEmissiveTextureInfo()?.getTexCoord();
      assert.equal(uv, mat.getName() === 'Sejong_Fret_glow' ? 0 : 1);
      assert.equal(p.getAttribute('TEXCOORD_' + uv).getCount(), positions.getCount());
    }
    for (let i = 0; i < positions.getCount(); i++) {
      const [u, v, w] = positions.getElement(i, []);
      const q = [0, 1, 2].map(k => matrix[k] * u + matrix[k+4] * v + matrix[k+8] * w + matrix[k+12]);
      const [x, y, z] = q;
      points.push(q);
      top = Math.max(top, y);
      assert.ok(x >= -59.01 && x < 61.21 && z >= -38.96 && z <= 39.5, 'roof limits');
      assert.ok(x > 33 || z < 35.2 || y > 22.45, 'south return clears the 21.8 m annex');
      assert.ok(x <= 54 || y > 19, 'east forecourt remains open up to the soffit');
      if (y < 19) {
        assert.ok(entry.coll.some(([a, b, c, d]) => x >= a-.01 && x <= b+.01 && z >= c-.01 && z <= d+.01),
          'a wall or step extends beyond its collider');
        front = Math.max(front, x);
        if (x > 52.25 && Math.abs(z) < 25 && y < 6) tread = Math.max(tread, y);
      }
    }
    const indices = p.getIndices();
    tris += indices.getCount() / 3;
    for (let i = 0; i < indices.getCount(); i += 3) {
      const ids = [0, 1, 2].map(j => indices.getScalar(i + j)), tri = ids.map(j => points[j]);
      const center = k => (tri[0][k] + tri[1][k] + tri[2][k])/3;
      const cx = center(0), cy = center(1), cz = center(2);
      const stair = cx > 51.97 && cy > 0 && cy < .8 && Math.abs(cz) < 15 &&
        Math.max(...tri.map(p=>p[0])) - Math.min(...tri.map(p=>p[0])) > .38 &&
        tri.every(p => Math.abs(p[1]-cy) < .01);
      const rim = cx > 60 && cy > 23.22 && cy < 25.3 && Math.abs(cz) < 25;
      if (rim) eave.push(emittedLight(p, ids));
      if (stair) {
        const row = Math.floor((cx - 51.97) / .404);
        assert.ok(Math.abs(cy - (.79 - row*.173)) < .005, 'five shallow treads');
        steps[row].push(emittedLight(p, ids));
      }
      if (cx > 42.59 && cx < 42.615 && cy > 1 && cy < 3 && Math.abs(cz) < 23)
        doors.push(emittedLight(p, ids));
      // Horizontal section through the colonnade, well above doors and plinths.
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = tri[j], [u, v, w] = tri[(j + 1) % 3];
        if (y >= 10 || v < 10) continue;
        const t = (10-y) / (v-y), a = x + t*(u-x), b = z + t*(w-z);
        if (a > 49.9 && a < 52.2 && Math.abs(b) < 23) shafts.push(b);
        if (b < -29 && b > -32 && a > 20 && a < 38) returns.push(a);
      }
    }
  }
});
const groups = points => points.sort((a, b) => a - b).filter((x, i) => !i || x - points[i-1] > 2).length;
assert.equal(groups(shafts), 6, 'east front');
assert.equal(groups(returns), 3, 'north return');
assert.ok(front > 53.99 && front <= 54 && Math.abs(tread - .79) < .005);
assert.ok(Math.abs(top-h) < 1 && Math.abs(top - Math.max(...farShapes[id].map(box => box[2]+box[box[0] === 'f' ? 8 : 5]))) < 1);
assert.ok(glow === 2 && calls <= 4 && tris < 15000 && bytes.length < 300000);
assert.ok(mean(eave) > .015 && mean(eave) < .12, 'dimly lit upper eave');
assert.ok(steps.every(row=>row.length === 2));
const spill = steps.map(mean);
assert.ok(spill.every((v, i) => v > .008 && (!i || v < spill[i-1])) && spill[4] < spill[0]*.5,
  'lobby light fades across every tread');
assert.ok(doors.length >= 40 && mean(doors) > .03, 'lobby behind all seven door bays');
console.log('Sejong Grand Theater', { calls, glow, tris, bytes: bytes.length, front, tread, spill, doors: mean(doors), eave: mean(eave) });
