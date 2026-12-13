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
const { chunks, grid, origin, namedBuildings } = json('chunks/manifest.json');
const catalog = json('data/quests-catalog.json');
const world = json('data/world-static.json');
const sites = [
  ['20,6', '강변테크노마트', 96, 29],
  ['-16,13', '신도림테크노마트', 16, 27],
  ['-16,12', '디큐브시티 타워동', 42, 7],
  ['0,0', '롯데호텔 및 백화점 본관동', 19, 17]
];
const pins = sites.map(([, name]) => {
  const [, ref, lon, lat, yaw] = world.jumpSpots.find(p => p[0] === name);
  assert.ok(!ref && Number.isFinite(yaw), name);
  return [name, (lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz, yaw];
});
const shaders = json('data/streamer-shaders.json');
const en = json('i18n/en.json');
let row, hud, moved, tile;
const el = () => ({ children: [{}, {}], style: {}, querySelector: el, querySelectorAll: () => [], remove() {} });
globalThis.document = {
  head: { appendChild() {} }, body: { classList: { remove() {} } }, createElement: el, getElementById: () => null
};
globalThis.window = globalThis;
const events = new EventTarget(), saves = new Map();
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);
globalThis.__koopLib = {
  THREE, mergeGeometries, colGeo, fmt, getSh: () => shaders,
  ldJ: key => saves.get(key), svJ: (key, data) => saves.set(key, structuredClone(data)),
  Dist: { SEOUL_DISTRICTS: [], SEOUL_HERO_LANDMARKS: world.heroLandmarks, TIME_MACHINE_RECONSTRUCTIONS: [], detectSeoulDistrict() {} },
  mkEl: (_, { id }) => id === 'quest-hud' ? (hud = el()) : el()
};
globalThis.fetch = async path => {
  if (path === 'data/quests-catalog.json') return Response.json(catalog);
  assert.equal(path, 'chunks/' + tile.sFile);
  return { ok: true, json: () => [row] };
};
const { createQuestManager, loadQuestMeta, setPhotoSpots } = await import('../public/quests/quests.js');
const meta = await loadQuestMeta();
setPhotoSpots([], world.questStatic);
const pos = new THREE.Vector3();
const st = { pos, mode: 'walk' };
const manifest = { origin, grid, chunks: {} };
const manager = createQuestManager({
  scene: new THREE.Scene(), st, manifest,
  heightAt: () => 0, assetUrl: p => p, teleport: (...p) => { moved = p; }
});
const go = () => {
  moved = null;
  hud.onclick({ target: { dataset: { qact: 'go' } } });
  return moved;
};
const step = (x, z) => { pos.set(x, 0, z); manager.update(.25); };
let pickups = 0, others = 0;
for (const [key, name, index, count] of sites) {
  tile = chunks[key];
  manifest.chunks = { [key]: tile };
  const rows = json('chunks/' + tile.sFile);
  const { buildings } = decodeChunk(read('chunks/' + tile.file));
  const mall = buildings[index], dst = namedBuildings.find(b => b[3] === name);
  const [, x, z, yaw] = pins.find(p => p[0] === name);
  const [bx, bz] = dst;
  assert.ok(!('pickupAreas' in tile), 'keep extended shapes out of the packed chunk table');
  assert.deepEqual(catalog.pickupAreas[tile.sFile].find(a => a[0] === name)[1],
    Array.from(mall.pts, v => Math.round(v * 10) / 10));
  assert.ok(pointInPoly(bx, bz, mall.pts), name + ' centre is inside');
  assert.ok(!buildings.some(b => pointInPoly(x, z, b.pts)), name + ' entrance must be outside buildings');
  assert.ok(en[name], name);
  if (key === '20,6') assert.equal(en[name], 'Gangbyeon Techno Mart');
  globalThis.__jumpSpots = pins;
  pos.set(x, 0, z);
  manifest.namedBuildings = [dst];
  // Force a delivery to this named building from a real, eligible shop.
  row = rows.find(s => Math.hypot(s[0] - bx, s[1] - bz) >= 380);
  const m = await manager.startJob('delivery');
  assert.equal(m.toName, name);
  assert.deepEqual([m.toX, m.toZ], [x, z], name + ' dropoff');
  assert.deepEqual(go(), [row[0] + 12, row[1] + 12]);
  step(row[0], row[1]);
  assert.equal(m.phase, 'dropoff');
  assert.deepEqual([m.x, m.z], [x, z]);
  st.mode = 'fly'; st.camYaw = 0;
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, 0);
  st.mode = 'walk';
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, yaw);
  assert.equal(st.camPitch, -.04);
  assert.equal(st.yaw, yaw - Math.PI);
  const before = manager.stats();
  step(x + 27, z);
  assert.equal(manager.activeMission, m);
  step(x, z);
  assert.equal(manager.activeMission, null);
  step(x, z);
  assert.equal(manager.state.jobsDone.delivery, before.jobsDone.delivery + 1);
  assert.equal(manager.state.won, before.won + m.fare);

  // An unrelated name inside the polygon or the same name elsewhere is not a match.
  for (const other of [[bx, bz, dst[2], 'other'], [bx + (bx >= row[0] ? 180 : -180), bz, dst[2], name]]) {
    manifest.namedBuildings = [other];
    const order = await manager.startJob('delivery');
    assert.deepEqual([order.toX, order.toZ], other.slice(0, 2));
    step(row[0], row[1]);
    assert.deepEqual(go(), [other[0] + 12, other[1] + 12]);
  }

  // The pickup and dropoff may have different offset policies.
  manifest.namedBuildings = [];
  let inside = 0;
  globalThis.__i18n = { on: true, en: key => en[key] };
  globalThis.__jumpSpots = [[name, x + 5000, z + 5000], ...pins];
  for (const shop of rows) {
    row = Object.freeze(shop);
    const indoor = pointInPoly(row[0], row[1], mall.pts);
    const order = await manager.startJob('delivery');
    assert.equal(order.shopName, row[4] || catalog.fallback.shop);
    assert.deepEqual([order.x, order.z], indoor ? [x, z] : row.slice(0, 2), order.shopName);
    if (!indoor) {
      assert.deepEqual(go(), [row[0] + 12, row[1] + 12]);
      others++;
      continue;
    }
    inside++;
    st.camYaw = 0;
    assert.deepEqual(go(), [x, z]);
    assert.equal(st.camYaw, yaw);
    step(x + 25, z);
    assert.equal(order.phase, 'pickup');
    step(x, z);
    assert.equal(order.phase, 'dropoff');
    assert.deepEqual(go(), [order.toX + 12, order.toZ + 12]);
  }
  delete globalThis.__i18n;
  assert.equal(inside, count, name);
  pickups += inside;
  const areas = meta.pickupAreas;
  for (const legacyPins of [[], [[name, x + 5000, z]], pins]) {
    globalThis.__jumpSpots = legacyPins;
    if (legacyPins === pins) meta.pickupAreas = undefined;
    row = rows.find(s => pointInPoly(s[0], s[1], mall.pts));
    const legacy = await manager.startJob('delivery');
    assert.deepEqual([legacy.x, legacy.z], row.slice(0, 2));
    manifest.namedBuildings = [dst];
    row = rows.find(s => Math.hypot(s[0] - bx, s[1] - bz) >= 380);
    const oldDst = await manager.startJob('delivery');
    assert.deepEqual([oldDst.toX, oldDst.toZ], [bx, bz]);
  }
  meta.pickupAreas = areas;
}
// The destination may be in the next chunk. Possession changes the wallet,
// while route and quest progress follow the player through the handover.
{
  tile = chunks['-16,12'];
  const [name, x, z] = pins.find(p => p[0] === '신도림테크노마트');
  const dst = namedBuildings.find(b => b[3] === name);
  row = json('chunks/' + tile.sFile).find(s => Math.hypot(s[0] - dst[0], s[1] - dst[1]) > 380);
  pos.set(row[0], 0, row[1]);
  manifest.chunks = { '-16,12': tile, '-16,13': chunks['-16,13'] };
  manifest.namedBuildings = [dst];
  globalThis.__jumpSpots = [[name, x, z]]; // old pins had no heading
  const m = await manager.startJob('delivery');
  assert.equal(m.shopName, row[4]);
  step(row[0], row[1]);
  assert.equal(m.phase, 'dropoff');
  dispatchEvent(new Event('koop:body-save'));
  const key = catalog.keys[0], oldWallet = saves.get(key).won;
  saves.set(key, { ...saves.get(key), won: 500 });
  dispatchEvent(new Event('koop:body'));
  assert.equal(manager.state.won, 500);
  st.camYaw = .25;
  assert.deepEqual(go(), [x, z]);
  assert.equal(st.camYaw, .25);
  step(x, z);
  assert.equal(saves.get(key).won, 500 + m.fare);
  const xp = manager.state.xp;
  saves.set(key, { ...saves.get(key), won: oldWallet });
  dispatchEvent(new Event('koop:body'));
  assert.equal(manager.state.won, oldWallet);
  assert.equal(manager.state.xp, xp);
}
manager.dispose();
console.log('Delivery entrances: ' + pickups + ' indoor pickups, ' + others + ' other stores unchanged, ' + sites.length + ' named dropoffs');
