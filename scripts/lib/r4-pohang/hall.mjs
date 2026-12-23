// Pohang culture and arts centre: halls behind a pointed glass lobby, the fly
// tower of the main stage, a slanted east wing, a fin wall and the open air
// stage. Local frame turned to the building: z toward the forecourt (south).
import { createLeveled, addBox, addStrut, addPolyFrustum, slab, walls, windowGrid, railing, ribbon, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, tone } from './hanok.mjs';

export const F = { ry: .275 };
const GRANITE = 0xbdb2a6, GRANITE2 = 0xa89d92, BASE = 0x7e7872, WHITE = 0xd4d2cb, METAL = 0x8c989d, PANE = 0x46647a, FRAME = 0xc3c8c8;
export const FLOOR = .9;
export const HALL = [[-31.1, 6.9], [-30.8, -5.5], [-19.2, -5.4], [-3.4, -5.2], [15.4, -7.6], [15.4, 13.95], [-4.3, 10.8]];
export const TOWER = [[-19.1, -17.5], [-3.2, -17.5], [-3.2, -1.2], [-19.1, -1.2]];
export const EAST = [[15.4, -7.6], [18.8, -6.5], [33.4, -13.7], [34.4, 16.9], [15.4, 13.95]];
export const LOBBY = [[-31.1, 6.9], [-4.3, 10.8], [-4.9, 18.7], [-21.5, 13.3], [-28.7, 21.6]];
export const FIN = [[15.4, -7.6], [16.4, -31.2], [18.8, -6.5]];

/** Granite cladding: plain face, base course, joints and coping. */
function clad({ b, d }, e, y0, y1, { hex = GRANITE, joints = true, coping = true, w = 2.4, h = 1.2 } = {}) {
  e.quad(b, 0, e.len, -3, y0 + .9, .04, BASE); e.quad(b, 0, e.len, y0 + .9, y1, 0, hex);
  b.pushQuad(0, e.p(0, y0 + .9, .04), e.p(e.len, y0 + .9, .04), e.p(e.len, y0 + .9, 0), e.p(0, y0 + .9, 0), BASE, [0, 1, 0]);
  if (coping) { e.bar(b, -.06, e.len + .06, y1 - .02, y1 + .4, -.3, .1, WHITE); e.quad(b, 0, e.len, y1 - .6, y1, -.3, GRANITE2); }
  if (!joints) return;
  for (let y = y0 + .9 + h; y < y1 - .3; y += h) e.quad(d, 0, e.len, y - .018, y + .018, .012, tone(hex, .72));
  const n = Math.round(e.len / w); for (let i = 1; i < n; i++) e.quad(d, i * e.len / n - .016, i * e.len / n + .016, y0 + .9, y1, .012, tone(hex, .76));
}

export function hall() {
  const L = createLeveled({ seed: 51, flat: true, emissive: [1, .84, .56], matte: { rough: .7 } });
  place(L, F, () => { halls(L); tower(L); east(L); lobby(L); fin(L); forecourt(L); openStage(L); });
  return L;
}

function halls(L) {
  const { b, d } = L, top = 11.2;
  walls(HALL, (e, i) => {
    if (i === 4) { e.quad(b, 0, e.len, 8, top, 0, GRANITE); e.quad(b, 0, e.len, top - .5, top, -.3, GRANITE2); return; }
    if (i === 6 || i === 5) { e.quad(b, 0, e.len, -1, top, 0, GRANITE); e.bar(b, 0, e.len, top - .02, top + .4, -.3, .1, WHITE);
      if (i === 5) { // South front of the small hall: tall slit windows between piers.
        e.quad(b, 0, e.len, -3, 1.6, .04, BASE); const n = 7, w = e.len / n;
        for (let k = 0; k < n; k++) { const s = (k + .5) * w; e.bar(b, s - .75, s + .75, 2.2, 9.4, 0, .1, WHITE); e.quad(b, s - .58, s + .58, 2.35, 9.25, .11, k % 3 === 1 ? 0xf0d9a6 : PANE, k % 3 === 1 ? GLOW : GLASS); for (const y of [4.6, 6.9]) e.bar(b, s - .58, s + .58, y - .18, y + .18, .11, .16, METAL); e.quad(d, s - .03, s + .03, 2.35, 9.25, .14, FRAME); }
        for (let y = 3.4; y < top; y += 1.2) e.quad(d, 0, e.len, y - .018, y + .018, .012, tone(GRANITE, .72));
      } return; }
    clad(L, e, FLOOR, top);
    if (i === 0) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const s = 2 + k * 2.8, y = 2.2 + r * 3; e.bar(b, s - .9, s + .9, y - .1, y + 1.6, 0, .08, WHITE); e.quad(b, s - .8, s + .8, y, y + 1.5, .09, (r + k) % 4 ? PANE : 0xf0d9a6, (r + k) % 4 ? GLASS : GLOW); e.quad(d, s - .03, s + .03, y, y + 1.5, .11, FRAME); }
    if (i === 3) { // Back of the hall: service doors and a window strip.
      e.bar(b, 1.5, 16, 6.6, 8.2, 0, .08, WHITE); e.quad(b, 1.6, 15.9, 6.7, 8.1, .09, PANE, GLASS); for (let k = 1; k < 9; k++) e.quad(d, 1.6 + k * 1.59 - .04, 1.6 + k * 1.59 + .04, 6.7, 8.1, .12, FRAME);
      for (const s of [4, 12]) { e.quad(b, s - 1, s + 1, FLOOR, 3.2, .06, 0x5f6a6e); e.quad(d, s - .02, s + .02, FLOOR, 3.2, .08, 0x33393b); e.bar(b, s - 1.5, s + 1.5, 3.4, 3.6, 0, 1.4, METAL); }
    }
  });
  slab(b, HALL, top - .5, 0x8d8c86);
  // Raised metal roof over the auditorium, falling toward the lobby.
  const x0 = -27, x1 = 9, z0 = -1.2, z1 = 8, y = top - .5;
  b.pushQuad(0, [x0, y, z1 - 1.5], [x1, y, z1 + 2], [x1, 12.6, z1 + 2], [x0, 12.6, z1 - 1.5], GRANITE2, [0, 0, 1]);
  b.pushQuad(0, [x0, 12.6, z1 - 1.5], [x1, 12.6, z1 + 2], [x1, 14.6, z0], [x0, 14.6, z0], METAL, [0, 1, .2]);
  for (const x of [x0, x1]) b.pushQuad(0, [x, y, z0], [x, y, x === x0 ? z1 - 1.5 : z1 + 2], [x, 12.6, x === x0 ? z1 - 1.5 : z1 + 2], [x, 14.6, z0], GRANITE2, [Math.sign(x - x0 - 1), 0, 0]);
  b.pushQuad(0, [x0, y, z0], [x1, y, z0], [x1, 14.6, z0], [x0, 14.6, z0], GRANITE2, [0, 0, -1]);
  for (let i = 1; i < 30; i++) { const t = i / 30, x = x0 + (x1 - x0) * t; ribbon(d, [[x, 12.65, z1 - 1.5 + 3.5 * t], [x, 14.65, z0]], .08, 0x74838a, { across: [1, 0, 0] }); }
  for (let i = 0; i < 3; i++) { const x = 10.4; addBox(b, x, x + 3, y, y + 1.6, -4 + i * 4.4, -1 + i * 4.4, 0xa9afae); addPolyFrustum(d, { cx: x + 1.5, cz: -2.5 + i * 4.4, y0: y + 1.6, y1: y + 1.85, r0: 1, r1: 1, sides: 10, hex: 0x5d6668 }); }
}

function tower(L) {
  const { b, d } = L, top = 19;
  walls(TOWER, (e, i) => {
    e.quad(b, 0, e.len, -3, 2.6, .04, BASE); e.quad(b, 0, e.len, 2.6, top, 0, GRANITE);
    e.bar(b, -.1, e.len + .1, top - 1.1, top + .4, -.3, .22, WHITE); e.quad(b, 0, e.len, top - 1, top, -.3, GRANITE2);
    // Recessed corner strips and three tall blind panels.
    for (let k = 0; k < 3; k++) { const s = e.len * (k + .5) / 3; e.quad(b, s - 1.7, s + 1.7, i === 2 ? 15.4 : 4, 17.2, .05, tone(GRANITE2, .96)); for (let y = i === 2 ? 16 : 5.2; y < 17; y += 1.2) e.quad(d, s - 1.7, s + 1.7, y - .018, y + .018, .06, tone(GRANITE2, .74)); }
    for (let y = 3.8; y < top - 1.2; y += 1.2) e.quad(d, 0, e.len, y - .018, y + .018, .012, tone(GRANITE, .72));
  });
  slab(b, TOWER, top - .9, 0x8d8c86); addBox(b, -14, -8.5, top - .9, top + 1.6, -13, -8, GRANITE2); addBox(b, -14.2, -8.3, top + 1.6, top + 1.8, -13.2, -7.8, WHITE);
  // Scene dock on the north side.
  const e = edge([-15.5, -17.5], [-8.5, -17.5]); e.bar(b, 1.2, 5.8, 1.6, 6.1, 0, .12, WHITE); e.quad(b, 1.4, 5.6, 1.6, 5.9, .13, 0x68757a); for (let y = 2; y < 5.8; y += .45) e.quad(d, 1.4, 5.6, y - .02, y + .02, .14, 0x4d585c); e.bar(b, .6, 6.4, 6.4, 6.65, 0, 2.2, METAL);
}

function east(L) {
  const { b, d } = L, top = 9.4;
  walls(EAST, (e, i) => {
    if (i === 4) return;
    e.quad(b, 0, e.len, -3, FLOOR, .04, BASE); e.bar(b, -.06, e.len + .06, top, top + .5, -.3, .12, WHITE); e.quad(b, 0, e.len, top - .6, top, -.3, GRANITE2);
    if (i === 0) { e.quad(b, 0, e.len, FLOOR, top, 0, GRANITE); return; }
    // Exhibition rooms: blank stone below on the long side, window bands above.
    const cols = Math.round(e.len / 3.1);
    windowGrid(L, e, { y0: FLOOR, y1: top - .9, rows: 2, cols, wall: GRANITE, glass: PANE, frame: FRAME, pierW: .3, spandrel: .38, depth: .28, mullions: 1, lit: (c, r) => (c * 5 + r * 3 + i) % 7 === 1, glow: 0xf0d9a6 });
    e.quad(b, 0, e.len, top - .9, top, 0, GRANITE); e.bar(b, 0, e.len, 4.75, 5, 0, .1, WHITE);
  });
  slab(b, EAST, top - .5, 0x8d8c86);
  // Pyramid skylight over the exhibition hall.
  const [cx, cz, r, y] = [25.5, 3.5, 4.4, top - .5]; addBox(b, cx - r - .3, cx + r + .3, y, y + .9, cz - r - .3, cz + r + .3, WHITE);
  const P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, c]) => [cx + a * r, y + .9, cz + c * r]), A = [cx, y + 4.1, cz];
  P.forEach((p, i) => { const q = P[(i + 1) % 4]; b.pushTri(GLASS, p, q, A, i % 2 ? PANE : 0x557488); addStrut(b, p, A, .08, FRAME);
    for (const t of [.25, .5, .75]) { const m = p.map((v, k) => v + (q[k] - v) * t), k = 1 - Math.abs(t - .5) * 2; ribbon(d, [m, m.map((v, n) => v + (A[n] - (p[n] + q[n]) / 2) * k + 0)].map(v => [v[0], v[1] + .04, v[2]]), .08, FRAME, { across: i % 2 ? [0, 0, 1] : [1, 0, 0] }); }
    for (const t of [.35, .68]) ribbon(d, [p, q].map(v => v.map((u, n) => u + (A[n] - u) * t + (n === 1 ? .04 : 0))), .08, FRAME); });
}

/** Two storey glass lobby with a pointed corner under a thin flying roof. */
function lobby(L) {
  const { b, d } = L, top = 8.6;
  walls(LOBBY, (e, i) => {
    if (i === 0) return;
    e.quad(b, 0, e.len, -3, FLOOR, .05, BASE);
    const n = Math.max(2, Math.round(e.len / 1.95)), w = e.len / n, door = i === 2 ? [n - 6, n - 2] : [];
    e.quad(b, 0, e.len, FLOOR, 4.4, 0, PANE, GLASS); e.quad(b, 0, e.len, 5, top - .3, 0, 0x54768c, GLASS); e.bar(b, 0, e.len, 4.4, 5, 0, .12, METAL);
    // Lamps behind the glass on both floors.
    for (let k = 0; k < n; k++) if ((k * 3 + i) % 4 === 0) { e.quad(b, k * w + .1, (k + 1) * w - .1, 3.5, 4.2, .02, 0xf4dfae, GLOW); e.quad(b, k * w + .1, (k + 1) * w - .1, 7.4, 8, .02, 0xf4dfae, GLOW); }
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .07, Math.max(.07, k * w)); e.bar(k % 2 ? d : b, s - .07, s + .07, FLOOR, top - .3, 0, .14, FRAME); }
    for (const y of [2.9, 6.6]) e.bar(d, 0, e.len, y - .05, y + .05, 0, .08, FRAME);
    if (door.length) {
      const [a, c] = [door[0] * w, door[1] * w]; e.bar(b, a - .15, c + .15, 3.05, 3.4, 0, 2.6, WHITE); e.bar(b, a, c, FLOOR, 3.05, .1, .2, 0x39505f);
      for (let k = 0; k <= 8; k++) e.bar(b, a + (c - a) * k / 8 - .05, a + (c - a) * k / 8 + .05, FLOOR, 3.05, .2, .27, FRAME); for (let k = 0; k < 8; k++) e.bar(d, a + (c - a) * (k + (k % 2 ? .14 : .8)) / 8 - .02, a + (c - a) * (k + (k % 2 ? .14 : .8)) / 8 + .06, 1.5, 2.3, .27, .33, METAL);
      for (let k = 0; k < 4; k++) e.quad(b, a + (c - a) * (k + .2) / 4, a + (c - a) * (k + .8) / 4, 3, 3.04, 2, 0xf4dfae, GLOW);
    }
  });
  // Flying roof reaches past the glass and carries the point further out.
  const roof = [[-33.2, 7.6], [-3.2, 11.2], [-3.6, 21.6], [-21.2, 16.4], [-31, 26.6]];
  slab(b, roof, top + .45, 0xa7adad); slab(b, roof, top - .3, 0xb9b8b1, { down: true });
  walls(roof, e => { e.quad(b, 0, e.len, top - .3, top + .55, 0, WHITE); e.quad(d, 0, e.len, top - .05, top, .01, 0x8c989d); });
  // Round columns under the overhang, and downlights.
  for (const [x, z] of [[-29.4, 23.3], [-24.8, 18.4], [-20.8, 15.2], [-9.1, 18.7], [-4.7, 20.2]]) { addPolyFrustum(b, { cx: x, cz: z, y0: -2.6, y1: top - .3, r0: .38, r1: .38, sides: 12, hex: WHITE, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: FLOOR, y1: FLOOR + .3, r0: .5, r1: .46, sides: 12, hex: BASE }); }
  for (const [x, z] of [[-27, 20.6], [-16.6, 16.2], [-8.8, 18.6]]) addPolyFrustum(b, { cx: x, cz: z, y0: top - .36, y1: top - .33, r0: .3, r1: .3, sides: 8, hex: 0xf4dfae, bucket: GLOW, capBot: true, capTop: false });
}

/** Thin wedge wall running out to a point, falling as it goes. */
function fin(L) {
  const { b, d } = L, [a, t, c] = FIN, H = 9.4, h = 4.6;
  for (const [p, q, s] of [[a, t, -1], [t, c, 1]]) { const yp = p === t ? h : H, yq = q === t ? h : H; b.pushQuad(0, [p[0], -3, p[1]], [q[0], -3, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]], GRANITE, [s, 0, 0]);
    for (let y = 2.4; y < h; y += 1.2) d.pushQuad(0, ...[[p, y], [q, y], [q, y + .036], [p, y + .036]].map(([k, v]) => [k[0] + s * .015, v, k[1]]), tone(GRANITE, .72), [s, 0, 0]); }
  b.pushTri(0, [a[0], H, a[1]], [t[0], h, t[1]], [c[0], H, c[1]], WHITE, [0, 1, -.2]);
  // Round openings read as portholes along the west side.
  for (let i = 0; i < 5; i++) { const z = -11.5 - i * 3.3, x = 15.4 + (z + 7.6) / (-31.2 + 7.6) - .03; for (let k = 0; k < 14; k++) { const [u, v] = [k, k + 1].map(m => m / 14 * 6.2832), P = (r, n) => [x, 3.5 + Math.sin(n) * r, z + Math.cos(n) * r]; b.pushTri(0, [x, 3.5, z], P(.72, u), P(.72, v), 0x4f5a60, [-1, 0, 0]); d.pushQuad(0, ...[P(.72, u), P(.86, u), P(.86, v), P(.72, v)].map(q => [q[0] - .02, q[1], q[2]]), WHITE, [-1, 0, 0]); } }
}

export const DECK = [[-32.4, 9.5], [-3.2, 13.6], [-3.9, 23.2], [-21.2, 18], [-31.6, 28.6]], NSTEP = 10, RISE = .2, RUN = .38;
function forecourt(L) {
  const { b, d } = L;
  // Raised floor in front of the lobby, stairs down on the two south sides.
  const e = edge(DECK[2], DECK[3], 1), g = edge(DECK[3], DECK[4], 1), out = k => k.p(k.len / 2, 0, 1)[2] > k.p(k.len / 2, 0, 0)[2] ? 1 : -1;
  slab(b, DECK, FLOOR - .02, 0xa7a196); walls(DECK, k => k.quad(b, 0, k.len, -4, FLOOR - .02, 0, 0x98928a));
  const s = out(e), f = edge(DECK[2], DECK[3], s);
  for (let i = 0; i < NSTEP; i++) { const y = FLOOR - .02 - i * RISE; f.quad(b, .4, f.len - .2, y - RISE, y, i * RUN + .01, i % 2 ? 0xa59f94 : 0xb0aaa0); b.pushQuad(0, f.p(.4, y - RISE, i * RUN), f.p(f.len - .2, y - RISE, i * RUN), f.p(f.len - .2, y - RISE, (i + 1) * RUN), f.p(.4, y - RISE, (i + 1) * RUN), i % 2 ? 0xb5afa5 : 0xbdb7ad, [0, 1, 0]); f.quad(d, .4, f.len - .2, y - .05, y - .01, i * RUN + .02, 0x6d6962); }
  f.quad(b, .4, f.len - .2, -4, FLOOR - NSTEP * RISE, NSTEP * RUN, 0x98928a);
  for (const t of [.4, f.len - .2]) { b.pushTri(0, f.p(t, FLOOR, 0), f.p(t, FLOOR - NSTEP * RISE, NSTEP * RUN), f.p(t, -4, 0), 0x98928a, [f.dx, 0, f.dz]); b.pushTri(0, f.p(t, -4, 0), f.p(t, FLOOR - NSTEP * RISE, NSTEP * RUN), f.p(t, -4, NSTEP * RUN), 0x98928a, [f.dx, 0, f.dz]); }
  for (const t of [f.len * .33, f.len * .67]) { addStrut(b, f.p(t, FLOOR + .9, .1), f.p(t, FLOOR - NSTEP * RISE + .95, NSTEP * RUN), .035, METAL); for (const i of [0, .5, 1]) addStrut(b, f.p(t, FLOOR - 2 * i, .1 + i * 3.6), f.p(t, FLOOR + .9 - 1.95 * i, .1 + i * 3.6), .03, METAL); }
  const G = [DECK[4], DECK[3]].map(p => [p[0] + (p === DECK[3] ? -.5 : .1), FLOOR - .02, p[1] + (p === DECK[3] ? .1 : -.4)]); railing(d, G, { hex: METAL, bars: 2 }); railing(d, [[-32.3, FLOOR, 9.7], [-31.5, FLOOR, 28]], { hex: METAL, bars: 2 });
  // Blank poster stand on the deck.
  addBox(b, -8, -4.8, FLOOR, FLOOR + 2.4, 19.5, 19.65, METAL); addBox(b, -7.85, -4.95, FLOOR + .5, FLOOR + 2.25, 19.65, 19.68, 0xc8c2b4);
}

function openStage(L) {
  const { b, d } = L, cx = 5.6, cz = -27.4, G = 1.5;
  // Half round platform with a curved shell on steel ribs, opening south.
  const arc = (r, n, a0 = Math.PI, a1 = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r * .75]; });
  const P = arc(6.4, 12); slab(b, P, G + .7, 0x9a8a70); walls(P, e => e.quad(b, 0, e.len, -1.5, G + .7, 0, 0x8f8a82));
  for (let i = 1; i < 16; i++) d.pushQuad(0, ...[[cx - 5.6, -.012], [cx + 5.6, -.012], [cx + 5.6, .012], [cx - 5.6, .012]].map(([x, o]) => [x, G + .706, cz - .28 * i * .85 + o]).map(p => [cx + (p[0] - cx) * Math.sqrt(Math.max(0, 1 - ((cz - p[2]) / 4.8) ** 2)), p[1], p[2]]), 0x6c5e48, [0, 1, 0]);
  const rib = (a, v) => { const r = 6.5 * Math.cos(v * 1.05), y = G + .7 + 5.4 * Math.sin(v * Math.PI / 2 * .98); return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * .78 + v * 1.7]; }, n = 8, m = 5;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [a, c] = [i, i + 1].map(k => Math.PI + Math.PI * k / n), q = [rib(a, j / m), rib(c, j / m), rib(c, (j + 1) / m), rib(a, (j + 1) / m)]; b.pushQuad(0, ...q, i % 2 ? 0xcfcfc9 : 0xc3c5c1); }
  for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; for (let j = 0; j < m; j++) (i % 4 ? d : b).pushQuad(0, ...[[rib(a, j / m), 0], [rib(a, (j + 1) / m), 0], [rib(a, (j + 1) / m), .16], [rib(a, j / m), .16]].map(([p, o]) => { const k = 1 + o / 6.5; return [cx + (p[0] - cx) * k, p[1] + o * .6, cz + (p[2] - cz) * k]; }), METAL); }
  // Curved benches climbing toward the hall.
  for (let r = 0; r < 5; r++) { const R = 8 + r * 1.75, y = G + .1 + r * .28, A = [Math.PI * .24, Math.PI * .76], q = [R, R + 1.7].map(k => Array.from({ length: 9 }, (_, i) => { const a = A[0] + (A[1] - A[0]) * i / 8; return [cx + Math.cos(a) * k, cz + Math.sin(a) * k]; }));
    for (const [i, o] of [[0, 1], [8, -1]]) { const [u, w] = [q[0][i], q[1][i]], k = .5 / 1.7, m = u.map((c, n) => c + (w[n] - c) * k), D = [o * (w[1] - u[1]), 0, -o * (w[0] - u[0])];
      b.pushQuad(0, [u[0], y - 1.4, u[1]], [m[0], y - 1.4, m[1]], [m[0], y + .42, m[1]], [u[0], y + .42, u[1]], 0x8f8980, D); b.pushQuad(0, [m[0], y - 1.4, m[1]], [w[0], y - 1.4, w[1]], [w[0], y + .02, w[1]], [m[0], y + .02, m[1]], 0x8f8980, D); }
    for (let i = 0; i < 8; i++) { const v = (p, h) => [p[0], h, p[1]]; b.pushQuad(0, v(q[0][i], y - 1.4), v(q[0][i + 1], y - 1.4), v(q[0][i + 1], y + .42), v(q[0][i], y + .42), 0x9b958b, [cx - q[0][i][0], 0, cz - q[0][i][1]]);
      const mid = q[0].map(p => [cx + (p[0] - cx) * (1 + .5 / R), cz + (p[1] - cz) * (1 + .5 / R)]); b.pushQuad(0, v(q[0][i], y + .42), v(q[0][i + 1], y + .42), v(mid[i + 1], y + .42), v(mid[i], y + .42), 0x8a6d4e, [0, 1, 0]); b.pushQuad(0, v(mid[i], y + .42), v(mid[i + 1], y + .42), v(mid[i + 1], y + .02), v(mid[i], y + .02), 0x8f8980, [mid[i][0] - cx, 0, mid[i][1] - cz]); b.pushQuad(0, v(mid[i], y + .02), v(mid[i + 1], y + .02), v(q[1][i + 1], y + .02), v(q[1][i], y + .02), 0xa9a398, [0, 1, 0]); } }
}
