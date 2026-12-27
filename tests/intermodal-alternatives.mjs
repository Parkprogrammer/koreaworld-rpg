import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alternatives } from '../public/phone/intermodal/alternatives.js';
import { prepare, search } from '../public/phone/intermodal/route.js';
import { decode } from '../public/phone/intermodal/service.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const tables = directory.modes.map(meta => decode(Uint8Array.from(read(meta.filename)).buffer, meta));
const network = prepare(directory, tables);
const station = (name, rail) => {
  const id = directory.stops.findIndex(([s], i) => name === s && (i >= network.rail) === rail);
  assert.notEqual(id, -1);
  return id;
};
const request = Object.freeze({
  from: station('안동', true), to: station('청송', false), weekday: 0, minute: 360, transfers: 0
});
assert.deepEqual(search(network, request), []);
const andong = station('안동', false);
const [coach] = alternatives(directory, network, request);
assert.equal(coach.from, andong);
assert.equal(coach.to, request.to);
assert.equal(coach.fromMeters, 146);
assert.equal(coach.toMeters, 0);
assert.deepEqual(coach.journey, search(network, { ...request, from: andong })[0]);
assert.equal(coach.journey.legs.length, 1);
assert.equal(coach.journey.legs[0].mode, 'coach');
for (const [mode, table] of [['coach', tables[0]], ['rail', tables[1]]]) {
  const graph = prepare(directory, [table]);
  assert.deepEqual(alternatives(directory, graph, { ...request, mode }), mode === 'coach' ? [coach] : []);
}

const makeDirectory = points => ({
  stops: points.map(([x, z = 0]) => ['platform', x, z]),
  modes: [{ base: 0 }, { base: points.length }], walks: []
});
const line = (a, b, time, days = 127) => ({
  base: 0, days, flags: 0, line: 'bus', calls: [a, 0, 0, b, 10, 10], runs: [time]
});
const query = { from: 0, to: 1, weekday: 0, minute: 0, transfers: 0 };
const local = makeDirectory([[0], [30000], [3000, 4000], [3001, 4000], [29900], [29800], [30300],
  [30000, 5001], [0], [30100]]);
const routes = [
  line(2, 1, 10), line(3, 1, 0), line(0, 7, 0), // Exact radius included, outside excluded.
  line(0, 4, 60), line(0, 5, 60), line(0, 6, 90), // Smaller displacement wins arrival ties.
  line(8, 9, 35), // Different platform sharing origin coordinates.
  line(1, 0, 0) // Opposite direction is never an option.
];
const graph = prepare(local, [routes]);
const suggestions = alternatives(local, graph, query);
assert.deepEqual(suggestions.map(x => [x.from, x.to, x.fromMeters, x.toMeters, x.journey.arrive]), [
  [2, 1, 5000, 0, 20], [8, 9, 0, 100, 45], [0, 4, 0, 100, 70]
]);
for (const { journey, from, to } of suggestions) {
  assert.deepEqual(journey, search(graph, { ...query, from, to })[0]);
  assert.equal(journey.walking, 0);
}
assert.deepEqual(alternatives(local, graph, { ...query, to: 0 }), []);

// The original service day still applies at both alternate endpoints.
const overnight = prepare(local, [[line(2, 4, 15, 1), line(2, 5, 5, 2)]]);
const late = { ...query, weekday: 6, minute: 1430 };
const [next] = alternatives(local, overnight, late);
assert.equal(next.journey.depart, 1455);
assert.equal(next.journey.arrive, 1465);
assert.deepEqual(alternatives(local, overnight, { ...late, weekday: 4 }), []);

// Unreachable changes stay unavailable under direct-only and walking limits.
const mixed = makeDirectory([[0], [30000], [50], [14000], [14200], [30100]]);
mixed.modes[1].base = 4;
mixed.walks = [[3, 4, 200]];
const rail = { ...line(0, 1, 26), base: 4, line: 'train' };
const transfer = prepare(mixed, [[line(2, 3, 2)], [rail]]);
assert.deepEqual(alternatives(mixed, transfer, query), []);
assert.deepEqual(alternatives(mixed, transfer, { ...query, transfers: 1, maxWalk: 199 }), []);
const [change] = alternatives(mixed, transfer, { ...query, transfers: 1, maxWalk: 200 });
assert.deepEqual(change.journey.legs.map(leg => leg.mode), ['coach', 'walk', 'rail']);
assert.equal(change.journey.walking, 200);
assert.equal(change.fromMeters, 50);
assert.equal(change.toMeters, 100);

// Count searches in a dense town, even when every timetable misses the day.
const dense = makeDirectory([[0], [30000], ...Array.from({ length: 25 }, (_, i) => [i + 1])]);
const inactive = prepare(dense, [Array.from({ length: 25 }, (_, i) => line(i + 2, 1, 100, 8))]);
let attempts = 0;
const counted = { ...inactive, get paths() { attempts++; return inactive.paths; } };
assert.deepEqual(alternatives(dense, counted, query), []);
assert.equal(attempts, 8);
console.log('[PASS] nearby timetable alternatives, Andong–Cheongsong, mode limits and search budget');
