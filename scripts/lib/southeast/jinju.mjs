// Jinju Hyanggyo, Okbong-dong, climbing a steep hillside. Published (encykorea.aks.ac.kr
// E0054928 and the heritage wiki): from front to back the gate pavilion Punghwaru, two
// dormitories of five bays, the lecture hall Myeongnyundang of seven bays, the inner gate,
// two side shrines of five bays and the shrine hall of six kan. Position, turn and size of
// the shrine hall, lecture hall and front gate: OpenStreetMap (ODbL). Estimated: that the
// six kan are three by two bays, the places of the dormitories, side shrines and inner
// gate (not mapped), hipped gable of the lecture hall, heights, colours, walls, stairs.
import { createLeveled } from '../leveled-kit.mjs';
import { boxPts } from './hanok.mjs';
import { groundOf, put, shrine, side, hall, dorm, gate, pavilion, courtWalls, lampStone, flight } from './school.mjs';

const ground = groundOf([-36, -26, -16, -6, 4, 14, 24, 34, 44], [-44, -34, -24, -14, -4, 6, 16, 26, 36, 46],
  [[6.6, 10.3, 12.8, 14.5, 15.5, 16.9, 18.1, 18.7, 18.7], [4.6, 7.9, 9.9, 10.9, 11.4, 12.5, 13.6, 14.2, 14.6], [2.4, 5.3, 6.7, 7.2, 7.3, 8.2, 9.3, 10, 10.8], [.3, 2.9, 4, 4.2, 4, 4.5, 5.5, 6.6, 7.7], [-2.2, -.2, 1, 1.4, 1.1, 1.4, 2.4, 3.7, 4.8], [-5, -3.6, -2.3, -1.5, -1.5, -1, -.1, 1.1, 1.9], [-7.7, -6.4, -5, -4.1, -3.6, -3, -2.3, -1.4, -.7], [-10.2, -8.9, -7.6, -6.5, -5.8, -5.2, -4.6, -4.1, -3.6], [-12.7, -11.4, -10.1, -9.1, -8.4, -7.8, -7.4, -7.3, -7.2], [-14.8, -13.6, -12.5, -11.6, -11, -10.7, -10.5, -10.5, -10.5]]);
const Q = Math.PI / 2, A = -.76, S = -.671, TOP = { x: 7.95, z: -21.3, ry: A }, LOW = { x: 2, z: 11.25, ry: S };
const rel = (f, a, t) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return { x: f.x + a * c + t * s, z: f.z - a * s + t * c }; };
const H = {
  shrine: { ...TOP, X: 8.5, Z: 6.25, up: .9, h: 10 },
  muW: { ...rel(TOP, -8.3, 11.4), X: 4.9, Z: 2.3, ry: A + Q, up: .8, h: 4.8 }, muE: { ...rel(TOP, 8.3, 11.4), X: 4.9, Z: 2.3, ry: A - Q, up: .8, h: 4.8 },
  gate: { ...rel(TOP, 0, 18.2), X: 4.4, Z: 2.1, ry: A, up: .5 },
  hall: { ...LOW, X: 10.85, Z: 4.7, up: .9, h: 8 },
  dormW: { ...rel(LOW, -8.6, 10.9), X: 5.2, Z: 2.8, ry: S + Q, up: .7, h: 5 }, dormE: { ...rel(LOW, 8.6, 10.9), X: 5.2, Z: 2.8, ry: S - Q, up: .7, h: 5 },
  tower: { ...rel(LOW, .4, 19.6), X: 5.1, Z: 3.6, ry: S, up: .7 },
};
for (const h of Object.values(H)) h.y = +(ground(h.x, h.z) + h.up).toFixed(2);
const P = (f, a, t) => { const p = rel(f, a, t); return [p.x, p.z]; };
const wall = (f, ...pts) => pts.slice(1).map((q, i) => [...P(f, ...pts[i]), ...P(f, ...q)]);
const WALLS = [...wall(TOP, [-4.4, 18.2], [-11.4, 17.6], [-11.4, -7.2], [11.4, -7.2], [11.4, 17.6], [4.4, 18.2]), ...wall(LOW, [-4.4, 19.6], [-12, 19], [-12, 1]), ...wall(LOW, [5.2, 19.6], [12, 19], [12, 1])];

export function jinju() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 6 }), down = -4.2;
  put(L, H.shrine, L => shrine(L, { ...H.shrine, down, rise: 3.3, base: 1.7 }));
  for (const k of ['muW', 'muE']) put(L, H[k], L => side(L, { ...H[k], bays: 5, down }));
  put(L, H.gate, L => gate(L, { ...H.gate, bays: 3, doors: [0, 1, 2], down, stair: 1.6 }));
  put(L, H.hall, L => hall(L, { ...H.hall, bays: 7, rooms: 2, kind: 'paljak', down, rise: 2.9 }));
  for (const k of ['dormW', 'dormE']) put(L, H[k], L => dorm(L, { ...H[k], bays: 5, down }));
  put(L, H.tower, L => pavilion(L, { ...H.tower, down, low: 2.4, storey: 2.3, rise: 2.2 }));
  courtWalls(L, WALLS, ground);
  // Long stairs: past the lecture hall up to the inner gate, and inside both courts.
  flight(L, ground, P(TOP, 0, 27.5), P(TOP, 0, 21), 2.4, 12);
  flight(L, ground, P(TOP, 0, 15.8), P(TOP, 0, 9), 2.2, 11);
  flight(L, ground, P(LOW, .4, 15.4), P(LOW, .4, 6.6), 2.4, 10);
  const p = P(TOP, 3, 10); lampStone(L, p[0], ground(...p), p[1]);
  const box = (h, x0, x1, i, a) => ({ pts: boxPts(h, x0, x1, -h.Z + i, h.Z - i), h: +(h.y + a).toFixed(1) });
  const coll = Object.values(H).filter(h => h.h).map(h => box(h, -h.X + 1.1, h.X - 1.1, 1, h.h)).concat([box(H.gate, -4, -1.4, .8, 4), box(H.gate, 1.4, 4, .8, 4), box(H.tower, -3.8, -1.3, 1.2, 7), box(H.tower, 1.3, 3.8, 1.2, 7)],
    WALLS.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), n = [-(d - b) / l * .3, (c - a) / l * .3]; return { pts: [[a + n[0], b + n[1]], [c + n[0], d + n[1]], [c - n[0], d - n[1]], [a - n[0], b - n[1]]].map(p => p.map(v => +v.toFixed(2))), h: +(Math.max(ground(a, b), ground(c, d)) + 1.8).toFixed(1) }; }));
  return { L, coll, H, ground, extent: [-36, 44, -44, 44] };
}
