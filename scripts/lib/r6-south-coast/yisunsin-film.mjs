// Yi Sun-sin film museum at Gwaneumpo, Namhae: a dome theatre with 138 seats in the park where the admiral fell in 1598.
// Facts: address, coordinate, domed theatre whose screen covers walls and ceiling, exhibition on the second floor:
//   https://info.koreacharts.com/tour/2606761/contents.html
// Plan: OpenStreetMap footprint (ODbL), 62 m by 28 m with blunt ends and bulging sides like a turtle ship, and an east wing.
// Estimated: the turtle ship reading of that outline, roof curve and heights (the map gives 12.5 m), plates and spikes, port shaped windows, materials, entrance details.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, surface, edge, slab, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, rail, glazing, steps } from './parts.mjs';

const SHELL = 0x66706c, WOOD = 0x8f7257, STONE = 0xb0a99b, FRAME = 0x3c4346;

export function filmMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 }, emissive: [1, .84, .58], seed: 1598 }), { b, d } = L;
  place(L, { ry: -.06 }, () => {
    const HL = 31, F = 1.1, E = 5.4, W = z => 13.7 - 4.3 * Math.pow(Math.abs(z) / HL, 2.1), C = z => 13 - 3.9 * Math.pow(Math.abs(z) / HL, 2.4), sh = u => Math.pow(1 - Math.pow(Math.abs(u), 2.3), .62);
    const top = (u, z, o = 0) => { const w = W(z) + 1.1, y = E + .2 + (C(z) - E - .2) * sh(u); return [u * (w + o), y + o * sh(u), z]; };
    // Shell in two tones of plates, smooth across.
    const nz = 20, nu = 14; surface(b, (u, v) => top(-1 + 2 * u, -HL - .9 + v * (2 * HL + 1.8)), nu, nz, (u, v) => tone(SHELL, 1 + .05 * Math.sin(v * 62)));
    // Hexagon plates of the shell and rows of iron spikes.
    const pu = 11, pz = 15, U = i => -.93 + 1.86 * i / pu, Z = j => -HL + .6 + (2 * HL - 1.2) * j / pz, P = (i, j, o = .13) => top(Math.max(-.97, Math.min(.97, U(i))), Math.max(-HL, Math.min(HL, Z(j))), o);
    for (let j = 0; j < pz; j++) for (let i = 0; i <= pu; i++) { // zigzag seams
      const s = (i + j) % 2 ? .17 : -.17, a = P(i + s, j), c = P(i - s, j + 1); ribbon(d, [a, c], .13, tone(SHELL, .62), { across: [1, .2, 0] }); if ((i + j) % 2 && i < pu) ribbon(d, [P(i + .17, j), P(i + 1 - .17, j)], .13, tone(SHELL, .62), { across: [0, 0, 1] }); }
    for (let j = 0; j < pz; j++) for (let i = 0; i < pu; i++) if ((i + j) % 2 === 0 && i !== 5) { const p = P(i + .5, j + .5, 0), q = P(i + .5, j + .5, .75), r = .2, z = p[2]; for (const [g, h] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) b.pushTri(0, [p[0] + g[0] * r, p[1] - .05, z + g[1] * r], [p[0] + h[0] * r, p[1] - .05, z + h[1] * r], q, 0x434b49); }
    // Raised spine from bow to stern.
    for (let j = 0; j < 14; j++) { const z0 = -HL - .8 + j * (2 * HL + 1.6) / 14, z1 = z0 + (2 * HL + 1.6) / 14, y0 = C(z0) + .02, y1 = C(z1) + .02; for (const s of [-1, 1]) { b.pushQuad(0, [s * .8, y0 - .1, z0], [s * .8, y1 - .1, z1], [s * .5, y1 + .38, z1], [s * .5, y0 + .38, z0], tone(SHELL, .8), [s, .4, 0]); } b.pushQuad(0, [-.5, y0 + .38, z0], [.5, y0 + .38, z0], [.5, y1 + .38, z1], [-.5, y1 + .38, z1], tone(SHELL, 1.08), [0, 1, 0]); }
    // Eave rim, hull walls with planks and port windows, base of stone.
    const N = 16, ring = o => { const r = []; for (let i = 0; i <= N; i++) { const z = -HL + 2 * HL * i / N; r.push([W(z) + o, z]); } for (let i = N; i >= 0; i--) { const z = -HL + 2 * HL * i / N; r.push([-W(z) - o, z]); } return r; };
    const hull = ring(0), rim = ring(1.1), foot = ring(.35), n = hull.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = edge(hull[i], hull[j], 1), end = i === N || i === n - 1; if (e.len < .1) continue;
      b.pushQuad(0, [hull[i][0], E, hull[i][1]], [hull[j][0], E, hull[j][1]], [rim[j][0], E + .2, rim[j][1]], [rim[i][0], E + .2, rim[i][1]], 0x7d6852, [0, -1, 0]);
      b.pushQuad(0, [rim[i][0], E - .1, rim[i][1]], [rim[j][0], E - .1, rim[j][1]], [rim[j][0], E + .34, rim[j][1]], [rim[i][0], E + .34, rim[i][1]], tone(SHELL, .72), [e.dz, 0, -e.dx]);
      const g = edge(foot[i], foot[j], 1); g.quad(b, 0, g.len, -5, F, 0, STONE); b.pushQuad(0, [foot[i][0], F, foot[i][1]], [foot[j][0], F, foot[j][1]], [hull[j][0], F, hull[j][1]], [hull[i][0], F, hull[i][1]], tone(STONE, 1.08), [0, 1, 0]);
      for (const y of [-.6, 0, .55]) g.quad(d, 0, g.len, y, y + .04, .012, tone(STONE, .68));
      if (end) continue;
      e.quad(b, 0, e.len, F, E + .05, 0, WOOD); for (let y = F + .55; y < E - .1; y += .55) e.quad(d, 0, e.len, y, y + .05, .012, tone(WOOD, .66));
      const east = i < N, mid = i === 7 || i === 8; if (east && mid) continue; // the wing joins here
      const m = e.len / 2, lit = i % 3 === 0; e.bar(b, m - .75, m + .75, F + 1.35, F + 2.85, 0, .14, 0x5e4937); e.quad(b, m - .6, m + .6, F + 1.5, F + 2.7, .15, lit ? 0xe9d4a4 : 0x3f5058, lit ? GLOW : 1); e.bar(d, m - .03, m + .03, F + 1.5, F + 2.7, .15, .2, 0x5e4937);
      e.bar(b, m - .75, m + .75, F + 2.95, F + 3.05, .02, .8, 0x6d5642); e.bar(b, -.09, .09, F, E, 0, .16, 0x6d5642); // port lid above, frame between bays
    }
    slab(b, hull, E + .02, 0x7d6852, { down: true });
    // Blunt ends: tall glazing under the curve of the shell.
    for (const s of [-1, 1]) { const w = W(HL), z = s * HL, k = 8; for (let i = 0; i < k; i++) { const u0 = -1 + 2 * i / k, u1 = u0 + 2 / k, y = u => top(u * w / (w + 1.1), z)[1] - .05; b.pushQuad(1, [u0 * w, F + .9, z], [u1 * w, F + .9, z], [u1 * w, y(u1), z], [u0 * w, y(u0), z], i % 3 === 1 ? 0x5d727b : 0x54676f, [0, 0, s]); addStrut(b, [u0 * w, F, z + s * .06], [u0 * w, y(u0), z + s * .06], .09, FRAME); }
      addBox(b, -w, w, F, F + .95, z - .12, z + .12, WOOD); for (const y of [3.4, 5.4, 7.2]) { const h = Math.min(1, Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (y - E - .2) / (C(HL) - E - .2)), 1 / .62)), 1 / 2.3)) * w; ribbon(b, [[-h, y, z + s * .08], [h, y, z + s * .08]], .1, FRAME); }
      const f = Array.from({ length: 13 }, (_, i) => top(-1 + i / 6, s * (HL + .9))); for (let i = 0; i < 12; i++) { b.pushQuad(0, f[i], f[i + 1], [f[i + 1][0] * .97, f[i + 1][1] - .45, f[i + 1][2]], [f[i][0] * .97, f[i][1] - .45, f[i][2]], tone(SHELL, .7), [0, 0, s]); const g = p => [p[0] * .97, p[1] - .45, p[2]], h = p => [p[0] * .9, p[1] - .5, z]; b.pushQuad(0, g(f[i]), g(f[i + 1]), h(f[i + 1]), h(f[i]), 0x7d6852, [0, -1, 0]); } }
    // East wing: covered way to the glazed entrance.
    const x0 = 13.2, x1 = 28.3, zw = 2.65; addBox(b, x0, x1, -5, F, -zw, zw, STONE); addBox(b, x0 - .4, x1 + 1, 4.35, 4.75, -zw - .6, zw + .6, tone(SHELL, 1.05), 0, { bottom: true }); addBox(b, x0 - .4, x1 + 1.05, 4.75, 4.85, -zw - .65, zw + .65, tone(SHELL, .75));
    for (const [k, e] of faces(x0, x1, -zw, zw).entries()) if (k !== 3) glazing(L, e, { s0: 0, s1: e.len, y0: F, y1: 4.35, n: k === 1 ? 4 : 7, o: -.05, glass: 0x5d727b, frame: FRAME, lit: k === 1 ? i => i === 1 || i === 2 : i => i % 3 === 1, rows: k === 1 ? [.7] : [.3, .7] });
    for (const z of [-1.05, 1.05]) addBox(d, x1 + .02, x1 + .1, F + .95, F + 1.35, z - .03, z + .03, 0xb9b2a0);
    steps(b, x1, x1 + 3.4, -zw - .5, zw + .5, .1, F, 1, STONE, 4); for (let i = 1; i < 6; i++) addBox(b, x1 + 3.4, x1 + 3.4 + i * .34, -2, F - i * .18, -zw - .5, zw + .5, tone(STONE, i % 2 ? .98 : 1.05));
    for (const s of [-1, 1]) { addBox(b, x1 + .7, x1 + .95, F, 4.4, s * (zw + .2) - .13, s * (zw + .2) + .13, WOOD); rail(b, [[x1 + .2, F, s * (zw + .4)], [x1 + 3.3, F, s * (zw + .4)]], { h: 1, gap: 1.5, hex: FRAME, bars: [.5, 1] }); }
    addBox(b, x1 + 1.02, x1 + 1.1, 4.42, 4.72, -1.7, 1.7, 0x39413f); // blank sign
  });
  return L;
}
