import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/world-static.mjs';

const id = '63-building';
const old = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { LandmarkAssembler, SEOUL_TOP15_META } = await import('../src/landmarks/index.js');
const region = await import('../src/landmarks/hero-regions/hero-central-han.js');
globalThis.fetch = old;
const near = new LandmarkAssembler(), far = new LandmarkAssembler();
region[id](near);
const meta = SEOUL_TOP15_META.find(m => m.id === id);
assert.ok(meta.far);
assert.deepEqual(meta.coll, [[-27,27,-16.5,16.5,249.6,-.38]]);
const shapes = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json')).farShapes[id];
for (const [op, ...args] of shapes) {
  assert.equal(op, 'f');
  far.frustum('glass', ...args);
}

// Inspect the emitted mesh in the collision frame, including the far silhouette.
const angle = meta.coll[0][5], c = Math.cos(angle), s = Math.sin(angle);
function profile(model, limit, draws) {
  const buckets = Object.values(model.b).filter(b => b.pos.length);
  assert.equal(buckets.length, draws);
  const out = [];
  for (const { pos, nor, uv, col } of buckets) {
    assert.ok([pos, nor, uv, col].every(a => a.every(Number.isFinite)));
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.slice(i, i + 3);
      out.push({x: c*x-s*z, y, z: s*x+c*z});
    }
  }
  assert.ok(out.length / 3 <= limit, 'triangle budget');
  assert.equal(Math.max(...out.map(p => p.y)), 274);
  assert.ok(out.some(p => p.y === 249.6 && p.x < -25), 'roof under mast');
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
const farSection = profile(far, 44, 1);
farSection(-6, 16);
farSection(249.6, 11);
console.log('[PASS] 63 Building facade width, curved sides, roof, mast and distant alignment');
