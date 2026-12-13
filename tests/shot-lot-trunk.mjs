// [BLDG-A] V73 shot spots in a parking lot and next to a tree trunk (src/lazy-entry.js shot; gpu-a shots-1214-l): Cheongju
// 36.63502,127.48869 has no road within the 20 m snap, so the camera stood in a block yard lot among stalls (3.6 m) and yard trees (2.5 m);
// Chuncheon 37.87925,127.7299 stood next to a tree trunk. Trunks have no collider, so shotBlocked never saw them, and the trees and stalls
// are placed while the shot settles. Now after settling: a trunk of the streamer tree pools (trunk material) within SHOT_TRUNK m or a
// handed-over parking stall (scene.userData.aptStalls) within SHOT_STALL m moves the eye: on a stall to the nearest road within 60 m if it
// is clear, else rings of 2 m out to 30 m. On the real worker-built regional chunks and block yards at both spots (harness of
// tests/regional-block-yards.mjs, copied), with shotTrunk, shotLot, shotBlocked and the move-out search taken from the source:
//  1. Cheongju: no class 1 to 5 road within 20 m; the spot counts as on a stall (1.6 m; the nearest yard trunk is 2.5 m away)
//  2. the move-out goes to the nearest road (within 60 m): 2+ m from every yard trunk, 3+ m from every stall, not in a building
//  3. Chuncheon: a trunk 1 m from the snapped spot (the gpu-a view) moves the eye 2+ m from it, off stalls and out of buildings, within
//     30 m; with no trunk there the spot stays (no stall within 3 m)
// Run: node tests/shot-lot-trunk.mjs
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
const SPOTS = [['cheongju', 36.63502, 127.48869], ['chuncheon', 37.87925, 127.7299]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
// 1) and 2) Cheongju
{
  const r = res.cheongju, C = ctxFor(r), road20 = near5(r.roads, r.X, r.Z, 20);
  console.log(`[info] Cheongju: ${r.trunks.length} yard trunks, ${r.nStalls} stalls; nearest trunk ${minD(r.trunks, r.X, r.Z).toFixed(2)} m, stall ${minS(r.stalls, r.X, r.Z).toFixed(2)} m; road within 20 m ${!!road20}`);
  assert.ok(!road20, 'no road within the 20 m snap');
  assert.ok(C.shotLot(r.X, r.Z), 'the spot counts as on a stall');
  console.log('[PASS] 1. Cheongju: on a yard stall (yard trunk 2.5 m away), no road to snap to');
  const f = C.search(r.X, r.Z), road60 = near5(r.roads, r.X, r.Z, 60);
  assert.ok(f, 'a free spot');
  const dT = minD(r.trunks, f.x, f.z), dS = minS(r.stalls, f.x, f.z), mv = Math.hypot(f.x - r.X, f.z - r.Z);
  console.log(`[info] Cheongju moved ${mv.toFixed(1)} m (nearest road ${road60 ? Math.hypot(road60.x - r.X, road60.z - r.Z).toFixed(1) : 'none'} m): trunk ${dT.toFixed(2)} m, stall ${dS.toFixed(2)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(road60 && Math.hypot(f.x - road60.x, f.z - road60.z) < 0.01, 'moved to the nearest road');
  assert.ok(dT >= SHOT_TRUNK && dS >= SHOT_STALL && !C.shotBlocked(f.x, f.z, 2.2), 'clear of trunks, stalls and walls');
  console.log(`[PASS] 2. Cheongju: moved ${mv.toFixed(1)} m onto the nearest road, ${dT.toFixed(1)} m from a trunk, ${dS.toFixed(1)} m from a stall`);
}
// 3) Chuncheon
{
  const r = res.chuncheon, s = near5(r.roads, r.X, r.Z, 20), x = s.x, z = s.z, C0 = ctxFor(r);
  console.log(`[info] Chuncheon snapped spot ${x.toFixed(1)},${z.toFixed(1)}: ${r.trunks.length} yard trunks (nearest ${minD(r.trunks, x, z).toFixed(1)} m), stall ${minS(r.stalls, x, z).toFixed(1)} m`);
  assert.ok(!C0.shotTrunk(x, z) && !C0.shotLot(x, z), 'with no trunk near, the spot stays');
  const T = [x + 0.6, z + 0.8], C = ctxFor(r, [T]);
  assert.ok(C.shotTrunk(x, z), 'a trunk 1 m away counts');
  const f = C.search(x, z); assert.ok(f, 'a free spot');
  const d = Math.hypot(f.x - T[0], f.z - T[1]), mv = Math.hypot(f.x - x, f.z - z);
  console.log(`[info] Chuncheon moved ${mv.toFixed(1)} m: trunk ${d.toFixed(2)} m, stall ${minS(r.stalls, f.x, f.z).toFixed(1)} m, blocked ${C.shotBlocked(f.x, f.z, 2.2)}`);
  assert.ok(d >= SHOT_TRUNK && mv <= 30 && !C.shotLot(f.x, f.z) && !C.shotBlocked(f.x, f.z, 2.2), 'moved off the trunk, not onto a stall or into a wall');
  console.log(`[PASS] 3. Chuncheon: a trunk 1 m away moves the eye ${mv.toFixed(1)} m, ${d.toFixed(1)} m from it`);
}
console.log('=== SHOT LOT TRUNK TESTS PASSED ===');
process.exit(0);
