// The columns of Mudeungsan, Natural Monument 465: Ipseokdae, some thirty free standing columns with five or six sides, 1 to 2 m wide and 10 to 15 m high, in a
//   half moon about 40 m long from east to west; Seoseokdae, a folding screen of columns that touch each other (Korea National Park Service, leaflets of the
//   park; National Heritage: 5 to 8 sides, 6 to 7 m round). Places: Korea Tourism Organization, geopark entries read on ktriptips.com; the two lie 394 m
//   apart there as well as in the coordinates.
// ESTIMATES: the place, lean, height and break of every single column, the way each group faces (down the slope), the length of the screen (48 m).
import { hash, tint, mix } from '../nature/kit.js';
const { sin, cos, PI, min, round } = Math, T2 = 2 * PI, LICHEN = [.52, .55, .45];
export const GROUPS = [
  { k: 'ipseok', lat: 35.1171978, lon: 127.0025999, n: 32, len: 40, bow: 7, h: [10, 15], w: [1.1, 1.9], loose: .5 },
  { k: 'seoseok', lat: 35.1207379, lon: 127.0028962, n: 44, len: 48, bow: 2.5, h: [8, 13], w: [1.1, 1.5], loose: .06 },
];
/** Places of the columns of a group in its own frame: u along the row, v outwards. [{ u, v, r, h, sides, lean }] */
export function columns(g, seed) {
  return Array.from({ length: g.n }, (_, i) => {
    const t = (i + .5) / g.n * 2 - 1, q = k => hash(seed, i, k), row = i % 3 === 1 ? 1 : 0;
    return { u: t * g.len / 2, v: g.bow * (1 - t * t) - row * (1.3 + g.loose) + (q(1) - .5) * g.loose, r: (g.w[0] + (g.w[1] - g.w[0]) * q(2)) / 2 * 1.08, h: (g.h[0] + (g.h[1] - g.h[0]) * q(3)) * (1 - .38 * t * t), sides: 5 + round(q(4) * 1.6), lean: (q(5) - .5) * g.loose * .16, turn: q(6) * T2 };
  });
}
/** s { x, z, g, part, tones }: a third of the group, so that each stays a small step of work */
export function* build(s, env, out) {
  const { H } = env, { far, near } = out; let yaw = 0, best = -1e9;
  for (let i = 0; i < 16; i++) { const a = i / 16 * T2, d = H(s.gx, s.gz) - H(s.gx + sin(a) * 22, s.gz + cos(a) * 22); if (d > best) { best = d; yaw = a; } }
  const at = (u, v) => [s.gx + cos(yaw) * u + sin(yaw) * v, s.gz - sin(yaw) * u + cos(yaw) * v], all = columns(s.g, 77);
  for (let i = s.part; i < all.length; i += 3) {
    yield; const c = all[i], [x, z] = at(c.u, c.v), y = min(H(x, z), H(x + c.r, z), H(x - c.r, z), H(x, z + c.r), H(x, z - c.r)) - .4, tone = tint(mix(s.tones[0], s.tones[1], hash(i, 3, 5)), .82 + .3 * hash(i, 4, 5));
    if (!env.free(x, z, c.r * .6)) continue;
    const P = (j, t) => { const a = c.turn + j / c.sides * T2, r = c.r * (1 - .1 * t) * (.92 + .16 * hash(i, j % c.sides, 6)); return [sin(a) * r + c.lean * c.h * t, c.h * t, cos(a) * r]; }, cut = [0, .22 + .1 * hash(i, 7, 1), .55 + .12 * hash(i, 8, 1), 1];
    far.at(x, y, z);
    for (let k = 0; k < 3; k++) for (let j = 0; j < c.sides; j++) far.quad(P(j, cut[k]), P(j + 1, cut[k]), P(j + 1, cut[k + 1] - .008), P(j, cut[k + 1] - .008), tint(tone, .86 + .2 * hash(i * 7 + k, j, 2) - (k ? 0 : .08))); // joints across the column
    const m = [c.lean * c.h, c.h * (1.01 + .02 * hash(i, 9, 1)), 0]; for (let j = 0; j < c.sides; j++) far.tri(m, P(j, 1), P(j + 1, 1), tint(tone, 1.12));
    near.at(x, y, z); for (let k = 0; k < 4; k++) { const j = k % c.sides, t = .2 + .7 * hash(i, k, 11), a = P(j, t), b = P(j + 1, t), e = .25 + .4 * hash(i, k, 12), mid = q => [a[0] + (b[0] - a[0]) * q, a[1], a[2] + (b[2] - a[2]) * q], n = [mid(.5)[0] - c.lean * c.h * t, 0, mid(.5)[2]], l = Math.hypot(n[0], n[2]) || 1, o = p => [p[0] + n[0] / l * .015, p[1], p[2] + n[2] / l * .015], [p, q] = [o(mid(.5 - e / 2)), o(mid(.5 + e / 2))]; near.quad(p, q, [q[0], q[1] + e * .8, q[2]], [p[0], p[1] + e, p[2]], mix(LICHEN, tone, .35)); }
    if (hash(i, 13, 1) < .5) { const a = hash(i, 14, 1) * T2, d = c.r + .8, [bx, bz] = [x + sin(a) * d, z + cos(a) * d]; far.at(bx, H(bx, bz), bz, a).box(0, -.25, 0, c.r * 1.1, .8, c.r * .9, tint(tone, .9), { taper: .85 }); } // fallen drums
    out.solid(x, z, c.r * .8, y + c.h);
  }
}
