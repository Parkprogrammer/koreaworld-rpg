// Daegu High and District Court, Beomeo-dong: long 1970s office bar with vertical piers and a columned porch,
// a higher block behind it and a later annex, on a hillside yard.
import { createLeveled, addStrut, lathe, railing, ribbon, slab, walls } from '../leveled-kit.mjs';
import { curtain, steps } from '../daegu/shapes.mjs';
import { frame, hash, pane, parapet, GLASS, GLOW } from './kit.mjs';

// Map outlines moved to the origin (80 m west and 55 m north of the old point).
const M = r => r.map(([x, z]) => [+(x + 80).toFixed(1), +(z + 55).toFixed(1)]);
const BAR = M([[-33, -84.3], [-32.7, -42.7], [-40.6, -42.3], [-40.6, -74.5], [-137.8, -71.9], [-138.2, -106.7], [-119.3, -107.1], [-118.7, -82.8]]);
const BACK = M([[-115, -86.3], [-113.1, -101.9], [-56.5, -94.8], [-58.4, -79.3]]);
const ANNEX = M([[-33.7, -35.6], [-32.8, 1.9], [-57.8, 2.5], [-58.7, -35]]);

export function build() {
  const L = createLeveled({ seed: 31, flat: true, emissive: [1, .88, .66] }), { b, d } = L;
  const C = { wall: 0xd0cabd, pier: 0xd9d4c9, band: 0xb3aa9b, base: 0x928b80, baseD: 0x7c766c, joint: 0xa9a192, glass: 0x4a5d68, sash: 0xb9bdbb, dark: 0x4b5357, roof: 0x92938b, gran: 0xb9b3a8, annex: 0xc4b9a8, annexD: 0x9c9182, steel: 0xaeb4b5 };
  const Y0 = 3, FH = 3.75;
  const face = (e, y0, floors, fh, seed, { bay = 4, s0 = 0, s1 = e.len, pier = true, wall = C.wall, foot = -10, from = 0, fine = true, sill = 1.05 } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, top = y0 + floors * fh;
    if (foot < y0) { e.quad(b, s0, s1, foot, y0, .14, C.base); b.pushQuad(0, e.p(s0, y0, .14), e.p(s1, y0, .14), e.p(s1, y0, 0), e.p(s0, y0, 0), C.band, [0, 1, 0]); if (fine) for (let y = y0 - 1; y > y0 - 6; y -= 1) e.quad(d, s0, s1, y, y + .05, .152, C.baseD); }
    e.quad(b, s0, s1, y0, top, 0, wall);
    for (let f = from; f < floors; f++) { const y = y0 + f * fh; if (fine) e.quad(d, s0, s1, y - .06, y + .1, .04, C.band);
      for (let i = 0; i < n; i++) { const a = s0 + i * w, lit = hash(seed, i, f) < .13; pane(L, e, a + .5, a + w - .5, y + sill, y + fh - .55, { lit, trim: 0, sill: null, cols: fine ? 2 : 1, rows: 1, sash: C.sash, glass: hash(seed, i, f + 9) < .25 ? 0x74858c : C.glass }); if (fine) { e.quad(d, a + .5, a + w - .5, y + sill - .12, y + sill, .1, C.band); e.quad(d, a + .5, a + w - .5, y + fh - 1.2, y + fh - 1.15, .06, C.sash); }
        if (fine && hash(seed, i, f + 3) < .14) { e.bar(d, a + .8, a + 1.6, y + .2, y + .8, .02, .4, 0xc6c8c3); } } }
    if (pier) for (let i = 0; i <= n; i++) { const s = s0 + i * w, h = .26; e.quad(b, s - h, s + h, y0, top, .5, C.pier); for (const k of [-h, h]) b.pushQuad(0, e.p(s + k, y0, 0), e.p(s + k, top, 0), e.p(s + k, top, .5), e.p(s + k, y0, .5), C.pier, [e.dx * Math.sign(k), 0, e.dz * Math.sign(k)]); }
  };
  const crown = (e, y, up = 1.1, o = .75) => { e.bar(b, -.2, e.len + .2, y - .35, y + up, 0, o, C.pier); e.quad(d, 0, e.len, y + .1, y + .18, o + .01, C.joint); };
  // Long bar with its two wings. Edge 3 is the yard front, broken by the porch bay.
  const TOP = Y0 + 4 * FH;
  walls(BAR, (e, i) => {
    if (i === 3) { const m = e.len / 2, h = 11.5; face(e, Y0, 4, FH, 1, { s1: m - h, bay: 4.05 }); face(e, Y0, 4, FH, 2, { s0: m + h, bay: 4.05 }); }
    else if (i === 6) { face(e, Y0, 4, FH, 3, { bay: 4.4, fine: false, pier: false }); }
    else if (i === 7) { face(e, Y0, 4, FH, 4, { bay: 4.6, pier: false, fine: false, from: 0 }); }
    else if (i === 1 || i === 5) { face(e, Y0, 4, FH, 10 + i, { s0: 0, bay: 9, pier: false, sill: 1.3 }); for (const s of [.5, e.len - .5]) e.bar(b, s - .5, s + .5, Y0, TOP, 0, .35, C.pier); }
    else face(e, Y0, 4, FH, 20 + i, { bay: 4.1 });
    crown(e, TOP);
    // The hill drops at the east end: a lower floor of windows shows in the footing.
    if (i === 0 || i === 1 || i === 2) { const n = Math.floor(e.len / 4.1), w = e.len / n; for (let k = 0; k < n; k++) pane(L, e, k * w + .9, (k + 1) * w - .9, -.6, 1.7, { o: .17, trim: .08, sill: C.band, cols: 2, sash: C.sash, frame: C.band, lit: hash(i, k, 77) < .15 }); }
  });
  slab(b, BAR, TOP + .5, C.roof);
  // Higher block behind.
  const HB = Y0 + 6 * FH + 1; walls(BACK, (e, i) => { const long = e.len > 30; face(e, Y0, 6, FH, 30 + i, { bay: long ? 4.4 : 5.2, from: i === 3 ? 4 : i === 2 || i === 0 ? 0 : 0, pier: long && i !== 3, fine: i !== 3 }); if (i === 3) { const n = 13, w = e.len / n; for (let k = 0; k <= n; k++) e.bar(b, k * w - .22, k * w + .22, TOP + .5, HB, 0, .4, C.pier); } e.quad(b, 0, e.len, HB - 1, HB, 0, C.wall); crown(e, HB, 1, .6); }); slab(b, BACK, HB + .4, C.roof);
  const box = (B, x0, x1, y0, y1, z0, z1, hex, k = 0, no = 'b') => F.box(B, x0, x1, y0, y1, z0, z1, hex, k, no), F = frame([1, 0]);
  const T = frame([56.6, 7.1], (BACK[1][0] + BACK[2][0]) / 2, (BACK[1][1] + BACK[2][1]) / 2); // along the back block, v to the south
  for (const [u0, u1, h] of [[-22, -14, 3.4], [6, 15, 4.2]]) { T.box(b, u0, u1, HB, HB + h, 3.5, 11, C.wall); T.box(b, u0 - .3, u1 + .3, HB + h, HB + h + .25, 3.2, 11.3, C.band, 0, ''); for (let k = 0; k < 4; k++) T.box(d, u0 + .8 + k * 1.6, u0 + 1.8 + k * 1.6, HB + 1.4, HB + 2.4, 11, 11.03, C.dark, 0, 'btsew'); }
  { const [x, z] = T.T(-6, 7); addStrut(b, [x, HB, z], [x, HB + 11, z], .13, C.steel); addStrut(d, [x - 1.6, HB, z], [x, HB + 6, z], .05, C.steel); addStrut(d, [x + 1.6, HB, z], [x, HB + 6, z], .05, C.steel); for (const y of [7, 8.4, 9.8]) ribbon(b, [[x - .9, HB + y, z], [x + .9, HB + y, z]], .08, C.steel); }
  // Entrance bay: six square columns over three floors, deep flat crown, glass behind, stairs to the yard.
  walls(BAR, (e, i) => { if (i !== 3) return; const m = e.len / 2, h = 11.5, a = m - h, c = m + h, D = 6.4, H = Y0 + 3 * FH + .8, q = (s, y, o) => e.p(s, y, o);
    e.quad(b, a, c, TOP - 2, TOP, .02, C.wall); e.quad(b, a, c, H - 1, TOP - 1.4, .02, C.wall); for (let k = 0; k < 5; k++) pane(L, e, a + 1 + k * 4.3, a + 4.8 + k * 4.3, H + 1.1, TOP - 1, { trim: 0, sill: null, cols: 3, sash: C.sash, lit: k === 3 });
    curtain(L, e, { s0: a, s1: c, y0: Y0 + .1, y1: H - .9, bay: 2.3, rows: 4, glass: 0x4f6672, frame: C.sash, lit: (k, r) => r === 0 || hash(k, r, 88) < .15, glow: 0xdcc793 });
    e.bar(b, a - .8, c + .8, -8, Y0, 0, D + 1.4, C.gran); e.bar(b, a - 1.2, c + 1.2, H, H + 2.1, 0, D + 1, C.pier); e.quad(d, a - 1, c + 1, H + .35, H + .43, D + 1.01, C.joint); e.quad(d, a - 1, c + 1, H + 1.7, H + 1.78, D + 1.01, C.joint); b.pushQuad(0, q(a, H - .02, .3), q(c, H - .02, .3), q(c, H - .02, D + .8), q(a, H - .02, D + .8), C.band, [0, -1, 0]);
    for (let k = 0; k < 6; k++) { const s = a + .6 + (c - a - 1.2) * k / 5; e.bar(b, s - .6, s + .6, Y0, H, D - .7, D + .5, C.pier); b.pushQuad(0, q(s - .6, Y0, D - .7), q(s + .6, Y0, D - .7), q(s + .6, H, D - .7), q(s - .6, H, D - .7), C.wall, [-e.dz, 0, -e.dx]); e.bar(b, s - .75, s + .75, Y0, Y0 + .5, D - .7, D + .65, C.gran); e.bar(d, s - .72, s + .72, H - .4, H, D - .7, D + .62, C.band); for (const t of [-.2, .2]) e.quad(d, s + t - .03, s + t + .03, Y0 + .6, H - .5, D + .51, C.joint);
      if (k < 5) { const t = s + (c - a - 1.2) / 10; b.pushQuad(GLOW, q(t - .5, H - .06, 3.2), q(t + .5, H - .06, 3.2), q(t + .5, H - .06, 4.2), q(t - .5, H - .06, 4.2), 0xffe9c6, [0, -1, 0]); } }
    // Blank bronze disc on the crown.
    for (let k = 0; k < 16; k++) { const f = t => q(m + Math.cos(t) * .8, H + 1.05 + Math.sin(t) * .8, D + 1.06); b.pushTri(0, q(m, H + 1.05, D + 1.06), f(k * .3927), f((k + 1) * .3927), 0xa8966a, [e.dz, 0, -e.dx].map(v => v * (e.p(0, 0, 1)[2] > e.p(0, 0, 0)[2] ? Math.sign(-e.dx) || 1 : 1))); }
    const N = 18; steps(b, e, a + 1.5, c - 1.5, Y0 - .01, N, { rise: .16, run: .36, hex: 0xbdb7ac, o: D + 1.4 });
    for (const s of [a + .4, c - .4]) { e.bar(b, s - 1.1, s + 1.1, -8, Y0 - .4, D + 1.4, D + 4.6, C.gran); const p = q(s, 0, D + 3); lathe(b, p[0], p[2], [[.35, Y0 - .4], [.12, Y0], [.1, Y0 + 2.2]], C.dark, { sides: 6 }); lathe(b, p[0], p[2], [[.12, Y0 + 2.2], [.32, Y0 + 2.4], [.32, Y0 + 2.9], [.08, Y0 + 3.1]], 0xffe9c6, { sides: 8, bucket: GLOW, hard: true }); }
    for (const s of [m - 3.6, m + 3.6]) { const r0 = q(s, Y0, D + 1.6), r1 = q(s, Y0 - N * .16 + .1, D + 1.4 + N * .36); railing(d, [r0, r1], { gap: 1.6, bars: 2, h: .95, hex: C.steel }); ribbon(b, [[r0[0], r0[1] + .95, r0[2]], [r1[0], r1[1] + .95, r1[2]]], .06, C.steel); }
    for (let k = 0; k < 4; k++) { const s = m - 3.4 + k * 1.7; for (const t of [0, .82, 1.62]) e.quad(d, s + t, s + t + .08, Y0 + .1, Y0 + 2.5, .14, C.dark); e.quad(d, s + .72, s + .76, Y0 + .9, Y0 + 1.6, .18, C.steel); e.quad(d, s + .94, s + .98, Y0 + .9, Y0 + 1.6, .18, C.steel); } e.quad(d, m - 3.4, m + 3.4, Y0 + 2.5, Y0 + 2.62, .14, C.dark);
    L.coll = []; const at = (s0, s1, o0, o1, hh) => ({ pts: [q(s0, 0, o0), q(s1, 0, o0), q(s1, 0, o1), q(s0, 0, o1)].map(p => [p[0], p[2]]), h: hh }); for (let k = 0; k < 6; k++) { const s = a + .6 + (c - a - 1.2) * k / 5; L.coll.push(at(s - .6, s + .6, D - .7, D + .5, H)); }
    const g = -.16 / .36, n = q(0, 0, 1).map((v, k) => v - q(0, 0, 0)[k]), o = q(m, 0, D + 1.4); L.plat = [{ pts: at(a - .8, c + .8, 0, D + 1.4).pts.map(p => p.map(v => +v.toFixed(1))), h: Y0 }, { pts: at(a + 1.5, c - 1.5, D + 1.4, D + 1.4 + N * .36).pts.map(p => p.map(v => +v.toFixed(1))), slope: [Y0, +(n[2] * g).toFixed(4), +(-o[2]).toFixed(2), +(n[0] * g).toFixed(4), +(-o[0]).toFixed(2)] }]; });
  // Annex of eight floors: stone frame, glass strips, tall corner glazing and an entrance canopy on the yard side.
  const A0 = -5, AH = 4, AT = A0 + 8 * AH; walls(ANNEX, (e, i) => {
    e.quad(b, 0, e.len, -11, A0 + .6, .15, C.baseD); const a = i === 2 || i === 3 ? 6.5 : 0, z0 = i === 2 ? 0 : a, z1 = i === 2 ? e.len - a : e.len;
    e.quad(b, z0, z1, A0 + .6, AT, 0, C.annex); const n = Math.round((z1 - z0) / 3.6), w = (z1 - z0) / n;
    for (let f = 0; f < 8; f++) { const y = A0 + f * AH; e.quad(d, z0, z1, y + AH - .06, y + AH + .02, .012, C.annexD); for (let k = 0; k < n; k++) { if (hash(i, k, 5) < .12 && f) continue; pane(L, e, z0 + k * w + .55, z0 + (k + 1) * w - .55, y + 1.15, y + 3.3, { trim: 0, sill: null, cols: 2, sash: C.sash, lit: hash(i, k, f + 40) < .13, glass: 0x50646f }); } }
    for (let k = 0; k <= n; k += 2) e.bar(b, Math.max(z0, z0 + k * w - .35), Math.min(z1, z0 + k * w + .35), A0 + .6, AT, 0, .4, C.annexD);
    if (a) curtain(L, e, { s0: i === 2 ? z1 : 0, s1: i === 2 ? e.len : z0, y0: A0 + .6, y1: AT, bay: 2.17, rows: 8, glass: 0x5a7482, frame: C.sash, lit: (c, r) => hash(i, c, r) < .15, glow: 0xdcc793, fine: false });
    e.bar(b, -.2, e.len + .2, AT - .3, AT + 1.3, 0, .5, C.annexD);
    if (i === 3) { e.bar(b, 1, 13, A0 + 4.3, A0 + 4.8, .1, 4.2, C.steel); for (const s of [2, 12]) { const p = e.p(s, 0, 3.6); addStrut(b, [p[0], -11, p[2]], [p[0], A0 + 4.3, p[2]], .2, C.steel); } e.bar(b, 1, 13, -11, A0 + .55, .15, 4.6, C.gran); steps(b, e, 1.5, 12.5, A0 + .54, 4, { o: 4.6, hex: 0xbdb7ac }); for (let k = 0; k < 3; k++) e.quad(b, 3 + k * 3, 4.6 + k * 3, A0 + .7, A0 + 3.2, .14, 0xe6cd97, GLOW); } });
  slab(b, ANNEX, AT + .6, C.roof); box(b, 26, 33, AT + .6, AT + 4, 28, 38, C.annex); box(b, 25.7, 33.3, AT + 4, AT + 4.25, 27.7, 38.3, C.annexD, 0, ''); for (let k = 0; k < 4; k++) { box(b, 36 + (k % 2) * 4, 39 + (k % 2) * 4, AT + .6, AT + 2.4, 40 + (k >> 1) * 5, 43.4 + (k >> 1) * 5, 0xbfc2be); for (let y = 0; y < 3; y++) box(d, 35.98 + (k % 2) * 4, 39.02 + (k % 2) * 4, AT + 1 + y * .4, AT + 1.15 + y * .4, 39.98 + (k >> 1) * 5, 43.42 + (k >> 1) * 5, 0x8f9695, 0, 'tb'); }
  // Bar roof: stair heads, tanks, rail.
  for (const x of [-50, -31, 21, 41]) { box(b, x - 2, x + 2, TOP + .5, TOP + 3.2, -26.5, -22.5, C.wall); box(b, x - 2.2, x + 2.2, TOP + 3.2, TOP + 3.4, -26.7, -22.3, C.band, 0, ''); }
  // Flag poles without flags and yard lamps.
  for (let k = 0; k < 3; k++) { const x = 13 + k * 1.8; box(b, x - .3, x + .3, -4, 1.2, -7.3, -6.7, C.gran); addStrut(b, [x, 1.2, -7], [x, 12 + (k === 1 ? 1 : 0), -7], .07, C.steel); lathe(d, x, -7, [[.02, 12 + (k === 1)], [.12, 12.12 + (k === 1)], [.02, 12.25 + (k === 1)]], 0xb79a55, { sides: 6 }); }
  for (const [x, z, y] of [[-44, 0, 2.7], [-22, 4, 2], [18, 6, -2]]) { addStrut(b, [x, y - 4, z], [x, y + 4.4, z], .07, C.dark); lathe(b, x, z, [[.06, y + 4.4], [.3, y + 4.55], [.3, y + 4.9], [.06, y + 5.1]], 0xffe9c6, { sides: 8, bucket: GLOW }); }
  L.coll.push({ pts: BAR, h: TOP + 1 }, { pts: BACK, h: HB + 1 }, { pts: ANNEX, h: AT + 1 });
  L.site = [[-59, -53], [-38, -53.5], [-38, -47.5], [-33, -48], [25, -41], [26, -31], [48.2, -30], [48.2, 58.5], [20.5, 58.5], [17, 32], [17, 17], [38, 17], [38, -8], [-59, -5]];
  return L;
}
