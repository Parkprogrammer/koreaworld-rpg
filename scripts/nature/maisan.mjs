// The bare rock of Maisan in Jinan (Ammaibong 687 m, Sutmaibong 681 m) -> public/data/nature/maisan.json, drawn by public/nature/rock-domes.js.
//   The surface comes from public/nature/maisan-ground.js, which also shapes the terrain under it. Added here: low steps of the nearly level gravel beds,
//   sheets of rock that have come off, and the round hollows (tafoni) of the south faces. Sources: see maisan-ground.js. Hollows, beds and pines are ESTIMATED.
// Run: node scripts/nature/maisan.mjs [--check]
import fs from 'node:fs';
import { skin, levels, hull } from './skin.mjs';
import { hash } from '../../public/nature/kit.js';
import { MA, rock, soil, tree, foot, paint } from '../../public/nature/maisan-ground.js';
const { hypot, max, min, abs, floor, round, PI, sin, cos } = Math;
const sm = t => t * t * (3 - 2 * t), vn = (x, y, z, s) => { const i = floor(x), j = floor(y), k = floor(z), a = sm(x - i), b = sm(y - j), c = sm(z - k), h = (p, q, r) => hash(i + p, (j + q) * 7919 + k + r, s), m = (p, q, t) => p + (q - p) * t; return m(m(m(h(0, 0, 0), h(1, 0, 0), a), m(h(0, 1, 0), h(1, 1, 0), a), b), m(m(h(0, 0, 1), h(1, 0, 1), a), m(h(0, 1, 1), h(1, 1, 1), a), b), c); };
const GROUPS = [
  { k: 'ammaibong', box: [-322, -296, 144, 196, 696], o: [-90, 560, -60], step: 3.2, fine: 7800, far: 2400, pines: 36, holes: 150 },
  { k: 'sutmaibong', box: [140, -250, 398, 10, 692], o: [265, 580, -120], step: 2.6, fine: 5400, far: 1700, pines: 22, holes: 60 },
];
// the ground of the game on its 10 m points; beside the peaks it is taken for level with their foot, which is all that counts here
const N = 141, CELL = 10, X0 = floor((MA.x - 700) / 10) * 10, Z0 = floor((MA.z - 700) / 10) * 10, G = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = foot(X0 + i * CELL - MA.x, Z0 + j * CELL - MA.z)[1];
paint(X0, Z0, N, CELL, G, new Uint8Array(N * N));
const H = (x, z) => { const u = (x + MA.x - X0) / CELL, v = (z + MA.z - Z0) / CELL, i = floor(u), j = floor(v), a = u - i, b = v - j; return (G[j * N + i] * (1 - a) + G[j * N + i + 1] * a) * (1 - b) + (G[(j + 1) * N + i] * (1 - a) + G[(j + 1) * N + i + 1] * a) * b; };

const out = [];
for (const g of GROUPS) {
  const memo = new Map(), column = (x, z) => { const k = x + ',' + z; let c = memo.get(k); if (!c) { // height of the smooth surface and how steep it is
    const y = rock(x, z); if (y < 0) c = [0, ...foot(x, z)]; else { const e = 1.5, q = (a, b) => { const r = rock(a, b); return r < 0 ? foot(a, b)[1] : r; }; c = [y, 1 / hypot(1, (q(x + e, z) - q(x - e, z)) / 3, (q(x, z + e) - q(x, z - e)) / 3), soil(x, z)]; } if (memo.size > 4e5) memo.clear(); memo.set(k, c); } return c; };
  const smooth = (x, y, z, low = 1) => { const [s, c, t] = column(x, z); return s ? (y - s + 3.4 * t * low) * max(.3, c) : max(.2, c) + max(0, y - t) * .3; };
  const holes = []; for (let q = 0; q < 9000 && holes.length < g.holes; q++) { // on steep faces that look between south-east and west, in loose rows
    const x = g.box[0] + (g.box[2] - g.box[0]) * hash(q, 1, 61), z = g.box[1] + (g.box[3] - g.box[1]) * hash(q, 2, 61), s = rock(x, z); if (s < 0 || soil(x, z) > .05 || s < foot(x, z)[1] + 14) continue;
    const a = rock(x + 3, z) - rock(x - 3, z), b = rock(x, z + 3) - rock(x, z - 3), l = hypot(a, b); if (l < 5.5 || -b / l < .25 && !(a > 0 && -b / l > -.1) || vn(x / 45, s / 28, z / 45, 62) < .47) continue;
    const y = s + (round(s / 13) * 13 - s) * .7, r = 1.6 + 5.2 * hash(q, 3, 61) ** 1.9; if (holes.some(h => hypot(h.x - x, h.y - y, h.z - z) < (h.r + r) * 1.5)) continue;
    holes.push({ x, y, z, r, u: -b / l, v: a / l, w: 1.3 + 1.1 * hash(q, 4, 61), h: .62 + .25 * hash(q, 5, 61) }); }
  const field = (x, y, z, low = 1) => {
    let f = smooth(x, y, z, low); if (abs(f) > 14) return f;
    const q = vn(x / 31, y / 24, z / 31, 1) + .35 * vn(x / 12, y / 9, z / 12, 2), sh = t => max(0, min(1, (q - t) * 11));
    f += 1.5 * sh(.55) + 1.4 * sh(.85) + (vn(x / 60, y / 5.5, z / 60, 7) - .5) * 1.5 + (vn(x / 15, y / 15, z / 15, 3) - .5) * 1.7 + (vn(x / 5.5, y / 5.5, z / 5.5, 4) - .5) * .8;
    for (const h of holes) { const dy = (y - h.y) / (h.r * h.h); if (abs(dy) > 1.6) continue; const dx = x - h.x, dz = z - h.z, t = (dx * h.u + dz * h.v) / (h.r * h.w), n = (dx * h.v - dz * h.u) / h.r, d = hypot(t, dy, n); if (d < 1.6) f = max(f, (1 - d) * h.r * .75); }
    return f;
  };
  const { V, I } = skin(field, g.box, g.step, H, (x, z) => rock(x, z) > 0), n = V.length, { N: M, A, lod } = levels({ V, I }, field, g.o, g.step, g.k), fine = lod(g.fine);
  // from afar: closed over the woods, which the picture paints green there, and deep down, because the ground of distant tiles lies up to 90 m lower
  const wide = (x, y, z) => field(x, y, z, .25), S2 = skin(wide, g.box, 5, H, (x, z) => rock(x, z) > 0, 110), far = levels(S2, wide, g.o, 5, g.k, tree).lod(g.far);
  const pines = []; for (let q = 0; q < 9000 && pines.length < g.pines; q++) { const i = floor(hash(q, 5, 11) * n), [x, y, z] = V[i], h = y - H(x, z); if (M[i * 3 + 1] < .5 || h < 1.5 || A[i * 4 + 3] > .93 + .05 * hash(q, 2) || pines.some(p => hypot(p[0] - x, p[1] - y, p[2] - z) < 5 + 9 * hash(q, 3))) continue; pines.push([x, y - .7, z, 2.6 + 4.4 * hash(q, 7) ** 2]); }
  // what stops a walker and carries whoever lands on it: every few metres of height the rock as strips 36 m wide, each a convex outline
  const solid = [], S = 6, top = max(...V.map(v => v[1])); for (let y = floor(top - 2); y > g.box[4] - 330; y -= y > top - 14 ? 4 : 11) for (let a = g.box[0]; a < g.box[2]; a += 36) {
    const runs = []; let run = null; for (let z = g.box[1]; z <= g.box[3]; z += S) { let q = []; for (let x = a; x <= a + 36; x += S) if (rock(x, z) > y + 1.2) q.push(x); if (q.length) { run ||= runs[runs.push([]) - 1]; run.push([q[0], z], [q.at(-1), z]); } else run = null; }
    for (const r of runs) { const L = hull(r); if (L.length > 2) solid.push([y, L.map(([x, z]) => [round((x + MA.x) * 10) / 10, round((z + MA.z) * 10) / 10]).flat()]); } }
  const w = ([x, y, z]) => [x + MA.x, y, z + MA.z];
  out.push({ k: g.k, o: w(g.o), r: round(max(...V.map(v => hypot(v[0] - g.o[0], v[2] - g.o[2])))), fine, far, pines: pines.map(p => [...w(p), p[3]].map(v => +v.toFixed(1))), solid });
  console.log(g.k, 'grid faces', I.length / 3, 'pines', pines.length, 'hollows', holes.length, 'solids', solid.length, 'top', top.toFixed(1));
}
const text = JSON.stringify({ source: 'Outlines, summits and stairs: OpenStreetMap contributors (ODbL 1.0) through Overture Maps. Heights between foot and summit, hollows and pines are estimates', note: 'as rock-domes.json', groups: out });
const file = 'public/data/nature/maisan.json';
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('maisan.json is stale: run node scripts/nature/maisan.mjs'); process.exit(1); } } else fs.writeFileSync(file, text);
console.log('maisan.json', text.length, 'B;', out.length, 'groups');
