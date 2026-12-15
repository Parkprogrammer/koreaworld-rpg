import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing English translation for ${gu}`);
  assert.equal(hero.kr, 1, `${id}: expected kr=1`);
  assert.equal(hero.est, 1, `${id}: expected est=1`);
  assert.ok(Math.abs(hero.h - h) < 0.5, `${id}: height mismatch`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 1);
  assert.equal(asset.yOff, -1.5, `${id}: expected yOff=-1.5`);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.ok(manifest.files.includes(asset.glb), `${id}: manifest missing glb path`);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  return { id, triangles, bytes: glb.length };
}

const mireuksa = await checkHeritage({
  id: 'iksan-mireuksa-pagoda', name: '익산 미륵사지 석탑', enName: 'Iksan Mireuksa Temple Site Stone Pagoda',
  gu: '전북 익산시', h: 14.5, maxTris: 2000, maxBytes: 75000
});
const geumseoru = await checkHeritage({
  id: 'gongju-gongsanseong-geumseoru', name: '공주 공산성 금서루', enName: 'Gongju Gongsanseong Fortress Geumseoru Gate',
  gu: '충남 공주시', h: 12.5, maxTris: 2000, maxBytes: 75000
});
console.log('[PASS] Baekje UNESCO heritage landmarks (Iksan Mireuksa Pagoda, Gongju Gongsanseong Geumseoru)', mireuksa, geumseoru);
