import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkRegional({ id, name, enName, gu, h, maxTris, maxBytes, parts = 1, calls = 2 }) {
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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === parts);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, calls, `${id}: draw calls`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);
  return { id, triangles, bytes: glb.length };
}

const busan = await checkRegional({
  id: 'busan-station-ktx', name: '부산역 KTX 역사', enName: 'Busan Station KTX',
  gu: '부산 동구', h: 28, maxTris: 2500, maxBytes: 35000
});
const daejeon = await checkRegional({
  id: 'daejeon-korail-towers', name: '대전역 철도기관사옥', enName: 'Daejeon Station Twin Towers (Korail HQ)',
  gu: '대전 동구', h: 150, maxTris: 2500, maxBytes: 35000
});
const gwangmyeong = await checkRegional({
  id: 'gwangmyeong-ktx', name: '광명역 KTX 역사', enName: 'Gwangmyeong KTX Station',
  gu: '경기 광명시', h: 34, maxTris: 13000, maxBytes: 1024000, parts: 46, calls: 3
});
const station = meta.find(m => m.id === gwangmyeong.id);
assert.ok(Math.abs(station.ry + .408) < .001, 'station follows track alignment');
const blocked = (x,z) => station.coll.some(([l,r,a,b]) => x >= l && x <= r && z >= a && z <= b);
for (const sign of [-1,1]) {
  assert.ok(blocked(sign*45,0) && blocked(0,sign*151), 'columns and hall');
  for(let z=-150; z<=150; z++) assert.ok(!blocked(sign*43,z), 'clear covered walkway');
}
console.log('[PASS] Regional KTX station landmarks', busan, daejeon, gwangmyeong);
