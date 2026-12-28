import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';

const pin = ([x, z]) => ['pin', '', 'p', Math.round(x / 10), Math.round(z / 10)];
const read = file => JSON.parse(readFileSync('public/bus/' + file + '.json', 'utf8'));

test('each regional tile gives both legs exactly the calls of two independent scans', t => {
  let tiles = 0, reused = 0;
  for (const region of REGIONS) {
    const keys = read(region + '/index');
    assert.ok(keys.length);
    for (const key of keys) {
      const tile = read(region + '/t_' + key);
      const a = pin(tile.s[0]), via = pin(tile.s[tile.s.length >> 1]), end = pin(tile.s.at(-1));
      const first = new Map(), routes = new Map();
      collectTile(first, region, tile, a, via, { routes, end });
      for (const [leg, from, to] of [[first, a, via], [routes, via, end]]) {
        const single = new Map();
        collectTile(single, region, tile, from, to);
        assert.deepEqual([...leg.keys()], [...single.keys()]);
        for (const [id, service] of leg) {
          assert.deepEqual(service.calls, single.get(id).calls);
          assert.deepEqual(service.counts, single.get(id).counts);
        }
        assert.deepEqual(bestRides(leg, from, to), bestRides(single, from, to));
      }
      const pins = new Set();
      for (const service of first.values()) for (const { point } of service.calls) pins.add(point.stop);
      for (const service of routes.values()) for (const { point } of service.calls) {
        if (pins.delete(point.stop)) reused++;
      }
      tiles++;
    }
  }
  assert.ok(reused >= tiles);
  t.diagnostic(tiles + ' tiles, ' + reused + ' shared pin references');
});

test('an onward-only call still needs a valid service and stop reference', () => {
  const s = [[0, 0, 0, 0, 'A'], [30000, 0, 0, 0, 'B'], [60000, 0, 0, 0, 'C']];
  const row = ['line', '42', 0, '', '', 0, 0, [1], 0, 0, [[0, 0, 2]]];
  const scan = () => collectTile(new Map(), 'jeolla', { s, r: [row] },
    pin(s[0]), pin(s[1]), { routes: new Map(), end: pin(s[2]) });
  assert.throws(scan, /Invalid daily runs/);
  row[7] = [210, 630, 6];
  row[10][0][2] = 3;
  assert.throws(scan, /Unknown stop/);
});
