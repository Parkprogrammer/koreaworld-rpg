// Verify timetable provenance and calendar boundaries without game assets.
import assert from 'node:assert/strict';
import { calendar, scheduledDay, withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { serviceFor } from '../public/app-ext/regional-transit/planner-time.js';
import { createSearch } from '../public/phone/transit/async-plan.js';

const stops = Array.from({ length: 5 }, (_, i) => ({ lat: 36 + i * 0.01, lon: 128 }));
const route = (sequence, offsets, service) => ({ stops: sequence, offsets, service });
const empty = ['06:00', '06:00', 0];
assert.throws(() => calendar('2026-02-29'), /Invalid service day/);
assert.throws(() => calendar('2026-04-31'), /Invalid service day/);
assert.throws(() => scheduledDay({ wd: ['09:00'] }, 7), /Invalid weekday/);
assert.equal(calendar('2028-02-29').date, '2028-02-29');
assert.equal(calendar('2026-05-04').tomorrow, 0);
assert.equal(calendar('2026-05-04', 6).tomorrow, 0);
assert.equal(calendar('2026-05-04', 0).tomorrow, 1);

{
  // Yesterday's published 24:25 run has a positive origin today. Today's
  // interpolated times must not change a confirmed stop into an estimate.
  const r = route([0, 1, 2], [0, 10, 20], {
    wd: ['07:00', '10:00', 4], sun: ['23:45', '24:25']
  });
  const planner = createPlanner(withCalendar({ stops, routes: [r] }, calendar('2026-05-06')));
  assert.equal(planner.board(0, 5)[0].depart, 25);
  assert.equal(planner.board(0, 5)[0].estimated, false);
  assert.equal(planner.board(1, 30)[0].estimated, false);
  assert.equal(planner.plan(0, 2, 5).estimated, false);
  assert.equal(planner.plan(0, 2, 26).estimated, true);
}

{
  const r = route([0, 1, 2], [0, 10, 20], {
    wd: empty, sun: ['23:00', '25:00', 5]
  });
  const planner = createPlanner(withCalendar({ stops, routes: [r] }, calendar('2026-05-06')));
  const [entry] = planner.board(0, 10);
  assert.equal(entry.depart, 30);
  assert.equal(entry.estimated, true);
  assert.equal(entry.last, 60);
  assert.equal(planner.plan(0, 2, 5).estimated, true);
  assert.equal(planner.board(1, 71)[0].last, 70);
  assert.equal(planner.board(1, 71)[0].ended, true);
  assert.equal(planner.plan(1, 2, 71).status, 'ended');
}

{
  // When duplicate calendar entries coincide, the published time wins.
  const r = route([0, 1], [0, 15], {
    wd: ['00:20', '02:20', 3], sun: ['24:20', '25:20', '26:45']
  });
  const planner = createPlanner(withCalendar({ stops, routes: [r] }, calendar('2026-05-06')));
  assert.equal(planner.board(0, 20)[0].estimated, false);
  assert.equal(planner.board(0, 100)[0].estimated, true);
  assert.equal(planner.board(0, 100)[0].last, 165);
  assert.equal(planner.plan(0, 1, 141).arrive, 180);
}

{
  const r = route([0, 1], [0, 10], { wd: ['25:05'], sun: empty });
  const planner = createPlanner(withCalendar({ stops, routes: [r] }, calendar('2026-05-06')));
  assert.equal(planner.plan(0, 1, 5).status, 'ended', 'no wait longer than one day');
  assert.equal(planner.plan(0, 1, 65).status, 'ended', 'no full-day wait');
  assert.equal(planner.plan(0, 1, 1410).arrive, 1515);
}

{
  const r = route([0, 1], [0, 10], { wd: ['07:10', '11:12', '13:15'] });
  const { routes: [materialized] } = withCalendar({ stops, routes: [r] }, calendar('2026-05-06'));
  assert.equal(materialized.previousDepartures, materialized.departures);
  assert.equal(materialized.nextDepartures, undefined);
  const service = serviceFor(materialized, stops);
  assert.equal(service.times, service.previous);
}

{
  // Monday evening into a Tuesday public holiday. The holiday run has no
  // equivalent in Monday's list. A subsequent 05:10 must stay unavailable.
  const routes = [
    route([0, 1], [0, 14], { wd: ['23:50'] }),
    route([1, 2], [0, 10], { wd: ['09:20'], sun: ['00:05', '00:15', '05:10'] }),
    route([2, 3], [0, 3], { wd: ['07:15'], sun: ['00:30', '01:00', 3] }),
    route([2, 4], [0, 30], { wd: ['05:10'] })
  ];
  const pack = withCalendar({ stops, routes }, calendar('2026-05-04'));
  const planner = createPlanner(pack);
  const journey = planner.plan(0, 3, 1420);
  assert.deepEqual(journey.legs.map(l => l.depart), [1430, 1455, 1470]);
  assert.deepEqual(journey.legs.map(l => l.estimated), [false, false, true]);
  assert.equal(journey.arrive, 1473);
  assert.equal(planner.plan(1, 2, 1446).arrive, 1465);
  assert.equal(planner.board(1, 1456)[0].ended, true);
  assert.equal(planner.plan(0, 4, 1420).status, 'ended');
  assert.equal(planner.plan(2, 4, 1466).status, 'ended');

  // Exercise the actual worker projection. The planner inside the fake
  // transport cannot read any fields that weren't sent to it.
  const original = globalThis.Worker;
  globalThis.Worker = class {
    postMessage(data) {
      if (data.positions) {
        this.planner = createPlanner({ stops, routes: structuredClone(data.routes) });
      } else {
        const { id, from, to, minute } = data;
        this.onmessage({ data: { id, journey: this.planner.plan(from, to, minute) } });
      }
    }
    terminate() {}
  };
  const search = createSearch(pack, { plan() { throw Error('Unexpected worker fallback'); } });
  try {
    assert.deepEqual(await search.plan(0, 3, 1420), journey);
  } finally {
    search.dispose();
    if (original === undefined) delete globalThis.Worker;
    else globalThis.Worker = original;
  }
}
console.log('[PASS] midnight attribution, holiday changes, sparse schedules, shared arrays and worker parity');
