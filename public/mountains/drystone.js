// Dry stone on the summits: the altars of Taebaeksan and the three towers of Birobong on Chiaksan.
// Facts: Cheonwangdan, the middle altar of Taebaeksan: an oval wall 7.36 m wide from left to right, 8.26 m from front to back, 27.5 m round and 2.4 m
//     high, natural stones, inside it a stele with the words 한배검 on the altar (한국민족문화대백과사전 E0058932; dh.aks.ac.kr 태백산 천제단). Janggundan to the
//     north: a square altar in a wall, on it natural stones that stand like steles. Both stand on their footprints in the building map of the game.
//   Chiaksan: three round stone towers in a row, from the south 용왕탑, 산신탑, 칠성탑, piled by one man from the 1960s (Korea National Park Service, 치악산 경관자원).
// ESTIMATES: thickness of the walls, their entrances and steps, size of the inner altars and steles, everything about the size and form of the towers.
import { hash, tint, mix } from '../nature/kit.js';
import { plate } from '../nature/hill-tops.js';
const { sin, cos, PI, max, min, round, hypot } = Math, T2 = 2 * PI, INK = [.12, .12, .11];
const face = (o, a, b, c, d, col, to) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2]; return n >= 0 ? o.quad(a, b, c, d, col) : o.quad(d, c, b, a, col); };
/** Wall of unhewn stones along at(t) -> [x, z] from t0 to t1 (steps n), foot(t) and top(t) its heights, thick: metres inwards. Every stone has its own size, tone and bulge */
export function* wall(o, at, t0, t1, n, rows, foot, top, thick, tones, seed) {
  const T = (i, r) => t0 + (t1 - t0) * min(1, max(0, (i + (r & 1 ? .5 : 0) + (hash(i, r, seed) - .5) * .62) / n));
  const inner = (t, q) => { const p = at(t), e = at(t + .01), l = hypot(e[0] - p[0], e[1] - p[1]) || 1; return [p[0] - (e[1] - p[1]) / l * q, p[1] + (e[0] - p[0]) / l * q]; };
  const y = (t, r) => { const a = foot(t), b = top(t); return a + (b - a) * r / rows + (r && r < rows ? .045 * sin(t * 7 + r * 2.3) + .03 * sin(t * 17 + r) : 0); };
  for (let i = 0; i < n; i++) for (const q of [.07, thick - .07]) { // the dark heart of the wall behind the open joints
    const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n, A = inner(a, q), B = inner(b, q), m = inner(a, q > .1 ? thick + 1 : -1); face(o, [A[0], foot(a), A[1]], [B[0], foot(b), B[1]], [B[0], top(b), B[1]], [A[0], top(a), A[1]], tint(tones[1], .38), [m[0] - A[0], 0, m[1] - A[1]]);
  }
  for (let r = 0; r < rows; r++) {
    yield; for (let i = r & 1 ? -1 : 0; i < n; i++) {
      const a = T(i, r), b = T(i + 1, r); if (b - a < 1e-4) continue;
      for (const q of [0, thick]) {
        const bulge = q ? thick - .05 * hash(i, r, seed + 3) : .05 * hash(i, r, seed + 4) - .02, A = inner(a, bulge), B = inner(b, bulge), m = inner((a + b) / 2, q ? thick + 1 : -1), c = inner((a + b) / 2, bulge);
        const col = tint(mix(tones[0], tones[1], hash(r, i, seed + (q ? 5 : 6))), .74 + .34 * hash(i, r, seed + 7)), g = .012;
        face(o, [A[0], y(a, r) + g, A[1]], [B[0], y(b, r) + g, B[1]], [B[0], y(b, r + 1) - g, B[1]], [A[0], y(a, r + 1) - g, A[1]], col, [m[0] - c[0], 0, m[1] - c[1]]);
      }
    }
  }
  for (let i = 0; i < n; i++) { // rough coping, no two stones level
    const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + .94) / n, k = () => .06 * hash(i, 1, seed + 8), P = [inner(a, -.03), inner(b, -.03), inner(b, thick + .03), inner(a, thick + .03)], h = max(top(a), top(b)) + k();
    const col = tint(tones[0], .85 + .25 * hash(i, 2, seed)); face(o, ...P.map(p => [p[0], h, p[1]]), col, [0, 1, 0]);
    for (const [p, q] of [[0, 1], [3, 2], [1, 2], [0, 3]]) { const u = P[p], v = P[q], m = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]; face(o, [u[0], h, u[1]], [v[0], h, v[1]], [v[0], h - .16, v[1]], [u[0], h - .16, u[1]], tint(col, .82), [(u[0] + v[0]) / 2 - m[0], 0, (u[1] + v[1]) / 2 - m[1]]); }
  }
  for (const t of [t0, t1]) if (t1 - t0 < T2 - .01) { const p = inner(t, 0), q = inner(t, thick), w = at((t0 + t1) / 2); face(o, [p[0], foot(t), p[1]], [q[0], foot(t), q[1]], [q[0], top(t), q[1]], [p[0], top(t), p[1]], tint(tones[1], .85), [p[0] - w[0], 0, p[1] - w[1]]); } // cheeks of the entrance
}
/** One altar: s { x, z, a, b, h, sign, tones, words } */
export function* altar(s, env, out) {
  const { H } = env, { far, near } = out, ring = [], at = t => [sin(t) * s.a, cos(t) * s.b]; let lo = 1e9, hi = -1e9;
  for (let i = 0; i < 16; i++) { const p = at(i / 16 * T2), h = H(s.x + p[0], s.z + p[1]); ring.push(h); lo = min(lo, h); hi = max(hi, h); } yield;
  const y0 = hi, g = t => H(s.x + at(t)[0], s.z + at(t)[1]) - y0 - .25, gap = .42 / s.a; far.at(s.x, y0, s.z); near.at(s.x, y0, s.z); // the entrance is in the south (+z)
  yield* wall(far, at, gap, T2 - gap, round(27.5 / 7.36 * s.a * 2 / .62), round(s.h / .27), g, () => s.h, .85, s.tones, 11);
  const floor = Array.from({ length: 18 }, (_, i) => at(i / 18 * T2).map(v => v * .8)); far.slab(floor, lo - y0 - .3, .06, tint(s.tones[1], .8), { top: tint(s.tones[0], .92) }); yield;
  for (let i = 0; i < 3; i++) far.box(0, -.35, s.b + .15 + i * .32, 1.05, .62 - i * .17, .36, tint(s.tones[0], .95 - .05 * i)); // steps up to it
  far.box(0, .06, -s.b * .28, s.a * .95, .75, s.a * .7, s.tones[1], { top: tint(s.tones[0], 1.05) }); // the square altar inside
  far.at(s.x, y0 + .81, s.z - s.b * .28); if (s.k === 'cheonwang') {
    plate(far, [[-.24, 0], [.24, 0], [.25, .82], [.12, .98], [-.1, .97], [-.24, .84]], .17, [.6, .59, .56], .02);
    [...'한배검'].forEach((c, i) => out.text(c, s.x, s.z - s.b * .28 + .1, 0, 1, .1, y0 + 1.5 - i * .24, .2, INK));
  } else for (const [u, h, w] of [[-.55, .95, .3], [0, 1.25, .36], [.5, .8, .28]]) far.box(u, -.05, 0, w, h, .2, tint(s.tones[0], .9 + u * .1), { taper: .55 });
  out.solid(s.x, s.z - s.b * .28, .8, y0 + 1.6);
  for (let i = 0; i < 26; i++) { const t = gap * 1.6 + (T2 - 3.2 * gap) * i / 25, p = at(t); out.solid(s.x + p[0] * .9, s.z + p[1] * .9, .42, y0 + s.h); }
  const X = s.x + s.a + .9, Z = s.z + s.b * .7, y = H(X, Z); near.at(X, y, Z).box(0, -.2, 0, .5, .85, .1, [.5, .5, .48], { top: [.62, .61, .58] }); out.text(s.sign, X, Z + .056, 0, 1, .2, y + .32, .17, [.95, .94, .9]);
}
/** The three towers of Chiaksan in a row from south to north: s { x, z, tones } */
export const TOWERS = [['용왕탑', 0], ['산신탑', 1], ['칠성탑', 2]];
export function* tower(s, env, out) {
  const { H } = env, { far, near } = out, h = [3.6, 4.4, 3.8][s.n], r0 = 1.35, y0 = min(...[0, 1, 2, 3].map(i => H(s.x + sin(i * PI / 2) * r0, s.z + cos(i * PI / 2) * r0))) - .15, seed = 41 + s.n * 9;
  const R = t => r0 * (1 - .52 * t ** 1.4), rows = round(h / .3); far.at(s.x, y0, s.z); near.at(s.x, y0, s.z);
  far.bar([0, 0, 0], [0, h * .5, 0], R(0) * .95, R(.5) * .95, 14, tint(s.tones[1], .38)).bar([0, h * .5, 0], [0, h, 0], R(.5) * .95, R(1) * .93, 14, tint(s.tones[1], .38)); // the dark heart behind the open joints
  for (let r = 0; r < rows; r++) {
    yield; const a0 = r / rows, a1 = (r + 1) / rows, n = max(7, round(T2 * R(a0) / .52));
    for (let i = 0; i < n; i++) {
      const t0 = (i + (r & 1) * .5 + .6 * (hash(i, r, seed) - .5)) / n * T2, t1 = (i + 1 + (r & 1) * .5 + .6 * (hash((i + 1) % n, r, seed) - .5)) / n * T2, b = 1 + .05 * hash(i, r, seed + 1), p = (t, q, y) => [sin(t) * q * b, y + (y > .1 && y < h - .1 ? .04 * sin(t * 5 + y * 7) : 0), cos(t) * q * b];
      const col = tint(mix(s.tones[0], s.tones[1], hash(r, i, seed)), .72 + .36 * hash(i, r, seed + 2)); far.quad(p(t0 + .015, R(a0), a0 * h + .01), p(t1 - .015, R(a0), a0 * h + .01), p(t1 - .015, R(a1) + .02, a1 * h - .015), p(t0 + .015, R(a1) + .02, a1 * h - .015), col);
      if (i % 2 === r % 2) near.quad(p(t0, R(a1) + .05, a1 * h - .02), p(t1, R(a1) + .05, a1 * h - .02), p(t1, R(a1) - .12, a1 * h), p(t0, R(a1) - .12, a1 * h), tint(col, 1.1)); // ledges
    }
  }
  const top = Array.from({ length: 9 }, (_, i) => [sin(i / 9 * T2) * R(1), cos(i / 9 * T2) * R(1)]); far.slab(top, h - .02, h + .1, s.tones[1], { top: s.tones[0] });
  for (const [y, q, k] of [[.1, .38, .34], [.42, .26, .3], [.7, .15, .3]]) far.rock(0, h + y, 0, q, k * .6, q, tint(s.tones[0], .95 + y * .1), { seed, rough: .25, sunk: .1, sides: 7, rows: 2 });
  const [name] = TOWERS[s.n], z = s.z + 1.75, y = H(s.x, z); near.at(s.x, y, z).box(0, -.15, 0, .55, .5, .14, [.52, .51, .48], { taper: .9 }); out.text(name, s.x, z + .076, 0, 1, .2, y + .12, .15, INK);
  out.solid(s.x, s.z, r0 * .85, y0 + h);
}
