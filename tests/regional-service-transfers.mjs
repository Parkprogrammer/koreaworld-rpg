// Independent enumeration of service-day runs, including trips which
// originate before midnight, loose connections and estimates at a transfer.
import assert from 'node:assert/strict';
import { createPlanner, CHANGE_MINUTES } from '../public/app-ext/regional-transit/planner.js';

const stops = [0, 1000, 1100, 2000, 3000, 3008, 4000, 5000].map(m =>
  ({ lat: 36 + m / 111195, lon: 128 }));
const line = (stops, departures, offsets, extra = {}) => ({ stops, departures, offsets, ...extra });

{
  // The earliest bus would leave the rider waiting over three hours at
  // the first interchange. The latest feeder still has to allow for a
  // 100 m walk plus two minutes to change. Propagate the slack backwards.
  const routes = [
    line([0, 1], [360, 550, 551], [0, 16]),
    line([2, 3], [440, 570, 571], [0, 18]),
    line([3, 4], [590], [0, 10])
  ];
  const planner = createPlanner({ stops, routes });
  const result = planner.plan(0, 4, 350);
  assert.equal(result.arrive, 600);
  assert.deepEqual(result.legs.map(l => [l.type, l.depart, l.arrive]), [
    ['bus', 550, 566], ['walk', 566, 568], ['bus', 570, 588], ['bus', 590, 600]
  ]);
  assert.equal(result.estimated, true);
  assert.equal(planner.plan(0, 4, 551).status, 'ended');
  assert.equal(planner.plan(0, 4, 350, { maxTransfers: 1 }).status, 'unreachable');
  assert.equal(planner.plan(0, 1, 350).arrive, 376, 'direct arrival is still earliest');
  assert.equal(planner.board(0, 350)[0].depart, 360, 'rescheduling never edits a board');
}

{
  const routes = [
    line([0, 1], [50], [0, 10], {
      departuresEstimated: true, previousDepartures: [1445], previousEstimated: false
    }),
    line([1, 3], [62], [0, 12])
  ];
  const planner = createPlanner({ stops, routes });
  const result = planner.plan(0, 3, 0);
  assert.equal(result.legs[0].depart, 50);
  assert.equal(result.estimated, true, 'recheck provenance after delaying a feeder');
  assert.equal(planner.plan(0, 1, 0).estimated, false);
}

{
  const routes = [
    line([0, 1], [1400], [0, 10], { nextDepartures: [7], nextEstimated: true }),
    line([1, 3], [], [0, 12], { nextDepartures: [19] })
  ];
  const planner = createPlanner({ stops, routes });
  const journey = planner.plan(0, 3, 1390);
  assert.equal(journey.legs[0].depart, 1447);
  assert.equal(journey.legs[0].estimated, true);
  assert.equal(journey.arrive, 1471);
  assert.equal(planner.plan(0, 3, 10).status, 'ended');
  assert.equal(planner.board(1, 1259)[0].ended, true);
  assert.equal(planner.board(1, 1260)[0].depart, 1459);
  assert.equal(planner.board(1, 1460)[0].ended, true);
}

// Reference search enumerates every run of every route in every round,
// without the production reverse index, binary searches or spatial grid.
// All fixture points lie on one meridian, so distances are known directly.
const positions = [0, 1000, 1100, 2000, 3000, 3008, 4000, 5000];
function distance(a, b) {
  return Math.abs(positions[a] - positions[b]);
}
function reference(routes, from, minute) {
  let ready = new Map([[from, minute]]);
  const result = Array(stops.length).fill(Infinity);
  result[from] = minute;
  for (let round = 0; round < 3; round++) {
    const next = new Map();
    for (const r of routes) {
      const visits = r.stops;
      const runs = [
        ...r.previousDepartures.map(t => t - 1440), ...r.departures,
        ...(minute >= 1260 ? r.nextDepartures.map(t => t + 1440) : [])
      ];
      for (const run of runs) {
        let onboard = false;
        for (let i = 0; i < visits.length; i++) {
          const platform = visits[i];
          const time = run + r.offsets[i];
          // Never use a loop back to the origin to unlock an initial walk.
          if (onboard && platform !== from) {
            result[platform] = Math.min(result[platform], time);
            for (let k = 0; k < stops.length; k++) {
              const d = distance(platform, k);
              if (d > 180) continue;
              const candidate = time + 2 + Math.ceil(d / 70);
              if (candidate < (next.get(k) ?? Infinity)) next.set(k, candidate);
            }
          }
          if (time < minute + 1440 && ready.get(platform) <= time) onboard = true;
        }
      }
    }
    ready = next;
  }
  return result;
}

function checkLegs(result, routes, from, to, minute) {
  if (!result.legs.length) return;
  let platform = from, time = minute, buses = 0;
  for (const leg of result.legs) {
    assert.equal(leg.from, platform);
    if (leg.type === 'walk') {
      assert.equal(leg.depart, time);
      assert.ok(distance(leg.from, leg.to) <= 180);
      assert.equal(leg.arrive - leg.depart, Math.ceil(distance(leg.from, leg.to) / 70));
    } else {
      assert.ok(leg.depart >= time + (buses++ ? CHANGE_MINUTES : 0));
      const route = routes[leg.route];
      assert.equal(route.stops[leg.start], platform);
      assert.equal(route.stops[leg.end], leg.to);
      assert.ok(leg.start < leg.end);
      const origin = leg.depart - route.offsets[leg.start];
      assert.ok(route.departures.includes(origin) || route.previousDepartures.includes(origin + 1440)
        || (minute >= 1260 && route.nextDepartures.includes(origin - 1440)));
      assert.equal(leg.arrive, origin + route.offsets[leg.end]);
    }
    time = leg.arrive;
    platform = leg.to;
  }
  assert.equal(platform, to);
  assert.equal(time, result.arrive);
  assert.ok(buses <= 3);
}

let seed = 287, cases = 0;
const random = n => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed >>> 8) % n;
};
const runs = (start, span) => Array.from({ length: random(5) }, () => start + random(span));
for (let network = 0; network < 20; network++) {
  const routes = Array.from({ length: 8 }, () => {
    const sequence = Array.from({ length: 2 + random(5) }, () => random(stops.length));
    return line(sequence, [...runs(0, 180), ...runs(1330, 200)], sequence.map((_, i) => 5 * i),
      { previousDepartures: runs(1390, 160), nextDepartures: runs(0, 180) });
  });
  const planner = createPlanner({ stops, routes });
  for (const now of [0, 32, 360, 1380, 1450]) {
    for (let from = 0; from < stops.length; from++) {
      const answers = reference(routes, from, now);
      for (let to = 0; to < stops.length; to++) {
        const result = planner.plan(from, to, now);
        assert.equal(result.arrive ?? Infinity, answers[to], JSON.stringify({ network, from, to, now }));
        checkLegs(result, routes, from, to, now);
        cases++;
      }
    }
  }
}
console.log('[PASS] sparse feeder timing and exhaustive overnight transfer checks', cases);
