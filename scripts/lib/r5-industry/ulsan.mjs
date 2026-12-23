// Research campus building in the Ulsan Techno industrial complex, on the C shaped
// plan mapped in OpenStreetMap. Origin 30 m east and 45 m north of 35.5122, 129.2966.
// Floors, facade, entrance and colours are estimated.
import { createLeveled, mulberry32, ribbon, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, LIT, entrance, roofGear } from './block.mjs';
import { lamp } from './parts.mjs';

const at = pts => pts.map(([x, z]) => [x - 30, z + 45]);
export const MAIN = at([[6.5, -43.6], [57.5, -68.5], [72.1, -48.4], [83, -54.9], [65.8, -74.5], [55.5, -92.3], [-12.5, -51.2], [-9.5, -46], [-16, -42], [-3.6, -20.6], [8.7, -23], [9.6, -31.5]]);
export const HALL = at([[4.9, -.7], [38.9, -21.3], [26.9, -42], [9.6, -31.5], [8.7, -23]]);

export function ulsan() {
  const L = createLeveled({ flat: true, emissive: [1, .85, .6], matte: { rough: .7, metal: .05 } }), { b, d } = L, rng = mulberry32(71);
  const WHITE = 0xd5d3cc, GREY = 0x8d9498, CLAY = 0x966a56;
  const top = block(L, MAIN, { rng, floors: 5, fh: 3.7, down: -11, wall: WHITE, base: 0x8c8a84, mod: 3.4,
    pick: (i, e) => i === 0 ? { band: GREY, sill: .75 } : [2, 6, 8].includes(i) ? { wall: CLAY, band: CLAY, pier: 1.1 } : [7, 10, 11].includes(i) ? { blank: true, wall: CLAY } : {} });
  // Lower level opens to the street on the downhill north side.
  walls(MAIN, (e, i) => {
    if (i !== 5) return;
    for (let s = 24; s + 4.2 < e.len - 2; s += 5) {
      e.quad(b, s, s + 3.8, -3.1, -.7, .03, 0x43545f, GLASS);
      e.bar(d, s, s + 3.8, -.7, -.58, .02, .12, 0xc9ccca); e.quad(d, s + 1.85, s + 1.95, -3.1, -.7, .05, 0xc9ccca);
    }
    // Clay coloured sun fins in a loose rhythm.
    for (let c = 1; c < 24; c++) { const s = .7 + (e.len - 1.4) * c / 24; if (c % 3) e.bar(c % 3 === 1 ? b : d, s - .06, s + .06, 3.7, 18.4, 0, .42, CLAY); }
  });
  walls(MAIN, (e, i) => { if (i === 0) entrance(L, e, e.len * .42, 9, { down: -5 }); });
  // Lecture hall: lower block with a roof that rises to the south.
  const hy = ([x, z]) => 9.2 + (z - 3) * .055, mid = HALL;
  walls(mid, (e, i) => {
    const p = mid[i], q = mid[(i + 1) % 5], g = i === 1;
    const y0 = hy(p), y1 = hy(q), hex = g ? 0x4b6072 : CLAY;
    if (i === 3) return; // hidden behind the main block
    b.pushQuad(0, e.p(0, -9, 0), e.p(0, .5, 0), e.p(e.len, .5, 0), e.p(e.len, -9, 0), 0x8c8a84, [e.dz, 0, -e.dx]);
    const nrm = e.p(1, 0, 1).map((v, k) => v - e.p(1, 0, 0)[k]);
    b.pushQuad(0, e.p(0, .5, 0), e.p(0, y0, 0), e.p(e.len, y1, 0), e.p(e.len, .5, 0), WHITE, nrm);
    if (g) { // tall foyer glass
      e.quad(b, 1, e.len - 1, .9, 7.6, .06, hex, GLASS);
      for (let k = 0; k <= 12; k++) { const s = 1 + (e.len - 2) * k / 12; e.bar(k % 3 ? d : b, s - .05, s + .05, .9, 7.6, .04, .2, 0xc9ccca); }
      for (const y of [3.1, 5.4]) e.quad(d, 1, e.len - 1, y, y + .08, .12, 0xc9ccca);
      for (const k of [2, 3, 7]) e.quad(b, 1 + (e.len - 2) * k / 12 + .15, 1 + (e.len - 2) * (k + 1) / 12 - .15, 1.1, 3, .08, LIT, GLOW);
    } else {
      const n = Math.max(2, Math.round(e.len / 1.4));
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .1, Math.max(.1, e.len * k / n)); e.quad(d, s - .02, s + .02, .5, Math.min(y0, y1) - .3, .015, 0xa9a69e); }
      if (i === 0) for (const [k, s] of [3, 5.4, 11, 13.4, 15.8, 23, 25.4, 33].entries()) { e.quad(b, s, s + 1.1, k % 3 ? 2 : 3.6, 7.2, .03, 0x46586a, GLASS); e.bar(d, s - .12, s, k % 3 ? 1.9 : 3.5, 7.3, 0, .22, CLAY); }
    }
  });
  for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) b.pushTri(0, ...t.map(k => [mid[k][0], hy(mid[k]), mid[k][1]]), 0xa3a29c, [0, 1, 0]);
  walls(mid, (e, i) => { const p = mid[i], q = mid[(i + 1) % 5]; ribbon(b, [e.p(0, hy(p), .1), e.p(e.len, hy(q), .1)], .5, 0xb9bbb8); });
  roofGear(L, [['house', -28, -4, 7, 5], ['house', 22, -36, 8, 5], ['ac', -15, -13, 5], ['ac', 8, -26, 4], ['ac', 34, -21, 3]], top + .1, -Math.PI / 6.1);
  // Solar panels along the main roof.
  for (let k = 0; k < 7; k++) { const x = -10 + k * 4.2, z = -19 - k * 2.55, a = -.545, c = Math.cos(a) * 1.8, s = Math.sin(a) * 1.8, n = [-Math.sin(a), Math.cos(a)];
    b.pushQuad(0, [x - c, top + .5, z - s], [x + c, top + .5, z + s], [x + c - n[0] * 1.9, top + 1.5, z + s - n[1] * 1.9], [x - c - n[0] * 1.9, top + 1.5, z - s - n[1] * 1.9], 0x2c3a4c, [n[0], 1.6, n[1]]); }
  for (const [x, z, a] of [[-12, 4, 2], [8, 22, 3.6], [22, 14, 4]]) lamp(b, d, x, z, 4.6, { a });
  return { L };
}
