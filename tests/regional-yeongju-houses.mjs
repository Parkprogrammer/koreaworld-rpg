// Seonbichon, Sosuseowon, the Sosu Museum and Museom village: the lecture hall stands on its mapped outline and not on the education hall,
//   every plot has the roof the guide map gives it, collision fits the models, no house stands in another, and the museum court is level
//   (node tests/regional-yeongju-houses.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { box } from '../scripts/lib/yeongju-houses.mjs';
import * as village from '../scripts/lib/r4-north/seonbichon-outer.mjs';
import * as academy from '../scripts/lib/r4-north/sosu-yard.mjs';
import * as museum from '../scripts/lib/r4-north/sosu-museum.mjs';
import * as museom from '../scripts/lib/r4-north/museom-houses.mjs';
import { COURT, level, near, paint } from '../public/nature/sosu-ground.js';

const rd = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'));
const { origin: O } = rd('chunks/manifest.json'), heroes = rd('data/world-static.json').heroLandmarks, metas = rd('data/landmarks-meta.json').meta, en = rd('i18n/en.json');
const world = h => [(h.lon - O.lon) * O.kx, (O.lat - h.lat) * O.kz], inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
let walls = 0;
for (const [id, m] of Object.entries({ 'yeongju-seonbichon-outer': village, 'yeongju-sosuseowon-yard': academy, 'yeongju-sosu-museum': museum, 'folk-yeongju-museom-houses': museom })) {
  const hero = heroes.find(h => h.id === id), meta = metas.find(x => x.id === id), s = JSON.parse(JSON.stringify(m.solids())), [x, z] = world(hero);
  assert.ok(Math.hypot(x - m.S.X, z - m.S.Z) < .2, `${id} is off its place`); assert.ok(en[hero.name], hero.name);
  assert.deepEqual(meta.coll, s.coll); assert.deepEqual(meta.plat ?? [], s.plat); walls += s.coll.length;
  const edge = hero.exclusionPoly.map(([lat, lon]) => { const p = world({ lat, lon }); return [p[0] - x, p[1] - z]; });
  assert.ok(s.coll.every(c => c.pts.every(p => Math.hypot(...p) < meta.r)));
  // the plan of every plot lies inside the edge, so that no map box stays inside a model
  const plans = m === village ? Object.values(m.PLOT) : m === museom ? [...m.COURTS, ...m.TILED, ...m.STRAW] : m === academy ? Object.values(m.HALL) : [];
  for (const p of plans) { const b = box(p); assert.ok(inside(edge, b.x - m.S.ox, b.z - m.S.oz), `${id}: ${b.x.toFixed()}, ${b.z.toFixed()} outside the edge`); }
}
// The lecture hall: on the outline south of the long house, 80 m from where it stood in the education hall.
{ const h = heroes.find(q => q.id === 'yeongju-sosuseowon'), [x, z] = world(h), X = x - academy.S.X + academy.S.ox, Z = z - academy.S.Z + academy.S.oz;
  assert.ok(Math.hypot(X - academy.LECTURE.x, Z - academy.LECTURE.z) < .2); const long = box(academy.HALL.jikbang), gate = box(academy.HALL.gate); assert.ok(Z > long.z + 8 && Z < gate.z - 8, 'between the long house and the gate');
  assert.ok(!academy.SCHOOL.some(p => { const b = box(p); return Math.hypot(X - b.x, Z - b.z) < 40; })); assert.ok(Math.abs(metas.find(q => q.id === h.id).ry - Math.PI / 2) < .01, 'long side north to south'); }
// Market houses keep clear of each other and of the village plots.
const boxes = [...village.MARKET.map(m => m[0]), village.JUKGYERU, ...Object.values(village.PLOT).map(box)], corner = (b, k = .8) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [b.x + b.ux * s * b.a * k - b.uz * t * b.b * k, b.z + b.uz * s * b.a * k + b.ux * t * b.b * k]);
const wings = new Set(['4,5', '10,11']); // the two wings of one house
boxes.forEach((a, i) => boxes.forEach((b, j) => { if (j <= i || wings.has(`${i},${j}`) || i > 15) return; const A = corner(a), B = corner(b); assert.ok(!A.some(p => inside(B, ...p)) && !B.some(p => inside(A, ...p)), `houses ${i} and ${j}`); }));
assert.ok(village.STRAW.every(k => village.PLOT[k]) && !['sangjin', 'haeudang', 'seungunjeong', 'jeongsa', 'manjukjae'].some(k => village.STRAW.includes(k)));
// The museum court is level, its banks join the old ground, and only its own tile changes.
for (let i = -1; i <= 1; i += .25) for (let j = -1; j <= 1; j += .25) assert.equal(level(COURT.x + i * COURT.a, COURT.z + j * COURT.b, 240), COURT.y);
assert.equal(level(COURT.x + 60, COURT.z, 240), 240); assert.ok(near(141, 71) && !near(140, 71));
{ const n = 101, H = new Float32Array(n * n).fill(240); paint(141000, 71000, n, 10, H); assert.ok(H.some(v => v === Math.fround(COURT.y))); for (let i = 0; i < n; i++) for (const q of [i, i * n, i * n + n - 1, (n - 1) * n + i]) assert.equal(H[q], 240, 'the seam of the tile stays'); }
console.log(`yeongju houses OK: ${walls} walls, ${boxes.length} plots of Seonbichon, lecture hall in its place`);
