import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, scheduledDay, withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const sample = {
  wd: ['05:10', '07:15', '21:00'], sat: ['09:00', '11:00', 4], sun: ['23:40', '24:25']
};
assert.deepEqual(scheduledDay(sample, 3), { departures: [310, 435, 1260], estimated: false });
assert.deepEqual(scheduledDay(sample, 6), { departures: [540, 580, 620, 660], estimated: true });
assert.deepEqual(scheduledDay(sample, 0), { departures: [1420, 1465], estimated: false });
assert.equal(scheduledDay({ ...sample, est: ['hours'] }, 0).estimated, true);
assert.throws(() => scheduledDay({ wd: ['25:60'] }, 1));
assert.throws(() => scheduledDay({ wd: ['08:10', '09:20', -1] }, 1));
assert.equal(calendar('2026-05-05').today, 0);
assert.equal(calendar('2026-05-06').yesterday, 0);
assert.equal(calendar('2026-05-05', 2).today, 2);

const noService = ['06:00', '06:00', 0];
const pack = {
  stops: [{}, {}, {}],
  routes: [{ service: { ...sample, wd: noService }, stops: [0, 1, 2], offsets: [0, 20, 30] }]
};
const afterHoliday = createPlanner(withCalendar(pack, calendar('2026-05-06')));
assert.equal(afterHoliday.board(0, 5)[0].depart, 25);
assert.equal(afterHoliday.board(1, 1)[0].depart, 45);
assert.equal(afterHoliday.plan(0, 2, 5).arrive, 55);
assert.equal(afterHoliday.plan(0, 2, 26).status, 'ended');
assert.equal(createPlanner(withCalendar(pack, calendar('2026-05-07'))).plan(0, 2, 5).status, 'ended');

const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
let variants = 0;
for (const item of load('index').regions.filter(r => r.id.startsWith('kr-'))) {
  const area = load(item.id);
  for (const day of [0, 1, 6]) {
    const materialized = withCalendar(area, calendar('2026-05-05', day));
    const planner = createPlanner(materialized);
    for (const [index, route] of materialized.routes.entries()) {
      const entry = planner.board(route.stops[0], 0).find(e => e.route === index && e.index === 0);
      assert.ok(entry && (entry.ended || entry.depart >= 0));
    }
  }
  variants += area.routes.length;
}
assert.ok(variants > 0);
console.log('PASS municipal schedules, three service days, midnight, holidays and closed days', variants);
