// Visitors and guests of the temple stay: people of the street crowd (public/visit/west/kit/people.js), no draw call of their own. They come in by the way from the
// gate, stand, look, bow before the hall, sit on the platform, and leave again.
// Sources: guests of the temple stay arrive in the afternoon and leave around noon of the next day, walk in the yard in the clothes of the temple and join the
//   services (Woljeongsa, Magoksa); more people come at weekends, in the weeks of the lanterns and of the autumn leaves.
// ESTIMATED: how many there are, their ages, how long they stay at a place.
import { hash } from '../../nature/kit.js';
import { isRestDay } from '../../lib/kr-holidays.js';
import { gateAt } from '../day.js';
import { SEAT } from '../pieces/yard.js';
import { SWEEP } from './crew.js';
import { routeOf } from './walker.js';

const [MOST, LOW] = [9, 3];
const VEST = 0x8b7a5c; // over the clothes of a guest of the temple stay
const COLOURS = [0x6b2f45, 0x30476b, 0x4d5b3a, 0x7a3a2a, 0x3d3d46, 0xc9c2b4, 0x594a6e, 0x2f5a5a];
const BUSY = [.35, .35, .5, .7, .85, .55, .5, .6, .6, 1, .9, .4]; // by month, of a day off
const HOURS = [[8, .3], [10, .8], [16, 1], [18, .5]]; // until this hour that share

/** How many visitors and guests are shown. Pure */
export function folkCount(place, t, { low = false, wet = false, off = isRestDay(t.ms) } = {}) {
  const most = low ? LOW : MOST;
  const gate = gateAt(place, t.hour, t.winter);
  const [, hour] = HOURS.find(([h]) => t.hour < h) || [0, .2];
  const lively = t.birthday ? 1 : t.lanterns ? .9 : BUSY[t.month - 1];
  const visitors = gate === 'open' && t.hour >= 6 ? Math.round(most * lively * hour * (off || t.birthday ? 1 : .45) * (wet || t.snow ? .4 : 1)) : 0;
  const staying = t.hour >= place.day.round + .3 && t.hour < place.day.out - .5 && !(t.hour > 12 && t.hour < 14.5);
  const guests = staying ? Math.max(1, Math.round((off ? 3 : 1.5) * (low ? .7 : 1))) : 0;
  return { visitors: Math.min(visitors, most - guests), guests };
}

export function createFolk(K, people, place, { low }) {
  const gate = routeOf(place, 'gate');
  const on = new Map();
  // the first stretches of the yard are left to those who sweep them
  const spots = place.pieces.filter(p => ['burner', 'spring', 'lanterns', 'board'].includes(p.role) || (p.role === 'sweep' && p.n >= SWEEP));
  const bench = place.pieces.find(p => p.role === 'bench');
  const from = { x: 0, z: 0 };
  let sitting = null;

  const start = points => gate.at(points, { x: 0, z: 0, yaw: 0 });
  /** Whether one can walk straight there */
  function clear(a, b) {
    const { collider } = K.G().streamer;
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .8);
    for (let i = 1; i <= n; i++) {
      from.x = a.x + (b.x - a.x) * i / n;
      from.z = a.z + (b.z - a.z) * i / n;
      if (collider.hits(from, .35)) return false;
    }
    return true;
  }
  /** What somebody does at the place where he has just come */
  function pause(q) {
    q.left = 4 + 9 * Math.random();
    if (!q.at) return;
    q.yaw = Math.atan2(q.at.x - q.x, q.at.z - q.z);
    if (q.at.role === 'burner') people.act(q, 'bow', 2.6);
    else if (q.at.role === 'lanterns' || q.at.role === 'sweep') people.act(q, Math.random() < .4 ? 'photo' : 'look', 3);
  }
  function onward(q) {
    if (q.leaving || q.seat) return;
    for (let k = 0; k < 6; k++) {
      const p = spots[Math.floor(Math.random() * spots.length)];
      if (p === q.at || !p.spot && p.role !== 'sweep') continue;
      const a = Math.random() * 2 * Math.PI;
      const goal = { x: p.x + Math.sin(a) * (p.r + .5), z: p.z + Math.cos(a) * (p.r + .5) };
      if (!clear(q, goal)) continue;
      q.at = p;
      people.walk(q, [[goal.x, goal.z]], pause);
      return;
    }
    q.left = 3;
  }
  function join(id, guest) {
    const draw = k => hash(place.pieces[0].seed + k, id.length + id.charCodeAt(id.length - 1), 71);
    const at = start(gate.length * (.3 + .7 * draw(1)));
    if (!guest && bench?.spot && !sitting && draw(4) < .5) {
      const [x, z] = bench.spot.point(.45, .05);
      sitting = id;
      on.set(id, people.add({ id, x, z, yaw: bench.spot.yaw, age: 62, sex: '여자', seat: SEAT, col: COLOURS[3] }));
      return;
    }
    const q = people.add({ id, x: at.x, z: at.z, yaw: at.yaw, age: Math.round((guest ? 24 : 30) + 40 * draw(2)), sex: draw(3) < .58 ? '여자' : '남자', speed: .85 + .25 * draw(5), col: guest ? VEST : COLOURS[Math.floor(draw(6) * COLOURS.length)] });
    q.left = 1 + 5 * draw(7);
    on.set(id, q);
  }
  function leave(id) {
    const q = on.get(id);
    on.delete(id);
    if (sitting === id) sitting = null;
    people.remove(q);
  }
  return {
    get count() { return on.size; },
    /** Twice a second */
    tick(t, wet) {
      if (!gate) return;
      const { visitors, guests } = folkCount(place, t, { low, wet });
      const ids = [...Array.from({ length: visitors }, (_, i) => `tp-${place.id}-v${i}`), ...Array.from({ length: guests }, (_, i) => `tp-${place.id}-g${i}`)];
      for (const id of [...on.keys()]) if (!ids.includes(id)) leave(id);
      ids.forEach((id, i) => { if (!on.has(id)) join(id, i >= visitors); });
      for (const q of on.values()) if (!q.way && (q.left -= .5) < 0) onward(q);
    },
    /** Those who can hear the great bell turn to it and bow once */
    listen(x, z) {
      for (const q of on.values()) if (!q.way && !q.seat) { q.yaw = Math.atan2(x - q.x, z - q.z); people.act(q, 'bow', 2.4); }
    },
  };
}
