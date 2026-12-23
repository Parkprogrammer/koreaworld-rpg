// Jangseungpo harbour, Geoje: excursion boat terminal, quay with shelter, pontoon and a moored boat.
// Sources: address and position of the camellia island terminal, 56-22 Jangseungpo-ro (https://info.koreacharts.com/tour/2756617/contents.html);
// ground plan 8 x 23 m and height 5.5 m from OpenStreetMap (ODbL), taken to be the terminal. Estimated: facade, storeys, quay, pontoon and boat.
// y = 0 is 4.2 m above the sea, so the water line is near y = -4.1.
import { createLeveled, addBox, addStrut, ribbon, tube, slab, walls, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, rail, lampPost, TAU } from './parts.mjs';

const WHITE = 0xd6d4cd, BLUE = 0x3f6f8f, RED = 0xb4483f, STEEL = 0xaab2b5, CONC = 0xb0aca1, DARK = 0x3e494f, PANE = 0x55707c, SEA = -4.1;

/** Excursion boat, bow toward local +x, y = 0 on the water line. */
function boat(L, o) {
  const { b, d } = placedL(L, o), S = [[-12, 2.55, 1.5], [-6, 2.9, 1.45], [2, 2.9, 1.55], [7.5, 2.1, 1.95], [10.4, 1, 2.35], [12.6, .06, 2.75]];
  const p = (i, s, k) => { const [x, w, h] = S[i]; return [x - (i > 3 ? (2 - k) * (i - 3) * .55 : 0), [-.7, .35, h][k], s * w * [.72, .95, 1][k]]; };
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) {
    facet(b, [p(i, s, 0), p(i + 1, s, 0), p(i + 1, s, 1), p(i, s, 1)], [0, 1, 0], 0x7d4740);
    const m = (j, t) => { const a = p(j, s, 1), c = p(j, s, 2); return a.map((v, q) => v + (c[q] - v) * t); };
    for (const [t, u, h] of [[0, .5, WHITE], [.5, .78, BLUE], [.78, 1, WHITE]]) facet(b, [m(i, t), m(i + 1, t), m(i + 1, u), m(i, u)], [0, 0, 0], h);
    facet(b, [p(i, s, 2), p(i + 1, s, 2), [p(i + 1, s, 2)[0], S[i + 1][2] - .35, p(i + 1, s, 2)[2] * .97], [p(i, s, 2)[0], S[i][2] - .35, p(i, s, 2)[2] * .97]], [0, 0, s * 20], WHITE);
  }
  for (let i = 0; i < 5; i++) facet(b, [p(i, -1, 2), p(i + 1, -1, 2), p(i + 1, 1, 2), p(i, 1, 2)].map(q => [q[0], q[1] - .35, q[2]]), [0, -5, 0], 0x8b9a97);
  facet(b, [p(0, -1, 0), p(0, 1, 0), p(0, 1, 2), p(0, -1, 2)], [0, 1, 0], WHITE);
  const deck = (x0, x1, w, y0, y1, slope, n, open) => { // cabin with a window band
    const W = y0 + (y1 - y0) * .4, T = y1 - .28, ring = (y, k) => [[x0, y, w], [x1 - slope * k, y, w * .93], [x1 - slope * k, y, -w * .93], [x0, y, -w]], q = y => ring(y, (y - y0) / (y1 - y0));
    loft(b, q(y0), q(W), WHITE, { top: false }); loft(b, q(T), q(y1), WHITE);
    if (!open) loft(b, q(W).map(v => [v[0] * .998, v[1], v[2] * .985]), q(T).map(v => [v[0] * .998, v[1], v[2] * .985]), 0x354850, { top: false });
    for (const s of [1, -1]) for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0 - slope * .7) * t, z = s * w * (1 - .07 * t); addBox(b, x - .07, x + .07, W, T, z - .06, z + .06, WHITE); }
  };
  deck(-8.6, 6.4, 2.35, 1.15, 3.35, 1.2, 9, false); deck(-1.2, 4.9, 1.9, 3.35, 5.35, 1.1, 4, false);
  addBox(b, -9.2, 5.5, 3.35, 3.43, -2.55, 2.55, 0xcac8c0, 0, { bottom: true }); addBox(b, -8.6, -1, 5.3, 5.38, -2, 2, BLUE, 0, { bottom: true });
  for (const x of [-8.4, -4.8]) for (const s of [1, -1]) addStrut(b, [x, 3.4, s * 1.9], [x, 5.32, s * 1.9], .05, WHITE);
  rail({ b, d }, [[-1.2, 3.43, 2.45], [-9.1, 3.43, 2.45], [-9.1, 3.43, -2.45], [-1.2, 3.43, -2.45]], { h: 1, gap: 1.6, hex: WHITE });
  for (const s of [1, -1]) rail({ b, d }, [[5.8, 1.7, s * 2.3], [8, 1.95, s * 1.85], [10.6, 2.35, s * .9], [12.4, 2.75, s * .08]], { h: .95, gap: 1.4, hex: STEEL });
  for (let k = 0; k < 4; k++) for (const s of [1, -1]) { addBox(b, -8 + k * 1.7, -7.6 + k * 1.7, 3.75, 3.85, s * 1.1 - .7, s * 1.1 + .7, BLUE); addBox(d, -8 + k * 1.7, -7.93 + k * 1.7, 3.85, 4.3, s * 1.1 - .7, s * 1.1 + .7, BLUE); }
  addStrut(b, [1.6, 5.35, 0], [1.2, 7.8, 0], .08, WHITE); addStrut(b, [1.3, 6.6, -.8], [1.3, 6.6, .8], .05, WHITE); addBox(b, 1, 2.1, 5.9, 6.05, -.55, .55, WHITE, 0, { bottom: true });
  addBox(d, -3.2, -2.2, 5.38, 5.75, -1.4, -.5, 0xc96b41); addBox(d, -3.2, -2.2, 5.38, 5.75, .5, 1.4, 0xc96b41);
  for (const s of [1, -1]) { for (const x of [-9, -4, 1, 5.5]) tube(d, [[x, 1.2, s * 3.05], [x, .35, s * 3.05]], .16, 0x2f3437, { sides: 6 }); tube(d, Array.from({ length: 8 }, (_, i) => [3.4 + Math.cos(i / 8 * TAU) * .3, 4 + Math.sin(i / 8 * TAU) * .3, s * 1.93]), .06, 0xc96b41, { sides: 4, closed: true }); }
}

export function jangseungpo() {
  const R = createLeveled({ seed: 72, flat: true }), L = placedL(R, { x: -6.4, z: -1.45, ry: .061 }), { b, d } = L;
  const X = 4, Z = 11.5, ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], up = [[-X, -Z], [X, -Z], [X, .5], [-X, .5]];
  // Ground floor: glazed waiting hall toward the water, offices behind. Edge 1 looks east, edge 2 looks at the quay.
  walls(ring, (e, i) => {
    const n = i % 2 ? 7 : 2, w = e.len / n; e.quad(b, 0, e.len, -3, .4, .06, CONC); e.quad(b, 0, e.len, 2.95, 3.6, 0, WHITE);
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, s = a + .22, t = c - .22, hall = i === 2 || i === 1 && k > 2 || i === 3 && k < 4, door = i === 2 && k === 0 || i === 1 && k === 5, lo = hall ? .4 : 1.2, lit = hall && (k + i) % 2 === 0;
      e.quad(b, a, s, .4, 2.95, 0, WHITE); e.quad(b, t, c, .4, 2.95, 0, WHITE); if (!hall) e.quad(b, s, t, .4, lo, 0, WHITE);
      e.quad(b, s, t, lo, 2.95, -.16, lit ? 0xf1ddb2 : PANE, lit ? GLOW : GLASS); e.bar(b, s, t, lo - .05, lo + .04, -.16, .05, STEEL);
      for (const m of hall ? [.33, .67] : [.5]) e.bar(d, s + (t - s) * m - .03, s + (t - s) * m + .03, lo, 2.95, -.16, -.07, STEEL); e.bar(d, s, t, 2.3, 2.36, -.16, -.07, STEEL);
      if (door) { e.bar(b, s + (t - s) * .33, s + (t - s) * .67, .02, 2.36, -.1, .03, BLUE); e.quad(b, s + (t - s) * .36, s + (t - s) * .64, .15, 2.26, .04, 0x6d8792); for (const o of [.48, .52]) e.bar(d, s + (t - s) * o - .02, s + (t - s) * o + .02, .9, 1.5, .04, .1, STEEL); }
      if (i === 1 && (k === 3 || k === 4)) { e.bar(b, s + .5, t - .5, 1.05, 1.13, -.1, .35, WHITE); e.bar(d, s + .5, t - .5, 2.05, 2.28, -.1, .02, BLUE); } // ticket counters
    }
    e.bar(b, 0, e.len, 3.32, 3.62, 0, .14, BLUE);
  });
  slab(b, ring, 3.62, 0xa3a49e);
  walls(up, (e, i) => {
    const n = i % 2 ? 4 : 2, w = e.len / n;
    for (let k = 0; k < n; k++) { const s = k * w + .35, t = (k + 1) * w - .35, lit = i === 1 && k === 2; e.quad(b, k * w, s, 3.62, 6.1, 0, WHITE); e.quad(b, t, (k + 1) * w, 3.62, 6.1, 0, WHITE); e.quad(b, s, t, 3.62, 4.45, 0, WHITE); e.quad(b, s, t, 5.7, 6.1, 0, WHITE); e.quad(b, s, t, 4.45, 5.7, -.14, lit ? 0xf1ddb2 : PANE, lit ? GLOW : GLASS); e.bar(b, s - .05, t + .05, 4.37, 4.45, -.14, .07, STEEL); for (const m of [.33, .67]) e.bar(d, s + (t - s) * m - .03, s + (t - s) * m + .03, 4.45, 5.7, -.14, -.06, STEEL); }
  });
  addBox(b, -X - .55, X + .9, 6.1, 6.38, -Z - .45, 1.7, 0xcbc9c1, 0, { bottom: true }); addBox(b, -X - .56, X + .91, 6.16, 6.26, -Z - .46, 1.71, BLUE);
  rail(L, [[X - .15, 3.62, .7], [X - .15, 3.62, Z - .15], [-X + .15, 3.62, Z - .15], [-X + .15, 3.62, .7]], { h: 1.1, gap: 1.8, hex: STEEL });
  for (const [x, z] of [[-2, -9], [.6, -9], [-2, -5]]) { addBox(b, x - .5, x + .5, 6.38, 7.1, z - .35, z + .35, 0xb6b9b6); tube(d, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i / 8 * TAU) * .28, 6.75 + Math.sin(i / 8 * TAU) * .28, z + .37]), .02, DARK, { sides: 3, closed: true }); }
  // Shade roof over the terrace and a red camellia, flower of the island the boats serve.
  addBox(b, -3.4, 3.4, 6.05, 6.17, 1.9, 7, 0x7e8a8d, 0, { bottom: true }); for (const x of [-3.1, 3.1]) for (const z of [2.2, 6.7]) addStrut(b, [x, 3.62, z], [x, 6.06, z], .06, STEEL);
  addBox(b, -2.9, 2.9, 2.95, 4.6, Z + .15, Z + .28, WHITE, 0, { bottom: true });
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .3, c = [-2 + Math.cos(a) * .3, 3.8 + Math.sin(a) * .3]; for (let j = 0; j < 7; j++) { const q = m => [c[0] + Math.cos(m / 7 * TAU) * .29, c[1] + Math.sin(m / 7 * TAU) * .29, Z + .295 + k * .004]; b.pushTri(0, [c[0], c[1], Z + .33 + k * .004], q(j), q(j + 1), RED, [0, 0, 1]); } }
  addBox(b, -2.16, -1.84, 3.64, 3.96, Z + .3, Z + .4, 0xd3a94f); addBox(b, -1.1, 2.5, 3.7, 3.9, Z + .28, Z + .31, BLUE); addBox(b, -1.1, 1.6, 3.35, 3.47, Z + .28, Z + .31, 0x8b9496);
  addBox(b, X, X + 2.3, 3, 3.16, -1, 10.5, WHITE, 0, { bottom: true }); for (const z of [-.6, 4.7, 10.1]) addStrut(b, [X + 2.1, -2, z], [X + 2.1, 3, z], .07, STEEL);
  for (const z of [1, 7.5]) { addBox(b, X + .3, X + .8, .42, .48, z - 1, z + 1, 0x9b7f61, 0, { bottom: true }); addBox(d, X + .4, X + .7, 0, .42, z - .8, z - .7, DARK); addBox(d, X + .4, X + .7, 0, .42, z + .7, z + .8, DARK); }
  // Quay beyond the shore road: concrete edge, tyres, bollards and a boarding shelter.
  const q = R, T = -2.2; addBox(q.b, -10, 22, -8, T, 21.6, 26, CONC); addBox(q.b, -10, 22, T, T + .22, 25.6, 26, 0xc2a546);
  for (let k = 0; k < 8; k++) { const x = -8.6 + k * 4.2; addStrut(q.b, [x, T, 25], [x, T + .45, 25], .17, DARK); addBox(q.b, x - .28, x + .28, T + .4, T + .55, 24.8, 25.2, DARK); tube(q.d, Array.from({ length: 9 }, (_, i) => [x + 1.6 + Math.cos(i / 9 * TAU) * .38, T - .8 + Math.sin(i / 9 * TAU) * .38, 26.12]), .13, 0x2c3033, { sides: 5, closed: true }); }
  for (const x of [-7, -1.5]) for (const z of [22.3, 24.3]) addStrut(q.b, [x, T, z], [x, T + 2.6, z], .07, WHITE);
  facet(q.b, [[-7.8, T + 2.55, 21.9], [-.7, T + 2.55, 21.9], [-.7, T + 2.95, 24.9], [-7.8, T + 2.95, 24.9]], [0, -30, 0], BLUE); facet(q.b, [[-7.8, T + 2.48, 21.9], [-.7, T + 2.48, 21.9], [-.7, T + 2.88, 24.9], [-7.8, T + 2.88, 24.9]], [0, 30, 0], WHITE); addBox(q.b, -6.6, -1.9, T + .42, T + .5, 22.4, 22.9, 0x9b7f61, 0, { bottom: true }); addBox(q.d, -6.9, -1.6, T + .6, T + 2, 22.24, 22.28, 0x86a0a8);
  lampPost(q, 1.5, 23, 4, T); lampPost(q, 18, 23, 4, T);
  rail(q, [[-10, T, 21.8], [-10, T, 25.4]], { h: 1.1, gap: 1.8, hex: STEEL }); rail(q, [[7, T, 25.3], [21.8, T, 25.3], [21.8, T, 21.8]], { h: 1.1, gap: 2, hex: STEEL });
  // Gangway down to a floating pontoon, held by two piles.
  const G = [[4, T + .05, 25.8], [4, SEA + .72, 31.2]]; q.b.pushQuad(0, [3.2, G[0][1], G[0][2]], [4.8, G[0][1], G[0][2]], [4.8, G[1][1], G[1][2]], [3.2, G[1][1], G[1][2]], 0x9aa09f, [0, 1, 0]); for (const x of [3.2, 4.8]) { ribbon(q.b, [[x, G[0][1] - .1, G[0][2]], [x, G[1][1] - .1, G[1][2]]], .24, STEEL); rail(q, [[x, G[0][1], G[0][2]], [x, G[1][1], G[1][2]]], { h: 1, gap: 1.4, hex: STEEL }); }
  addBox(q.b, -5, 13, SEA - .4, SEA + .7, 30.4, 34, 0xa9aaa3); addBox(q.b, -5.1, 13.1, SEA + .35, SEA + .6, 30.3, 34.1, DARK); for (const x of [-4.4, 12.4]) tube(q.b, [[x, -9, 29.95], [x, -.6, 29.95]], .24, 0x8a6a55, { sides: 7 }); for (const x of [-3.5, 1, 7, 11.5]) addBox(q.d, x - .2, x + .2, SEA + .7, SEA + .95, 33.4, 33.6, DARK);
  boat(q, { x: 5, y: SEA, z: 37.4, ry: 0 });
  for (const [x, u] of [[-3.5, -6.4], [11.5, 13]]) ribbon(q.d, [[x, SEA + .9, 33.5], [(x + u) / 2, SEA + 1, 34.2], [u, SEA + 1.6, 34.9]], .05, 0xc4b89c);
  return R;
}
