// [BLDG-A] V74 shot spots inside a parking lot and inside a pillar (src/lazy-entry.js shot; gpu-a shots-1214-p, 13 h and 20 h):
// Gangneung 37.7645,128.9005 opened inside a block yard lot, Sokcho 38.20472,128.58883 (facing 90) inside a thick pillar. Props and
// structures drawn as instanced meshes have no collider, so shotBlocked never saw them. Now after the shot settles (and after the V73
// trunk and stall move) shotProps gathers the world boxes of the instances within 40 m that stand at eye height, and an eye within
// SHOT_PAD m of one moves out in rings of 1 m, clear of props, trunks, stalls and walls. On the real worker-built regional chunks and block
// yards at both spots (harness of tests/shot-lot-trunk.mjs, copied), with the source's shotProps, shotStruct and move-out search:
//  1. Gangneung: no class 1 to 5 road within 20 m, the spot is on a yard stall (V73 rule): the V73 move-out reaches a road or a clear spot
//     off every stall, trunk and wall
//  2. Sokcho, a 1.2 m square pillar 5 m tall standing 0.3 m from the snapped spot (as gpu-a saw it): counted; a 0.9 m bollard, a bench,
//     a tree crown, a parked truck, a hidden instance and a canopy board over the eye are not; a pillar in a moved and rotated group is
//     placed by its world transform
//     a spot 3 m west of it facing 90 has the pillar on the view line (SHOT_FRONT 4 m), facing 270 not
//  3. the V74 move-out leaves the pillar box by SHOT_PAD or more, the pillar off the view line, off stalls, trunks and walls, within 30 m; with no pillar the spot stays
// Run: node tests/shot-props-clear.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['gangneung', 37.7645, 128.9005], ['sokcho', 38.20472, 128.58883]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];


const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
const SRC = fs.readFileSync('src/lazy-entry.js', 'utf8');
const num = n => +(new RegExp(`const ${n} = ([\\d.]+);`).exec(SRC)?.[1]);
const fn = n => new RegExp(`const ${n} = (\\([^)]*\\) => \\{[\\s\\S]*?\\n  \\});\\n`).exec(SRC)?.[1];
const SHOT_TRUNK = num('SHOT_TRUNK'), SHOT_STALL = num('SHOT_STALL'), SHOT_CLR = num('SHOT_CLR');
const blockedSrc = /const shotBlocked = (\(x, z, eye\) => \{.*?\});\n/.exec(SRC)?.[1], trunkSrc = fn('shotTrunk'), lotSrc = fn('shotLot');
const searchSrc = /if \(shotTrunk\(x, z\) \|\| shotLot\(x, z\)\) \{\n([\s\S]*?)\n {8}if \(free\)/.exec(SRC)?.[1];
assert.ok(SHOT_TRUNK >= 1.5 && SHOT_STALL >= 2 && SHOT_CLR >= 1 && blockedSrc && trunkSrc && lotSrc && searchSrc, 'shotTrunk, shotLot, shotBlocked and the move-out search in src/lazy-entry.js');
const { hypot: Mh, max: Mx, round: Mr, cos: Mc, sin: Ms, PI } = Math;
const mkTrunks = P => { const tm = new THREE.MeshBasicMaterial(), im = new THREE.InstancedMesh(new THREE.BoxGeometry(), tm, Math.max(1, P.length)), m4 = new THREE.Matrix4(); im.count = P.length; P.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z))); return { mats: { trunk: tm }, root: { children: [im] } }; };
const near5 = (roads, x, z, maxD) => { let best = null, bd = maxD; for (const r of roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; best = { x: qx, z: qz }; } } return best; };
const res = {};
for (const [id, X, Z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const c = built.get(TX + ',' + TZ), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  // the yards of the spot's chunk and its 8 neighbours, as the runtime layer computes them per chunk
  const trunks = [], stalls = new Map();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const k = (TX + dx) + ',' + (TZ + dz), cb = built.get(k);
    const items = BY.place({ tx: TX + dx, tz: TZ + dz, coll: cb.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS });
    for (const it of items) if (it.tree) trunks.push([it.x, it.z]);
    stalls.set(k + '#yards', BY.placeSteps.last.stalls);
  }
  res[id] = { X, Z, roads, trunks, stalls, nStalls: [...stalls.values()].reduce((a, v) => a + v.length, 0) };
}
const ctxFor = (r, extraTrunks = []) => {
  const streamer = { ...mkTrunks([...r.trunks, ...extraTrunks]), nearestRoad: (x, z, d) => near5(r.roads, x, z, d) }, scene = { userData: { aptStalls: r.stalls } };
  const shotTrunk = new Function('streamer', 'Mh', 'SHOT_TRUNK', `return ${trunkSrc}`)(streamer, Mh, SHOT_TRUNK);
  const shotLot = new Function('scene', 'Mh', 'SHOT_STALL', `return ${lotSrc}`)(scene, Mh, SHOT_STALL);
  const shotBlocked = new Function('heightAt', 'coll', '_shotP', 'SHOT_CLR', `return ${blockedSrc}`)(() => 0, cc, new THREE.Vector3(), SHOT_CLR);
  const search = (x, z) => new Function('x', 'z', 'eye', 'ph', 'fov', 'snap', 'streamer', 'shotTrunk', 'shotLot', 'shotBlocked', 'shotClear', 'Mx', 'Mr', 'Mc', 'Ms', 'PI', `${searchSrc}\nreturn free;`)(x, z, 2.2, { h: 0, p: 0 }, 75, 20, streamer, shotTrunk, shotLot, shotBlocked, () => true, Mx, Mr, Mc, Ms, PI);
  return { shotTrunk, shotLot, shotBlocked, search };
};
const minD = (P, x, z) => P.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x, b - z)), Infinity);
const minS = (S, x, z) => { let m = Infinity; for (const L of S.values()) for (const s of L) m = Math.min(m, Math.hypot(s.x - x, s.z - z)); return m; };

const PSRC = fs.readFileSync('src/lazy-entry.js', 'utf8');
const padLine = /const SHOT_PAD = [^\n]*;\n/.exec(PSRC)?.[0], propsSrc = /const shotProps = (\([^)]*\) => \{[\s\S]*?\n  \});\n/.exec(PSRC)?.[1];
const structSrc = /const shotStruct = (\(L, x, z\) => .*);\n/.exec(PSRC)?.[1], frontSrc = /const shotFront = (\(L, x, z, h\) => .*);\n/.exec(PSRC)?.[1], FRONT = +(/const SHOT_FRONT = ([\d.]+);/.exec(PSRC)?.[1]), s74 = /if \(shotStruct\(PL, x, z\) \|\| shotFront\(PL, x, z, ph\.h\)\) \{\n([\s\S]*?)\n {8}if \(free\)/.exec(PSRC)?.[1];
assert.ok(padLine && propsSrc && structSrc && frontSrc && FRONT >= 2 && s74, 'shotProps, shotStruct and the V74 move-out in src/lazy-entry.js');
const K = new Function(`${padLine}return { SHOT_PAD, SHOT_BOX, SHOT_SKIP };`)();
const crown = new THREE.MeshBasicMaterial(), trunkM = new THREE.MeshBasicMaterial();
const fakeStreamer = { mats: { tree0: new THREE.MeshBasicMaterial(), tree1: crown, trunk: trunkM }, root: { children: [] } };
const mkProps = (scene, streamer) => new Function('scene', 'streamer', 'Ma', 'SHOT_BOX', 'SHOT_SKIP', `return ${propsSrc}`)(scene, streamer, Math.abs, K.SHOT_BOX, K.SHOT_SKIP);
const shotStruct = new Function('SHOT_PAD', `return ${structSrc}`)(K.SHOT_PAD), shotFront = new Function('Ms', 'Mc', 'SHOT_FRONT', `return ${frontSrc}`)(Math.sin, Math.cos, FRONT);
const inst = (scene, name, geo, mat, list, parent = scene) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); m.name = name; list.forEach(([x, y, z, ry = 0, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); parent.add(m); return m; };
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat = new THREE.MeshBasicMaterial();
// 1) Gangneung: the V73 lot rule
{
  const r = res.gangneung, C = ctxFor(r), road20 = near5(r.roads, r.X, r.Z, 20);
  console.log(`[info] Gangneung: ${r.nStalls} stalls, nearest ${minS(r.stalls, r.X, r.Z).toFixed(2)} m; road within 20 m ${!!road20}`);
  assert.ok(!road20 && C.shotLot(r.X, r.Z), 'no road to snap to, on a yard stall');
  const f = C.search(r.X, r.Z); assert.ok(f, 'a free spot');
  const dS = minS(r.stalls, f.x, f.z), dT = minD(r.trunks, f.x, f.z), mv = Math.hypot(f.x - r.X, f.z - r.Z);
  console.log(`[info] Gangneung moved ${mv.toFixed(1)} m: stall ${dS.toFixed(2)} m, trunk ${dT.toFixed(2)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(dS >= SHOT_STALL && dT >= SHOT_TRUNK && !C.shotBlocked(f.x, f.z, 2.2) && mv <= 60, 'off the lot');
  console.log(`[PASS] 1. Gangneung: out of the yard lot, ${mv.toFixed(1)} m`);
}
// 2) and 3) Sokcho
{
  const r = res.sokcho, s = near5(r.roads, r.X, r.Z, 20), x = s.x, z = s.z, eye = 2.2, C = ctxFor(r);
  const scene = new THREE.Scene(), props = mkProps(scene, fakeStreamer);
  assert.equal(props(x, z, eye).length, 0, 'nothing at the snapped spot without the pillar');
  inst(scene, 'bollards', boxG(.2, .9, .2), mat, [[x + .2, 0, z]]);
  inst(scene, 'benches', boxG(1.6, .45, .5), mat, [[x - .3, 0, z + .2]]);
  inst(scene, 'crowns', new THREE.SphereGeometry(2.5).translate(0, 4, 0), crown, [[x, 0, z]]);
  inst(scene, 'traffic-truck', boxG(2.4, 3.2, 8), mat, [[x, 0, z]]);
  inst(scene, 'canopy', boxG(3, .05, 1.5).translate(0, 2.6, 0), mat, [[x, 0, z]]);
  inst(scene, 'hidden', boxG(1, 4, 1), mat, [[x, -9999, z]]);
  scene.updateMatrixWorld(true);
  const L0 = props(x, z, eye);
  console.log(`[info] Sokcho snapped ${x.toFixed(1)},${z.toFixed(1)} (${Math.hypot(x - r.X, z - r.Z).toFixed(1)} m): boxes without the pillar ${L0.length}`);
  assert.ok(!shotStruct(L0, x, z), 'bollard, bench, crown, truck, canopy and hidden instance not counted');
  inst(scene, 'pillars', boxG(1.2, 5, 1.2), mat, [[x + .3, 0, z]]);
  const g = new THREE.Group(); g.position.set(x - 8, 0, z + 6); g.rotation.y = Math.PI / 2; scene.add(g);
  inst(scene, 'posts', boxG(.6, 4, .6), mat, [[-5, 0, -2, .4]], g);
  scene.updateMatrixWorld(true);
  const L = props(x, z, eye), w = new THREE.Vector3(-5, 2, -2).applyMatrix4(g.matrixWorld);
  console.log(`[info] Sokcho with the pillar: ${L.length} boxes, eye counted ${shotStruct(L, x, z)}; grouped post at ${w.x.toFixed(1)},${w.z.toFixed(1)} counted ${shotStruct(L, w.x, w.z)}`);
  assert.ok(shotStruct(L, x, z) && shotStruct(L, w.x, w.z) && !shotStruct(L, w.x + 1.2, w.z), 'the pillar and the grouped post counted at their world places');
  const vx = x - 3, vz = z; assert.ok(!shotStruct(L, vx, vz) && shotFront(L, vx, vz, Math.PI / 2) && !shotFront(L, vx, vz, -Math.PI / 2), 'the pillar 2.7 m ahead facing 90 blocks the view, not facing 270');
  console.log('[PASS] 2. Sokcho: a pillar at the eye or 2.7 m ahead on the view line counts; bollard, bench, crown, truck, canopy and hidden instances do not; world transforms apply');
  const f = new Function('x', 'z', 'eye', 'ph', 'fov', 'PL', 'shotStruct', 'shotFront', 'shotTrunk', 'shotLot', 'shotBlocked', 'shotClear', 'Mx', 'Mr', 'Mc', 'Ms', 'PI', `${s74}\nreturn free;`)(x, z, eye, { h: Math.PI / 2, p: 0 }, 75, L, shotStruct, shotFront, C.shotTrunk, C.shotLot, C.shotBlocked, () => true, Math.max, Math.round, Math.cos, Math.sin, Math.PI);
  assert.ok(f, 'a free spot');
  const P = L.find(b => x > b[0] && x < b[3] && z > b[2] && z < b[5]), dx = Math.max(P[0] - f.x, 0, f.x - P[3]), dz = Math.max(P[2] - f.z, 0, f.z - P[5]), mv = Math.hypot(f.x - x, f.z - z);
  console.log(`[info] Sokcho moved ${mv.toFixed(1)} m: ${Math.hypot(dx, dz).toFixed(2)} m from the pillar box, stall ${minS(r.stalls, f.x, f.z).toFixed(1)} m, blocked ${C.shotBlocked(f.x, f.z, eye)}`);
  assert.ok(!shotFront(L, f.x, f.z, Math.PI / 2), 'the pillar is not on the view line (facing 90)');
  assert.ok(Math.hypot(dx, dz) >= K.SHOT_PAD && mv <= 30 && !C.shotLot(f.x, f.z) && !C.shotTrunk(f.x, f.z) && !C.shotBlocked(f.x, f.z, eye), 'out of the pillar, off stalls, trunks and walls');
  console.log(`[PASS] 3. Sokcho: moved ${mv.toFixed(1)} m out of the pillar`);
}
console.log('=== SHOT PROPS CLEAR TESTS PASSED ===');
process.exit(0);
