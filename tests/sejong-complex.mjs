// The chain of blocks of the Sejong government complex: streets stay open below it, collision and night lighting.
// Its place in the shared tables is checked by bespoke-landmarks.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { survey, groundAt } from '../scripts/lib/modern-kit.mjs';

const id = 'sejong-government-complex';
const { hero, meta, demY } = JSON.parse(readFileSync(`scripts/regional-landmarks/bespoke/${id}.json`));
const S = survey(hero.lat, hero.lon, 0, hero.exclusionRadius);
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// Points across every street, two metres apart, with the ground of the game.
const street = [];
for (const { a, b, hw } of S.roads) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  for (let t = 0; t <= L; t += 2) for (const s of [-1, 0, 1]) street.push([a[0] + dx * t / L - dz / L * hw * s, a[1] + dz * t / L + dx / L * hw * s]);
}
const crossed = [];
for (const c of meta.coll) for (const p of street) if (inside(...p, c.pts)) {
  assert.ok(c.low != null, `a block stands on the street at ${p.map(Math.round)}`);
  crossed.push([p, c]);
}
groundAt(crossed.map(([[x, z]]) => [S.X + x, S.Z + z])).forEach((y, i) => assert.ok(crossed[i][1].low - (y - demY) > 5, 'clear roadway'));
assert.ok(new Set(crossed.map(([, c]) => c)).size >= 12, 'the garden spans the streets');

const bytes = readFileSync('public/' + meta.glb);
const check = await validateBytes(bytes);
assert.equal(check.issues.numErrors + check.issues.numWarnings, 0, JSON.stringify(check.issues.messages.slice(0, 2)));
const stats = inspectGlb(bytes);
assert.ok(stats.tris < 18000 && stats.drawCalls === 1 && bytes.length < 900000, `${stats.tris} triangles, ${stats.drawCalls} draws, ${bytes.length} bytes`);

// No part of the model itself hangs into the street below the bridge over the avenue of the western block.
const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes);
const [node] = doc.getRoot().listNodes().filter(n => n.getMesh()), prim = node.getMesh().listPrimitives()[0], pos = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0'), scale = node.getScale();
const over = crossed.map(([p]) => p);
let above = 0;
for (let i = 0; i < pos.getCount(); i++) {
  const [x, y, z] = pos.getElement(i, []).map((v, k) => v * scale[k]);
  if (!over.some(p => Math.hypot(p[0] - x, p[1] - z) < 2)) continue;
  assert.ok(y > 8, `geometry in the street at ${[x, y, z].map(Math.round)}`);
  if (y > 25) above++;
}
assert.ok(above > 30, 'roof walk spans the road');

// Some offices are lit at night, not all.
const { data, info } = await sharp(Buffer.from(doc.getRoot().listMaterials()[0].getEmissiveTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
let on = 0;
for (let i = 0; i < uv.getCount(); i++) {
  const [u, v] = uv.getElement(i, []), px = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * info.channels;
  if (data[px] > 60) on++;
}
assert.ok(on / uv.getCount() > .02 && on / uv.getCount() < .3, 'partial office illumination ' + on / uv.getCount());
console.log('[PASS] Sejong government complex, bridge clearance, collisions and office lighting');
