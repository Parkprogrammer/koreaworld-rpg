import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { screens } from '../public/phone/transit/screens.js';

const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];

function render(pack, route, minute) {
  const origin = pack.routes[route].stops[0];
  const planner = createPlanner(pack);
  const entries = planner.board(origin, minute);
  const pos = entries.findIndex(e => e.route === route && e.index === 0);
  assert.ok(pos >= 0);
  const selected = entries[pos];
  const rows = [], details = [];
  const ui = {
    btn: () => '', card: (_, body) => body, row: (_, name, sub, time) => rows.push(time),
    note: String, m: String, arr: (a, b) => details.push([a, b]), esc: String, nm: String,
    dist: String, dir: () => '', P: pack.stops[origin]
  };
  const state = { pack, planner, origin, page: pos - pos % 12, screen: 'board' };
  screens(ui, state, { minute: () => minute });
  details.length = 0;
  screens(ui, { ...state, screen: 'sequence', page: 0, selected }, {});
  assert.equal(rows[pos % 12], details[0][1]);
  return details.map(pair => pair[1]);
}

test('holiday and weekday with no trips differ from a service that has ended', t => {
  const saved = globalThis.__i18n;
  t.after(() => { globalThis.__i18n = saved; });
  for (const [id, name, date] of [
    ['kr-gangwon-chuncheon', '2-S', '2026-12-25'],
    ['kr-chungcheong-sejong', '274', '2026-12-23']
  ]) {
    const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
    const pack = withCalendar(preparePack(raw, id, project), calendar(date));
    const route = pack.routes.findIndex(r => r.name === name && !r.departures.length);
    assert.ok(route >= 0);
    for (const on of [false, true]) {
      globalThis.__i18n = { on, tr: s => en[s] ?? s };
      assert.deepEqual(render(pack, route, 720), [on ? 'No trips listed' : '배차 기록 없음']);
    }
  }
});

test('the last trip from yesterday still counts even at exactly midnight', t => {
  const saved = globalThis.__i18n;
  t.after(() => { globalThis.__i18n = saved; });
  globalThis.__i18n = { on: false };
  const pack = {
    stops: [{ name: 'A', x: 0, z: 0 }, { name: 'B', x: 100, z: 0 }],
    routes: [{ name: '1', stops: [0, 1], offsets: [0, 1], departures: [], previousDepartures: [1440] }]
  };
  assert.deepEqual(render(pack, 0, 0), ['시간표 00:00', '00:00']);
  assert.deepEqual(render(pack, 0, 1), ['운행 종료', '00:00']);
  pack.routes[0].nextDepartures = [10];
  assert.deepEqual(render(pack, 0, 1380), ['시간표 +1 00:10', '+1 00:10']);
});
