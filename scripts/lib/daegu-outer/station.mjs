// Gimcheon (Gumi) station: white asymmetric shell over a glass hall, link wings
// to the viaduct behind, twin walkway canopies on the forecourt.
// Frame: x along the front (east-south-east), -z the city front. Outline from the map.
import { createLeveled, addBox, addStrut, ribbon, edge, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts } from './hanok.mjs';
import { write, textWidth } from './letters.mjs';

export const F = { x: 4.8, z: -.8, ry: -.3571 };
const W = 0xd5d6d3, SEAM = 0xb4b8b8, GREY = 0x9ca2a4, DARK = 0x565d62, GL = 0x55707c, GL2 = 0x64828e, LIT = 0x8a9ca0, STONE = 0x9b978d;
const X0 = -53.7, X1 = 51, ZF = -27, ZB = 19.5, ZO = -32;
// Outer line of the shell from the west foot over the roof to the east tip.
const KEY = [[-53.7, 0], [-54.6, 4.5], [-54.2, 9], [-52, 13.2], [-47.8, 16.4], [-41, 18.2], [-31, 18.9], [-19, 18.4], [-6, 17], [8, 15.4], [22, 14.3], [36, 13.9], [48, 14.3], [57, 15.3]];
const LINE = KEY.flatMap((p, i) => {
  if (i > 7 || !i) return [p];
  const [a, , c, e] = [KEY[Math.max(0, i - 1)], p, KEY[i + 1], KEY[i + 2]];
  return [p, [0, 1].map(k => (9 * (p[k] + c[k]) - a[k] - e[k]) / 16)];
});
const T = 1.3;
const roofY = x => { for (let i = 6; i + 1 < LINE.length; i++) { const [a, u] = LINE[i], [c, v] = LINE[i + 1]; if (x <= c) return u + (v - u) * Math.max(0, x - a) / (c - a); } return LINE.at(-1)[1]; };
export const TOP = 18.9;

export function station() {
  const L = createLeveled({ matte: { rough: .5, metal: .12 }, glass: { rough: .15, metal: .4 }, emissive: [1, .86, .62], seed: 31 });
  place(L, F, L => {
    const { b, d } = L, rng = mulberry32(5), N = LINE.length;
    // Shell: outer skin, inner lining, front and back rims.
    const inn = LINE.map((p, i) => { const a = LINE[Math.max(0, i - 1)], c = LINE[Math.min(N - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = i === N - 1 ? .35 : T; return [p[0] + (c[1] - a[1]) / l * t, p[1] - (c[0] - a[0]) / l * t]; });
    for (let i = 0; i + 1 < N; i++) {
      const [p, q, r, s] = [LINE[i], LINE[i + 1], inn[i + 1], inn[i]], y0 = i ? 0 : -3;
      const P = ([x, y], z, k = 0) => [x, y + k, z], low = i ? 0 : y0;
      for (let k = 0; k < 3; k++) { const z0 = ZO + (ZB + .6 - ZO) * k / 3, z1 = ZO + (ZB + .6 - ZO) * (k + 1) / 3;
        b.pushQuad(0, P(p, z0, low), P(p, z1, low), P(q, z1), P(q, z0), (i + k) % 2 ? W : 0xd0d2cf); }
      b.pushQuad(0, P(s, ZO, low), P(r, ZO), P(r, ZF + .3), P(s, ZF + .3, low), i > 3 ? 0xc3c4c0 : W);
      for (const [z, f] of [[ZO, -1], [ZB + .6, 1]]) b.pushQuad(0, P(p, z, low), P(q, z), P(r, z), P(s, z, low), 0xdadbd8, [0, 0, f]);
      // Panel seams.
      for (let k = 1; k < 12; k++) { const z = ZO + (ZB - ZO) * k / 12; d.pushQuad(0, P(p, z - .05, .03), P(p, z + .05, .03), P(q, z + .05, .03), P(q, z - .05, .03), SEAM); }
      if (i) d.pushQuad(0, [p[0] - .05, p[1] + .035, ZO], [p[0] + .05, p[1] + .035, ZO], [p[0] + .05, p[1] + .035, ZB + .6], [p[0] - .05, p[1] + .035, ZB + .6], SEAM);
    }
    b.pushQuad(0, [57, 15.3, ZO], [57, 15.3, ZB + .6], [inn[N - 1][0], inn[N - 1][1], ZB + .6], [inn[N - 1][0], inn[N - 1][1], ZO], W, [1, 0, 0]);
    // Long roof lights on the lower half of the wave.
    for (const x of [-26, -12, 2, 16, 30]) { const y = Math.max(roofY(x), roofY(x + 5)) + .3; addBox(b, x, x + 5, y - .9, y, -20, 12, 0xc4c8c7); b.pushQuad(GLASS, [x + .3, y + .02, -19.6], [x + 4.7, y + .02, -19.6], [x + 4.7, y + .02, 11.6], [x + .3, y + .02, 11.6], GL2, [0, 1, 0]); for (let k = 1; k < 8; k++) ribbon(d, [[x + .3, y + .04, -19.6 + k * 3.9], [x + 4.7, y + .04, -19.6 + k * 3.9]], .12, W, { across: [0, 0, 1] }); }
    // City front: tall glass between white mullions, floor band at the concourse.
    const e = edge([X0 + .9, ZF], [X1, ZF], 1), n = 30, w = e.len / n, X = s => X0 + .9 + s;
    const H = s => (X(s) < -52 ? 11.8 : roofY(X(s))) - T + .1;
    for (let i = 0; i < n; i++) {
      const s0 = i * w, s1 = s0 + w, top = [H(s0), H(s1)], door = i === 7 || i === 15 || i === 23, lo = rng() < .75, up = rng() < .3;
      e.quad(b, s0, s1, .35, 5.1, 0, lo ? LIT : GL, lo ? GLOW : GLASS);
      const hi = 11.4, m = 6;
      e.quad(b, s0, s1, m, hi, 0, up ? LIT : i % 2 ? GL : GL2, up ? GLOW : GLASS);
      b.pushQuad(GLASS, e.p(s0, hi), e.p(s1, hi), e.p(s1, top[1]), e.p(s0, top[0]), i % 3 ? GL2 : GL, [0, 0, -1]);
      e.quad(b, s0 - .13, s0 + .13, 0, top[0], .24, W);
      for (const q of [-1, 1]) b.pushQuad(0, e.p(s0 + q * .13, 0, 0), e.p(s0 + q * .13, 0, .24), e.p(s0 + q * .13, top[0], .24), e.p(s0 + q * .13, top[0], 0), SEAM, [q, 0, 0]);
      for (const y of [2.6, 7.8, 9.6, 13.2, 15]) if (y < Math.min(...top) - .4 && !(door && y < 3)) e.quad(d, s0, s1, y - .05, y + .05, .06, SEAM);
      e.quad(d, s0 + w / 2 - .04, s0 + w / 2 + .04, .35, Math.min(...top), .05, SEAM);
    }
    e.bar(b, 0, e.len, -3, .35, 0, .3, STONE); e.bar(b, 0, e.len, 5.1, 6, -.1, .45, W);
    e.bar(b, 0, e.len, 11.2, 11.6, 0, .3, W);
    // Raking columns under the deep front eave.
    for (let i = 0; i < 9; i++) { const x = -45 + i * 11.4; if (i === 4) continue; for (const q of [-1, 1]) addStrut(b, [x, 0, ZF - 1.6], [x + q * 2.6, roofY(x + q * 2.6) - T, ZO + 1.2], .24, W); addBox(d, x - .5, x + .5, -.3, .35, ZF - 2.1, ZF - 1.1, STONE); }
    // Entrances with flat canopies.
    for (const i of [7, 15, 23]) { const s = (i + .5) * w, x = X(s);
      addBox(b, x - 5, x + 5, 3.5, 4, ZF - 6.4, ZF, 0xc9cbc8, 0, { bottom: true }); for (const q of [-4.5, 4.5]) addBox(b, x + q - .15, x + q + .15, 0, 3.5, ZF - 6, ZF - 5.7, GREY, 0, { top: false });
      addBox(b, x - 3.2, x + 3.2, 0, 3.4, ZF - 2.6, ZF, GL, GLASS); b.pushQuad(GLOW, [x - 1.5, .1, ZF - 2.64], [x + 1.5, .1, ZF - 2.64], [x + 1.5, 2.5, ZF - 2.64], [x - 1.5, 2.5, ZF - 2.64], LIT, [0, 0, -1]);
      for (const q of [-3.2, -1.5, 0, 1.5, 3.2]) addBox(d, x + q - .05, x + q + .05, 0, 3.4, ZF - 2.72, ZF - 2.6, W); addBox(d, x - 3.2, x + 3.2, 2.5, 2.65, ZF - 2.72, ZF - 2.6, W); }
    // Station name above the middle entrance, read from the city side.
    const name = '김천구미역', size = 2.7, tw = textWidth(name, size);
    addBox(b, X(15.5 * w) - tw / 2 - 1.2, X(15.5 * w) + tw / 2 + 1.2, 6.5, 10.9, ZF - 1.35, ZF - .3, 0x28405c, 0, { bottom: true });
    write(b, edge([X1, ZF - 1.4], [X0, ZF - 1.4], 1), name, { s: X1 - X(15.5 * w) - tw / 2, y: 7.35, size, hex: 0xf0ece0, w: .06, o: 0, bucket: GLOW });
    // East end wall and back wall with window bands.
    const E = edge([X1, ZF], [X1, ZB], 1), B = edge([X1, ZB], [X0 + 1, ZB], 1), te = roofY(X1) - T + .1;
    const band = (g, s0, s1, top, k) => { g.quad(b, s0, s1, -3, top, 0, 0xb4b8b7); for (const [y0, y1] of [[1.2, 4.2], [7, 10.2]]) if (y1 < top - .5) { g.quad(b, s0 + 1, s1 - 1, y0, y1, .04, y0 > 5 ? GL2 : GL, GLASS); g.bar(d, s0 + 1, s1 - 1, y0 - .15, y0, 0, .16, W); for (let i = 1; i < k; i++) { const s = s0 + 1 + (s1 - s0 - 2) * i / k; g.quad(d, s - .06, s + .06, y0, y1, .08, W); } } };
    const oE = E.p(0, 0, 1)[0] > X1 ? E : edge([X1, ZB], [X1, ZF], 1), oB = B.p(0, 0, 1)[2] > ZB ? B : edge([X0 + 1, ZB], [X1, ZB], 1);
    band(oE, 0, oE.len, te, 14);
    for (let i = 0; i < 13; i++) { const s0 = i * oB.len / 13, s1 = s0 + oB.len / 13, h = s => { const x = oB.p(s, 0)[0]; return (x < -52 ? 11.8 : roofY(x)) - T + .1; }; oB.quad(b, s0, s1, -3, 10.5, 0, i % 2 ? 0xb4b8b7 : 0xafb3b2); b.pushQuad(0, oB.p(s0, 10.5), oB.p(s1, 10.5), oB.p(s1, h(s1)), oB.p(s0, h(s0)), 0xbcc0be, [0, 0, 1]); oB.quad(b, s0 + .7, s1 - .7, 7, 9.8, .04, i % 3 ? GL2 : GL, GLASS); oB.quad(d, (s0 + s1) / 2 - .05, (s0 + s1) / 2 + .05, 7, 9.8, .08, W); }
    // Link wings toward the platforms.
    for (const [a, c, z, h] of [[-23.2, 5.6, 39.8, 11.2], [33.7, 51, 28.1, 9.6]]) {
      addBox(b, a - .4, c + .4, h - .5, h + .5, ZB, z + .4, 0xc2c5c3);
      const ring = [[[a, z], [a, ZB]], [[a, z], [c, z]], [[c, ZB], [c, z]]], dir = [[-1, 0], [0, 1], [1, 0]];
      ring.forEach(([p, q], k) => { let g = edge(p, q, 1); const m = g.p(0, 0, 1), o = g.p(0, 0, 0); if ((m[0] - o[0]) * dir[k][0] + (m[2] - o[2]) * dir[k][1] < 0) g = edge(q, p, 1); band(g, 0, g.len, h - .5, Math.round(g.len / 2.4)); if (k === 1) g.quad(b, 1, g.len - 1, h - 3, h - 1, .04, GL2, GLASS); });
      addBox(d, a + 3, a + 8, h + .5, h + 2.2, ZB + 3, ZB + 6, GREY); addBox(d, c - 6, c - 4, h + .5, h + 1.8, ZB + 2, ZB + 5, GREY);
    }
    // Forecourt: two covered walks joined in the middle, thin steel roofs.
    for (const [x0, x1, z0, z1] of [[-88.8, 28, -54, -50], [-88.8, 28, -42.8, -38.6], [-20.9, -.2, -50, -42.8]]) addBox(b, x0, x1, 3.6, 3.95, z0, z1, 0xc6cac9, 0, { bottom: true });
    for (let i = 0; i < 17; i++) { const x = -87 + i * 7.1; for (const z of [-52, -40.7]) { addBox(b, x - .11, x + .11, -1, 3.6, z - .11, z + .11, GREY, 0, { top: false }); for (const q of [-1, 1]) addStrut(d, [x, 2.7, z], [x, 3.6, z + q * 1.5], .06, GREY); if (i % 2) b.pushQuad(GLOW, [x + 2.4, 3.58, z - .14], [x + 4.6, 3.58, z - .14], [x + 4.6, 3.58, z + .14], [x + 2.4, 3.58, z + .14], LIT, [0, -1, 0]);
      if (i % 3 === 1) { addBox(d, x + 1.6, x + 3.6, .42, .5, z - .25, z + .25, 0x8a6a4a); for (const q of [1.8, 3.4]) addBox(d, x + q - .05, x + q + .05, 0, .42, z - .2, z + .2, DARK); } } }
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  return { L, coll: [c(X0, X1, ZF, ZB, 14), c(-23.2, 5.6, ZB, 39.8, 11), c(33.7, 51, ZB, 28.1, 9.6)], poly: [[-55, 20], [-55, -33], [-91, -37], [-91, -56], [30, -56], [30, -33], [58, -33], [58, 29], [33, 29], [33, 21], [7, 21], [7, 41], [-24, 41], [-24, 20]].map(p => at(F, p)) };
}
