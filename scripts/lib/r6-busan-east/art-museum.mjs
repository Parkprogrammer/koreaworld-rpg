// Busan Museum of Art beside the convention centre, with the small Space Lee Ufan south of it.
// Plan: four OpenStreetMap footprints (ODbL), true axes. Known: opened 1998, three floors above ground
// (encykorea E0069333); walls of flame-finished granite and coated aluminium panels, coloured double
// glazing, roof in copper sheet (happycampus.com report 10911266). Estimated: storey heights, which
// walls are glass, joints, roof pitch, doors, canopy and the whole detail of the small annex.
import { createLeveled, addBox, addBlob, slab, edge, walls, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone, flight } from './hanok.mjs';

const GR = 0xb7afa3, GRD = 0xa39a8d, AL = 0xc4c8c9, GL = 0x4f6b74, CU = 0x7b9384, CUD = 0x657a6d, JN = 0x857d72, FR = 0x8d969a;
export const FRONT = [[4.5, -43], [18, -38.3], [29.9, -17.3], [29.4, -3.3], [42.1, 2.4], [38.8, 18.5], [23.3, 13.7], [-1, 29.9], [-15, 10.5], [-27.3, -8.2], [-26.5, -23.4], [-40.6, -28.1], [-10.8, -69.8], [-1.3, -68.7], [4.8, -59]];
export const HALL = [[91.1, -39.2], [16.6, .7], [-9.8, -48.7], [64.7, -88.5]];
export const BACK = [[72, -92.4], [88.7, -65.7], [80, -60.5], [64.7, -88.5], [36.9, -73.7], [34.2, -77.9], [45.6, -85.7], [42.6, -89.6], [48, -93.2], [51.7, -87.3], [66.7, -100.3], [75.7, -111.5], [82.3, -104.2], [85.6, -96.1]];
export const ANNEX = [[3.6, 83.6], [-27.5, 104.5], [-37, 90.3], [-5.8, 69.5]];
const TOP = 18.6, HT = 13.6;

/** Granite face with a fine joint grid, aluminium band and coping on top. */
function stone({ b, d }, e, y0, y1, { band = 2.6, s0 = 0, s1 = e.len, joint = true, cope = true } = {}) {
  e.quad(b, s0, s1, y0, y1 - band, 0, GR); e.quad(b, s0, s1, y1 - band, y1, .06, AL); e.quad(b, s0, s1, y0 + .02, y0 + .9, .03, GRD);
  if (cope) e.bar(b, s0 - .1, s1 + .1, y1 - .05, y1 + .3, -.5, .2, tone(AL, .86));
  if (!joint) return;
  for (let y = y0 + 2.4; y < y1 - band - .5; y += 1.5) e.quad(d, s0, s1, y - .018, y + .018, .014, JN);
  const n = Math.max(1, Math.round((s1 - s0) / 3)); for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n; e.quad(d, s - .018, s + .018, y0 + .9, y1 - band, .014, JN); e.quad(d, s - .03, s + .03, y1 - band, y1, .075, tone(AL, .72)); }
  e.quad(b, s0, s1, y1 - band - .16, y1 - band, .02, tone(JN, .7));
}
/** Curtain wall: glass, floor bands, mullions. Every few panes are lit. */
function curtain({ b, d }, e, y0, y1, { s0 = 0, s1 = e.len, floors = 3, w = 2.2, o = -.25, seed = 1, glow = .3, glass = GL } = {}) {
  const n = Math.round((s1 - s0) / w), h = (y1 - y0) / floors; let r = seed * 7919;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i += 2) {
    r = (r * 48271) % 2147483647; const lit = r / 2147483647 < glow, a = s0 + (s1 - s0) * i / n, c = s0 + (s1 - s0) * Math.min(n, i + 2) / n;
    e.quad(b, a, c, y0 + f * h, y0 + (f + 1) * h, o, lit ? 0x74878a : tone(glass, 1 + ((r >> 8) % 5 - 2) * .05), lit ? GLOW : GLASS);
  }
  for (let f = 1; f < floors; f++) e.quad(b, s0, s1, y0 + f * h - .35, y0 + f * h + .2, o + .05, tone(AL, .8));
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, k = i % 2 ? d : b; if (i % 2) ribbon(d, [e.p(s, y0, o + .08), e.p(s, y1, o + .08)], .09, FR, { across: [e.dx, 0, e.dz] }); else e.bar(k, s - .06, s + .06, y0, y1, o, o + .16, FR); }
  for (let f = 0; f < floors; f++) for (const t of [.36, .7]) e.quad(d, s0, s1, y0 + (f + t) * h - .03, y0 + (f + t) * h + .03, o + .07, FR);
}

export function build() {
  const L = createLeveled({ flat: true, seed: 9, matte: { rough: .7 }, emissive: [1, .85, .6] }), { b, d } = L;
  // Front building: angular wings of stone round a glazed entrance corner.
  walls(FRONT, (e, i) => {
    if (i <= 2) { e.quad(b, 0, e.len, HT - .5, TOP, 0, i === 1 ? AL : GR); e.bar(b, 0, e.len, TOP - .05, TOP + .3, -.5, .15, tone(AL, .86)); return; }
    if (i === 8 || i === 9) {
      e.quad(b, 0, e.len, -5, .25, 0, GRD); curtain(L, e, .25, TOP - 2.2, { seed: i + 3, glow: .4 }); e.quad(b, 0, e.len, TOP - 2.2, TOP, .06, AL); e.bar(b, -.1, e.len + .1, TOP - .05, TOP + .3, -.5, .2, tone(AL, .86));
      e.bar(b, 0, e.len, TOP - 2.3, TOP - 2.15, -.3, .5, tone(AL, .7)); return;
    }
    const low = i === 10 || i === 11 ? -3.6 : 0; e.quad(b, 0, e.len, -6, low + .05, 0, GRD); stone(L, e, low, TOP);
    // Tall window slots, a long gallery window on the street wing.
    if (i === 11) { for (let k = 0; k < 5; k++) { const s = 5 + k * 9.4; e.quad(b, s, s + 2.6, 2.4, 14.6, .02, tone(AL, .7)); curtain(L, e, 2.6, 14.4, { s0: s + .15, s1: s + 2.45, floors: 4, w: 1.15, o: .04, seed: k + 5, glow: .15 }); } }
    if (i === 7) { e.quad(b, 3, e.len - 3, 5.6, 9, .02, tone(AL, .7)); curtain(L, e, 5.8, 8.8, { s0: 3.2, s1: e.len - 3.2, floors: 1, w: 2, o: .04, seed: 31, glow: .3 }); }
    if (i === 6) { for (const [a, c] of [[4, 12], [17, 25]]) { e.quad(b, a, c, 3, 14.4, .02, tone(AL, .7)); curtain(L, e, 3.2, 14.2, { s0: a + .2, s1: c - .2, floors: 3, w: 1.95, o: .04, seed: a, glow: .25 }); } }
    if (i === 4) { e.quad(b, 5, 11.4, 4, 13, .02, tone(AL, .7)); curtain(L, e, 4.2, 12.8, { s0: 5.2, s1: 11.2, floors: 2, w: 1.5, o: .04, seed: 77, glow: .3 }); }
  });
  slab(b, FRONT, TOP - .35, 0x9a9b97);
  // Copper roofs: a folded one over the foyer, low lights over the galleries behind.
  const cu = (p, q, r, s, y0, y1) => { const m = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], u = m(p, s, .5), v = m(q, r, .5), P = (a, y) => [a[0], y, a[1]];
    b.pushQuad(0, P(p, y0), P(q, y0), P(v, y1), P(u, y1), CU); b.pushQuad(0, P(s, y0), P(r, y0), P(v, y1), P(u, y1), tone(CU, .92)); b.pushTri(0, P(p, y0), P(s, y0), P(u, y1), CUD); b.pushTri(0, P(q, y0), P(r, y0), P(v, y1), CUD);
    const n = 9; for (let i = 1; i < n; i++) for (const [a, c] of [[p, q], [s, r]]) { const k = m(a, c, i / n), w = m(u, v, i / n), dx = (c[0] - a[0]), dz = (c[1] - a[1]), l = Math.hypot(dx, dz); ribbon(d, [[k[0], y0 + .06, k[1]], [w[0], y1 + .06, w[1]]], .14, CUD, { across: [dx / l, 0, dz / l] }); }
    for (const [a, c] of [[p, q], [q, r], [r, s], [s, p]]) b.pushQuad(0, P(a, y0 - 1.2), P(c, y0 - 1.2), P(c, y0), P(a, y0), AL); };
  cu([-22, -20], [-2, 13], [19, -2], [-2, -36], TOP + .8, TOP + 4.6); cu([-33, -31], [-10, -62], [0, -52], [-20, -23], TOP + .6, TOP + 2.6);
  // Gallery block.
  walls(HALL, (e, i) => { if (i === 1) { e.quad(b, 0, e.len, 5, HT, 0, GR); return; } e.quad(b, 0, e.len, -4, .05, 0, GRD); stone(L, e, 0, HT, { band: 1.8, joint: i !== 2 });
    if (i === 0) { for (let k = 0; k < 4; k++) { const s = 7 + k * 14; e.quad(b, s, s + 6, 5, 9.4, .02, tone(AL, .7)); curtain(L, e, 5.2, 9.2, { s0: s + .2, s1: s + 5.8, floors: 1, w: 1.4, o: .04, seed: k + 50, glow: .2 }); } } });
  slab(b, HALL, HT - .3, 0x8f908c);
  const o = HALL[1], ux = [(HALL[0][0] - o[0]) / 84.5, (HALL[0][1] - o[1]) / 84.5], uz = [(HALL[2][0] - o[0]) / 56, (HALL[2][1] - o[1]) / 56], H = (s, t) => [o[0] + ux[0] * s + uz[0] * t, o[1] + ux[1] * s + uz[1] * t];
  for (let k = 0; k < 4; k++) cu(H(24 + k * 14.5, 6), H(24 + k * 14.5, 50), H(33 + k * 14.5, 50), H(33 + k * 14.5, 6), HT + 1.3, HT + 3);
  // Service wing behind.
  walls(BACK, (e, i) => { if (i === 3) return; e.quad(b, 0, e.len, -4, .05, 0, GRD); stone(L, e, 0, 10.6, { band: 1.4, joint: false }); }); slab(b, BACK, 10.4, 0x8f908c);
  addBox(b, 72, 77, 10.3, 12.6, -95, -90, AL);
  // Entrance: canopy, doors, broad steps, blank name wall.
  const E = edge(FRONT[8], FRONT[9], 1), out = E.p(0, 0, 1)[0] < E.p(0, 0, 0)[0] ? E : edge(FRONT[8], FRONT[9], -1);
  out.bar(b, 4.5, 17.5, 4, 4.45, -.2, 4.6, tone(AL, .92)); for (const s of [5.4, 16.6]) { const p = out.p(s, 0, 4); addBox(b, p[0] - .18, p[0] + .18, -2.5, 4, p[2] - .18, p[2] + .18, FR); }
  out.quad(b, 7.5, 14.5, .25, 3.1, -.05, 0x8c9a94, GLOW); for (let k = 0; k <= 5; k++) out.bar(d, 7.5 + k * 1.4 - .05, 7.5 + k * 1.4 + .05, .25, 3.1, -.05, .05, 0x50585c);
  for (let k = 0; k < 7; k++) out.bar(b, 2.5 - k * .1, 19.5 + k * .1, k === 6 ? -4 : -k * .17 - .3, .22 - k * .17, 0, 3 + k * .42, k % 2 ? 0xb1aa9e : 0xa49d91);
  const nm = edge([-29.5, 11], [-21.5, 23.5], 1), sg = nm.p(0, 0, 1)[0] < -29.5 ? nm : edge([-29.5, 11], [-21.5, 23.5], -1); sg.bar(b, 0, 11, -4.5, .3, -.35, .35, GR); sg.quad(b, 0, 11, -4.5, .3, -.35, GR);
  // Space Lee Ufan: dark glass box with bare concrete ends, steel plate and boulders beside it.
  walls(ANNEX, (e, i) => { const long = e.len > 20, C = 0xaaa8a2, D = -1.4; e.quad(b, 0, e.len, D - 3, D, 0, C);
    if (long) { curtain(L, e, D, D + 8.4, { s0: 2, s1: e.len - 2, floors: 2, w: 2.4, o: -.1, seed: i + 90, glow: .08, glass: 0x2f3a40 }); for (const [a, c] of [[0, 2], [e.len - 2, e.len]]) e.quad(b, a, c, D, D + 8.4, 0, C); }
    else { e.quad(b, 0, e.len, D, D + 8.4, 0, C); for (let y = 1; y < 8; y += 1.8) e.quad(d, 0, e.len, D + y - .015, D + y + .015, .012, 0x8c8a85); for (let s = 2.8; s < e.len; s += 2.8) e.quad(d, s - .015, s + .015, D, D + 8.4, .012, 0x8c8a85); if (i === 1) e.quad(b, 6, 9, D, D + 3, .02, 0x3a4246); }
    e.bar(b, -.05, e.len + .05, D + 8.4, D + 9.1, -.6, .12, C); });
  slab(b, ANNEX, 7.55, 0x8d8c87);
  for (const [x, z, r] of [[-39, 82, 1.1], [-43, 86.5, .9]]) addBlob(b, { x, y: -1.6, z, rx: r * 1.3, ry: r, rz: r, hex: 0x8c857a, jit: .2, sub: 1, seed: 5 + r * 10 });
  b.pushQuad(0, [-44.5, -3.5, 82.5], [-40.5, -3.5, 88.5], [-40.5, .9, 88.5], [-44.5, .9, 82.5], 0x5a4638);
  return L;
}
