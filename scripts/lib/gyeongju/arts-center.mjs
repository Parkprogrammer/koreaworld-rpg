// Gyeongju Arts Center (opened 2010). Published: 21,232 m2, glass, steel and concrete
// (archdaily.com/356854). Positions and outlines: OpenStreetMap (ODbL) and aerial views (Esri
// World Imagery, viewed only): a long hall block under one pale roof that sweeps up and out at
// both ends, with a sunken stage tower, two roof seams, a plant slot and a round skylight; a
// small hall of three overlapping shells inside an oval wall, with curved seat rows running
// down to an open-air stage under a square white canopy. Estimated: all heights, the facades,
// doors, the glass and panel pattern. World axes, x east, z south.
import { GLASS, GLOW, createLeveled, addBox, slab, walls, edge, surface, tube } from '../leveled-kit.mjs';
import { spline } from '../pohang/common.mjs';
import { grow, ringWall } from '../ulsan/shared.mjs';
import { place, rewind } from '../andong/hanok.mjs';

export const OVAL = [[18.1, -.3], [21, 37.1], [35.8, 57.7], [51.9, 38.8], [63, -7], [52.7, -49.4], [39.1, -58.2], [26.3, -45.2]];
export const MAIN = { x: -22.4, z: -2, ry: -.262 };
const ROOF = 0xd3d3cf, PANEL = 0xc2beb4, PANELD = 0xb1ada3, STONE = 0xb5ae9f, PANE = 0x4a626e, PALE = 0xd0cec7, DARK = 0x4a4d4e, PAVE = 0x9f9a8f, BRICK = 0x9c6a55;
const mix = (a, c, t) => a + (c - a) * t;

/** Roof of the hall block: half width and height along z, north -67 to south 47. */
const half = z => 19.3 + 4 * Math.max(0, (z + 5) / 52) ** 2 + 2.2 * Math.max(0, (-40 - z) / 27) ** 2;
const top = z => 23.5 + 3.6 * Math.max(0, (z - 2) / 45) ** 2 + 4 * Math.max(0, (-34 - z) / 33) ** 2;
const endS = u => 47 - 7.2 * (1 - u * u), endN = u => -67 + 4 * (1 - u * u);
const P = (u, z, dy = 0) => [u * half(z), top(z) + .9 * u ** 4 + dy, z];

function hall(L) {
  const { b, d } = L, zc = v => v, Z0 = -40;
  const skin = (z0, z1, n, dy, hex) => surface(b, (u, v) => { const U = u * 2 - 1, a = typeof z0 === 'function' ? z0(U) : z0, c = typeof z1 === 'function' ? z1(U) : z1; return P(U, mix(c, a, v), dy); }, 12, n, hex);
  // Skin in three sheets with seams; the north part is a frame round the stage tower.
  skin(12, endS, 6, 0, ROOF); skin(-13, 11.6, 4, 0, 0xcfcfca); skin(-32, -13.4, 3, 0, ROOF); skin(endN, -58.5, 2, 0, ROOF);
  for (const s of [-1, 1]) surface(b, (u, v) => { const z = -32 - 26.5 * v, a = mix(14, half(z), u), y = top(z) + .9 * (a / half(z)) ** 4; return [s * a, y, z]; }, 2, 4, 0xc3cbcd);
  skin(endN, endS, 8, -1.1, 0xb9b8b1);
  // Rim all round.
  const rim = (p, q, n) => { const k = p.map((v, i) => i === 1 ? v - 1.1 : v), m = q.map((v, i) => i === 1 ? v - 1.1 : v); b.pushQuad(0, k, m, q, p, 0xdad9d5, n); };
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) rim(P(s, mix(-67, 47, i / 16)), P(s, mix(-67, 47, (i + 1) / 16)), [s, 0, 0]);
  for (let i = 0; i < 12; i++) { const [u, v] = [i, i + 1].map(k => k / 6 - 1); rim(P(u, endS(u)), P(v, endS(v)), [0, 0, 1]); rim(P(u, endN(u)), P(v, endN(v)), [0, 0, -1]); }
  for (const z of [-13.2, 11.8]) surface(b, (u, v) => P(u * 2 - 1, z + .22 - .44 * v, .05), 8, 1, 0x7d8182);
  // Plant slot with two fans, the round skylight, the stage tower in its white frame.
  const y6 = top(6); addBox(b, -12, 12, y6, y6 + .35, 2.8, 8.8, 0xdad9d5); addBox(b, -11.4, 11.4, y6 + .3, y6 + .4, 3.4, 8.2, 0x4d5a57);
  for (const x of [-6.2, 6.2]) { tube(b, [[x, y6 + .4, 5.8], [x, y6 + 1.4, 5.8]], 1.7, 0xa9adab, { sides: 10 }); slab(b, Array.from({ length: 10 }, (_, i) => [x + 1.7 * Math.cos(i * .6283), 5.8 + 1.7 * Math.sin(i * .6283)]), y6 + 1.4, 0x6a706e); }
  { const y = top(25), c = Array.from({ length: 20 }, (_, i) => [5.1 * Math.cos(i * Math.PI / 10), 25 + 5.1 * Math.sin(i * Math.PI / 10)]); ringWall(b, c, y - .6, y + .75, 0xc9cbc8); slab(b, c, y + .74, 0x3f6a69, { bucket: GLASS }); for (let i = 0; i < 5; i++) { const a = i * Math.PI / 5; d.pushQuad(0, [Math.cos(a) * 5 - .06, y + .77, 25 + Math.sin(a) * 5], [Math.cos(a) * 5 + .06, y + .77, 25 + Math.sin(a) * 5], [-Math.cos(a) * 5 + .06, y + .77, 25 - Math.sin(a) * 5], [-Math.cos(a) * 5 - .06, y + .77, 25 - Math.sin(a) * 5], 0xb9c2c0, [0, 1, 0]); } }
  const T = [[-14, -58], [14, -58], [14, -32.4], [-14, -32.4]], TI = grow(T, -1.3), ty = 26.2; ringWall(b, T, 20, ty, PANEL); ringWall(b, TI, 24.6, ty, 0xc6c3ba); slab(b, T, ty, 0xdad9d5, { holes: [TI] }); slab(b, TI, 24.6, 0x4e4740);
  for (let i = 1; i < 11; i++) d.pushQuad(0, [-12.6, 24.62, -56.7 + i * 2.2], [12.6, 24.62, -56.7 + i * 2.2], [12.6, 24.62, -56.6 + i * 2.2], [-12.6, 24.62, -56.6 + i * 2.2], 0x37322d, [0, 1, 0]);
  for (const x of [-3, 0, 3]) addBox(b, x - .7, x + .7, 24.6, 25.8, -54, -52.6, 0xa5a9a7);

  // Side walls under the roof: panel bays with tall glass slots, a stone plinth.
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
    const za = mix(-62, 39, i / 17), zb = mix(-62, 39, (i + 1) / 17), w = z => half(z) - 1.9, p = [s * w(za), za], q = [s * w(zb), zb];
    const e = s > 0 ? edge(q, p, 1) : edge(p, q, 1), f = e.p(1, 0, 1)[0] * s > e.p(1, 0, 0)[0] * s ? e : edge(...(s > 0 ? [q, p] : [p, q]), -1), h = Math.min(top(za), top(zb)) - .9, glass = i > 12 || i % 4 === 2, on = i === 14 || i === 16;
    f.quad(b, 0, f.len, -4, 1, .12, STONE); b.pushQuad(0, f.p(0, 1, .12), f.p(0, 1, -.2), f.p(f.len, 1, -.2), f.p(f.len, 1, .12), STONE, [0, 1, 0]);
    if (glass) { f.quad(b, 0, f.len, 1, h, -.15, i % 2 ? PANE : 0x536b75, GLASS); for (let k = 0; k <= 4; k++) f.bar(k % 2 ? d : b, Math.max(0, f.len * k / 4 - .06), f.len * k / 4 + .06, 1, h, -.15, .12, PALE); for (let y = 4.6; y < h - 1; y += 3.8) f.bar(b, 0, f.len, y, y + .28, -.15, .08, PALE); if (on) f.quad(b, .2, f.len - .2, 1, 4.6, -.1, 0x6d7f80, GLOW); continue; }
    f.quad(b, 0, f.len, 1, h, 0, i % 2 ? PANEL : 0xbdb9ae);
    if (i % 2 === 0) { f.quad(b, f.len * .4, f.len * .56, 2.2, h - 1.6, .02, PANE, GLASS); for (let y = 5; y < h - 2; y += 3) f.quad(d, f.len * .4, f.len * .56, y, y + .12, .04, PALE); }
    for (const k of [.2, .8, .995]) f.quad(d, f.len * k - .025, f.len * k + .025, 1, h, .02, 0x96928a); for (let y = 4.4; y < h - 1; y += 3.2) f.quad(d, 0, f.len, y - .02, y + .02, .02, 0x96928a);
  }
  // North end: tall glass under the upswept roof edge.
  { const e0 = edge([-half(-62) + 1.9, -62], [half(-62) - 1.9, -62], 1), e = e0.p(0, 0, 1)[2] < -62 ? e0 : edge([half(-62) - 1.9, -62], [-half(-62) + 1.9, -62], 1), h = top(-62) - 1; e.quad(b, 0, e.len, -4, 1, 0, STONE); e.quad(b, 0, e.len, 1, h, 0, 0x5d7883, GLASS); for (let k = 0; k <= 12; k++) e.bar(k % 2 ? d : b, e.len * k / 12 - .07, e.len * k / 12 + .07, 1, h, 0, .25, PALE); for (let y = 5; y < h; y += 4.2) e.bar(b, 0, e.len, y, y + .3, 0, .18, PALE); e.bar(b, e.len / 2 - 3, e.len / 2 + 3, 1, 4.6, 0, .2, 0x6e7475); }
  // South front: curved glass wall behind round columns, doors under a crescent canopy.
  const F = u => [u * 20.5, 36.5 - 5 * (1 - u * u)], n = 12;
  for (let i = 0; i < n; i++) { const p = F(i / 6 - 1), q = F((i + 1) / 6 - 1), a = edge(p, q, 1), e = a.p(0, 0, 1)[2] > a.p(0, 0, 0)[2] ? a : edge(p, q, -1), h = top(34) - .8, door = i > 3 && i < 8;
    e.quad(b, 0, e.len, .3, 4.8, 0, door || i % 3 ? 0x74857f : 0x4f656e, door || i % 3 ? GLOW : GLASS); for (const [y0, y1, k] of [[5.3, 11, 0], [11.4, 17, 1], [17.4, h, 0]]) e.quad(b, 0, e.len, y0, y1, 0, (i + k) % 2 ? PANE : 0x546d78, GLASS);
    for (const [y, t] of [[4.8, .5], [11, .4], [17, .4]]) e.bar(b, 0, e.len, y, y + t, 0, .3, PALE); for (const k of [0, .5]) e.bar(k ? d : b, e.len * k - .07, e.len * k + .07, .3, h, 0, .3, PALE); for (const y of [2.7, 8.1, 14.2, 19.6]) e.quad(d, 0, e.len, y, y + .1, .08, PALE); e.quad(b, 0, e.len, -4, .3, .05, STONE); }
  for (const u of [-.86, -.52, -.18, .18, .52, .86]) { const [x] = F(u), z = endS(u) - 2.6; tube(b, [[x, -2, z], [x, top(z) - 1, z]], .55, 0xcac7be, { sides: 10 }); }
  // Crescent canopy (white, thick) and the two sweeping wing walls that hold the forecourt.
  const outer = u => 47.5 + 7 * (1 - u * u), inner = u => 45.5 + 2.6 * (1 - u * u), cy = 5.6;
  for (let i = 0; i < 12; i++) { const [u, v] = [i, i + 1].map(k => k / 6 - 1), X = 12.5; const q = (t, f, y) => [t * X, y, f(t)];
    b.pushQuad(0, q(u, inner, cy + .7), q(v, inner, cy + .7), q(v, outer, cy + .7), q(u, outer, cy + .7), 0xd8d6cf, [0, 1, 0]); b.pushQuad(0, q(u, inner, cy), q(v, inner, cy), q(v, outer, cy), q(u, outer, cy), 0xb9b6ad, [0, -1, 0]); b.pushQuad(0, q(u, outer, cy), q(v, outer, cy), q(v, outer, cy + .7), q(u, outer, cy + .7), 0xdedcd6, [0, 0, 1]); b.pushQuad(0, q(u, inner, cy), q(v, inner, cy), q(v, inner, cy + .7), q(u, inner, cy + .7), 0xcfcdc6, [0, 0, -1]); }
  for (const x of [-9, -3.2, 3.2, 9]) tube(b, [[x, -2, 48.4], [x, cy, 48.4]], .2, PALE, { sides: 6 });
  for (const s of [-1, 1]) { const W = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s * mix(14.5, 24.6, t ** .55), mix(44.5, s > 0 ? 67 : 64, t ** 1.7), mix(8.6, 3.2, t)]; });
    for (let i = 0; i < 8; i++) { const [p, q] = [W[i], W[i + 1]], T = 3.4 * (1 - i / 9), T2 = 3.4 * (1 - (i + 1) / 9), o = s; b.pushQuad(0, [p[0], -4, p[1]], [q[0], -4, q[1]], [q[0], q[2], q[1]], [p[0], p[2], p[1]], i % 2 ? STONE : 0xbab3a5, [-s, 0, 1]); b.pushQuad(0, [p[0], p[2], p[1]], [q[0], q[2], q[1]], [q[0] + o * T2, q[2] + .3, q[1]], [p[0] + o * T, p[2] + .3, p[1]], 0xc8c2b5, [0, 1, 0]); b.pushQuad(0, [p[0] + o * T, -4, p[1]], [q[0] + o * T2, -4, q[1]], [q[0] + o * T2, q[2] + .3, q[1]], [p[0] + o * T, p[2] + .3, p[1]], 0xa9a294, [s, 0, 0]); } }
  // Paved forecourt with curved joints; low strips along the east side.
  const court = Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * 24, 60 + 6 * (1 - u * u)]; }); slab(b, [[-20, 32], [20, 32], ...court.reverse()], .12, PAVE); ringWall(b, [[-20, 32], [20, 32], ...court], -4, .12, STONE);
  for (let k = 1; k < 5; k++) for (let i = 0; i < 10; i++) { const f = (u, r) => [u * 21, .135, 42 + k * 4 + 5 * (1 - u * u) + r], [u, v] = [i / 5 - 1, (i + 1) / 5 - 1]; d.pushQuad(0, f(u, 0), f(v, 0), f(v, .22), f(u, .22), 0xb9b4a9, [0, 1, 0]); }
  addBox(b, 21.5, 24.8, -4, 3.4, -52, 2, PANELD); addBox(b, 21.3, 25, 3.4, 3.7, -52.2, 2.2, PALE); for (let i = 0; i < 12; i++) addBox(i % 2 ? d : b, 24.8, 24.95, .8, 2.8, -50 + i * 4.3, -47.6 + i * 4.3, PANE, GLASS);
}

/** One curved shell of the small hall: rear height, front height, straight front lip. */
function shell(L, cx, cz, rx, rz, y0, y1, hex, lip, open = .42) {
  const { b, d } = L, nu = 18, up = v => Math.sqrt(1 - (1 - v) ** 2);
  surface(b, (u, v) => { const a = u * Math.PI * 2, k = 1 - v; return [cx + Math.cos(-a) * rx * k, y0 + (y1 - y0) * (1 - k ** 2.2) - .6 * k * Math.max(0, Math.sin(-a)), cz + Math.sin(-a) * rz * k]; }, nu * 2, 4, (u, v) => v > .7 ? tint(hex, 1.03) : hex);
  for (let i = 0; i < nu * 2; i++) { const [a, c] = [i, i + 1].map(k => k / (nu * 2) * Math.PI * 2), q = (t, y) => [cx + Math.cos(t) * rx, y - .6 * Math.max(0, Math.sin(t)), cz + Math.sin(t) * rz], m = (a + c) / 2, n = [Math.cos(m), 0, Math.sin(m)], front = Math.sin(m) > open;
    b.pushQuad(0, q(a, y0 - .5), q(c, y0 - .5), q(c, y0), q(a, y0), 0xdedcd6, n);
    const w = t => [cx + Math.cos(t) * (rx - .7), 0, cz + Math.sin(t) * (rz - .7)], P2 = (t, y) => { const p = w(t); p[1] = y; return p; }; b.pushQuad(front ? GLASS : 0, P2(a, lip), P2(c, lip), P2(c, y0 - .3), P2(a, y0 - .3), front ? 0x3c4a4e : PALE, n); if (front) addBox(d, P2(a, 0)[0] - .07, P2(a, 0)[0] + .07, lip, y0 - .4, P2(a, 0)[2] - .02, P2(a, 0)[2] + .12, PALE); }
}
const tint = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.min(255, Math.round((hex >> s & 255) * k)) << s, 0);

function theatre(L) {
  const { b, d } = L, ring = spline(OVAL, 5, true), C = [41, -18];
  // Oval wall with a pale cap, open toward the bridge from the hall block.
  walls(ring, (e, i) => { const m = e.p(e.len / 2, 0), h = m[2] > 38 ? 4.2 : 1.5, gate = m[0] < 24 && m[2] > 3 && m[2] < 13; if (gate) return; e.bar(b, 0, e.len, -4, h, -.5, 0, i % 2 ? STONE : 0xbab3a5); b.pushQuad(0, e.p(0, -4, -.5), e.p(e.len, -4, -.5), e.p(e.len, h, -.5), e.p(0, h, -.5), 0xaca596, [-(e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]), 0, -(e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2])]); e.bar(b, 0, e.len, h, h + .16, -.6, .1, 0xc6c1b5); });
  slab(b, grow(ring, -.4), .12, 0x8f8b81);
  // Curved seat rows, fanned from the stage up toward the small hall.
  const S = [41, 42]; for (let k = 0; k < 9; k++) { const r0 = 18 + k * 2.5, r1 = r0 + 2.5, y = .3 + k * .3, w = .6 - .008 * k, n = 10; for (let i = 0; i < n; i++) { const [a, c] = [i, i + 1].map(j => -Math.PI / 2 - w + 2 * w * j / n), q = (t, r, v) => [S[0] + Math.cos(t) * r * .92, v, S[1] + Math.sin(t) * r], m = (a + c) / 2; b.pushQuad(0, q(a, r0, y), q(c, r0, y), q(c, r1, y), q(a, r1, y), k % 2 ? 0xa39d91 : 0x98938a, [0, 1, 0]); b.pushQuad(0, q(a, r0, y - .5), q(c, r0, y - .5), q(c, r0, y), q(a, r0, y), 0xb8b2a5, [-Math.cos(m), 0, -Math.sin(m)]); if (Math.abs(i - 4.5) > 1) d.pushQuad(0, q(a, r0 + .05, y + .02), q(c, r0 + .05, y + .02), q(c, r0 + .5, y + .02), q(a, r0 + .5, y + .02), 0x8a6a4e, [0, 1, 0]); } for (const j of [0, n]) { const a = -Math.PI / 2 - w + 2 * w * j / n; b.pushQuad(0, [S[0] + Math.cos(a) * r0 * .92, -.4, S[1] + Math.sin(a) * r0], [S[0] + Math.cos(a) * r1 * .92, -.4, S[1] + Math.sin(a) * r1], [S[0] + Math.cos(a) * r1 * .92, y, S[1] + Math.sin(a) * r1], [S[0] + Math.cos(a) * r0 * .92, y, S[1] + Math.sin(a) * r0], 0xa39d91, [Math.sign(j - 1), 0, 0]); } }
  // Lawn crescent, stage and its square canopy on four masts.
  slab(b, Array.from({ length: 17 }, (_, i) => { const a = -Math.PI + Math.PI * i / 16; return [41 + Math.cos(a) * 15.4, 38 + Math.sin(a) * 11]; }), .16, 0x6d7350);
  addBox(b, 31, 51, -1, 1, 37, 50.5, 0x8c8073); addBox(b, 30.8, 51.2, .8, 1.02, 36.8, 50.6, 0x9d8b74);
  const cy = 8.4; surface(b, (u, v) => [32.4 + 17 * u, cy + 1.1 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 51.4 - 14.6 * v], 6, 6, 0xdcdcd8); b.pushQuad(0, [32.4, cy - .35, 36.8], [49.4, cy - .35, 36.8], [49.4, cy - .35, 51.4], [32.4, cy - .35, 51.4], 0xbdbcb5, [0, -1, 0]); ringWall(b, [[32.4, 36.8], [49.4, 36.8], [49.4, 51.4], [32.4, 51.4]], cy - .35, cy + .02, 0xd4d3cd);
  for (const x of [33, 48.8]) for (const z of [37.4, 50.8]) tube(b, [[x, 0, z], [x, cy - .3, z]], .22, 0xb9bdbb, { sides: 6 }); for (const z of [37.6, 50.6]) tube(d, [[33, cy - .9, z], [48.8, cy - .9, z]], .1, 0x8d9391, { sides: 4 }); addBox(b, 33.5, 48.3, 1, 7.2, 50.3, 50.6, 0x6f6a63);
  // Small hall: skirt with two swept corners, then two overlapping shells.
  const sk = [[-9.5, -25], [-12, -14], [-14, -2], [-18.6, 6], [-11.5, 13.2], [-6, 17.2], [0, 18.5], [6, 17.2], [11.5, 13.2], [18.6, 6], [14, -2], [12, -14], [9.5, -25]].map(([x, z]) => [C[0] + x, C[1] + z]), sin = sk.map(([x, z]) => [C[0] + (x - C[0]) * .86, C[1] - 1 + (z - C[1]) * .86]);
  walls(sin, e => { const m = e.p(e.len / 2, 0), front = m[2] > C[1] + 6; e.quad(b, 0, e.len, -3, .9, 0, STONE); e.quad(b, 0, e.len, .9, 6.3, 0, front ? 0x7b8780 : PALE, front ? GLOW : 0); if (front) for (let k = 0; k <= 3; k++) e.bar(k % 3 ? d : b, e.len * k / 3 - .07, e.len * k / 3 + .07, .3, 6.3, 0, .2, PALE); });
  const eave = i => 6.2 + (i === 3 || i === 9 ? 1.5 : 0), top2 = [C[0], 11.5, C[1] - 6];
  for (let i = 0; i < 13; i++) { const j = (i + 1) % 13, p = [sk[i][0], eave(i), sk[i][1]], q = [sk[j][0], eave(j), sk[j][1]], f = (a, t) => a.map((v, k) => v + (top2[k] - v) * t - (k === 1 ? 1.3 * Math.sin(t * Math.PI) : 0)); for (const [t, w] of [[0, .22], [.22, .46], [.46, .72]]) b.pushQuad(0, f(p, t), f(q, t), f(q, w), f(p, w), t ? 0xd2d1cb : 0xcbcac3); const mx = (p[0] + q[0]) / 2 - C[0], mz = (p[2] + q[2]) / 2 - C[1]; b.pushQuad(0, [p[0], p[1] - .8, p[2]], [q[0], q[1] - .8, q[2]], q, p, 0xdcdad4, [mx, 0, mz]); const I = [sin[i][0], 6.2, sin[i][1]], J = [sin[j][0], 6.2, sin[j][1]]; b.pushQuad(0, I, J, [q[0], q[1] - .8, q[2]], [p[0], p[1] - .8, p[2]], 0xb5b3ab, [0, -1, 0]); }
  shell(L, C[0], C[1] - 6.5, 12.2, 12.6, 11, 13.4, 0xd4d3cd, 6.4); shell(L, C[0], C[1] - 11.6, 8.9, 8.3, 14.6, 16.6, 0xdad9d4, 9, .3);
  // Two tall side blades that rise at the back.
  for (const s of [-1, 1]) for (const o of [0, .7]) b.pushQuad(0, [C[0] + s * (9.8 + o), -2, C[1] - 27], [C[0] + s * (13.6 + o), -2, C[1] - 2], [C[0] + s * (13.6 + o), 9.4, C[1] - 2], [C[0] + s * (9.8 + o), 13, C[1] - 27], 0xc9c7bf, [s * (o ? 1 : -1), 0, 0]);
  for (const s of [-1, 1]) { b.pushQuad(0, [C[0] + s * 9.8, 13, C[1] - 27], [C[0] + s * 10.5, 13, C[1] - 27], [C[0] + s * 14.3, 9.4, C[1] - 2], [C[0] + s * 13.6, 9.4, C[1] - 2], 0xdedcd6, [0, 1, 0]); b.pushQuad(0, [C[0] + s * 9.8, -2, C[1] - 27], [C[0] + s * 10.5, -2, C[1] - 27], [C[0] + s * 10.5, 13, C[1] - 27], [C[0] + s * 9.8, 13, C[1] - 27], 0xc0beb6, [0, 0, -1]); }
  // Brick-paved bridge between the two buildings.
  place(L, { x: 11, y: 0, z: 4.6, ry: -.1 }, () => { addBox(b, -10, 16, -3, .2, -3.4, 3.4, BRICK); for (const z of [-3.4, 3.2]) addBox(b, -10, 16, .2, 1.15, z, z + .2, PALE); for (let i = 1; i < 13; i++) d.pushQuad(0, [-10 + i * 2, .21, -3.2], [-9.92 + i * 2, .21, -3.2], [-9.92 + i * 2, .21, 3.2], [-10 + i * 2, .21, 3.2], 0x7d5545, [0, 1, 0]); });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .68, metal: .06 }, emissive: [1, .84, .58], seed: 2 });
  place(L, MAIN, hall); theatre(L);
  return rewind(L);
}
