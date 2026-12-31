// node tests/hero-stadiums.mjs
// Stadium heroes: one draw, open bowls, and collision that follows the drawn stands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const pack = JSON.parse(read('data/landmarks-meta.json'));
const { meta } = pack;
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
  console.log('[PASS]', id, stats.tris, 'triangles');
}

for (const [id, top] of [['gocheok-dome', 67.59], ['kspo-dome', 31.8]]) {
  const row = meta.find(m => m.id === id), bytes = read(row.glb), stats = inspectGlb(bytes);
  assert.deepEqual(checkGlbStats(stats, 'landmark', row.glb).errors, []);
  assert.ok(stats.drawCalls === 1 && stats.tris <= 15000 && row.approxDims);
  assert.ok(Math.abs(stats.max[1] - top) < .5, id + ' height');
  console.log('[PASS]', id, stats.tris, 'triangles');
}

// At Gocheok the north pavement sits roughly 5.4 m above the stadium datum.
// A low plinth used to bury the entry, and a full-height wall blocked the stairs.
await import('../scripts/lib/world-static.mjs');
const { ChunkCollider } = await import('../src/streamer.js');
const row = meta.find(m => m.id === 'gocheok-dome'), bytes = read(row.glb);
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
const { fetch, document } = globalThis;
let lm;
try {
  globalThis.fetch = async url => {
    assert.equal(url, 'data/landmarks-meta.json');
    return Response.json({ ...pack, meta: [row] });
  };
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({
    getContext: () => ({fillRect(){}, createLinearGradient: () => ({addColorStop(){}})}),
  }) };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  lm = createLandmarkManager({scene:new Scene(), coll, heightAt:() => 12});
  const [{ x, y, z, plat }] = lm.entries;
  assert.equal(plat.length, 16);
  const down = new Vector3(0,-1,0);
  for (let bay = 0; bay < 6; bay++) {
    let last = 5.1;
    for (const step of [...plat].reverse()) {
      const pts = [bay, bay+1, 12-bay, 13-bay].map(j => step.pts[j]);
      const [u,v] = [0,1].map(k => pts.reduce((s,p) => s+p[k]/4, 0));
      const drawn = new Raycaster(new Vector3(u, 9.5, v), down).intersectObject(scene,true)[0]?.point.y;
      const floor = lm.platformAt(x+u,z+v,y+last,.25)-y;
      assert.ok(Math.abs(drawn-floor) < .025 && floor >= last-.001, 'every tread matches the walking surface');
      assert.equal(coll.push({x:x+u,z:z+v},.35,y+floor+.7),null,'clear approach to each door');
      last = floor;
    }
    assert.ok(Math.abs(last-7.7) < .01);
  }
  assert.ok(coll.push({x:x+3,z:z-97},.35,y+8),'closed door');
  assert.ok(coll.push({x,z:z-104},.35,y+6.5),'handrail');
  assert.ok(coll.push({x:x+3,z:z-104},.35,y+25),'overhanging shell');
  assert.equal(coll.push({x:x+3,z:z-110},.35,y+6),null,'public pavement');
  console.log('[PASS] Gocheok north stair, six door approaches, rails and dome');
} finally {
  lm?.dispose();
  globalThis.fetch=fetch;
  globalThis.document=document;
}
