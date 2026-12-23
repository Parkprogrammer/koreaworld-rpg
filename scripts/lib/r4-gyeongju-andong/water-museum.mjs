// Andong Dam water culture museum beside the regulating lake, near Woryeonggyo bridge. Address
// Seokju-ro 202 and its map marker: welfarehello.com; quarter ring plan 35 by 27 m, notch for the
// entrance and 14 m height: OpenStreetMap footprint (ODbL). No photo or drawing could be checked,
// so the facade, floor levels, upper viewing room, roof terrace, lake deck and colours are estimated.
// The ring is open to the lake (south-east) and closed to the road (north-west).
import { createLeveled, addBox, edge, lathe, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';

export const CX = 5.5, CZ = 13, R0 = 12, R1 = 23.8, A0 = 182, A1 = 305, AT = 236; // centre, radii, degrees; upper room from AT
const PANEL = 0xc6c3ba, PANEL2 = 0xb7b3a9, STONE = 0x8f8a80, DARK = 0x555a5e, PANE = 0x567280, WOOD = 0x9b7d5e, SLAB = 0xd0cec7, LIT = 0xa9a591;
export const P = (r, deg) => [CX + Math.cos(deg * Math.PI / 180) * r, CZ + Math.sin(deg * Math.PI / 180) * r];
export const arc = (r, a, e, n) => Array.from({ length: n + 1 }, (_, i) => P(r, a + (e - a) * i / n));

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .05 }, emissive: [1, .83, .58], seed: 5 }), { b, d } = L;
  const step = (A1 - A0) / 18, F1 = 4.4, F2 = 8.8, F3 = 13.1, k0 = Math.round((AT - A0) / step);
  // Wall edges with the outside away from (out) or toward the ring centre.
  const seg = (r, i, out) => { const p = P(r, A0 + i * step), q = P(r, A0 + (i + 1) * step), e = edge(p, q, 1), m = e.p(e.len / 2, 0, 1); return ((Math.hypot(m[0] - CX, m[2] - CZ) > r) === out) ? e : edge(p, q, -1); };
  const top = (k, r0, r1, a, e, y, hex, up = 1) => { const [p, q] = [P(r0, a), P(r0, e)], [s, t] = [P(r1, a), P(r1, e)]; k.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], [t[0], y, t[1]], [s[0], y, s[1]], hex, [0, up, 0]); };
  const skin = (e, y0, y1, o = .06) => { for (const s of [0, e.len / 2]) e.quad(d, s - .015, s + .015, y0, y1, o, 0x918d84); };
  const glaze = (e, y0, y1, i, lit, sill = .25) => {
    e.quad(b, 0, e.len, y0, y0 + sill, 0, DARK); e.quad(b, 0, e.len, y0 + sill, y1, -.1, lit ? LIT : PANE, lit ? GLOW : GLASS);
    e.quad(b, -.06, .06, y0, y1, .02, DARK); for (const t of [1 / 3, 2 / 3]) e.quad(d, e.len * t - .03, e.len * t + .03, y0 + sill, y1, -.04, DARK); e.quad(d, 0, e.len, y0 + 2.5, y0 + 2.56, -.05, DARK);
  };
  for (let i = 0; i < 18; i++) {
    const a = A0 + i * step, z = a + step, road = seg(R1, i, true), lake = seg(R0, i, false), up = i >= k0;
    // Road side: stone foot, pale panels, one long window band on each floor.
    road.quad(b, 0, road.len, -3, .5, .05, STONE); road.quad(b, 0, road.len, .5, 1.7, 0, i % 2 ? PANEL : PANEL2); road.quad(b, 0, road.len, 3.1, F1 + 1.5, 0, i % 3 ? PANEL : PANEL2); road.quad(b, 0, road.len, 7.3, up ? F2 + .9 : F2 + 1.1, 0, i % 2 ? PANEL2 : PANEL);
    for (const [u, v, n] of [[1.7, 3.1, 0], [F1 + 1.5, 7.3, 1]]) { const lit = (i * 5 + n * 3) % 7 === 0; road.quad(b, 0, road.len, u, v, -.12, lit ? LIT : PANE, lit ? GLOW : GLASS); road.bar(d, 0, road.len, u - .06, u, -.12, .08, DARK); road.bar(d, 0, road.len, v, v + .06, -.12, .08, DARK); for (const t of [0, .5]) road.quad(b, road.len * t - .05, road.len * t + .05, u, v, 0, DARK); }
    skin(road, .5, 1.7, .012); skin(road, 3.1, F1 + 1.5, .012); skin(road, 7.3, F2 + .9, .012); road.quad(d, 0, road.len, F1 - .012, F1 + .012, .012, 0x918d84);
    // Lake side: full height glass, floor edges and thin sun blades.
    lake.quad(b, 0, lake.len, -3, .2, .03, STONE); glaze(lake, .2, F1 - .3, i, [2, 7, 8, 13].includes(i)); glaze(lake, F1, F2 - .3, i, [4, 5, 10, 15].includes(i));
    for (const y of [F1, F2]) lake.bar(b, 0, lake.len, y - .3, y + .05, -.1, .55, SLAB); for (const y of [2.9, 3.4, 7.3, 7.8]) lake.quad(d, 0, lake.len, y, y + .07, .42, 0xb9b7b0);
    if (!up) { // Open terrace on the roof of the lower wing.
      top(b, R0, R1, a, z, F2 + .02, i % 2 ? 0xa08b70 : 0x96816a); const g = lake; for (const y of [.5, 1.05]) g.quad(y > 1 ? b : d, 0, g.len, F2 + y, F2 + y + .06, .35, 0xa4a8a8); g.quad(b, 0, .06, F2, F2 + 1.1, .35, 0xa4a8a8); g.quad(d, .08, g.len - .02, F2 + .12, F2 + 1, .36, 0x9db0b4); road.quad(b, 0, road.len, F2, F2 + 1.1, -.18, PANEL2); road.bar(b, 0, road.len, F2 + 1.1, F2 + 1.18, -.2, .04, 0x9a9c9a);
    } else { // Upper viewing room, set back, glass on both sides under a wide roof.
      const HT = F3 + .12 + .7 * (z - AT) / (A1 - AT), lo = seg(R0 + 1.6, i, false), ro = seg(R1 - 1, i, true); glaze(lo, F2, F3 - .5, i, i === 12 || i === 16, .5); ro.quad(b, 0, ro.len, F2, F2 + 1.4, 0, WOOD); ro.quad(b, 0, ro.len, F2 + 1.4, F3 - .5, -.1, PANE, GLASS); for (const t of [0, .5]) ro.quad(b, ro.len * t - .05, ro.len * t + .05, F2 + 1.4, F3 - .5, 0, DARK);
      for (let t = .2; t < ro.len; t += .33) ro.quad(d, t - .015, t + .015, F2 + .05, F2 + 1.4, .012, 0x7a614a); lo.quad(b, 0, lo.len, F3 - .5, HT, 0, PANEL); ro.quad(b, 0, ro.len, F3 - .5, HT, 0, PANEL); top(b, R0, R0 + 1.7, a, z, F2 + .02, 0xa08b70); top(b, R1 - 1.1, R1, a, z, F2 + .9, 0x9a9890); lake.quad(b, 0, lake.len, F2 + 1.05, F2 + 1.11, .35, 0xa4a8a8); lake.quad(b, 0, .06, F2, F2 + 1.1, .35, 0xa4a8a8); lake.quad(d, 0, lake.len, F2 + .5, F2 + .54, .35, 0xa4a8a8);
      // Roof rising toward the far end.
      const H = t => F3 + .1 + .7 * (t - AT) / (A1 - AT), pt = (r, t, y) => { const q = P(r, t); return [q[0], H(t) + y, q[1]]; }, e1 = i === 17 ? z + 1.6 : z, e0 = i === k0 ? a - 1.6 : a, r0 = R0 + .3, r1 = R1 + .5, W = 0xaeb3b4;
      b.pushQuad(0, pt(r0, e0, .3), pt(r0, e1, .3), pt(r1, e1, .3), pt(r1, e0, .3), W, [0, 1, 0]); b.pushQuad(0, pt(r0, e0, -.05), pt(r0, e1, -.05), pt(r1, e1, -.05), pt(r1, e0, -.05), SLAB, [0, -1, 0]);
      for (const [r, s] of [[r0, -1], [r1, 1]]) { const n = P(1, (e0 + e1) / 2); b.pushQuad(0, pt(r, e0, -.05), pt(r, e1, -.05), pt(r, e1, .3), pt(r, e0, .3), 0xd3d1ca, [(n[0] - CX) * s, 0, (n[1] - CZ) * s]); }
      for (const t of [.25, .75]) d.pushQuad(0, pt(r0, a + step * t - .06, .33), pt(r1, a + step * t - .06, .33), pt(r1, a + step * t + .06, .33), pt(r0, a + step * t + .06, .33), 0x8f9596, [0, 1, 0]);
      if (i === k0 || i === 17) { const t = i === 17 ? e1 : e0; b.pushQuad(0, pt(r0, t, -.05), pt(r1, t, -.05), pt(r1, t, .3), pt(r0, t, .3), 0xd3d1ca); }
    }
  }
  // End walls: panels with a tall window toward the lake view.
  const end = (deg, r0, r1, y0, y1, side) => { const p = P(r0, deg), q = P(r1, deg); let e = edge(p, q, 1); const m = e.p(1, 0, 1), an = Math.atan2(m[2] - CZ, m[0] - CX) * 180 / Math.PI, dv = ((an - deg) % 360 + 540) % 360 - 180; if (Math.sign(dv) !== side) e = edge(p, q, -1); return e; };
  for (const [deg, s, up] of [[A0, -1, 0], [A1, 1, 1]]) {
    const e = end(deg, R0, R1, 0, 0, s); e.quad(b, 0, e.len, -3, .5, .04, STONE); e.quad(b, 0, e.len, .5, F2 + (up ? .05 : 1.1), 0, PANEL);
    for (const [u, v] of [[1, 3.6], [F1 + .7, F2 - .9]]) { e.quad(b, 1.2, 6.4, u, v, .03, PANE, GLASS); for (const t of [1.2, 2.93, 4.67, 6.4]) e.bar(t === 1.2 || t === 6.4 ? b : d, t - .05, t + .05, u, v, .03, .09, DARK); e.bar(b, 1.1, 6.5, u - .1, u, .03, .16, SLAB); }
    for (let t = 1; t < 10; t += 2.2) e.quad(d, 6.4 + t * .5 - .012, 6.4 + t * .5 + .012, .5, F2, .012, 0x918d84);
    if (up) { const g = end(deg, R0 + 1.6, R1 - 1, 0, 0, s); g.quad(b, 0, g.len, F2, F3 + .8, 0, PANEL); g.quad(b, .8, g.len - .8, F2 + .8, F3 - .6, .03, PANE, GLASS); for (let t = 0; t <= 4; t++) g.quad(b, .8 + (g.len - 1.6) * t / 4 - .05, .8 + (g.len - 1.6) * t / 4 + .05, F2 + .8, F3 - .6, .06, DARK); }
  }
  { const g = end(AT + .2, R0 + 1.6, R1 - 1, 0, 0, -1); g.quad(b, 0, g.len, F2, F3 + .1, 0, PANEL); g.quad(b, 1, g.len - 3.4, F2 + .1, F3 - .7, .03, PANE, GLASS); for (let t = 0; t <= 4; t++) g.quad(b, 1 + (g.len - 4.4) * t / 4 - .05, 1 + (g.len - 4.4) * t / 4 + .05, F2 + .1, F3 - .7, .06, DARK); }
  // Entrance tower on the road side, a glass drum corner between two pale walls.
  { const T = 14.3, q = [[1.8, -10], [2.6, -13.3], [-6.4, -9.4], [-5.6, -6.6]];
    for (let i = 0; i < 3; i++) { let e = edge(q[i], q[i + 1], 1); const m = e.p(e.len / 2, 0, 1); if (Math.hypot(m[0] + 1.8, m[2] + 9.6) < Math.hypot(...[0, 2].map((k, j) => e.p(e.len / 2, 0, 0)[k] + [1.8, 9.6][j]))) e = edge(q[i], q[i + 1], -1);
      if (i !== 1) { e.quad(b, 0, e.len, -3, T, 0, 0xa9a59b); for (let y = 1.4; y < T; y += 1.8) e.quad(d, 0, e.len, y, y + .025, .012, 0x868278); continue; }
      const w = e.len, n = 6; e.quad(b, 0, w, -3, .35, .03, STONE); e.quad(b, 0, w, T - .9, T, .03, 0xa9a59b); for (const [u, v] of [[0, .7], [w - .7, w]]) e.quad(b, u, v, .35, T - .9, .03, 0xa9a59b);
      for (let r = 0; r < 4; r++) { const y0 = .35 + r * 3.26, y1 = y0 + 3.26; for (let c = 0; c < n; c++) { const s0 = .7 + (w - 1.4) * c / n, s1 = .7 + (w - 1.4) * (c + 1) / n, lit = r === 0 || (r === 1 && c > 1 && c < 5); e.quad(b, s0, s1, y0, y1, -.12, lit ? LIT : PANE, lit ? GLOW : GLASS); } e.bar(b, .7, w - .7, y1 - .08, y1 + .04, -.12, .06, DARK); }
      for (let c = 0; c <= n; c++) e.bar(c % 2 ? d : b, .7 + (w - 1.4) * c / n - .04, .7 + (w - 1.4) * c / n + .04, .35, T - .9, -.12, .03, DARK);
      e.bar(b, 1.6, w - 1.6, 3, 3.28, 0, 2.3, 0xc9c7c0); for (const s of [1.9, w - 1.9]) { const p = e.p(s, 0, 2); addBox(b, p[0] - .09, p[0] + .09, -1.5, 3, p[2] - .09, p[2] + .09, DARK); }
      e.bar(b, 1.2, w - 1.2, -1.5, .3, 0, 2.6, 0xa59f93); e.bar(b, 1.2, w - 1.2, -1.5, .15, 2.6, 3, 0x989286);
      e.quad(d, w / 2 - 1.4, w / 2 + 1.4, 3.35, 3.95, 2.25, 0x4f5b60); e.quad(b, w / 2 - 1.5, w / 2 + 1.5, 3.28, 4.02, 2.22, 0xc9c7c0); }
    b.pushQuad(0, ...q.map(p => [p[0], T, p[1]]), 0x9a9890, [0, 1, 0]); let e = edge(q[3], q[0], 1); e.quad(b, 0, e.len, F2, T, 0, 0xa9a59b); }
  // Lake deck with rail, wide steps to the shore walk.
  for (let i = 0; i < 12; i++) { const a = 188 + i * 9.3, z = a + 9.3; top(b, 7.6, R0 + .1, a, z, .16, i % 2 ? 0x9a856b : 0x8f7a62); const [p, q] = [P(7.6, a), P(7.6, z)]; b.pushQuad(0, [p[0], -2.6, p[1]], [q[0], -2.6, q[1]], [q[0], .16, q[1]], [p[0], .16, p[1]], 0x746453, [CX - p[0], 0, CZ - p[1]]);
    for (let r = 7.9; r < 12; r += .55) { const [s, t, u, v] = [P(r, a), P(r, z), P(r + .03, z), P(r + .03, a)]; d.pushQuad(0, ...[s, t, u, v].map(m => [m[0], .166, m[1]]), 0x665544, [0, 1, 0]); }
    if (i === 5 || i === 6) { for (let k = 0; k < 3; k++) top(b, 7.6 - (k + 1) * .4, 7.6 - k * .4, a, z, .16 - (k + 1) * .2, 0xa59f93); continue; }
    addBox(b, p[0] - .04, p[0] + .04, .16, 1.25, p[1] - .04, p[1] + .04, DARK); if (i === 4 || i === 11) addBox(b, q[0] - .04, q[0] + .04, .16, 1.25, q[1] - .04, q[1] + .04, DARK);
    for (const y of [1.22, .9, .6]) ribbon(y > 1 ? b : d, [[p[0], y, p[1]], [q[0], y, q[1]]], y > 1 ? .07 : .03, y > 1 ? 0x8d755a : 0x8d9294); }
  // Tapered posts carrying the balcony over the deck, and roof plant.
  for (let i = 1; i < 18; i += 2) { const [x, z] = P(R0 - .42, A0 + i * step); lathe(b, x, z, [[.13, .1], [.13, F1 - .3]], 0xd3d1ca, { sides: 6 }); }
  { const [x, z] = P(18.5, 285); addBox(b, x - 1.5, x + 1.5, F3 + .5, F3 + 1.55, z - .9, z + .9, 0x9fa3a3); }
  return L;
}
