import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayOf, joinTiles } from '../public/traffic-ext/bus-net.js';
import { REGIONS, MAX_FILES, planTiles } from '../public/app-ext/regional/access/local-cells.js';
import { collectTile, bestRides } from '../public/app-ext/regional/access/local-rides.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';

const read = file => readFileSync('public/' + file + '.json', 'utf8');
const grid = JSON.parse(read('app-ext/regional/bus-cells'));
const stop = p => [p.name, '', 'p', Math.round(p.x), Math.round(p.z)];
const from = ['평창버스터미널', '', 'p', 124867, 22188];
const to = ['장평시외버스터미널', '', 'p', 126728, -2146];

test('every regional tile and sampled one-seat ride agrees with the game bus network', t => {
  const expected = {};
  let tiles = 0, cases = 0, matched = 0, limited = 0;
  for (const [bit, region] of REGIONS.entries()) {
    const path = 'bus/' + region + '/';
    const byName = new Map();
    for (const key of JSON.parse(read(path + 'index'))) {
      expected[key] = (expected[key] || 0) | (1 << bit);
      const raw = read(path + 't_' + key);
      assert.ok(Buffer.byteLength(raw) <= 163840);
      const tile = JSON.parse(raw);
      byName.set(key, tile);
      const anchor = stop({ name: tile.s[0][4], x: tile.s[0][0] / 10, z: tile.s[0][1] / 10 });
      collectTile(new Map(), region, tile, anchor, anchor);
      tiles++;
    }
    const routes = joinTiles([...byName.values()]);
    let checks = 0;
    for (const route of routes.values()) {
      const first = route.stops[0], last = route.stops[route.turn || route.stops.length - 1];
      if (!last || last.i < 2 || ![1, 6, 0].some(day => {
        const runs = dayOf(route, day);
        return runs && (runs.length > 3 || runs[2] > 0);
      })) continue;
      const a = stop(first), b = stop(last);
      if (Math.hypot(a[3] - b[3], a[4] - b[4]) < 2500) continue;
      const { files, partial } = planTiles(grid, a, b);
      assert.ok(files.length <= MAX_FILES);
      const chosen = new Map();
      for (const file of files) {
        if (file.region === region) collectTile(chosen, region, byName.get(file.key), a, b);
      }
      const row = chosen.get(region + '/' + route.id);
      const rides = row ? bestRides([row], a, b) : [];
      cases++;
      if (partial) limited++;
      if (rides[0]?.access === 0) {
        assert.equal(rides[0].no, route.no);
        matched++;
      } else assert.ok(partial, route.id);
      if (++checks === 100) break;
    }
    assert.ok(checks > 0, region);
  }
  assert.deepEqual(grid.grid, expected);
  t.diagnostic(JSON.stringify({ tiles, cases, matched, limited }));
});

test('the turn is an endpoint, never a through connection, even across tile boundaries', () => {
  const row = (id, first, ...indices) => [id, '101', 4, '', '', 2, 1, [123, 480, 3], [0, 0, 0], 0, [[first, 0, ...indices]]];
  const s = [from, to].map(([name, , , x, z]) => [x * 10, z * 10, 0, 0, name]);
  const run = (start, end) => {
    const routes = new Map();
    collectTile(routes, 'jeju', { s, r: [row('a', end, 1)] }, from, to);
    collectTile(routes, 'jeju', { s, r: [row('a', start, 0)] }, from, to);
    return bestRides(routes, from, to);
  };
  assert.equal(run(0, 3).length, 0);
  assert.equal(run(3, 1).length, 0);
  assert.equal(run(0, 2)[0].hops, 2);
  assert.deepEqual(run(2, 3)[0].counts, [3, 0, 0]);
  const routes = new Map();
  collectTile(routes, 'jeju', { s, r: [row('a', 0, 0)] }, from, to);
  collectTile(routes, 'gangwon', { s, r: [row('a', 1, 1)] }, from, to);
  collectTile(routes, 'jeju', { s, r: [row('b', 1, 1)] }, from, to);
  assert.equal(bestRides(routes, from, to).length, 0);
  assert.throws(() => collectTile(routes, 'jeju', { s, r: [row('c', 1, 2)] }, from, to));
  assert.throws(() => planTiles({ v: 1, grid: { '15_2': 'bad' } }, from, to));
});

test('a cross-tile rural ride uses bounded assets and cancellation stops the next read', async t => {
  let controller = new AbortController();
  const requests = [];
  const assetUrl = file => 'https://assets.test/' + file;
  t.mock.method(globalThis, 'fetch', async url => {
    const { pathname, hostname } = new URL(url);
    requests.push(pathname);
    if (pathname.endsWith('bus-cells.json')) return new Response(JSON.stringify(grid));
    assert.equal(hostname, 'assets.test');
    return new Response(read(pathname.slice(1, -5)));
  });
  const { rides } = await findLocal(from, to, { assetUrl, signal: controller.signal });
  assert.ok(rides.some(r => r.no === '311' && r.start === 0 && r.end === Math.hypot(3, 2)));
  assert.ok(requests.length <= 1 + MAX_FILES);
  assert.equal(new Set(requests).size, requests.length);
  assert.ok(rides.length <= 12);
  t.mock.method(globalThis, 'fetch', async () => {
    controller.abort();
    return new Response(JSON.stringify(grid));
  });
  await assert.rejects(findLocal(from, to, { assetUrl, signal: controller.signal }), { name: 'AbortError' });
});
