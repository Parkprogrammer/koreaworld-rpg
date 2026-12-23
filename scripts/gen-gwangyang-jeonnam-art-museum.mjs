// Jeonnam Museum of Art, Gwangyang (2021, on the old railway station site).
// A Kyeongin Ilbo architecture feature describes one long, low, sloping
// building that a vertical gap divides like coupled train cars, wrapped in
// blue-tinted glass with thin slanted aluminium louvres and one white volume.
// The 86.5 by 18.5 m plan is the mapped outline; heights are estimates.
import { BOTH, GLOW, HUE, addBox, addQuad, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2021, [.34, .31, .24]), id = 'gwangyang-jeonnam-art-museum';
const G = 1.5, Z = 9.1, white = 0xc9cbc8, alu = 0xa9b0b3, glass = 0x47697a, dark = 0x3a4449;
const top = x => G + 11.6 - (x + 43) / 86 * 3.6;              // roof falls gently along the building
const car = [[-43, -15.6], [-13.4, 14], [16.2, 43]];           // three coupled volumes
const mix = (p, q, t) => p + (q - p) * t;
addBox(b, -43.2, 43.2, 0, G + .32, -9.3, 9.3, 0x8b8a86);
// Glass skin on any wall: panes between floor bands, then leaning louvres.
function skin(f, u0, u1, X, doors) {
  const n = Math.max(1, Math.round((u1 - u0) / 1.9)), w = (u1 - u0) / n, F = G + .32;
  const rows = [0, .3, .345, .63, .675, 1];
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, m = (a + c) / 2, lobby = doors && m > doors[0] && m < doors[1];
    for (let r = 0; r < 5; r++) {
      const y = (u, t) => F + (top(X(u)) - .5 - F) * t, slab = r % 2, on = !slab && b.rng() < (r ? .34 : .6);
      addQuad(b, f(a, y(a, rows[r])), f(c, y(c, rows[r])), f(c, y(c, rows[r + 1])), f(a, y(a, rows[r + 1])),
        slab ? dark : on ? shade(0x6f8c98, .8 + b.rng() * .4) : jitter(b, glass, .2), on ? GLOW : 0);
    }
    if (!lobby) for (const k of [0, .33, .67]) {            // each louvre leans the same way
      const lean = 1.05, u = a + k * w, lo = lobby ? .33 : 0;
      const at = (d, t) => Math.min(u1, Math.max(u0, u + d + lean * t));
      const p = (d, t, o) => { const v = at(d, t); return f(v, F + (top(X(v)) - .4 - F) * t, o); };
      const hex = jitter(b, alu, .05);
      addQuad(b, p(-.035, lo, .3), p(.035, lo, .3), p(.035, 1, .3), p(-.035, 1, .3), hex);
      addQuad(b, p(-.035, lo, .04), p(-.035, lo, .3), p(-.035, 1, .3), p(-.035, 1, .04), shade(hex, .8));
      addQuad(b, p(.035, lo, .3), p(.035, lo, .04), p(.035, 1, .04), p(.035, 1, .3), shade(hex, .9));
    }
  }
  for (const [o, h, d] of [[-.5, .5, .42], [-.62, .12, .2]]) { // eaves band follows the slope
    const y = u => top(X(u)) + o;
    addQuad(b, f(u0, y(u0), d), f(u1, y(u1), d), f(u1, y(u1) + h, d), f(u0, y(u0) + h, d), o < -.5 ? dark : white);
  }
  bar(b, f, u0, u1, F, F + .16, 0, .36, 0x747876);
}
for (const [x0, x1] of car) {
  const c = (x0 + x1) / 2, h = (x1 - x0) / 2;
  skin(wallFrame('front', Z), x0, x1, u => u, x0 < -14 && x0 > -20 ? null : x0 === -13.4 ? [-6, 7] : null);
  skin(wallFrame('back', Z), -x1, -x0, u => -u, null);
  skin(wallFrame('right', h, c), -Z, Z, () => x1, null);
  skin(wallFrame('left', h, c), -Z, Z, () => x0, null);
  // Sloped roof with standing seams, parapet and rows of gallery skylights.
  const e = .42, q = (x, z, up = 0) => [x, top(x) + up, z];
  addQuad(b, q(x0 - e, Z + e, -.12), q(x1 + e, Z + e, -.12), q(x1 + e, -Z - e, -.12), q(x0 - e, -Z - e, -.12), 0x868b8c);
  for (const s of BOTH) {
    addQuad(b, q(x0 - e, s * Z), q(x1 + e, s * Z), q(x1 + e, s * (Z + e)), q(x0 - e, s * (Z + e)), white);
    addQuad(b, q(x0 - e, s * Z, -.12), q(x1 + e, s * Z, -.12), q(x1 + e, s * Z), q(x0 - e, s * Z), shade(white, .8));
    addQuad(b, q(x0 - e, s * (Z + e), -.5), q(x1 + e, s * (Z + e), -.5), q(x1 + e, s * Z, -.5), q(x0 - e, s * Z, -.5), shade(white, .7));
  }
  for (let x = x0 + 1.4; x < x1; x += 1.4) addQuad(b, q(x - .03, Z, -.07), q(x + .03, Z, -.07), q(x + .03, -Z, -.07), q(x - .03, -Z, -.07), 0x9da2a3);
  for (const z of [-4.6, 0]) for (let x = x0 + 4; x < x1 - 3; x += 5.4) {
    addBox(b, x - 1.3, x + 1.3, top(x) - .2, top(x) + .5, z - .9, z + .9, white);
    addQuad(b, [x - 1.1, top(x) + .52, z + .7], [x + 1.1, top(x) + .52, z + .7], [x + 1.1, top(x) + .52, z - .7], [x - 1.1, top(x) + .52, z - .7], 0x587684);
  }
}
// Recessed glazed links in the two gaps.
for (const x of [-14.5, 15.1]) for (const side of ['front', 'back']) {
  const f = wallFrame(side, 7.2), u = side === 'front' ? x : -x, y1 = top(x) - .9;
  addBox(b, x - 1.3, x + 1.3, y1, y1 + .14, -7.2, 7.2, dark);
  for (let r = 0; r < 4; r++) { const y = mix(G + .32, y1, r / 4), t = mix(G + .32, y1, (r + 1) / 4); panel(b, f, u - 1.2, u + 1.2, y, t - .12, 0, shade(0x6f8c98, .7 + r * .1), GLOW); panel(b, f, u - 1.2, u + 1.2, t - .12, t, .02, dark); }
  bar(b, f, u - .04, u + .04, G + .32, y1, 0, .1, alu);
}
// Rooftop plant behind a louvred screen on the lower car.
addBox(b, 27, 36, top(31), top(31) + 1.7, -7.8, -4, 0x8d9293);
for (const side of ['front', 'back']) for (let i = 0; i < 6; i++) { const f = wallFrame(side, 1.92, 31.5, -5.9); panel(b, f, -4.4, 4.4, top(31) + .25 + i * .24, top(31) + .35 + i * .24, .02, 0x62686a); }

// The white volume: it frames the entrance and rises through the louvres.
const f = wallFrame('front', Z);
const E = [-7.4, 8.4], T = G + 4.9;
for (const [a, c, y0, y1] of [[E[0], E[0] + .7, G - .6, T], [E[1] - .7, E[1], G - .6, T], [E[0], E[1], T - .85, T + .3]]) bar(b, f, a, c, y0, y1, .1, 3.4, white);
bar(b, f, -7.4, -1.6, T + .3, G + 8.4, .1, 2.2, white);
panel(b, f, -7, -2, T + .9, G + 7.8, 2.22, shade(white, .93));
for (let i = 1; i < 4; i++) panel(b, f, -7.4 + i * 1.45 - .015, -7.4 + i * 1.45 + .015, T + .3, G + 8.4, 2.24, 0x8f9291);
panel(b, f, E[0] + .7, E[1] - .7, T - .87, T - .85, 3.3, white);
for (let i = 0; i < 9; i++) {
  const w = (E[1] - E[0] - 1.4) / 9, a = E[0] + .7 + i * w, c = a + w;
  panel(b, f, a, c, G + .34, T - .85, .42, shade(0x8aa0a4, i === 4 || i === 5 ? 1.15 : .8), GLOW);
  bar(b, f, a - .04, a + .04, G + .34, T - .85, .42, .56, 0x5b6468);
  if (i > 2 && i < 7) { bar(b, f, a, c, G + 2.62, G + 2.74, .42, .54, 0x5b6468); bar(b, f, a + (i % 2 ? w - .22 : .16), a + (i % 2 ? w - .16 : .22), G + 1, G + 1.9, .56, .64, 0xb9bfc0); }
}
addQuad(b, [E[0] + .7, T - .86, Z + .42], [E[1] - .7, T - .86, Z + .42], [E[1] - .7, T - .86, Z + 3.3], [E[0] + .7, T - .86, Z + 3.3], shade(white, .9));
for (let i = 0; i < 5; i++) addBox(b, -4.5 + i * 2.6, -3.9 + i * 2.6, T - .9, T - .86, Z + 1.6, Z + 1.9, 0xf0dcae, GLOW, { bottom: true });
signText(b, f, '전남도립미술관', 3.3, T - .66, .72, { d: 3.42, hex: 0x35393b, w: .12, gap: .2 });

// Forecourt: slabs, benches and planted strips stay on the gentle front slope.
addBox(b, -26, 28, 0, G + .3, 9.2, 15, 0x7d7a74);
paving(b, -26, 28, 9.2, 15, G + .33, { size: 1.6, hex: 0xa09b91, bed: false });
for (let i = 0; i < 9; i++) { const x = -19 + i * 4.6; if (x > -9 && x < 11) continue; addBox(b, x - 1.4, x + 1.4, G + .3, G + .75, 11.6, 12.1, 0xa7a49c); addBox(b, x - 1.4, x + 1.4, G + .75, G + .81, 11.55, 12.15, 0x7d5c40); }
for (const s of BOTH) { const x = s > 0 ? 36.5 : -34.5, w = s > 0 ? 7 : 8; addBox(b, x - w, x + w, 0, G + .62, 10.3, 14.6, 0x8d8a83); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const a = x - w + .4 + i * (2 * w - .8) / 9, c = 10.7 + j * 1.2, h = G + .85 + b.rng() * .5; addBox(b, a, a + 1.3, G + .6, h, c, c + 1, jitter(b, 0x59603c, .16)); } }
await finishModel(b, id, { fine: .6, quantum: .002 });
