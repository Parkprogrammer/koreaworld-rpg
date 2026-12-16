import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import fs from 'node:fs';
import '../scripts/lib/world-static.mjs';

const id = '63-building';
const old = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { LandmarkAssembler, SEOUL_TOP15_META } = await import('../src/landmarks/index.js');
globalThis.fetch = old;
const far = new LandmarkAssembler();
const meta = SEOUL_TOP15_META.find(m => m.id === id);
assert.ok(meta.far);
const meshes = await landmarkMeshes(meta);
const near = meshes.map(m => {
  const a = m.geometry.attributes.position, index = m.geometry.index;
  const pos = [], p = new Vector3();
  for (let i = 0; i < (index || a).count; i++) {
    p.fromBufferAttribute(a, index ? index.getX(i) : i).applyMatrix4(m.matrixWorld);
    pos.push(p.x, p.y, p.z);
  }
  return pos;
});
assert.deepEqual(meta.coll, [[-27,27,-16.5,16.5,249.6,-.38]]);
const shapes = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json')).farShapes[id];
for (const [op, ...args] of shapes) {
  assert.equal(op, 'f');
  far.frustum('glass', ...args);
}

// Inspect the emitted mesh in the collision frame, including the far silhouette.
const angle = meta.coll[0][5], c = Math.cos(angle), s = Math.sin(angle);
function profile(buckets, limit, draws) {
  assert.equal(buckets.length, draws);
  const out = [];
  for (const pos of buckets) {
    assert.ok(pos.every(Number.isFinite));
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.slice(i, i + 3);
      out.push({x: c*x-s*z, y, z: s*x+c*z});
    }
  }
  assert.ok(out.length / 3 <= limit, 'triangle budget');
  assert.equal(Math.max(...out.map(p => p.y)), 274);
  assert.ok(out.some(p => Math.fround(p.y) === Math.fround(249.6) && p.x < -25), 'roof under mast');
  assert.ok(out.filter(p => p.y > 270).every(p => Math.abs(p.x-21) < 1 && Math.abs(p.z) < 1));
  console.log(id, out.length / 3, 'triangles,', draws, 'buckets');
  return (y, depth) => {
    for (const x of [-26, 26]) for (const z of [-depth, depth]) {
      assert.ok(out.some(p => Math.hypot(p.x-x, p.y-y, p.z-z) < .01), 'missing corner at ' + [x,y,z]);
    }
  };
}
const nearSection = profile(near, 2300, 4);
nearSection(8, 16);
nearSection(104, 11 + 5 * (4/7)**3);
nearSection(232, 11);
const buckets = Object.values(far.b).filter(b => b.pos.length);
for (const { nor, uv, col } of buckets) assert.ok([nor, uv, col].every(a => a.every(Number.isFinite)));
const farSection = profile(buckets.map(b => b.pos), 44, 1);
farSection(-6, 16);
farSection(249.6, 11);

// The two doorways face different ground levels. Inspect every tread and
// the shared edge with the terrain, in the same frame as the collision box.
const ox = (meta.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx;
const oz = (SEOUL_ORIGIN.lat - meta.lat) * SEOUL_ORIGIN.kz;
const anchor = heightAt(ox, oz);
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 10);
for (const side of [-1, 1]) {
  const north = side < 0;
  for (const x of [-5, -3, -1, 1, 3, 5]) {
    const ground = z => heightAt(ox + c*x + s*z, oz + c*z - s*x) - anchor;
    let y = ground(side * 16.5);
    for (let j = 0; j < (north ? 16 : 3); j++) {
      const z = north ? -16.42 + .29*j : 16.35 - .32*j;
      ray.ray.origin.set(c*x + s*z, 3.5, c*z - s*x);
      const tread = ray.intersectObjects(meshes, false)[0]?.point.y;
      assert.ok(Number.isFinite(tread), 'missing step ' + [x,z]);
      if (north) assert.ok(Math.abs(tread - (-2.05 + .16*j)) < .003);
      const next = Math.max(tread, ground(z));
      assert.ok(Math.abs(next - y) <= .171, 'stair edge above grade ' + [x,z,next-y]);
      y = next;
    }
    assert.ok(Math.abs(y - (north ? .35 : 1.41)) < .003, 'landing above terrain');
  }
}
console.log('[PASS] 63 Building facade width, curved sides, roof, mast and distant alignment');
