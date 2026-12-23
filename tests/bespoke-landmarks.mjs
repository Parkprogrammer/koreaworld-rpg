// Models of real buildings that replaced a shared archetype: registered once, light enough, standing on their own outline,
// and clear of each other. See scripts/regional-landmarks/README.md.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { latLonToXZ } from '../scripts/lib/heritage-park-kit.mjs';
import { bespokeEntries } from './helpers/bespoke-sites.mjs';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const world = json('public/data/world-static.json'), en = json('public/i18n/en.json');
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

console.log(execFileSync(process.execPath, ['scripts/regional-landmarks/register-bespoke.mjs', '--check'], { encoding: 'utf8' }).trim());
const ids = bespokeEntries.map(e => e.hero.id);
assert.equal(new Set(ids).size, ids.length, 'a place is in two groups');

const outlines = [];
for (const { hero, demY, meta, i18n } of bespokeEntries) {
  const { id } = hero, file = 'public/' + meta.glb, manifest = `contributions/assets/${id}.json`;
  assert.ok(existsSync(file) && existsSync(manifest), `${id}: missing GLB or manifest`);
  const check = checkManifest(path.resolve(manifest), json(manifest));
  assert.deepEqual([check.errors, check.warnings], [[], []], id);
  const bytes = readFileSync(file), report = await validateBytes(new Uint8Array(bytes));
  assert.equal(report.issues.numErrors, 0, `${id}: ${JSON.stringify(report.issues.messages.slice(0, 3))}`);
  const stats = inspectGlb(bytes);
  assert.ok(stats.tris <= 20000 && stats.drawCalls <= 3 && bytes.length <= 9e5, `${id}: ${stats.tris} triangles, ${stats.drawCalls} draws, ${bytes.length} bytes`);
  assert.ok(Number.isFinite(demY) && hero.kr === 1 && hero.est === 1 && meta.approxDims && meta.approxFacade, `${id}: estimates need their flags`);
  assert.equal(world.heroLandmarks.filter(h => h.name === hero.name).length, 1, `${id}: name used twice`);
  for (const [ko, text] of Object.entries(i18n)) assert.ok(text && en[ko], `${id}: no English for ${ko}`);
  const X = latLonToXZ(hero.lat, hero.lon), P = hero.exclusionPoly.map(([la, lo]) => latLonToXZ(la, lo));
  const reach = Math.max(...P.map(([x, z]) => Math.hypot(x - X[0], z - X[1])));
  for (const k of meta.coll) {
    const q = Array.isArray(k) ? [[k[0], k[2]], [k[1], k[2]], [k[1], k[3]], [k[0], k[3]]] : k.pts.flatMap((v, i) => (i % 2 ? [] : [[v, k.pts[i + 1]]]));
    for (const [x, z] of q) assert.ok(Math.hypot(x, z) < reach + 2, `${id}: collision at ${x}, ${z} leaves the outline`);
    assert.ok((Array.isArray(k) ? k[4] : k.h) > 0, `${id}: flat collision`);
  }
  outlines.push({ id, P, X });
}
for (const [i, a] of outlines.entries()) for (const b of outlines.slice(i + 1))
  assert.ok(!a.P.some(p => inside(...p, b.P)) && !b.P.some(p => inside(...p, a.P)), `${a.id} overlaps ${b.id}`);
console.log(`[PASS] ${ids.length} models of real buildings`);
