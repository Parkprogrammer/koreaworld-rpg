// An emergency vehicle backs up, or an oncoming driver reverses to make way.
// 긴급차가 후진하거나 마주 오던 차가 양보할 때도 뒤에 있는 사람과 부딪히지 않는다.
import assert from 'node:assert/strict';
import { CELL_SIZE, createObstacleGrid } from '../src/traffic/obstacles.js';
import { createRush } from '../public/traffic-ext/rush.js';
import { createBypass } from '../public/traffic-ext/bypass.js';
import { touch } from '../public/traffic-ext/street-contact.js';

function scenario(hz, scene, give = false) {
  const dt = 1 / hz, grid = createObstacleGrid(), edge = { L: 120, c: 2, w: 14 };
  const fx = .6, fz = .8, s0 = 60;
  // The fire engine's rear and the walker are in adjacent obstacle cells.
  const point = (s, l = 0) => ({ x: 2.68 + (s - s0) * fx - l * fz, z: 3.79 + (s - s0) * fz + l * fx });
  const vehicle = (s, truck, dir = 1) => ({
    edge, active: true, lo: 0, len: truck ? 8.6 : 4.7, wid: truck ? 2.45 : 1.85,
    motion: [s, 0, 0, 0, point(s).x, 0, point(s).z, dir * fx, dir * fz],
  });
  const car = vehicle(s0, !give), lead = vehicle(s0 + 7.5, give, give ? -1 : 1);
  const hitch = scene === 'towed' || scene === 'otherTow';
  if (hitch) car.len = 8;
  car.ru = !give; car.rhT = 1.3;
  const agents = [car, lead], st = { mode: 'walk', pos: { x: 100, y: 0, z: 100 } };
  if (scene === 'rearCar') agents.push(vehicle(s0 - car.len / 2 - 2.7, false));
  if (give) {
    lead.ru = true; lead.rhT = 2; lead._wr = car;
    car._who = 0; car._wr = lead; car.gvT = 0;
  }
  const ctx = {
    agents, st, OB: CELL_SIZE, obAt: grid.at, laneMin: () => -5, laneRight: () => 7,
    sample(_, i, o) { const p = point(i[0]); o[0] = p.x; o[1] = p.z; o[2] = fx; o[3] = fz; },
  };
  const rush = createRush(ctx), by = createBypass(ctx);
  const run = { ag: car, state: 'drive', left: 310, plan: {}, jam: 1.2 };
  if (!give) car.em = run;
  const m = car.motion, h = lead.motion, rear = s0 - car.len / 2;
  const player = scene === 'player', speed = scene === 'cross' ? 1.4 : scene === 'entering' ? 2 : 0;
  const sidewalk = scene === 'adjacent' || scene === 'kerb';
  const coll = { sidewalkAt: () => sidewalk ? .16 : -Infinity };
  const p = { y: scene === 'above' ? 3 : sidewalk ? .16 : 0 };
  const radius = player ? .35 : .32; // walking.js and npc.js
  let contacts = 0, forward;
  for (let i = 0; i < hz * .3; i++) {
    const t = i * dt;
    grid.clear();
    grid.add(h[4], 0, h[6], 0, 0, lead);
    const side = scene === 'adjacent' ? car.wid / 2 + .6 :
      speed ? car.wid / 2 + (scene === 'entering' ? .8 : .49) - t * speed : 0;
    Object.assign(p, point(rear - (scene === 'entering' ? .6 : .38), side));
    if (scene === 'cleared' && i >= hz * .15) Object.assign(p, point(rear - .38, 5));
    if (scene === 'forward') {
      grid.clear(); grid.add(p.x, p.y, p.z, .5, 2, null);
      forward = rush.ahead(car, 10);
      break;
    }
    // wrecks.js marks a towed vehicle twice as kind 1, owned by the tow truck.
    if (hitch) {
      const q = point(rear - .39);
      grid.add(q.x, 0, q.z, .9, 1, scene === 'towed' ? car : lead);
    }
    const person = !hitch && scene !== 'clear' && scene !== 'rearCar';
    if (player) grid.add(p.x, p.y, p.z, .5, 2, null);
    else if (person) grid.walkers([p], 0, 0, 0, t, dt, coll);
    const prev = m[0];
    if (give) rush.give(car, dt);
    else {
      by.watch(run, dt);
      assert.equal(rush.ahead(car, 10), 0, 'forward blocked');
      m[0] -= rush.back(car, edge, dt);
    }
    const v = (m[0] - prev) / dt;
    m[4] = point(m[0]).x; m[6] = point(m[0]).z;
    if (person) {
      const body = { x: m[4], y: 0, z: m[6], fx, fz, hl: car.len / 2, hw: car.wid / 2, vx: v * fx, vz: v * fz };
      if (touch(body, p, radius, dt, fz * speed, -fx * speed)) contacts++;
    }
  }
  return { moved: s0 - m[0], contacts, forward };
}

for (const hz of [20, 30, 60]) {
  assert.equal(scenario(hz, 'forward').forward, 10, 'a walker behind must not stop forward travel');
  assert.equal(scenario(hz, 'towed').moved, scenario(hz, 'clear').moved, 'own tow marker');
  assert.equal(scenario(hz, 'otherTow').moved, 0, 'another truck occupies the space');
  for (const give of [false, true]) {
    const clear = scenario(hz, 'clear', give).moved;
    assert.ok(Math.abs(clear - .3 * (give ? 1.6 : 1.1)) < 1e-8, 'unchanged backing speed');
    assert.equal(scenario(hz, 'rearCar', give).moved, 0, 'a car behind still blocks reversing');
    for (const scene of ['player', 'walker', 'cross', 'entering', 'kerb', 'cleared', 'adjacent', 'above']) {
      const { contacts, moved } = scenario(hz, scene, give);
      const label = [hz, give ? 'give way' : 'respond', scene].join(' ');
      assert.equal(contacts, 0, label);
      if (scene === 'adjacent' || scene === 'above') assert.equal(moved, clear, label);
      if (scene === 'cleared' || scene === 'entering') assert.ok(moved > 0 && moved < clear, label);
    }
  }
}
console.log('[PASS] Backing and yielding around walkers at 20, 30 and 60 Hz');
