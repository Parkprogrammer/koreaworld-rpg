// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta } = JSON.parse(read('data/landmarks-meta.json'));
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const inside = (p, q) => q.reduce((s, a, i) => {
  const b = q[(i + 1) % q.length];
  return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] ? !s : s;
}, false);

for (const [id, field, width, eave] of [['jamsil-stadium', .36, 240, 36], ['worldcup', 1.4, 270, 31]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const down = (x, z) => new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(scene, true)[0]?.point.y;
  assert.ok(Math.abs(down(-6, 6) - field) < .06, id + ' pitch lies open to the sky');
  assert.ok(stats.max[0] - stats.min[0] >= width, id + ' mapped width');
  assert.ok(row.r >= Math.max(...[...row.coll, ...(row.plat || [])].flatMap(c => c.pts.map(p => Math.hypot(...p)))), 'platforms inside the hero radius');
  const stands = row.coll.filter(c => c.h > 20);
  assert.equal(stands.length, 24);
  assert.ok(!row.coll.some(c => inside([-6, 6], c.pts)), 'pitch is free');
  for (const { pts } of stands) {
    const x = pts.reduce((s, p) => s + p[0], 0) / 4, z = pts.reduce((s, p) => s + p[1], 0) / 4;
    assert.ok(down(x, z) > 8, 'stand above each wall');
    const out = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2];
    assert.ok(down(...out) > eave - 3, 'roof over the outer wall');
  }
  for (const { pts, h } of (row.plat || []).filter(p => p.h > 3)) {
    const x = pts[0][0] * .1 + pts[1][0] * .9, z = pts[0][1] * .1 + pts[1][1] * .9;
    const y = down(x, z);
    assert.ok(Math.abs(y - h) < .06 || y > 28, 'deck height');
  }
  if (id === 'worldcup') {
    const c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12);
    const at = (u, v) => [-5.6 + u*c - v*s, 2.2 + u*s + v*c];
    const step = row.plat.find(p => p.slope && inside(at(0, -180), p.pts));
    const [base, dz, z0, dx, x0, rise] = step.slope;
    // All three walking lines, including the first and last tread and the road crossing.
    for (const u of [-16, 3, 16]) {
      for (let i = 0; i < 40; i++) {
        const [x, z] = at(u, -187 + (i+.5)*.52);
        const y = base + rise*Math.floor((dz*(z+z0) + dx*(x+x0))/rise);
        assert.ok(inside([x,z], step.pts) && Math.abs(down(x,z) - y) < .03, 'north stair tread');
      }
      const crossing = at(u, -158);
      const slab = row.coll.find(p => inside(crossing, p.pts));
      assert.ok(slab.low > 4 && Math.abs(down(...crossing) - slab.h) < .04, 'open service road under bridge');
    }
    const binary = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;
    const {buildings} = decodeChunk(binary('c_-15_-1'));
    assert.ok(!buildings.some(({pts}) => inside([-7082.3, -360.6],
      Array.from({length:pts.length/2}, (_,i) => [pts[2*i], pts[2*i+1]]))), 'no shop over the stairs');
    const {heights, cover, n, cell, x0: ox, z0: oz} = decodeTerrainTile(binary('height_-8_-1'));
    const {origin} = JSON.parse(read('chunks/manifest.json'));
    const {heroLandmarks, landmarkDemY} = JSON.parse(read('data/world-static.json'));
    const {lat, lon} = heroLandmarks.find(l => l.id === id);
    const x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
    const deck = row.coll.filter(p => p.h === 5).map(p => p.pts[1]);
    assert.equal(deck.length, 24);
    // Forest terrain rises up to 7 m in flight, even where individual tree models are excluded.
    heights.forEach((h, k) => {
      const a = ox + (k%n)*cell - x + 5.6, b = oz + Math.floor(k/n)*cell - z - 2.2;
      if (cover[k] === 1)
        assert.ok(!inside([a-5.6,b+2.2], deck), 'forest canopy above the stadium');
      if (Math.abs(a*c+b*s) < 44 && Math.abs(b*c-a*s) < 65)
        assert.ok(h < landmarkDemY[id] + field - .06, 'soil above the pitch');
    });
    // At flight distances a second surface under the grass can show through the pitch.
    for (const u of [-32, 7, 30]) {
      const [a, b] = at(u, 21);
      const ray = new Raycaster(new Vector3(a, field + .2, b), new Vector3(0, -1, 0), 0, .4);
      assert.equal(ray.intersectObject(scene, true).length, 1, 'one turf surface');
    }
    for (const v of [-52.5, 52.5]) {
      assert.ok(Math.abs(down(...at(0, v)) - (field+2.56)) < .04, 'crossbar');
    }
  }
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.5], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}
