// The free clock can celebrate New Year before real midnight. Saved
// citizens already advanced the calendar and must not skip 1 January.
import assert from 'node:assert/strict';
import { nextGameDay, setGameDay } from '../public/lib/game-day.js';
import { createVisitDay } from '../public/visit/visit-day.js';
import { newYear } from '../public/visit/east/when.js';
import { createGuide } from '../public/skywalks/guide.js';
import { today, hour } from '../public/mountains/state.js';
import { climb } from '../public/mountains/record.js';

const real = Date.parse('2026-12-29T15:00:00+09:00');
const previous = globalThis.__game, now = Date.now;
const game = { clockH: 12, st: { pos: { x: 100, z: 100 } },
  manifest: { origin: { lat: 37, lon: 128, kx: 88000, kz: 111000 } } };
const K = { G: () => game, hour, kept: {} };
const bridge = { len: 60, fee: 2000, shut: 5 };
try {
  Date.now = () => real;
  globalThis.__game = game;
  const clock = createVisitDay();
  const guide = createGuide(K, bridge, { x: 0, z: 0, yaw: 0 }, []);
  const book = {};
  const tick = () => {
    guide.step(1, null);
    const d = clock.step(hour(), real);
    const top = today();
    assert.equal(guide.day.n, d.n);
    assert.deepEqual(top, { y: d.y, m: d.m, d: d.d, week: d.dow, no: d.n });
    return d;
  };
  assert.equal(tick().md, '1229');
  setGameDay('2026-12-31', true);
  game.clockH = () => 23.9;
  const eve = tick();
  assert.equal(newYear(eve), 'eve');
  K.kept.ticket = eve.n;
  assert.equal(guide.closed, false);
  assert.equal(climb(book, 'jiri', today().no).times, 1);
  assert.equal(climb(book, 'jiri', today().no), null);

  nextGameDay();
  game.hour = .1;
  assert.equal(hour(), .1);
  assert.equal(newYear(tick()), 'day');
  assert.equal(guide.state, 'rest');
  assert.equal(climb(book, 'jiri', today().no).times, 2);
  game.hour = 12;
  assert.equal(tick().md, '0101');
  assert.equal(climb(book, 'jiri', today().no), null);
  nextGameDay();
  assert.equal(tick().md, '0102');
  assert.equal(guide.state, 'open');
  assert(guide.closed, 'old ticket no longer opens the bridge');
  K.kept.ticket = guide.day.n;
  assert(!guide.closed);

  setGameDay('2028-02-29', true);
  assert.equal(tick().md, '0229');
  game.online = { hour: 0 };
  game.hour = 0;
  assert.equal(tick().md, '1229');
  game.online = null;
  assert.equal(tick().md, '0229');
  setGameDay(null, true);
  assert.equal(clock.step(23, real).md, '1229');
  assert.equal(clock.step(.2, real).md, '1230');
  assert.equal(clock.step(12, real).md, '1229');
} finally {
  setGameDay(null, true);
  Date.now = now;
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
console.log('Saved summit, footbridge and east coast dates agree across clocks');
