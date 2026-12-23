// Ski base of the resort at Wondong-myeon, Yangsan: ski house and the foot of a chair lift.
// Published: ski resort in the hills at Eosil-ro 1206, about 550 to 700 m up (tour listing at
// info.koreacharts.com/tour/324429). The long resort hotel south of it is the mapped OpenStreetMap
// footprint (ODbL) and stays as it is; the base stands on the flat valley floor in front of it.
// Estimated: everything about the ski house and the lift: plan 34 by 14 m, gables, stone and timber walls,
// terrace, racks, lift station, tower, chairs and colours. No brand lettering.
// Frame: x along the house, +z toward the lift line (east).
import { createLeveled, addBox, addStrut, addPolyFrustum, lathe, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone, rubble, lamp } from './parts.mjs';

export const F = { ry: Math.PI / 2 };
const STONE = 0x9f9587, PLASTER = 0xd3ccbc, WOOD = 0x855d40, ROOF = 0x6b4439, DARK = 0x3a4043, STEEL = 0x959ea1, GREEN = 0x3d6d63, GLASS = 0x4c626d;

/** Gable roof turned so its ridge runs along z, open at zb where it meets the main roof. */
function crossGable({ b, d }, cx, w, y0, y1, zf, zb, o = .9) {
  for (const s of [-1, 1]) { const N = [s * (y1 - y0), w, 0], x = cx + s * (w + o), k = (y1 - y0) / w, yo = y0 - o * k;
    b.pushQuad(0, [x, yo + .24, zf], [x, yo + .24, zb], [cx, y1 + .24, zb], [cx, y1 + .24, zf], ROOF, N); b.pushQuad(0, [x, yo, zf], [x, yo, zf - 2.2], [cx, y1, zf - 2.2], [cx, y1, zf], 0xa27a58, N.map(v => -v)); b.pushQuad(0, [x, yo, zf], [x, yo + .24, zf], [cx, y1 + .24, zf], [cx, y1, zf], 0x5c3d2c, [0, 0, 1]); b.pushQuad(0, [x, yo, zf], [x, yo + .24, zf], [x, yo + .24, zb], [x, yo, zb], 0x4d342a, [s, 0, 0]);
    for (let z = zf - .7; z > zb + 3; z -= .7) d.pushQuad(0, [x, yo + .25, z], [x, yo + .25, z + .05], [cx, y1 + .25, z + .05], [cx, y1 + .25, z], tone(ROOF, .8), N); }
}
/** Four seat chair hanging from the rope at y, seats facing dir along z. */
function chair({ b, d }, x, y, z, dir) {
  addStrut(b, [x, y, z], [x, y - 2.3, z - dir * .25], .045, STEEL); ribbon(b, [[x - 1.05, y - 2.3, z - dir * .28], [x + 1.05, y - 2.3, z - dir * .28]], .1, STEEL);
  addBox(b, x - 1, x + 1, y - 3.12, y - 3.02, z - .25, z + .25, GREEN, 0, { bottom: true }); addBox(b, x - 1, x + 1, y - 3, y - 2.45, z - dir * .3 - .03, z - dir * .3 + .03, GREEN, 0, { bottom: true });
  for (const s of [-1, 1]) { ribbon(b, [[x + s * 1.02, y - 2.3, z - dir * .28], [x + s * 1.02, y - 3.1, z - dir * .28], [x + s * 1.02, y - 3.1, z + dir * .3]], .07, STEEL); ribbon(d, [[x + s * 1.02, y - 2.7, z - dir * .28], [x + s * 1.02, y - 2.75, z + dir * .4]], .05, STEEL); } ribbon(d, [[x - 1.02, y - 2.75, z + dir * .4], [x + 1.02, y - 2.75, z + dir * .4]], .05, STEEL);
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .04 }, emissive: [1, .77, .46], seed: 55 });
  place(L, F, L => {
    const { b, d } = L, X = 17, Z = 7, G = 3.7, H = 6.9, RIDGE = 12.2, fc = faces(-X, X, -Z, Z), [f, r, k, l] = fc;
    // Stone ground floor, plaster and timber upper floor.
    fc.forEach((e, i) => { e.quad(b, 0, e.len, -4, 0, .06, tone(STONE, .82)); rubble(L, e, { y0: 0, y1: G - .1, course: .5, len: .95, hex: STONE, seed: 20 + i }); e.quad(b, 0, e.len, G - .1, H + (i % 2 ? 0 : .3), 0, PLASTER); e.bar(b, 0, e.len, G - .22, G + .08, 0, .16, WOOD);
      for (let s = 0; s <= e.len + .01; s += e.len / (i % 2 ? 4 : 10)) e.bar(b, Math.max(0, s - .1), Math.min(e.len, s + .1), G + .08, H, 0, .07, WOOD); });
    const row = (e, n, skip, lit, y0, y1, w) => { const g = e.len / n; for (let j = 0; j < n; j++) { if (skip(j)) continue; const s = (j + .5) * g; glazing(L, e, { s0: s - w, s1: s + w, y0, y1, n: 2, o: .04, glass: GLASS, frame: 0x54433a, lit: q => lit(j) && q === 0, rows: [.7], near: e === k }); e.bar(b, s - w - .1, s + w + .1, y0 - .13, y0, 0, .16, 0xc9c0af); } };
    const mid = j => j > 2 && j < 7; row(f, 10, mid, j => j === 1 || j === 8, .9, 2.9, 1.15); row(f, 10, mid, j => j === 2, G + .9, H - .5, 1.05); row(k, 10, j => j % 3 === 1, j => j === 3, 1.1, 2.9, 1); row(k, 10, () => false, j => j === 5, G + .9, H - .5, 1.05); for (const e of [r, l]) { row(e, 4, () => false, j => j === 1, .9, 2.9, 1.15); row(e, 4, () => false, () => false, G + .9, H - .5, 1.05); }
    // Main roof, steep, with timber gable ends and two chimneys.
    const E = 1.1, sl = (RIDGE - H) / Z, ye = H - E * sl, XR = X + 1.1; for (const s of [-1, 1]) { const N = [0, Z, s * (RIDGE - H)]; b.pushQuad(0, [-XR, ye + .26, s * (Z + E)], [XR, ye + .26, s * (Z + E)], [XR, RIDGE + .26, 0], [-XR, RIDGE + .26, 0], ROOF, N); b.pushQuad(0, [-XR, ye, s * (Z + E)], [XR, ye, s * (Z + E)], [XR, H, s * Z], [-XR, H, s * Z], 0xa27a58, N.map(v => -v)); b.pushQuad(0, [-XR, ye, s * (Z + E)], [XR, ye, s * (Z + E)], [XR, ye + .26, s * (Z + E)], [-XR, ye + .26, s * (Z + E)], 0x4d342a, [0, 0, s]);
      for (const x of [-1, 1]) { b.pushQuad(0, [x * XR, ye, s * (Z + E)], [x * XR, ye + .26, s * (Z + E)], [x * XR, RIDGE + .26, 0], [x * XR, RIDGE, 0], 0x5c3d2c, [x, 0, 0]); b.pushQuad(0, [x * XR, ye, s * (Z + E)], [x * X, ye, s * (Z + E)], [x * X, RIDGE, 0], [x * XR, RIDGE, 0], 0xa27a58, N.map(v => -v)); }
      for (let j = 1; j < 14; j++) { const t = j / 14, z = s * (Z + E) * (1 - t), y = ye + .268 + (RIDGE - ye) * t; if (s > 0) { d.pushQuad(0, [-XR, y, z], [-7, y, z], [-7, y + .03, z - .04], [-XR, y + .03, z - .04], tone(ROOF, .72), N); d.pushQuad(0, [7, y, z], [XR, y, z], [XR, y + .03, z - .04], [7, y + .03, z - .04], tone(ROOF, .72), N); } else d.pushQuad(0, [-XR, y, z], [XR, y, z], [XR, y + .03, z + .04], [-XR, y + .03, z + .04], tone(ROOF, .72), N); } }
    addBox(b, -XR, XR, RIDGE + .2, RIDGE + .36, -.17, .17, 0x5c3d2c); for (const s of [-1, 1]) { b.pushTri(0, [s * X, H, -Z], [s * X, H, Z], [s * X, RIDGE, 0], WOOD, [s, 0, 0]); for (let z = -6.4; z < 6.6; z += .5) d.pushQuad(0, [s * (X + .012), H, z], [s * (X + .012), H, z + .04], [s * (X + .012), RIDGE - Math.abs(z) * sl - .05, z + .04], [s * (X + .012), RIDGE - Math.abs(z) * sl - .05, z], tone(WOOD, .7), [s, 0, 0]); addBox(b, s > 0 ? X : -X - .06, s > 0 ? X + .06 : -X, H + 1, H + 2.7, -.9, .9, GLASS); for (const z of [-.95, -.03, .87]) addBox(b, s > 0 ? X : -X - .12, s > 0 ? X + .12 : -X, H + .9, H + 2.8, z, z + .08, 0xc9c0af); }
    for (const x of [-11.5, 11.8]) { addBox(b, x - .7, x + .7, 8, 13.4, -2.4, -1.2, STONE); addBox(b, x - .85, x + .85, 13.4, 13.62, -2.55, -1.05, 0xbab2a3); }
    // Two shed dormers on the front roof.
    for (const x of [-11.9, 11.9]) { addBox(b, x - 1.7, x + 1.7, 7.4, 9.3, 2, 5.4, WOOD); b.pushQuad(0, [x - 2, 9.2, 5.9], [x + 2, 9.2, 5.9], [x + 2, 10.55, 1.6], [x - 2, 10.55, 1.6], ROOF, [0, 4, 1.2]); b.pushQuad(0, [x - 2, 9.02, 5.9], [x + 2, 9.02, 5.9], [x + 2, 9.2, 5.9], [x - 2, 9.2, 5.9], 0x4d342a, [0, 0, 1]); for (const s of [-1, 1]) b.pushTri(0, [x + s * 2, 9.02, 5.9], [x + s * 2, 10.55, 1.6], [x + s * 2, 9.02, 2.8], WOOD, [s, 0, 0]); b.pushQuad(1, [x - 1.3, 7.95, 5.43], [x + 1.3, 7.95, 5.43], [x + 1.3, 8.95, 5.43], [x - 1.3, 8.95, 5.43], GLASS, [0, 0, 1]); for (const t of [-1.3, -.04, 1.22]) addBox(b, x + t, x + t + .08, 7.95, 8.95, 5.4, 5.5, 0xc9c0af); }
    // Great cross gable: glazed hall wall between timber frames.
    const zf = 9.4, W = 6, T = 13, hall = faces(-W, W, 5, zf)[0]; for (const s of [-1, 1]) { b.pushQuad(0, [s * W, -4, 7], [s * W, -4, zf], [s * W, H, zf], [s * W, H, 7], STONE, [s, 0, 0]); addBox(b, s * W - .35, s * W + .35, -4, H + .1, zf - .5, zf + .2, STONE); }
    hall.quad(b, 0, 12, -4, .05, 0, tone(STONE, .85)); glazing(L, hall, { s0: .3, s1: 11.7, y0: .05, y1: 3.4, n: 8, o: 0, glass: GLASS, frame: 0x54433a, lit: j => j === 1 || j === 3 || j === 4, rows: [.72] }); hall.bar(b, 0, 12, 3.4, 3.85, 0, .22, WOOD); glazing(L, hall, { s0: .3, s1: 11.7, y0: 3.85, y1: H, n: 8, o: 0, glass: GLASS, frame: 0x54433a, lit: j => j === 2 || j === 5 || j === 6, rows: [.5] }); hall.bar(b, 0, 12, H - .1, H + .2, 0, .22, WOOD);
    b.pushTri(1, [-W, H, zf], [W, H, zf], [0, T, zf], 0x5a707b, [0, 0, 1]); for (const x of [-4, -2, 0, 2, 4]) addBox(b, x - .08, x + .08, H, T - Math.abs(x) * (T - H) / W, zf, zf + .14, 0x54433a); addBox(b, -3.2, 3.2, H + 2.7, H + 2.9, zf, zf + .16, 0x54433a);
    crossGable(L, 0, W, H, T, zf + 1.4, -.4); addStrut(b, [-4.6, H + 1.3, zf + 1.2], [4.6, H + 1.3, zf + 1.2], .14, WOOD); addStrut(b, [0, H + 1.3, zf + 1.2], [0, T - .1, zf + 1.2], .14, WOOD);
    for (const x of [5.85, 6.15]) hall.bar(d, x - .02, x + .02, .95, 1.7, .08, .15, 0xd0d2d0);
    addBox(b, -2.3, 2.3, 3.95, 4.65, zf + .22, zf + .34, GREEN, 0, { bottom: true }); // blank name board
    // Snow side terrace with steps, tables and ski racks.
    addBox(b, -15.5, 15.5, -2.5, 0, Z, 14.4, 0xa49c8f); for (let x = -14; x < 15; x += 2) d.pushQuad(0, [x, .008, 14.4], [x + .03, .008, 14.4], [x + .03, .008, zf], [x, .008, zf], 0x7e776c, [0, 1, 0]); steps(b, -5, 5, 14.4, 15.8, -.75, -.01, 4, 0xaaa294, 1.8);
    rail(b, [[-15.3, 0, 7.3], [-15.3, 0, 14.2], [-5.2, 0, 14.2]], { hex: WOOD, gap: 2.4, r: .05 }); rail(b, [[5.2, 0, 14.2], [15.3, 0, 14.2], [15.3, 0, 7.3]], { hex: WOOD, gap: 2.4, r: .05 });
    for (const [x, z] of [[-12.5, 11.4], [-8.6, 11.8], [8.6, 11.8], [12.5, 11.4]]) { addBox(b, x - .9, x + .9, .68, .76, z - .4, z + .4, WOOD, 0, { bottom: true }); addBox(b, x - .1, x + .1, 0, .68, z - .3, z + .3, DARK); bench(L, x, z + .85); bench(L, x, z - .85); }
    const skis = [0xb5473a, 0x3e6f8e, 0xd8d6cc, 0xd3a637, 0x4e7d5a]; for (const c of [-9.5, 9.5]) { for (const s of [-1, 1]) addStrut(b, [c + s * 2, -2, 16.4], [c + s * 2, .5, 16.4], .06, WOOD); ribbon(b, [[c - 2.1, .5, 16.4], [c + 2.1, .5, 16.4]], .1, WOOD); for (let i = 0; i < 12; i++) { const x = c - 1.8 + i * .33, h = .85 + (i * 7 % 4) * .06; b.pushQuad(0, [x, -.75, 16.62], [x + .09, -.75, 16.62], [x + .09, h, 16.36], [x, h, 16.36], skis[i * 3 % 5], [0, .1, 1]); } }
    lamp(L, -6.4, 15, -.6, 3.8); lamp(L, 6.4, 15, -.6, 3.8);
    // Foot of the chair lift: wheel under a drive house, hut, one tower, chairs.
    const cx = 13.5, zw = 25, R = 2.4, yw = 3.9, zt = 45, yt = 9.2; addPolyFrustum(b, { cx, cz: zw, y0: -4, y1: .2, r0: 1.3, r1: 1.2, sides: 8, hex: 0xa29c91 }); addPolyFrustum(b, { cx, cz: zw, y0: .2, y1: 4.3, r0: .55, r1: .45, sides: 8, hex: GREEN }); lathe(b, cx, zw, [[R - .3, yw - .1], [R, yw - .04], [R, yw + .1], [R - .3, yw + .16]], 0xb99a35, { sides: 20 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; addStrut(b, [cx, yw + .03, zw], [cx + Math.cos(a) * R * .9, yw + .03, zw + Math.sin(a) * R * .9], .07, 0xb99a35); }
    addBox(b, cx - 1.6, cx + 1.6, 4.35, 5.7, zw - 2.3, zw + 2.9, PLASTER, 0, { bottom: true }); addBox(b, cx - 1.65, cx + 1.65, 4.6, 4.95, zw - 2.35, zw + 2.95, GREEN); for (const s of [-1, 1]) b.pushQuad(0, [cx + s * 1.95, 5.6, zw - 2.6], [cx + s * 1.95, 5.6, zw + 3.2], [cx, 6.25, zw + 3.2], [cx, 6.25, zw - 2.6], 0x59666c, [s * .65, 1.95, 0]); for (const z of [zw - 2.6, zw + 3.2]) b.pushTri(0, [cx - 1.95, 5.6, z], [cx + 1.95, 5.6, z], [cx, 6.25, z], 0x59666c, [0, 0, Math.sign(z - zw)]);
    { const h = faces(cx - 6.4, cx - 4, zw - 1.3, zw + 1.3); h.forEach((e, i) => { e.quad(b, 0, e.len, -3, 2.7, 0, WOOD); if (i < 2) glazing(L, e, { s0: .3, s1: e.len - .3, y0: 1, y1: 2.3, n: 2, o: .03, glass: GLASS, rows: [], lit: j => i === 1 && !j }); }); addBox(b, cx - 6.8, cx - 3.6, 2.7, 2.88, zw - 1.7, zw + 1.7, ROOF, 0, { bottom: true }); }
    addBox(b, cx - 1, cx + 1, -4, .3, zt - 1, zt + 1, 0xa29c91); lathe(b, cx, zt, [[.48, .2], [.32, yt - .1]], STEEL, { sides: 10 }); addBox(b, cx - R - .4, cx + R + .4, yt - .1, yt + .2, zt - .16, zt + .16, STEEL, 0, { bottom: true }); for (const s of [-1, 1]) { addBox(b, cx + s * R - .08, cx + s * R + .08, yt - .32, yt - .1, zt - 1.5, zt + 1.5, DARK, 0, { bottom: true }); for (let i = 0; i < 5; i++) addBox(d, cx + s * R - .13, cx + s * R + .13, yt - .3, yt - .02, zt - 1.35 + i * .62 - .13, zt - 1.35 + i * .62 + .13, 0x2a2d2f); } for (let y = 1; y < yt; y += .7) ribbon(d, [[cx - .22, y, zt + .5], [cx + .22, y, zt + .5]], .04, DARK);
    const ry = z => { const t = (z - zw) / (zt - zw); return yw + .03 + (yt - yw - .03) * t - 1.4 * t * (1 - t); }; for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const z = zw + (zt - zw) * i / 8; p.push([cx + s * R, ry(z), z]); } ribbon(b, p, .09, 0x44494b); ribbon(b, p, .09, 0x44494b, { across: [1, 0, 0] }); }
    chair(L, cx + R, ry(31), 31, 1); chair(L, cx + R, ry(39.5), 39.5, 1); chair(L, cx - R, ry(35), 35, -1);
    rail(b, [[cx - 3.2, -.2, 28.5], [cx - 3.2, -.2, 20.4], [cx + 3.2, -.2, 20.4]], { hex: 0xc8a23a, gap: 2.4, h: 1 });
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  return { L, plat: [{ pts: boxPts(F, -15.5, 15.5, 7, 14.4), h: 0 }], coll: [c(-17, 17, -7, 7, 12), c(-6.3, 6.3, 7, 9.6, 12), c(12.2, 14.8, 23.7, 26.3, 6), c(7.1, 9.5, 23.7, 26.3, 2.9), c(12.5, 14.5, 44, 46, 9.4)],
    poly: [[-18.3, -8.3], [18.3, -8.3], [18, 46.5], [9, 46.5], [6.5, 24], [6.5, 17.2], [-16.5, 17.2]].map(p => at(F, p)) };
}
