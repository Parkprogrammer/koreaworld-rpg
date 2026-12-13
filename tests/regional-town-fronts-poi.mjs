// [BLDG-D 86] town-fronts 일반 낱말 간판 거르기 검사 (node tests/regional-town-fronts-poi.mjs)
//   gpu-a shots-1214-u 익산 ik3: 같은 낱말 띠(미용실,수선,문구,사진관,식당)가 실제 가게 이름 간판 옆에 되풀이. public/props/town-fronts.js dropWords, 런타임 realSigns
//  1. dropWords: 판(t 0)은 그대로, POI SIGN_R 안 글자 빠짐, 같은 낱말 REP_R 안 되풀이 빠짐, 1 m 안 같은 낱말(돌출 간판 양면)은 같이 남음, 순서 그대로
//  2. 런타임(익산 ik3, 3 × 3 청크, POI = korea buildChunk signs): korea 없을 때와 비교해 판,다른 항목 수 같음, 글자만 줄어듦(30 % 넘게),
//     남은 글자 어느 것도 POI SIGN_R 안이 아니고, 같은 낱말끼리 1 ~ REP_R m 안에 없음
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
const SPOTS = [['ik3', 35.9405, 126.9472]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const ROOT = process.cwd(), f2 = globalThis.fetch, [, X, Z, TX, TZ] = SPOTS[0];
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return { ok: false, status: 404 }; };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false)));
globalThis.fetch = f2;
const H = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const OT = await import('../public/props/old-town.js'), M = OT.make(L), zones = M.zonesOf(O);
const H0 = () => 0;
const TFm = await import('../public/props/town-fronts.js'), TF = TFm.make(L), { dropWords, SIGN_R, REP_R } = TFm;
// 1
{
  const a = [{ t: 0, x: 0, z: 0, g: 1 }, { t: 1, x: 0, z: 0, g: 1 }, { t: 1, x: 0.15, z: 0, g: 1 }, { t: 1, x: 10, z: 0, g: 1 }, { t: 1, x: 10, z: 0, g: 2 }, { t: 1, x: 100, z: 0, g: 1 }, { t: 1, x: 200, z: 0, g: 3 }, { t: 0, x: 200, z: 0 }];
  const r = dropWords(a, [[205, 0, 0, 1, 'x']]);
  assert.deepEqual(r, [a[0], a[1], a[2], a[4], a[5], a[7]]);
  assert.deepEqual(dropWords(a, []).length, 7);
}
// 2
const ctx2 = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ data: new Uint8ClampedArray(4), width: 1 }), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) };
const segs = [...built.values()].flatMap(c => c.roads);
const run3 = async korea => {
  const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() { yield* segs; }, ...(korea && { korea }) };
  const scene = new THREE.Scene(), layer = TF.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { origin: O, chunks: {} } });
  const p = { x: X, y: 0, z: Z };
  for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const items = layer.items.slice(); layer.dispose(); return items;
};
const A = await run3(null), B = await run3({ buildChunk: (tx, tz) => krT.buildChunk(tx, tz) });
delete globalThis.document;
const POI = [];
for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) POI.push(...((await krT.buildChunk(TX + dx, TZ + dz)).signs || []));
const tA = A.filter(it => it.t === 1), tB = B.filter(it => it.t === 1);
assert.equal(B.filter(it => it.t !== 1).length, A.filter(it => it.t !== 1).length, 'boards and other parts unchanged');
assert.ok(tA.length > 50 && tB.length < tA.length * 0.7, `words ${tA.length} -> ${tB.length}`);
for (const it of tB) {
  assert.ok(!POI.some(s => Math.hypot(s[0] - it.x, s[1] - it.z) < SIGN_R), 'word beside a real shop sign');
  assert.ok(!tB.some(k => k !== it && k.g === it.g && Math.hypot(k.x - it.x, k.z - it.z) >= 1 && Math.hypot(k.x - it.x, k.z - it.z) < REP_R && Math.floor(k.x / 500) === Math.floor(it.x / 500) && Math.floor(k.z / 500) === Math.floor(it.z / 500)), 'same word repeated within REP_R');
}
console.log('[PASS] regional-town-fronts-poi', JSON.stringify({ items: A.length, words: [tA.length, tB.length], poi: POI.length }));
process.exit(0);
