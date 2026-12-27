import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { busGuide, decodeBoard } from '../public/app-ext/regional/access/bus.js';
import { bucket, COUNT } from '../public/app-ext/regional/access/bus-page.js';
import { localGuide } from '../public/app-ext/regional/access/local-guide.js';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { roadBoard, roadCalls } from '../public/app-ext/regional/access/local-board.js';
import { snapshot } from '../public/app-ext/regional/access/trip.js';

const file = key => JSON.parse(readFileSync('public/' + key + '.json'));
const pin = (name, x, z) => [name, '버스 정류장, 추정 위치', 'p', x, z];
const key = (name, x, z) => JSON.stringify([name, x, z]);

test('a Seongsan ride still identifies its boarding point after editing and resuming', async t => {
  const reads = [];
  const context = {
    assetUrl: f => 'https://assets.test/' + f, enN: n => n,
    signal: new AbortController().signal
  };
  t.mock.method(globalThis, 'fetch', async url => {
    const { pathname, protocol } = new URL(url);
    if (protocol === 'file:') return new Response(readFileSync(url));
    reads.push(pathname);
    return new Response(readFileSync('public' + pathname));
  });
  const stops = [['출발', '', 'p', -5400, 454683], ['도착', '', 'p', -36900, 478572]];
  const list = await localGuide('localleg', '0', { stops }, context);
  const i = list.access.rides.findIndex(r => r.no === '500-2');
  const detail = await localGuide('localride', String(i), list.access, context);
  const trip = await localGuide('localadd', '', detail.access, context);
  const [start, at, arrival] = snapshot(trip.access.stops);
  assert.equal(at[0], '성산고등학교');
  assert.deepEqual(at[6], { bus: 'jeju/-1_56' });
  const board = anchor => busGuide('bus', '', { stops: [start, anchor] }, context);
  reads.length = 0;
  assert.equal((await board(at.slice(0, 5))).access.links.length, 0, 'never guess a shelter match');
  assert.equal(reads.length, 1);
  reads.length = 0;
  const next = await board(at);
  assert.deepEqual(reads, ['/korea/bus-links/' + bucket(at[3], at[4]) + '.json', '/bus/jeju/t_-1_56.json']);
  const index = next.access.links.findIndex(o => o.row[0] === '성산항입구');
  const choice = await busGuide('busnext', String(index), next.access, context);
  assert.match(choice.head, /500-2/);
  const added = await busGuide('busadd', '', choice.access, context);
  assert.deepEqual(added.access.stops.at(-1)[6], at[6]);
  assert.equal(reads.length, 2);
  reads.length = 0;
  assert.ok((await board(arrival)).access.links.length);
  assert.equal(reads.length, 1, 'existing shelter page wins even for a road pin');
});

test('untrusted locators never select another asset and an abort prevents the fallback read', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal };
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async () => { reads++; throw Error('unexpected read'); });
  const at = bus => [...pin('A', 10, 20), '', { bus }];
  for (const source of ['../other/0_0', 'seoul/0_0', 'jeju/1_0', 'jeju/0_0?x', 'jeju/0_0/extra']) {
    assert.deepEqual(await roadBoard(at(source), context), []);
  }
  controller.abort();
  await assert.rejects(roadBoard(at('jeju/0_0'), context), { name: 'AbortError' });
  assert.equal(reads, 0);
});

test('only a following call in the same fragment is evidence, confirmed beats estimated', () => {
  const row = (estimate, parts) => ['a', '23', 0, 0, 0, 0, estimate, 0, 0, 0, parts];
  const s = [[0, 0, 0, 0, 'A'], [500, 0, 0, 0, 'B'], [10, 0, 0, 0, 'A']];
  const r = [row(1, [[0, 0, 0], [2, 0, 1], [4, 0, 2, 1]])];
  const a = pin('A', 0, 0);
  assert.deepEqual(roadCalls({ s, r }, a), []);
  r.push(row(1, [[0, 0, 0, 1]]), row(0, [[0, 0, 0, 1]]));
  assert.deepEqual(roadCalls({ s, r }, a), [['B', 50, 0, ['23'], []]]);
  assert.throws(() => roadCalls({ s, r: [row(1, [[0, 0, 0, 3]])] }, a));
  assert.throws(() => roadCalls({ s, r: Array(641).fill(r[0]) }, a));
});

test('nationwide road-only boards resolve to actual consecutive stops', t => {
  const known = new Set();
  for (let i = 0; i < COUNT; i++) {
    for (const [name, x, z] of file('korea/bus-links/' + i)) known.add(key(name, x, z));
  }
  let boards = 0, directions = 0;
  for (const region of REGIONS) {
    const base = 'bus/' + region + '/';
    let added = 0;
    for (const cell of file(base + 'index')) {
      const tile = file(base + 't_' + cell);
      const expected = new Map();
      const location = offset => {
        const [x, z, , , name] = tile.s[offset];
        return [name, Math.round(x / 10), Math.round(z / 10)];
      };
      for (const service of tile.r) for (const part of service[10]) {
        for (let i = 2; i + 1 < part.length; i++) {
          const [name, x, z] = location(part[i]);
          const id = key(name, x, z);
          if (known.has(id) || /[<>\p{Cc}\p{Cf}]/u.test(name)) continue;
          const [label, u, v] = location(part[i + 1]);
          if (x === u && z === v) continue;
          if (!expected.has(id)) expected.set(id, new Set());
          expected.get(id).add(key(label, u, v));
        }
      }
      for (const [id, targets] of expected) {
        const point = JSON.parse(id);
        const at = pin(...point);
        const links = decodeBoard([[...point, roadCalls(tile, at)]], at);
        assert.deepEqual(new Set(links.map(({ row: q }) => key(q[0], q[3], q[4]))), targets);
        added++;
        directions += links.length;
      }
    }
    assert.ok(added > 0, region);
    boards += added;
  }
  t.diagnostic(boards + ' additional regional road pins, ' + directions + ' directed next stops');
  assert.ok(boards > 45000 && directions > 60000);
});
