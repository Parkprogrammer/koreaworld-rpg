// Miryang Arirang space observatory and the weather museum beside it, opened 2020. Published: four
// storeys, 6,243 m2 of floor (twig24.com 2020-05-21), planetarium on floor 2, observation rooms on
// floor 4 with a 0.7 m reflector (ko.wikipedia.org). Plan and place: OpenStreetMap (ODbL) and aerial
// views, which were only looked at: great silver ball at the north end, long vaulted hall, two smaller
// domes to the east, covered ramp to the west, round terraced court and the curved museum wing.
// Estimated: all heights, fronts, lights and colours.
import { addBox, lathe, slab, tube, ribbon, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, terrain } from './parts.mjs';

// Ground every 15 m from x -60, z -60; y 0 is the entrance level at the hill crest.
const G = [[75.8,79,80.6,80.9,78.9,75.7,72.4,70,69.2],[78.5,82.4,84.6,84.7,83,79.3,75.6,73,71.1],[81.3,86.2,88.3,88.4,86.6,83.1,79.5,76.4,74.1],[83.6,88.2,91.1,91.3,89.5,85.8,82.2,79.3,76.5],[85,90.1,93.3,94.2,91.8,87.6,84,81.1,77.8],[85.7,90.9,94,94.8,93,89.1,84.7,81.5,77.8],[84.7,89.8,93,93.8,91.9,88.5,84.4,80.8,77.4],[83.8,87.7,91,91.8,89.8,86.8,83.5,79.5,75.5],[82.5,85.3,88.2,88.8,87.4,84.6,80.9,78,74.6]];
export const DEM = 94.2, ground = terrain(G, -60, -60, 15, DEM);
const WHITE = 0xd2d3cf, GREY = 0x9ba1a4, DARK = 0x4c5358, GL = 0x40566a, SILVER = 0xb4bbc0, SEAM = 0x868f95, STONE = 0x85817a, LIT = 0xb5af98, PAVE = 0xa7a194, PAVE2 = 0x84807a, ROOF = 0xaeb9ba;
const T = Math.PI * 2;
// Hall frame: s east, t south along the vault.
const A = 11.5 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), O = [-1.5, 7];
const at = (s, t) => [O[0] + s * ca + t * sa, O[1] - s * sa + t * ca];
const R = (s0, s1, t0, t1) => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)];
const q1 = p => p.map(v => +v.toFixed(1));

export const VAULT = R(-7.4, 7.4, -17.5, 18.5), EAST = R(7.4, 17.5, -16, 10), LINK = [[-12.6, -18.6], [6, -21.2], [8, -10], [-10.8, -8]], PORCH = R(-6, 6, 18.5, 37), BALL = [-3, -29.5, 11.2];
export const COURT = [-21, 40, 19.5];
export const DOMES = [[14, -13.5, 4.1], [19.6, 3.6, 5]];
const CR = 54, CI = 39.5, CC = [-6, 32]; // weather museum: two arcs
export const arc = (r, a) => [CC[0] + Math.cos(a) * r, CC[1] + Math.sin(a) * r];
const A0 = 2.02, A1 = 4.02;

export function build() {
  const L = kit({ matte: { rough: .42, metal: .22 }, emissive: [1, .88, .66], seed: 7 }), { b, d } = L;
  let n = 0;
  const foot = (ring, top, skip = () => 0) => walls(ring, (e, i) => { if (skip(i)) return; const lo = Math.min(...[0, .5, 1].map(t => { const p = e.p(e.len * t, 0); return ground(p[0], p[2]); })); if (lo - 2 >= top) return; e.quad(b, 0, e.len, lo - 2.5, top, .04, STONE); const m = Math.round(e.len / 1.6); for (let k = 1; k < m; k++) e.quad(d, e.len * k / m, e.len * k / m + .04, Math.max(lo - .5, top - 6), top, .055, 0x66635c); for (let y = top - 1.1; y > lo; y -= 1.1) e.quad(d, 0, e.len, y, y + .04, .055, 0x66635c); });
  // One storey: metal band, recessed glass, slim fins.
  const storey = (e, y, h, { sill = 1.1, head = .7, bay = 3.4, wall = WHITE } = {}) => {
    const c = Math.max(1, Math.round(e.len / bay)), w = e.len / c; e.quad(b, 0, e.len, y, y + sill, 0, wall); e.quad(b, 0, e.len, y + h - head, y + h, 0, wall);
    b.pushQuad(0, e.p(0, y + sill, 0), e.p(0, y + sill, -.3), e.p(e.len, y + sill, -.3), e.p(e.len, y + sill, 0), GREY, [0, 1, 0]);
    for (let k = 0; k < c; k++) { const lit = (n++ * 7) % 11 < 2, a = k * w; e.quad(b, a, a + w, y + sill, y + h - head, -.3, lit ? LIT : k % 3 ? GL : 0x4a6072, lit ? GLOW : GLASS); e.bar(k % 2 ? d : b, Math.max(0, a - .07), a + .07, y + sill, y + h - head, -.3, .1, GREY); e.quad(d, a + w / 2 - .03, a + w / 2 + .03, y + sill, y + h - head, -.24, DARK); }
    e.quad(d, 0, e.len, y + sill + .8, y + sill + .86, -.24, DARK);
  };
  const parapet = (ring, y, h = .8, top = ROOF) => { slab(b, ring, y + .05, top); walls(ring, e => { e.bar(b, 0, e.len, y - .1, y + h, -.25, .1, WHITE); e.quad(b, 0, e.len, y, y + h, -.25, 0xb4b6b3); }); };

  // Vaulted hall: glazed sides, a smooth silver barrel with lapped seams, glass south end.
  const SP = 8.8, RISE = 6.4, arch = k => { const f = k * Math.PI; return [-7.7 * Math.cos(f), SP + RISE * Math.sin(f) ** .8]; };
  foot(VAULT, 0);
  walls(VAULT, (e, i) => { if (i === 0) { e.quad(b, 0, e.len, 0, SP, 0, WHITE); return; } if (i === 1) { e.quad(b, 0, e.len, 0, SP, 0, WHITE); return; } if (i === 2) return; storey(e, 0, 4.4); storey(e, 4.4, 4.4, { sill: .9 }); });
  const NS = 12, V = (k, t) => { const [s, y] = arch(k), p = at(s, t); return [p[0], y, p[1]]; };
  for (let k = 0; k < NS; k++) { const a = k / NS, c = (k + 1) / NS, m = (a + c) / 2 * Math.PI, nx = -Math.cos(m), nr = [nx * ca, Math.sin(m) * 1.1, -nx * sa]; for (const [u, v] of [[-18.2, 0], [0, 19.4]]) b.pushQuad(0, V(a, u), V(c, u), V(c, v), V(a, v), k % 2 ? SILVER : 0xadb4b9, nr); }
  for (let j = 0; j <= 12; j++) { const t = -18.2 + 37.6 * j / 12; ribbon(j % 3 ? d : b, Array.from({ length: 13 }, (_, k) => { const p = V(k / 12, t); return [p[0], p[1] + .05, p[2]]; }), .14, SEAM, { across: [sa, 0, ca] }); }
  for (const [t, dir] of [[-18.2, -1], [19.4, 1]]) for (let k = 0; k < NS; k++) { const p = V(k / NS, t), q = V((k + 1) / NS, t); b.pushQuad(dir > 0 ? GLASS : 0, [p[0], SP - .02, p[2]], p, q, [q[0], SP - .02, q[2]], dir > 0 ? GL : WHITE, [sa * dir, 0, ca * dir]); }
  for (let k = 0; k <= 12; k++) { const p = V(k / 12, 19.44); addBox(b, p[0] - .06, p[0] + .06, 0, p[1], p[2] - .06, p[2] + .06, GREY); }
  { const e = edge(at(-7.7, 19.4), at(7.7, 19.4), -1); e.quad(b, 0, e.len, 0, SP, 0, GL, GLASS); for (const y of [4.3, 8.7]) e.bar(b, 0, e.len, y - .14, y + .14, 0, .16, WHITE); for (const y of [2.2, 6.5, 10.6]) e.quad(d, 1, e.len - 1, y, y + .07, .06, GREY); for (const [a, y] of [[2.5, 5], [6.5, 5], [10.4, 9]]) e.quad(b, a, a + 2.2, y, y + 2.4, .03, LIT, GLOW); }
  // Dark curved band where the hall meets the east rooms.
  for (let k = 0; k < 8; k++) { const f = k / 8 * Math.PI / 2, g = (k + 1) / 8 * Math.PI / 2, P = (h, t) => { const p = at(7 + 8.5 * Math.sin(h), t); return [p[0], 1 + 9.6 * Math.cos(h) ** .7, p[1]]; }; b.pushQuad(0, P(f, 10), P(g, 10), P(g, 15.5), P(f, 15.5), 0x5c676e, [Math.sin((f + g) / 2), Math.cos((f + g) / 2), 0]); for (const t of [10, 15.5]) b.pushQuad(0, [P(f, t)[0], -4, P(f, t)[2]], P(f, t), P(g, t), [P(g, t)[0], -4, P(g, t)[2]], GL); }

  // East rooms, three storeys, with the two observation domes.
  foot(EAST, -4.4); walls(EAST, (e, i) => { if (i === 3) return; storey(e, -4.4, 4.4); storey(e, 0, 4.4); storey(e, 4.4, 4.4); }); parapet(EAST, 8.8, .9, 0xb9c3c4);
  for (const t of [-9.5, -3.5]) { const r = R(9, 15.5, t, t + 3.6); walls(r, e => e.quad(b, 0, e.len, 8.8, 10.6, 0, 0xc4c7c5)); slab(b, r, 10.6, 0xc4c7c5); }
  DOMES.forEach(([x, z, r], i) => { const h = i ? 5.6 : 8, lo = ground(x, z) - 2.5; lathe(b, x, z, [[r - .3, lo], [r - .3, h], [r + .15, h], [r + .15, h + .4], [r, h + .4]], WHITE, { sides: 24 });
    lathe(b, x, z, Array.from({ length: 8 }, (_, k) => { const a = k / 7 * Math.PI / 2; return [r * Math.cos(a), h + .4 + r * Math.sin(a)]; }), SILVER, { sides: 24 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * T; addBox(k % 2 ? d : b, x + Math.cos(a) * (r - .26) - .5, x + Math.cos(a) * (r - .26) + .5, h - 3, h - 1.4, z + Math.sin(a) * (r - .26) - .5, z + Math.sin(a) * (r - .26) + .5, GL, GLASS, { top: true }); }
    const S = i ? -.5 : .7, P = (f, w, o) => { const q = (r + o) * Math.cos(f); return [x + Math.cos(S) * q - Math.sin(S) * w, h + .4 + (r + o) * Math.sin(f), z + Math.sin(S) * q + Math.cos(S) * w]; };
    for (let k = 0; k < 7; k++) { const p = .05 + k * .23, q = p + .23; b.pushQuad(0, P(p, -.7, .05), P(p, .7, .05), P(q, .7, .05), P(q, -.7, .05), 0x8b949a, [Math.cos(S) * Math.cos(p), Math.sin(p), Math.sin(S) * Math.cos(p)]); for (const w of [-.78, .78]) b.pushQuad(0, P(p, w, .02), P(q, w, .02), P(q, w, .25), P(p, w, .25), 0x6d757a); } });

  // Link block and the great ball of the planetarium.
  foot(LINK, -4.4); walls(LINK, (e, i) => { if (i === 2) return; storey(e, -4.4, 4.4); storey(e, 0, 4.4); }); parapet(LINK, 4.4, .9, 0xc3c9c8);
  addBox(b, -8, 2, 4.4, 6.1, -14.4, -11.6, 0xc4c7c5);
  { const [x, z, r] = BALL, cy = 6.2, lo = -9, N = 11; lathe(b, x, z, [[7.6, lo], [7.6, -2.2], [8.1, -2]], STONE, { sides: 28 });
    lathe(b, x, z, Array.from({ length: N + 1 }, (_, k) => { const a = -.82 + k / N * (Math.PI / 2 + .82); return [Math.max(0, r * Math.cos(a)), cy + r * Math.sin(a)]; }), SILVER, { sides: 30 });
    // Panel seams of the ball.
    for (let k = 0; k < 20; k++) { const a = k / 20 * T; ribbon(k % 2 ? d : b, Array.from({ length: 11 }, (_, j) => { const f = -.8 + j / 10 * 2.2, q = (r + .03) * Math.cos(f); return [x + Math.cos(a) * q, cy + (r + .03) * Math.sin(f), z + Math.sin(a) * q]; }), .09, SEAM, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
    for (const f of [-.5, -.15, .2, .55, .9, 1.2]) ribbon(f === .2 ? b : d, Array.from({ length: 41 }, (_, k) => [x + Math.cos(k / 40 * T) * (r + .03) * Math.cos(f), cy + (r + .03) * Math.sin(f), z + Math.sin(k / 40 * T) * (r + .03) * Math.cos(f)]), .09, SEAM); }

  // South porch: a thin roof with roof lights on slim posts over the main doors.
  { slab(b, PORCH, 4.7, 0xc6cac8); slab(b, PORCH, 4.2, 0xb4b7b4, { down: true }); walls(PORCH, e => e.quad(b, 0, e.len, 4.2, 4.7, 0, WHITE));
    for (let k = 0; k < 5; k++) { const r = R(-4.4, 4.4, 21 + k * 3.2, 22.3 + k * 3.2); walls(r, e => e.quad(b, 0, e.len, 4.7, 5, 0, WHITE)); slab(b, r, 5, 0x6d8794); }
    for (const s of [-5.4, 5.4]) for (const t of [24, 30, 36]) { const p = at(s, t), y = ground(...p); tube(b, [[p[0], y - 1, p[1]], [p[0], 4.2, p[1]]], .15, GREY, { sides: 6 }); }
    for (const t of [22, 27, 32]) { const p = at(0, t); addBox(b, p[0] - 1.6, p[0] + 1.6, 4.12, 4.2, p[1] - .12, p[1] + .12, LIT, GLOW, { bottom: true, top: false }); } }

  // Covered ramp west of the hall, climbing from the north gate to the court.
  { const E = edge([-22.2, -45], [-21.4, 3], 1), y = s => -8.9 + 8.9 * Math.min(1, s / 40), W = 2.7;
    for (let k = 0; k < 8; k++) { const s0 = k * 6, s1 = s0 + 6, P = (s, o, v) => E.p(s, v, o); b.pushQuad(0, P(s0, -W, y(s0)), P(s0, W, y(s0)), P(s1, W, y(s1)), P(s1, -W, y(s1)), PAVE, [0, 1, 0]);
      for (const w of [-W, W]) { b.pushQuad(0, P(s0, w, y(s0) - 4), P(s1, w, y(s1) - 4), P(s1, w, y(s1) + .9), P(s0, w, y(s0) + .9), 0xbdbfbb); b.pushQuad(0, P(s0, w * 1.12, y(s0) + 3.3), P(s1, w * 1.12, y(s1) + 3.3), P(s1, w * 1.12, y(s1) + 3.7), P(s0, w * 1.12, y(s0) + 3.7), WHITE); tube(b, [P(s0 + .2, w, y(s0)), P(s0 + .2, w, y(s0) + 3.4)], .08, GREY, { sides: 5 }); ribbon(d, [P(s0, w, y(s0) + 1.1), P(s1, w, y(s1) + 1.1)], .06, DARK); }
      for (const [o, u] of [[3.3, -1], [3.7, 1]]) b.pushQuad(0, P(s0, -W * 1.12, y(s0) + o), P(s0, W * 1.12, y(s0) + o), P(s1, W * 1.12, y(s1) + o), P(s1, -W * 1.12, y(s1) + o), u > 0 ? 0xc9cdcb : 0xb2b5b2, [0, u, 0]); if (k % 2) { const p = P(s0 + 3, 0, y(s0 + 3) + 3.24); addBox(b, p[0] - .1, p[0] + .1, p[1], p[1] + .05, p[2] - 1, p[2] + 1, LIT, GLOW, { bottom: true, top: false }); } } }
  // Round terraced court with ring paving and a leaning needle, seat arcs climbing to the north.
  { const [x, z, r] = COURT, y0 = -.35; lathe(b, x, z, [[r, -7], [r, y0]], STONE, { sides: 28 });
    const rr = [19.5, 17, 14.6, 12.2, 9.8, 7.4, 5, 2.6, 0]; for (let k = 0; k < 8; k++) lathe(b, x, z, [[rr[k], y0], [rr[k + 1], y0 + .001]], k % 2 ? PAVE2 : PAVE, { sides: 28 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * T; addBox(b, x + Math.cos(a) * 9 - .3, x + Math.cos(a) * 9 + .3, y0, y0 + .28, z + Math.sin(a) * 9 - .3, z + Math.sin(a) * 9 + .3, 0x5b5f61); }
    tube(b, [[x, y0, z], [x + 4.6, y0 + 13, z - 7.2]], t => .5 - .42 * t, 0xd6d8d6, { sides: 8 }); lathe(b, x, z, [[1.5, y0], [1.5, y0 + .4], [0, y0 + .5]], GREY, { sides: 16 });
    for (let k = 0; k < 6; k++) { const q = 21 + k * 2.7, h = y0 + .2 + k * .28, a0 = -2.15 + k * .03, a1 = -1.02 - k * .02, S = 10; for (let j = 0; j < S; j++) { const u = a0 + (a1 - a0) * j / S, v = a0 + (a1 - a0) * (j + 1) / S, P = (w, m, o) => [x + Math.cos(w) * m, o, z + Math.sin(w) * m]; b.pushQuad(0, P(u, q, h), P(u, q + 1.2, h), P(v, q + 1.2, h), P(v, q, h), PAVE, [0, 1, 0]); b.pushQuad(0, P(u, q, h - 2.2), P(u, q, h), P(v, q, h), P(v, q, h - 2.2), 0x96918a); } } }

  // Weather museum: a crescent of one tall storey, glass toward the court, terrace roof with instruments.
  { const S = 22, H = 4.6, y0 = -2.6, P = (r, a, y) => { const p = arc(r, a); return [p[0], y, p[1]]; }, w = t => .35 + .65 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2), ang = j => A0 + (A1 - A0) * j / S, ri = j => CR - (CR - CI) * w(Math.min(j / S * 1.6, (1 - j / S) * 1.3));
    for (let j = 0; j < S; j++) { const a = ang(j), c = ang(j + 1), m = (a + c) / 2, nr = [Math.cos(m), 0, Math.sin(m)], ni = nr.map(v => -v), r0 = ri(j), r1 = ri(j + 1), lit = j % 4 === 1;
      b.pushQuad(0, P(CR, a, -13), P(CR, a, y0 + H + .8), P(CR, c, y0 + H + .8), P(CR, c, -13), j % 3 ? 0xc3c5c1 : 0xbabdb9, nr); b.pushQuad(0, P(r0, a, y0 + H), P(CR, a, y0 + H), P(CR, c, y0 + H), P(r1, c, y0 + H), j > 14 ? 0x9da5a4 : ROOF, [0, 1, 0]);
      b.pushQuad(0, P(r0, a, y0 + H - .7), P(r0, a, y0 + H + .8), P(r1, c, y0 + H + .8), P(r1, c, y0 + H - .7), WHITE, ni); b.pushQuad(lit ? GLOW : GLASS, P(r0 + .3, a, y0 + .3), P(r0 + .3, a, y0 + H - .7), P(r1 + .3, c, y0 + H - .7), P(r1 + .3, c, y0 + .3), lit ? LIT : GL, ni); b.pushQuad(0, P(r0, a, -10), P(r0, a, y0 + .3), P(r1, c, y0 + .3), P(r1, c, -10), 0x9c9a93, ni);
      const p = P(r0, a, 0); addBox(b, p[0] - .14, p[0] + .14, y0, y0 + H - .6, p[2] - .14, p[2] + .14, WHITE); for (const f of [.33, .66]) { const s = P(r0 + (r1 - r0) * f + .28, a + (c - a) * f, 0); addBox(d, s[0] - .05, s[0] + .05, y0 + .3, y0 + H - .7, s[2] - .05, s[2] + .05, GREY); }
      for (const y of [3, 5.4]) if (j < 15) d.pushQuad(0, P(CR + .03, a, y0 - 1 + y), P(CR + .03, a, y0 - .5 + y), P(CR + .03, c, y0 - .5 + y), P(CR + .03, c, y0 - 1 + y), GL, nr); }
    for (const j of [0, S]) { const a = ang(j), r = ri(j); b.pushQuad(0, P(r, a, -10), P(r, a, y0 + H + .8), P(CR, a, y0 + H + .8), P(CR, a, -10), WHITE); }
    for (let k = 0; k < 9; k++) for (let i = 0; i < 2; i++) { const p = P(43 + i * 4.6, 2.5 - k * .052, y0 + H); b.pushQuad(0, [p[0] - 1.7, p[1] + .9, p[2] - .7], [p[0] + 1.7, p[1] + .9, p[2] - .7], [p[0] + 1.7, p[1] + .25, p[2] + .7], [p[0] - 1.7, p[1] + .25, p[2] + .7], 0x323b47, [0, 1, .4]); }
    { const p = P(47.5, Math.PI + .02, y0 + H); lathe(b, p[0], p[2], [[2.4, p[1]], [2.4, p[1] + 1.1], [2, p[1] + 1.1]], GREY, { sides: 18 }); } for (let k = 0; k < 5; k++) { const p = P(48, 2.98 - k * .075, y0 + H); addBox(b, p[0] - 1.6, p[0] + 1.6, p[1], p[1] + 1.5, p[2] - 1, p[2] + 1, 0x7f878b); } }

  // Saucer sculpture on its orange play circle.
  const ux = -43, uz = -19, uy = ground(ux, uz) + .3; lathe(b, ux, uz, [[8, uy - 3], [8, uy], [4.6, uy + .02]], 0x5f7d4c, { sides: 28 }); lathe(b, ux, uz, [[4.6, uy + .02], [0, uy + .05]], 0xb9764a, { sides: 24 });
  lathe(b, ux, uz, [[.3, uy + 1.6], [1.2, uy + 1.7], [2.6, uy + 2.25], [2.7, uy + 2.4], [1.5, uy + 2.85], [1.15, uy + 2.95]], SILVER, { sides: 20 }); lathe(b, ux, uz, [[1.15, uy + 2.95], [1, uy + 3.4], [.55, uy + 3.75], [0, uy + 3.85]], GL, { sides: 16, bucket: GLASS });
  for (let i = 0; i < 3; i++) { const a = i / 3 * T; tube(b, [[ux + Math.cos(a) * 1.2, uy + 1.75, uz + Math.sin(a) * 1.2], [ux + Math.cos(a) * 1.9, uy - .3, uz + Math.sin(a) * 1.9]], .07, DARK, { sides: 5 }); }
  const cres = (j0, j1) => { const p = []; for (let j = j0; j <= j1; j += 2) p.push(arc(CR, A0 + (A1 - A0) * j / 22)); for (let j = j1; j >= j0; j -= 2) p.push(arc(41, A0 + (A1 - A0) * j / 22)); return p; };
  L.site = { vault: VAULT.map(q1), east: EAST.map(q1), link: LINK, porch: PORCH.map(q1), cres: [cres(2, 8), cres(8, 14), cres(14, 20)].map(r => r.map(q1)), arc };
  return L;
}
