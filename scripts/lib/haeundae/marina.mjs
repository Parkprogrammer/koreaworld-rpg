// Suyeongman yachting centre as it stood since 1986: club house with ship decks, quay, floating jetties, moored yachts.
import { createLeveled, ribbon, addBox, railing, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, prism, shopfront, walls } from './frame.mjs';

const WHITE = 0xd4d3cd, DECK = 0xa58c70, GREY = 0xa9adaa, STEEL = 0xb6bbbd, DARK = 0x3f4c54, ALU = 0xc3c7c8;
const { cos, sin, PI, hypot } = Math;
// Club house: middle and long axis from the map outline (ODbL). u runs along it to the south east, w towards the city.
const H = frame([107, -90], [.671, .741], [.741, -.671]);
const oct = (a, c, k) => [[-a + k, -c], [a - k, -c], [a, -c + k], [a, c - k], [a - k, c], [-a + k, c], [-a, c - k], [-a, -c + k]];

/** Sailing yacht. Nose along heading, waterline at y. */
function yacht({ b, d }, x, z, a, len, y, { hull = WHITE, stripe = 0x2f5573, cover = 0x35618a, motor = false } = {}) {
  const B = frame([x, z], [cos(a), sin(a)]), w = len * (motor ? .165 : .15), S = [[-.5, .74, 0], [-.18, 1, 0], [.18, .84, .04], [.36, .46, .1], [.5, .03, .16]], fb = len * (motor ? .13 : .1);
  const p = (i, s, k) => { const [t, m, up] = S[i], f = [.55, .9, 1][k]; return B.at(t * len, [y - .7, y + fb * .28, y + fb * (1 + up * 2)][k], s * w * m * f); };
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) b.pushQuad(0, p(i, s, k), p(i + 1, s, k), p(i + 1, s, k + 1), p(i, s, k + 1), k ? hull : stripe);
    b.pushQuad(0, p(i, -1, 2), p(i + 1, -1, 2), p(i + 1, 1, 2), p(i, 1, 2), 0xc9c4b6);
  }
  b.pushQuad(0, p(0, -1, 0), p(0, 1, 0), p(0, 1, 2), p(0, -1, 2), hull);
  const dk = y + fb;
  // Coach roof, sloped at the front, dark window band.
  const box = (u0, u1, y0, y1, k0, k1, hex, slope = .8, m = 0) => {
    const q = [[u0, -k0], [u1, -k0 * .7], [u1, k0 * .7], [u0, k0]], t = [[u0 + .1, -k1], [u1 - slope, -k1 * .7], [u1 - slope, k1 * .7], [u0 + .1, k1]];
    q.forEach((_, i) => { const j = (i + 1) % 4; b.pushQuad(m, B.at(q[i][0], y0, q[i][1]), B.at(q[j][0], y0, q[j][1]), B.at(t[j][0], y1, t[j][1]), B.at(t[i][0], y1, t[i][1]), hex); });
    b.pushQuad(0, ...t.map(v => B.at(v[0], y1, v[1])), WHITE);
  };
  if (motor) {
    box(-.3 * len, .26 * len, dk, dk + 1.1, w * .78, w * .7, 0x33434e, 1.5, GLASS); box(-.32 * len, .1 * len, dk + 1.1, dk + 1.35, w * .8, w * .8, WHITE, .3);
    box(-.16 * len, .02 * len, dk + 1.35, dk + 2, w * .5, w * .42, WHITE, .7); ribbon(b, [B.at(-.2 * len, dk + 1.3, 0), B.at(-.24 * len, dk + 3.1, 0)], .16, WHITE, { across: [cos(a), 0, sin(a)] });
    return;
  }
  box(-.14 * len, .22 * len, dk, dk + .5, w * .62, w * .5, 0x44525b, .7);
  const m = B.at(.06 * len, 0, 0), top = dk + len * 1.18, mast = (h, r) => { for (const q of [[r, 0, 0], [0, 0, r]]) b.pushQuad(0, [m[0] - q[0], dk, m[2] - q[2]], [m[0] + q[0], dk, m[2] + q[2]], [m[0] + q[0], h, m[2] + q[2]], [m[0] - q[0], h, m[2] - q[2]], ALU); };
  mast(top, .085);
  // Boom with the sail folded under its cover.
  const e = B.at(-.33 * len, dk + 1.25, 0), s = [m[0], dk + 1.45, m[2]]; tube(b, [s, e], .15, cover, { sides: 3 });
  const st = [B.at(.49 * len, dk + .3, 0), B.at(-.49 * len, dk + .1, 0)]; st.forEach((q, i) => ribbon(i ? d : b, [q, [m[0], top - .1, m[2]]], i ? .03 : .08, i ? 0x9aa0a2 : ALU, { across: [cos(a), 0, sin(a)] }));
  const sp = dk + len * .66, c = [-1, 1].map(k => B.at(.05 * len, sp, k * w * .55)); ribbon(d, c, .07, ALU); for (const k of [0, 1]) { const q = B.at(.04 * len, dk, (k ? 1 : -1) * w * .95); ribbon(d, [q, c[k], [m[0], top - .1, m[2]]], .025, 0x9aa0a2, { across: [cos(a), 0, sin(a)] }); }
}

export function marina() {
  const L = createLeveled({ emissive: [1, .84, .6], matte: { rough: .6, metal: .05 }, seed: 43, flat: true }), { b, d } = L, G = 2.6;
  // Club house. Three decks step back like a ship, open galleries run around the upper two.
  const R = [oct(40.6, 12.2, 7), oct(38, 9.6, 6.2), oct(25, 6.6, 4.6)];
  const Y = [[G, 6.4], [6.8, 10.4], [10.8, 14.2]];
  R.forEach((r, i) => {
    const [y0, y1] = Y[i], ring = H.flat(r), out = H.flat(i === 0 ? oct(43, 14.4, 8) : i === 1 ? oct(40, 11.4, 7) : oct(26.4, 8, 5.2));
    prism(b, ring, i ? y0 : -3, y1, [0xbdb8ab, WHITE, WHITE][i], { top: false });
    walls(ring, (e, k) => {
      if (e.len < 3) return;
      const n = Math.max(1, Math.round(e.len / 11.5)), bay = e.len / n;
      for (let m = 0; m < n; m++) shopfront(L, e, { s0: m * bay + .45, s1: (m + 1) * bay - .45, y0: y0 + (i ? .75 : .35), y1: y1 - .55, bay: 2.6, o: .05, frame: 0xc4c8c8, glass: 0x456272, rails: 0, lit: q => (q * 5 + m * 3 + k + i) % 7 === 0 });
    });
    prism(b, out, y1, y1 + .4, WHITE, { top: i === 2 ? 0x9fa39f : 0xb09c83, bottom: 0xb4b6b2 });
    if (i < 2) { // white balustrade with a solid lower band
      const q = out.map(([x, z]) => [x, y1 + .4, z]); q.push(q[0]);
      ribbon(b, q.map(([x, y, z]) => [x, y + .3, z]), .6, WHITE); ribbon(b, q.map(([x, y, z]) => [x, y + 1.05, z]), .07, STEEL); ribbon(d, q.map(([x, y, z]) => [x, y + .82, z]), .04, STEEL);
      for (let k = 0; k < 8; k++) { const [p, t] = [q[k], q[k + 1]], n = Math.round(hypot(t[0] - p[0], t[2] - p[2]) / 3.4); for (let m = 0; m < n; m++) { const f = m / n, x = p[0] + (t[0] - p[0]) * f, z = p[2] + (t[2] - p[2]) * f; ribbon(d, [[x, y1 + .4, z], [x, y1 + 1.45, z]], .07, STEEL, { across: [.7, 0, .7] }); } }
    }
  });
  // Slender columns under the first deck.
  for (let k = 0; k <= 9; k++) for (const w of [-13.6, 13.6]) { const u = -33 + k * 66 / 9, p = H.at(u, 0, w); tube(b, [[p[0], 1.4, p[2]], [p[0], 6.4, p[2]]], .2, WHITE, { sides: 5 }); }
  // Race control room: raked glass all round, flat cap, signal mast.
  const c0 = oct(4.2, 3.4, 1.6).map(([u, w]) => [u - 14, w]), c1 = oct(5, 4.2, 1.9).map(([u, w]) => [u - 14, w]);
  H.prism(b, c0, 14.6, 15.4, WHITE, { top: false }); prism(b, H.flat(c0), 15.4, 17.7, 0x456272, { bucket: GLASS, top: false, topRing: H.flat(c1) });
  H.prism(b, oct(5.6, 4.8, 2.1).map(([u, w]) => [u - 14, w]), 17.7, 18.1, WHITE, { bottom: 0xb4b6b2 });
  c0.forEach((p, i) => ribbon(b, [H.at(p[0], 15.4, p[1]), H.at(c1[i][0], 17.7, c1[i][1])], .14, WHITE, { across: [.671, 0, .741] }));
  H.line(b, [[-14, 18.1, 0], [-14, 26.5, 0]], k => .14 - .08 * k, WHITE, { sides: 6 }); H.line(b, [[-16.4, 23, 0], [-11.6, 23, 0]], .05, WHITE); for (const s of [-1, 1]) ribbon(d, [H.at(-14, 26, 0), H.at(-14 + s * 2.4, 23, 0), H.at(-14 + s * 4.5, 18.1, 0)], .03, STEEL);
  H.box(b, 8, 17, 14.6, 16.2, -2.4, 2.4, 0xb4b8b6); for (let k = 0; k < 6; k++) ribbon(d, [H.at(8, 14.8 + k * .24, -2.43), H.at(17, 14.8 + k * .24, -2.43)], .08, 0x7f878a);
  // Water side stair from the plaza to the first deck, and the porch on the city side.
  for (let k = 0; k < 9; k++) H.box(b, -3.4, 3.4, k ? G + k * .44 - .44 : 1, G + (k + 1) * .44, -14.4 - (9 - k) * .56, -14.4 - (8 - k) * .56, 0xbab6ab);
  for (const s of [-3.4, 3.4]) ribbon(b, [H.at(s, G + 1.2, -19.4), H.at(s, 7.9, -14.4)], .08, STEEL);
  H.box(b, -7, 7, 5.5, 5.9, 13, 19, WHITE, 0, { bottom: 0xb4b6b2 }); for (const u of [-6, 6]) H.box(b, u - .25, u + .25, 1, 5.5, 18, 18.5, WHITE); H.box(b, -6, 6, 5.44, 5.5, 14.6, 14.8, 0xf2dcae, GLOW);
  // Row of plain flag masts on the plaza towards the water.
  [0x3f7fa6, 0xd4d3cd, 0xc0624a, 0xd0a04c, 0x5a9474, 0xd4d3cd, 0x3f7fa6].forEach((hex, i) => { const u = -30 + i * 4, p = H.at(u, 0, -27); tube(b, [[p[0], -1, p[2]], [p[0], 13, p[2]]], .08, STEEL, { sides: 5 }); const q = (s, y) => [p[0] + s * .9, y + sin(s * 2) * .08, p[2] + s * .35 + sin(s * 2.4) * .22]; for (let s = 0; s < 3; s++) b.pushQuad(0, q(s * .85, 11.2), q(s * .85 + .85, 11.2), q(s * .85 + .85, 12.8), q(s * .85, 12.8), hex); });

  // Quay wall along the north side of the basin (the map water starts here).
  addBox(b, -112, 14, -4, .55, 17.6, 19.4, 0xb0aca1); addBox(b, -112, 14, .55, .75, 19, 19.4, 0xc9a24a);
  for (let x = -108; x < 14; x += 8) { addBox(b, x - .2, x + .2, .55, 1, 18.1, 18.5, DARK); addBox(d, x - .28, x + .28, 1, 1.12, 18, 18.6, DARK); }
  for (let x = -106; x < 12; x += 4) addBox(d, x - .2, x + .2, -.9, .45, 19.4, 19.62, 0x2e3335);
  // Three floating jetties with fingers, piles and gangways.
  const y = -.2, hulls = [WHITE, WHITE, 0xc9ccca, WHITE, 0x34506a, WHITE], strip = [0x2f5573, 0x8c3b36, 0x35454f, 0x2f6b66], cov = [0x2f5a86, 0x2b3f55, 0x8b4038, 0x3a6f68, 0xb9b3a4];
  let id = 0; const r = b.rng;
  for (const [jx, n] of [[-88, 7], [-46, 7], [-6, 5]]) {
    const z0 = 27, z1 = z0 + n * 7.6;
    addBox(b, jx - 1.25, jx + 1.25, y - .5, y + .5, z0, z1, DECK); for (const s of [-1, 1]) ribbon(b, [[jx + s * 1.27, y + .36, z0], [jx + s * 1.27, y + .36, z1]], .3, 0xd0cfc8);
    for (let k = 0; k < n * 4; k++) ribbon(d, [[jx - 1.25, y + .505, z0 + k * 1.9 + .9], [jx + 1.25, y + .505, z0 + k * 1.9 + .9]], .05, 0x7c6751, { across: [0, 0, 1] });
    b.pushQuad(0, [jx - .7, .75, 19], [jx + .7, .75, 19], [jx + .7, y + .6, z0 + .6], [jx - .7, y + .6, z0 + .6], ALU, [0, 1, 0]);
    for (const s of [-.7, .7]) { ribbon(b, [[jx + s, 1.75, 19], [jx + s, y + 1.6, z0 + .6]], .07, STEEL); ribbon(b, [[jx + s, .9, 19], [jx + s, y + .7, z0 + .6]], .3, STEEL); for (let k = 0; k < 5; k++) { const q = 19 + k * 2.1, h = .75 - k * .055; ribbon(d, [[jx + s, h, q], [jx + s, h + 1, q]], .06, STEEL, { across: [0, 0, 1] }); } }
    for (let k = 0; k < n; k++) {
      const z = z0 + 3.4 + k * 7.6;
      for (const s of [-1, 1]) {
        addBox(b, jx + s * 1.25 - (s < 0 ? 8 : 0), jx + s * 1.25 + (s > 0 ? 8 : 0), y - .4, y + .42, z - 3.75, z - 3.05, 0xb3a088);
        if (k % 2 === 0) tube(b, [[jx + s * 9.5, -5, z - 3.4], [jx + s * 9.5, 2.7, z - 3.4]], .17, 0x59646a, { sides: 5 });
        if ((id * 7 + 3) % 11 === 0) { id++; continue; }
        const motor = id % 7 === 4, len = (motor ? 9.5 : 8.4) + r() * 3.2, o = 1.9 + len / 2;
        yacht(L, jx + s * o, z + (r() - .5) * .4, s > 0 ? (r() - .5) * .05 : PI + (r() - .5) * .05, len, y - .15, { motor, hull: hulls[(id * 5 + (id / 7 | 0)) % 6], stripe: strip[id % 4], cover: cov[id % 5] }); id++;
      }
      if (k % 2) { addBox(b, jx + .85, jx + 1.1, y + .5, y + 1.4, z - .13, z + .13, WHITE); addBox(b, jx + .83, jx + 1.12, y + 1.4, y + 1.5, z - .15, z + .15, 0xf2dcae, GLOW); }
    }
  }
  // Boat hoist on the quay.
  tube(b, [[-67, -1, 15.6], [-67, 7, 15.6]], .3, 0xc79a3c, { sides: 7 }); addBox(b, -67.8, -66.2, -1, .8, 14.8, 16.4, 0xb0aca1); tube(b, [[-67, 6.8, 13.6], [-67, 6.8, 23.4]], .22, 0xc79a3c, { sides: 4 }); ribbon(b, [[-67, 9, 15.6], [-67, 6.9, 22]], .1, DARK); ribbon(b, [[-67, 6.7, 22.6], [-67, 2.6, 22.6]], .05, DARK, { across: [1, 0, 0] }); addBox(b, -67.5, -66.5, 2.2, 2.6, 22.2, 23, DARK);
  const f1 = q => q.map(p => p.map(v => +v.toFixed(1)));
  return { L, coll: [{ pts: f1(H.flat(oct(40.6, 12.2, 7))), h: 15 }, [-67.8, -66.2, 14.8, 16.4, 7]] };
}
