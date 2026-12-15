import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera } from 'three';
import '../scripts/lib/world-static.mjs';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkBusanLandmark({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Math.abs(hero.h - h) < 0.5);
  assert.ok(hero.lat > 35.0 && hero.lat < 35.3 && hero.lon > 129.0 && hero.lon < 129.3);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing gu translation for ${gu}`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && asset.far && asset.near >= 1800);
  assert.ok(Array.isArray(asset.coll) && asset.coll.length === 1);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    for (const axis of [0, 2]) {
      const edge = t => (node.translation?.[axis] || 0) + (node.scale?.[axis] || 1) * t / (a.normalized ? 32767 : 1);
      assert.ok(edge(a.min[axis]) >= -asset.r && edge(a.max[axis]) <= asset.r, id + " mesh outside culling radius");
    }
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.1, `${id}: base should sit at Y=0 (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 1.5, `${id}: height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(1) };
}

const bifc = checkBusanLandmark({
  id: 'busan-bifc', name: '부산국제금융센터', enName: 'Busan International Finance Center (BIFC)',
  gu: '부산 남구', h: 289, maxTris: 2000, maxBytes: 80000
});
const lct = checkBusanLandmark({
  id: 'haeundae-lct', name: '해운대 엘시티 랜드마크타워', enName: 'Haeundae LCT Landmark Tower',
  gu: '부산 해운대구', h: 411.6, maxTris: 2000, maxBytes: 100000
});
console.log('[PASS] Busan skyline landmarks (BIFC, Haeundae LCT)', bifc, lct);

// Exercise the real low and normal detail transitions with a mobile portrait camera.
const lmData = JSON.parse(bytes('data/landmarks-meta.json'));
lmData.meta = lmData.meta.filter(m => [bifc.id, lct.id].includes(m.id));
const baseURI = new URL('../public/', import.meta.url).href;
for (const m of lmData.meta) m.glb = new URL(m.glb, baseURI).href;
const { document, fetch, ProgressEvent } = globalThis;
globalThis.document = { baseURI, createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
globalThis.ProgressEvent = class {};
globalThis.fetch = async u => typeof u === 'string' && u === 'data/landmarks-meta.json'
  ? Response.json(lmData) : new Response(readFileSync(new URL(u.url)));
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const scene = new Scene();
let quality = 1;
const lm = createLandmarkManager({ scene, nearScale: () => quality });
try {
  const batch = scene.getObjectByName('lm-far-batch');
  const camera = new PerspectiveCamera(55, 390/800, .1, 16000);
  for (const e of lm.entries) {
    const at = d => {
      camera.position.set(e.x, e.y + 2, e.z + d);
      camera.lookAt(e.x, e.y + e.h/2, e.z);
      lm.update(camera.position, camera);
      batch?.onBeforeRender();
      const index = lm.entries.filter(t => t.farMesh).indexOf(e);
      return !!batch?._indirectTexture.image.data.slice(0, batch._multiDrawCount).includes(index);
    };
    for (quality of [1, .6]) {
      const boundary = quality * e.nearRadius;
      assert.ok(at(3500) && !e.nearPromise && !e.nearGroup.visible, e.id + ' distant skyline');
      assert.ok(at(boundary - 1) && !e.nearGroup.visible, e.id + ' placeholder while loading');
      await e.nearPromise;
      assert.ok(!at(boundary - 1) && e.nearGroup.visible && e.nearGroup.children.length === 2);
      assert.ok(at(boundary + 1) && !e.nearGroup.visible, e.id + ' fallback at departure');
      assert.ok(at(3500) && !e.nearLoaded);
      assert.ok(!at(25000), 'outside far radius');
    }
    const geometry = e.farMesh.geometry;
    geometry.computeBoundingBox();
    assert.ok(Math.abs(geometry.boundingBox.max.y - e.h) < .01);
    assert.ok(geometry.attributes.position.count / 3 <= 96);
  }
} finally {
  lm.dispose();
  Object.assign(globalThis, { document, fetch, ProgressEvent });
}
console.log('[PASS] Busan skyline at both quality settings, including streaming and eviction');
