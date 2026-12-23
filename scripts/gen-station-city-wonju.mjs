// Wonju station of 2021. Plan from the mapped outline, front +Z (south, toward the plaza).
// The published idea is Chiaksan's overlapping peaks with ginkgo branches and tree rings; the way it is drawn here is estimated.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 2021, emissive: [0.66, 0.58, 0.42], rough: 0.5 });
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f));
const ROOF = '#c3c8ca', SOFFIT = '#bd9670', STONE = '#b7b0a3', STONE_D = '#8d877c', FRAME = '#3d454b', GLASS = ['#3b5563', '#456271', '#334b58', '#4f6b78'], WARM = '#c7b58c', BRANCH = '#d9d3c4', METAL = '#8f999e';
const lerp = P => x => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (x - a) / (c - a); } return P.at(-1)[1]; };
const L1 = [[-41, 9.6], [-30, 12.2], [-17, 10.4], [-4.4, 14.2], [9, 11.2], [24, 13.2], [43, 9.3]], L2 = [[-40, 11], [-24, 14.8], [-10, 13.4], [3, 17.3], [18, 13.9], [32, 15.4], [42, 10.8]], L3 = [[-38, 10], [-20, 13], [-2, 15.2], [14, 12.6], [28, 14], [41, 9.9]];
const h1 = lerp(L1), h2 = lerp(L2), h3 = lerp(L3), front = x => x < -4.4 ? 10.9 + (x + 37.5) / 33.1 * 5.5 : 16.4 - (x + 4.4) / 43.3 * 3.7;

// folded roof sheet: standing seams, thick fascia, timber soffit
function sheet(P, zf, zb, tilt, seam = 1.5) {
  const T = 0.42;
  for (let i = 1; i < P.length; i++) {
    const [a, ya] = P[i - 1], [c, yc] = P[i], n = Math.max(2, Math.round((c - a) / seam)), f = yc > ya ? 0.86 : 1.06;
    for (let j = 0; j < n; j++) {
      const p = a + (c - a) * j / n, q = a + (c - a) * (j + 1) / n, yp = ya + (yc - ya) * j / n, yq = ya + (yc - ya) * (j + 1) / n, F = zf(p), G = zf(q), v = k.v(ROOF, 0.05).map(t => t * f);
      k.poly([[p, yp + tilt, F], [q, yq + tilt, G], [q, yq, zb], [p, yp, zb]], v); k.poly([[p, yp + tilt - T, F], [p, yp - T, zb], [q, yq - T, zb], [q, yq + tilt - T, G]], [lin(SOFFIT), lin(SOFFIT, 0.62), lin(SOFFIT, 0.62), lin(SOFFIT)].map(t => t.map(b => b * (j % 2 ? 1 : 0.86))));
      k.beam([p, yp + tilt + 0.03, F], [p, yp + 0.03, zb], 0.06, 0.09, METAL, { ends: '', under: false });
      k.poly([[p, yp + tilt - T, F], [q, yq + tilt - T, G], [q, yq + tilt, G], [p, yp + tilt, F]], lin('#e2e4e2')); k.poly([[q, yq - T, zb], [p, yp - T, zb], [p, yp, zb], [q, yq, zb]], lin(METAL));
    }
  }
  for (const [e, s] of [[P[0], -1], [P.at(-1), 1]]) { const F = zf(e[0]), q = [[e[0], e[1] + tilt - T, F], [e[0], e[1] - T, zb], [e[0], e[1], zb], [e[0], e[1] + tilt, F]]; k.poly(s > 0 ? q : q.reverse(), lin('#d5d8d6')); }
}
sheet(L1, x => front(x) + 3.4, 3.5, 0.7); sheet(L2, () => 6.2, -7, 0.4); sheet(L3, () => -5.2, -15.6, 0.1, 2.2);
// clerestories between the sheets
const strip = (z, x0, x1, lo, hi, step, s = 1) => { const n = Math.round((x1 - x0) / step); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, q = [[a, lo(a), z], [c, lo(c), z], [c, hi(c), z], [a, hi(a), z]]; k.poly(s > 0 ? q : q.reverse(), i % 3 === 1 ? lin(WARM) : k.v(GLASS[i % 4], 0.1), i % 3 === 1 ? 2 : 0); k.beam([a, lo(a), z + 0.05 * s], [a, hi(a), z + 0.05 * s], 0.09, 0.09, FRAME, { ends: '' }); } };
strip(4.6, -37.5, 38.9, x => h1(x) - 0.1, x => h2(x) - 0.35, 1.9); strip(-6.4, -36, 38, x => Math.min(h3(x), h2(x) - 0.45), x => h2(x) - 0.4, 3.2, -1);

// curtain wall along the bent south front
function curtain(x0, x1, solid) {
  const z0 = front(x0), z1 = front(x1), L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), f = k.at(x0, z0, ry), n = Math.round(L / 1.55), X = u => x0 + (x1 - x0) * u / L;
  for (let i = 0; i < n; i++) {
    const a = L * i / n, c = L * (i + 1) / n, ta = h1(X(a)) - 0.2, tc = h1(X(c)) - 0.2, m = X((a + c) / 2), stone = solid(m), door = !stone && Math.abs(m + 4.4) < 8 && Math.abs(m + 4.4) > 1;
    if (stone) { // coursed stone end with arcs like growth rings
      for (let j = 0; j < 8; j++) { const lo = 0.2 + j * 1.25, hi = lo + 1.23; if (lo > Math.min(ta, tc)) break; f.poly([[a + 0.01, lo, 0.02], [c - 0.01, lo, 0.02], [c - 0.01, Math.min(hi, tc), 0.02], [a + 0.01, Math.min(hi, ta), 0.02]], k.v(STONE, 0.1)); } f.poly([[a, 0, 0], [c, 0, 0], [c, tc, 0], [a, ta, 0]], lin(STONE_D, 0.6)); continue;
    }
    const rows = [0.3, 2.9, 4.9, 6.3, 8.2, 10.1, 12, 14.5];
    for (let j = 0; j + 1 < rows.length; j++) {
      const lo = rows[j], ha = Math.min(rows[j + 1], ta), hc = Math.min(rows[j + 1], tc); if (lo > Math.min(ta, tc) - 0.05) break;
      const slab = j === 2, lit = !slab && (j === 0 || (i * 5 + j * 3) % 4 === 0); f.poly([[a, lo, 0], [c, lo, 0], [c, hc, 0], [a, ha, 0]], slab ? lin('#6f787c') : lit ? lin(j ? WARM : '#a9a083') : k.v(GLASS[(i + j * 2) % 4], 0.12), lit ? 2 : 0);
      f.box(a, c, lo - 0.05, lo + 0.05, 0, 0.09, FRAME, { skip: 'new' });
    }
    f.box(a - 0.04, a + 0.04, 0.3, ta, 0, 0.16, FRAME, { skip: 'nbt' }); f.box(a, c, -0.2, 0.3, -0.1, 0.12, STONE_D, { skip: 'newb' });
    if (door) { f.box((a + c) / 2 - 0.03, (a + c) / 2 + 0.03, 0.3, 2.9, 0, 0.12, '#cfd4d5', { skip: 'nbt' }); f.box(a + 0.05, c - 0.05, 1.25, 1.33, 0.02, 0.1, '#cfd4d5', { skip: 'new' }); }
  }
}
curtain(-37.5, -4.4, x => x < -27); curtain(-4.4, 38.9, x => x > 29);
// ring reliefs on the west stone end
{ const z0 = front(-37.5), ry = Math.atan2(-(front(-4.4) - z0), 33.1), f = k.at(-37.5, z0, ry); for (let r = 0; r < 6; r++) { const R = 0.7 + r * 0.62, c = [5.1, 4.9 + 0.08 * r]; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, b = a + Math.PI / 9, w = 0.11, P = (q, t) => [c[0] + q * Math.cos(t) * 1.08, c[1] + q * Math.sin(t), 0.07]; f.poly([P(R, a), P(R + w, a), P(R + w, b), P(R, b)], lin(SOFFIT, 0.8 + 0.06 * r)); } } }

// branching columns under the eave
for (const x of [-26, -16, -6.4, 4, 14, 25, 35]) {
  const z = front(x) + 2.2, y = 4.6; k.cyl(x, z, -0.1, y, 0.34, 0.26, 8, BRANCH); k.cyl(x, z, -0.2, 0.35, 0.55, 0.5, 8, STONE_D, { cap: true });
  for (const [dx, dz] of [[-3.1, 0.4], [-1.2, -1.7], [1.3, 0.7], [3.1, -0.9]]) { const X = x + dx, t = h1(X) + 0.1, mid = [x + dx * 0.42, y + (t - y) * 0.5, z + dz * 0.4]; k.beam([x, y - 0.15, z], mid, 0.24, 0.24, BRANCH, { ends: '' }); k.beam(mid, [X, t, z + dz], 0.17, 0.17, BRANCH, { ends: '' }); k.beam(mid, [x + dx * 0.55, h1(x + dx * 0.55) + 0.1, z + dz * 1.5], 0.12, 0.12, BRANCH, { ends: '' }); }
}
// entrance canopy and name, drawn from plain strokes
k.box(-13, 4.2, 3.2, 3.5, 16, 20.4, '#dfe2e0', { skip: '' }); for (const x of [-12.4, 3.6]) k.box(x - 0.1, x + 0.1, -0.2, 3.2, 19.8, 20, METAL, { skip: 'bt' }); for (let i = 0; i < 6; i++) k.box(-11.6 + i * 2.7, -10 + i * 2.7, 3.17, 3.2, 17.6, 17.8, '#f2ead6', { skip: 'nt', bucket: 2 });
{ const S = { '원': [[2.2, 9, 5.8, 9], [2.2, 9, 1.8, 7.8], [1.8, 7.8, 2.4, 6.6], [2.4, 6.6, 5.6, 6.6], [5.6, 6.6, 6.2, 7.8], [6.2, 7.8, 5.8, 9], [0.8, 5.4, 7.2, 5.4], [4, 5.4, 4, 3.4], [6, 4.1, 8.8, 4.1], [8.8, 9.6, 8.8, 2.4], [1.6, 2.8, 1.6, 0.6], [1.6, 0.6, 9, 0.6]], '주': [[1.4, 9, 8.6, 9], [5, 9, 1.4, 5.4], [5, 8, 8.6, 5.4], [0.4, 3.9, 9.6, 3.9], [5, 3.9, 5, 0.2]], '역': [[2.6, 9.4, 4.8, 9.4], [2.6, 9.4, 1.2, 8.2], [1.2, 8.2, 1.2, 6.2], [1.2, 6.2, 2.6, 5], [2.6, 5, 4.8, 5], [4.8, 5, 6, 6.2], [6, 6.2, 6, 8.2], [6, 8.2, 4.8, 9.4], [6.1, 8.1, 8.8, 8.1], [6.1, 6.3, 8.8, 6.3], [8.8, 9.8, 8.8, 4], [1.6, 3.1, 8.8, 3.1], [8.8, 3.1, 8.8, 0]] };
  [...'원주역'].forEach((g, i) => { for (const [a, b, c, d] of S[g]) { const s = 0.17, x = -7.7 + i * 2.05, y = 3.85, l = Math.hypot(c - a, d - b), nx = -(d - b) / l * 0.095, ny = (c - a) / l * 0.095, ex = (c - a) / l * 0.08, ey = (d - b) / l * 0.08, A = [x + a * s - ex, y + b * s - ey], B = [x + c * s + ex, y + d * s + ey]; k.poly([[A[0] + nx, A[1] + ny, 20.3], [A[0] - nx, A[1] - ny, 20.3], [B[0] - nx, B[1] - ny, 20.3], [B[0] + nx, B[1] + ny, 20.3]], lin('#e9eff2'), 2); } }); k.box(-8.1, -1.3, 3.72, 3.8, 20.1, 20.32, METAL, { skip: '' }); }

// sides and rear in long metal panels with ribbon windows
function panelWall(x0, z0, x1, z1, y0, top, win = [6.8, 8.6]) {
  const L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.max(1, Math.round(L / 3)); f.poly([[0, -4, 0.02], [L, -4, 0.02], [L, 0.2, 0.02], [0, 0.2, 0.02]], lin(STONE_D, 0.7));
  for (let i = 0; i < n; i++) { const a = L * i / n, c = L * (i + 1) / n, X = u => x0 + (x1 - x0) * u / L, ta = top(X(a)), tc = top(X(c)), ys = [y0, 2.2, 4.4, win[0], win[1], 11.2, 18].filter((v, j) => !j || v > y0); for (let j = 0; j + 1 < ys.length; j++) { const lo = ys[j], ha = Math.min(ys[j + 1], ta), hc = Math.min(ys[j + 1], tc); if (lo >= Math.min(ta, tc)) break; const w = lo === win[0], lit = w && i % 3 === 0; f.poly([[a + 0.015, lo + 0.015, 0], [c - 0.015, lo + 0.015, 0], [c - 0.015, hc - 0.015, 0], [a + 0.015, ha - 0.015, 0]], w ? lit ? lin(WARM) : k.v(GLASS[i % 4], 0.1) : k.v(j === 0 ? STONE : '#a7aeb0', 0.07), lit ? 2 : 0); } f.poly([[a, y0, -0.04], [c, y0, -0.04], [c, tc, -0.04], [a, ta, -0.04]], lin(FRAME)); }
}
const back = x => h3(x) - 0.35; panelWall(38.9, 12.7, 38.9, -12.8, 0.2, () => 9.0); panelWall(-34.7, -14.2, -37.5, 10.9, 0.2, () => 9.6);
panelWall(35.9, -13, 5.3, -11.3, 0.2, back); panelWall(-5, -11.4, -34.7, -14.2, 0.2, back);
k.poly([[-37.5, -4, 11], [-4.4, -4, 16.5], [-4.4, 0, 16.5], [-37.5, 0, 11]], lin(STONE_D, 0.7)); k.poly([[-4.4, -4, 16.5], [38.9, -4, 12.8], [38.9, 0, 12.8], [-4.4, 0, 16.5]], lin(STONE_D, 0.7));
// service wing at the east end and the link to the platforms
panelWall(38.9, 3.4, 49.6, 3.4, 0.2, () => 7.4, [5, 6.2]); panelWall(49.6, 3.4, 49.6, -0.6, 0.2, () => 7.4, [5, 6.2]); panelWall(49.6, -0.6, 42.6, -0.6, 0.2, () => 7.4, [5, 6.2]); panelWall(42.6, -0.6, 42.6, -9.1, 0.2, () => 9, [6.4, 7.8]); panelWall(42.6, -9.1, 38.9, -9.1, 0.2, () => 9, [6.4, 7.8]);
k.box(38.7, 49.9, 7.4, 7.75, -0.9, 3.7, ROOF, { skip: '' }); k.box(38.7, 42.9, 9, 9.35, -9.4, 0, ROOF, { skip: '' });
panelWall(4, -11.3, 3.6, -29.3, 0.2, () => 12, [9, 10.6]); panelWall(-4.3, -29.1, -5, -11.4, 0.2, () => 12, [9, 10.6]); panelWall(3.6, -29.3, -4.3, -29.1, 0.2, () => 12, [9, 10.6]);
k.box(-3.6, 3, 8, 8.3, -36, -29, STONE_D, { skip: '' }); k.box(-3.8, 3.2, 11.5, 11.8, -36.2, -29, ROOF, { skip: '' }); for (const s of [-3.6, 3]) k.box(s - 0.06, s + 0.06, 8.3, 11.5, -36, -29, GLASS[1], { skip: '' });
k.box(-5.4, 4.4, 12, 12.4, -29.8, -11, ROOF, { skip: '' });

// two platforms on their retaining walls with butterfly canopies
function platform(x0, x1, z, bays, PY = 8.2) {
  const w = 3.25, n = Math.round((x1 - x0) / 7);
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; for (const s of [1, -1]) { const q = (y0, y1, h, d = 0) => { const v = [[a + 0.02, y0, z + s * (w + d)], [c - 0.02, y0, z + s * (w + d)], [c - 0.02, y1, z + s * (w + d)], [a + 0.02, y1, z + s * (w + d)]]; k.poly(s > 0 ? v : v.reverse(), k.v(h, 0.1)); }; q(-4.5, PY - 0.2, '#9a968c'); q(PY - 0.2, PY, '#c9c6bd', 0.12); k.poly([[a, PY + 0.012, z + s * w - (s > 0 ? 0.95 : -0.55)], [c, PY + 0.012, z + s * w - (s > 0 ? 0.95 : -0.55)], [c, PY + 0.012, z + s * w - (s > 0 ? 0.55 : -0.95)], [a, PY + 0.012, z + s * w - (s > 0 ? 0.55 : -0.95)]], lin('#c9a227')); } k.poly([[a, PY, z + w + 0.12], [c, PY, z + w + 0.12], [c, PY, z - w - 0.12], [a, PY, z - w - 0.12]], k.v('#a5a49e', 0.07)); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const q = [[x, -4.5, z + w], [x, -4.5, z - w], [x, PY, z - w], [x, PY, z + w]]; k.poly(s > 0 ? q : q.reverse(), lin('#9a968c')); }
  for (const [b0, b1] of bays) {
    const m = Math.round((b1 - b0) / 8);
    for (let i = 0; i < m; i++) { const a = b0 + (b1 - b0) * i / m, c = b0 + (b1 - b0) * (i + 1) / m, x = (a + c) / 2, y = PY + 3.7;
      k.box(x - 0.16, x + 0.16, PY, y, z - 0.16, z + 0.16, METAL, { skip: 'bt' }); for (const s of [1, -1]) { k.beam([x, y - 0.5, z], [x, y + 0.55, z + s * 3.1], 0.16, 0.24, METAL, { ends: '' }); const q = [[a, y + 0.2, z], [c, y + 0.2, z], [c, y + 0.85, z + s * 3.4], [a, y + 0.85, z + s * 3.4]], up = s > 0 ? q.slice().reverse() : q; k.poly(up, k.v(ROOF, 0.05)); k.poly(up.map(p => [p[0], p[1] - 0.14, p[2]]).reverse(), lin('#8d9395')); const e = [[a, y + 0.71, z + s * 3.4], [c, y + 0.71, z + s * 3.4], [c, y + 0.87, z + s * 3.4], [a, y + 0.87, z + s * 3.4]]; k.poly(s > 0 ? e : e.reverse(), lin('#e2e4e2')); k.box(a + 1.5, c - 1.5, y - 0.02, y + 0.06, z + s * 0.9 - 0.08, z + s * 0.9 + 0.08, '#f4edda', { skip: 't', bucket: 2 }); }
      if (i % 3 === 1) { k.box(x + 1.6, x + 3.4, PY + 0.42, PY + 0.5, z - 0.25, z + 0.25, SOFFIT, { skip: '' }); for (const d of [1.8, 3.2]) k.box(x + d - 0.05, x + d + 0.05, PY, PY + 0.42, z - 0.2, z + 0.2, FRAME, { skip: 'bt' }); } }
  }
}
platform(-93, 76.2, -39.3, [[-93, -41.3], [-19.9, 76.1]]); platform(2, 77.5, -55.5, [[2, 77]]);
k.box(-36, -26, 8.2, 11.9, -41.6, -36.8, '#a7aeb0', { skip: 'b' }); k.box(-36.3, -25.7, 11.9, 12.2, -42, -36.4, ROOF, { skip: '' }); for (const z of [-36.78, -41.62]) for (let i = 0; i < 4; i++) { const a = -35.4 + i * 2.35, q = [[a, 9, z], [a + 1.95, 9, z], [a + 1.95, 11.3, z], [a, 11.3, z]]; k.poly(z > -40 ? q : q.reverse(), lin(GLASS[i])); }
await k.save('station-city-wonju');
