// Seobu (West) intercity bus terminal: a three-storey 1976 concrete block with two lower arms, bus bays under a long canopy.
import { createLeveled, addStrut, lathe, ribbon, slab, tube, walls } from '../leveled-kit.mjs';
import { frame, hash, pane, parapet, write, GLASS, GLOW } from './kit.mjs';

// u runs along the building (south-south-east), +v faces the main road, -v the bus yard. Sizes from the map outline.
const F = frame([.455, .89]);
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const LINE = { a: [0, 1, 1, 1], b: [1, 1, 1, .5], c: [1, .5, 1, 0], d: [0, 0, 1, 0], e: [0, 0, 0, .5], f: [0, .5, 0, 1], g: [0, .5, 1, .5] };

export function build() {
  const L = createLeveled({ seed: 21, flat: true, emissive: [1, .88, .64] }), { b, d } = L, { box, P, N } = F;
  const C = { wall: 0xcdc6b5, wallD: 0xaea692, band: 0x7a909b, bandD: 0x566a76, base: 0x8a857b, frame: 0xbcc1c0, dark: 0x50575b, roof: 0x8f9189, conc: 0xa8a49a, red: 0xa65346, yel: 0xc9a24a, green: 0x5b7f63, steel: 0xadb3b4, lite: 0xd6d2c6 };
  const SIGN = [C.red, C.lite, C.band, C.yel, C.green, C.lite, 0x79566b];
  const G = 4, FH = 3.5, HA = G + FH + .2, HC = G + FH * 2 + .3;
  // Upper floor: ribbon windows between thin concrete fins, a sill band in faded blue.
  const upper = (e, y0, seed, { s0 = 0, s1 = e.len, w = 3 } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / w)), k = (s1 - s0) / n; e.quad(b, s0, s1, y0, y0 + FH, 0, C.wall); e.quad(b, s0, s1, y0 + .12, y0 + .95, .05, C.band); e.bar(b, s0, s1, y0 + .95, y0 + 1.07, 0, .22, C.lite);
    for (let i = 0; i < n; i++) { const a = s0 + i * k, lit = hash(seed, i) < .2, blind = hash(seed, i, 2) < .3; pane(L, e, a + .22, a + k - .22, y0 + 1.07, y0 + 2.85, { cols: 3, rows: 1, sill: null, trim: 0, lit, sash: C.frame, glass: blind ? 0x8d9592 : 0x4f626d }); e.quad(d, a + .22, a + k - .22, y0 + 2.3, y0 + 2.35, .06, C.frame);
      if (i) { e.quad(b, a - .16, a + .16, y0, y0 + FH, .22, C.wall); for (const q of [-.16, .16]) d.pushQuad(0, e.p(a + q, y0, 0), e.p(a + q, y0 + FH, 0), e.p(a + q, y0 + FH, .22), e.p(a + q, y0, .22), C.wallD); }
      if (hash(seed, i, 7) < .3) { e.bar(b, a + .5, a + 1.35, y0 + .3, y0 + .9, .05, .45, 0xc4c6c1); e.quad(d, a + .58, a + 1.05, y0 + .37, y0 + .83, .46, 0x7a8284); }
      // Rain stains below the sills.
      if (hash(seed, i, 9) < .5) e.quad(d, a + .4 + hash(seed, i, 4), a + .55 + hash(seed, i, 4), y0 + .12, y0 + .93, .062, C.bandD); } };
  const shops = (e, n, seed, s0 = 0, s1 = e.len) => { const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const a = s0 + i * w, c = a + w, shut = hash(seed, i, 3) < .22, lit = hash(seed, i) < .45; e.quad(b, a, a + .2, -2, 3, 0, C.wallD); e.quad(b, c - .2, c, -2, 3, 0, C.wallD);
      e.quad(b, a + .2, c - .2, -2, .25, 0, C.base); if (shut) { e.quad(b, a + .2, c - .2, .25, 3, -.15, 0x9da3a1); for (let y = .5; y < 2.9; y += .3) e.quad(d, a + .2, c - .2, y, y + .05, -.13, 0x80888a); }
      else { e.quad(b, a + .2, c - .2, .25, 3, -.15, lit ? 0xdac795 : 0x53656d, lit ? GLOW : GLASS); for (const q of [.2, .4, .6, .8]) e.quad(d, a + w * q - .04, a + w * q + .04, .25, 3, -.1, C.frame); e.quad(d, a + .2, c - .2, 2.35, 2.42, -.1, C.frame); e.quad(d, a + w * .22, a + w * .38, .9, 1.9, -.12, SIGN[Math.floor(hash(seed, i, 6) * 7)]); }
      const h = SIGN[Math.floor(hash(seed, i, 5) * 7)]; e.bar(b, a + .08, c - .08, 3, 3.85, 0, .28, h); e.quad(d, a + .5, c - .5, 3.18, 3.67, .29, h === C.lite ? 0x5a6a74 : 0xcfc9bb); } };
  const plain = (e, y0, y1) => e.quad(b, 0, e.len, y0, y1, 0, C.wall);
  // Arms, two storeys.
  const A1 = [-33, -13.5, -10.3, 6.8], A2 = [9, 35.5, -8, 5.3], M = [-13.5, 9, -14.8, 14];
  for (const [[u0, u1, v0, v1], k] of [[A1, 1], [A2, 2]]) {
    const n = Math.round((u1 - u0) / 4.2), f = F.E([u1, v1], [u0, v1], 1), r = F.E([u0, v0], [u1, v0], 1), end = k === 1 ? F.E([u0, v1], [u0, v0], 1) : F.E([u1, v0], [u1, v1], 1);
    for (const [e, s, m] of [[f, 10, n], [r, 20, n], [end, 30, 3]]) { shops(e, m, s + k); e.quad(b, 0, e.len, 3, G, 0, C.wallD); upper(e, G, s + k); }
    parapet(b, F.ring(u0, u1, v0, v1), HA - .2, .9, C.wall, { top: C.roof, cap: C.lite });
    for (const e of [f, r, end]) { e.bar(b, 0, e.len, HA + .45, HA + .72, 0, .16, C.lite); e.bar(d, 0, e.len, HA - .15, HA, 0, .1, C.wallD); }
    const m = (u0 + u1) / 2; box(b, m - 2, m + 1.6, HA - .2, HA + 2.3, -3, 1, C.wall); box(b, m - 2.2, m + 1.8, HA + 2.3, HA + 2.5, -3.2, 1.2, C.lite, 0, ''); const [x, z] = F.T(m + 5, -1); lathe(b, x, z, [[1, HA], [1, HA + 1.7], [.2, HA + 2.1]], k === 1 ? C.yel : 0x4f7da0, { sides: 10 }); for (let q = 0; q < 4; q++) box(b, m - 7 + q * 1.2, m - 6.2 + q * 1.2, HA - .2, HA + .7, 2, 2.5, 0xc4c6c1); }
  // Middle block, three storeys, hall doors on both long sides.
  { const [u0, u1, v0, v1] = M, f = F.E([u1, v1], [u0, v1], 1), r = F.E([u0, v0], [u1, v0], 1), ring = F.ring(u0, u1, v0, v1), W = u1 - u0;
    for (const [e, side] of [[f, 1], [r, 2]]) { const a = 4.2, c = W - 4.2; shops(e, 1, 70 + side, 0, a); shops(e, 1, 80 + side, c, W);
      e.quad(b, a, c, -2, .2, 0, C.base); e.quad(b, a, c, .2, 3.3, -1.2, 0xdac795, GLOW); b.pushQuad(0, e.p(a, .2, 0), e.p(c, .2, 0), e.p(c, .2, -1.2), e.p(a, .2, -1.2), C.conc, [0, 1, 0]); b.pushQuad(0, e.p(a, 3.3, 0), e.p(c, 3.3, 0), e.p(c, 3.3, -1.2), e.p(a, 3.3, -1.2), C.lite, [0, -1, 0]); for (const s of [a, c]) b.pushQuad(0, e.p(s, .2, 0), e.p(s, 3.3, 0), e.p(s, 3.3, -1.2), e.p(s, .2, -1.2), C.wallD);
      for (let i = 0; i <= 8; i++) { const s = a + (c - a) * i / 8; e.quad(b, s - .06, s + .06, .2, 3.3, -1.15, C.dark); } e.quad(b, a, c, 2.4, 2.55, -1.15, C.dark); e.quad(b, a, c, .2, .5, -1.16, C.dark); for (const s of [W / 2 - 2.35, W / 2 + 2.35]) e.bar(b, s - .3, s + .3, .2, 3.3, -.45, 0, C.wall);
      for (let i = 0; i < 6; i++) { const s = a + .9 + i * (c - a) / 6; e.quad(d, s, s + .05, 1, 1.7, -1.05, C.steel); }
      e.bar(b, a, c, 3.3, G, 0, .3, side === 1 ? C.band : C.lite); e.quad(d, a + 1, c - 1, 3.45, 3.85, .31, side === 1 ? C.lite : C.band);
      e.bar(b, a - 1, c + 1, G, G + .3, 0, side === 1 ? 3.6 : 1.2, C.lite); if (side === 1) for (const s of [a - .4, W / 2 - 4, W / 2 + 4, c + .4]) { const p = e.p(s, 0, 3.1); addStrut(b, [p[0], -1.5, p[2]], [p[0], G, p[2]], .14, C.steel); }
      // Tall centre panel with vertical fins, floors above the doors.
      for (const y of [G + .3, G + .3 + FH]) { upper(e, y, 40 + side * 5 + y, { s0: 0, s1: a, w: 4 }); upper(e, y, 50 + side * 5 + y, { s0: c, s1: W, w: 4 }); }
      e.quad(b, a, c, G + .3, HC, 0, 0x5b6f79); const n = 9, w = (c - a) / n; for (let y = 0; y < 2; y++) for (let i = 0; i < n; i++) { const lit = hash(i, y, side) < .22; e.quad(b, a + i * w, a + (i + 1) * w, G + .3 + y * FH + 1, G + .3 + y * FH + 3, .03, lit ? 0xe6cd97 : 0x4f626d, lit ? GLOW : GLASS); } e.quad(b, a, c, G + .3 + FH - .5, G + .3 + FH + .95, .06, C.band); for (let i = 0; i <= n; i++) e.bar(b, a + i * w - .14, a + i * w + .14, G + .3, HC + .5, 0, .55, C.lite); }
    for (const e of [F.E([u0, v1], [u0, v0], 1), F.E([u1, v0], [u1, v1], 1)]) { plain(e, -2, HC); e.quad(b, 0, e.len, -2, .4, .03, C.base); for (const y of [G + FH + .3]) for (let i = 0; i < 6; i++) pane(L, e, 2 + i * 4.4, 4.3 + i * 4.4, y + 1.05, y + 2.7, { cols: 2, sill: C.lite, trim: .06, lit: hash(i, y, 5) < .2, sash: C.frame }); for (const s of [1.2, e.len - 1.6]) pane(L, e, s, s + 1, 1.2, 2.6, { cols: 2, trim: .06 }); }
    parapet(b, ring, HC, 1, C.wall, { top: C.roof, cap: C.lite }); walls(ring, e => { e.bar(b, 0, e.len, HC + .5, HC + .85, 0, .18, C.band); });
    box(b, -8, -2.5, HC, HC + 2.8, -9, -3, C.wall); box(b, -8.3, -2.2, HC + 2.8, HC + 3, -9.3, -2.7, C.lite, 0, ''); const [x, z] = F.T(4, -7); lathe(b, x, z, [[1.5, HC], [1.5, HC + 2.2], [.3, HC + 2.7]], 0x4f7da0, { sides: 12 });
    for (let k = 0; k < 5; k++) { box(b, -1 + k * 1.5, k * 1.5, HC, HC + 1, -12.4, -11.8, 0xc4c6c1); box(d, -.9 + k * 1.5, -.35 + k * 1.5, HC + .15, HC + .85, -12.43, -12.4, 0x747d80, 0, 'btsew'); }
    // Roof sign toward the road, the station name on a weathered board.
    const y = HC + 1.7, v = 12.4, e = F.E([u0 + 1.6, v + .12], [u1 - 1.6, v + .12], -1); box(b, u0 + 1.6, u1 - 1.6, y, y + 3.3, v - .12, v + .12, C.bandD, 0, ''); box(b, u0 + 1.4, u1 - 1.4, y + 3.3, y + 3.45, v - .2, v + .2, C.lite, 0, ''); write(b, e, '서부정류장', { s: 2.3, y: y + .5, size: 2.3, gap: .33, o: .04, hex: 0xeee3c6 });
    for (let k = 0; k < 5; k++) { const u = u0 + 2.4 + k * (u1 - u0 - 4.8) / 4; addStrut(b, P(u, HC, v - .2), P(u, y + 3.2, v - .2), .07, C.steel); addStrut(b, P(u, y + 2.8, v - .25), P(u, HC, v - 2.6), .05, C.steel); addStrut(d, P(u, HC + 1.4, v - .25), P(u, HC, v - 1.3), .04, C.steel); }
    for (const [u, h] of [[-9.5, 5.5], [6.6, 4]]) { addStrut(b, P(u, HC, 2), P(u, HC + h, 2), .05, C.steel); for (const q of [.6, .75, .9]) ribbon(d, [P(u - .6, HC + h * q, 2), P(u + .6, HC + h * q, 2)], .05, C.steel); } }
  // Yard side: platform, canopy on round columns, saw-tooth bays with numbers.
  { const V = -22, top = 4.35; box(b, -33, 35.5, -1.5, .18, V, -14.8, C.conc); box(b, -33, -13.5, -1.5, .18, -14.8, -10.3, C.conc, 0, 'bs'); box(b, 9, 35.5, -1.5, .18, -14.8, -8, C.conc, 0, 'bs');
    for (const [u0, u1, v1] of [[-33.8, -13.5, -10.3], [-13.5, 9, -14.8], [9, 36.3, -8]]) { box(b, u0, u1, top, top + .28, V - 1.4, v1 - (u0 === -13.5 ? .3 : .3), 0x9ba6a8, 0, ''); }
    box(b, -33.9, 36.4, top - .12, top + .5, V - 1.55, V - 1.4, C.band, 0, ''); ribbon(d, [P(-33.9, top + .2, V - 1.57), P(36.4, top + .2, V - 1.57)], .12, C.lite);
    for (let u = -33; u < 36; u += 2.9) box(d, u, u + .12, top - .2, top, V - 1.4, u > -13.6 && u < 9 ? -15.1 : -10.4, C.steel, 0, 't');
    const n = 12, w = 68.5 / n; for (let i = 0; i < n; i++) { const u = -33 + i * w; F.tri(b, [u, .18, V], [u + w, .18, V], [u + w, .18, V - 2.3], C.conc, 0, [0, 1, 0]); F.quad(b, [u, -1.5, V], [u, .18, V], [u + w, .18, V - 2.3], [u + w, -1.5, V - 2.3], C.yel, 0, [-.3, 0, -1]); F.quad(b, [u + w, -1.5, V], [u + w, .18, V], [u + w, .18, V - 2.3], [u + w, -1.5, V - 2.3], C.base, 0, [1, 0, 0]);
      const [x, z] = F.T(u + w / 2, V + 1.1); lathe(b, x, z, [[.17, 0], [.17, top]], C.lite, { sides: 8 }); lathe(d, x, z, [[.3, .15], [.3, .5], [.17, .6]], C.yel, { sides: 8 }); lathe(d, x, z, [[.18, 1.5], [.18, 1.9]], C.band, { sides: 8 });
      // Number board, lit from behind.
      box(b, u + w / 2 - .55, u + w / 2 + .55, 3.2, 4.1, V - .6, V - .45, C.bandD, 0, ''); const t = String(i + 1); [...t].forEach((ch, q) => { for (const s of SEG[ch]) { const [x0, y0, x1, y1] = LINE[s], c = t.length === 1 ? .16 : .36 - q * .42, at = (a, h) => P(u + w / 2 + c - a * .3, 3.36 + h * .58, V - .63); ribbon(b, [at(x0, y0), at(x1, y1)], .09, 0xffe9bf, { bucket: GLOW, across: x0 === x1 ? N(1, 0, 0) : [0, 1, 0] }); } });
      box(b, u + .5, u + w - 1.2, top - .2, top - .1, V + 2.6, V + 2.75, 0xfff0d0, GLOW, 'tew');
      if (i % 2) { const c = u + 1, s = V + 3.4; box(b, c, c + 2.4, .55, .62, s, s + .45, C.band, 0, ''); box(b, c, c + 2.4, .75, 1.1, s + .45, s + .5, C.band, 0, ''); for (const q of [.2, 2.1]) box(d, c + q, c + q + .08, .18, .55, s + .05, s + .4, C.dark, 0, 't'); for (const q of [.8, 1.6]) box(d, c + q - .02, c + q + .02, .62, .8, s, s + .45, C.dark, 0, ''); } else { box(b, u + 2, u + 3.3, .9, 2.3, V + 3.6, V + 3.68, C.lite, 0, ''); for (const q of [2.05, 3.2]) box(d, u + q, u + q + .06, .18, .9, V + 3.6, V + 3.66, C.dark); for (let r = 0; r < 6; r++) box(d, u + 2.1, u + 3.2, 1.02 + r * .2, 1.12 + r * .2, V + 3.57, V + 3.6, r % 2 ? 0x6f8794 : 0xa0998a, 0, 'btsew'); } } }
  // Front pavement with taxi shelter and planters.
  box(b, -33.5, 36, -1.2, .14, 14, 19, C.conc, 0, 'bn'); box(b, -33.5, -13.5, -1.2, .14, 6.8, 14, C.conc, 0, 'bns'); box(b, 9, 36, -1.2, .14, 5.3, 14, C.conc, 0, 'bns'); for (let u = -33; u < 36; u += 4) ribbon(d, [P(u, .15, 14), P(u, .15, 19)], .05, C.wallD, { across: N(1, 0, 0) });
  { const u0 = 15, u1 = 26; box(b, u0, u1, 2.75, 2.92, 14.6, 18.2, C.band, 0, ''); for (const u of [u0 + .5, (u0 + u1) / 2, u1 - .5]) addStrut(b, P(u, 0, 15.2), P(u, 2.75, 15.2), .07, C.steel); F.quad(b, [u0 + .5, .5, 15.2], [u0 + .5, 2.3, 15.2], [u1 - .5, 2.3, 15.2], [u1 - .5, .5, 15.2], 0x7f949c, GLASS); box(b, u0 + 1.4, u1 - 1.4, .5, .58, 15.35, 15.85, C.lite, 0, ''); box(b, u0 + 3.5, u1 - 3.5, 2.92, 3.4, 18, 18.15, C.yel, 0, ''); box(b, u0 + 2, u1 - 2, 2.66, 2.75, 16.4, 16.6, 0xfff0d0, GLOW, 't'); }
  for (const u of [-29, -22]) { box(b, u, u + 4.4, 0, .6, 16.4, 17.8, C.base); box(b, u + .15, u + 4.25, .6, 1.05, 16.55, 17.65, 0x647a56); }
  for (const [u, v] of [[-31, 10.5], [12, 18], [33.5, 12]]) { const [x, z] = F.T(u, v); addStrut(b, [x, 0, z], [x, 6, z], .07, C.dark); tube(d, [[x, 6, z], P(u, 6.35, v + .6), P(u, 6.4, v + 1.3)], .05, C.dark, { sides: 4 }); box(b, u - .16, u + .16, 6.32, 6.42, v + .9, v + 1.7, 0xfff0d0, GLOW, ''); }
  L.coll = [F.at(...A1, 8.4), F.at(...A2, 8.4), F.at(...M, 12.5)]; for (let i = 1; i < 12; i += 2) { const u = -33 + i * 68.5 / 12 + 1; L.coll.push(F.at(u, u + 2.4, -18.6, -18.05, 1.1)); }
  L.site = [[-34.5, -24.8], [37, -24.8], [37, 19.5], [-34.5, 19.5]].map(p => F.T(...p));
  return L;
}
