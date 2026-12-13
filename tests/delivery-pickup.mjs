// Start a real delivery with each row forced as the sole pickup candidate.
// The quest can be accepted before the neighbour chunk has streamed in.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { decodeChunk } from '../src/chunk-format.js';
import { colGeo, fmt, pointInPoly } from '../src/streamer.js';

const read = path => fs.readFileSync('public/' + path);
const json = path => JSON.parse(read(path));
const { chunks, grid, origin } = json('chunks/manifest.json');
const tile = chunks['20,6'], rows = json('chunks/' + tile.sFile);
const { buildings } = decodeChunk(read('chunks/' + tile.file));
const mall = buildings[96], name = '강변테크노마트';
assert.ok(!('pickupAreas' in tile), 'keep extended shapes out of the packed chunk table');
const catalog = json('data/quests-catalog.json');
assert.deepEqual(catalog.pickupAreas[tile.sFile].find(a => a[0] === name)[1], Array.from(mall.pts, v => Math.round(v * 10) / 10));
const world = json('data/world-static.json');
const [, , lon, lat] = world.jumpSpots.find(p => p[0] === name);
const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
assert.ok(!buildings.some(b => pointInPoly(x, z, b.pts)), 'entrance must be outside buildings');
const shaders = json('data/streamer-shaders.json');
const en = json('i18n/en.json');
let row, hud, moved;
const el = () => ({ children: [{}, {}], style: {}, querySelector: el, querySelectorAll: () => [], remove() {} });
globalThis.document = {
  head: { appendChild() {} }, body: { classList: { remove() {} } }, createElement: el, getElementById: () => null
};
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.__koopLib = {
  THREE, mergeGeometries, colGeo, fmt, getSh: () => shaders, ldJ() {}, svJ() {},
  Dist: { SEOUL_DISTRICTS: [], SEOUL_HERO_LANDMARKS: world.heroLandmarks, TIME_MACHINE_RECONSTRUCTIONS: [], detectSeoulDistrict() {} },
  mkEl: (_, { id }) => id === 'quest-hud' ? (hud = el()) : el()
};
globalThis.fetch = async path => {
  if (path === 'data/quests-catalog.json') return Response.json(catalog);
  assert.equal(path, 'chunks/' + tile.sFile);
  return { ok: true, json: () => [row] };
};
const { createQuestManager, loadQuestMeta, setPhotoSpots } = await import('../public/quests/quests.js');
await loadQuestMeta();
setPhotoSpots([], world.questStatic);
const pos = new THREE.Vector3(x, 0, z);
const manager = createQuestManager({
  scene: new THREE.Scene(), st: { pos }, manifest: { origin, grid, chunks: { '20,6': tile } },
  heightAt: () => 0, assetUrl: p => p, teleport: (...p) => { moved = p; }
});
globalThis.__jumpSpots = [[name, x, z]];
const go = () => {
  moved = null;
  hud.onclick({ target: { dataset: { qact: 'go' } } });
  return moved;
};
let count = 0;
for (const shop of rows) {
  row = Object.freeze(shop);
  const indoor = pointInPoly(row[0], row[1], mall.pts);
  const m = await manager.startJob('delivery');
  assert.equal(m.shopName, row[4] || catalog.fallback.shop);
  assert.deepEqual([m.x, m.z], indoor ? [x, z] : row.slice(0, 2), m.shopName);
  if (!indoor) {
    assert.deepEqual(go(), [row[0] + 12, row[1] + 12]);
    continue;
  }
  count++;
  assert.deepEqual(go(), [x, z]);
  pos.set(x + 25, 0, z);
  manager.update(.25);
  assert.equal(m.phase, 'pickup');
  pos.set(x, 0, z);
  manager.update(.25);
  assert.equal(m.phase, 'dropoff');
  assert.deepEqual(go(), [m.toX + 12, m.toZ + 12]);
}
assert.equal(count, 29);
row = rows.find(s => pointInPoly(s[0], s[1], mall.pts));
globalThis.__i18n = { on: true, en: key => en[key] };
assert.equal(globalThis.__i18n.en(name), 'Gangbyeon Techno Mart');
const english = await manager.startJob('delivery');
assert.deepEqual([english.x, english.z], [x, z]);
globalThis.__jumpSpots = [];
const legacy = await manager.startJob('delivery');
assert.deepEqual([legacy.x, legacy.z], row.slice(0, 2));
manager.dispose();
console.log('Gangbyeon delivery: ' + count + ' indoor pickups, ' + (rows.length - count) + ' other stores unchanged');
