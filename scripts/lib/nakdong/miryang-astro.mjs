// Miryang Arirang space observatory, opened 2020. Published: four storeys, 6,243 m2 of floor
// (twig24.com 2020-05-21), planetarium on floor 2, main and second observation rooms on floor
// 4 with a 0.7 m reflector (ko.wikipedia.org), hilltop site, a saucer sculpture at the entrance
// (ktsketch.co.kr 5862). Plan and place: OpenStreetMap (ODbL). Estimated: storey heights,
// facade, dome sizes and spots, stair and canopy, colours.
import { addBox, lathe, surface, slab, tube, ribbon, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, place, block, terrain } from './parts.mjs';

// Ground every 15 m from x -60, z -60; y 0 is the floor 2 entrance level at the hill crest.
const G = [[75.8,79,80.6,80.9,78.9,75.7,72.4,70,69.2],[78.5,82.4,84.6,84.7,83,79.3,75.6,73,71.1],[81.3,86.2,88.3,88.4,86.6,83.1,79.5,76.4,74.1],[83.6,88.2,91.1,91.3,89.5,85.8,82.2,79.3,76.5],[85,90.1,93.3,94.2,91.8,87.6,84,81.1,77.8],[85.7,90.9,94,94.8,93,89.1,84.7,81.5,77.8],[84.7,89.8,93,93.8,91.9,88.5,84.4,80.8,77.4],[83.8,87.7,91,91.8,89.8,86.8,83.5,79.5,75.5],[82.5,85.3,88.2,88.8,87.4,84.6,80.9,78,74.6]];
export const DEM = 94.2, ground = terrain(G, -60, -60, 15, DEM);
export const BODY = [[-13.9, -19.8], [-5, -22.2], [6.9, -16.7], [13.3, -18.8], [23, 3], [12.3, 23.3], [-2.3, 26.6], [-9.6, 2.4]];
export const WING = [[-6.7, -36.7], [3.9, -37.9], [6.9, -16.7], [-5, -22.2]];
const UP = [[-13.9, -19.8], [-5, -22.2], [6.9, -16.7], [13.3, -18.8], [17.8, -8.6], [-12, -7.6]];
const WHITE = 0xd4d4cf, GREY = 0x9ba1a4, DARK = 0x565d62, GL = 0x44596a, SILVER = 0xb9bfc2, STONE = 0x77736b, LIT = 0xb5af98;

export function build() {
  const L = kit({ matte: { rough: .5, metal: .12 }, emissive: [1, .88, .66], seed: 7 }), { b, d } = L, T = Math.PI * 2;
  let n = 0;
  // Ribbon window storey: white band, glass, slim fins; panel joints up close.
  const storey = (ring, y, h, skip = () => false) => walls(ring, (e, i) => { if (skip(i)) { return; }
    const c = Math.max(2, Math.round(e.len / 3)), w = e.len / c; e.quad(b, 0, e.len, y, y + 1.15, 0, WHITE); e.quad(b, 0, e.len, y + h - .75, y + h, 0, WHITE);
    e.bar(b, -.12, e.len + .12, y + h - .16, y + h + .16, 0, .42, WHITE);
    b.pushQuad(0, e.p(0, y + 1.15, 0), e.p(0, y + 1.15, -.35), e.p(e.len, y + 1.15, -.35), e.p(e.len, y + 1.15, 0), GREY, [0, 1, 0]); b.pushQuad(0, e.p(0, y + h - .75, 0), e.p(0, y + h - .75, -.35), e.p(e.len, y + h - .75, -.35), e.p(e.len, y + h - .75, 0), GREY, [0, -1, 0]);
    for (let k = 0; k < c; k++) { const lit = (n++ * 7) % 11 < 2, a = k * w; e.quad(b, a, a + w, y + 1.15, y + h - .75, -.35, lit ? LIT : (k % 3 ? GL : 0x4d6374), lit ? GLOW : GLASS); e.bar(k % 2 ? d : b, a - .07, a + .07, y + 1.15, y + h - .75, -.35, .12, k % 2 ? GREY : WHITE); e.bar(d, a + w / 2 - .03, a + w / 2 + .03, y + 1.15, y + h - .75, -.35, -.28, DARK); e.quad(d, a + w / 2 - .02, a + w / 2 + .02, y + .1, y + 1.1, .012, 0xaeb0ad); }
    e.bar(d, 0, e.len, y + 1.9, y + 1.96, -.35, -.28, DARK); });
  // Lower floor cut into the slope, on a dark stone foot.
  for (const [ring, skip] of [[BODY, i => i === 1], [WING, i => i === 2]]) walls(ring, (e, i) => { if (skip(i)) return; const lo = Math.min(...[0, .5, 1].map(t => { const p = e.p(e.len * t, 0); return ground(p[0], p[2]); })); e.quad(b, 0, e.len, lo - 2.5, -4.3, .06, STONE); const m = Math.round(e.len / 1.4); for (let k = 1; k < m; k++) e.quad(d, e.len * k / m, e.len * k / m + .04, lo - .5, -4.35, .075, 0x5e5b55); for (let y = -5.3; y > lo; y -= 1) e.quad(d, 0, e.len, y, y + .04, .075, 0x5e5b55); });
  storey(BODY, -4.4, 4.4, i => i === 1); storey(WING, -4.4, 4.4, i => i === 2);
  storey(BODY, 0, 4.5, i => i === 1); storey(BODY, 4.5, 4.5); storey(WING, 0, 4.5, i => i === 2);
  storey(UP, 9, 4.2);
  // Roofs: parapet, planetarium terrace, upper roof.
  const parapet = (ring, y, h = .9) => walls(ring, e => { e.bar(b, 0, e.len, y, y + h, -.25, .06, WHITE); e.quad(b, 0, e.len, y, y + h, -.25, 0xb9bab6); });
  slab(b, WING, 4.55, 0x8b8f8e); parapet(WING, 4.5); slab(b, BODY, 9.06, 0x94928b); parapet(BODY, 9, .95); slab(b, UP, 13.25, 0x8b8f8e); parapet(UP, 13.2, .7);
  // Planetarium: smooth ball that breaks through the terrace.
  const px = 4.5, pz = 8.6, R = 8.6; lathe(b, px, pz, [[R + .5, 9.06], [R + .5, 9.8], [R - .1, 9.8]], GREY, { sides: 36 });
  lathe(b, px, pz, Array.from({ length: 10 }, (_, i) => { const a = .12 + i / 9 * (Math.PI / 2 - .12); return [R * Math.cos(a), 8.4 + (R - .6) * Math.sin(a)]; }), SILVER, { sides: 36 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * T; ribbon(i % 3 ? d : b, Array.from({ length: 7 }, (_, j) => { const f = .14 + j / 6 * 1.36; return [px + Math.cos(a) * (R + .03) * Math.cos(f), 8.43 + (R - .58) * Math.sin(f), pz + Math.sin(a) * (R + .03) * Math.cos(f)]; }), .08, 0x8c9498, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  for (const f of [.45, .8, 1.15]) ribbon(d, Array.from({ length: 37 }, (_, i) => [px + Math.cos(i / 36 * T) * (R + .03) * Math.cos(f), 8.43 + (R - .58) * Math.sin(f), pz + Math.sin(i / 36 * T) * (R + .03) * Math.cos(f)]), .07, 0x8c9498);
  // Main observation dome with its shutter, and the sliding roof of the second room.
  const ox = 8.4, oz = -12.6, r = 3.9, h = 13.25; lathe(b, ox, oz, [[r, h], [r, h + 1.5], [r + .14, h + 1.5], [r + .14, h + 1.8]], WHITE, { sides: 28 });
  lathe(b, ox, oz, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [r * Math.cos(a), h + 1.8 + r * Math.sin(a)]; }), SILVER, { sides: 28 });
  { const A = .9, P = (f, w, o) => { const q = (r + o) * Math.cos(f); return [ox + Math.cos(A) * q - Math.sin(A) * w, h + 1.8 + (r + o) * Math.sin(f), oz + Math.sin(A) * q + Math.cos(A) * w]; };
    for (let i = 0; i < 9; i++) { const p = .04 + i * .2, q = p + .2; b.pushQuad(0, P(p, -.7, .04), P(p, .7, .04), P(q, .7, .04), P(q, -.7, .04), 0x8d969b, P((p + q) / 2, 0, 1).map((v, k) => v - P((p + q) / 2, 0, 0)[k])); for (const w of [-1, 1]) { b.pushQuad(0, P(p, w * .7, 0), P(q, w * .7, 0), P(q, w * .7, .24), P(p, w * .7, .24), 0x6d757a); b.pushQuad(0, P(p, w * .7, .24), P(q, w * .7, .24), P(q, w * .88, .24), P(p, w * .88, .24), 0xc6cbcd); b.pushQuad(0, P(p, w * .88, 0), P(q, w * .88, 0), P(q, w * .88, .24), P(p, w * .88, .24), 0xa3aaad); } } }
  addBox(b, -10.5, 1.2, h, h + 1.5, -17.4, -10.2, 0xc6c7c3, 0, { top: false }); for (const [x0, x1, y] of [[-10.7, -4.5, 1.75], [-4.7, 1.4, 1.5]]) addBox(b, x0, x1, h + y, h + y + .3, -17.8, -9.8, SILVER, 0, { bottom: true });
  for (const z of [-17.5, -10.1]) ribbon(d, [[-10.5, h + 1.45, z], [1.2, h + 1.45, z]], .12, DARK);
  // Terrace rail.
  walls(BODY, (e, i) => { if (i < 3) return; const m = Math.round(e.len / 1.8); ribbon(b, [e.p(0, 10.5, -.15), e.p(e.len, 10.5, -.15)], .06, DARK); for (let k = 0; k < m; k++) ribbon(d, [e.p(e.len * k / m, 9.9, -.15), e.p(e.len * k / m, 10.5, -.15)], .05, DARK, { across: [e.dx, 0, e.dz] }); });
  // Long stair up the west side with a thin canopy, ending on the entrance deck.
  const A = [-20.55, -44.5], B = [-17.1, 3], len = Math.hypot(B[0] - A[0], B[1] - A[1]), E = edge(A, B, 1), W = 3.3, N = 36, y = s => ground(...[0, 2].map(k => E.p(s, 0)[k])) + .12;
  const flat = 30; for (let i = 0; i < N; i++) { const s0 = i / N * flat, s1 = (i + 1) / N * flat, q = y(flat * i / N) + (0 - y(flat)) * (i / N) ** 2; const P = (s, o, v) => E.p(s, v, o); b.pushQuad(0, P(s0, -W, q), P(s0, W, q), P(s1, W, q), P(s1, -W, q), i % 9 === 8 ? 0x8f8b82 : 0xaaa69b, [0, 1, 0]); const q0 = i ? y(flat * (i - 1) / N) + (0 - y(flat)) * ((i - 1) / N) ** 2 : q - 1; b.pushQuad(0, P(s0, -W, q0), P(s0, W, q0), P(s0, W, q), P(s0, -W, q), 0x86827a, [-E.dx, 0, -E.dz]); for (const o of [-W, W]) b.pushQuad(0, P(s0, o, q - 3), P(s1, o, q - 3), P(s1, o, q), P(s0, o, q), 0x8d897f); }
  { const P = (s, o, v) => E.p(s, v, o); b.pushQuad(0, P(flat, -W, .02), P(flat, W, .02), P(len, W, .02), P(len, -W, .02), 0xb0aca2, [0, 1, 0]); for (const o of [-W, W]) b.pushQuad(0, P(flat, o, -5), P(len, o, -5), P(len, o, .02), P(flat, o, .02), 0x8d897f); b.pushQuad(0, P(len, -W, -4), P(len, W, -4), P(len, W, .02), P(len, -W, .02), 0x8d897f);
    const C = [[0, y(0) + 3.7], [10, y(10) + 3.6], [20, y(20) + 3.6], [30, 3.6], [len, 3.6]]; for (let i = 0; i < 4; i++) { const [s0, v0] = C[i], [s1, v1] = C[i + 1]; for (const [o, k] of [[0, -1], [.22, 1]]) b.pushQuad(0, P(s0, -W, v0 + o), P(s0, W, v0 + o), P(s1, W, v1 + o), P(s1, -W, v1 + o), k > 0 ? WHITE : 0xb7b8b4, [0, k, 0]); for (const w of [-W, W]) { b.pushQuad(0, P(s0, w, v0), P(s1, w, v1), P(s1, w, v1 + .22), P(s0, w, v0 + .22), 0xc9cac5); } b.pushQuad(0, P(s0, -.07, v0 - .02), P(s0, .07, v0 - .02), P(s1, .07, v1 - .02), P(s1, -.07, v1 - .02), LIT, [0, -1, 0]); }
    b.pushQuad(0, P(0, -W, C[0][1]), P(0, W, C[0][1]), P(0, W, C[0][1] + .22), P(0, -W, C[0][1] + .22), WHITE, [0, 0, -1]);
    for (let i = 0; i <= 9; i++) { const s = .3 + i * 5.2, k = C.findIndex(c => c[0] > s), t = (s - C[k - 1][0]) / (C[k][0] - C[k - 1][0]), v = C[k - 1][1] + (C[k][1] - C[k - 1][1]) * t; for (const o of [-W + .3, ...(s < 24 ? [W - .3] : [])]) tube(b, [E.p(s, v - 6, o), E.p(s, v, o)], .08, GREY, { sides: 5 }); }
    for (const o of [-W + .3, W - .3]) { const pts = Array.from({ length: 11 }, (_, i) => { const s = i / 10 * flat; return E.p(s, y(s) + (0 - y(flat)) * (i / 10) ** 2 + .95, o); }); ribbon(b, pts, .06, DARK); ribbon(d, pts.map(p => [p[0], p[1] - .4, p[2]]), .04, DARK); } }
  // Glazed entrance where the stair deck meets the hall.
  { const e = edge(BODY[7], BODY[0], 1); e.quad(b, 6, 12, .15, 3.35, .05, LIT, GLOW); for (const a of [6, 7.5, 9, 10.5, 11.9]) e.bar(b, a, a + .1, .1, 3.4, .04, .16, DARK); e.bar(b, 5.6, 12.4, 3.4, 3.62, 0, .9, WHITE); }
  // Saucer sculpture on legs beside the foot of the stair.
  const ux = -29, uz = -34, uy = ground(ux, uz); lathe(b, ux, uz, [[.3, uy + 1.6], [1.2, uy + 1.7], [2.6, uy + 2.25], [2.7, uy + 2.4], [1.5, uy + 2.85], [1.15, uy + 2.95]], SILVER, { sides: 20 }); lathe(b, ux, uz, [[1.15, uy + 2.95], [1, uy + 3.4], [.55, uy + 3.75], [0, uy + 3.85]], GL, { sides: 16, bucket: GLASS });
  for (let i = 0; i < 3; i++) { const a = i / 3 * T; tube(b, [[ux + Math.cos(a) * 1.2, uy + 1.75, uz + Math.sin(a) * 1.2], [ux + Math.cos(a) * 1.9, uy - .5, uz + Math.sin(a) * 1.9]], .07, DARK, { sides: 5 }); } for (let i = 0; i < 10; i++) { const a = i / 10 * T; addBox(b, ux + Math.cos(a) * 2.5 - .09, ux + Math.cos(a) * 2.5 + .09, uy + 2.24, uy + 2.44, uz + Math.sin(a) * 2.5 - .09, uz + Math.sin(a) * 2.5 + .09, LIT, GLOW, { bottom: true }); }
  return L;
}
