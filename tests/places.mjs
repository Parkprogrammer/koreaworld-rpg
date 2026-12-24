// The places of public/places (Hongdae, Seongsu, Itaewon, Gangnam ...): list, modules, shape builder. Run: node tests/places.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { SITES } from '../public/places/sites.js';
import { shapes, underside } from '../public/places/shapes.js';
import { together } from '../public/places/garosu-gil-art.js';

globalThis.document ??= {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} }; // some modules look for them when they load
const dir = new URL('../public/places/', import.meta.url), src = f => readFileSync(new URL(f, dir), 'utf8');
{ // every site loads and can be built; ids are used in saves, so they stay unique
  assert.equal(new Set(SITES.map(s => s.id)).size, SITES.length);
  for (const s of SITES) {
    assert.ok(s.lat > 37.4 && s.lat < 37.7 && s.lon > 126.7 && s.lon < 127.2 && s.r >= 100 && s.r <= 800, s.id);
    assert.equal(typeof (await import(`../public/places/${s.id}.js`)).create, 'function', s.id);
  }
}
{ // nothing of the page renderer may be patched in: both renderers run these places
  for (const f of readdirSync(dir)) assert.ok(!/onBeforeCompile|ShaderMaterial|npc\.meshes/.test(src(f)), f);
}
{ // a place that waits for the city must wait as long as it takes, or it stays empty on a slow connection
  for (const id of ['bongeunsa-yard', 'garosu-gil', 'haebangchon', 'seongsu-popups']) assert.ok(!/for \(let i = 0; i < \d+ && [^;]*K\.closed[^;]*;/.test(src(id + '.js')), id);
}
{ // parts, left out triangles and the joined sheets
  const S = shapes(THREE); S.box(0, 0, 0, 1, 1, 1, '#ffffff'); assert.equal(S.triangles, 12);
  S.unseen = underside; S.box(0, 0, 0, 1, 1, 1, '#ffffff'); assert.equal(S.triangles, 22);
  const A = shapes(THREE).face(0, 0, 0, 1, 1, 0, [0, 0, 1, 1]), B = shapes(THREE).face(0, 0, 1, 1, 1, 0, [0, 0, 1, 1]), g = together(THREE, A, B), u = g.attributes.uv;
  assert.equal(g.index.count, 12); assert.equal(Math.max(...g.index.array), 7);
  for (let i = 0; i < 8; i++) assert.ok(i < 4 ? u.getX(i) >= .5 : u.getX(i) <= .5);
}
{ // the Maitreya of Bongeunsa stands west of the main hall, not behind it
  const m = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url), 'utf8')).meta.find(q => q.id === 'bongeunsa'), p = m.coll.find(c => c.pts);
  assert.ok(p && p.pts.every(([x]) => x < -90) && m.r > 100);
}
{ // every place can be found in the search, the random trip and the daily destination, with a view on arrival
  const { jumpSpots } = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url), 'utf8')), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  for (const s of SITES) {
    const near = jumpSpots.filter(([, , lon, lat, yaw]) => Number.isFinite(yaw) && Math.hypot((lon - s.lon) * 88237, (lat - s.lat) * 110950) < s.r * .8);
    assert.ok(near.some(([name]) => en[name]), s.id);
  }
}
{ // the fair in the COEX hall: small enough for phones, everything offered can be reached, the wheel stops at the prize under its pointer
  const { plan, under, STANDS, today } = await import('../public/places/coex-hall-fair.js'), ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ width: 10, addColorStop() {} })), set: (o, k, v) => (o[k] = v, true) });
  const old = document.createElement; document.createElement = () => ({ width: 0, height: 0, getContext: () => ctx });
  const K = { reward() {}, cue() {}, toast() {}, say() {}, tr: s => s }, A = { close() {}, tick() {}, hall: null }, P = plan(THREE, K, A, { low: true, hour: 14 }); document.createElement = old;
  let sheets = new Set(), tris = 0; P.group.traverse(m => { if (m.isMesh) { sheets.add(m.material.map); tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; } });
  assert.equal(sheets.size, 1); assert.ok(tris < 15000, tris); assert.equal(P.hit(P.start.x, P.start.z), false);
  for (const q of P.test.near) if (q.label !== '앉아 보기') assert.equal(P.hit(q.x, q.z), false, q.label); // a chair is sat on, not walked to
  for (const q of P.people) assert.ok(Math.abs(q.x) < 16 && q.z > 0 && q.z < 45);
  assert.equal(Object.keys(STANDS).length, 6); assert.equal(under(0), 0); assert.equal(under(-Math.PI / 4), 1); assert.equal(under(Math.PI / 4 + 40 * Math.PI), 7); assert.equal(today().spun, 0);
}
{ // lamp light on the ground belongs to a place that exists
  const { POOLS } = await import('../public/places/pools.js');
  for (const id in POOLS) assert.ok(SITES.some(s => s.id === id) && POOLS[id].list.every(q => q.every(Number.isFinite)), id);
}
console.log(`[PASS] ${SITES.length} places`);
