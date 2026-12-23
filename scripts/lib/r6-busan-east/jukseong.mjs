// Jukseong Dream set church on the shore rocks of Gijang, built for a television series.
// Plan: OpenStreetMap footprint (ODbL), 9.1 x 8.2 m body with a front step block and a narrow sea end.
// Known: white walls and a pointed red roof beside the sea (telltrip.com). Estimated: the split into nave,
// aisle and bell tower, all heights, windows, buttresses and colours.
import { createLeveled, addBox, addPolyFrustum, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, flight, cheek, tone } from './hanok.mjs';
import { rocks } from './stone.mjs';

export const RY = 9.46 * Math.PI / 180;
const W = 0xd9d5ca, TRIM = 0xb8a98f, RED = 0x9f4632, REDD = 0x7a3628, ST = 0x8f8779, WOOD = 0x6a4a35;

/** Pointed arch opening drawn on a wall face: trim, glass and tracery. */
function lancet({ b, d }, e, s, y0, w, h, { lit = true, o = .02, wood = false } = {}) {
  const arc = (r, y) => { const p = [[-r, y0 - (r - w / 2)], [-r, y]]; for (let i = 1; i <= 3; i++) { const t = i / 3; p.push([-r * Math.cos(t * Math.PI / 2) ** .8, y + r * 1.35 * Math.sin(t * Math.PI / 2)]); } return [...p, ...p.slice(0, -1).reverse().map(([x, v]) => [-x, v])]; };
  const fan = (P, k, hex, q) => { for (let i = 0; i + 1 < P.length; i++) b.pushTri(q, e.p(s, y0 + h * .4, k), e.p(s + P[i][0], P[i][1], k), e.p(s + P[i + 1][0], P[i + 1][1], k), hex, [e.dz * OUT, 0, -e.dx * OUT]); };
  const OUT = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]).reduce((m, v, k) => m + v * [e.dz, 0, -e.dx][k], 0) > 0 ? 1 : -1, spring = y0 + h - w * .68;
  const outer = arc(w / 2 + .13, spring), inner = arc(w / 2, spring); outer.push(outer[0]); inner.push(inner[0]);
  fan(outer, o, TRIM, 0); fan(inner, o + .025, wood ? WOOD : lit ? 0xdcae68 : 0x55656c, wood ? 0 : lit ? GLOW : GLASS);
  if (wood) { for (const x of [-.33, 0, .33]) e.quad(d, s + x * w - .02, s + x * w + .02, y0, spring + w * .3, o + .05, tone(WOOD, .6)); for (const v of [.2, .62]) e.quad(d, s - w / 2, s + w / 2, y0 + h * v, y0 + h * v + .09, o + .06, 0x3a3532); }
  else { e.quad(d, s - .025, s + .025, y0, y0 + h - .08, o + .05, 0x5a4b3d); for (const v of [.3, .55, .76]) e.quad(d, s - w / 2, s + w / 2, y0 + h * v - .02, y0 + h * v + .02, o + .05, 0x5a4b3d); }
  e.bar(b, s - w / 2 - .18, s + w / 2 + .18, y0 - .16, y0 - .04, 0, .14, TRIM);
}

export function build() {
  const L = createLeveled({ flat: true, seed: 3, emissive: [1, .78, .45] }), { b, d } = L;
  place(L, { ry: RY }, () => {
    const nz0 = -1.25, nz1 = 4.1, x0 = -4.4, x1 = 4.55, zm = (nz0 + nz1) / 2, eave = 4.5, ridge = 7.7, base = .55;
    // Stone footing.
    addBox(b, x0 - .15, x1 + .15, -2.6, base, -4.25, 4.25, ST); 
    for (let i = 0; i < 9; i++) d.pushQuad(0, [x0 - .15 + i * 1.12, -.4, 4.26], [x0 - .15 + i * 1.12, base, 4.26], [x0 - .11 + i * 1.12, base, 4.26], [x0 - .11 + i * 1.12, -.4, 4.26], 0x6c655b, [0, 0, 1]);
    const S = edge([x0, nz1], [x1, nz1], -1), N = edge([x1, nz0], [x0, nz0], -1), Wt = edge([x0, nz0], [x0, nz1], -1), E = edge([x1, nz1], [x1, nz0], -1);
    // Nave: walls, gables, steep red roof.
    for (const e of [S, N]) e.quad(b, 0, e.len, base, eave, 0, W);
    for (const e of [Wt, E]) { e.quad(b, 0, e.len, base, eave, 0, W); b.pushTri(0, e.p(0, eave), e.p(e.len, eave), e.p(e.len / 2, ridge + .1), W, [e === E ? 1 : -1, 0, 0]); for (const k of [0, 1]) { const p = k ? 0 : e.len, q = e.len / 2; b.pushQuad(0, e.p(p, eave - .05, .1), e.p(q, ridge + .05, .1), e.p(q, ridge + .42, .1), e.p(p + (k ? -.3 : .3), eave + .12, .1), TRIM, [e === E ? 1 : -1, 0, 0]); } }
    for (const s of [-1, 1]) {
      const zE = zm + s * (nz1 - zm + .35), yE = eave - .2, A = x0 - .14, B = x1 + .14;
      b.pushQuad(0, [A, yE, zE], [B, yE, zE], [B, ridge + .3, zm], [A, ridge + .3, zm], RED, [0, .75, s]);
      b.pushQuad(0, [A, yE - .14, zE], [B, yE - .14, zE], [B, yE, zE], [A, yE, zE], REDD, [0, 0, s]);
      b.pushQuad(0, [A, yE - .14, zE], [B, yE - .14, zE], [B, eave - .1, zm + s * (nz1 - zm)], [A, eave - .1, zm + s * (nz1 - zm)], TRIM, [0, -1, 0]);
      for (let i = 1; i < 9; i++) { const f = i / 9, y = yE + (ridge + .3 - yE) * f + .02, z = zE + (zm - zE) * f; d.pushQuad(0, [A, y, z], [B, y, z], [B, y + .07, z - s * .05], [A, y + .07, z - s * .05], REDD, [0, .75, s]); }
    }
    addBox(b, x0 - .16, x1 + .16, ridge + .22, ridge + .42, zm - .12, zm + .12, REDD);
    for (const s of [1.55, 4.45, 7.35]) lancet(L, S, s, 1.75, .85, 2.35);
    for (const s of [.06, 3, 5.9, 8.72]) { S.bar(b, s, s + .34, base, 3.3, 0, .42, W); b.pushQuad(0, S.p(s, 3.7, 0), S.p(s + .34, 3.7, 0), S.p(s + .34, 3.28, .46), S.p(s, 3.28, .46), TRIM, [0, 1, .8]); }
    // West front: double door and round window. East end: tall window over the sea.
    lancet(L, Wt, Wt.len / 2, base + .05, 1.6, 2.75, { wood: true });
    const rose = (e, y, r) => { for (const [R, o, hex, q] of [[r + .14, .03, TRIM, 0], [r, .05, 0xdcae68, GLOW]]) for (let i = 0; i < 12; i++) { const P = k => { const a = k * Math.PI / 6; return e.p(e.len / 2 + Math.cos(a) * R, y + Math.sin(a) * R, o); }; b.pushTri(q, e.p(e.len / 2, y, o), P(i), P(i + 1), hex); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), P = (k, t) => e.p(e.len / 2 + c * r * k - s * t, y + s * r * k + c * t, .075); d.pushQuad(0, P(-1, -.025), P(1, -.025), P(1, .025), P(-1, .025), 0x5a4b3d); } };
    rose(Wt, 5.15, .62); lancet(L, E, E.len / 2, 1.9, 1.15, 3.1);
    // Bell tower on the land side corner, low aisle behind it.
    const tx0 = -4.4, tx1 = -1.4, tz0 = -4.25, tz1 = -1.25, T = 10.4, ring = [[tx0, tz1], [tx1, tz1], [tx1, tz0], [tx0, tz0]];
    ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % 4], -1); e.quad(b, 0, 3, base, T, 0, W);
      for (const [y, h, o] of [[6.05, .2, .1], [T - .22, .3, .18]]) e.bar(b, -o, 3 + o, y, y + h, -.05, o, TRIM);
      for (const s of [-.02, 2.74]) for (let k = 0; k < 11; k++) if (k % 2 === 0 || true) e.quad(d, s + (k % 2 && s > 1 ? .12 : 0), s + .28 - (k % 2 && s < 1 ? .12 : 0), base + .1 + k * .5, base + .48 + k * .5, .015, TRIM);
      lancet(L, e, 1.5, 7, 1.05, 2.7, { lit: false }); if (i !== 0) lancet(L, e, 1.5, 2.3, .6, 2, {});
      const q = e.p(1.5, T + 1.05, .16), a = e.p(.55, T + .08, .16), c = e.p(2.45, T + .08, .16); b.pushTri(0, a, c, q, W); const top = [(tx0 + tx1) / 2, T + 2.4, (tz0 + tz1) / 2]; for (const v of [a, c]) b.pushTri(0, v, q, [(q[0] + top[0]) / 2, q[1], (q[2] + top[2]) / 2], RED); });
    const cx = (tx0 + tx1) / 2, cz = (tz0 + tz1) / 2; addPolyFrustum(b, { cx, cz, y0: T + .08, y1: T + 4.2, r0: 2.42, r1: 0, sides: 4, hex: RED });
    addBox(b, cx - .045, cx + .045, T + 4, T + 5.3, cz - .045, cz + .045, 0xd9d5ca); addBox(b, cx - .045, cx + .045, T + 4.8, T + 4.9, cz - .36, cz + .36, 0xd9d5ca);
    const A = edge([x1, tz0], [tx1, tz0], -1), AE = edge([x1, nz0], [x1, tz0], -1); A.quad(b, 0, A.len, base, 3.1, 0, W); AE.quad(b, 0, 3, base, 3.1, 0, W); b.pushTri(0, AE.p(0, 3.1), AE.p(3, 3.1), AE.p(0, 4.35), W, [1, 0, 0]);
    b.pushQuad(0, [tx1, 2.98, tz0 - .3], [x1 + .12, 2.98, tz0 - .3], [x1 + .12, 4.42, nz0], [tx1, 4.42, nz0], RED, [0, 1, -.5]); b.pushQuad(0, [tx1, 2.84, tz0 - .3], [x1 + .12, 2.84, tz0 - .3], [x1 + .12, 2.98, tz0 - .3], [tx1, 2.98, tz0 - .3], REDD, [0, 0, -1]);
    for (let i = 1; i < 5; i++) { const f = i / 5; d.pushQuad(0, [tx1, 3 + 1.44 * f, tz0 - .3 + 3.3 * f], [x1 + .12, 3 + 1.44 * f, tz0 - .3 + 3.3 * f], [x1 + .12, 3.08 + 1.44 * f, tz0 - .25 + 3.3 * f], [tx1, 3.08 + 1.44 * f, tz0 - .25 + 3.3 * f], REDD, [0, 1, -.5]); }
    for (const s of [1.4, 3, 4.6]) lancet(L, A, s, 1.4, .6, 1.4);
    // Steps to the door, terrace at the sea end.
    place(L, { x: -4.55, z: zm, ry: -Math.PI / 2 }, () => { flight(b, -1.7, 1.7, 0, 1.75, -.6, base, 6, 0xa9a193); for (const x of [-2, 1.7]) cheek(b, x, x + .3, 0, 1.75, -.6, base, -1.6, .16, ST); });
    addBox(b, x1 + .15, 9, -2.8, .42, -1.1, 1.4, ST); addBox(b, x1 + .15, 9.05, .42, .5, -1.15, 1.45, TRIM);
    for (const [x, z] of [[9, -1.1], [9, 1.4], [6.9, -1.1], [6.9, 1.4]]) addBox(b, x - .07, x + .07, .5, 1.45, z - .07, z + .07, W); for (const z of [-1.1, 1.4]) for (const y of [.95, 1.35]) addBox(y > 1 ? b : d, x1 + .15, 9, y, y + .07, z - .025, z + .025, W); addBox(b, 8.975, 9.025, 1.35, 1.42, -1.1, 1.4, W);
    rocks(b, [[5.6, -.3, 3.4, 1.4], [7.6, -.5, 3, 1.1], [9.8, -.6, 1.6, 1.3], [9.6, -.6, -1.9, 1.2], [7, -.4, -3.3, 1.5], [4.4, -.3, -5.4, 1.2], [1.5, -.3, -5.7, 1], [1.8, -.3, 5.6, 1.1], [4.2, -.4, 5.8, 1.3], [-1.8, -.2, 5.5, .8]], [0x6f675d, 0x7d7468, 0x5f5850], 12);
  });
  return L;
}
