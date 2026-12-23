// Gatbawi: seated stone Buddha of Gwanbong with a flat rock on its head, set
// against natural rock over a paved prayer terrace. Front of the local frame +z.
import { addBox, addPolyFrustum, createLeveled, ribbon, surface, tube, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { group } from './parts.mjs';
import { ball, loft, mix } from './buddha.mjs';

const G = 0xb0a99b, G2 = 0x9c9587, DEEP = 0x676156, ROCK = 0x968f82, ROCK2 = 0x7d766a, PAVE = 0xaaa498, IRON = 0x3a3d3c;

/** Weathered boulder: a squared ellipsoid with fixed bumps and darker clefts. */
function rock(B, x, y, z, rx, ry, rz, seed, nu = 12, nv = 8, hex = ROCK) {
  const r = mulberry32(seed), k = Array.from({ length: 6 }, () => [r() * 4 + 1.5, r() * 6.3, r() * 4 + 1, r() * 6.3]);
  const f = (a, e) => k.reduce((s, [m, p, n, q]) => s + Math.sin(Math.round(m) * a + p) * Math.cos(n * e + q), 0) / 6, sg = v => Math.sign(v) * Math.pow(Math.abs(v), .62);
  surface(B, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI, w = 1 + .22 * f(a, e) * Math.cos(e); return [x + sg(Math.cos(e)) * sg(Math.sin(a)) * rx * w, y + sg(Math.sin(e)) * ry * (1 + .1 * f(a, 2) * Math.cos(e)), z + sg(Math.cos(e)) * sg(Math.cos(a)) * rz * w]; }, nu, nv, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI; return mix(hex, ROCK2, Math.max(0, Math.min(1, .35 - f(a, e) * 1.6))); });
}

function figure({ b, d }, y0) {
  const drape = (x, y, c) => { const h = y - y0; if (h > 2.35) return 0; const k = Math.min(1, Math.max(0, (h - .5) / .7)), t = .034 * Math.cos((h + x * .5 * k) * 13); return t * Math.max(0, c) * Math.min(1, (2.35 - h) / .3); };
  const shade = (x, y, c) => mix(G, DEEP, Math.max(0, Math.min(.6, -drape(x, y, c) * 19)));
  // crossed legs, trunk, sloping shoulders and the short neck
  loft(b, [[0, 0, .3, 1.45, 1.0], [.3, 0, .32, 1.55, 1.08], [.62, 0, .26, 1.4, .95], [.9, 0, .08, 1.0, .66], [1.35, 0, -.02, .82, .5], [1.9, 0, -.04, .95, .52], [2.3, 0, -.06, .98, .47], [2.55, 0, -.06, .72, .4], [2.7, 0, -.02, .36, .33], [2.85, 0, 0, .33, .32]].map(r => [r[0] + y0, ...r.slice(1)]), 28, 24, { fold: drape, tint: shade });
  for (const s of [-1, 1]) { ball(b, s * 1.12, y0 + .36, .62, .55, .36, .6, G, 10, 6); ball(b, s * .84, y0 + 2.24, -.04, .33, .34, .33, G, 9, 6); }
  tube(b, [[-.95, .36, 1.12], [-.3, .3, 1.38], [.35, .32, 1.38], [.95, .4, 1.1]].map(p => [p[0], p[1] + y0, p[2]]), .2, G2, { sides: 7 });
  // hem spread over the seat
  for (let i = -6; i <= 6; i++) { const x = i * .2; tube(d, [[x * .95, .2, 1.42 - x * x * .22], [x, -.15, 1.52 - x * x * .2], [x * 1.04, -.5 + Math.abs(i % 2) * .1, 1.5 - x * x * .2]].map(p => [p[0], p[1] + y0, p[2]]), .085, i % 2 ? G : G2, { sides: 5 }); }
  // right hand over the knee with the fingers down, left hand in the lap
  tube(b, [[-.92, 2.3, -.02], [-1.16, 1.7, .05], [-1.2, 1.2, .3], [-1.05, .85, .82]].map(p => [p[0], p[1] + y0, p[2]]), t => .29 - t * .12, G, { sides: 8 });
  ball(b, -1.02, y0 + .74, 1.02, .17, .1, .2, G, 8, 5); for (let i = 0; i < 4; i++) tube(b, [[-1.13 + i * .075, .74, 1.14], [-1.13 + i * .078, .6, 1.24], [-1.13 + i * .078, .42, 1.24 - i * .005]].map(p => [p[0], p[1] + y0, p[2]]), .037, G, { sides: 5 });
  tube(b, [[.92, 2.3, -.02], [1.15, 1.7, .05], [1.08, 1.15, .35], [.45, .82, .85]].map(p => [p[0], p[1] + y0, p[2]]), t => .29 - t * .12, G, { sides: 8 });
  ball(b, .22, y0 + .78, .98, .3, .09, .17, G, 9, 5); for (let i = 0; i < 4; i++) tube(d, [[.1, .8, .86 + i * .07], [-.12, .81, .88 + i * .07], [-.2, .86, .88 + i * .07]].map(p => [p[0], p[1] + y0, p[2]]), .035, G, { sides: 4 });
  // robe edge across the chest
  for (const [o, B, h] of [[0, b, G2], [.13, d, DEEP]]) tube(B, [[-.36, 2.6, .24], [-.42, 2.3, .4], [-.33, 2.0, .47], [-.05, 1.8, .5], [.3, 1.9, .49], [.52, 2.2, .43], [.5, 2.55, .28]].map(p => [p[0] * (1 + o * .5), p[1] + y0 - o, p[2]]), o ? .025 : .05, h, { sides: 5 });
  // broad face, solemn eyes, small mouth, long ears, bare head with a low knot
  const H = y0 + 3.32;
  loft(b, [[-.62, 0, .06, .14, .14], [-.54, 0, .05, .34, .32], [-.3, 0, .03, .49, .48], [0, 0, 0, .52, .53], [.25, 0, -.02, .5, .52], [.48, 0, -.03, .38, .4], [.6, 0, -.04, .27, .28], [.72, 0, -.04, .24, .24], [.78, 0, -.04, .1, .1]].map(r => [r[0] + H, ...r.slice(1)]), 18, 12, { tint: (x, y, c) => y > H + .27 + .1 * c ? 0x8b8477 : G });
  const on = (x, k = 1) => .53 * Math.sqrt(Math.max(0, 1 - (x / .53) ** 2)) * k;
  for (const s of [-1, 1]) {
    ball(b, s * .53, H - .1, -.02, .05, .34, .12, G2, 7, 6); ball(d, s * .575, H - .05, .01, .02, .2, .06, DEEP, 5, 4);
    const eye = [-.15, -.07, .02, .1, .17].map((t, i) => { const x = s * (.22 + t); return [x, H + .02 + [.0, -.018, -.02, -.01, .015][i], on(x) + .012]; });
    ribbon(b, eye, .03, 0x4f4a41); tube(b, eye.map(p => [p[0], p[1] + .045, p[2] - .012]), .032, G, { sides: 5 }); tube(d, eye.map(p => [p[0], p[1] - .04, p[2] - .012]), .024, G, { sides: 4 });
    tube(b, [-.17, -.06, .06, .18].map((t, i) => { const x = s * (.22 + t); return [x, H + [.1, .16, .17, .12][i], on(x) - .005]; }), .022, G2, { sides: 4 });
  }
  b.pushTri(0, [0, H + .12, .52], [-.095, H - .2, .5], [0, H - .17, .64], G, [-.8, 0, .6]); b.pushTri(0, [0, H + .12, .52], [.095, H - .2, .5], [0, H - .17, .64], G, [.8, 0, .6]); b.pushTri(0, [-.095, H - .2, .5], [.095, H - .2, .5], [0, H - .17, .64], DEEP, [0, -1, 0]);
  ball(b, 0, H - .3, .485, .13, .028, .045, 0x8f8272, 8, 4); ball(b, 0, H - .35, .465, .1, .032, .045, 0x988b7a, 8, 4); ball(d, 0, H + .24, .5, .03, .03, .025, G2, 6, 4);
  for (const y of [-.66, -.58]) tube(d, Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 2.4; return [Math.sin(a) * .35, H + y, Math.cos(a) * .35]; }), .018, DEEP, { sides: 4 });
  // the flat rock, broken round the edge
  const T = H + .72, r = mulberry32(7), rim = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * Math.PI * 2, k = .86 + r() * .16; return [Math.cos(a) * k * .98, Math.sin(a) * k * .9]; });
  rim.forEach((p, i) => { const q = rim[(i + 1) % 13], o = [p[0] + q[0], 0, p[1] + q[1]], up = [0, T + .19, -.04], lo = [0, T, -.04]; const y1 = v => T + .12 + .03 * Math.sin(v[0] * 5), P = (v, y, k = 1) => [v[0] * k, y, v[1] * k - .04];
    b.pushTri(0, up, P(p, y1(p)), P(q, y1(q)), G2, [o[0] * .1, 1, o[2] * .1]); b.pushQuad(0, P(p, y1(p)), P(q, y1(q)), P(q, T - .02, .96), P(p, T - .02, .96), i % 2 ? 0x8a8376 : ROCK2, o); b.pushTri(0, lo, P(p, T - .02, .96), P(q, T - .02, .96), DEEP, [0, -1, 0]); });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .93, metal: 0 } }), { b, d } = L;
  group(L, 0, 0, .5, () => {
    // paved terrace on a rubble wall, falling away to the south east
    addBox(b, -8, 8, -9, -.12, -2.5, 10, 0x8d8679, 0, { top: false }); addBox(b, -8.15, 8.15, -.12, 0, -2.6, 10.15, PAVE);
    for (let x = -7.2; x < 8; x += 1.2) d.pushQuad(0, [x, .004, 2], [x + .03, .004, 2], [x + .03, .004, 10], [x, .004, 10], 0x837d71, [0, 1, 0]);
    for (let z = 2.6; z < 10; z += 1.2) d.pushQuad(0, [-8, .005, z], [-8, .005, z + .03], [8, .005, z + .03], [8, .005, z], 0x837d71, [0, 1, 0]);
    for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const x = -7.8 + i * 1.8 + (r % 2) * .7, y = -.75 - r * .6; if (x < 7.4) d.pushQuad(0, [x, y, 10.01], [x + .04, y, 10.01], [x + .04, y + .6, 10.01], [x, y + .6, 10.01], 0x6d675c, [0, 0, 1]); if (!i) d.pushQuad(0, [-8, y, 10.01], [8, y, 10.01], [8, y + .04, 10.01], [-8, y + .04, 10.01], 0x6d675c, [0, 0, 1]); }
    // seat: rough block with a trimmed top, then the rocks behind and beside it
    rock(b, 0, .75, -.2, 2.0, 1.15, 1.45, 11, 12, 6, G2); addPolyFrustum(b, { cx: 0, cz: .15, y0: 1.55, y1: 1.95, r0: 1.75, r1: 1.72, sides: 14, hex: G2 });
    figure(L, 1.95);
    rock(b, -1.1, 2.2, -3.1, 2.3, 3.6, 1.35, 3, 13, 8); rock(b, 1.7, 1.7, -3.2, 2.1, 3.0, 1.4, 5, 13, 8); rock(b, 4.6, .6, -2.6, 1.7, 2.1, 1.7, 8, 11, 6); rock(b, -4.5, .8, -2.8, 1.8, 2.5, 1.7, 9, 11, 6); rock(b, 0, -2, -4.6, 6.4, 3.2, 2.2, 4, 14, 5); rock(b, -6.8, -.6, -1.7, 1.5, 1.4, 1.5, 12, 9, 5); rock(b, 6.6, -.5, -1.4, 1.4, 1.2, 1.4, 14, 9, 5);
    // offering table with candles behind glass, incense pot
    addBox(b, -1.9, 1.9, 0, .95, 2.35, 3.05, G); addBox(b, -2.05, 2.05, .95, 1.07, 2.25, 3.15, 0xbab4a6); for (const x of [-1.2, 0, 1.2]) d.pushQuad(0, [x - .5, .15, 3.056], [x + .5, .15, 3.056], [x + .5, .8, 3.056], [x - .5, .8, 3.056], G2, [0, 0, 1]);
    addPolyFrustum(b, { cx: 0, cz: 2.75, y0: 1.07, y1: 1.45, r0: .2, r1: .3, sides: 10, hex: 0x6d5f45 }); for (const x of [-1.5, -1.1, 1.1, 1.5]) { addPolyFrustum(d, { cx: x, cz: 2.7, y0: 1.07, y1: 1.13, r0: .1, r1: .1, sides: 8, hex: 0x8a7448 }); addPolyFrustum(b, { cx: x, cz: 2.7, y0: 1.07, y1: 1.34, r0: .045, r1: .045, sides: 6, hex: 0xcfc8b6, bucket: GLOW }); }
    // rail round the edge, with stone posts
    const rail = (p, q) => { const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2); for (const y of [.45, .75, 1.05]) ribbon(b, [[p[0], y, p[1]], [q[0], y, q[1]]], .06, IRON); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 1.2, r0: .15, r1: .15, sides: 4, hex: PAVE, angleOff: Math.PI / 4, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: 1.2, y1: 1.34, r0: .16, r1: .05, sides: 4, hex: PAVE, angleOff: Math.PI / 4 }); } };
    rail([-7.8, 9.8], [7.8, 9.8]); rail([-7.8, 1], [-7.8, 9.8]); rail([7.8, 5], [7.8, 9.8]);
    // steps up to the terrace on the east side
    for (let i = 0; i < 9; i++) addBox(b, 8.15 + i * .32, 8.47 + i * .32, -7, -.17 - i * .17, 1.4, 4.2, i % 2 ? PAVE : 0x9c9689);
    // two stone lanterns
    for (const x of [-4.4, 4.4]) { const f = (y0, y1, r0, r1, c, B = b) => addPolyFrustum(B, { cx: x, cz: 2.6, y0, y1, r0, r1, sides: 6, hex: c }); f(0, .3, .5, .42, G2); f(.3, 1.35, .16, .14, G); f(1.35, 1.55, .18, .38, G2); f(1.55, 2.0, .25, .25, G); f(2.0, 2.3, .52, .16, G2); f(2.3, 2.6, .13, .03, G2, d); for (const s of [-1, 1]) d.pushQuad(GLOW, [x - .08, 1.64, 2.6 + s * .245], [x + .08, 1.64, 2.6 + s * .245], [x + .08, 1.92, 2.6 + s * .245], [x - .08, 1.92, 2.6 + s * .245], 0x8c8069, [0, 0, s]); }
  });
  return L;
}
