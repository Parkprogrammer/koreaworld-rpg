// Namhae county hall, the old complex still in use. Published: a two storey building of 1959, enlarged and
// remodelled over the years (https://www.kpinews.kr/newsView/179548220617516), to be pulled down in 2028 once
// the new hall being built on the same grounds opens (https://view.asiae.co.kr/en/article/2026040610493785913).
// Plan: L shaped OpenStreetMap outline (ODbL), squared up. Estimated: heights, which wing is older, windows,
// porch, colours, roof fittings and the lettering. The unfinished new hall is not shown.
// World axes, y = 0 at the yard.
import { createLeveled, addBox, ribbon, slab } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, steps, letters, flags, joints, rail, apron, GLASS } from './kit.mjs';

export const RY = 0;
export const POLY = [[-13, -8], [20, -8.5], [20, -15.5], [60.5, -15.5], [60.5, 9.5], [0, 9.5], [0, 42], [6.6, 42], [6.6, 67], [-16.6, 67], [-16.6, 42], [-13, 42]];
export const COLL = [[-11.8, 21.5, -6.9, 5.2, 8.9], [21.5, 59.2, -14.2, 5.2, 8.9], [-11.8, -2.2, 5.2, 43, 12.4], [-15.3, 5.2, 43, 65.5, 9.4]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .02 }, emissive: [1, .86, .62], seed: 11 }), { b, d } = L;
  const W = 0xd3cdbf, W2 = 0xc9c4b8, BASE = 0x8d877c, TR = 0x7f8b8a, T = [.6, 4.4, 8];
  const base = (e, s0 = 0, s1 = e.len) => e.quad(b, s0, s1, -3, .62, .05, BASE);
  // Older front wing: two storeys, long rows of windows under a thin eave slab, set forward at the east end.
  const M = faces(-11.8, 59.2, -14.2, 5.2), A = faces(-11.8, 21.5, -6.9, 5.2), E = faces(21.5, 59.2, -14.2, 5.2);
  const o = { wall: W, sill: .95, head: .75, frame: 0xd8dad6, depth: .2 };
  const lit = (c, r) => (c * 5 + r * 7) % 11 === 0;
  rows(L, M.f, 9.6, 27.7, T, { ...o, cols: 6, pier: .7, lit }); rows(L, M.f, 38.7, 71, T, { ...o, cols: 10, pier: .7, lit });
  rows(L, A.k, 0, 33.3, T, { ...o, cols: 10, pier: 1.3, sill: 1.3 }); rows(L, E.k, 0, 37.7, T, { ...o, cols: 12, pier: 1.1 });
  rows(L, E.r, 0, 19.4, T, { ...o, cols: 4, pier: 2.4 }); rows(L, E.l, 0, 7.3, T, { ...o, cols: 1, pier: 4.5 }); rows(L, A.l, 0, 12.1, T, { ...o, cols: 2, pier: 3 });
  for (const e of [M.f, A.k, E.k, E.r, E.l, A.l]) base(e);
  const RM = [[-11.8, -6.9], [21.5, -6.9], [21.5, -14.2], [59.2, -14.2], [59.2, 5.2], [-11.8, 5.2]];
  parapet(b, RM, 8, .9, W, 0x7e8a7c);
  // Thin sun slabs over both storeys on the yard side.
  for (const [y, k] of [[3.95, .9], [7.55, 1.1]]) for (const [x0, x1] of [[-2.2, 15.9], [26.9, 59.5]]) addBox(b, x0, x1, y, y + .16, 5.2, 5.2 + k, tone(W, 1.02), 0, { bottom: true });
  for (let i = 0; i < 6; i++) if (i !== 2) { const x = [1, 7.1, 13, 30, 40, 51][i]; ribbon(d, [[x, .2, 5.28], [x, 7.5, 5.28]], .1, TR, { across: [1, 0, 0] }); }
  // Centre: stepped up entrance bay with a porch on four square posts and the name above.
  const C = faces(15.9, 26.9, 3, 6.4); C.f.quad(b, 0, 11, -3, .62, .02, BASE);
  curtain(L, C.f, 1, 10, .6, 3.5, { cols: 5, levels: [2.7], glass: 0x5f737c, depth: .25, lit: (c, r) => r === 0 && c !== 2 });
  curtain(L, C.f, 1, 10, 4.7, 8.2, { cols: 6, levels: [7], glass: 0x5b6d77, depth: .25 });
  for (const [s0, s1, y0, y1] of [[0, 1, .6, 11], [10, 11, .6, 11], [1, 10, 3.5, 4.7], [1, 10, 8.2, 11]]) C.f.quad(b, s0, s1, y0, y1, 0, 0xd8d5cc);
  for (const e of [C.l, C.r]) e.quad(b, 0, e.len, -3, 11, 0, 0xd8d5cc); C.k.quad(b, 0, C.k.len, 8, 11, 0, 0xd8d5cc); slab(b, rect(15.9, 26.9, 3, 6.4), 11, 0x8f918c);
  joints(d, C.f, 0, 11, [.6, 3.5, 4.7, 8.2, 8.9], [], 0xa9a599); doors(L, C.f, 5.5, .6, { w: 1.7, o: -.17 });
  letters(b, C.f, '남해군청', 2.65, 9.15, 1.35, .04, 0x2f4d63, { weight: .13 });
  addBox(b, 15.2, 27.6, 3.75, 4.3, 6.4, 11, 0xcfcbc0, 0, { bottom: true }); addBox(d, 15.15, 27.65, 4.3, 4.38, 6.4, 11.05, TR);
  for (const x of [15.9, 26.9]) for (const z of [10.4]) addBox(b, x - .28, x + .28, .3, 3.75, z - .28, z + .28, 0xcfcbc0); for (const x of [19.4, 23.4]) addBox(b, x - .28, x + .28, .3, 3.75, 10.12, 10.68, 0xcfcbc0);
  addBox(b, 15, 27.8, -2.6, .3, 6.4, 11.2, 0xa29e93); steps(b, 17.4, 25.4, 7.4, .3, .6, 2, 0xb1ada2); addBox(b, 17.4, 25.4, .3, .6, 6.4, 7.4, 0xb1ada2); steps(b, 15, 27.8, 11.2, 0, .3, 2, 0xb1ada2);
  for (const x of [18, 21.4, 24.8]) d.pushQuad(0, [x - .3, 3.74, 8.4], [x + .3, 3.74, 8.4], [x + .3, 3.74, 9], [x - .3, 3.74, 9], 0xe6e2d4, [0, -1, 0]);
  // Later west wing: three storeys, one room deep.
  const Q = faces(-11.8, -2.2, 5.2, 43), t3 = [.6, 4.4, 7.9, 11.4];
  rows(L, Q.r, 0, 37.8, t3, { ...o, wall: W2, band: tone(W2, .96), cols: 11, pier: .9, skip: (c, r) => c === 5 && r === 0, lit: (c, r) => (c * 3 + r * 4) % 10 === 0 }); rows(L, Q.l, 0, 37.8, t3, { ...o, wall: W2, cols: 11, pier: 1.5, sill: 1.2 });
  for (const e of [Q.r, Q.l]) base(e); for (const e of [Q.f, Q.k]) e.quad(b, 0, e.len, 8, 11.4, 0, W2);
  parapet(b, rect(-11.8, -2.2, 5.2, 43), 11.4, 1, W2, 0x7e8a7c);
  for (const s of [.45, 13.2, 27.3]) ribbon(d, [Q.r.p(s, .3, .08), Q.r.p(s, 11.3, .08)], .1, TR, { across: [0, 0, 1] });
  doors(L, Q.r, 18.9, .6, { w: 1.6, o: .06 }); addBox(b, -2.2, -.5, 3, 3.15, 22, 25.6, 0xcfcbc0, 0, { bottom: true }); addBox(b, -2.2, -.9, -2.6, .58, 22.6, 25, 0xa8a499);
  // South block: assembly hall with tall windows and its own door.
  const S = faces(-15.3, 5.2, 43, 65.5), ts = [.6, 4.2, 8.5];
  rows(L, S.f, 0, 20.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 5, pier: 1.5 }); rows(L, S.r, 0, 22.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 6, pier: 1.4, skip: (c, r) => c === 2 && r === 0, lit: (c, r) => r === 1 && c > 2 && c < 5 });
  rows(L, S.l, 0, 22.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 6, pier: 1.8 }); S.k.quad(b, 0, 20.5, .6, 8.5, 0, 0xb09b86);
  for (const e of [S.f, S.r, S.l, S.k]) base(e); parapet(b, rect(-15.3, 5.2, 43, 65.5), 8.5, .9, 0xb9a48e, 0x7e8a7c);
  doors(L, S.r, 9.3, .6, { w: 2.2, o: .06 }); addBox(b, 5.2, 7.2, 3.1, 3.3, 53.8, 58.6, 0xcfcbc0, 0, { bottom: true }); addBox(b, 5.2, 6.6, -2.6, .58, 54.4, 58, 0xa8a499); for (const z of [54.1, 58.3]) addBox(b, 6.8, 7, -.5, 3.1, z - .1, z + .1, 0x8b9091);
  joints(d, S.f, 0, 20.5, [1.4, 2.8, 4.1, 5.6, 7, 8.4], [], 0x95816d); joints(d, S.r, 0, 22.5, [1.4, 4.1, 8.4], [], 0x95816d);
  // Roofs: stair heads, a yellow water tank, machines and a mast.
  solid(b, 28.5, 34, -5.5, -.5, 8, 11, W); solid(b, -10.8, -6.2, 20, 26, 11.4, 14, W2); solid(b, 46, 48.6, -10, -7.4, 8, 10.2, 0xb9a85c, 0xc4b468);
  plant(L, 40, -6, 8, 3.2, 1.8, 1.7); plant(L, -7, 36, 11.4, 2.4, 1.6, 1.5); plant(L, -5, 55, 8.5, 4, 2, 1.6); units(d, [[2, -5.6], [3.4, -5.6], [4.8, -5.6], [51, -12.6], [52.4, -12.6], [-10.6, 9], [-10.6, 10.4]], 8); units(d, [[8, -7.6], [9.2, -7.6], [30, -14.8], [31.2, -14.8], [-12.4, 15, 1], [-12.4, 16.3, 1]], .1);
  ribbon(b, [[31.2, 11, -3], [31.2, 19, -3]], .16, 0x9da2a3, { across: [1, 0, 0] }); ribbon(b, [[31.2, 11, -3], [31.2, 19, -3]], .16, 0x9da2a3, { across: [0, 0, 1] }); for (const y of [16, 17.4]) ribbon(d, [[30.2, y, -3], [32.2, y, -3]], .06, 0x9da2a3);
  // Ramp, flags and a stone name block at the porch.
  b.pushQuad(0, [27.8, .3, 6.6], [27.8, .3, 8], [33.4, .02, 8], [33.4, .02, 6.6], 0xaaa69b, [0, 1, 0]); b.pushQuad(0, [27.8, -.4, 8], [27.8, .3, 8], [33.4, .02, 8], [33.4, -.4, 8], 0x918d83, [0, 0, 1]); rail(d, [[27.8, 8], [33.4, 8]], .1);
  flags(L, 38.5, 8.6, 0);
  return L;
}
