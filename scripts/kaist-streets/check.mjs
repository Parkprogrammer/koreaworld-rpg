// Offline inventory of the shipped Daejeon road and building tiles. The
// optional online vector overlay and terrain are not part of this count.
// Run from the repository root with node scripts/kaist-streets/check.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { shopFronts } from '../../public/props-ext/shop-frames.js';
import { inBox, near } from '../regional-streets/buildings.mjs';
import { AREAS, streetAt } from '../streets/areas.mjs';

const districts = ['kaistnorth', 'kaistmain', 'eoeun', 'mannyeon'];
const json = path => JSON.parse(fs.readFileSync(path));
const manifest = json('public/chunks/manifest.json');
const original = { fetch: globalThis.fetch, self: globalThis.self, postMessage: globalThis.postMessage };
const counts = {}, matches = new Map(), roads = new Map(), nodes = new Map();
const id = (at, face) => at.map(x => x.toFixed(1)).join(',') + '/' + face;
for (const key of districts) {
  const buildings = json('data/streets/' + key + '/walls.json').buildings;
  const fronts = json('public/data/storefronts/' + key + '.json').walls;
  const eligible = inBox(AREAS[key].box).filter(b => streetAt(...b.at) === key && !(b.hdr & 24576) && b.area >= 12 && b.h8 >= 6 && near(b.at.map(x => +x.toFixed(1)), 2.5).length === 1);
  assert.deepEqual(new Set(buildings.map(b => b.at.join())), new Set(eligible.map(b => b.at.map(x => +x.toFixed(1)).join())));
  counts[key] = { buildings: buildings.length, fronts: fronts.length, bays: 0, segments: 0 };
  for (const w of fronts) {
    assert.ok(w.bays.every(Boolean));
    matches.set(id(w.at, w.face), w.bays.length);
  }
}

// Like tests/korea-regional-streets.mjs, feed the local slots through the
// regional loader and the near worker, retaining the opt-in shop index.
try {
  globalThis.fetch = async url => {
    const path = 'public/' + url;
    return !String(url).includes('://') && fs.existsSync(path)
      ? new Response(fs.readFileSync(path)) : new Response(null, { status: 404 });
  };
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  const overview = decodeTerrainOverview(Uint8Array.from(fs.readFileSync('public/' + manifest.terrain.overview)).buffer);
  let built;
  globalThis.self = { postMessage: m => { if (m.type === 'built') built = m; } };
  globalThis.postMessage = self.postMessage;
  await import('../../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: manifest.grid, overview, hanBridges: [], roofPalette: ROOF_PALETTE, treeClear: [], tables: WORKER_TABLES } });
  for (let tx = 65; tx <= 70; tx++) for (let tz = 263; tz <= 267; tz++) {
    const { raw } = await kr.buildChunk(tx, tz);
    for (const { pts } of decodeChunk(raw).roads) {
      for (let i = 2; i < pts.length; i += 2) {
        const area = streetAt((pts[i - 2] + pts[i]) / 2, (pts[i - 1] + pts[i + 1]) / 2);
        if (!counts[area]) continue;
        const a = pts[i - 2] + ',' + pts[i - 1], b = pts[i] + ',' + pts[i + 1];
        const edge = [a, b].sort().join('/');
        if (a === b || roads.has(edge)) continue;
        roads.set(edge, area);
        counts[area].segments++;
        for (const p of [a, b]) nodes.set(p, (nodes.get(p) || 0) + 1);
      }
    }
    built = null;
    self.onmessage({ data: { type: 'build', id: 1, key: tx + ',' + tz, lod: 'near', buffer: raw.slice(0), shops: kr.shopFronts.get(raw), extraDemBufs: [] } });
    assert.ok(built);
    const g = built.shop;
    if (!g) continue;
    for (const [x, z, rx, rz, nx, nz, , , w, , , n] of shopFronts(g.pos, g.norm, g.uv, 0, 0, Infinity)) {
      const at = [x + rx * w * n / 2, z + rz * w * n / 2].map(v => +v.toFixed(1));
      const area = streetAt(...at);
      if (!counts[area]) continue;
      const k = id(at, Math.round((Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360) % 360);
      assert.equal(matches.get(k), n, k);
      matches.delete(k);
      counts[area].bays += n;
    }
  }
  assert.equal(matches.size, 0, 'A recorded shop wall is missing from the local map');
  console.table(counts);
  console.log(roads.size, 'segments,', [...nodes.values()].filter(n => n > 2).length, 'shared junctions');
} finally {
  Object.assign(globalThis, original);
}
