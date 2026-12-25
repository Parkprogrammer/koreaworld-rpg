// The large blocks across the street. Mapped outlines (OpenStreetMap, ODbL), corners simplified. No picture was found: every wall is an estimate.
// Samsung Heavy Industries R&D Center, Pangyo-ro 227beon-gil 23: 8 storeys above ground, 5 below, December 2014. Silicon Park, Pangyo-ro 255beon-gil 35: 9 above,
// 4 below, 54,675 m2, 2012. Bridge Tower, Pangyo-ro 227beon-gil 6: shops, a car park for 556 cars on floors 2 to 5 and 183 one-room flats in the floors above, 2015.
import { offset, groundSpan, fin, along } from '../../site.mjs';
import { shopfront } from '../../../lib/district/facades.mjs';
import { office, ribbons, uprights, punched, roof, beds, shrink } from '../../../lib/district/offices.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];

export const heavy = (() => {
  const R = [[10663.1, 17933.8], [10624.9, 17987.4], [10678.2, 18026.4], [10716.5, 17972.4]];
  return { lot: offset(R, 3), build(a) {
    // Pale floor bands over blue grey glass, one glazed strip a side.
    const top = office(a, R, { floors: 7, h: 4.5, lobby: 6.4, back: 2.4, core: [.5, .3], hex: 0xc8ced1, far: 0x9aa9b1, posts: 9, skin: (a, e, s) => {
      const c = e.len * .36, k = c + 9;
      ribbons(a, e, { ...s, s1: c, band: 1.35, out: .45, wall: 0xdfe3e4, glass: 0x3e5c6e, bay: 3.2 }); uprights(a, e, { ...s, s0: c, s1: k, bay: 1.5, post: .1, out: .2, group: 0, wall: 0xb9c4c9, glass: 0x4b7088 }); ribbons(a, e, { ...s, s0: k, band: 1.35, out: .45, wall: 0xdfe3e4, glass: 0x3e5c6e, bay: 3.2 });
    }, roofing: { green: shrink([along(R[0], R[1], .08, 0), along(R[0], R[1], .92, 0), along(R[3], R[2], .92, 0), along(R[3], R[2], .08, 0)], .86, .16) } });
    beds(a, R, 0); beds(a, R, 3); return { h: high(R, top) };
  } };
})();

export const silicon = (() => {
  const R = [[10691.4, 17876.6], [10668, 17909.8], [10727.4, 17951.5], [10748, 17922.2], [10754.5, 17926.9], [10768.9, 17906.7], [10707.6, 17863.4], [10695.9, 17879.7]];
  return { lot: [[10690.6, 17872.6], [10664, 17910.6], [10728.2, 17955.6], [10748.8, 17926.6], [10755.2, 17931], [10773, 17906], [10706.8, 17859.4], [10695.2, 17875.6]], build(a) {
    const top = office(a, R, { floors: 8, h: 4.35, lobby: 5.6, back: 1.6, core: null, solid: false, hex: 0xb7babb, skin: (a, e, s) => e.len < 12 ? ribbons(a, e, { ...s, band: 1.1, out: .2, wall: 0x858d92, glass: 0x3f5a69 }) : uprights(a, e, { ...s, bay: 3.4, post: .8, out: .35, group: 1, band: 1, wall: 0xcdd0d0, glass: 0x3f5a69 }) });
    const lo = groundSpan(R)[0] - 2; a.mass([R[0], R[1], R[2], R[3]], lo, top + 1.2, 0x9ba3a6); a.mass([R[7], R[3], R[4], R[5], R[6]], lo, top + 1.2, 0x9ba3a6);
    const core = [[10697, 17892], [10688, 17904.6], [10722, 17928.6], [10731, 17916]]; a.walls(core, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4.4), 0, 0xaeb2b3)); a.slab(core, top + 4.4, 0x8f918e); a.mass(core, top, top + 4.4, 0xaeb2b3, { wall: 10, open: true });
    beds(a, R, 1); beds(a, R, 5); return { h: high(R, top) };
  } };
})();

export const bridge = (() => {
  const P = [[10686.3, 18085], [10657.6, 18110], [10716.1, 18184.5], [10747.8, 18157.3]], T = [[10686.3, 18089.1], [10661.5, 18110.7], [10716.6, 18178.6], [10744.3, 18156.9], [10735.3, 18146.6], [10718.8, 18161.3], [10678.5, 18115.4], [10696, 18100.7]];
  return { lot: offset(P, 2.4), build(a) {
    const base = groundSpan(P)[1] + .1, lo = groundSpan(P)[0] - 2, y1 = base + 5, H = 3.3, y2 = y1 + 4 * H, h = 3.6, top = y2 + .6 + 3 * h;
    a.walls(P, e => {
      shopfront(a, e, { low: lo, top: y1, bay: 3.6, lit: .6 });
      // Car park: open floors behind pale horizontal slats.
      e.quad(a.b, 0, e.len, a.up(y1), a.up(y2 + .6), -.5, 0x3b4043);
      for (let f = 0; f <= 4; f++) fin(a.b, e, 0, e.len, a.up(y1 + f * H - (f ? .3 : 0)), a.up(y1 + f * H + (f < 4 ? .9 : .6)), -.5, .1, 0xd6d4cd);
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) e.quad(k === 1 ? a.b : a.d, 0, e.len, a.up(y1 + f * H + 1.25 + k * .55), a.up(y1 + f * H + 1.43 + k * .55), .02, 0xb3aea3);
      const n = Math.round(e.len / 8); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .6, c * e.len / n); fin(a.b, e, s, s + .6, a.up(y1), a.up(y2 + .6), -.5, .16, 0xd6d4cd); }
    });
    a.slab(P, y2 + .3, 0x7f8c62); a.mass(P, lo, y2 + .6, 0xb6b3aa);
    a.walls(T, e => e.len < 2 ? e.quad(a.b, 0, e.len, a.up(y2), a.up(top), 0, 0xd9d5ca) : punched(a, e, { y0: y2 + .3, floors: 3, h, bay: 3.5, win: .56, tall: .6, wall: 0xddd9cf, glass: 0x435b69, lit: .3, glow: 0x7d7663 }));
    roof(a, T, y2 + .3 + 3 * h, { hex: 0xd1cdc2 });
    for (const m of [[T[0], T[1], T[6], T[7]], [T[1], T[2], T[5], T[6]], [T[2], T[3], T[4], T[5]]]) a.mass(m, y2, top + .9, 0xc9c5ba, { open: true });
    return { h: high(P, top - .3) };
  } };
})();
