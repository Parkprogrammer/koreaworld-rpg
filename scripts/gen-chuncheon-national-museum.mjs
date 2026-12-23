// Chuncheon National Museum: a long stone building on a hillside, two storeys over a basement, with a round
// glass-roofed hall behind the glazed entrance. Origin on the plan centre, front +Z looks west over the forecourt.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 2002, emissive: [0.95, 0.88, 0.7], rough: 0.66 });
const ST = '#b9b1a2', ST2 = '#a79e8e', DARK = '#6f6a62', PALE = '#d5cfc2', METAL = '#8d9598', GLASS = '#476069', FRAME = '#c9cfd0';
const N0 = -53, N1 = -29, S0 = 5, S1 = 54, F = 14.2, R = -16.2, TOP = 12.6; // wings and depth
const CX = -12, CZ = -11.2, RR = 15.4; // round hall

/** Honed stone cladding: long courses with staggered joints and dark reveals between bands. */
function clad(p, q, y0, y1, { slots = [], course = 1.42, len = 4.2, base = -8 } = {}) {
  K.face(p, q, 0, w => {
    K.q([0, base, 0], [w, base, 0], [w, y0, 0], [0, y0, 0], DARK, 0.9);
    const rows = Math.round((y1 - y0) / course), rh = (y1 - y0) / rows, snap = v => y0 + Math.round((v - y0) / rh) * rh;
    const cut = [0, ...slots.flatMap(v => [v[0], v[1]]), w].sort((m, k) => m - k), back = (a, c, lo, hi) => { if (hi - lo > 0.05) K.q([a, lo, -0.03], [c, lo, -0.03], [c, hi, -0.03], [a, hi, -0.03], '#57524b'); };
    for (let i = 0; i + 1 < cut.length; i++) { const a = cut[i], c = cut[i + 1]; if (c - a < 0.01) continue; let y = y0; for (const v of slots.filter(v => v[0] < c - 0.01 && v[1] > a + 0.01).sort((m, k) => m[2] - k[2])) { back(a, c, y, snap(v[2])); y = snap(v[3]); } back(a, c, y, y1); }
    const jit = K.jitter; K.jitter = 0.085;
    for (let r = 0; r < rows; r++) {
      const a0 = y0 + r * rh + 0.03, a1 = y0 + (r + 1) * rh - 0.03, n = Math.max(1, Math.round(w / len)), cuts = [0]; for (let i = 0; i < n; i++) cuts.push(Math.min(w, (i + (r % 2 ? 0.5 : 1)) * w / n)); if (cuts.at(-1) < w) cuts.push(w);
      for (let i = 0; i + 1 < cuts.length; i++) {
        let a = cuts[i] + 0.02; const c = cuts[i + 1] - 0.02, my = (a0 + a1) / 2;
        for (const s of slots.filter(v => my > v[2] && my < v[3] && v[1] > a && v[0] < c).sort((m, k) => m[0] - k[0])) { if (s[0] > a) K.q([a, a0, 0.02], [s[0], a0, 0.02], [s[0], a1, 0.02], [a, a1, 0.02], r % 4 === 3 ? ST2 : ST); a = Math.max(a, s[1]); }
        if (c > a) K.q([a, a0, 0.02], [c, a0, 0.02], [c, a1, 0.02], [a, a1, 0.02], r % 4 === 3 ? ST2 : ST);
      }
    }
    K.jitter = jit;
    for (const [a, c, b, t] of slots) { const lo = y0 + Math.round((b - y0) / rh) * rh, hi = y0 + Math.round((t - y0) / rh) * rh, d = 0.55, m = Math.max(1, Math.round((c - a) / 1.7));
      for (let i = 0; i < m; i++) { const u = lerp(a, c, i / m), v = lerp(a, c, (i + 1) / m), g = [[u, lo, -d], [v, lo, -d], [v, hi, -d], [u, hi, -d]]; if (K.rng() < 0.35) K.glow(...g, '#c8b78f', 0.45 + K.rng() * 0.2); else K.q(...g, GLASS, 0.7 + K.rng() * 0.45); if (i) K.box(u - 0.04, u + 0.04, lo, hi, -d, -d + 0.14, FRAME, 'sew'); }
      K.q([a, lo, 0.02], [a, lo, -d], [a, hi, -d], [a, hi, 0.02], ST2, 0.6); K.q([c, lo, -d], [c, lo, 0.02], [c, hi, 0.02], [c, hi, -d], ST2, 0.6); K.q([a, hi, -d], [c, hi, -d], [c, hi, 0.02], [a, hi, 0.02], ST2, 0.45); K.q([a, lo, 0.1], [c, lo, 0.1], [c, lo, -d], [a, lo, -d], PALE, 0.95);
    }
  });
}
const cope = (x0, x1, z0, z1, y, hex = PALE) => { K.box(x0 - 0.18, x1 + 0.18, y, y + 0.28, z1 - 0.35, z1 + 0.18, hex, 'nstb'); K.box(x0 - 0.18, x1 + 0.18, y, y + 0.28, z0 - 0.18, z0 + 0.35, hex, 'nstb'); for (const [a, c] of [[x0 - 0.18, x0 + 0.35], [x1 - 0.35, x1 + 0.18]]) K.box(a, c, y, y + 0.28, z0 - 0.18, z1 + 0.18, hex, 'ewtb'); };

// north wing, its basement storey open to the falling ground
clad([N0, F], [N1, F], -4.6, TOP - 1.3, { slots: [[2, 9.5, -3.3, -0.4], [12, 14.2, -1.8, 9.5], [17.5, 22, 6.6, 9.4]], base: -9 });
clad([N0, R], [N0, F], -4.6, TOP - 1.3, { slots: [[4, 12, -3.3, -0.4], [15, 26, -3.3, -0.4], [20, 26.5, 6.6, 9.4]], base: -11 });
clad([N1, R], [N0, R], -3.2, TOP - 1.3, { slots: [[4, 10, 6.6, 9.4]] });
clad([N1, F], [N1, 6], 0, TOP - 1.3); cope(N0, N1, R, F, TOP - 1.3);
K.q([N0, TOP - 1.7, F], [N1, TOP - 1.7, F], [N1, TOP - 1.7, R], [N0, TOP - 1.7, R], '#7f8580');
// south wing, a taller gallery block stepping back from a low front terrace block
const SB = 17;
clad([S0, F], [SB, F], 0, 8.4, { slots: [[1.6, 10.4, 1.4, 5.6]] }); clad([SB, F - 2.6], [S1, F - 2.6], 0, TOP, { slots: [[4, 6, 1.4, 10.9], [22, 33.5, 8.4, 11]] });
clad([SB, F], [SB, F - 2.6], 0, 8.4); cope(S0, SB, F - 10, F, 8.4); K.q([S0, 8.1, F], [SB, 8.1, F], [SB, 8.1, 4], [S0, 8.1, 4], '#7f8580');
clad([S1, F - 2.6], [S1, R], 0, TOP, { slots: [[9, 11, 1.4, 10.9]] }); clad([S1, R], [S0, R], 0, TOP, { slots: [[8, 14, 7, 9.8], [30, 36, 7, 9.8]] });
clad([S0, 4], [S0, F], 0, 8.4); clad([S0, 4], [SB, 4], 8.1, TOP, { base: 8 }); clad([SB, 4], [SB, F - 2.6], 8.1, TOP, { base: 8 }); clad([S0, R], [S0, 4], 8.1, TOP, { base: 8 });
K.q([S0, TOP - 0.4, 4], [SB, TOP - 0.4, 4], [SB, TOP - 0.4, R], [S0, TOP - 0.4, R], '#777d79'); K.q([SB, TOP - 0.4, F - 2.6], [S1, TOP - 0.4, F - 2.6], [S1, TOP - 0.4, R], [SB, TOP - 0.4, R], '#7f8580');
K.box(S0 - 0.18, SB, TOP, TOP + 0.28, 3.65, 4.18, PALE, 'nstb'); K.box(SB - 0.18, S1 + 0.18, TOP, TOP + 0.28, F - 2.95, F - 2.42, PALE, 'nstb'); K.box(S0 - 0.18, S1 + 0.18, TOP, TOP + 0.28, R - 0.18, R + 0.35, PALE, 'nstb'); K.box(S1 - 0.35, S1 + 0.18, TOP, TOP + 0.28, R - 0.18, F - 2.42, PALE, 'ewtb'); K.box(S0 - 0.18, S0 + 0.35, TOP, TOP + 0.28, R, 4, PALE, 'ewtb');
// long skylight ridges over the galleries, like low folds of a hill
for (let i = 0; i < 4; i++) { const x = 21 + i * 8, a = [x, TOP - 0.4], z0 = R + 4, z1 = F - 7; K.q([x, a[1], z1], [x + 2.4, a[1] + 1.7, z1], [x + 2.4, a[1] + 1.7, z0], [x, a[1], z0], METAL); K.q([x + 2.4, a[1] + 1.7, z1], [x + 4.6, a[1], z1], [x + 4.6, a[1], z0], [x + 2.4, a[1] + 1.7, z0], '#5c7580'); for (const z of [z0, z1]) K.t([x, a[1], z], [x + 4.6, a[1], z], [x + 2.4, a[1] + 1.7, z], METAL, 0.8); }
for (const [x, z] of [[-46, 2], [-46, -8], [-37, -4]]) K.box(x, x + 3.4, TOP - 1.7, TOP - 0.2, z, z + 2.6, '#a9aeab');

// glazed entrance hall between the wings
const GZ = 9.6, GT = 9.4, gx0 = N1, gx1 = S0, gn = 17;
K.face([gx0, GZ], [gx1, GZ], 0, w => {
  K.q([0, -2, 0], [w, -2, 0], [w, 0.05, 0], [0, 0.05, 0], DARK);
  const cw = w / gn, ys = [0.05, 3.1, 5.2, 7.3, GT];
  for (let r = 0; r < 4; r++) for (let i = 0; i < gn; i++) { const g = [[i * cw, ys[r], 0], [(i + 1) * cw, ys[r], 0], [(i + 1) * cw, ys[r + 1], 0], [i * cw, ys[r + 1], 0]]; if (K.rng() < 0.5) K.glow(...g, '#cdbf9c', 0.38 + K.rng() * 0.25); else K.q(...g, GLASS, 0.75 + K.rng() * 0.4); }
  for (let i = 0; i <= gn; i++) K.box(i * cw - 0.05, i * cw + 0.05, 0.05, GT, 0, i % 2 ? 0.12 : 0.34, FRAME, 'sew'); for (const y of ys.slice(1)) K.box(0, w, y - 0.06, y + 0.06, 0, 0.18, FRAME, 'stb');
  for (const i of [7, 8, 9]) { K.box(i * cw + 0.12, i * cw + 0.2, 0.9, 1.9, 0.05, 0.16, '#e4e7e6', 'sew'); K.box((i + 1) * cw - 0.2, (i + 1) * cw - 0.12, 0.9, 1.9, 0.05, 0.16, '#e4e7e6', 'sew'); }
});
// thin sailing roof over the hall front on slender columns
const sail = u => GT + 0.5 + 1.5 * Math.sin(u * Math.PI) ** 1.3, SN = 14;
for (let i = 0; i < SN; i++) { const u = i / SN, v = (i + 1) / SN, a = lerp(gx0 + 0.1, gx1 - 0.1, u), c = lerp(gx0 + 0.1, gx1 - 0.1, v), y = sail(u), t = sail(v), z0 = -1, z1 = 15.6;
  K.q([a, y, z1], [c, t, z1], [c, t, z0], [a, y, z0], METAL, 1 + (i % 2) * 0.1); K.q([a, y - 0.42, z0], [c, t - 0.42, z0], [c, t - 0.42, z1], [a, y - 0.42, z1], '#d9d5ca', 0.72); K.q([a, y - 0.42, z1], [c, t - 0.42, z1], [c, t, z1], [a, y, z1], PALE);
  K.q([a, GT, GZ], [c, GT, GZ], [c, t - 0.42, GZ], [a, y - 0.42, GZ], GLASS, 0.9); }
for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, x = lerp(gx0, gx1, u); K.cyl(x, 14.2, -0.1, sail(u) - 0.4, 0.24, 0.24, 10, '#dadcd9', { cap: false }); K.cyl(x, 14.2, -0.1, 0.22, 0.42, 0.42, 8, '#8f8a80'); }
K.sign('국립춘천박물관', (gx0 + gx1) / 2, 7.6, 1.15, GZ + 0.42, '#f0eee6', { weight: 0.07, gap: 0.35, glow: true, k: 1 });

// round hall: curved stone wall outside, ring of clerestory glass, ribbed glass roof
const P = (i, n, r) => { const a = i / n * Math.PI * 2; return [CX + Math.cos(a) * r, CZ + Math.sin(a) * r]; }, RN = 30, DT = 13.4;
for (let i = 0; i < RN; i++) {
  const p = P(i, RN, RR), q = P(i + 1, RN, RR), mz = (p[1] + q[1]) / 2, mx = (p[0] + q[0]) / 2, out = mz < R + 0.5, wall = (y0, y1, hex, k) => K.q([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], hex, k);
  if (out) { wall(-3, 0, DARK); for (let r = 0; r < 7; r++) wall(r * 1.6 + 0.03, r * 1.6 + 1.57, r % 4 === 3 ? ST2 : ST); } else wall(8, 11.2, ST, 0.95);
  wall(11.2, 11.5, PALE, 1);
  const g = [[q[0], 11.5, q[1]], [p[0], 11.5, p[1]], [p[0], DT, p[1]], [q[0], DT, q[1]]]; i % 3 === 0 ? K.q(...g, GLASS) : K.glow(...g, '#d3c7a4', 0.42 + K.rng() * 0.15);
  const o = P(i, RN, RR + 0.9), v = P(i + 1, RN, RR + 0.9); K.q([v[0], DT, v[1]], [o[0], DT, o[1]], [o[0], DT + 0.45, o[1]], [v[0], DT + 0.45, v[1]], METAL); K.q([o[0], DT, o[1]], [v[0], DT, v[1]], [q[0], DT, q[1]], [p[0], DT, p[1]], '#c9c6bc', 0.6);
  K.beam([p[0], 11.5, p[1]], [p[0], DT, p[1]], 0.14, 0.14, FRAME);
  // glass roof in three rings with radial ribs
  const rad = [RR + 0.9, 10.6, 5.2, 0.9], hy = [DT + 0.45, DT + 2.1, DT + 3.3, DT + 3.9];
  for (let r = 0; r < 3; r++) { const a = P(i, RN, rad[r]), b = P(i + 1, RN, rad[r]), c = P(i + 1, RN, rad[r + 1]), d = P(i, RN, rad[r + 1]); if (r === 2 && i % 2) { continue; } const w = r === 2 ? P(i + 2, RN, rad[2]) : b, u = r === 2 ? P(i + 2, RN, rad[3]) : c; if (r === 0 || (i + r) % 4) K.q([w[0], hy[r], w[1]], [a[0], hy[r], a[1]], [d[0], hy[r + 1], d[1]], [u[0], hy[r + 1], u[1]], r ? '#7f9ca6' : '#8c999c', 0.92 + K.rng() * 0.16); else K.glow([w[0], hy[r], w[1]], [a[0], hy[r], a[1]], [d[0], hy[r + 1], d[1]], [u[0], hy[r + 1], u[1]], '#c3cdc6', 0.5);
    if (i % 2 === 0) K.beam([a[0], hy[r] + 0.06, a[1]], [d[0], hy[r + 1] + 0.06, d[1]], 0.14, 0.14, '#e0e3e2'); }
}
K.cyl(CX, CZ, DT + 3.8, DT + 4.5, 1.0, 0.7, 10, FRAME);
// flat links between the drum, wings and entrance roof
K.q([N1, 9.6, 2], [S0, 9.6, 2], [S0, 9.6, R], [N1, 9.6, R], '#777d79'); K.q([S0, -2, R], [CX + 13, -2, R], [CX + 13, 9.6, R], [S0, 9.6, R], ST2); K.q([CX - 13, -2, R], [N1, -2, R], [N1, 9.6, R], [CX - 13, 9.6, R], ST2);

// forecourt: paved terrace, broad flight down to the approach, walls following the slope
K.box(N1, SB, -2.5, 0, GZ, 24, '#b4ad9f', 't'); for (let i = 0; i < 6; i++) K.q([N1, 0.014, 16 + i * 1.5], [SB, 0.014, 16 + i * 1.5], [SB, 0.014, 15.8 + i * 1.5], [N1, 0.014, 15.8 + i * 1.5], '#8b857a');
for (let i = 0; i < 6; i++) K.q([-26 + i * 8, 0.018, 24], [-25.8 + i * 8, 0.018, 24], [-25.8 + i * 8, 0.018, F], [-26 + i * 8, 0.018, F], '#8b857a');
K.steps(-22, 2, -1.9, 0, 24, 29, '#c2bcaf', { cheek: 0.6, skirt: 3 });
K.face([N1, 24], [-22.6, 24], 0, w => K.masonry(w, 5, { base: -5, course: 0.9, len: 1.8, hex: ST2 })); K.face([2.6, 24], [SB, 24], 0, w => K.masonry(w, 4, { base: -4, course: 0.9, len: 1.8, hex: ST2 })); K.face([N1, F], [N1, 24], 0, w => K.masonry(w, 5.6, { base: -5.6, course: 0.95, len: 1.9, hex: ST2 }));
K.rail([[N1 + 0.2, 0, F], [N1 + 0.2, 0, 23.8], [-22.8, 0, 23.8]], 1.05, FRAME, { step: 2.2, bars: 3 }); K.rail([[2.8, 0, 23.8], [SB - 0.2, 0, 23.8]], 1.05, FRAME, { step: 2.2, bars: 3 });
// free-standing name wall, stone lanterns and pines
K.box(5, 14.5, -0.3, 2.0, 21, 21.6, PALE); K.sign('국립춘천박물관', 9.75, 0.7, 0.8, 21.615, '#3a3733', { weight: 0.08, gap: 0.32 });
for (const [x, z] of [[-24.5, 21], [-1, 21]]) { K.box(x - 0.55, x + 0.55, -0.2, 0.4, z - 0.55, z + 0.55, ST2); K.cyl(x, z, 0.4, 1.7, 0.22, 0.19, 8, PALE); K.box(x - 0.42, x + 0.42, 1.7, 1.95, z - 0.42, z + 0.42, PALE, 'nsewtb'); K.box(x - 0.26, x + 0.26, 1.95, 2.5, z - 0.26, z + 0.26, ST); K.cyl(x, z, 2.5, 3.0, 0.62, 0.12, 8, ST2, { under: true }); }
for (const [x, z, h, y] of [[20, 17, 7, 0], [27, 15.5, 8.2, 0.6], [35, 17, 6.8, 0.9], [44, 16, 7.8, 1.2]]) { K.box(x - 1.2, x + 1.2, -2, y + 0.35, z - 1.2, z + 1.2, ST2); K.tree(x, y + 0.2, z, h, 2.2, { pine: true, hex: '#3e5a38' }); }
await K.save('chuncheon-national-museum');
