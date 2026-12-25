// The data centre campus and five offices at the north end of the street. Mapped outlines (OpenStreetMap, ODbL), corners simplified.
// SK Pangyo Campus, Pangyo-ro 255beon-gil 46 (A, 6 storeys above ground, 4 below, in use since 2014) and 38 (B). C's Tower, no. 58: 8 above, 2 below, 22,641 m2, 2014.
// I&C, no. 24: 9 above, 4 below, 14,399 m2, reinforced concrete, 2013. Soulbrain (34), DHK (28) and Wonik (20) have 9 storeys on the map.
// No picture was found: walls, colours and entrances are estimates, made to differ the way such a street does.
import { offset, groundSpan, fin, along } from '../../site.mjs';
import { louvres, lattice, finned } from '../../../lib/district/facades.mjs';
import { office, ribbons, uprights, punched, roof, beds, shrink } from '../../../lib/district/offices.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];
const tower = (ring, spec, bed) => ({ lot: offset(ring, 2.2), build(a) { const top = office(a, ring, spec); if (bed != null) beds(a, ring, bed, 2.6); return { h: high(ring, top) }; } });

/** Row of cooling units on a roof between two world points. */
function coolers(a, from, to, y, n) {
  for (let i = 0; i < n; i++) {
    const r = [along(from, to, (i + .08) / n, 2), along(from, to, (i + .92) / n, 2), along(from, to, (i + .92) / n, -2), along(from, to, (i + .08) / n, -2)];
    a.walls(r, e => { e.quad(a.b, 0, e.len, a.up(y), a.up(y + 2.6), 0, 0xb4babd); e.quad(a.d, .2, e.len - .2, a.up(y + .6), a.up(y + 1.9), .02, 0x5d666b); }); a.slab(r, y + 2.6, 0x7d8588);
  }
}

// A: machine halls behind broad metal louvres, offices behind a glazed strip, cooling units behind a screen on the roof.
export const skA = (() => {
  const R = [[10601.1, 17773.5], [10556.6, 17835.6], [10613.6, 17876.8], [10668.7, 17799.9], [10631.2, 17772.7], [10623.6, 17783], [10608.5, 17772.3]];
  return { lot: offset([[10603, 17771], [10556.6, 17835.6], [10613.6, 17876.8], [10668.7, 17799.9], [10631.2, 17772.7]], 3), build(a) {
    const top = office(a, R, { floors: 5, h: 5.1, lobby: 6, back: 1.4, core: null, solid: false, posts: 9, hex: 0xaeb6ba, skin: (a, e, s) => {
      if (e.len < 20) return ribbons(a, e, { ...s, band: 1.4, out: .2, wall: 0xb9c0c4, glass: 0x3c5868 });
      const c = e.len * (s.i % 2 ? .62 : .24), k = c + 11, metal = { window: 1.25, out: .35, wall: 0xb9c0c4, dark: 0x858e93, glass: 0x35526a, bay: 5 };
      louvres(a, e, { ...s, ...metal, s1: c }); uprights(a, e, { ...s, s0: c, s1: k, bay: 1.6, post: .1, out: .22, group: 0, wall: 0xd4dadc, glass: 0x41667e }); louvres(a, e, { ...s, ...metal, s0: k });
    }, roofing: { h: 1.6 } });
    const lo = groundSpan(R)[0] - 2; a.mass([R[6], R[0], R[1], R[2], [10661.5, 17809.9]], lo, top + 1.6, 0xa3abaf, { wall: 10 }); a.mass([R[5], [10661.5, 17809.9], R[3], R[4]], lo, top + 1.6, 0xa3abaf, { wall: 10 });
    const yard = shrink([[10604, 17778], [10562, 17836], [10613, 17872], [10656, 17812]], .78, .74); a.walls(yard, e => { e.quad(a.b, 0, e.len, a.up(top), a.up(top + 3.8), 0, 0x9aa3a8); for (let k = 1; k < 7; k++) e.quad(a.d, 0, e.len, a.up(top + k * .54), a.up(top + k * .54 + .08), .02, 0x6b757a); }); a.walls(yard, e => a.b.pushQuad(0, e.p(0, a.up(top), -.02), e.p(0, a.up(top + 3.8), -.02), e.p(e.len, a.up(top + 3.8), -.02), e.p(e.len, a.up(top), -.02), 0x848d92, [-e.dz, 0, e.dx]));
    for (const t of [.25, .5, .75]) coolers(a, along(along(yard[0], yard[3], t), along(yard[1], yard[2], t), .08), along(along(yard[0], yard[3], t), along(yard[1], yard[2], t), .92), top, 7);
    beds(a, R, 2); return { h: high(R, top + 2.6) };
  } };
})();
// B: the office block of the campus, in the same metal with more glass.
export const skB = tower([[10761, 17845.6], [10779.7, 17819.8], [10747, 17796.2], [10728.6, 17821.9]], { floors: 8, h: 4.1, lobby: 5.4, skin: uprights, spec: { bay: 2.1, post: .34, out: .45, group: 2, band: .7, wall: 0xb9c0c4, glass: 0x41667e }, hex: 0xaeb6ba, far: 0x84959f, core: [.45, .42] }, 3);
// Pale stone with upright windows and a glazed corner strip to the street.
export const soulbrain = tower([[10784, 17823.7], [10762.3, 17854.1], [10792, 17876], [10814.3, 17845.2]], { floors: 8, h: 4.3, lobby: 5.8, hex: 0xcfc9bb, far: 0xb3b0a6, core: [.4, .45], skin: (a, e, s) => {
  const k = e.len - 8; punched(a, e, { ...s, s1: k, bay: 3.1, win: .58, tall: .66, wall: 0xd5cfc1, glass: 0x3f5868 }); ribbons(a, e, { ...s, s0: k, band: .4, out: .1, wall: 0x8fa0a8, glass: 0x4a7086, bay: 1.6 });
} }, 1);
// Dark metal bands and clear ribbon windows.
export const dhk = tower([[10818.3, 17847.6], [10794.3, 17881.2], [10812.3, 17894.8], [10837.1, 17861.1]], { floors: 8, h: 4.35, lobby: 5.6, back: 1.5, skin: ribbons, spec: { band: 1.25, out: .3, wall: 0x6d767c, glass: 0x54717f, line: 0x9ba4a9, bay: 2.8, pier: .4 }, hex: 0x747d83, far: 0x6e7d86, core: [.4, .5] }, 1);
// White floor lines and slim dark fins over blue glass.
export const inc = tower([[10881.7, 17893.3], [10852.7, 17872.2], [10838, 17893.2], [10866.8, 17914.2]], { floors: 8, h: 4.35, lobby: 5.6, back: 1.6, skin: finned, spec: { bay: 1.5, band: .6, wall: 0xe4e6e4, dark: 0x3a454c, glass: 0x4a6f88, every: 2 }, hex: 0xdfe1df, far: 0x7e97a5, core: [.4, .5] }, 0);
// A deep grid of warm grey panels.
export const wonik = tower([[10910.5, 17914.5], [10892.6, 17901.4], [10868.3, 17935.4], [10886.2, 17948.5]], { floors: 8, h: 4.35, lobby: 5.6, back: 1.6, skin: lattice, spec: { bay: 2.7, post: .6, band: .9, depth: .45, wall: 0xb8b1a6, glass: 0x425a68 }, hex: 0xb0a99e, far: 0x98968f, core: [.5, .4] }, 1);
// C's Tower: two wings joined at the back round a court that opens to the street.
export const cs = (() => {
  const R = [[10558.5, 17857.3], [10537.7, 17885.8], [10544.6, 17890.8], [10530.9, 17910.2], [10566.6, 17935.6], [10579.9, 17917.6], [10561.7, 17904.5], [10569.1, 17893.4], [10581.3, 17901.7], [10594.1, 17883.5]];
  return { lot: offset([[10558.5, 17857.3], [10530.9, 17910.2], [10566.6, 17935.6], [10594.1, 17883.5]].map((p, i) => i === 1 ? [10529.5, 17909] : p), 2.6), build(a) {
    const top = office(a, R, { floors: 7, h: 4.15, lobby: 5.4, back: 1.2, core: null, solid: false, hex: 0xd2d6d6, skin: (a, e, s) => {
      if (s.i >= 5 && s.i <= 7) return uprights(a, e, { ...s, bay: 1.7, post: .1, out: .2, group: 0, wall: 0xc4cdd1, glass: 0x4d7284, lit: .2 });
      ribbons(a, e, { ...s, band: 1.2, out: .28, wall: s.i === 1 || s.i === 2 ? 0x9da5a8 : 0xdde0df, glass: 0x415f70, bay: 3 });
    } });
    const lo = groundSpan(R)[0] - 2, X = [10545.6, 17875.1], Y = [10561.7, 17904.5];
    for (const m of [[R[0], X, R[8], R[9]], [X, R[1], Y, R[7]], [[10544.6, 17890.8], R[3], R[4], R[5]]]) a.mass(m, lo, top + 1.2, 0xa9b3b7);
    for (const c of [[[10560, 17868], [10554, 17876], [10569, 17887], [10575, 17879]], [[10548, 17901], [10543, 17908], [10558, 17919], [10563, 17912]]]) { a.walls(c, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4), 0, 0xaeb4b5)); a.slab(c, top + 4, 0x8f918e); a.mass(c, top, top + 4, 0xaeb4b5, { wall: 10, open: true }); }
    a.slab([[10562.6, 17904], [10580, 17916.6], [10590, 17902.6], [10581.6, 17902.4], [10569.8, 17894.4]], groundSpan(R)[1] + .06, 0xaaa69b);
    beds(a, R, 9, 2.4); return { h: high(R, top) };
  } };
})();
