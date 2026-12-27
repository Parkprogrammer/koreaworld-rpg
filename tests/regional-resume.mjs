import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparePack } from '../public/phone/transit/catalog.js';
import { joinAreas, detach, areaView, linkedAreas } from '../public/phone/transit/network.js';
import { checkpoint, pendingTransfer, restoreTransfer } from '../public/phone/transit/resume.js';
import { beginTransfer, departureContext, platformStatus, retainFootpath, serviceMinute } from '../public/phone/transit/transfer.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { record } from '../public/phone/transit/journal.js';

const data = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const { regions } = data('index');
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
function load(name) {
  const { id } = regions.find(r => r.name === name);
  return preparePack(data(id), id, project);
}

const left = load('영덕'), right = load('울진');
assert.ok(linkedAreas(regions, left.id).some(a => a.id === right.id));
assert.deepEqual(linkedAreas(regions, 'not-an-area'), []);
const pack = joinAreas(left, right);
assert.throws(() => joinAreas(pack, left));
assert.throws(() => joinAreas(left, left));
assert.throws(() => joinAreas({ ...left, serviceDate: '2026-01-01' }, { ...right, serviceDate: '2026-01-02' }));
const planner = createPlanner(pack);
const index = id => pack.stops.findIndex(s => s.id === id);
const start = index('n11721109447'), dest = index('n11721109406');
const journey = planner.plan(start, dest, 600);
const first = journey.legs.shift();
const state = { pack, originArea: left.id, origin: first.to, dest, plannedAt: 600, journey };
beginTransfer(state, first.arrive);
assert.equal(state.footpath.meters, 20);
assert.equal(state.ready, first.arrive + 3);
assert.equal(serviceMinute(1430, 5), 1445);

const time = 1767225600000;
const encoded = JSON.stringify({
  pendingRegional: checkpoint(state, time),
  regional: record(null, pack, first, time)
});
assert.ok(Buffer.byteLength(encoded) < 1500);
const sv = JSON.parse(encoded);
const saved = pendingTransfer(sv, regions);
assert.ok(saved);
const restored = restoreTransfer(pack, saved);
assert.equal(restored.dest, dest);
assert.equal(restored.transferStop, state.transferStop);
assert.equal(restored.ready, state.ready);
const { from, minute } = departureContext(restored, 600);
assert.equal(minute, state.ready);
assert.equal(departureContext(restored, 790).minute, 790);
const result = retainFootpath(restored, planner.plan(from, dest, minute));
assert.deepEqual(result.legs, journey.legs);
assert.equal(result.arrive, 650);
const sideA = pack.stops[restored.origin], sideB = pack.stops[from];
assert.equal(platformStatus(sideA, sideB, pack.stops, sideA), 'cross');
assert.equal(platformStatus(sideB, sideB, pack.stops, sideA), 'ready');
assert.equal(platformStatus({ x: sideB.x + 65, z: sideB.z }, sideB, pack.stops), 'far');
assert.equal(platformStatus({ x: 0, z: 0 }, { x: 19, z: 0, name: 'dock' },
  [{ x: 0, z: 0, name: 'dock' }]), 'cross');

for (const change of [
  { areas: ['../bogus'] }, { areas: [] }, { areas: [left.id, right.id, left.id] },
  { time: time + 1 }, { plannedAt: -1 }, { arrival: 3000 }, { board: null }
]) {
  assert.equal(pendingTransfer({ ...sv, pendingRegional: { ...saved, ...change } }, regions), null);
}
assert.equal(restoreTransfer(pack, { ...saved, serviceDate: '2019-01-01' }), null);
assert.equal(restoreTransfer(pack, { ...saved, from: { ...saved.from, lat: 38.1 } }), null);
assert.equal(restoreTransfer(pack, { ...saved, board: saved.target }), null);
const view = areaView(pack, right.id);
const detached = detach(pack, right.id, dest);
assert.equal(detached.pack, right);
assert.equal(right.stops[detached.origin].id, pack.stops[dest].id);
assert.equal(view.stops[detached.origin].index, dest);
assert.throws(() => detach(pack, left.id, dest));

// Local IDs may collide between operators. Shared OSM identity needs the
// namespace, node ID, coordinates and name, even when labels are identical.
const one = { id: 'osm-one', name: 'One', stops: [left.stops[0]], routes: [] };
const two = { ...one, id: 'osm-two' };
assert.equal(joinAreas(one, two).stops.length, 1);
assert.equal(joinAreas(one, { ...two, id: 'tago-1' }).stops.length, 2);
assert.equal(joinAreas(one, { ...two, stops: [{ ...two.stops[0], name: 'new' }] }).stops.length, 2);
console.log('PASS cross-area recovery, 20 m walk, time continuity, stale stops, agency IDs and wrong curb');
