import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Math.abs(hero.h - h) < 0.5);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing gu translation for ${gu}`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.near >= 1200);
  assert.ok(Array.isArray(asset.coll) && asset.coll.length === 1);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC0-1.0');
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
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.1, `${id}: base should sit at Y=0 (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 1.5, `${id}: height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(1) };
}

const gj = checkLandmark({
  id: 'gyeongju-tower', name: '경주타워', enName: 'Gyeongju Tower',
  gu: '경북 경주시', h: 82, maxTris: 2000, maxBytes: 80000
});
// Check the shipped geometry, including the light strips, from both plazas.
// A painted profile on a solid block must fail even if its budget is identical.
const { scene: tower } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes('models/heroes/gyeongju-tower.glb')).buffer, '');
tower.updateMatrixWorld();
const hit = (x, y, z, dx, dz) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz)).intersectObject(tower)[0]?.point;
for (const side of [-1, 1]) {
  const blocked = (x, y) => !!hit(x, y, side * 30, 0, -side);
  for (const y of [6, 20, 35, 55, 64, 69]) {
    assert.ok(!blocked(.1, y), `tower or lights block sky at height ${y}`);
    assert.ok(blocked(side * 15, y), 'glazed flank missing');
  }
  assert.ok(blocked(.1, 3) && blocked(.1, 77), 'missing podium or observation deck');
  // Probe from inside the void, beyond both front faces. Nine eave tips
  // project farther into the building than the shaft immediately below.
  for (const z of [-5, 5]) {
    const span = y => hit(0, y, z, side, 0)?.x * side;
    let eaves = 0, last = -1;
    for (let y = 5.1; y < 60; y += .2) {
      const w = span(y);
      assert.ok(w > 2 && w < 13, `gap in lining at ${y}, ${z}`);
      if (w - span(y - .5) > .9 && y - last > 2) { eaves++; last = y; }
    }
    assert.equal(eaves, 9, 'nine storeys must read in the depth of the opening');
  }
}

const gn = checkLandmark({
  id: 'gangneung-ktx-station', name: '강릉역 KTX 역사', enName: 'Gangneung Station KTX',
  gu: '강원 강릉시', h: 22, maxTris: 2000, maxBytes: 80000
});
console.log('[PASS] Gyeongbuk and Gangwon landmarks (Gyeongju Tower, Gangneung KTX)', gj, gn);
