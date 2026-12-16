// Jongno 3-ga, Donhwamun-ro 24 and 26. The footprint, height and sign sources
// stay in the chunk files. Wall colours, bay spacing and sign sizes are estimates.
// 2020 Seoul Institute street photo and close views of the same corner
// https://commons.wikimedia.org/?curid=147880986
// Northwest corner, dark warm-brown cladding over an angled shopfront.
// The 2020 photo above shows the full facade. These public posts show
// the shared entrance and the lower level only. Capture dates unknown.
// https://blog.naver.com/soic2364/222857105527
// https://blog.naver.com/luckyfinder_service/224360872616
// Six storeys and 1.6 m bays preserve estimated game values.
// https://commons.wikimedia.org/?curid=93069252
// https://commons.wikimedia.org/?curid=93069238
// Dansungsa floor count https://v.daum.net/v/20150313180905100
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { chunkKey, decodeChunk, decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { buildSignChunkMesh, countSignVerts, planChunkSigns } from '../src/signs.js';

const read = path => fs.readFileSync('public/' + path);
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read(path)).buffer;
const key = chunkKey(2, -1), manifest = json('chunks/manifest.json'), meta = manifest.chunks[key];
const buffer = buf('chunks/' + meta.file), shops = json('chunks/' + meta.sFile);
const { buildings } = decodeChunk(buffer);
const sha = createHash('sha256').update(new Uint8Array(buffer)).digest('hex');
assert.equal(sha, json('data/arch-map/index.json').chunks[meta.file].chunkSha256);
const demBuf = buf('chunks/height_1_-1.bin'), t = decodeTerrainTile(demBuf, 1);
const heightAt = (x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
const original = globalThis.fetch;
let data;
try {
  const registry = json('data/building-colors.json').buildings;
  for (const b of registry) {
    if (b.floors !== undefined) assert.ok(Number.isInteger(b.floors) && b.floors > 0 && b.floors < 256);
    if (b.bayWidth !== undefined) assert.ok(b.bayWidth >= .5 && b.bayWidth <= 25);
    for (const [name, fl, bearing, share, h, bg, fg] of b.signFaces || []) {
      assert.ok(name && (fl === 2 || fl === 3) && b.floors > fl && bearing >= 0 && bearing < 360);
      assert.ok(share > 0 && share <= .84 && h > 0 && h <= 1);
      for (const color of [bg, fg]) assert.match(color, /^#[0-9a-f]{6}$/i);
    }
  }
  globalThis.fetch = async path => path.endsWith('.json') ? Response.json(json(path)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
  const registered = registry.find(b => b.n === '돈화문로 24');
  const community = { ...registered, detail: ['crown', 'band', 'fins', 'sign'] };
  globalThis.fetch = async path => path === 'data/community.json' ? Response.json({ buildings: [community] })
    : path === 'data/building-colors.json' ? Response.json({ buildings: [registered] }) : new Response(null, { status: 404 });
  const replaced = await loadWorkerData(p => p);
  assert.equal(replaced.bldgColors.length, 1);
  assert.equal(replaced.bldgColors[0][13] & 15, 15, 'original detail flags remain independent');
  assert.equal(replaced.signFaces.size, 0, 'community replacement cannot inherit registry signs');
} finally { globalThis.fetch = original; }

let msg;
globalThis.self = { postMessage(v) { msg = v; } };
await import('../src/chunk-worker.js');
function build(bldgColors, arch) {
  self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: decodeTerrainOverview(buf(manifest.terrain.overview)),
    tables: data.tables, roofPalette: ROOF_PALETTE, bldgColors } });
  self.onmessage({ data: { type: 'build', lod: 'near', buffer, demBuf, arch } });
  assert.equal(msg.type, 'built', msg.message);
  return msg;
}
const arch = new Uint8Array(Math.ceil(buildings.length / 8)), entries = new Set();
function match(index, x, z, h) {
  const matches = buildings.filter(b => pointInPoly(x, z, b.pts));
  assert.equal(matches.length, 1);
  const b = matches[0];
  const id = buildings.indexOf(b);
  arch[id >> 3] |= 1 << (id & 7);
  if (sha === '8030a7bac047f8d61b34f554853e6858bf4b11d3915b52eb55ae3ee8187735b2') assert.equal(buildings[index], b);
  assert.deepEqual([b.k, b.hEst, b.h], [3, 0, h]);
  const rows = data.bldgColors.filter(row => (row[0] - x) ** 2 + (row[1] - z) ** 2 < row[2]);
  assert.equal(rows.length, 1);
  entries.add(rows[0]);
  return { x, z, id, b, row: rows[0] };
}
const targets = [match(306, 1264.4, -470.52, 17.5), match(13, 1285.604, -496, 49.5)];
const west = match(305, 1227.2, -467.1, 24.5);
assert.equal(entries.size, 3);
const result = build(data.bldgColors, arch);
const [corner, tower] = targets.map(({ x, z, id, b }) => {
  assert.ok(result.archVeto?.includes(id), 'do not stack an instanced model on the registered facade');
  const owner = result.coll.find(c => c.k === 3 && pointInPoly(x, z, c.pts));
  assert.deepEqual([...owner.pts], [...b.pts]);
  return owner;
});
// Isolate the original two registered buildings for the geometry comparison.
const before = build(data.bldgColors.filter(row => row === west.row || !entries.has(row)));
const center = axis => tower.pts.reduce((sum, p, i) => i % 2 === axis ? sum + p : sum, 0) * 2 / tower.pts.length;
const ground = heightAt(center(0), center(1));
const split = floors => ground + (tower.top - .9 - ground) * 1.8 / floors;
for (const k of ['wall', 'glass', 'det', 'shop', 'road']) {
  const a = result[k].pos, b = before[k].pos;
  assert.equal(a.length, b.length, k + ' vertex count');
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) {
    // The tower lobby split follows the worker's 1.8-storey shade gradient.
    // Moving it must leave the envelope, roofline and all non-glass intact.
    assert.ok(k === 'glass' && i % 3 === 1 && a[i] < tower.top, k + ' changed position ' + i);
    const vertex = tower.pts.some((x, j) => !(j % 2) && x === a[i - 1] && tower.pts[j + 1] === a[i + 1]);
    assert.ok(vertex && Math.abs(a[i] - split(10)) < .01 && Math.abs(b[i] - split(13)) < .01, 'lobby split only');
  }
}
const bounds = ({ win, ...rest }) => rest;
assert.deepEqual(result.coll.map(bounds), before.coll.map(bounds), 'only the visible window count may change');

function grid(w, owner, edge) {
  const p = owner.pts, i = edge * 2, j = (i + 2) % p.length, u = [], rows = new Set();
  const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], len = Math.hypot(dx, dz);
  for (let a = 0; a < w.pos.length; a += 3) {
    if (Math.abs(w.pos[a + 1] - owner.top + .9) > .002 || w.norm[a] * dz - w.norm[a + 2] * dx < len * .99999) continue;
    if (![i, j].some(e => Math.hypot(w.pos[a] - p[e], w.pos[a + 2] - p[e + 1]) < .01)) continue;
    const k = a / 3 * 2;
    if (w.uv[k + 1] < 512) continue;
    u.push(w.uv[k]);
    rows.add(w.uv[k + 1] % 512 - 16);
  }
  assert.equal(u.length, 2);
  return [...rows, Math.abs(u[1] - u[0])];
}
assert.deepEqual(grid(result.wall, corner, 1), [5, 6], 'southwest chamfer');
assert.deepEqual(grid(result.wall, corner, 2), [5, 4], 'west side');
assert.deepEqual(grid(result.glass, tower, 14), [10, 30], 'green curtain wall');

// Only the northwest corner changes material. Keep its original shop UVs,
// window count and ground collision, including the adjacent pharmacy.
const [wx, wz, r2] = west.row;
assert.equal(west.row[12], 1, 'panel infill');
const centroid = (b, axis) => b.pts.reduce((sum, v, i) => i % 2 === axis ? sum + v : sum, 0) * 2 / b.pts.length;
assert.deepEqual(buildings.filter(b => (centroid(b, 0) - wx) ** 2 + (centroid(b, 1) - wz) ** 2 < r2), [west.b]);
assert.ok(result.archVeto.includes(west.id));
const withoutWest = build(data.bldgColors.filter(row => row !== west.row));
const ownsWest = b => b.k === 3 && pointInPoly(wx, wz, b.pts);
const prev = withoutWest.coll.find(ownsWest), next = result.coll.find(ownsWest);
assert.deepEqual(grid(withoutWest.glass, prev, 4), [6, 8]);
assert.deepEqual(grid(result.wall, next, 4), [6, 8]);
assert.deepEqual({ ...next, sg: prev.sg }, prev, 'only the trim reservation may change on this footprint');
const triangles = built => ['glass', 'wall', 'det'].reduce((sum, k) => sum + built[k].idx.length / 3, 0);
assert.ok(triangles(result) - triangles(withoutWest) <= 60, 'one parapet and trim on three elevations');
assert.deepEqual(result.shop, withoutWest.shop, 'street-level bays and surface UVs');
assert.deepEqual(result.road, withoutWest.road, 'road geometry and markings');
// Solid walls add one standard roof parapet wholly inside this footprint.
const guard = result.coll.filter(c => c.in && c.bx === next.x0 && c.bz === next.z0);
assert.equal(guard.length, 1);
assert.equal(guard[0].top, next.top + 1);
for (let i = 0; i < guard[0].pts.length; i += 2) {
  const x = guard[0].pts[i], z = guard[0].pts[i + 1];
  assert.ok(pointInPoly(x, z, next.pts) || next.pts.some((v, j) => !(j % 2) && v === x && next.pts[j + 1] === z));
}
assert.deepEqual(result.coll.filter(c => c !== guard[0] && c !== next), withoutWest.coll.filter(c => c !== prev));

// A lobby vertex below street level must not start in the second
// storey's window. Check both triangles on every registered facade,
// including the gradient split, against the height used by the worker.
let below = 0, above = 0, fronts = 0;
const onTower = (a, i) => tower.pts.some((x,j)=>!(j%2) && Math.hypot(x-a[i],tower.pts[j+1]-a[i+2])<.06);
for (let i=0; i<result.glass.pos.length; i+=3) {
  const {pos,uv}=result.glass;
  const v=uv[i/3*2+1];
  if (v<512 || !onTower(pos,i)) continue;
  const want=(pos[i+1]-ground)*10/(tower.top-.9-ground);
  assert.ok(Math.abs(v%512-16-want)<.005,'stretched glass at floor '+want);
  if (want<0) below++;
  if (want>9.9) above++;
}
const p=result.shop.pos;
for (let i=0; i<p.length; i+=12) if (onTower(p,i) && onTower(p,i+3)) fronts+=2;
assert.ok(below && fronts && above===tower.pts.length && below+fronts===above,
  'the ground floor is continuous glass except for actual storefronts');

// Exercise the same glyph geometry and interaction coordinates as the game.
globalThis.document ??= { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
for (const maxSigns of [400, 1200]) {
  const ctx = { shop: result.shop, blds: result.coll, heightAt, pip: pointInPoly, maxSigns, signFaces: data.signFaces.get(key) };
  const placed = planChunkSigns(shops, ctx);
  let rooms, oldRooms;
  const mesh = buildSignChunkMesh(shops, heightAt, .08, { ...ctx, rooms: v => { rooms = v; } });
  assert.equal(mesh.geometry.attributes.position.count, countSignVerts(placed)[0]);
  const oldMesh = buildSignChunkMesh(shops, heightAt, .08, {
    ...ctx, blds: withoutWest.coll, shop: withoutWest.shop, rooms: v => { oldRooms = v; },
  });
  assert.ok(rooms?.length);
  assert.deepEqual(rooms, oldRooms, 'same shop interiors behind the same signs');
  assert.deepEqual(mesh.userData.signInfo, oldMesh.userData.signInfo, 'same interaction targets at both sign limits');
  assert.deepEqual(mesh.userData.rects, oldMesh.userData.rects, 'existing storefronts and wall signs keep their extents');
  oldMesh.geometry.dispose();
  for (const [name, building, floor, edge, share] of [
    ['한국표준다이아몬드', corner, 2, 1, .6], ['장갑성애플치과의원', corner, 3, 2, .77], ['신한은행', tower, 2, 21, .16],
  ]) {
    const signs = placed.filter(s => s[8] === name && s[0][11] === building);
    assert.equal(signs.length, 1, name);
    const [face] = signs[0];
    assert.equal(signs[0][6], floor, name);
    assert.ok(Math.abs(signs[0][2] * 2 / face[10] - share) < .001, 'estimated width ' + name);
    assert.ok(Math.hypot(face[0] - building.pts[edge * 2], face[1] - building.pts[edge * 2 + 1]) < .01, name);
    const target = mesh.userData.signInfo.some(([x, z, y, label]) => label === name && y === signs[0][4]
      && pointInPoly(x - face[6] * .18, z - face[7] * .18, building.pts));
    assert.ok(target, 'interaction target ' + name);
  }
  mesh.geometry.dispose();
  assert.deepEqual(planChunkSigns([], ctx), [], 'overrides never invent tenants');
  const other = [[1264.4, -470.52, 0, 5, '신한은행']];
  assert.deepEqual(planChunkSigns(other, ctx), planChunkSigns(other, { ...ctx, signFaces: null }),
    'a different bank branch cannot claim the tower placement');
}
console.log('Jongno 3-ga, 3 registered facades, 3 sourced signs, both sign budgets OK');
