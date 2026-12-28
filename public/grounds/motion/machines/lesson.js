// Lessons at a driving school: the yellow cars go their round over the course, stop at red, on the hill and in the bay, and wait at the start for the next one.
//   READ from 도로교통법 시행규칙 별표 23: what is driven (hill, straight over 20 km/h, right-angled parking, junctions with signals). ESTIMATED: the order, speeds, how many are out.
// While there are lessons the cars that stand on the road of the course are away: they are the ones that drive. Cars parked in the yard stay.
import { car } from '../../training/beside.js';
import { HILL } from '../../training/format.js';
import { rise } from '../../training/course.js';
import { store } from '../../training/real.js';
import { LIFT } from '../../drape.js';
import { drive, placesAt, stepsOf } from '../clock.js';
import { onWheels } from '../ground.js';
import { teaching } from '../hours.js';
import { phaseAt, placeAt, planOf } from '../plan.js';
import { AXLE, STEP, courseOf, paceOf, routeOf } from './route.js';
import { PROGRAMME, untilGreen } from './signals.js';

const { abs, cos, hypot, max, min, sin } = Math;
const ROUND = 160;     // metres round a hill in which its course lies
const MOST = 3;        // cars on a course
const APART = 5.4;     // metres from middle to middle that two cars keep at least
const LEAST = 4;       // seconds of green that a car needs to come over a junction

/** Seconds of a round: { times, all (a whole number of programmes of the signals) }. Where a signal is red as the car comes, it stands until it is green */
export function timetable(course, P) {
  const limit = paceOf(course, P);
  const waits = new Map(P.flatMap((q, i) => (typeof q.halt === 'number' ? [[i, q.halt]] : [])));
  const run = () => drive({ step: STEP, limit, gain: 1.1, brake: 1.4, wait: i => waits.get(i) || 0 });
  let way = run();
  P.forEach((q, i) => {
    if (typeof q.halt !== 'object') return;
    if (!untilGreen(q.halt.road, way.times[i].t, LEAST)) return;
    limit[i] = 0;
    way = run(); // it comes a little later now, as it slows down
    waits.set(i, untilGreen(q.halt.road, way.times[i].t, LEAST));
    way = run();
  });
  return { ...way, all: Math.ceil(way.all / PROGRAMME) * PROGRAMME };
}

const middleOf = q => [q.u + sin(q.yaw) * AXLE, q.v + cos(q.yaw) * AXLE];

/** Starts for as many cars as can be out without coming too near one another: shares of the round */
export function startsFor(P, plan, most = MOST) {
  const [track] = plan.tracks;
  const steps = Math.round(plan.cycle / 1.5);
  const rounds = Math.round(plan.cycle / PROGRAMME);
  const at = Array.from({ length: steps }, (_, i) => {
    const u = placeAt(track, 0, phaseAt(plan, { shift: 0 }, plan.cycle * i / steps));
    const a = Math.floor(u);
    return middleOf(P[min(P.length - 1, a)]);
  });
  const clear = d => at.every((p, i) => {
    const q = at[(i + d) % steps];
    return hypot(p[0] - q[0], p[1] - q[1]) > APART;
  });
  const free = Array.from({ length: rounds }, (_, k) => k > 0 && clear(Math.round(k * steps / rounds)));
  const out = [0];
  for (const want of [.5, .33, .67, .25, .75, .4, .6]) {
    const k = Math.round(want * rounds);
    if (out.length < most && !out.includes(k) && out.every(o => free[(k - o + rounds) % rounds])) out.push(k);
  }
  return out.map(k => k / rounds);
}

const NOBODY = { solid() {} };
function yellow(far, near) {
  for (const _ of car({ far, near, look: 0, ...NOBODY }));
}

/** The plan of a course. H: height of the ground */
export function lesson(course, H, count) {
  const P = routeOf(course, Math.round(abs(course.x)) % 4);
  const { times, all } = timetable(course, P);
  const [s, c] = [sin(course.yaw), cos(course.yaw)];
  const height = (u, v) => {
    const t = u - course.hill;
    const up = abs(v - course.q) < 4 && abs(t) < HILL.long / 2 + 1 ? rise(t) : 0;
    return H(course.x + c * u + s * v, course.z - s * u + c * v) + LIFT + up;
  };
  const path = P.map(q => onWheels(height, ...middleOf(q), q.yaw, 1.5, 2 * AXLE));
  const plan = planOf({
    x: course.x, y: 0, z: course.z, yaw: course.yaw, cycle: all, reach: hypot(course.p, course.q) + 14,
    tracks: [{ path, clock: placesAt({ times }, all, stepsOf(all, .5)) }],
    parts: [{ draw: yellow }],
  });
  const [first] = plan.parts;
  plan.parts = startsFor(P, plan, max(1, min(MOST, count))).map(shift => ({ ...first, shift }));
  return plan;
}

const known = new WeakMap(); // hill -> machine

export function lessonsNear(sites, env) {
  const out = [];
  for (const s of sites) {
    if (s.kind !== 'hill') continue;
    if (!known.has(s)) {
      const course = courseOf(s, store.near(s.x, s.z, ROUND));
      known.set(s, course && machine(s, course, env));
    }
    if (known.get(s)) out.push(known.get(s));
  }
  return out;
}

function machine(hill, course, env) {
  const { cars, pieces } = course;
  const roads = pieces.filter(p => p.kind === 'road' || p.kind === 'bend').map(p => `training:${p.k}`);
  return {
    key: `lesson ${hill.k}`, x: course.x, z: course.z, r: hypot(course.p, course.q), reach: 150, fine: 40, hush: true, idle: 'drive', sites: cars,
    cost: { corners: 2000, parts: 3, texels: 3400 },
    seen: drawn => roads.some(k => drawn.has(k)) && !cars.some(s => drawn.has(`training:${s.k}`)),
    mode: clock => (teaching(clock) ? 'drive' : null),
    plan: () => lesson(course, env.H, cars.length),
  };
}
