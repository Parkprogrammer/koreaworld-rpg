// White light on the end of the south breakwater of Songjeong harbour. Published: round
// white concrete tower of 10 m with a gallery, focal plane 10 m, green flash every five
// seconds, and its map point (ibiblio.org/lighthouse/krbusn.htm). Estimated: tower
// profile, breakwater width, height and direction, tetrapods, steps, bollards.
// y = 0 is sea level.
import { createLeveled, lathe, ribbon, slab, walls, tube, addBox, mulberry32, GLOW } from '../leveled-kit.mjs';
import { gallery, tetrapod, circle } from './light-parts.mjs';

const { cos, sin, PI } = Math, T = PI * 2;
const WHITE = 0xd7d5ce, SHADE = 0xc3c3bd, GREEN = 0x4d7f66, CONC = 0xaaa79d, CONC2 = 0x8f8d85, TOP = 3.4;

export function songjeongLight() {
  const L = createLeveled({ flat: true, emissive: [.45, 1, .62], matte: { rough: .6, metal: .02 }, seed: 9 }), { b, d } = L, rand = mulberry32(23);
  // Frame: u runs along the mole to the shore (south-west), w to the open sea (south-east).
  const c = cos(2.55), s = sin(2.55), at = (u, w) => [u * c + w * s, u * s - w * c], P = (u, y, w) => { const [x, z] = at(u, w); return [x, y, z]; };
  const R = 6.2, LEN = 46, head = Array.from({ length: 13 }, (_, i) => { const a = PI / 2 + PI * i / 12; return [R * cos(a), R * sin(a)]; }), plan = [...head, [LEN, -4.1], [LEN, 4.1]];
  const block = (ring, y0, y1, hex, top) => { walls(ring.map(p => at(...p)), e => e.quad(b, 0, e.len, y0, y1, 0, hex)); if (top) slab(b, ring.map(p => at(...p)), y1, top); };
  const box = (k, u0, u1, y0, y1, w0, w1, hex) => { const r = [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(p => at(...p)); walls(r, e => e.quad(k, 0, e.len, y0, y1, 0, hex)); slab(k, r, y1, hex); };
  block(plan.map(([u, w]) => [u * 1.05, w * 1.14]), -4, .9, CONC2, CONC2); block(plan, .9, TOP, CONC, 0xb4b0a5);
  // Ramp down to the shore road at the landward end.
  b.pushQuad(0, P(LEN, TOP, -4.1), P(LEN + 11, .9, -4.1), P(LEN + 11, .9, 4.1), P(LEN, TOP, 4.1), 0xb4b0a5, [0, 1, 0]);
  for (const w of [-4.1, 4.1]) b.pushQuad(0, P(LEN, TOP, w), P(LEN + 11, .9, w), P(LEN + 11, -4, w), P(LEN, -4, w), CONC2, [s * w, 0, -c * w]);
  b.pushQuad(0, P(LEN + 11, .9, -4.1), P(LEN + 11, .9, 4.1), P(LEN + 11, -4, 4.1), P(LEN + 11, -4, -4.1), CONC2, [c, 0, s]);
  // Sea wall along the open side with a step, stairs and bollards on the harbour side.
  box(b, 5.6, LEN, TOP, TOP + 1.15, 3.1, 4, 0xb0ada2); box(b, 5.6, LEN, TOP, TOP + .42, 2.65, 3.1, 0xa39f94);
  for (let k = 0; k < 5; k++) box(b, 14, 17.4 - k * .55, TOP - 2.5 + k * .5, TOP - 2 + k * .5, -5.3, -4.1, k % 2 ? CONC : 0xb4b0a5);
  for (let u = 8; u < LEN; u += 4.75) { const [p, q] = [P(u, TOP + .012, -4.1), P(u, TOP + .012, 2.65)]; ribbon(d, [p, q], .05, 0x7d7a71, { across: [c, 0, s] }); const [x, y] = [P(u, .9, -4.12), P(u, TOP, -4.12)]; ribbon(d, [x, y], .05, 0x7d7a71, { across: [c, 0, s] }); }
  for (const u of [10, 21, 32, 43]) { const [x, z] = at(u, -3.5); lathe(b, x, z, [[.24, TOP], [.18, TOP + .3], [.3, TOP + .38], [.27, TOP + .52], [0, TOP + .56]], 0xb49b45, { sides: 8 }); }
  for (const u of [12, 24.5, 37]) for (const y of [1.4, 2.5]) { const [x, z] = at(u, -4.25); addBox(d, x - .22, x + .22, y - .35, y + .35, z - .22, z + .22, 0x33363a); }
  // Yellow edge line on the harbour side.
  ribbon(d, [P(5.6, TOP + .014, -3.92), P(LEN, TOP + .014, -3.92)], .16, 0xc2a548, { across: [-s, 0, c] });
  // Tetrapods round the head and along the open side, two rows.
  for (let i = 0; i < 34; i++) {
    const on = i < 17, row = i % 2, a = PI * .42 + PI * .98 * i / 16, [u, w] = on ? [(R + 1.6 + row * 1.7) * cos(a), (R + 1.6 + row * 1.7) * sin(a)] : [1.5 + (i - 17) * 2.65, 5.9 + row * 1.6];
    tetrapod(b, P(u, row ? .15 : 1.15 + rand() * .3, w), rand() * T, .2 + rand() * 1.1, 1.12, i % 3 ? 0x97948b : 0x88857c);
  }
  // Two round steps, flared foot, slim tower with two raised bands.
  const B = TOP + .55; lathe(b, 0, 0, [[3.5, TOP - .1], [3.5, TOP + .28], [3, TOP + .28], [3, B], [0, B]], SHADE, { sides: 28 });
  lathe(b, 0, 0, [[1.95, B], [1.95, B + .3], [1.62, B + .8], [1.4, B + 3], [1.24, B + 5.6], [1.18, B + 7.1]], WHITE, { sides: 28 });
  for (const y of [B + 3.2, B + 5.8]) lathe(b, 0, 0, [[1.38, y], [1.46, y + .03], [1.46, y + .16], [1.3, y + .19]], SHADE, { sides: 28 });
  const G = B + 7.1; gallery(L, G + .5, 1.95, 1.16, WHITE, WHITE);
  // Lamp house: low drum, green light under a small cap, vane mast, solar panel.
  const y = G + .74; lathe(b, 0, 0, [[.72, y], [.72, y + .95], [.6, y + 1.05], [0, y + 1.05]], WHITE, { sides: 18 });
  lathe(b, 0, 0, [[.36, y + 1.05], [.36, y + 1.18], [.3, y + 1.18]], GREEN, { sides: 12 }); lathe(b, 0, 0, [[.31, y + 1.18], [.34, y + 1.45], [.31, y + 1.72]], 0x7fcaa0, { sides: 12, bucket: GLOW }); lathe(b, 0, 0, [[.38, y + 1.72], [.38, y + 1.8], [.1, y + 1.97], [0, y + 1.97]], GREEN, { sides: 12 });
  tube(b, [[.5, y + 1, 0], [.5, y + 2.4, 0]], .025, 0x8f9496, { sides: 4 }); ribbon(d, [[.2, y + 2.25, 0], [.8, y + 2.25, 0]], .05, 0x8f9496);
  b.pushQuad(0, [-.45, y + .35, 1.5], [.45, y + .35, 1.5], [.45, y + .9, 1], [-.45, y + .9, 1], 0x3d4b60, [0, 1, 1]); for (const x of [-.35, .35]) ribbon(b, [[x, y, 1.25], [x, y + .62, 1.25]], .05, 0x8f9496, { across: [1, 0, 0] });
  // Door on the landward side with steps, hood and lamp, portholes, rungs.
  const a0 = Math.atan2(s, c), r = yy => { const t = yy - B; return t < .8 ? 1.62 + (.8 - t) * .5 : t < 3 ? 1.62 - .22 * (t - .8) / 2.2 : t < 5.6 ? 1.4 - .16 * (t - 3) / 2.6 : 1.24 - .06 * (t - 5.6) / 1.5; }, W = (yy, w, o, a = a0) => { const q = r(yy) + o; return [q * cos(a) - w * sin(a), yy, q * sin(a) + w * cos(a)]; };
  const plate = (k, w, y0, y1, o, hex, a = a0) => k.pushQuad(0, W(y0, -w, o, a), W(y1, -w, o, a), W(y1, w, o, a), W(y0, w, o, a), hex, [cos(a), 0, sin(a)]);
  const post = (k, w0, w1, y0, y1, o0, o1, hex) => { const q = (o, w) => { const rr = 1.35 + o; return [rr * cos(a0) - w * sin(a0), rr * sin(a0) + w * cos(a0)]; }, g = [q(o0, w0), q(o1, w0), q(o1, w1), q(o0, w1)]; walls(g, e => e.quad(k, 0, e.len, y0, y1, 0, hex)); slab(k, g, y1, hex); };
  post(b, -.62, .62, B, B + 2.5, 0, .72, SHADE); post(b, -.85, .85, B + 2.5, B + 2.64, 0, 1.05, WHITE);
  { const q = (w, yy, o = .735) => { const rr = 1.35 + o; return [rr * cos(a0) - w * sin(a0), yy, rr * sin(a0) + w * cos(a0)]; }; b.pushQuad(0, q(-.43, B + .06), q(-.43, B + 2.2), q(.43, B + 2.2), q(.43, B + .06), 0x5c666b, [c, 0, s]); for (const k of [.7, 1.45]) d.pushQuad(0, q(-.32, B + k, .75), q(-.32, B + k + .55, .75), q(.32, B + k + .55, .75), q(.32, B + k, .75), 0x6e797e, [c, 0, s]); d.pushQuad(0, q(.27, B + 1.1, .765), q(.27, B + 1.35, .765), q(.34, B + 1.35, .765), q(.34, B + 1.1, .765), 0xc8cac9, [c, 0, s]); }
  for (const [yy, da] of [[B + 4.4, PI / 2], [B + 4.4, -PI / 2], [B + 6.4, 0], [B + 6.4, PI]]) { const a = a0 + da, ring = (q, o) => Array.from({ length: 10 }, (_, i) => W(yy + q * sin(i / 10 * T), q * cos(i / 10 * T), o, a)), n = [cos(a), 0, sin(a)]; for (const [q, o, hex] of [[.34, .05, SHADE], [.24, .07, 0x47606c]]) { const p = ring(q, o); for (let i = 1; i < 9; i++) b.pushTri(0, p[0], p[i], p[i + 1], hex, n); } }
  { const a = a0 + PI * .62; for (let i = 0; i < 18; i++) ribbon(d, [W(B + 1 + i * .34, -.2, .12, a), W(B + 1 + i * .34, .2, .12, a)], .035, 0x9ba2a4); for (const w of [-.2, .2]) ribbon(b, [W(B + .9, w, .12, a), W(B + 3, w, .12, a), W(B + 7, w, .12, a)], .045, 0x9ba2a4, { across: [-sin(a), 0, cos(a)] }); }
  // Rail on the round step, open at the door; life ring post and a blank notice.
  const N = 20, rail = circle(3.3, TOP + .28, N); for (let i = 0; i < N; i++) { const a = (i + .5) / N * T, k = Math.abs(Math.atan2(sin(a - a0), cos(a - a0))); if (k < .5) continue; for (const h of [.55, 1.05]) ribbon(h > 1 ? b : d, [rail[i], rail[i + 1]].map(p => [p[0], p[1] + h, p[2]]), .06, 0xb9bfc0); const p = rail[i]; ribbon(b, [p, [p[0], p[1] + 1.05, p[2]]], .06, 0xb9bfc0, { across: [-p[2] / 3.3, 0, p[0] / 3.3] }); }
  { const [x, , z] = P(8.2, 0, 2.2); addBox(b, x - .06, x + .06, TOP, TOP + 1.9, z - .06, z + .06, 0x9ba2a4); addBox(b, x - .42, x + .42, TOP + 1, TOP + 1.8, z - .12, z + .12, 0xc05a38); }
  return { L, at };
}
