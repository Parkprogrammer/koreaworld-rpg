// Chuncheon Municipal Library (Useok-ro 100): a square plan round a court, raised on posts like a wooden pavilion,
// one basement and three upper storeys on a park slope. +Z is south, where the slope exposes the basement.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 2017, emissive: [0.98, 0.8, 0.52], rough: 0.7 });
const X = 24.9, Z = 25.9, C0 = -6.9, C1 = 10.2, CZ = 8.1; // walls; the court opens to the north
const F1 = 4.9, F2 = 9.1, F3 = 13.1, TOP = 17.1, IN = 1.9;
const STONE = '#a59f94', WHITE = '#dcdad2', WOOD = '#a87a4e', WOOD_D = '#6f4d31', GLASS = '#42565e', FRAME = '#5b5f60';
const ring = d => [[-X + d, Z - d], [X - d, Z - d], [X - d, -Z + d], [C1 + d, -Z + d], [C1 + d, CZ + d], [C0 - d, CZ + d], [C0 - d, -Z + d], [-X + d, -Z + d]];
const each = (P, fn) => P.forEach((p, i) => { const q = P[(i + 1) % P.length]; K.face(p, q, 0, w => fn(w, i)); });
const plate = (P, y, hex, up = true) => K.prism(P, y, y, hex, up ? { sides: false } : { sides: false, top: null, bottom: true });

// basement: coursed stone, glazed book cafe on the exposed south side
each(ring(0.4), (w, i) => {
  const deep = i === 0;
  if (i > 1 && i < 7) { K.q([0, -2, 0], [w, -2, 0], [w, F1, 0], [0, F1, 0], STONE, 0.8); return; }
  if (!deep) { K.masonry(w, F1 + 3, { base: -3, course: 1.3, len: 3.2, hex: STONE }); return; }
  K.q([0, -3, 0], [w, -3, 0], [w, 0.3, 0], [0, 0.3, 0], '#7c776e');
  const n = 9, cw = w / n;
  for (let j = 0; j < n; j++) {
    const a = j * cw, c = a + cw;
    K.in(a, 0, 0, 0, () => K.masonry(0.9, F1 - 0.3, { base: 0.3, course: 0.75, len: 0.9, hex: STONE }));
    if (j === 0 || j === n - 1) { K.in(a + 0.9, 0, 0, 0, () => K.masonry(cw - 0.9, F1 - 0.3, { base: 0.3, course: 0.75, len: 1.6, hex: STONE })); continue; }
    const p = a + 0.9, d = 0.8, y1 = 3.9;
    for (let m = 0; m < 3; m++) { const u = lerp(p, c, m / 3), v = lerp(p, c, (m + 1) / 3), g = [[u, 0.3, -d], [v, 0.3, -d], [v, y1, -d], [u, y1, -d]]; if (K.rng() < 0.45) K.glow(...g, '#cbb488', 0.5 + K.rng() * 0.2); else K.q(...g, GLASS, 0.8 + K.rng() * 0.4); if (m) K.box(u - 0.04, u + 0.04, 0.3, y1, -d, -d + 0.12, FRAME, 'sew'); }
    K.box(p, c, 2.75, 2.85, -d, -d + 0.12, FRAME, 'stb');
    K.q([p, 0.3, 0], [p, 0.3, -d], [p, y1, -d], [p, y1, 0], STONE, 0.6); K.q([c, 0.3, -d], [c, 0.3, 0], [c, y1, 0], [c, y1, -d], STONE, 0.6); K.q([p, y1, -d], [c, y1, -d], [c, y1, 0], [p, y1, 0], STONE, 0.45);
    K.q([p, y1, 0], [c, y1, 0], [c, F1, 0], [p, F1, 0], STONE, 0.95); K.q([p, 0.3, 0], [c, 0.3, 0], [c, 0.3, -d], [p, 0.3, -d], '#8d877b');
  }
});
plate(ring(0), F1, '#b3ada1'); each(ring(0), w => { K.box(0, w, F1 - 0.35, F1, -0.4, 0, WHITE, 'sb'); });

// first floor set back behind round posts
each(ring(IN), (w, i) => {
  const n = Math.max(2, Math.round(w / 2.6)), entry = i === 4 || i === 0;
  for (let j = 0; j < n; j++) {
    const a = w * j / n, c = w * (j + 1) / n, solid = !entry && K.rng() < 0.3;
    if (solid) { K.q([a, F1, 0], [c, F1, 0], [c, F2, 0], [a, F2, 0], WOOD, 0.75); for (let m = 1; m < 4; m++) K.q([lerp(a, c, m / 4) - 0.03, F1, 0.03], [lerp(a, c, m / 4) + 0.03, F1, 0.03], [lerp(a, c, m / 4) + 0.03, F2, 0.03], [lerp(a, c, m / 4) - 0.03, F2, 0.03], WOOD_D); continue; }
    const g = [[a, F1, 0], [c, F1, 0], [c, F2, 0], [a, F2, 0]];
    if (K.rng() < 0.45) K.glow(...g, '#d9bf90', 0.42 + K.rng() * 0.25); else K.q(...g, GLASS, 0.7 + K.rng() * 0.4);
    K.box(a - 0.05, a + 0.05, F1, F2, 0, 0.12, FRAME, 'sew');
  }
  K.box(0, w, F1 + 2.6, F1 + 2.72, 0, 0.1, FRAME, 'stb');
});
each(ring(0.45), w => { const n = Math.max(1, Math.round(w / 5.6)); for (let j = 0; j < n; j++) { const x = w * j / n + 0.35; K.cyl(x, 0, F1, F1 + 0.35, 0.52, 0.46, 6, '#8f8a80'); K.cyl(x, 0, F1 + 0.35, F2 - 0.1, 0.34, 0.34, 8, WOOD, { cap: false }); } });

// upper box: bookshelf-like cells of glass and pale panels behind timber fins
plate(ring(0), F2 - 0.25, WHITE, false);
each(ring(0), (w, i) => {
  K.box(0, w, F2 - 0.25, F2 + 0.35, -0.3, 0.12, WHITE, 'stb');
  const n = Math.max(2, Math.round(w / 2.45)), cw = w / n;
  for (let f = 0; f < 2; f++) for (let j = 0; j < n; j++) {
    const a = j * cw, c = a + cw, y0 = f ? F3 + 0.15 : F2 + 0.35, y1 = f ? TOP : F3 - 0.15, r = K.rng();
    if (r < 0.2) { K.q([a, y0, 0], [c, y0, 0], [c, y1, 0], [a, y1, 0], WHITE, 0.95); continue; }
    const g = [[a, y0, -0.25], [c, y0, -0.25], [c, y1, -0.25], [a, y1, -0.25]];
    if (r < 0.5) K.glow(...g, '#cfb98f', 0.36 + K.rng() * 0.26); else K.q(...g, GLASS, 0.75 + K.rng() * 0.45);
    if (r > 0.75) { const y = lerp(y0, y1, 0.3); K.q([a, y0, -0.1], [c, y0, -0.1], [c, y, -0.1], [a, y, -0.1], WOOD, 0.8); }
  }
  K.box(0, w, F3 - 0.15, F3 + 0.15, -0.25, 0.14, WHITE, 'stb');
  const m = Math.round(w / 1.22); for (let j = 0; j <= m; j++) { const x = Math.min(w - 0.06, Math.max(0.06, w * j / m)), thick = j % 4 === 0; K.box(x - (thick ? 0.11 : 0.05), x + (thick ? 0.11 : 0.05), F2 + 0.35, TOP, 0, thick ? 0.46 : 0.34, WOOD, 'sew', thick ? 0.85 : 1); }
});

// broad roof: exposed rafter ends, a rising eave line at the corners, dark metal top
const eave = ring(-1.9), lift = u => 0.75 * Math.abs(2 * u - 1) ** 3;
plate(ring(0), TOP, '#6d4d33', false);
each(eave, (w, i) => {
  const n = Math.max(3, Math.round(w / 5)), convex = [0, 1, 2, 6, 7].includes(i), L = u => convex ? (i === 2 ? lift(Math.min(u, 0.5)) : i === 6 ? lift(Math.max(u, 0.5)) : lift(u)) : 0;
  for (let j = 0; j < n; j++) {
    const u = j / n, v = (j + 1) / n, a = w * u, c = w * v, ya = TOP + 0.25 + L(u), yc = TOP + 0.25 + L(v);
    K.q([a, ya, 0], [c, yc, 0], [c, yc + 0.55, 0], [a, ya + 0.55, 0], '#4a4f52'); K.q([a, ya - 0.14, -0.1], [c, yc - 0.14, -0.1], [c, yc, 0.02], [a, ya, 0.02], WOOD);
    const e = x => i === 0 || i === 1 || i === 7 ? Math.min(w - 3.4, Math.max(3.4, x)) : i === 2 ? Math.max(3.4, x) : i === 6 ? Math.min(w - 3.4, x) : x;
    K.q([a, ya + 0.55, 0], [c, yc + 0.55, 0], [e(c), TOP + 1.45, -3.4], [e(a), TOP + 1.45, -3.4], '#596064', 0.9 + (j % 2) * 0.14);
    K.q([a, ya - 0.12, -0.1], [Math.max(0, a), TOP + 0.02, -2], [c, TOP + 0.02, -2], [c, yc - 0.12, -0.1], WOOD_D, 0.9);
  }
  const m = Math.round(w / 1.9); for (let j = 1; j < m; j++) { const u = j / m; K.beam([w * u, TOP - 0.02 + L(u), -0.25], [w * u, TOP - 0.16, -1.95], 0.16, 0.26, WOOD, 0.9, true); }
});
K.prism(ring(1.5), TOP + 1.44, TOP + 1.45, '#6b7173', { sides: false });
for (const [x0, x1, z0, z1, h] of [[-19, -11, 11, 20, 1.75], [13, 20, 12, 19, 1.75]]) { K.box(x0, x1, TOP + 1.4, TOP + 1.4 + h, z0, z1, '#c4c2ba'); for (let i = 0; i < 6; i++) K.q([lerp(x0, x1, (i + 0.15) / 6), TOP + 1.8, z1 + 0.02], [lerp(x0, x1, (i + 0.85) / 6), TOP + 1.8, z1 + 0.02], [lerp(x0, x1, (i + 0.85) / 6), TOP + 2.8, z1 + 0.02], [lerp(x0, x1, (i + 0.15) / 6), TOP + 2.8, z1 + 0.02], '#6f7476'); }
for (let i = 0; i < 4; i++) for (const x of [-20, 15]) { const z = -18 + i * 5.2; K.q([x, TOP + 1.6, z + 3.4], [x + 5, TOP + 1.6, z + 3.4], [x + 5, TOP + 2.7, z], [x, TOP + 2.7, z], '#24344c'); K.q([x, TOP + 1.4, z], [x + 5, TOP + 1.4, z], [x + 5, TOP + 2.7, z], [x, TOP + 2.7, z], '#74787a'); }

// the frame across the open side of the court completes the square, like a gate pavilion
for (const z of [-Z + 0.7, -Z + 4.5]) { K.box(C0, C1, TOP - 1.0, TOP - 0.1, z - 0.3, z + 0.3, WHITE, 'nstb'); for (const x of [C0 + 5.2, C1 - 5.2]) K.cyl(x, z, F1, TOP - 1, 0.36, 0.36, 8, WOOD, { cap: false }); }
for (let i = 0; i <= 16; i++) { const x = lerp(C0 + 0.4, C1 - 0.4, i / 16); K.box(x - 0.09, x + 0.09, TOP - 0.1, TOP + 0.3, -Z - 0.6, -Z + 5.6, WOOD, 'newsb'); }
K.in((C0 + C1) / 2, 0, -Z + 0.38, Math.PI, () => K.sign('춘천시립도서관', 0, TOP - 0.92, 0.72, 0.02, '#4a3a2c', { weight: 0.08 }));
// court floor, planters, steps up from the north lawn
const court = [[C0, CZ], [C1, CZ], [C1, -Z - 7], [C0, -Z - 7]];
K.prism(court, 1.5, F1 + 0.03, '#bdb6a8');
for (let i = 0; i < 7; i++) K.q([C0 + 0.3, F1 + 0.05, -Z - 6 + i * 5.6], [C0 + 0.3, F1 + 0.05, -Z - 6.35 + i * 5.6], [C1 - 0.3, F1 + 0.05, -Z - 6.35 + i * 5.6], [C1 - 0.3, F1 + 0.05, -Z - 6 + i * 5.6], '#8e8679');
for (const [x, z] of [[C0 + 4, -14], [C1 - 4, -14], [C0 + 4, -3], [C1 - 4, -3]]) { K.box(x - 1.3, x + 1.3, F1, F1 + 0.5, z - 1.3, z + 1.3, WOOD); K.tree(x, F1 + 0.5, z, 5.2, 1.7, { hex: '#557a3e' }); }
// entrance canopy at the head of the court
K.box((C0 + C1) / 2 - 3.4, (C0 + C1) / 2 + 3.4, F1 + 3.1, F1 + 3.4, CZ - 2.6, CZ + 1.9, WHITE, 'nsewtb');
for (const x of [-3.1, 3.1]) K.box((C0 + C1) / 2 + x - 0.12, (C0 + C1) / 2 + x + 0.12, F1, F1 + 3.1, CZ - 2.4, CZ - 2.16, FRAME);
// terrace and steps on the south side
K.box(-X, X, -3, 0.25, Z - 0.4, Z + 4.5, '#aaa396', 'nsewt'); for (let i = 1; i < 9; i++) K.q([-X, 0.27, Z + i * 0.5], [X, 0.27, Z + i * 0.5], [X, 0.27, Z - 0.04 + i * 0.5], [-X, 0.27, Z - 0.04 + i * 0.5], '#8a8377');
K.steps(-6, 6, -1.4, 0.25, Z + 4.5, Z + 8, '#b7b0a3', { cheek: 0.35, skirt: 1.5 });
K.rail([[-X, 0.25, Z + 4.4], [-6.4, 0.25, Z + 4.4]], 1.05, FRAME, { step: 2.4, bars: 3 }); K.rail([[6.4, 0.25, Z + 4.4], [X, 0.25, Z + 4.4]], 1.05, FRAME, { step: 2.4, bars: 3 });
await K.save('lib-chuncheon-municipal');
