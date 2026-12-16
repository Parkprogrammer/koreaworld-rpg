// Match distant silhouettes to the same terrain triangle as their near models.
// Re-run with --write after changing Seoul DEM tiles. yOff belongs to the mesh.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeTerrainTile, terrainTileCoords } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';
import { sampleTri } from '../src/streamer.js';

const ids = [
  'seoul-station', 'seoul-square', 'yongsan-station', 'amorepacific-hq', 'seoul-dragon-city',
  'cheongnyangni-station', 'yeongdeungpo-station',
  'seoul-station-street', 'ddp-street', 'lotte-mall-street', 'coex-street',
  'ifc-parc1', 'parc1', 'samsung-seocho', 'gfc-tower', 'coex', 'lotte-tower',
  'kyobo-tower', 'shinsegae-main', 'jongno-tower', '63-building', 'tower-palace',
  'hyperion', 'seongsu-towers', 'wangsimni-station', 'dcube-city', 'sindorim-techno-mart',
];
const worldPath = 'public/data/world-static.json';
const world = JSON.parse(readFileSync(worldPath));
const { meta } = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const { terrain } = JSON.parse(readFileSync('public/chunks/manifest.json'));
const changes = [];
for (const id of ids) {
  const item = meta.find(e => e.id === id);
  const site = item.inline ? item : world.heroLandmarks.find(e => e.id === id);
  const x = (site.lon - origin.lon) * origin.kx, z = (origin.lat - site.lat) * origin.kz;
  const [tx, tz] = terrainTileCoords(x, z);
  const file = terrain.template.replace('{tx}', tx).replace('{tz}', tz);
  const t = decodeTerrainTile(Uint8Array.from(readFileSync('public/' + file)).buffer);
  assert.ok(t && x >= t.x0 && z >= t.z0 && x < t.x0 + (t.n - 1) * t.cell && z < t.z0 + (t.n - 1) * t.cell, id);
  const height = sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
  assert.ok(Number.isFinite(height), id);
  const y = Number(height.toFixed(2));
  if (world.landmarkDemY[id] !== y) {
    changes.push([id, world.landmarkDemY[id], y]);
    world.landmarkDemY[id] = y;
  }
}
if (process.argv.includes('--write') && changes.length) {
  writeFileSync(worldPath, JSON.stringify(world, null, 2) + '\n');
  console.table(changes);
} else {
  assert.deepEqual(changes, [], 'Height mismatch, run node scripts/bake-seoul-tower-heights.mjs --write');
  console.log('[PASS] Seoul landmark terrain anchors', ids.length);
}
