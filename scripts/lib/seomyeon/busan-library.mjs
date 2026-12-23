// Busan Library, Deokpo-dong (opened November 2020): a square white volume lifted on columns.
// Facts: 2 floors below and 4 above ground, 16,305 m2; ground level opened on pilotis so the square mass seems to float;
//   softly curved curtain wall at the main hall; roof garden on the fourth floor; DA Group and ING, by competition.
//   https://www.ytn.co.kr/_ln/0128_202106181640416645
//   Glass front over the full height. https://www.busan.com/view/busan/view.php?code=2021020318503464891
// Plan: the 63 x 64.5 m square outline, 21 m high, of OpenStreetMap 200 m from Deokpo station (matched by size and form).
// Compared by eye with public aerial imagery (nothing stored): higher roof block with solar panels standing out over the
//   south front, sunken brown roof terraces on both sides of it, square light well, two dark courts, second panel field.
// Estimated: which side holds the curved wall, column grid, fin spacing, window pattern, heights on the roof, colours, lit rooms.
import { createLeveled, GLASS, GLOW, addBlob, ribbon, slab, tube, walls } from '../leveled-kit.mjs';
import { lettering } from '../nampo/jamo.mjs';
import { blend, hash } from './common.mjs';
import { frame, lip } from './frame.mjs';

const WHITE = 0xd3d1ca, PANEL = 0xc6c4bc, FIN = 0xdad7ce, GREY = 0x9b9c98, DARK = 0x54595b, GLS = 0x4f6873, WOOD = 0xa9835b, PAVE = 0xaaa69c, STEEL = 0xa7adae;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .68, metal: .05 }, emissive: [1, .9, .72] }), { b, d } = L;
  const F = frame(10.6), { P, V, T, ring, box } = F, X = 31.5, Z = 32.25, G = 4.9, FH = 4.7, TOP = 21;
  const pane = (k, s, m = .16) => hash(k, s, 5) < m ? [0x7b8f94, GLOW] : [blend(GLS, 0x8ba4ad, hash(s, k) * .7), GLASS];
  // Curved front wall: x along the front, cut back from the front plane.
  const C0 = -24, C1 = 13, cut = x => { const t = (x - C0) / (C1 - C0); return t <= 0 || t >= 1 ? 0 : 7.2 * Math.sin(Math.PI * t) ** 1.25 * (1 - .25 * Math.sin(2 * Math.PI * t)); };
  const arc = Array.from({ length: 19 }, (_, k) => { const x = C0 + (C1 - C0) * k / 18; return [x, Z - .3 - cut(x)]; });
  // Ground floor, set back under the mass, and the open floor around it.
  box(b, -X, X, -3, .14, -Z, Z, PAVE); for (let k = 1; k < 7; k++) { ribbon(d, [P(-X + k * 9, .155, Z), P(-X + k * 9, .155, Z - 6)], .08, GREY, { across: V(1, 0, 0) }); }
  const gr = [-26, 26, -Z + 4, 19.5];
  walls(ring(...gr), (e, i) => { const n = Math.round(e.len / 4.4), w = e.len / n; for (let k = 0; k < n; k++) { const solid = (i === 0 && k % 3) || hash(i, k, 9) < .16, [h, m] = pane(k, i + 30, .42);
    e.quad(b, k * w, (k + 1) * w, .14, G, 0, solid ? (k % 2 ? WOOD : PANEL) : h, solid ? 0 : m); if (!solid) { for (const u of [0, .5]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, .14, G, .05, DARK); e.quad(d, k * w, (k + 1) * w, 2.75, 2.83, .05, DARK); } else for (let q = .55; q < w; q += .55) e.quad(d, k * w + q, k * w + q + .03, .14, G, .015, GREY); } });
  const under = [[-X, -Z], [X, -Z], [X, Z], [C1, Z], ...arc.slice().reverse(), [C0, Z], [-X, Z]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .01);
  slab(b, F.poly(under), G, 0xb9b6ad, { down: true });
  const col = (x, z, y1 = G, r = .42) => tube(b, [P(x, -3, z), P(x, y1, z)], r, WHITE, { sides: 8 });
  for (let k = 0; k <= 7; k++) { const x = -29.4 + k * 8.4; if (Math.abs(x + 5) > 15) col(x, Z - 2.1); if (k % 2 === 0) col(x, -Z + 2.1); } for (let k = 1; k < 7; k++) for (const s of [-1, 1]) col(s * 29.4, -Z + 2.1 + k * 8.6);
  for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) { const x = -27 + k * 8.4, z = 24 + j * 4; if (z > Z - cut(x) - 1.5) continue; box(b, x, x + 1.6, G - .05, G - .01, z, z + .16, 0xe2d8c0, { bucket: GLOW, bottom: true }); }
  // Upper mass: glass bays and blank panels behind thin white fins, between floor lines.
  walls(ring(-X, X, -Z, Z), (e, i) => {
    const n = 14, w = e.len / n, front = i === 2, x = s => front ? X - s : 0;   // the front edge runs from right to left
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w; if (front && x(c) > C0 - .3 && x(a) < C1 + .3) continue;
      for (let f = 0; f < 3; f++) { const y = G + .5 + f * FH, r = hash(i, k >> 1, f, 3), blank = r < .3, [h, m] = pane(k + f * 20, i, .13); e.quad(b, a, c, y, y + FH - .5, blank ? 0 : -.3, blank ? (k % 2 ? WHITE : PANEL) : h, blank ? 0 : m); if (!blank) { e.quad(d, a, c, y + 1, y + 1.08, -.24, STEEL); for (const s of [a, c]) d.pushQuad(0, e.p(s, y, 0), e.p(s, y + FH - .5, 0), e.p(s, y + FH - .5, -.3), e.p(s, y, -.3), PANEL); } else e.quad(d, a, c, y + 2.05, y + 2.09, .012, GREY); }
      const fins = 3; for (let q = 0; q < fins; q++) { const s = a + (q + .5) * w / fins, y0 = G + .5 + (hash(i, k, q) < .25 ? FH : 0), y1 = TOP - 2 - (hash(q, k, i) < .22 ? FH : 0); b.pushQuad(0, e.p(s, y0, 0), e.p(s, y1, 0), e.p(s, y1, .55), e.p(s, y0, .55), FIN, [e.dx, 0, e.dz]); e.quad(d, s - .05, s + .05, y0, y1, .55, WHITE); }
    }
    const spans = front ? [[0, X - C1], [X - C0, e.len]] : [[0, e.len]];
    for (const [s0, s1] of spans) for (let f = 0; f < 3; f++) lip(b, e, s0, s1, G + f * FH, G + .5 + f * FH, .12, WHITE, -.35);
    lip(b, e, -.6, e.len + .6, TOP - 2, TOP - .01, .6, WHITE, -.4); e.quad(d, -.6, e.len + .6, TOP - 1.9, TOP - 1.84, .615, GREY);
  });
  // Corners where fins would leave gaps: slim white piers.
  for (const [x, z] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z]]) box(b, x - .25, x + .25, G, TOP - 1.9, z - .25, z + .25, WHITE);
  for (const x of [C0, C1]) box(b, x - .3, x + .3, G, TOP - 2, Z - 1.2, Z + .15, WHITE);
  // Curved curtain wall, from the ground to the roof band, with floor lines and thin mullions.
  for (let k = 0; k < 18; k++) {
    const e = F.line(arc[k], arc[k + 1], [0, 1]); for (let f = 0; f < 4; f++) { const y0 = f ? G + (f - 1) * FH + .35 : .14, y1 = f ? G + f * FH : G, [h, m] = pane(k, 60 + f, .34); e.quad(b, 0, e.len, y0, f === 3 ? TOP - 2 : y1, 0, h, m); if (f) e.quad(b, 0, e.len, y0 - .35, y0, .05, 0xb7bdbd); for (let q = 1; q < 3; q++) e.quad(d, 0, e.len, y0 + q * 1.5, y0 + q * 1.5 + .06, .04, STEEL); }
    const at = e.p(0, 0, 0), n = e.p(0, 0, .3); b.pushQuad(0, [at[0], .14, at[2]], [at[0], TOP - 2, at[2]], [n[0], TOP - 2, n[2]], [n[0], .14, n[2]], FIN, [e.dx, 0, e.dz]); e.quad(d, e.len / 2 - .04, e.len / 2 + .04, .14, TOP - 2, .06, STEEL);
  }
  slab(b, F.poly([...arc, [C1, Z + .5], [C0, Z + .5]]), TOP - 2, 0xb9b6ad, { down: true });
  // Two slim columns stand in front of the curve; entrance with a flat canopy and the name.
  for (const x of [-15.5, -5.5, 4.5]) col(x, Z - 1, TOP - 2, .36);
  { const z = Z - 7.9, e = F.line([-10.5, z + .9], [-.5, z + .9], [0, 1]); box(b, -10.5, -.5, 3.1, 3.4, z - .5, z + 3.6, DARK, { bottom: true }); box(b, -9.5, -1.5, 3.06, 3.09, z + 2.2, z + 2.4, 0xe2d8c0, { bucket: GLOW, bottom: true }); e.quad(b, 1, e.len - 1, .14, 3.1, 0, 0x7b8f94, GLOW); for (let k = 0; k <= 5; k++) e.bar(d, 1 + k * 1.6 - .05, 1 + k * 1.6 + .05, .14, 3.1, 0, .1, DARK); for (const x of [-10.5, -.5]) box(b, x - .08, x + .08, .1, 3.1, z - .2, z + 1, DARK); }
  lettering(b, '부산도서관', 1.25, (u, v) => P(21.6 + u, TOP - 1.65 + v, Z + .64), DARK, { weight: .13 });
  // Roof: parapet, pale gravel, sunken terraces, light well and courts.
  const y = TOP - 1.1, inner = ring(-X + .4, X - .4, -Z + .4, Z - .4), GRAVEL = 0xa0977f, EARTH = 0x8c5f45, PV = 0x5f717d;
  const wells = [[-29.5, -14.6, 12.2, 28, y - 3.6, EARTH], [6.2, 29, 12.2, 28.8, y - 3.6, EARTH], [-20.4, -12.4, -16, -7.8, y - 9, 0x3d4a45], [12.6, 30.4, 3.2, 9.4, y - 6, 0x46534f], [-30.4, -12.6, 4, 7.6, y - 6, 0x46534f]];
  walls(inner, e => e.quad(b, 0, e.len, y, TOP, 0, PANEL)); slab(b, ring(-X - .6, X + .6, -Z - .6, Z + .6), TOP, WHITE, { holes: [inner] }); slab(b, inner, y, GRAVEL, { holes: wells.map(([x0, x1, z0, z1]) => ring(x0, x1, z0, z1)) });
  wells.forEach(([x0, x1, z0, z1, f, hex], k) => { const q = ring(x0, x1, z0, z1), o = ring(x0 - .45, x1 + .45, z0 - .45, z1 + .45); slab(b, q, f, hex); walls(q, e => { e.quad(b, 0, e.len, f, y + .5, 0, k < 2 ? 0xb9b5a9 : 0x8f9592); if (k > 1) { const n = Math.round(e.len / 2); for (let c = 0; c < n; c++) e.quad(d, c * e.len / n + .15, (c + 1) * e.len / n - .15, f + 1, y - .7, -.05, GLS, GLASS); } }); slab(b, o, y + .5, WHITE, { holes: [q] }); walls(o, e => e.quad(b, 0, e.len, y, y + .5, 0, WHITE)); });
  // Planting, benches and tables on the terraces, and pale paving toward the parapet.
  for (const [x0, x1, z0, z1] of [[-29.4, -26, 12.4, 27.8], [6.4, 14.6, 12.4, 28.6]]) slab(b, ring(x0, x1, z0, z1), y - 3.56, x0 < 0 ? 0xb1aa9a : 0x6f5341);
  for (const [x, z, s] of [[-22, 15, 1], [-20, 21, 2], [-23, 25.5, 3], [19, 16, 4], [24, 21, 5], [18, 25, 6]]) { box(b, x - 1.8, x + 1.8, y - 3.6, y - 3.1, z - .9, z + .9, WHITE); for (let k = 0; k < 3; k++) { const p = P(x - 1.1 + k * 1.1, y - 2.8, z); addBlob(d, { x: p[0], y: p[1], z: p[2], rx: .7, ry: .55, rz: .65, shadeHex: 0x4d6341, midHex: 0x637c4d, sunHex: 0x839a5e, sub: 0, jit: .1, flattenBottom: .5, seed: 60 + k + s * 20 }); } }
  for (const [x, z] of [[9, 16], [11.5, 18.4], [9.4, 21], [11.8, 23.6]]) { box(b, x - .5, x + .5, y - 2.9, y - 2.84, z - .5, z + .5, WHITE); box(d, x - .05, x + .05, y - 3.6, y - 2.9, z - .05, z + .05, DARK, { top: false }); }
  // Open white beams along the west and south-east rims.
  for (let k = 0; k < 9; k++) box(b, 6.6 + k * 2.75, 7 + k * 2.75, TOP - .3, TOP, 29.2, 31.9, WHITE, { bottom: true }); for (let k = 0; k < 6; k++) box(b, 29.4, 31.2, TOP - .3, TOP, 12.6 + k * 2.8, 13 + k * 2.8, WHITE, { bottom: true });
  for (const [x0, x1, z0, z1, n, v] of [[-30.4, -28.2, -26, -6, 14, 1], [-30.4, -12, -31, -28, 14, 0], [8, 28, -31, -27.4, 15, 0]]) { slab(b, ring(x0, x1, z0, z1), y + .05, 0x565f5c); for (let k = 0; k <= n; k++) v ? box(b, x0, x1, y + .2, y + .5, z0 + (z1 - z0) * k / n - .12, z0 + (z1 - z0) * k / n + .12, 0xb9bbb6) : box(b, x0 + (x1 - x0) * k / n - .12, x0 + (x1 - x0) * k / n + .12, y + .2, y + .5, z0, z1, 0xb9bbb6); }
  // Raised block over the entrance: glazed front, white frame, solar panels on top.
  const panels = (x0, x1, z0, z1, h, nx, nz) => { slab(b, ring(x0, x1, z0, z1), h, PV); for (let k = 1; k < nx; k++) slab(b, ring(x0 + (x1 - x0) * k / nx - .07, x0 + (x1 - x0) * k / nx + .07, z0, z1), h + .03, 0x9fa9ad); for (let k = 1; k < nz; k++) slab(d, ring(x0, x1, z0 + (z1 - z0) * k / nz - .04, z0 + (z1 - z0) * k / nz + .04), h + .04, 0x8d999f); };
  { const [x0, x1, z0, z1, q0, q1] = [-14.4, 6, 12, Z + 3.4, TOP - 6.6, TOP + 4], q = ring(x0, x1, z0, z1);
    walls(q, (e, i) => { e.quad(b, 0, e.len, i === 2 ? q0 : TOP - 1.2, q1, 0, i === 2 ? WHITE : PANEL); if (i === 2) { const n = 7, w = (e.len - 1.6) / n; for (let k = 0; k < n; k++) for (let f = 0; f < 3; f++) { const [h, m] = pane(k, 90 + f, .3); e.quad(b, .8 + k * w + .06, .8 + (k + 1) * w - .06, q0 + .8 + f * 3.1, q0 + 3.7 + f * 3.1, .04, h, m); e.quad(d, .8 + (k + .5) * w - .04, .8 + (k + .5) * w + .04, q0 + .8 + f * 3.1, q0 + 3.7 + f * 3.1, .07, STEEL); } } else for (let k = 1; k < 12; k++) e.quad(d, e.len * k / 12 - .03, e.len * k / 12 + .03, TOP, q1 - .4, .02, GREY); });
    box(b, x0, x1, q0, q1, Z - .2, z1 - .02, PANEL, { bottom: true, top: false }); slab(b, q, q1 + .3, WHITE, { holes: [ring(x0 + .7, x1 - .7, z0 + .7, z1 - .7)] }); walls(q, e => e.quad(b, 0, e.len, q1, q1 + .3, 0, WHITE)); panels(x0 + .7, x1 - .7, z0 + .7, z1 - .7, q1 + .1, 13, 12); }
  { const [x0, x1, z0, z1] = [12, 29.6, -23.6, -14.6]; box(b, x0, x1, y, y + 2.4, z0, z1, WHITE); panels(x0 + .5, x1 - .5, z0 + .5, z1 - .5, y + 2.46, 11, 5); for (const x of [15, 22]) box(d, x, x + 1, y, y + 2, z1, z1 + .04, DARK); }
  // Plant units between the panel fields.
  for (let k = 0; k < 6; k++) { box(b, -6 + k * 2.7, -4.2 + k * 2.7, y, y + 1.6, -21.6 + (k % 2) * 2.4, -19.8 + (k % 2) * 2.4, 0xb9bdba); box(d, -5.6 + k * 2.7, -4.6 + k * 2.7, y + 1.6, y + 1.7, -21.2 + (k % 2) * 2.4, -20.2 + (k % 2) * 2.4, DARK); }
  // Steps, seats and lamps on the open ground.
  for (const x of [-22, 8, 16]) { box(b, x, x + 4, 0, .5, Z - 1.6, Z - .9, WHITE); box(d, x, x + 4, .5, .56, Z - 1.62, Z - .88, WOOD); }
  return L;
}
