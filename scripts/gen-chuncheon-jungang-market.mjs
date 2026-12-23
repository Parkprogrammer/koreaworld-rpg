// Chuncheon Jungang Market (Nangman Market): two long commercial blocks with a roofed shopping lane between them.
// Origin is the lane centre, front +Z looks north-east to the Myeongdong street. Block plans follow the regional footprints.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1960, emissive: [0.95, 0.72, 0.42], rough: 0.8 });
// ground heights over the origin on a coarse grid, sampled from the terrain
const GX = [-41, -22, -2.5, 2.5, 18, 35], GZ = [-51, -34, -17, 0, 17, 34, 51], G0 = 93.9;
const G = [[93.01, 91.7, 90.78, 90.55, 90.35, 91.02], [93.77, 92.49, 91.57, 91.33, 91.17, 91.93], [94.96, 93.65, 92.69, 92.45, 92.33, 92.74], [94.82, 94.75, 93.95, 93.82, 93.74, 93.68], [93.42, 93.45, 93.91, 94, 94, 94], [91.7, 92.38, 93.6, 93.88, 94, 93.82], [91.45, 92.33, 93.49, 93.75, 93.77, 93.02]];
const cell = (A, v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - A[i]) / (A[i + 1] - A[i])))]; };
const ground = (x, z) => { const [i, u] = cell(GX, x), [j, v] = cell(GZ, z); return lerp(lerp(G[j][i], G[j][i + 1], u), lerp(G[j + 1][i], G[j + 1][i + 1], u), v) - G0; };

const WALLS = ['#c9c1b0', '#b9b4aa', '#d2cab8', '#a9a59c', '#c0b096', '#9f8d7c'], GLASS = '#3b4a52';
const SIGNS = ['#a8322a', '#1f5f8c', '#d9a92c', '#2f7a4d', '#e8e4d8', '#b9552a', '#5b3b7c', '#1c6f73'], AWN = ['#b4402f', '#2f6d93', '#3c7d53', '#c98f2e', '#7c7f86'];
const GOODS = ['#a34b31', '#c7a042', '#5f7f46', '#8c6a4b', '#b8b2a4', '#6d4c74'];
const WORDS = ['건어물', '곡물', '한복', '그릇', '방앗간', '정육', '이불', '국수', '과일', '신발', '반찬', '약초'];
const TOP = 10.4; // roof level over the origin
let word = 0;

/** One shop front in a face frame: u runs a..c, y is the floor there. */
function shop(a, c, y, { lane = false, text = false, open = true, wall }) {
  const w = c - a, sg = SIGNS[Math.floor(K.rng() * SIGNS.length)], y1 = y + 2.75, y2 = y + 3.65, d = 0.7;
  K.q([a, y - 3, 0], [c, y - 3, 0], [c, y + 0.05, 0], [a, y + 0.05, 0], '#77736b');
  for (const x of [a, c - 0.22]) K.q([x, y, 0], [x + 0.22, y, 0], [x + 0.22, y2, 0], [x, y2, 0], wall, 0.85);
  const p = a + 0.22, q = c - 0.22;
  if (open) {
    K.glow([p, y + 0.9, -d], [q, y + 0.9, -d], [q, y1, -d], [p, y1, -d], '#c9a878', 0.42 + K.rng() * 0.3);
    K.q([p, y, -d], [q, y, -d], [q, y + 0.9, -d], [p, y + 0.9, -d], '#6b5a48', 0.6);
    for (const x of [p, q]) K.q([x, y, 0], [x, y, -d], [x, y1, -d], [x, y1, 0], wall, 0.45);
    // stepped stalls with crates
    const n = 2;
    for (let i = 0; i < n; i++) { const x = lerp(p, q, (i + 0.12) / n), e = lerp(p, q, (i + 0.88) / n); K.box(x, e, y, y + 0.62 + K.rng() * 0.2, -0.45, 0.5, '#8a7a66', 'sew', 0.8); K.box(x + 0.05, e - 0.05, y + 0.6, y + 0.95, -0.4, 0.4, GOODS[Math.floor(K.rng() * 6)], 'st'); }
  } else {
    for (let i = 0; i < 4; i++) K.q([p, y + i * 0.69, -0.12], [q, y + i * 0.69, -0.12], [q, y + i * 0.69 + 0.66, -0.12], [p, y + i * 0.69 + 0.66, -0.12], '#8d9296', i % 2 ? 0.9 : 1.05);
  }
  K.box(a + 0.06, c - 0.06, y1, y2, 0, 0.24, sg, 'sewtb');
  if (text) K.sign(WORDS[word++ % WORDS.length], (a + c) / 2, y1 + 0.18, 0.56, 0.252, sg === '#e8e4d8' || sg === '#d9a92c' ? '#2a2623' : '#f1ece0', { glow: false, weight: 0.07 });
  if (!lane) { const col = AWN[Math.floor(K.rng() * AWN.length)], n = 1; for (let i = 0; i < n; i++) { const x = lerp(a, c, i / n), e = lerp(a, c, (i + 1) / n); K.q([x, y1 - 0.42, 1.5], [e, y1 - 0.42, 1.5], [e, y1 + 0.02, 0.24], [x, y1 + 0.02, 0.24], col, i ? 1 : 0.82); } K.q([a, y1 - 0.66, 1.5], [c, y1 - 0.66, 1.5], [c, y1 - 0.42, 1.5], [a, y1 - 0.42, 1.5], col, 1.1); }
  return w;
}

/** Street or lane elevation from p to q, floors of shops over ground that slopes. */
function front(p, q, { lane = false, unit = 6.2, texts = 3, back = false } = {}) {
  K.face(p, q, 0, w => {
    const n = Math.round(w / unit), at = u => ground(lerp(p[0], q[0], u / w), lerp(p[1], q[1], u / w)); let wall = WALLS[0];
    for (let i = 0; i < n; i++) {
      const a = w * i / n, c = w * (i + 1) / n, y = Math.max(at(a), at(c)) + 0.1, m = (a + c) / 2;
      if (i % 4 === 0) wall = WALLS[Math.floor(K.rng() * WALLS.length)];
      shop(a, c, y, { lane, wall, text: i % texts === 1, open: K.rng() > (back ? 0.4 : 0.12) });
      const b = y + 3.65, top = TOP + (lane ? 0 : 0.55), fh = (TOP - 0.3 - b) / 2;
      // upper storeys: ribbon windows between piers, projecting sills
      for (let f = 0; f < 2; f++) {
        const y0 = b + f * fh, s = y0 + fh * 0.34, h = y0 + fh * 0.84;
        K.q([a, y0, 0], [c, y0, 0], [c, s, 0], [a, s, 0], wall, 0.95); K.q([a, h, 0], [c, h, 0], [c, y0 + fh, 0], [a, y0 + fh, 0], wall, 0.9);
        for (const x of [a, c - 0.35]) K.q([x, s, 0], [x + 0.35, s, 0], [x + 0.35, h, 0], [x, h, 0], wall);
        const g = [[a + 0.35, s, -0.16], [c - 0.35, s, -0.16], [c - 0.35, h, -0.16], [a + 0.35, h, -0.16]];
        if (K.rng() < 0.2) K.glow(...g, '#a99468', 0.45); else K.q(...g, GLASS, 0.75 + K.rng() * 0.5);
        for (const x of lane ? [m] : [lerp(a, c, 0.36), lerp(a, c, 0.64)]) K.q([x - 0.05, s, -0.1], [x + 0.05, s, -0.1], [x + 0.05, h, -0.1], [x - 0.05, h, -0.1], '#d5d6d1');
        if (!lane) { K.q([a, s, 0.14], [c, s, 0.14], [c, s, 0], [a, s, 0], wall, 1.1);  }
      }
      K.q([a, TOP - 0.3, 0.12], [c, TOP - 0.3, 0.12], [c, top, 0.12], [a, top, 0.12], '#a7a39a', 0.95 + (i % 2) * 0.06);
      if (!lane && K.rng() < 0.4) { const x = m + (K.rng() - 0.5) * 2, z = b + fh * 0.05; K.box(x - 0.42, x + 0.42, z, z + 0.62, 0.02, 0.4, '#c8cac6', 'sewt'); }
      if (!lane && i % 5 === 3) { const cc = SIGNS[Math.floor(K.rng() * SIGNS.length)]; K.box(a - 0.09, a + 0.09, b + 0.4, b + 3.4, 0.1, 0.95, cc, 'sewtb'); }
    }
  });
}

const A = { x0: 2.5, x1: 35, z0: -51, z1: 50.9 }, B = { x0: -41, x1: -2.5, z0: -50.5, z1: 49.1 };
for (const [b, lane] of [[A, 'w'], [B, 'e']]) {
  const { x0, x1, z0, z1 } = b;
  front([x0, z1], [x1, z1], { texts: 2 });
  front([x1, z0], [x0, z0], { texts: 5, back: true });
  if (lane === 'w') { front([x1, z1], [x1, z0], { texts: 6 }); front([x0, z0], [x0, z1], { lane: true, texts: 4 }); }
  else { front([x1, z1], [x1, z0], { lane: true, texts: 4 }); front([x0, z0], [x0, z1], { texts: 6 }); }
  // roof deck, parapet backs, stair heads, tanks and sheds
  for (let i = 0; i < 6; i++) { const a = lerp(z0, z1, i / 6), c = lerp(z0, z1, (i + 1) / 6); K.q([x0, TOP - 0.05, c], [x1, TOP - 0.05, c], [x1, TOP - 0.05, a], [x0, TOP - 0.05, a], i % 2 ? '#5f7467' : '#7d7f79'); }
  for (const x of lane === 'w' ? [x1 - 0.15] : [x0 + 0.15]) K.q([x, TOP - 0.1, z0], [x, TOP - 0.1, z1], [x, TOP + 0.55, z1], [x, TOP + 0.55, z0], '#8f8b83', 0.8);
  for (const z of [-36, 2, 33]) { const x = lerp(x0, x1, 0.3 + K.rng() * 0.3); K.box(x, x + 5, TOP - 0.05, TOP + 2.6, z, z + 6, '#b8b1a2'); K.box(x - 0.2, x + 5.2, TOP + 2.6, TOP + 2.8, z - 0.2, z + 6.2, '#8c877d', 'nsewtb'); K.box(x + 1, x + 2, TOP, TOP + 2.05, z + 5.98, z + 6.03, '#4e5a5e', 's'); }
  for (let i = 0; i < 5; i++) { const x = lerp(x0 + 5, x1 - 4, K.rng()), z = lerp(z0 + 6, z1 - 6, (i + 0.5) / 5) + 5; K.cyl(x, z, TOP + 0.3, TOP + 2.1, 1.05, 0.98, 7, i % 2 ? '#c5b24a' : '#4f7fa3'); }
  for (let i = 0; i < 7; i++) { const x = lerp(x0 + 3, x1 - 3, K.rng()), z = lerp(z0 + 3, z1 - 3, K.rng()); K.box(x, x + 1.1, TOP, TOP + 1, z, z + 0.8, '#bfc1bc'); }
}

// lane roof: steel hoops, translucent sheets, a raised vent strip and hanging lamps
const S = 6, R = 2.62, hoop = (i, z, dy = 0) => { const t = Math.PI * i / S; return [Math.cos(t) * R, TOP - 1.7 + Math.sin(t) * 2.1 + dy, z]; };
const N = 17, zAt = i => lerp(-51.5, 51.5, i / N);
for (let i = 0; i < N; i++) for (let s = 0; s < S; s++) K.q(hoop(s, zAt(i)), hoop(s + 1, zAt(i)), hoop(s + 1, zAt(i + 1)), hoop(s, zAt(i + 1)), s % 2 ? '#a9bfc6' : '#bccdd1', 1);
for (let i = 0; i <= N; i += 1) for (let s = 0; s < S; s++) { const a = hoop(s, zAt(i), 0.07), c = hoop(s + 1, zAt(i), 0.07), w = 0.07, u = p => [p[0], p[1], p[2] + w], v = p => [p[0], p[1], p[2] - w], d = p => [p[0] * 0.93, p[1] - 0.2, p[2]]; K.q(u(a), u(c), v(c), v(a), '#e4e5e0'); K.q(d(a), d(c), u(c), u(a), '#c9ccc9', 0.85); }
for (let i = 0; i < N; i++) { const z = (zAt(i) + zAt(i + 1)) / 2; K.beam([-2.5, TOP - 1.6, zAt(i)], [2.5, TOP - 1.6, zAt(i)], 0.07, 0.1, '#c9ccc9'); K.box(-0.9, 0.9, TOP - 2.35, TOP - 2.2, z - 0.1, z + 0.1, '#d8d8d2', 'nsewt'); K.glow([-0.9, TOP - 2.36, z - 0.1], [0.9, TOP - 2.36, z - 0.1], [0.9, TOP - 2.36, z + 0.1], [-0.9, TOP - 2.36, z + 0.1], '#fff0cf', 0.95); }
// lane paving, two tones, following the ground
for (let i = 0; i < 24; i++) { const a = lerp(-51, 51, i / 24), c = lerp(-51, 51, (i + 1) / 24), h = (x, z) => ground(x, z) + 0.09; K.q([-2.5, h(-2.5, c), c], [2.5, h(2.5, c), c], [2.5, h(2.5, a), a], [-2.5, h(-2.5, a), a], i % 2 ? '#8f877b' : '#a59c8d'); K.q([-0.35, h(0, c) + 0.012, c], [0.35, h(0, c) + 0.012, c], [0.35, h(0, a) + 0.012, a], [-0.35, h(0, a) + 0.012, a], '#6f6a62'); }

// entrance gates at both ends: portal frame, name board, lamps
for (const s of [1, -1]) K.in(0, 0, s * 52.2, s > 0 ? 0 : Math.PI, () => {
  const g = ground(0, s * 51);
  for (const x of [-2.95, 2.95]) { K.box(x - 0.3, x + 0.3, g - 2, TOP - 2.1, -0.4, 0.4, '#7a3b2c'); K.box(x - 0.42, x + 0.42, g - 0.3, g + 0.9, -0.52, 0.52, '#a19a8c'); for (let i = 0; i < 4; i++) K.box(x - 0.33, x + 0.33, g + 2 + i * 1.3, g + 2.12 + i * 1.3, -0.43, 0.43, '#d2a94a', 'nsewtb'); }
  K.box(-4.6, 4.6, TOP - 2.9, TOP - 0.7, -0.35, 0.45, '#8c2f24', 'nsewtb');
  K.box(-4.75, 4.75, TOP - 0.7, TOP - 0.5, -0.5, 0.6, '#d2a94a', 'nsewtb'); K.box(-4.75, 4.75, TOP - 3.05, TOP - 2.88, -0.5, 0.6, '#d2a94a', 'nsewtb');
  const P = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [Math.cos(t) * 4.3, TOP - 0.5 + Math.sin(t) * 1.75]; });
  for (let i = 0; i < 8; i++) { const a = P[i], c = P[i + 1]; for (const z of [0.3, -0.2]) K.t([0, TOP - 0.5, z], [...a, z], [...c, z], '#d9c9a0', 0.95 + (i % 2) * 0.08); K.q([...a, 0.42], [...a, -0.32], [...c, -0.32], [...c, 0.42], '#8c2f24'); }
  K.sign('춘천중앙시장', 0, TOP - 2.42, 1.22, 0.47, '#fff1cc', { glow: true, weight: 0.075, gap: 0.12 });
  K.sign('낭만시장', 0, TOP - 0.2, 0.86, 0.33, '#8c2f24', { weight: 0.085 });
  for (const x of [-3.6, 3.6]) { K.cyl(x, 0.75, TOP - 3.6, TOP - 3.1, 0.2, 0.26, 6, '#33302c'); K.glow([x - 0.16, TOP - 3.95, 0.92], [x + 0.16, TOP - 3.95, 0.92], [x + 0.16, TOP - 3.6, 0.92], [x - 0.16, TOP - 3.6, 0.92], '#ffe2a0'); }
});
await K.save('chuncheon-jungang-market');
