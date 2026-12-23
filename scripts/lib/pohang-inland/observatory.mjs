// Bohyunsan Optical Astronomy Observatory, 1,124 m ridge, Yeongcheon.
// Published (https://www.kasi.re.kr/boao/pageView/183): the 1.8 m telescope stands on floors 3 and 4
// under a nearly square, box shaped rotating dome with an L shaped one panel slit and a rear window,
// over control and instrument floors 1 and 2. Solar telescope: a white cylinder with five small
// telescopes (https://m.seoul.co.kr/news/plan/WeekendSearch/2008/12/05/20081205017002).
// Plan: OpenStreetMap outlines of a 44 m x 17.5 m block and an 18 m square block in one line.
// Estimated: which block is which, all heights, windows, colours, terrace walls, telescope frame
// and the spot of the solar telescope. The slit is modelled open so the telescope can be seen.
// Local frame: x along the ridge (north-east), z down the slope (south-east).
import { GLASS, GLOW, createLeveled, place, at, walls, tube, addBox, lathe, surface, slab, ringWall, parapet, windowGrid, circle, ribbon, quadUp, lerp, TAU, ringLatLon } from './shared.mjs';

const WHITE = 0xd7d6d1, WALL = 0xcdcac2, CONC = 0x9d9b95, SILVER = 0xb4babd, SEAM = 0x8b9397, PANE = 0x456172, LIT = 0x3f5a68, DARK = 0x43494d, STEEL = 0x8f979b, INNER = 0x3a3e42, BLUE = 0x44688a;
export const FRAME = { ry: Math.atan2(.643, .766) };
const F = 4.2, A = [-32.6, 11.9], B = [14.6, 32.6], V = 8.75, ring = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 }, emissive: [1, .8, .5], seed: 4 }), { b, d } = L;
  place(L, FRAME, () => {
    // Terrace walls that carry both blocks on the slope.
    const base = ring(A[0] - 2, B[1] + 2, -V - 3.2, V + 1.6); ringWall(b, base, -7, F - .1, CONC); slab(b, base, F - .1, 0xa9a69e);
    for (let i = 0; i < 12; i++) { const x = lerp(A[0] - 1.4, B[1] + 1.4, i / 11); addBox(b, x - .3, x + .3, -7, F - .5, V + 1.6, V + 2.1, 0x928f88); } for (const y of [-2, .6]) addBox(d, A[0] - 2, B[1] + 2, y, y + .06, V + 1.6, V + 1.64, 0x807d77);
    const rl = base.map(([x, z]) => [x - Math.sign(x) * .15, F, z - Math.sign(z) * .15]), rails = [rl[1], rl[2], rl[3], rl[0]];
    ribbon(b, rails.map(p => [p[0], F + 1.05, p[2]]), .08, STEEL); for (const h of [.3, .6]) ribbon(d, rails.map(p => [p[0], F + h, p[2]]), .04, STEEL);
    for (let k = 0; k < 3; k++) { const [p, q] = [rails[k], rails[k + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 2); for (let i = 0; i <= n; i++) ribbon(d, [[lerp(p[0], q[0], i / n), F - .1, lerp(p[2], q[2], i / n)], [lerp(p[0], q[0], i / n), F + 1.05, lerp(p[2], q[2], i / n)]], .05, STEEL, { across: k === 1 ? [1, 0, 0] : [0, 0, 1] }); }

    // Research block: two floors, ribbon of windows, stair tower with the entrance on the uphill side.
    const H = F + 7.6, a = ring(...A, -V, V);
    walls(a, (e, i) => {
      const long = i % 2 === 0; e.quad(b, 0, e.len, F - .1, F + .3, .03, CONC);
      if (long) { const n = 11; if (i === 0) { windowGrid(L, e, { s0: 0, s1: e.len * 6 / 11, y0: F + .3, y1: H - .3, rows: 2, cols: 6, wall: WHITE, glass: PANE, pierW: .5, spandrel: .4, lit: (c, r) => c === 2 && r === 0, glow: LIT }); windowGrid(L, e, { s0: e.len * 8 / 11, y0: F + .3, y1: H - .3, rows: 2, cols: 3, wall: WHITE, glass: PANE, pierW: .5, spandrel: .4 }); e.quad(b, e.len * 6 / 11, e.len * 8 / 11, F + .3, H, 0, WHITE); e.quad(b, 0, e.len, H - .3, H, .01, WHITE); }
        else { windowGrid(L, e, { y0: F + .3, y1: H - .3, rows: 2, cols: n, wall: WHITE, glass: PANE, pierW: .45, spandrel: .38, lit: (c, r) => c === 4 && r === 1, glow: LIT }); e.quad(b, 0, e.len, H - .3, H, .01, WHITE); }
        e.bar(b, 0, e.len, F + 3.85, F + 4.1, 0, .12, WALL); }
      else { e.quad(b, 0, e.len, F + .3, H, 0, WHITE); for (const y of [1.6, 5.2]) { e.quad(b, e.len / 2 - 1.2, e.len / 2 + 1.2, F + y, F + y + 1.7, .03, PANE, GLASS); for (const o of [-1.25, 0, 1.25]) e.bar(d, e.len / 2 + o - .04, e.len / 2 + o + .04, F + y, F + y + 1.7, .03, .1, WHITE); e.bar(d, e.len / 2 - 1.3, e.len / 2 + 1.3, F + y - .1, F + y, 0, .14, WALL); } for (const y of [2.5, 5]) e.quad(d, 0, e.len, F + y, F + y + .025, .012, 0xa9a8a3); }
    });
    parapet(b, a, H - .25, .85, .35, WHITE, 0x90918c);
    const ex = -4.6; addBox(b, ex - 3.4, ex + 3.4, F - .1, H + 2.4, -V - 1.6, -V + 2.5, WALL); addBox(b, ex - 3.7, ex + 3.7, H + 2.4, H + 2.75, -V - 1.9, -V + 2.8, WHITE, 0, { bottom: true });
    b.pushQuad(GLASS, [ex - 1, F + 3.6, -V - 1.63], [ex - 1, H + 1.6, -V - 1.63], [ex + 1, H + 1.6, -V - 1.63], [ex + 1, F + 3.6, -V - 1.63], PANE, [0, 0, -1]); b.pushQuad(GLOW, [ex - 1.3, F, -V - 1.63], [ex - 1.3, F + 2.4, -V - 1.63], [ex + 1.3, F + 2.4, -V - 1.63], [ex + 1.3, F, -V - 1.63], LIT, [0, 0, -1]);
    for (const x of [-1.3, 0, 1.3]) addBox(d, ex + x - .05, ex + x + .05, F, F + 2.4, -V - 1.7, -V - 1.6, WHITE); for (let y = 4.6; y < 9; y += 1.1) addBox(d, ex - 1, ex + 1, F + y, F + y + .06, -V - 1.68, -V - 1.6, WHITE); addBox(b, ex - 2.3, ex + 2.3, F + 2.7, F + 2.95, -V - 3.1, -V - 1.6, WHITE, 0, { bottom: true });
    for (const x of [-25, -18]) { addBox(b, x - 1.4, x + 1.4, H - .2, H + 1.3, 1, 3.4, STEEL); for (let k = 0; k < 4; k++) addBox(d, x - 1.2, x + 1.2, H + .2 + k * .25, H + .3 + k * .25, .95, 3.45, DARK); }
    lathe(b, 4.5, 2, [[.5, H - .3], [.5, H + .6], [1.35, H + 1], [1.5, H + 1.6], [1.25, H + 2.4], [.7, H + 2.9], [.02, H + 3.05]], WHITE, { sides: 14 }); // all-sky camera dome
    tube(b, [[-29, H - .3, -5], [-29, H + 7, -5]], t => .09 - .04 * t, STEEL, { sides: 5 }); for (const y of [4.5, 6.3]) { ribbon(b, [[-30, H + y, -5], [-28, H + y, -5]], .07, STEEL); for (const x of [-30, -28]) lathe(d, x, -5, [[.02, H + y], [.12, H + y + .1], [.02, H + y + .25]], DARK, { sides: 6 }); }
    // Covered link between the blocks.
    addBox(b, A[1], B[0], F, F + 3.2, -3, 3, WALL); for (const z of [-3.04, 3.04]) b.pushQuad(GLASS, [A[1] + .4, F + 1, z], [A[1] + .4, F + 2.5, z], [B[0] - .4, F + 2.5, z], [B[0] - .4, F + 1, z], PANE, [0, 0, z]);

    // Telescope block: two closed floors, almost no windows so no light leaks out.
    const T = F + 8.4, t = ring(...B, -V, V), cx = (B[0] + B[1]) / 2;
    walls(t, (e, i) => {
      e.quad(b, 0, e.len, F - .1, F + .5, .03, CONC); e.quad(b, 0, e.len, F + .5, T, 0, WHITE); e.bar(b, 0, e.len, F + 4, F + 4.35, 0, .15, BLUE);
      for (let k = 0; k <= 5; k++) e.quad(d, k * e.len / 5 - .02, k * e.len / 5 + .02, F + .5, T, .015, 0xa5a5a1); for (const y of [2.3, 6.2]) e.quad(d, 0, e.len, F + y, F + y + .025, .015, 0xa5a5a1);
      for (const k of i === 3 ? [] : [.2, .8]) { const s = e.len * k; e.quad(b, s - .9, s + .9, F + 5.6, F + 6.5, .03, PANE, GLASS); for (const o of [-.92, .92]) e.bar(d, s + o - .05, s + o + .05, F + 5.55, F + 6.55, 0, .1, STEEL); e.bar(d, s - .95, s + .95, F + 5.48, F + 5.58, 0, .14, STEEL); }
      if (i === 0) { e.quad(b, 7.6, 10.4, F, F + 2.7, .05, DARK); e.bar(b, 7, 11, F + 2.9, F + 3.1, 0, 1.4, WHITE); for (const s of [7.55, 9, 10.45]) e.bar(d, s - .05, s + .05, F, F + 2.7, .05, .12, STEEL); e.bar(d, 9.15, 9.21, F + 1, F + 1.6, .05, .18, SILVER); e.quad(b, 3.4, 3.7, F + 2.6, F + 2.8, .08, LIT, GLOW); }
      if (i === 2) { e.quad(b, 2, 6, F, F + 3.6, .05, SILVER); for (let y = .4; y < 3.6; y += .4) e.quad(d, 2, 6, F + y, F + y + .04, .065, SEAM); }
    });
    parapet(b, t, T - .1, .45, .3, WHITE, 0x94958f);
    const rr = t.concat([t[0]]).map(([x, z]) => [x - Math.sign(x - cx) * .2, T + .35, z - Math.sign(z) * .2]); ribbon(b, rr.map(p => [p[0], p[1] + 1, p[2]]), .08, STEEL); ribbon(d, rr.map(p => [p[0], p[1] + .5, p[2]]), .04, STEEL);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const p = rr[k], q = rr[k + 1], m = [lerp(p[0], q[0], i / 9), lerp(p[2], q[2], i / 9)]; ribbon(d, [[m[0], T + .35, m[1]], [m[0], T + 1.35, m[1]]], .05, STEEL, { across: k % 2 ? [0, 0, 1] : [1, 0, 0] }); }
    // Ring wall with the rail, then the rotating box dome turned to the south.
    ringWall(b, circle(cx, 0, 7, 28), T - .1, T + 1.5, WHITE); lathe(b, cx, 0, [[7, T + 1.5], [7.3, T + 1.5], [7.3, T + 1.85], [6.4, T + 1.85]], STEEL, { sides: 28 });
    place(L, { x: cx, ry: .5 }, () => {
      const X = 6.5, y0 = T + 1.7, y1 = y0 + 9.6, ch = 1.5, w = 1.9, face = [[-X, y0], [-X, y1 - ch], [-X + ch, y1], [X - ch, y1], [X, y1 - ch], [X, y0]];
      const pan = (p, q, z0, z1, n, hex = SILVER, k = b) => k.pushQuad(0, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], hex, n);
      for (const [i, n] of [[0, [-1, 0, 0]], [1, [-1, 1, 0]], [3, [1, 1, 0]], [4, [1, 0, 0]]]) pan(face[i], face[i + 1], -X, X, n);
      for (const s of [-1, 1]) pan([s * w, y1], [s * (X - ch), y1], -X, X, [0, 1, 0]);
      pan([-w, y1], [w, y1], -X, -2.2, [0, 1, 0]); // closed roof behind the slit
      // Front and rear faces; the front leaves the slit open.
      const wall = (z, xs, n) => { for (const [p, q] of xs) { const h = x => Math.abs(x) > X - ch ? y1 - (Math.abs(x) - (X - ch)) : y1; b.pushQuad(0, [p, y0, z], [p, h(p), z], [q, h(q), z], [q, y0, z], SILVER, [0, 0, n]); } };
      wall(-X, [[-X, -X + ch], [-X + ch, X - ch], [X - ch, X]], -1); wall(X, [[-X, -X + ch], [-X + ch, -w], [w, X - ch], [X - ch, X]], 1); b.pushQuad(0, [-w, y0, X], [-w, y0 + 2.2, X], [w, y0 + 2.2, X], [w, y0, X], SILVER, [0, 0, 1]);
      // Dark lining so the inside reads as a room.
      for (const s of [-1, 1]) b.pushQuad(0, [s * (X - .15), y0, -X + .15], [s * (X - .15), y1 - ch, -X + .15], [s * (X - .15), y1 - ch, X - .15], [s * (X - .15), y0, X - .15], INNER, [-s, 0, 0]); b.pushQuad(0, [-X + .15, y0, -X + .15], [-X + .15, y1 - ch, -X + .15], [X - .15, y1 - ch, -X + .15], [X - .15, y0, -X + .15], INNER, [0, 0, 1]); quadUp(b, -X + .1, X - .1, -X + .1, X - .1, y0 + .05, INNER);
      // Slit frame, and the L shaped door panel slid aside on its rails.
      for (const s of [-1, 1]) { addBox(b, s * w - .14, s * w + .14, y0 + 2.2, y1 + .35, X - .1, X + .4, WHITE); addBox(b, s * w - .14, s * w + .14, y1 - .05, y1 + .35, -2.2, X + .4, WHITE); }
      const o = w + .25; addBox(b, o, o + 3.9, y0 + 2, y1 + .7, X + .45, X + .75, 0xc4c9cb, 0, { bottom: true }); addBox(b, o, o + 3.9, y1 + .4, y1 + .7, -2.6, X + .45, 0xc4c9cb, 0, { bottom: true });
      for (let k = 1; k < 4; k++) addBox(d, o, o + 3.9, y0 + 2 + k * 2, y0 + 2.1 + k * 2, X + .75, X + .83, SEAM); for (const y of [y0 + 1.7, y1 - .35]) addBox(b, -X, X + .2, y, y + .22, X, X + .45, STEEL);
      // Panel seams, rear window, ladder.
      for (let k = -3; k <= 3; k++) { const c = k * 1.8; d.pushQuad(0, [c - .02, y0, -X - .015], [c - .02, y1 - (Math.abs(c) > X - ch ? 1.2 : 0), -X - .015], [c + .02, y1 - (Math.abs(c) > X - ch ? 1.2 : 0), -X - .015], [c + .02, y0, -X - .015], SEAM, [0, 0, -1]); for (const s of [-1, 1]) d.pushQuad(0, [s * (X + .015), y0, c - .02], [s * (X + .015), y1 - ch, c - .02], [s * (X + .015), y1 - ch, c + .02], [s * (X + .015), y0, c + .02], SEAM, [s, 0, 0]); }
      for (let y = 2.4; y < 8; y += 2.4) { for (const s of [-1, 1]) d.pushQuad(0, [s * (X + .015), y0 + y, -X], [s * (X + .015), y0 + y + .04, -X], [s * (X + .015), y0 + y + .04, X], [s * (X + .015), y0 + y, X], SEAM, [s, 0, 0]); d.pushQuad(0, [-X, y0 + y, -X - .015], [-X, y0 + y + .04, -X - .015], [X, y0 + y + .04, -X - .015], [X, y0 + y, -X - .015], SEAM, [0, 0, -1]); }
      addBox(b, -1.6, 1.6, y0 + 2.6, y0 + 4.4, -X - .12, -X, DARK); for (let k = 0; k < 5; k++) addBox(d, -1.5, 1.5, y0 + 2.75 + k * .33, y0 + 2.85 + k * .33, -X - .2, -X - .1, SILVER);
      for (const z of [-4.2, -3.8]) ribbon(d, [[-X - .2, y0, z], [-X - .2, y1 - ch, z]], .05, STEEL, { across: [0, 0, 1] }); for (let y = .3; y < 8; y += .4) ribbon(d, [[-X - .2, y0 + y, -4.2], [-X - .2, y0 + y, -3.8]], .04, STEEL);
      // The 1.8 m reflector: fork, mirror cell, open truss, top ring, tilted into the slit.
      const el = .9, c = [0, y0 + 3.5, 0], U = [0, Math.sin(el), Math.cos(el)], N = [0, Math.cos(el), -Math.sin(el)], P = (r, g, s) => [Math.cos(g) * r, c[1] + U[1] * s + N[1] * Math.sin(g) * r, U[2] * s + N[2] * Math.sin(g) * r];
      const can = (r0, s0, r1, s1, hex, n = 14) => surface(b, (u, v) => P(lerp(r0, r1, v), u * TAU, lerp(s0, s1, v)), n, 1, hex);
      lathe(b, 0, 0, [[1.7, y0], [1.5, y0 + .9]], BLUE, { sides: 12 }); quadUp(b, -1.5, 1.5, -1, 1, y0 + .9, BLUE); for (const s of [-1, 1]) addBox(b, s * 1.35 - .22, s * 1.35 + .22, y0 + .9, y0 + 4, -.6, .6, WHITE);
      can(1.05, -1.1, 1.1, .4, WHITE); can(.02, -1.1, 1.05, -1.1, BLUE); can(1.1, 2.9, 1.1, 3.35, WHITE); can(.85, 3.35, 1.1, 3.35, WHITE); can(.95, .3, .02, .1, 0x9fb4c0); can(.3, 2.7, .3, 3.4, DARK, 8);
      for (let k = 0; k < 8; k++) { const g = k / 8 * TAU, h = (k + (k % 2 ? 1 : -1) * .9) / 8 * TAU; tube(b, [P(1.05, g, .4), P(1.05, h, 2.9)], .05, WHITE, { sides: 4 }); } for (let k = 0; k < 4; k++) ribbon(b, [P(.3, k * TAU / 4, 3.1), P(1.1, k * TAU / 4, 3.1)], .06, DARK, { across: U });
    });

    // Solar telescope: white round tower with an outside rail and five tubes on one mount.
    const sx = -41, f = 1.2; ringWall(b, circle(sx, 0, 4.4, 20), -5, f, CONC); slab(b, circle(sx, 0, 4.4, 20), f, 0xa9a69e); lathe(b, sx, 0, [[3, f], [3, f + 6.2], [3.35, f + 6.2], [3.35, f + 6.5], [0, f + 6.5]], WHITE, { sides: 22 });
    for (const y of [2.2, 4.3]) lathe(d, sx, 0, [[3.012, f + y], [3.012, f + y + .03]], 0xa5a5a1, { sides: 22 }); addBox(b, sx - .55, sx + .55, f, f + 2.1, -3.06, -2.7, DARK); addBox(b, sx - .8, sx + .8, f + 2.25, f + 2.4, -3.7, -2.7, WHITE, 0, { bottom: true });
    for (const g of [.2, 1.4, 2.6]) addBox(b, sx + Math.cos(g) * 2.9 - .4, sx + Math.cos(g) * 2.9 + .4, f + 4, f + 5, Math.sin(g) * 2.9 - .15, Math.sin(g) * 2.9 + .15, PANE, GLASS);
    const cr = circle(sx, 0, 3.25, 12); for (const [h, k] of [[1, b], [.5, d]]) ribbon(k, [...cr, cr[0]].map(([x, z]) => [x, f + 6.5 + h, z]), h === 1 ? .08 : .04, STEEL); for (const [x, z] of cr) tube(d, [[x, f + 6.5, z], [x, f + 7.5, z]], .025, STEEL, { sides: 3 });
    lathe(b, sx, 0, [[.5, f + 6.5], [.35, f + 8.1]], STEEL, { sides: 10 }); const dir = [.25, .72, .65], o0 = [sx, f + 8.7, 0]; const ax = [.93, 0, -.36], ay = [.26, -.695, .67];
    for (const [i, j, r] of [[0, 0, .2], [-.5, -.42, .17], [.5, -.42, .17], [-.5, .42, .17], [.5, .42, .17]]) { const q = k => o0.map((v, m) => v + ax[m] * i + ay[m] * j + dir[m] * k); tube(b, [q(-1.1), q(1.2)], r, WHITE, { sides: 8 }); tube(b, [q(1.2), q(1.21)], u => r * (1 - u), DARK, { sides: 8 }); tube(b, [q(-1.1), q(-1.12)], u => r * (1 - u), DARK, { sides: 8 }); }
    const box = k => [[-.8, -.65], [.8, -.65], [.8, .65], [-.8, .65]].map(([i, j]) => o0.map((v, m) => v + ax[m] * i + ay[m] * j + dir[m] * k)); const [p, q] = [box(-.25), box(.25)]; b.pushQuad(0, ...p, WHITE); b.pushQuad(0, ...q, WHITE); for (let k = 0; k < 4; k++) b.pushQuad(0, p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k], WHITE);
  });
  return L;
}
const p2 = (x, z) => at(FRAME, [x, z]), bx = (x0, x1, z0, z1, h) => ({ pts: ring(x0, x1, z0, z1).map(p => p2(...p)), h });
export const SITE = { at: ringLatLon(36.1647, 128.9767, [[29.2, 37.9]])[0], er: 38, ring: [[-46, -5], [-35, -12.4], [35, -12.4], [35, 11], [-35, 11], [-46, 5]].map(p => p2(...p)), dem: 1109.6, h: 24.6, r: 47, near: 1800, night: .9,
  coll: [bx(-34.6, 34.6, -11.95, 10.35, F - .1), bx(...A, -V, V, F + 8), bx(...B, -V, V, F + 8.8), bx(-8, -1.2, -10.4, -V, F + 10), bx(A[1], B[0], -3, 3, F + 3.2), bx(B[0] + 2.5, B[1] - 2.5, -6.5, 6.5, 23), bx(-44, -38, -3, 3, 7.7)],
  notes: 'Box shaped rotating dome, L shaped slit, rear window and four floors from https://www.kasi.re.kr/boao/pageView/183, solar telescope form from https://m.seoul.co.kr/news/plan/WeekendSearch/2008/12/05/20081205017002, outlines from OpenStreetMap (ODbL). Which mapped block holds the telescope, heights, windows, colours, terrace walls and the solar telescope position are estimated. The slit is modelled open.',
  note: '보현산 정상 능선에 네모난 은색 회전 돔이 열려 1.8 m 망원경이 들여다보이고, 이어진 연구동과 흰 원통 태양망원경이 함께 보입니다.' };
