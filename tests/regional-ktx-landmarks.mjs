import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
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
  gu: '대전 동구', h: 150, maxTris: 2500, maxBytes: 35000, parts: 3
});
const hall = await checkRegional({
  id: 'daejeon-station-ktx', name: '대전역 KTX 역사', enName: 'Daejeon KTX Station',
  gu: '대전 동구', h: 15.16, maxTris: 15000, maxBytes: 550000, parts: 56, calls: 3
});
const rail = meta.find(e=>e.id===hall.id);
const office = worldStatic.heroLandmarks.find(e=>e.id===daejeon.id);
const row = JSON.parse(bytes('props-ext/station-halls.json')).s.find(r=>r[12]===254986473);
assert.equal(row[14],hall.id);
assert.equal(rail.ry,Math.PI/8);
assert.equal(meta.find(e=>e.id===daejeon.id).ry,rail.ry);
const {lat,lon,kx,kz} = JSON.parse(bytes('chunks/manifest.json')).origin;
assert.ok(Math.hypot((office.lon-lon)*kx-row[1],(lat-office.lat)*kz-row[2])>190);
assert.ok(Math.abs(office.lat-36.3312194)<.00001 && Math.abs(office.lon-127.4362917)<.00001);
for (const x of [-17,5,27]) {
  assert.ok(!rail.coll.some(([l,r])=>x>=l && x<=r), 'clear track corridor');
}
// The facade shader reconstructs metres from the quantized panel coordinates.
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const towers = await io.read('public/' + meta.find(e=>e.id===daejeon.id).glb);
const panel = towers.getRoot().listNodes().find(n=>n.getName()==='DaejeonKorailTowers_panel');
const primitive = panel.getMesh().listPrimitives()[0];
assert.equal(primitive.getMaterial().getName(),panel.getName());
assert.deepEqual(panel.getScale(),[78,78,78]);
assert.ok(panel.getTranslation().every((v,i)=>Math.abs(v-[-3.6464,72,0][i])<.001));
const positions = primitive.getAttribute('POSITION');
const heights = Array.from({length:positions.getCount()},(_,i)=>72+78*positions.getElement(i,[])[1]);
assert.ok(heights.some(y=>Math.abs(y-136)<.01) && Math.abs(Math.max(...heights)-150)<.01);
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
console.log('[PASS] Regional KTX station landmarks', busan, daejeon, hall, gwangmyeong);
