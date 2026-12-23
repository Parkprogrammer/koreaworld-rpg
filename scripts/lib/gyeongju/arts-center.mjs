// Gyeongju Arts Center (opened 2010). Published: 21,232 m2, glass, steel and concrete
// (archdaily.com/356854). Plan, angle and position of the lens-shaped lobby building and the
// 135 m hall block: OpenStreetMap (ODbL). Estimated: all heights (map gives an estimated 20.5 m),
// the leaning lens wall and its bronze fins, storey lines, link hall, stage towers, doors, steps.
// World axes, x east, z south. Origin is the middle of the two buildings.
import { GLASS, GLOW, addBox, slab, walls, edge, surface, tube } from '../leveled-kit.mjs';
import { createLeveled, spline } from '../pohang/common.mjs';
import { grow, prism, parapet, ringWall } from '../ulsan/shared.mjs';
import { rewind } from '../andong/hanok.mjs';

export const OX = -46;
const at = ps => ps.map(([x, z]) => [x - OX, z]);
export const LENS = at([[-27.9, -.3], [-25, 37.1], [-10.2, 57.7], [5.9, 38.8], [17, -7], [6.7, -49.4], [-6.9, -58.2], [-19.7, -45.2]]);
export const BLOCK = at([[-26.5, -59.3], [-76.5, -74.8], [-110.2, 54.9], [-60.2, 71.5]]);
const BRONZE = 0x9a7d5a, BRONZED = 0x7f6647, STONE = 0xc4beb1, STONED = 0xaaa497, PALE = 0xd2cfc6, PANE = 0x4a626e, DARK = 0x4a4d4e, PAVE = 0xaca79c;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .08 }, emissive: [1, .84, .58], seed: 2 }), { b, d } = L;
  const ring = spline(LENS, 6, true), H = 22.5, cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const lean = y => .4 + 2.6 * Math.max(0, (y - 5) / (H - 5)) ** 1.3, at3 = y => grow(ring, lean(y) - 2.2);
  // Lens: glazed foyer below, leaning glass above with floor bands and bronze fins.
  const base = grow(ring, -2.6); prism(b, grow(ring, -.2), -4, .35, STONED, { top: PAVE });
  walls(base, (e, i) => {
    const lit = i % 3 !== 1; e.quad(b, 0, e.len, .35, 4.9, 0, lit ? 0x587078 : PANE, lit ? GLOW : GLASS);
    e.bar(b, -.12, .12, .35, 4.9, 0, .25, PALE); e.quad(d, 0, e.len, 2.75, 2.85, .06, PALE); e.quad(d, e.len / 2 - .04, e.len / 2 + .04, .35, 4.9, .06, PALE);
  });
  for (let i = 0; i < ring.length; i += 4) { const p = grow(ring, -1.1)[i]; if (Math.hypot(p[0] - 62, p[1] + 7) > 5) tube(b, [[p[0], .35, p[1]], [p[0], 5, p[1]]], .32, PALE, { sides: 8 }); }
  const Y = [5, 9.2, 13.4, 17.6, H], R = Y.map(at3), n = ring.length;
  slab(b, R[0], 5, PALE, { down: true });
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, y0 = Y[k], y1 = Y[k + 1], p = R[k][i], q = R[k][j], r = R[k + 1][j], s = R[k + 1][i], on = (i * 7 + k * 11) % 13 === 0;
    b.pushQuad(on ? GLOW : GLASS, [p[0], y0, p[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], on ? 0x576e78 : k % 2 ? 0x536b75 : PANE, [(p[0] - cx), 0, (p[1] - cz)]);
  }
  for (let k = 0; k <= 4; k++) { const o = grow(R[k], .28), a = Y[k] - (k === 4 ? .1 : .3), c = Y[k] + (k === 4 ? 1.1 : .3); ringWall(b, o, a, c, k === 4 ? BRONZE : PALE); slab(b, o, c, PALE, { holes: [grow(R[k], -.4)] }); if (k === 1 || k === 2) slab(b, o, a, PALE, { holes: [grow(R[k], -.4)], down: true }); }
  // Fins follow the lean; every other one only close up.
  const fin = (k, t, w, dep, hex, y0, y1) => {
    const p = pt(t, y0), q = pt(t, y1), l = Math.hypot(p.n[0], p.n[1]), nx = p.n[0] / l, nz = p.n[1] / l, P = (c, y, s, o) => [c.p[0] + nx * o - nz * s, y, c.p[1] + nz * o + nx * s];
    k.pushQuad(0, P(p, y0, -w, dep), P(p, y0, w, dep), P(q, y1, w, dep), P(q, y1, -w, dep), hex, [nx, 0, nz]);
    for (const s of [-1, 1]) k.pushQuad(0, P(p, y0, s * w, 0), P(p, y0, s * w, dep), P(q, y1, s * w, dep), P(q, y1, s * w, 0), hex, [-nz * s, 0, nx * s]);
  };
  const pt = (t, y) => { const i = Math.floor(t) % n, f = t - Math.floor(t), g = lean(y) - 2.2, a = ring[i], c = ring[(i + 1) % n], N = (u, v) => { const m = [v[1] - u[1], -(v[0] - u[0])], l = Math.hypot(...m); return m.map(x => x / l); }, m = N(a, c), out = (m[0] * (a[0] - cx) + m[1] * (a[1] - cz)) > 0 ? 1 : -1; return { p: [a[0] + (c[0] - a[0]) * f + m[0] * out * g, a[1] + (c[1] - a[1]) * f + m[1] * out * g], n: m.map(x => x * out) }; };
  for (let i = 0; i < n * 2; i++) { const t = i / 2 + .25, wave = 11 + 5 * Math.sin(i / (n * 2) * Math.PI * 4); fin(b, t, .13, .8, BRONZE, 5.3, Math.max(9, wave)); fin(b, t, .13, .8, i % 2 ? BRONZE : BRONZED, Math.max(9, wave) + .9, H); }
  for (let i = 0; i < n * 4; i += 1) if (i % 2 === 0) fin(d, i / 4 + .02, .06, .5, BRONZED, 5.3, H);
  // Roof tray, a long skylight and plant screens.
  slab(b, grow(R[4], .1), H + .3, 0x8f918e);
  addBox(b, cx - 5, cx + 5, H + .3, H + 2.2, cz - 22, cz + 18, 0xa3a7a6); addBox(b, cx - 4.4, cx + 4.4, H + 2.2, H + 2.35, cz - 21.4, cz + 17.4, PANE, GLASS);
  for (let i = 0; i < 10; i++) addBox(d, cx - 4.5, cx + 4.5, H + 2.35, H + 2.5, cz - 20 + i * 4, cz - 19.7 + i * 4, PALE);

  // Hall block: stone panels on a dark base, slim slots, a glazed east corner.
  const B = 17; prism(b, grow(BLOCK, .15), -4, .9, STONED, { top: null });
  walls(BLOCK, (e, i) => {
    const long = i % 2 === 1, m = long ? 14 : 6, w = e.len / m;
    for (let k = 0; k < m; k++) {
      const s = k * w, y = [6.1, 11.5, B];
      for (let r = 0; r < 3; r++) {
        const y0 = r ? y[r - 1] : .9, tone = (k * 3 + r * 5 + i) % 4 === 0 ? 0xb9b3a5 : STONE, slot = (k + r + i) % 3 === 0, w0 = s + w * .22, w1 = s + w * .66;
        if (!slot) { e.quad(b, s, s + w, y0, y[r], 0, tone); continue; }
        e.quad(b, s, w0, y0, y[r], 0, tone); e.quad(b, w1, s + w, y0, y[r], 0, tone);
        const on = (k + i) % 4 === 1; e.quad(b, w0, w1, y0, y[r], -.35, on ? 0x576a72 : PANE, on ? GLOW : GLASS);
        for (const [u, v] of [[w0, 1], [w1, -1]]) b.pushQuad(0, e.p(u, y0, 0), e.p(u, y[r], 0), e.p(u, y[r], -.35), e.p(u, y0, -.35), STONED, [e.dx * v, 0, e.dz * v]);
        e.quad(d, (w0 + w1) / 2 - .05, (w0 + w1) / 2 + .05, y0, y[r], -.28, PALE); for (let t = 1; t < 4; t++) e.quad(d, w0, w1, y0 + (y[r] - y0) * t / 4 - .03, y0 + (y[r] - y0) * t / 4 + .03, -.28, PALE);
      }
      for (const u of [.32, .66, 1]) e.quad(d, s + w * u - .02, s + w * u + .02, .9, B, .015, 0x99937f);
    }
    for (const y of [6.1, 11.5]) e.bar(b, 0, e.len, y - .08, y + .08, 0, .12, PALE);
    for (const y of [2.6, 4.35, 7.9, 9.7, 13.3, 15.1]) e.quad(d, 0, e.len, y - .015, y + .015, .015, 0x99937f);
    e.quad(b, 0, e.len, -.1, .9, .2, STONED);
  });
  parapet(b, grow(BLOCK, .2), B, 1, .5, PALE, 0x92938f);
  // Block frame: u across (east), v along (south), from the north-west corner.
  const [A, NW, SW] = BLOCK, len = Math.hypot(SW[0] - NW[0], SW[1] - NW[1]), wid = Math.hypot(A[0] - NW[0], A[1] - NW[1]);
  const q = (u, v) => [NW[0] + (A[0] - NW[0]) * u / wid + (SW[0] - NW[0]) * v / len, NW[1] + (A[1] - NW[1]) * u / wid + (SW[1] - NW[1]) * v / len];
  const rect = (u0, u1, v0, v1) => [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)];
  // Auditorium roof, stage tower of the large hall, and the small hall behind.
  const vol = (r, y, hex) => { ringWall(b, r, B, y, hex); parapet(b, r, y, .6, .4, PALE, 0x92938f); walls(r, e => { const m = Math.round(e.len / 3); for (let i = 1; i < m; i++) e.quad(d, e.len * i / m - .03, e.len * i / m + .03, B + .2, y, .02, 0x99937f); }); };
  vol(rect(11, 41, 40, 60), 28.5, STONE); vol(rect(9, 43, 60, 92), 21.5, 0xb6b0a3); vol(rect(15, 37, 14, 31), 22, 0xb6b0a3);
  for (const [u, v] of [[20, 104], [30, 104], [20, 112], [30, 112]]) { const [x, z] = q(u, v); addBox(b, x - 2, x + 2, B, B + 2.2, z - 1.6, z + 1.6, 0x9a9d9b); addBox(d, x - 1.6, x + 1.6, B + 2.2, B + 2.5, z - 1.2, z + 1.2, DARK); }
  // Loading dock and stage doors on the west side.
  const west = edge(NW, SW, edge(NW, SW, 1).p(1, 0, 1)[0] < edge(NW, SW, 1).p(1, 0, 0)[0] ? 1 : -1);
  for (let i = 0; i < 3; i++) { west.bar(b, 44 + i * 6, 48.6 + i * 6, .1, 4.4, 0, .22, 0x767a7b); for (let k = 1; k < 9; k++) west.quad(d, 44.1 + i * 6, 48.5 + i * 6, .1 + k * .47, .13 + k * .47, .235, 0x5d6162); }
  west.bar(b, 42.5, 63.5, 4.7, 5, 0, 3, PALE);

  // Glazed link hall between the two buildings, tucked under the lens wall.
  const link = [[-42, -24], [-20, -24], [-22, 28], [-47.5, 28]].map(([x, z]) => [x - OX, z]);
  walls(link, (e, i) => { if (i % 2) return; const m = Math.round(e.len / 2.4); e.quad(b, 0, e.len, .2, 11, 0, PANE, GLASS); for (let k = 0; k <= m; k++) e.bar(b, e.len * k / m - .06, e.len * k / m + .06, .2, 11, 0, .22, PALE); for (const y of [3.2, 6.8]) e.bar(b, 0, e.len, y - .1, y + .1, 0, .15, PALE); e.quad(b, e.len * .3, e.len * .7, .3, 3.1, .03, 0x5b727a, GLOW); });
  ringWall(b, grow(link, .4), 11, 11.7, PALE); slab(b, grow(link, .4), 11.7, 0x9b9f9d); slab(b, grow(link, .4), 11, PALE, { down: true }); prism(b, link, -4, .2, STONED, { top: PAVE });

  // East entrance: broad steps, canopy on slim posts, dark door frames.
  const ex = 17 - OX, ez = -7;
  for (let i = 0; i < 3; i++) addBox(b, ex - 5, ex + 1.6 + (2 - i) * .5, -3, .02 + i * .12, ez - 9 - (2 - i) * .4, ez + 9 + (2 - i) * .4, i % 2 ? PAVE : 0xb8b3a8);
  addBox(b, ex - 4, ex + 4.2, 4.3, 4.72, ez - 8, ez + 8, PALE, 0, { bottom: true }); b.pushQuad(GLOW, [ex - 1.6, 4.28, ez - 7], [ex - 1.6, 4.28, ez + 7], [ex + 3.4, 4.28, ez + 7], [ex + 3.4, 4.28, ez - 7], 0xe6d3ae, [0, -1, 0]);
  // Door frames behind the canopy.
  const door = edge([ex - 2.35, ez - 5], [ex - 2.1, ez + 5], edge([ex - 2.35, ez - 5], [ex - 2.1, ez + 5], 1).p(5, 0, 1)[0] > ex - 2.2 ? 1 : -1);
  for (let i = 0; i <= 5; i++) door.bar(b, i * 2 - .08, i * 2 + .08, .35, 3, 0, .2, DARK);
  door.bar(b, -.1, 10.1, 2.9, 3.15, 0, .25, DARK); for (let i = 0; i < 5; i++) { door.quad(d, i * 2 + .98, i * 2 + 1.02, .35, 2.9, .1, DARK); door.quad(d, i * 2 + .8, i * 2 + .86, 1, 1.9, .16, PALE); door.quad(d, i * 2 + 1.14, i * 2 + 1.2, 1, 1.9, .16, PALE); }
  for (const z of [-7, -2.4, 2.4, 7]) tube(b, [[ex + 3.4, -1, ez + z], [ex + 3.4, 4.3, ez + z]], .12, DARK, { sides: 6 });
  rewind(L); L.ring = ring; L.link = link; return L;
}
