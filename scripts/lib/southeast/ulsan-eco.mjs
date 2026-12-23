// Ecology hall in the wooded middle of Ulsan Grand Park. From the map (OpenStreetMap,
// ODbL): plan of two shifted wings about 74 m long, position and turn. The park's nature
// exhibition hall is named in public guides, but no drawing of it was found, so
// the whole building above that plan is estimated: planted roof, timber fins, planted
// glasshouse in the lower wing, levels, entrance deck. y = 0 is the ground at the middle.
import { createLeveled, surface, slab, walls, edge, ribbon, windowGrid, tube, GLASS, GLOW } from '../leveled-kit.mjs';

const { cos, sin, PI, abs, min, max } = Math;
const WHITE = 0xd3d1c9, STONE = 0xa49d8e, STONE2 = 0x8f897c, WOOD = 0x93765a, WOOD2 = 0x7f654c, ROOF = 0x85865a, STEEL = 0xc3c8c8, DARK = 0x565c5c;
const C = .8, S = .6, F = (u, y, w) => [u * C - w * S, y, u * S + w * C], P2 = (u, w) => { const [x, , z] = F(u, 0, w); return [x, z]; };
const FA = 1.8, FB = -2.4; // floors of the two wings
const wingA = [[-35.2, -16.5], [-6.6, -16.5], [9.4, -.6], [9.4, 7.7], [-35.2, 7.7]], wingB = [[10.8, -.5], [38.2, -.5], [38.2, 17.5], [10.8, 17.5]];

export function ulsanEco() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .58], matte: { rough: .7, metal: .03 }, seed: 31 }), { b, d } = L;
  const ring = r => r.map(p => P2(...p)), quad = (k, a, q, c, e, hex, n, m = 0) => k.pushQuad(m, F(...a), F(...q), F(...c), F(...e), hex, n && [n[0] * C - n[2] * S, n[1], n[0] * S + n[2] * C]);
  const box = (k, u0, u1, y0, y1, w0, w1, hex, m = 0) => { const r = ring([[u0, w0], [u1, w0], [u1, w1], [u0, w1]]); walls(r, e => e.quad(k, 0, e.len, y0, y1, 0, hex, m)); slab(k, r, y1, hex, { bucket: m }); };
  const under = (k, u0, u1, w0, w1, y, hex) => slab(k, ring([[u0, w0], [u1, w0], [u1, w1], [u0, w1]]), y, hex, { down: true });

  // Upper wing: stone plinth, two floors behind timber fins, roof edge.
  walls(ring(wingA), (e, i) => {
    e.quad(b, 0, e.len, -7, FA, .12, STONE); for (let y = FA - .7; y > -4; y -= .9) e.quad(d, 0, e.len, y - .02, y + .02, .13, 0x7b7468);
    e.bar(b, 0, e.len, FA - .05, FA + .15, 0, .22, WHITE);
    const n = max(2, Math.round(e.len / 3.1)), lit = (c, r) => (c * 5 + r * 3 + i) % 7 === 1;
    if (i === 3) { // front: tall glass at the entrance end, fins along the rest
      windowGrid(L, e, { s0: 13.2, s1: e.len, y0: FA + .15, y1: 9.4, rows: 2, cols: 10, wall: WHITE, glass: 0x55707a, frame: STEEL, lit, mullions: 1, pierW: .2 });
      for (let k = 0; k < 34; k++) { const s = 13.6 + k * (e.len - 14) / 33, q = o => [e.p(s, FA + 3.7, o), e.p(s, 9.3, o)]; b.pushQuad(0, q(.12)[0], q(.12)[1], q(.5)[1], q(.5)[0], k % 2 ? WOOD : WOOD2); ribbon(b, q(.5), .09, 0xa98a6b, { across: [e.dx, 0, e.dz] }); }
      e.bar(b, 13.2, e.len, FA + 3.6, FA + 3.75, 0, .6, WOOD2);
    } else if (i === 2) e.quad(b, 0, e.len, FA, 10.4, 0, WHITE);
    else windowGrid(L, e, { y0: FA + .15, y1: 9.4, rows: 2, cols: n, wall: i === 1 ? WHITE : 0xb9ab95, glass: 0x4f6872, frame: STEEL, spandrel: i ? .28 : .5, pierW: i === 1 ? .16 : .45, mullions: i === 1 ? 1 : 0, lit });
    if (i !== 2) e.quad(b, 0, e.len, 9.4, 10.4, 0, WHITE);
  });
  // Planted roof: a slow wave with a white rim and an eave on every side.
  const back = u => u < -6.6 ? -16.5 : -16.5 + (u + 6.6) * .994, wave = u => 10.7 + 1.5 * sin((u + 36.6) / 47.4 * PI) ** 1.3, rf = (u, v) => { const a = -36.6 + u * 47.4, w0 = back(min(a, 9.4)) - 1.1, w = w0 + (9 - w0) * v; return F(a, wave(a) + .5 * sin(v * PI), w); };
  surface(b, rf, 18, 3, (u, v) => (Math.round(u * 18) + Math.round(v * 3)) % 3 ? ROOF : 0x797b52);
  for (const v of [0, 1]) for (let i = 0; i < 18; i++) { const p = rf(i / 18, v), q = rf((i + 1) / 18, v), n = v ? 1 : -1; b.pushQuad(0, [p[0], p[1] - .6, p[2]], [q[0], q[1] - .6, q[2]], [q[0], q[1] + .08, q[2]], [p[0], p[1] + .08, p[2]], WHITE, [-S * n, 0, C * n]); }
  for (const u of [0, 1]) for (let i = 0; i < 3; i++) { const p = rf(u, i / 3), q = rf(u, (i + 1) / 3); b.pushQuad(0, [p[0], p[1] - .6, p[2]], [q[0], q[1] - .6, q[2]], [q[0], q[1] + .08, q[2]], [p[0], p[1] + .08, p[2]], WHITE, u ? [C, 0, S] : [-C, 0, -S]); }
  for (let i = 0; i < 18; i++) { const p = [i, i + 1].map(k => [0, 1].map(v => rf(k / 18, v))); b.pushQuad(0, ...[p[0][0], p[1][0], p[1][1], p[0][1]].map(q => [q[0], q[1] - .6, q[2]]), 0xb1a28c, [0, -1, 0]); }
  // Narrow top windows close the gap between the walls and the curved roof.
  for (const [w, n] of [[7.7, 1], [-16.5, -1]]) for (let i = 0; i < 16; i++) { const a = -35.2 + 44.6 * i / 16, c = min(n > 0 ? 9.4 : -6.6, a + 44.6 / 16); if (c <= a) continue; const q = [[a, 10.35, w], [c, 10.35, w], [c, wave(c) - .3, w], [a, wave(a) - .3, w]]; quad(b, ...q, i % 4 ? 0x56707a : WHITE, [0, 0, n]); ribbon(n > 0 ? b : d, [F(a, 10.35, w + n * .03), F(a, wave(a) - .3, w + n * .03)], .12, WHITE, { across: [C, 0, S] }); }
  for (let i = 0; i < 6; i++) { const f = t => [-6.6 + 16 * t, -16.5 + 15.9 * t], [a, w] = f(i / 6), [c, v] = f((i + 1) / 6); quad(b, [a, 10.35, w], [c, 10.35, v], [c, wave(c) - .3, v], [a, wave(a) - .3, w], WHITE, [.7, 0, -.7]); }
  // Three long skylights on the planted roof.
  for (const [a, w] of [[-30, -10], [-20.5, -10], [-11, -9]]) { const y = wave(a + 3) + .35; box(b, a, a + 6.4, y, y + .62, w, w + 2.4, WHITE); quad(b, [a + .2, y + .66, w + .2], [a + 6.2, y + .66, w + .2], [a + 6.2, y + .66, w + 2.2], [a + .2, y + .66, w + 2.2], 0x6f8e98, [0, 1, 0]); for (let k = 1; k < 5; k++) quad(d, [a + k * 1.28 - .04, y + .68, w + .2], [a + k * 1.28 + .04, y + .68, w + .2], [a + k * 1.28 + .04, y + .68, w + 2.2], [a + k * 1.28 - .04, y + .68, w + 2.2], WHITE, [0, 1, 0]); }
  // Panels for sunlight, tilted to the south, on the roof near the front.
  for (let k = 0; k < 7; k++) { const a = -31 + k * 4.4, y = wave(a) + .55; quad(b, [a, y + .15, 5.2], [a + 3.6, y + .15, 5.2], [a + 3.6, y + 1.05, 3.4], [a, y + 1.05, 3.4], 0x3c4a5c, [0, 1, .5]); quad(b, [a, y - .4, 3.4], [a + 3.6, y - .4, 3.4], [a + 3.6, y + 1.05, 3.4], [a, y + 1.05, 3.4], 0x8b9092, [0, 0, -1]); for (const t of [.33, .67]) quad(d, [a + 3.6 * t - .03, y + .17, 5.2], [a + 3.6 * t + .03, y + .17, 5.2], [a + 3.6 * t + .03, y + 1.07, 3.4], [a + 3.6 * t - .03, y + 1.07, 3.4], 0x9aa3a8, [0, 1, .5]); }

  // Lower wing: planted glasshouse, low stone wall and a vault of glass between white ribs.
  walls(ring(wingB), e => { e.quad(b, 0, e.len, -9, FB, .12, STONE2); e.quad(b, 0, e.len, FB, FB + 1.1, .06, STONE); e.bar(b, 0, e.len, FB + 1.1, FB + 1.3, 0, .2, WHITE); for (const y of [FB - .5, FB - 1.5, FB - 2.5]) e.quad(d, 0, e.len, y - .02, y + .02, .13, 0x6f695e); });
  const N = 12, M = 11, y0 = FB + 1.3, arc = (k, o = 0) => { const a = PI * k / N, x = -cos(a), y = sin(a); return [8.5 + (9 + o) * Math.sign(x) * abs(x) ** .82, y0 + (9.1 + o) * y ** .82]; }, U = i => 10.8 + 27.4 * i / M;
  const leaf = [0x6f8f7a, 0x7d9c8e, 0x86a5a0, 0x91adb1, 0x9ab4ba, 0x9db7be];
  for (let k = 0; k < N; k++) { const [w0, a] = arc(k), [w1, c] = arc(k + 1), n = [0, w1 - w0, a - c]; for (let i = 0; i < M; i++) quad(b, [U(i), a, w0], [U(i + 1), a, w0], [U(i + 1), c, w1], [U(i), c, w1], leaf[min(k, N - 1 - k)] - ((i * 7 + k * 3) % 4) * 0x030302, [0, w1 - w0, -(c - a)], GLASS); }
  for (let i = 0; i <= M; i++) for (let k = 0; k < N; k++) { const [w0, a] = arc(k, .02), [w1, c] = arc(k + 1, .02), [x0, e] = arc(k, .24), [x1, g] = arc(k + 1, .24), t = .07; quad(b, [U(i) - t, e, x0], [U(i) + t, e, x0], [U(i) + t, g, x1], [U(i) - t, g, x1], WHITE, [0, w1 - w0, -(c - a)]); for (const s of [-1, 1]) quad(s * (i - M / 2) > 0 ? b : d, [U(i) + s * t, a, w0], [U(i) + s * t, e, x0], [U(i) + s * t, g, x1], [U(i) + s * t, c, w1], STEEL, [s, 0, 0]); }
  for (let k = 1; k < N; k++) { const [w, y] = arc(k, .06); ribbon(k % 3 ? d : b, [F(10.8, y, w), F(38.2, y, w)], .1, STEEL, { across: k < 3 || k > N - 3 ? [0, 1, 0] : [-S, 0, C] }); }
  // End walls of the glasshouse with posts, and the ridge vent.
  for (const [u, n] of [[10.82, -1], [38.18, 1]]) for (let k = 0; k < N / 2; k++) { const [a, y] = arc(k), [c, z] = arc(k + 1), [e] = arc(N - k), [g] = arc(N - k - 1); quad(b, [u, y, a], [u, y, e], [u, z, g], [u, z, c], leaf[min(5, k)], [n, 0, 0], GLASS); if (k) ribbon(n > 0 ? b : d, [F(u + n * .05, y, a), F(u + n * .05, y, e)], .1, WHITE); }
  for (let k = 2; k < N - 1; k++) { const [w, y] = arc(k); ribbon(b, [F(38.25, y0, w), F(38.25, y, w)], .1, WHITE, { across: [-S, 0, C] }); }
  { const y = arc(N / 2)[1]; box(b, 12.5, 36.5, y - .1, y + .55, 7.6, 9.4, WHITE); box(b, 12.2, 36.8, y + .55, y + .68, 7.2, 9.8, STEEL); }
  // Low wall lamps along the foot of the glasshouse.
  for (let i = 0; i < 5; i++) { const u = 13.5 + i * 5.6; box(b, u - .16, u + .16, FB + .35, FB + .85, 17.5, 17.72, DARK); quad(b, [u - .11, FB + .4, 17.74], [u + .11, FB + .4, 17.74], [u + .11, FB + .6, 17.74], [u - .11, FB + .6, 17.74], 0xf3dcab, [0, 0, 1], GLOW); }

  // Entrance hall between the wings: tall glass front, deep canopy on slim posts.
  { const e = edge(P2(9.4, 7.72), P2(-3.8, 7.72)), f = (e.p(1, 0, 1)[0] - e.p(1, 0, 0)[0]) * -S > 0 ? 1 : -1, o = v => v * f;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) { const s = .3 + c * 2.1, y = [FA + .15, FA + 2.8, FA + 5.2, 9.4]; e.quad(b, s, s + 2, y[r], y[r + 1] - .08, o(.05), r === 0 && c % 3 === 1 ? 0xf0d8a8 : [0x54717b, 0x5d7c86, 0x66858d][r], r === 0 && c % 3 === 1 ? GLOW : GLASS); }
    e.quad(b, 0, 13.2, FA, 10.4, o(.02), 0xb5b9b6); for (let c = 0; c <= 6; c++) ribbon(b, [e.p(.25 + c * 2.1, FA, o(.14)), e.p(.25 + c * 2.1, 9.4, o(.14))], .1, STEEL, { across: [e.dx, 0, e.dz] }); for (const s of [6.5, 8.6]) for (const k of [-.12, .12]) ribbon(d, [e.p(s - 1.05 + k, FA + .9, o(.17)), e.p(s - 1.05 + k, FA + 1.7, o(.17))], .05, 0xdcdedb, { across: [e.dx, 0, e.dz] }); }
  box(b, -4.4, 10.4, FA + 3.7, FA + 4.05, 7.8, 13.4, WHITE); under(b, -4.4, 10.4, 7.8, 13.4, FA + 3.7, WOOD); for (const u of [-3.6, 2.9, 9.6]) { box(b, u - .13, u + .13, FA - 2, FA + 3.7, 12.6, 12.86, STEEL); } for (const u of [-1, 3, 7]) quad(b, [u, FA + 3.68, 10], [u + .9, FA + 3.68, 10], [u + .9, FA + 3.68, 10.3], [u, FA + 3.68, 10.3], 0xf3dcab, [0, -1, 0], GLOW);
  // Blank name panel on the canopy edge.
  quad(b, [-.5, FA + 4.05, 13.2], [6.5, FA + 4.05, 13.2], [6.5, FA + 4.85, 13.2], [-.5, FA + 4.85, 13.2], 0x6f7a55, [0, 0, 1]);
  // Entrance deck with stairs and a ramp down the slope, rails along its edge.
  box(b, -12, 10.4, -7, FA - .02, 7.8, 15.4, STONE); slab(b, ring([[-12, 7.8], [10.4, 7.8], [10.4, 15.4], [-12, 15.4]]), FA, 0xa7967f); for (let k = 1; k < 13; k++) quad(d, [-12, FA + .01, 7.8 + k * .58], [10.4, FA + .01, 7.8 + k * .58], [10.4, FA + .01, 7.84 + k * .58], [-12, FA + .01, 7.84 + k * .58], 0x7e6e5b, [0, 1, 0]);
  for (let k = 0; k < 12; k++) box(b, -7.5, .5, -8, FA - .32 * (k + 1), 15.4, 15.8 + k * .42, k % 2 ? 0xb0a897 : 0xa69e8d);
  for (const r of [[[-12, 7.9], [-12, 15.2], [-7.6, 15.2]], [[.6, 15.2], [10.2, 15.2]]]) { const p = r.map(([u, w]) => F(u, FA, w)); for (const h of [.5, 1.08]) ribbon(h > 1 ? b : d, p.map(q => [q[0], q[1] + h, q[2]]), h > 1 ? .1 : .05, WOOD); for (let i = 0; i + 1 < p.length; i++) { const n = Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]) / 1.6); for (let k = 0; k <= n; k++) { const q = p[i].map((v, m) => v + (p[i + 1][m] - v) * k / n); ribbon(b, [q, [q[0], q[1] + 1.08, q[2]]], .07, DARK, { across: i ? [C, 0, S] : [-S, 0, C] }); } } }
  for (const u of [-11, 9.4]) { const p = F(u, 0, 14.4); tube(b, [[p[0], FA, p[2]], [p[0], FA + 3.2, p[2]]], .06, DARK, { sides: 5 }); box(b, u - .2, u + .2, FA + 3.2, FA + 3.45, 14.2, 14.6, 0xf3dcab, GLOW); box(b, u - .26, u + .26, FA + 3.45, FA + 3.52, 14.14, 14.66, DARK); }
  // Planters with low shrubs beside the doors.
  for (const u of [-10.5, 6.6]) { box(b, u, u + 2.6, FA, FA + .5, 8.6, 9.6, WOOD2); box(b, u + .15, u + 2.45, FA + .5, FA + .95, 8.75, 9.45, 0x6b7449); }
  const f2 = r => ring(r).map(p => p.map(v => +v.toFixed(2)));
  return { L, ring, coll: [{ pts: f2(wingA), h: 12.3 }, { pts: f2(wingB), h: 8 }, { pts: f2([[-12, 7.8], [10.4, 7.8], [10.4, 15.4], [-12, 15.4]]), h: FA }] };
}
