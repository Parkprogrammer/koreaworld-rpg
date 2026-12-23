// Busan Central Bus Terminal, Nopo-dong (opened 20 September 2001).
// Facts: three floors; ground floor holds all departure and arrival platforms and food stalls, second floor the ticket
//   offices, third floor restaurants and offices; the front faces west to Jungang-daero.
//   https://ko.wikipedia.org/wiki/%EB%B6%80%EC%82%B0%EC%A2%85%ED%95%A9%EB%B2%84%EC%8A%A4%ED%84%B0%EB%AF%B8%EB%84%90
// Plan: OpenStreetMap outline (5,237 m2, front hall 49 x 26 m on a 78 x 51 m block), 18.5 m in the game map.
// Estimated: curved hall roof, facade bays, platform set-back and doors, canopy, stairs, roof plant, colours, lit rooms.
import { createLeveled, GLASS, GLOW, ribbon, slab, tube, walls } from '../leveled-kit.mjs';
import { lettering } from '../nampo/jamo.mjs';
import { blend, hash, steps } from './common.mjs';
import { frame, lip, skin } from './frame.mjs';

const PANEL = 0xc9cac6, PANEL2 = 0xb2b6b5, STONE = 0xa7a196, GLS = 0x4c6876, STEEL = 0xa9b0b2, DARK = 0x4d5356, BLUE = 0x46708f, METAL = 0x9aa5aa, CONC = 0x99968e;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .66, metal: .08 }, emissive: [1, .92, .76] }), { b, d } = L;
  // Local z faces the street (west-north-west), x runs along it to the south.
  const F = frame(108.2), { P, V, ring, box, line } = F, pane = (k, s, m = .15) => hash(k, s, 7) < m ? [0x80959a, GLOW] : [blend(GLS, 0x8ea6b0, hash(s, k) * .6), GLASS];
  const X = 38.9, Z0 = -42.9, Z1 = 8.1, G = 5.6, F2 = 10.8, TOP = 15.6;
  // Bus level: platform slab, waiting hall set back 6 m behind it, columns at the edge.
  box(b, -X, X, -7, .15, Z0, Z1, CONC); slab(b, ring(-X, X, Z0, Z1), G, 0xb0b1ac, { down: true });
  const hall = ring(-X + 6.5, X - 6.5, Z0 + 6.5, Z1);
  walls(hall, (e, i) => { if (i === 2) return; const n = Math.round(e.len / 4), w = e.len / n; e.quad(b, 0, e.len, 3.35, G, 0, PANEL2);
    for (let k = 0; k < n; k++) { const a = k * w, c = a + w, m = a + w / 2, [h, g] = pane(k, i + 11, .5); e.quad(b, a, c, .15, 3.35, 0, h, g); e.bar(b, a - .14, a + .14, .15, G, 0, .16, PANEL); for (const u of [.32, .5, .68]) e.quad(d, a + w * u - .035, a + w * u + .035, .15, u === .5 ? 2.5 : 3.35, .05, DARK); e.quad(d, a, c, 2.5, 2.6, .05, DARK);
      // Blank bay board over each door, lit from inside, with a steel frame.
      e.bar(b, m - 1.25, m + 1.25, 3.6, 4.35, .1, .5, k % 3 ? BLUE : 0x5c7d5a); e.quad(d, m - .95, m - .35, 3.72, 4.23, .515, 0xd4d4cc); e.quad(d, m - .2, m + 1, 3.88, 4.08, .515, 0xd4d4cc); } });
  for (const [x, zs] of [[-X + .9, 7], [X - .9, 7]]) for (let k = 0; k <= zs; k++) { const z = Z0 + .9 + k * (Z1 - Z0 - 1.8) / zs; box(b, x - .4, x + .4, .1, G, z - .4, z + .4, PANEL, { top: false }); box(d, x - .43, x + .43, .15, 1.15, z - .43, z + .43, 0xb79a3c, { top: false }); }
  for (let k = 1; k < 10; k++) { const x = -X + .9 + k * (2 * X - 1.8) / 10; box(b, x - .4, x + .4, .1, G, Z0 + .5, Z0 + 1.3, PANEL, { top: false }); box(d, x - .43, x + .43, .15, 1.15, Z0 + .47, Z0 + 1.33, 0xb79a3c, { top: false }); }
  for (let k = 0; k < 9; k++) { const z = Z0 + 4 + k * 5.2; for (const x of [-X + 3.4, X - 3.4]) { box(b, x - .08, x + .08, G - .1, G - .04, z, z + 2.4, 0xe4dfcf, { bucket: GLOW, bottom: true }); if (k % 2) { box(b, x + (x < 0 ? .8 : -1.4), x + (x < 0 ? 1.4 : -.8), .15, .58, z, z + 2.6, 0x7f8c93); } } }
  // Street side of the ground floor on both sides of the front hall.
  for (const [x0, x1] of [[-X, -23.4], [25.3, X]]) { const e = line([x0, Z1], [x1, Z1], [0, 1]), n = 3, w = e.len / n; e.quad(b, 0, e.len, -7, 3.1, .02, STONE); e.quad(b, 0, e.len, 3.1, G, 0, PANEL2); for (let k = 0; k < n; k++) { const [h, g] = pane(k, 71 + x0, .3); e.quad(b, (k + .15) * w, (k + .85) * w, 3.5, 5, .03, h, g); lip(d, e, (k + .12) * w, (k + .88) * w, 3.35, 3.5, .2, STEEL); for (const u of [.38, .62]) e.quad(d, (k + u) * w - .04, (k + u) * w + .04, 3.5, 5, .06, STEEL); } }
  // Upper floors: panel frames, long windows, a blue line between the storeys.
  walls(ring(-X, X, Z0, Z1), (e, i) => {
    const n = Math.round(e.len / 5.55), w = e.len / n, front = i === 2, hid = k => front && X - (k + 1) * w > -23.4 && X - k * w < 25.3;
    lip(b, e, -.35, e.len + .35, G - .55, G + .5, .35, PANEL, 0); e.quad(b, -.36, e.len + .36, G - .1, G + .15, .37, BLUE);
    for (let k = 0; k < n; k++) { if (hid(k)) continue; const a = k * w, c = a + w, stair = !front && (k === 1 || k === n - 2);
      if (stair) { e.bar(b, a, c, G + .5, TOP + 1.3, -.2, .5, PANEL2); for (let f = 0; f < 5; f++) { e.quad(b, a + 1.6, c - 1.6, G + 1.2 + f * 2, G + 2.6 + f * 2, .52, GLS, GLASS); } for (let y = G + 1.5; y < TOP + 1; y += 1.6) e.quad(d, a, c, y, y + .04, .512, 0x969b9a); continue; }
      e.quad(b, a, c, G + .5, G + 1.5, 0, PANEL); e.quad(b, a, c, F2 - .9, F2 + .7, 0, PANEL); e.quad(b, a, c, TOP - 1.3, TOP + 1, 0, PANEL);
      for (const [f, y0, y1] of [[0, G + 1.5, F2 - .9], [1, F2 + .7, TOP - 1.3]]) { const [h, g] = pane(k + f * 31, i, .16); e.quad(b, a, c, y0, y1, -.22, h, g); lip(d, e, a, c, y0 - .1, y0, .14, STEEL, -.22); for (const u of [.25, .5, .75]) e.quad(d, a + w * u - .045, a + w * u + .045, y0, y1, -.15, STEEL); e.quad(d, a, c, y0 + 1, y0 + 1.07, -.15, STEEL); }
      e.bar(b, a - .22, a + .22, G + .5, TOP + 1, -.22, .16, PANEL2); e.quad(d, a, c, F2 - .12, F2 - .08, .01, 0x969b9a); }
    lip(b, e, -.4, e.len + .4, TOP + .99, TOP + 1.4, .4, STEEL, -.35);
  });
  for (const x of [-X, X]) for (const z of [Z0, Z1]) box(b, x - .35, x + .35, G + .4, TOP + 1.05, z - .35, z + .35, PANEL2);
  walls(ring(-X + .35, X - .35, Z0 + .35, Z1 - .35), e => e.quad(b, 0, e.len, TOP, TOP + 1.4, 0, PANEL2)); slab(b, ring(-X, X, Z0, Z1), TOP + .02, 0x8f9492);
  // Roof: glazed ridge over the ticket hall, plant boxes, stair hut.
  for (const s of [1, -1]) skin(b, (u, t) => P(-20 + 40 * u, TOP + .7 + 2 * (1 - t), -12 + s * 4 * t), 10, 1, (u) => u % .2 < .1 ? 0x6d8996 : 0x7d98a3, [0, 1, 0], GLASS); box(b, -20.2, 20.2, TOP, TOP + .72, -16.2, -7.8, PANEL, { top: false }); for (const x of [-20, 20]) b.pushTri(0, P(x, TOP + .7, -16), P(x, TOP + 2.7, -12), P(x, TOP + .7, -8), PANEL, V(x, 0, 0)); for (let k = 0; k <= 20; k++) for (const s of [1, -1]) ribbon(d, [P(-20 + k * 2, TOP + 2.75, -12), P(-20 + k * 2, TOP + .75, -12 + s * 4)], .09, STEEL, { across: V(1, 0, 0) });
  for (const [x0, x1, z0, z1, h] of [[-32, -24, -34, -26, 2.8], [22, 33, -36, -29, 2.2], [-8, 4, -37, -32, 1.8]]) { box(b, x0, x1, TOP, TOP + h, z0, z1, 0xa9aeac); walls(ring(x0, x1, z0, z1), e => { for (let k = 1; k < 5; k++) e.quad(d, .4, e.len - .4, TOP + h * k / 5, TOP + h * k / 5 + .13, .03, 0x838b8b); }); }
  // Front hall: tall curtain wall under a shallow curved metal roof on slim struts.
  const A = -23.4, B = 25.3, C = (A + B) / 2, W = (B - A) / 2, ZF = 33.6, ov = 3.4, ry = x => 18.6 - 4.1 * ((x - C) / (W + ov)) ** 2, N = 10;
  box(b, A, B, -7, 3.8, Z1, ZF, STONE);
  for (const x of [A, B]) { const s = Math.sign(x - C), e = line([x, Z1], [x, ZF], [s, 0]); e.quad(b, 0, e.len, 3.8, 5.2, 0, PANEL2); const n = 5, w = e.len / n; for (let k = 0; k < n; k++) { const [h, g] = pane(k, 41 + s, .2); e.quad(b, k * w, (k + 1) * w, 5.2, 9.2, -.15, h, g); e.quad(b, k * w, (k + 1) * w, 9.2, 10.2, 0, PANEL); const [h2, g2] = pane(k + 9, 41 + s, .2); e.quad(b, k * w, (k + 1) * w, 10.2, 13.2, -.15, h2, g2); e.bar(b, k * w - .2, k * w + .2, 3.8, 14.8, -.15, .2, PANEL); for (const u of [.33, .66]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, 5.2, 13.2, -.08, STEEL); } e.quad(b, 0, e.len, 13.2, ry(x), 0, PANEL); }
  { const e = line([A, ZF], [B, ZF], [0, 1]), n = 14, w = e.len / n, dir = e.p(1, 0)[0] - e.p(0, 0)[0] === (P(1, 0, 0)[0] - P(0, 0, 0)[0]) ? 1 : 1;
    for (let k = 0; k < n; k++) { const a = k * w, c = a + w, xa = A + a, xc = A + c; for (const [r, y0, y1] of [[0, 3.8, 6.8], [1, 7.6, 9.8], [2, 10, 11.9], [3, 12.1, 14]]) { const [h, g] = pane(k + r * 17, 55, r ? .2 : .55); e.quad(b, a, c, y0, y1, 0, h, g); } b.pushQuad(GLASS, e.p(a, 14.2, 0), e.p(a, ry(xa) - .4, 0), e.p(c, ry(xc) - .4, 0), e.p(c, 14.2, 0), blend(GLS, 0x7e98a4, hash(k, 3)), V(0, 0, 1)); e.quad(b, a, c, 6.8, 7.6, .05, PANEL); for (const y of [9.8, 11.9, 14]) e.quad(b, a, c, y, y + .2, .04, STEEL); if (k) e.bar(k % 2 ? d : b, a - .09, a + .09, 3.8, ry(xa) - .4, 0, .22, k % 2 ? STEEL : PANEL); e.quad(d, a + w / 2 - .03, a + w / 2 + .03, 3.8, 14, .05, STEEL); }
    for (const [s0, s1] of [[-.4, 1.2], [e.len - 1.2, e.len + .4]]) e.bar(b, s0, s1, -7, 14.4, -.5, .5, PANEL);
    // Canopy with the terminal name standing on it, doors and stairs below.
    e.bar(b, 9, e.len - 9, 6.75, 7.35, 0, 5.2, PANEL2); e.quad(b, 9, e.len - 9, 6.9, 7.2, 5.215, BLUE); for (const s of [10.5, 24.35, e.len - 10.5]) { tube(b, [e.p(s, -2, 4.6), e.p(s, 6.8, 4.6)], .24, STEEL, { sides: 8 }); ribbon(d, [e.p(s, 7.35, 4.9), e.p(s, 10, .1)], .09, STEEL); } for (let k = 0; k < 6; k++) { const s = 11.5 + k * 4.6; b.pushQuad(GLOW, e.p(s, 6.73, 2), e.p(s + 2, 6.73, 2), e.p(s + 2, 6.73, 2.5), e.p(s, 6.73, 2.5), 0xe4dfcf, [0, -1, 0]); }
    for (const s of [16, 24.35, 32.7]) { e.quad(b, s - 2.4, s + 2.4, 3.8, 6.5, .1, 0x80959a, GLOW); for (let k = 0; k <= 4; k++) e.bar(d, s - 2.4 + k * 1.2 - .05, s - 2.4 + k * 1.2 + .05, 3.8, 6.5, .1, .22, DARK); e.quad(d, s - 2.4, s + 2.4, 6, 6.12, .16, DARK); }
    lettering(b, '부산종합버스터미널', 1.75, (u, v) => P(C + u, 7.6 + v, ZF + 5.05), 0xd8d6cc, { weight: .15, bucket: GLOW }); lettering(d, '부산종합버스터미널', 1.75, (u, v) => P(C + u, 7.6 + v, ZF + 4.92), 0x2b4d66, { weight: .15 });
    steps(b, e, 9.5, e.len - 9.5, 3.8, 9, .4, 0xb0aaa0, 0); for (const s of [9.5, 19.9, 28.8, e.len - 9.5]) { ribbon(b, [e.p(s, 4.75, 0), e.p(s, 3.85, 1.7)], .07, STEEL); for (const [y, o] of [[3.8, .1], [2.95, 1.65]]) ribbon(d, [e.p(s, y, o), e.p(s, y + .92, o)], .06, STEEL, { across: V(1, 0, 0) }); } }
  { const z0 = Z1 - 1.2, z1 = ZF + 4.6, fn = (o, zz0 = z0, zz1 = z1) => (u, t) => { const x = A - ov + (B - A + 2 * ov) * u; return P(x, ry(x) + o, zz0 + (zz1 - zz0) * t); };
    skin(b, fn(.35), N, 1, METAL); skin(b, fn(-.25), N, 1, 0xb9bcb8, [0, -1, 0]); for (const [z, s] of [[z0, -1], [z1, 1]]) skin(b, (u, t) => { const x = A - ov + (B - A + 2 * ov) * u; return P(x, ry(x) - .35 + .8 * t, z); }, N, 1, PANEL, V(0, 0, s)); for (const x of [A - ov, B + ov]) line([x, z0], [x, z1], [Math.sign(x - C), 0]).quad(b, 0, z1 - z0, ry(x) - .35, ry(x) + .45, 0, PANEL);
    for (let k = 1; k < 28; k++) { const x = A - ov + (B - A + 2 * ov) * k / 28; ribbon(d, [P(x, ry(x) + .42, z0), P(x, ry(x) + .42, z1)], .1, 0x7f8b90, { across: V(1, 0, 0) }); }
    for (let k = 0; k < 8; k++) { const x = A + .4 + k * (B - A - .8) / 7; ribbon(b, [P(x, 13.9, ZF + .25), P(x, ry(x) - .25, z1 - .6)], .2, PANEL, { across: V(1, 0, 0) }); ribbon(d, [P(x, ry(x) - .32, z1 - .5), P(x, ry(x) - .32, ZF)], .22, PANEL2); }
    const back = line([A - ov, z0 + .4], [B + ov, z0 + .4], [0, -1]); for (let k = 0; k < N; k++) { const x0 = A - ov + (B - A + 2 * ov) * k / N, x1 = x0 + (B - A + 2 * ov) / N; b.pushQuad(0, P(x0, TOP - 1, z0 + .4), P(x0, ry(x0), z0 + .4), P(x1, ry(x1), z0 + .4), P(x1, TOP - 1, z0 + .4), PANEL2, V(0, 0, -1)); } }
  return L;
}
