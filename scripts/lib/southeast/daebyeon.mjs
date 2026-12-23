// World Cup light on the east breakwater of Daebyeon harbour as rebuilt in 2026: a red
// column through a white football, held by gold supports drawn after a trophy. Published:
// raised from 17 to 20 m, trophy design, gold outer supports (supple.kr, localsegye.co.kr);
// round, red, lantern, gallery and tripod supports around a ball (ibiblio.org/lighthouse/
// krbusn.htm); ball 5 m (busan.go.kr). Estimated: curve and twist of the supports, green
// base rings, ball height and pattern, plaza, exact spot. No photograph was seen.
import { createLeveled, lathe, ribbon, surface, addBox, GLOW } from '../leveled-kit.mjs';
import { gallery, lantern, circle } from './light-parts.mjs';

const { cos, sin, PI, min, max } = Math, T = PI * 2;
const RED = 0xab382b, DARK = 0x95301f, WHITE = 0xd6d3cb, STONE = 0xaaa79d, GOLD = 0xb99643, GILT = 0xc29a42, GILT2 = 0xa67f30, MALACHITE = 0x3f7257, STEEL = 0xa9b0b3;
const BALL = 8.2, R = 2.5;

export function daebyeon() {
  const L = createLeveled({ flat: true, emissive: [1, .5, .34], matte: { rough: .5, metal: .04 }, seed: 11 }), { b, d } = L;
  // Round plaza of two steps, paving rings and radial joints.
  lathe(b, 0, 0, [[8.4, -7], [8.4, .22], [7.6, .22], [7.6, .5], [6.9, .5], [6.9, .78], [0, .78]], STONE, { sides: 36 });
  const disc = (k, r0, r1, y, hex, n = 36) => lathe(k, 0, 0, [[r1, y], [r0, y]], hex, { sides: n });
  disc(b, 5.3, 6.3, .795, 0x8f9896); disc(b, 1.2, 3.3, .795, 0xc6beac);
  for (let i = 0; i < 24; i++) { const a = i / 24 * T; ribbon(d, [[3.3 * cos(a), .8, 3.3 * sin(a)], [6.88 * cos(a), .8, 6.88 * sin(a)]], .035, 0x77746c, { across: [-sin(a), 0, cos(a)] }); }
  // Red column, thicker at the foot, seen above and below the ball.
  lathe(b, 0, 0, [[1.75, .78], [1.75, 1.15], [1.3, 1.45], [1.05, 6]], DARK, { sides: 24 });
  lathe(b, 0, 0, [[1.12, BALL + 2.1], [.98, 13.5], [.98, 15.4]], RED, { sides: 24 });
  for (const y of [12.5, 13.8]) lathe(b, 0, 0, [[1.06, y], [1.1, y + .03], [1.1, y + .3], [1.02, y + .33]], WHITE, { sides: 24 });
  // Trophy base: two green rings on a gold drum that carries the supports.
  lathe(b, 0, 0, [[5.75, .78], [5.75, 1.02], [5.35, 1.1]], GILT2, { sides: 36 }); lathe(b, 0, 0, [[5.35, 1.1], [5.2, 1.42]], MALACHITE, { sides: 36 }); lathe(b, 0, 0, [[5.2, 1.42], [5.24, 1.56], [5, 1.6], [3.35, 1.6]], GILT, { sides: 36 }); lathe(b, 0, 0, [[3.35, 1.6], [3.35, .8]], GILT2, { sides: 30 });
  // Ball: smooth sphere, panel seams up close, four gold and red flame marks.
  surface(b, (u, v) => { const a = u * T, p = (v - .5) * PI * .998; return [R * cos(p) * cos(a), BALL + R * sin(p), R * cos(p) * sin(a)]; }, 30, 16, WHITE);
  const on = (n, up, x, y, o) => { // point x, y (metres on the skin) around direction n
    const s = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]], l = Math.hypot(...s), e = s.map(k => k / l);
    const f = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]], r = Math.hypot(x, y) / R, k = r ? sin(r) / r / R : 0;
    const p = n.map((c, m) => c * cos(r) + (e[m] * x + f[m] * y) * k); return [p[0] * (R + o), BALL + p[1] * (R + o), p[2] * (R + o)];
  };
  const patch = (k, n, up, pts, o, hex) => { // fan from the first point, split so it hugs the ball
    const S = 3, mid = pts[0]; for (let i = 1; i + 1 < pts.length; i++) for (let r = 0; r < S; r++) { const g = (q, t) => on(n, up, mid[0] + (q[0] - mid[0]) * t, mid[1] + (q[1] - mid[1]) * t, o), [p, q] = [pts[i], pts[i + 1]], [a, c] = [r / S, (r + 1) / S]; if (r) k.pushQuad(0, g(p, a), g(p, c), g(q, c), g(q, a), hex, n); else k.pushTri(0, g(p, 0), g(p, c), g(q, c), hex, n); } };
  const marks = Array.from({ length: 4 }, (_, i) => { const a = i / 4 * T + PI / 4, p = i % 2 ? -.3 : .32; return [cos(p) * cos(a), sin(p), cos(p) * sin(a)]; });
  for (const n of marks) {
    const spin = (r, a) => [r * cos(a), r * sin(a)];
    for (let i = 0; i < 3; i++) { // three curled arms
      const a = i / 3 * T + PI / 2, arm = (r, t) => [[0, 0], spin(r * .52, a - .62 * t), spin(r * .86, a - .3 * t), spin(r, a + .18 * t), spin(r * .6, a + .3 * t), spin(r * .36, a + .75 * t)];
      patch(b, n, [0, 1, 0], arm(1.62, 1), .06, GOLD); patch(b, n, [0, 1, 0], arm(1.16, .8), .085, RED); patch(d, n, [0, 1, 0], arm(.6, .7), .105, 0x5d6b60);
    }
  }
  { // Seams: edges of the twelve pentagons and the lines between them.
    const g = (1 + Math.sqrt(5)) / 2, V = []; for (const s of [-1, 1]) for (const t of [-1, 1]) V.push([0, s, t * g], [s, t * g, 0], [t * g, 0, s]);
    const m = (p, q, t) => p.map((c, k) => c + (q[k] - c) * t), sk = p => { const l = Math.hypot(...p); return [p[0] / l * (R + .012), BALL + p[1] / l * (R + .012), p[2] / l * (R + .012)]; };
    const seam = (p, q) => { const n = 3, A = Array.from({ length: n + 1 }, (_, i) => sk(m(p, q, i / n))); for (let i = 0; i < n; i++) { const [u, v] = [A[i], A[i + 1]], t = v.map((c, k) => c - u[k]), w = [u[0], u[1] - BALL, u[2]], s = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]], l = Math.hypot(...s); ribbon(d, [u, v], .035, 0x9b9a94, { across: s.map(c => c / l) }); } };
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (i < j && Math.hypot(...V[i].map((c, k) => c - V[j][k])) < 2.1) {
      seam(m(V[i], V[j], 1 / 3), m(V[i], V[j], 2 / 3));
      for (let k = 0; k < 12; k++) if (k !== i && k !== j && Math.hypot(...V[i].map((c, q) => c - V[k][q])) < 2.1 && Math.hypot(...V[j].map((c, q) => c - V[k][q])) < 2.1) { if (k > j) for (const [p, q, r] of [[i, j, k], [j, i, k], [k, i, j]]) seam(m(V[p], V[q], 1 / 3), m(V[p], V[r], 1 / 3)); }
    }
  }
  // Three pairs of gold bands: they rise from the base, turn a little round the tower,
  // open to cradle the ball and close again under the gallery.
  const RR = [4.35, 3.35, 2.75, 2.86, 3.0, 2.72, 2.0, 1.5], YY = [1.6, 3.2, 5.1, 7, 9, 10.9, 12.9, 15.1], M = RR.length - 1;
  const cr = (A, t) => { const k = min(M - 1e-6, t * M), i = k | 0, u = k - i, g = j => A[max(0, min(M, j))], [p, q, r, w] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return .5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - w) * u * u + (3 * q - p - 3 * r + w) * u ** 3); };
  for (let i = 0; i < 6; i++) {
    const a0 = (i >> 1) / 3 * T + PI / 2, sgn = i % 2 ? 1 : -1, N = 18;
    const sec = t => { const r = cr(RR, t), y = cr(YY, t), a = a0 + .95 * t + sgn * (.17 + .16 * sin(t * PI)), w = .4 - .2 * t, h = .42 - .16 * t, c = cos(a), q = sin(a); return { c, q, p: [[r, w], [r + h, w * .55], [r + h, -w * .55], [r, -w]].map(([R0, o]) => [R0 * c - o * q, y, R0 * q + o * c]) }; };
    for (let j = 0; j < N; j++) { const A = sec(j / N), B = sec((j + 1) / N); for (let k = 0; k < 4; k++) { const n = [[A.c * .3 - A.q, 0, A.q * .3 + A.c], [A.c, .1, A.q], [A.c * .3 + A.q, 0, A.q * .3 - A.c], [-A.c, 0, -A.q]][k]; b.pushQuad(0, A.p[k], B.p[k], B.p[(k + 1) % 4], A.p[(k + 1) % 4], k === 1 ? 0xcca54e : k === 3 ? GILT2 : GILT, n); } }
  }
  // Ring that ties the bands together below the gallery.
  lathe(b, 0, 0, [[1.0, 14.85], [1.95, 14.95], [1.95, 15.2], [1.0, 15.3]], GILT, { sides: 24 });
  for (let i = 0; i < 6; i++) { const e = i / 6 * T + .2, x = 6.35 * cos(e), z = 6.35 * sin(e); addBox(b, x - .16, x + .16, .78, 1.0, z - .16, z + .16, 0x4d5356); addBox(b, x - .11, x + .11, 1.0, 1.03, z - .11, z + .11, 0xffd9c4, GLOW); }
  for (const y of [BALL - 2.32, BALL + 2.28]) lathe(b, 0, 0, [[1.05, y - .12], [1.42, y - .12], [1.42, y + .12], [1.05, y + .12]], STEEL, { sides: 20 });
  gallery(L, 16, 1.95, .98, RED, WHITE);
  const top = lantern(L, 16.24, .86, RED, 0xff8f78, DARK);
  // Door with frame, handle, ladder of rungs on the back of the upper column.
  const P = (r, w, y, a = -PI / 2) => [r * cos(a) - w * sin(a), y, r * sin(a) + w * cos(a)];
  const plate = (k, r, w0, w1, y0, y1, hex) => k.pushQuad(0, P(r, w0, y0), P(r, w0, y1), P(r, w1, y1), P(r, w1, y0), hex, [0, 0, -1]);
  plate(b, 1.3, -.52, .52, 1.15, 3.15, WHITE); plate(b, 1.32, -.42, .42, 1.15, 3.02, 0x5a6166); plate(d, 1.35, .22, .3, 2, 2.2, 0xc8cac9);
  for (let i = 0; i < 10; i++) ribbon(d, [P(1.2, -.24, 12.1 + i * .32), P(1.2, .24, 12.1 + i * .32)], .035, WHITE); for (const w of [-.25, .25]) ribbon(b, [P(1.2, w, 11.9), P(1.12, w, 15.3)], .05, WHITE, { across: [1, 0, 0] });
  // Rail on the edge of the plaza, open on the landward (north-east) side.
  const N = 30, gap = i => { const a = (i + .5) / N * T; return Math.abs(Math.atan2(sin(a + PI / 4), cos(a + PI / 4))) < .5; }, edge = circle(8.15, .22, N);
  for (let i = 0; i < N; i++) if (!gap(i)) { for (const h of [.4, .75, 1.1]) ribbon(h > 1 ? b : d, [edge[i], edge[i + 1]].map(p => [p[0], .22 + h, p[2]]), h > 1 ? .1 : .05, WHITE); for (const p of gap(i + 1) ? [edge[i], edge[i + 1]] : [edge[i]]) { const l = Math.hypot(p[0], p[2]); ribbon(b, [p, [p[0], 1.36, p[2]]], .09, WHITE, { across: [-p[2] / l, 0, p[0] / l] }); } }
  // Low stone with a blank plate about the four wins of 2002.
  addBox(b, 3.4, 5, .78, 1.75, -6.1, -5.6, 0x77756f); b.pushQuad(0, [3.55, .95, -5.58], [4.85, .95, -5.58], [4.85, 1.62, -5.58], [3.55, 1.62, -5.58], 0xb9b2a2, [0, 0, 1]);
  return { L, top };
}
