import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { railNetwork } from '../public/metro/intercity.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { ARRIVE_R, FROM_MAX, JUMP_M, STAMP_R, createRailCore } from '../public/journey/rail-core.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const { origin } = json('public/chunks/manifest.json');
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const network = railNetwork(origin);
const halls = json('public/props-ext/station-halls.json').s;
const save = {};
const rail = createRailCore(RAIL_DATA, toXZ, save);
const seoul = new Set(['서울역', '용산', '청량리', '수서']);
let regional = 0, checkedHalls = 0;

// Exercise the same positions as a player leaving the intercity station.
// Existing save keys stay valid even when platform signage uses a newer name.
for (const station of rail.stations) {
  const { name, i, x, z } = station;
  const stop = network.stations[i];
  assert.equal(stop.name, name === '신경주' ? '경주' : name.replace(/역$/, ''));
  const gap = Math.hypot(x - stop.exitX, z - stop.exitZ);
  if (!seoul.has(name)) {
    regional++;
    assert.ok(gap < 1, name + ' exit gap in metres: ' + gap);
  }
  assert.deepEqual(rail.stamp(stop.exitX, stop.exitZ, 10).stamped.map(s => s.name), [name]);
  assert.equal(rail.stamp(stop.exitX, stop.exitZ, 11).stamped.length, 0);
  assert.equal(save.rail[name], 10);

  // Independent OSM building evidence where there is a matching hall.
  const hall = halls.find(h => h[0] === name);
  if (hall) {
    const [, hx, hz] = hall;
    assert.ok(Math.hypot(x - hx, z - hz) < STAMP_R, name + ' hall');
    checkedHalls++;
  }

  // The origin should be the actual departure exit, including branches
  // sharing a trunk where several lines can serve the same pair.
  for (const line of station.lines) for (const target of line.st) {
    const end = network.stations[target.i];
    if (Math.hypot(end.exitX - stop.exitX, end.exitZ - stop.exitZ) < JUMP_M) continue;
    const trip = rail.trip(stop.exitX, stop.exitZ, end.exitX, end.exitZ);
    assert.equal(trip?.from, name);
    assert.equal(trip.to, target.name);
    assert.equal(trip.min, RAIL_DATA.min[i][target.i]);
  }
}

assert.ok(checkedHalls >= 28);
const restored = createRailCore(RAIL_DATA, toXZ, save);
assert.equal(restored.progress().got, rail.stations.length);
for (const line of restored.lines) assert.equal(restored.nextOnLine(line, 0, 0), null);

// Synthetic metre grid isolates equality rules at the radius boundaries.
const data = {
  stations: [['A', 0, 0], ['B', JUMP_M, 0], ['C', -JUMP_M, 0]],
  lines: [['test', 'Test', [0, 1, 2]]],
  min: [[0, 1, 1], [1, 0, 2], [1, 2, 0]],
};
const core = createRailCore(data, (x, z) => [x, z], {});
assert.equal(core.stamp(STAMP_R, 0).stamped.length, 0);
assert.equal(core.stamp(150, 200).stamped.length, 0);
assert.equal(core.stamp(149, 200).stamped.length, 1);
assert.equal(core.nextOnLine(core.lines[0], 0, 0).name, 'B');
assert.equal(core.trip(0, 0, JUMP_M - 1, 0), null);
assert.equal(core.trip(0, 0, JUMP_M, 0).to, 'B');
assert.equal(core.trip(0, 0, JUMP_M, ARRIVE_R).to, 'B');
assert.equal(core.trip(0, 0, JUMP_M, ARRIVE_R + 1), null);
assert.equal(core.trip(0, FROM_MAX, JUMP_M, 0).from, 'A');
assert.equal(core.trip(0, FROM_MAX + 1, JUMP_M, 0), null);

// No save lookup or mutable event reuse on repeated distant polls.
let reads = 0;
const tracker = new Proxy({}, { get() { reads++; } });
const distant = createRailCore(RAIL_DATA, toXZ, { rail: tracker });
const empty = distant.stamp(-1e6, 0);
empty.stamped.push(0);
assert.equal(distant.stamp(-1e6, 0).stamped.length, 0);
assert.equal(reads, 0);
console.log('[PASS] rail journey exits:', regional, 'regional targets,', checkedHalls, 'OSM halls');
