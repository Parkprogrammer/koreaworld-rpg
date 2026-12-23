// KAIST main campus: one placed GLB per named building, converted from yj-yu/kaist-rpg.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const { landmarks, archetypes } = json('scripts/regional-landmarks/reusable/kaist-campus.json');
const world = json('public/data/world-static.json'), meta = json('public/data/landmarks-meta.json').meta, en = json('public/i18n/en.json');
const heroes = new Map(world.heroLandmarks.map(h => [h.id, h])), metas = new Map(meta.map(m => [m.id, m]));
assert.ok(landmarks.length >= 120, 'the campus lost buildings');
assert.ok(!heroes.has('daejeon-kaist-main-gate'), 'the generic gate would stand inside the campus');
assert.equal(new Set(landmarks.map(l => l.hero.name)).size, landmarks.length, 'duplicate names');

let triangles = 0;
for (const { hero, meta: m, demY, i18n } of landmarks) {
  const { id } = hero;
  assert.deepEqual(heroes.get(id), hero, `${id}: run register-reusable`);
  assert.deepEqual(metas.get(id), m, `${id}: run register-reusable`);
  assert.equal(world.landmarkDemY[id], demY);
  assert.equal(en[hero.name], i18n[hero.name]);
  assert.ok(hero.lat > 36.36 && hero.lat < 36.38 && hero.lon > 127.35 && hero.lon < 127.373, `${id}: off campus`);
  assert.ok(demY > 35 && demY < 125, `${id}: ground ${demY}`);
  assert.ok(hero.exclusionPoly.length >= 3);
  const glb = readFileSync('public/' + m.glb), doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = doc.meshes.flatMap(x => x.primitives);
  assert.equal(draws.length, 1, `${id}: ${draws.length} draws`);
  triangles += draws.reduce((s, p) => s + doc.accessors[p.indices].count / 3, 0);
  for (const { uri } of doc.images || []) if (uri) assert.ok(existsSync('public/models/heroes/' + uri), `${id}: ${uri} missing`);
  // The walls start below the ground and the roof stands above it.
  const y = doc.nodes.flatMap(n => doc.meshes[n.mesh].primitives.flatMap(p => { const a = doc.accessors[p.attributes.POSITION]; return [a.min[1], a.max[1]].map(v => n.translation[1] + n.scale[1] * v / 32767); }));
  assert.ok(Math.min(...y) < -1 && Math.max(...y) > 2, `${id}: ${Math.min(...y)} to ${Math.max(...y)} m`);
}
// The ground is levelled where the models stand.
const pads = json('public/data/korea-atlas.json').cfg.pads.filter(([x, z]) => x >= 32 && x <= 36 && z >= 131 && z <= 135);
assert.ok(pads.reduce((n, p) => n + p[3].length, 0) > 3000, 'the campus terrain pads are missing');
for (const id of ['kaist-n1', 'kaist-e11', 'kaist-e14', 'kaist-e9', 'kaist-n3', 'kaist-e4']) assert.ok(metas.has(id), `${id} missing`);
assert.ok(triangles < 800000, `campus grew to ${triangles} triangles`);
console.log(`[PASS] KAIST campus: ${landmarks.length} buildings, ${Math.round(triangles)} triangles`, archetypes.length);
