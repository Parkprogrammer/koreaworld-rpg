// Tomb of the queen of King Suro, Gimhae. Published (encykorea.aks.ac.kr E0031327; wiki page
// at dh.aks.ac.kr): plain round turf mound about 16 m across and 5 m high, no stones at its
// foot, low square wall around it, front terrace of long dressed stones, spirit table and
// 1647 stele, Pasa stone pagoda in a pavilion beside the Sungbojae hall, red spike gate, south
// gate. Places and sizes of mound, pavilion, hall and gate: OpenStreetMap (ODbL). Estimated:
// wall square, terrace, steps, gate choice, all heights, joinery and colours.
import { addBox, addBlob, surface, ribbon, tube } from '../leveled-kit.mjs';
import { kit, place, block, shades, terrain, turf, tileRoof } from './parts.mjs';

// Ground every 10 m from x -30, z -30 (terrain model); origin is the mound centre.
const G = [[45.6,47,47.9,48.3,48.4,47.9,46.5],[44.3,45.7,46.4,46.4,46.4,46.1,45.2],[42.5,44,44.8,44.9,44.7,44.1,43.5],[40.5,41.8,42.8,43.3,42.7,41.9,41.4],[38.5,39.3,40.1,40.6,40.1,39.5,39.5],[36.5,37.3,37.8,38,37.7,37.5,37.6],[34.8,35.4,35.7,35.6,35.6,35.6,35.6],[33.4,33.7,33.7,33.7,33.7,33.7,33.7],[32.2,32.3,32.1,32.1,32.1,32.1,32.1],[30.9,30.9,30.9,30.9,30.9,30.9,30.9],[29.6,29.5,29.6,29.6,29.6,29.6,29.6],[28.7,28.6,28.7,28.7,28.7,28.6,28.7],[28,28,28,28,28,28,28.1],[27.4,27,26.8,26.8,26.8,27,27.4]];
export const DEM = 42.4, RY = -.09;
export const ground = terrain(G, -30, -30, 10, DEM);
const RED = 0x8c3b2c, GREEN = 0x4c6e5e, TIM = 0x7a5a42;

export function build() {
  const L = kit({ matte: { rough: .93, metal: 0 }, seed: 48 }), { b, d } = L, S = shades(1647), q = S.r;
  const c = Math.cos(RY), s = Math.sin(RY), g = (x, z) => ground(x * c + z * s, -x * s + z * c); // same turned frame as below
  place(L, { ry: RY }, L => {
    // Terrace: level turf court behind a wall of long stones on the south side.
    const T = 11.4, N = -11.8, Q = 13.2, Y = .7;
    addBox(b, -T + .1, T - .1, -4.6, Y, N, Q - .1, 0x6f7a51, 0, { top: false });
    surface(b, (u, v) => { const x = -T + 2 * T * u, z = Q - .4 + (N - Q + .4) * v; return [x, Math.max(Y, g(x, z) + .14), z]; }, 10, 12, turf(0x6f7a51, 0x7b865f));
    // Mound with a soft crown.
    surface(b, (u, v) => { const a = -u * Math.PI * 2, k = 1 - v, r = 8.05 * k; return [Math.cos(a) * r, Y - .05 + 5 * Math.pow(Math.max(0, 1 - Math.pow(k, 2.25)), .82), Math.sin(a) * r]; }, 44, 11, turf(0x63744a, 0x78855a));
    // Long dressed stones, two courses that step back, broken by the stair.
    for (const [x0, x1] of [[-T, -1.9], [1.9, T]]) for (let r = 0; r < 6; r++) { const n = 5, o = r % 2 * .8; for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, a = Math.max(x0, x0 + i * w - (i ? o : 0)), e = i === n - 1 ? x1 : x0 + (i + 1) * w - o; addBox(b, a + .012, e - .012, Y - (r + 1) * .56 + .012, Y - r * .56, Q - .5, Q + r * .07, S.stone()); } }
    addBox(b, -T, T, -5, Y - 3.36, Q - .4, Q + .24, 0x857f73);
    // Stair with cheek stones down to the lawn.
    const n = 17, f = g(0, 19.5) - .05, rise = (Y - f) / n, run = .4;
    for (let i = 0; i < n; i++) addBox(b, -1.45, 1.45, i === n - 1 ? f - 1 : Y - (i + 2) * rise, Y - i * rise - rise * .5, Q + i * run - .3, Q + (i + 1) * run, S.stone());
    for (const k of [-1, 1]) { const x0 = k * 1.45, x1 = k * 1.9, z0 = Q - .5, z1 = Q + n * run + .1, P = (x, z, o) => [x, (z < Q ? Y : Y - (z - Q) / (n * run) * (Y - f)) + .16 + o, z], col = S.stone();
      for (const [a, e] of [[z0, Q], [Q, z1]]) { b.pushQuad(0, P(x0, a, 0), P(x0, e, 0), P(x1, e, 0), P(x1, a, 0), col, [0, 1, 0]); for (const x of [x0, x1]) b.pushQuad(0, P(x, a, 0), P(x, e, 0), P(x, e, -1.6), P(x, a, -1.6), col, [x === x1 ? k : -k, 0, 0]); }
      b.pushQuad(0, P(x0, z1, 0), P(x1, z1, 0), P(x1, z1, -1.6), P(x0, z1, -1.6), col, [0, 0, 1]); }
    // Low field stone wall with a tiled top on three sides, along the slope behind.
    const wall = (p, r) => { const l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.round(l / 2.9), along = Math.abs(r[0] - p[0]) > .1;
      for (let i = 0; i < n; i++) { const A = [0, 1].map(k => [p[0] + (r[0] - p[0]) * (i + k) / n, p[1] + (r[1] - p[1]) * (i + k) / n]), h = Math.max(Y, g((A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2)) + 1.05, x0 = Math.min(A[0][0], A[1][0]), x1 = Math.max(A[0][0], A[1][0]), z0 = Math.min(A[0][1], A[1][1]), z1 = Math.max(A[0][1], A[1][1]), t = .24;
        const [X0, X1, Z0, Z1] = along ? [x0, x1, z0 - t, z0 + t] : [x0 - t, x0 + t, z0, z1]; addBox(b, X0, X1, -3.5, h, Z0, Z1, 0x958b78);
        // face stones up close
        for (let k = 0; k < 11; k++) for (const side of [-1, 1]) { const u = q() * .9 + .05, y = h - .12 - q() * .95, w = .14 + q() * .14, e = .09 + q() * .06, o = t + .02, col = S.stone(), m = along ? [x0 + (x1 - x0) * u, z0 + side * o] : [x0 + side * o, z0 + (z1 - z0) * u], W = (a, v) => along ? [m[0] + a, y + v, m[1]] : [m[0], y + v, m[1] + a]; d.pushQuad(0, W(-w, -e * .7), W(w * .9, -e), W(w, e * .8), W(-w * .8, e), col, along ? [0, 0, side] : [side, 0, 0]); }
        const e = .42, V = (a, o, y) => along ? [a, y, z0 + o] : [x0 + o, y, a], [a0, a1] = along ? [x0, x1] : [z0, z1];
        for (const k of [-1, 1]) { b.pushQuad(0, V(a0, k * e, h), V(a1, k * e, h), V(a1, 0, h + .26), V(a0, 0, h + .26), 0x4d5156, along ? [0, 1, k] : [k, 1, 0]); b.pushQuad(0, V(a0, k * e, h - .09), V(a1, k * e, h - .09), V(a1, k * e, h), V(a0, k * e, h), 0x5f6367, along ? [0, 0, k] : [k, 0, 0]); b.pushQuad(0, V(a0, k * e, h - .09), V(a1, k * e, h - .09), V(a1, 0, h - .09), V(a0, 0, h - .09), 0x55534e, [0, -1, 0]); }
        for (const a of [a0, a1]) { const k = a === a0 ? -1 : 1; b.pushTri(0, V(a, -e, h), V(a, e, h), V(a, 0, h + .26), 0x55595d, along ? [k, 0, 0] : [0, 0, k]); }
        const top = along ? [a0, a1, h + .2, h + .36, z0 - .08, z0 + .08] : [x0 - .08, x0 + .08, h + .2, h + .36, a0, a1]; addBox(b, ...top, 0x3e4247); } };
    wall([-T, N], [T, N]); wall([-T, N], [-T, Q - .6]); wall([T, N], [T, Q - .6]);
    // Spirit table, incense stone, stele with capped roof stone.
    block(b, 0, Y - .1, 9.5, 2.4, .2, 1.5, S.stone()); for (const k of [-1, 1]) block(b, k * .75, Y + .1, 9.5, .4, .32, 1, S.stone()); block(b, 0, Y + .42, 9.5, 2.2, .26, 1.3, S.stone(), { bottom: true }); block(b, 0, Y, 10.8, .6, .5, .5, S.stone());
    const sx = 0, sz = 8.35; block(b, sx, Y - .1, sz, 1.35, .55, .7, S.stone()); block(b, sx, Y + .45, sz, .72, 1.62, .24, 0x8a857a);
    addBlob(b, { x: sx, y: Y + 2.07, z: sz, rx: .36, ry: .16, rz: .12, hex: 0x8a857a, jit: 0, sub: 1, flattenBottom: 1 });
    for (let e = -1; e <= 1; e++) for (let k = 0; k < 8; k++) { const x = sx + e * .2, y = Y + .6 + k * .17; d.pushQuad(0, [x - .055, y, sz + .126], [x + .055, y, sz + .126], [x + .055, y + .12, sz + .126], [x - .055, y + .12, sz + .126], 0x615d55, [0, 0, 1]); }
    // Paved path down the lawn to the south gate.
    for (let i = 0; i < 46; i++) { const z = 20.9 + i * 1.52, x = z < 24 ? 0 : z < 46 ? -(z - 24) * .382 : z < 72 ? -8.4 : -8.4 - (z - 72) * .32, y = g(x, z); if (z < 90) addBox(b, x - 1, x + 1, y - 1, y + .06, z - .7, z + .7, S.vary(0xb0a998, .03)); }
    // Red spike gate on the path.
    const hz = 66, hy = g(-8.4, hz); for (const k of [-1, 1]) { const x = -8.4 + k * 2.1; tube(b, [[x, hy - .3, hz], [x, hy + 5.6, hz]], .16, RED, { sides: 8 }); block(b, x, hy - .8, hz, .7, 1.1, .7, S.stone()); }
    for (const y of [4.5, 5.1]) block(b, -8.4, hy + y, hz, 5, .16, .16, RED, { bottom: true });
    for (let i = 0; i < 11; i++) ribbon(b, [[-10.2 + i * .36, hy + 4.4, hz], [-10.2 + i * .36, hy + 6 + (i === 5 ? .4 : 0), hz]], .07, RED, { across: [1, 0, 0] });
    for (const k of [-1, 1]) ribbon(b, [[-8.4 + k * .3, hy + 5.2, hz + .04], [-8.4 - k * .3, hy + 6, hz + .04]], .07, RED, { across: [1, 0, 0] });
  });
  // Pavilion over the Pasa pagoda: red posts, open rails, hip and gable roof.
  place(L, { x: -3.3, z: 44.6, y: ground(-3.3, 44.6), ry: RY }, L => {
    const { b, d } = L, h = 3.1; addBox(b, -2.7, 2.7, -2.5, .42, -2.7, 2.7, 0x9d9688); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { block(d, -2.25 + i * .9, .02, k * 2.71, .86, .37, .03, S.stone()); block(d, k * 2.71, .02, -2.25 + i * .9, .03, .37, .86, S.stone()); }
    block(b, 0, -.6, 2.95, 1.5, .8, .55, S.stone());
    for (const x of [-1.85, 1.85]) for (const z of [-1.85, 1.85]) { tube(b, [[x, .55, z], [x, h, z]], .15, RED, { sides: 8 }); block(b, x, .4, z, .5, .17, .5, S.stone()); }
    for (const y of [2.72, 2.95]) for (const k of [-1, 1]) { block(b, 0, y, k * 1.85, 3.9, .19, .16, y > 2.8 ? RED : GREEN, { bottom: true }); block(b, k * 1.85, y, 0, .16, .19, 3.9, y > 2.8 ? RED : GREEN, { bottom: true }); }
    for (const [x0, z0, x1, z1] of [[-1.85, -1.85, 1.85, -1.85], [-1.85, -1.85, -1.85, 1.85], [1.85, -1.85, 1.85, 1.85], [-1.85, 1.85, -.7, 1.85], [.7, 1.85, 1.85, 1.85]]) { for (const y of [.75, 1.35]) ribbon(b, [[x0, y, z0], [x1, y, z1]], .1, RED); const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .24); for (let i = 0; i <= n; i++) ribbon(d, [[x0 + (x1 - x0) * i / n, .45, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, 1.38, z0 + (z1 - z0) * i / n]], .05, RED, { across: [x1 !== x0 ? 1 : 0, 0, z1 !== z0 ? 1 : 0] }); }
    // Weathered reddish stones of the pagoda, six uneven tiers.
    block(b, 0, .42, 0, 1.2, .25, 1.2, S.stone());
    let y = .67; [[.92, .24], [.78, .2], [.88, .16], [.66, .22], [.74, .15], [.5, .2], [.56, .13], [.34, .18]].forEach(([w, e], i) => { const R = .5 * w; const col = S.vary(i % 2 ? 0x8f7467 : 0x9b8274, .06), P = (a, k, t) => [Math.cos(a + i * .3) * R * (k + .09 * Math.sin(a * 3 + i)) * 1.15, y + t, Math.sin(a + i * .3) * R * (k + .08 * Math.cos(a * 2 + i))]; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283, z = (j + 1) / 7 * 6.283; b.pushQuad(0, P(a, 1, 0), P(z, 1, 0), P(z, .9, e), P(a, .9, e), col, [Math.cos((a + z) / 2 + i * .3), .1, Math.sin((a + z) / 2 + i * .3)]); b.pushTri(0, P(a, .9, e), P(z, .9, e), [0, y + e, 0], col, [0, 1, 0]); } y += e; });
    tileRoof(L, { X: 3.4, Z: 3.35, y: h + .3, h: 2, g: .55, wx: 1.85, wz: 1.85, lift: .42 });
  });
  // Halls: plaster walls, timber posts, paper lattice doors.
  const hall = (L, w, dz, h, o = {}) => { const { b, d } = L, X = w / 2, Z = dz / 2, bays = o.bays ?? 3;
    addBox(b, -X - .8, X + .8, -3, .4, -Z - .8, Z + .8, 0x9d9688); block(b, 0, -.5, Z + 1.05, 2.2, .7, .5, S.stone());
    addBox(b, -X, X, .4, h, -Z, Z, 0xd0c8b6, 0, { top: false }); addBox(b, -X - .02, X + .02, .4, .75, -Z - .02, Z + .02, 0x8b8373, 0, { top: false });
    for (let i = 0; i <= bays; i++) for (const k of [-1, 1]) { const x = -X + w * i / bays; block(b, x, .4, k * Z, .26, h - .4, .3, o.wood ?? TIM); }
    for (const k of [-1, 1]) { for (const y of [h - .28, 1.9]) block(b, 0, y, k * (Z + .04), w, .2, .12, o.wood ?? TIM); block(b, k * (X + .03), h - .28, 0, .12, .2, dz, o.wood ?? TIM); block(b, k * (X + .03), 1.6, 0, .1, .15, dz, o.wood ?? TIM); }
    for (let i = 0; i < bays; i++) { const x0 = -X + w * i / bays + .2, x1 = -X + w * (i + 1) / bays - .2, z = Z + .03; if (o.gate) { for (const zz of [Z + .03, -Z - .03]) { const k = Math.sign(zz); b.pushQuad(0, [x0, .45, zz], [x1, .45, zz], [x1, 2.35, zz], [x0, 2.35, zz], i === 1 ? 0x39322b : RED, [0, 0, k]); for (let j = 1; j < 5; j++) if (i !== 1) ribbon(d, [[x0 + (x1 - x0) * j / 5, .5, zz + k * .01], [x0 + (x1 - x0) * j / 5, 2.3, zz + k * .01]], .03, 0x5c2a21, { across: [1, 0, 0] }); } continue; }
      b.pushQuad(0, [x0, .62, z], [x1, .62, z], [x1, 1.9, z], [x0, 1.9, z], 0xd9cfb6, [0, 0, 1]);
      for (let j = 0; j <= 8; j++) ribbon(j % 4 ? d : b, [[x0 + (x1 - x0) * j / 8, .62, z + .015], [x0 + (x1 - x0) * j / 8, 1.9, z + .015]], j % 4 ? .025 : .07, TIM, { across: [1, 0, 0] }); for (const y of [.66, .95, 1.25, 1.55, 1.86]) ribbon(y === .66 || y > 1.8 ? b : d, [[x0, y, z + .015], [x1, y, z + .015]], .05, TIM); }
    tileRoof(L, { X: X + 1.15, Z: Z + 1.25, y: h + .2, h: o.rise ?? 1.9, wx: X, wz: Z, g: o.g ?? .45, lift: .3, gap: .42 }); };
  place(L, { x: 11.35, z: 58.6, y: ground(11.35, 58.6), ry: -.14 }, L => hall(L, 11, 4.6, 3.1));
  place(L, { x: -23.4, z: 95.5, y: ground(-23.4, 95.5), ry: -.134 }, L => hall(L, 8.2, 2.8, 3.3, { gate: true, wood: RED, g: 0, rise: 1.7 }));
  return L;
}
