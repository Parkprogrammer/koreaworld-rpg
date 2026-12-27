import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, search } from '../public/phone/intermodal/route.js';
import { decode, nextRun } from '../public/phone/intermodal/service.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const tables = directory.modes.map(meta => {
  const buffer = Uint8Array.from(read(meta.filename)).buffer;
  const rows = decode(buffer, meta);
  assert.equal(rows.length, meta.marker);
  assert.throws(() => decode(buffer, { ...meta, marker: meta.marker + 1 }));
  assert.throws(() => decode(buffer.slice(0, -2), meta));
  return rows;
});
const graph = prepare(directory, tables);
const stop = (name, mode) => {
  const id = directory.stops.findIndex(([s], i) => s === name && (mode === 'rail') === (i >= graph.rail));
  assert.notEqual(id, -1, name);
  return id;
};

// Independent reference: expand every departure, including each adjacent
// service day. Never call nextRun, use the production stop index or prune
// by a previous round. Each round ends with exactly one more vehicle.
function reference(dir, rows, query) {
  const { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 } = query;
  const answer = [], limit = minute + 1440;
  const blank = () => Array(dir.stops.length).fill(Infinity);
  let available = blank(), fastest = Infinity;
  available[from] = minute;
  for (let round = 0; round <= transfers; round++) {
    const arrivals = blank();
    for (const { days, calls, runs, base } of rows) {
      const type = base === dir.modes[1].base ? 'rail' : 'coach';
      if (mode !== 'any' && type !== mode) continue;
      for (const day of [-1, 0, 1]) {
        if (!(days & (1 << ((weekday + 7 + day) % 7)))) continue;
        for (const run of runs) {
          const origin = 1440 * day + run;
          let boarded = false;
          for (let j = 0; j < calls.length; j += 3) {
            const id = base + calls[j];
            const arrival = origin + calls[j + 1], departure = origin + calls[j + 2];
            if (boarded && arrival <= limit) arrivals[id] = Math.min(arrivals[id], arrival);
            if (available[id] + (round ? 8 : 0) <= departure) boarded = true;
          }
        }
      }
    }
    if (arrivals[to] < fastest) {
      fastest = arrivals[to];
      answer.unshift([fastest, round]);
    }
    // Returning to the origin must not enable an initial access walk.
    // Walks are only available for changes at other stops.
    arrivals[from] = Infinity;
    available = arrivals.slice();
    if (mode !== 'any' || !maxWalk) continue;
    for (const [a, b, distance] of dir.walks) {
      if (distance > maxWalk) continue;
      const duration = Math.max(1, Math.ceil(distance / 65));
      if (a !== to) available[a] = Math.min(available[a], arrivals[b] + duration);
      if (b !== to) available[b] = Math.min(available[b], arrivals[a] + duration);
    }
  }
  return answer;
}

function check(dir, prepared, rows, query) {
  const result = search(prepared, query);
  assert.deepEqual(result.map(r => [r.arrive, r.transfers]), reference(dir, rows, query), JSON.stringify(query));
  for (const route of result) {
    let stop = query.from, time = query.minute, walking = 0, rides = 0, walked = false;
    for (const leg of route.legs) {
      assert.equal(leg.from, stop);
      if (leg.mode === 'walk') {
        assert.ok(rides && !walked);
        assert.equal(leg.depart, time);
        assert.equal(leg.arrive - time, Math.max(1, Math.ceil(leg.meters / 65)));
        assert.ok(leg.meters <= (query.maxWalk ?? 750));
        walked = true;
        walking += leg.meters;
      } else {
        assert.ok(leg.depart >= time + (rides ? 8 : 0));
        assert.ok(leg.arrive >= leg.depart && leg.calls > 0);
        assert.equal(leg.mode, stop >= prepared.rail ? 'rail' : 'coach');
        if (query.mode && query.mode !== 'any') assert.equal(leg.mode, query.mode);
        rides++;
        walked = false;
      }
      stop = leg.to;
      time = leg.arrive;
    }
    assert.equal(walked, false);
    assert.equal(stop, query.to);
    assert.equal(route.arrive, time);
    assert.equal(route.walking, walking);
    assert.equal(route.transfers, rides - 1);
    assert.ok(time <= query.minute + 1440);
  }
  return result;
}

const rail = { from: stop('강릉', 'rail'), to: stop('부산', 'rail'), weekday: 0, minute: 360, mode: 'rail' };
const [east] = check(directory, graph, graph.rows, rail);
assert.deepEqual(east.legs.map(l => [l.line, l.depart, l.arrive]), [['KTX 804', 376, 511], ['KTX 21', 538, 676]]);
assert.ok(east.legs.every(l => !l.estimated && !l.departureEstimated));
assert.deepEqual(search(graph, { ...rail, transfers: 0 }), []);
assert.deepEqual(search(graph, { ...rail, mode: 'coach' }), []);

const rural = { from: rail.to, to: stop('청송', 'coach'), weekday: 0, minute: 360, transfers: 1 };
const [connection] = check(directory, graph, graph.rows, rural);
assert.deepEqual(connection.legs.map(l => [l.mode, l.depart, l.arrive]),
  [['rail', 369, 420], ['walk', 420, 425], ['coach', 490, 619]]);
assert.equal(connection.legs[1].from, stop('동대구', 'rail'));
assert.equal(connection.legs[1].to, stop('동대구', 'coach'));
assert.equal(connection.walking, 272);
assert.equal(connection.legs[2].estimated, true);
assert.deepEqual(search(graph, { ...rural, maxWalk: 272 }), [connection]);
for (const options of [{ mode: 'rail' }, { mode: 'coach' }, { transfers: 0 }, { maxWalk: 0 }, { maxWalk: 271 }]) {
  assert.deepEqual(search(graph, { ...rural, ...options }), []);
}
for (const invalid of [{ from: -1 }, { to: graph.n }, { weekday: 7 }, { minute: 1440 },
  { transfers: 4 }, { mode: 'air' }, { maxWalk: 751 }]) {
  assert.throws(() => search(graph, { ...rural, ...invalid }), RangeError);
}
assert.deepEqual(search(graph, { ...rural, to: rural.from }), []);

// Walking to X first does not dominate a later ride to X: only someone
// stepping off a vehicle can walk onwards to a third platform.
const dir = { stops: Array(6), modes: [{ base: 0 }, { base: 6 }], walks: [[1, 2, 40], [2, 3, 40]] };
const ride = (a, b, d, t) => ({ base: 0, days: 127, flags: 0, line: 'local', runs: [d], calls: [a, 0, 0, b, t, t] });
const lines = [ride(0, 1, 0, 10), ride(0, 4, 0, 10), ride(4, 2, 20, 5), ride(3, 5, 34, 6)];
const journey = { from: 0, to: 5, weekday: 0, minute: 0, transfers: 2 };
const [via] = check(dir, prepare(dir, [lines]), lines, journey);
assert.deepEqual(via.legs.map(l => l.to), [4, 2, 3, 5]);
assert.equal(via.arrive, 40);
assert.deepEqual(search(prepare(dir, [lines]), { ...journey, transfers: 1 }), []);
assert.equal(nextRun({ days: 64, runs: [1470] }, 0, 25, 60), 30);
assert.equal(nextRun({ days: 1, runs: [25] }, 6, 1438, 1465), 1465);
assert.equal(nextRun({ days: 1, runs: [25] }, 6, 1438, 1464), Infinity);

// Seeded networks include duplicate platforms, asymmetric service masks,
// overnight origins, unequal arrival/departure offsets and zero-length links.
let seed = 91, comparisons = 0;
const roll = n => Math.floor(n * (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
for (let sample = 0; sample < 48; sample++) {
  const d = { stops: Array(8), modes: [{ base: 0 }, { base: 4 }], walks: [[1, 4, 0], [2, 6, 66], [3, 5, 360]] };
  const rows = Array.from({ length: 16 }, (_, r) => {
    const base = r < 8 ? 0 : 4;
    const a = roll(4), b = (a + 1 + roll(3)) % 4, c = (b + 1 + roll(3)) % 4;
    const t = 1 + roll(50), u = t + 2 + roll(40);
    return { line: 'line' + r, base, days: roll(127) + 1, flags: roll(4),
      runs: [roll(60), 300 + roll(120), 500 + roll(800), 1410 + roll(110)],
      calls: [a, 0, 0, b, t, t + 1, c, u, u] };
  });
  const prepared = prepare(d, [rows]);
  for (const minute of [0, 375, 1425]) for (let from = 0; from < 8; from++) {
    for (let to = 0; to < 8; to++) {
      if (from === to) continue;
      const query = { minute, from, to, weekday: roll(7), transfers: roll(4),
        mode: ['any', 'any', 'rail', 'coach'][roll(4)], maxWalk: [0, 90, 360, 750][roll(4)] };
      check(d, prepared, rows, query);
      comparisons++;
    }
  }
}
console.log('[PASS] intermodal routing, Busan-Cheongsong rail/coach coverage and oracle comparisons', comparisons);
