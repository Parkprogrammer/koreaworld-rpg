// Even a quick arrival from the tiny eastern end must see the same
// pond level as the bridge. No network, including for vector maps.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { deokjin } from '../public/nature/deokjin-pond.js';

const root = new URL('../public/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', root)));
const maps = deokjin([]);
const { o, h } = maps[0].w[0];
assert.equal(h.length, 2);
// Never edit the cached vector map, cover either island or render two
// copies if the service supplies an updated survey.
const other = { id: 12, lake: true, x0: 12021, x1: 12027, z0: 190310, z1: 190315 };
const found = Object.freeze({ ...o[0], lake: true, o, h, id: 6955387 });
const incoming = Object.freeze({ w: Object.freeze([found, other]) });
const [copy, extra] = deokjin([incoming]);
assert.equal(extra, undefined);
assert.equal(copy.w.length, 2);
assert.equal(copy.w[0].o, o);
assert.equal(copy.w[1], other);
assert.ok(copy.w[0].wholePond && !copy.w[0].id);
assert.equal(incoming.w[0], found);
assert.equal(deokjin([{ w: [{ ...found, id: 19 }] }]).length, 1);
assert.equal(deokjin([{ w: [other] }]).length, 2);

function wet({ pos: p, idx }, x, z) {
  function side(i, j) {
    const a = idx[i] * 3, b = idx[j] * 3;
    return (p[b] - p[a]) * (z - p[a+2]) - (p[b+2] - p[a+2]) * (x - p[a]);
  }
  for (let i = 0; i < idx.length; i += 3) {
    if (side(i, i+1) <= 0 && side(i+1, i+2) <= 0 && side(i+2, i) <= 0) return true;
  }
  return false;
}

const saved = globalThis.fetch;
try {
  globalThis.fetch = async file => {
    const url = new URL(file, root);
    if (url.href.startsWith(root.href)) {
      try { return new Response(readFileSync(url)); }
      catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
    return new Response(null, { status: 404 });
  };
  const levels = [];
  for (const order of [[13,12], [12,13]]) {
    const kr = createKoreaStreamer({ manifest, assetUrl: x => x });
    await kr.readyP;
    for (const fast of [true, false]) {
      for (const tx of order) {
        const tile = decodeTerrainTile(await kr.buildTerrain(tx,190,undefined,fast), true);
        const lake = kr.getLakeData(tx,190);
        assert.ok(lake?.idx.length > 0);
        const y = lake.pos[1];
        assert.ok(y > 20 && y < 40);
        for (let i = 0; i < lake.pos.length; i += 3) {
          assert.equal(lake.pos[i+1], y);
          assert.ok(lake.pos[i] >= 1000*tx && lake.pos[i] <= 1000*(tx+1));
        }
        levels.push(y);
        assert.ok(wet(lake, tx === 13 ? 13000.45 : 12999, 190600));
        if (tx === 12) {
          assert.ok(wet(lake, 12710, 190546));
          assert.ok(!wet(lake, 12824, 190546));
          assert.ok(!wet(lake, 12938, 190582));
          const q = Math.round((12710 - tile.x0) / tile.cell) + tile.n * Math.round((190546 - tile.z0) / tile.cell);
          assert.equal(tile.cover[q], 3);
          assert.ok(tile.heights[q] < y - .9);
        }
      }
    }
  }
  assert.equal(new Set(levels).size, 1);
  console.log('Deokjin passed both orders, both islands and both terrain resolutions');
} finally {
  globalThis.fetch = saved;
}
