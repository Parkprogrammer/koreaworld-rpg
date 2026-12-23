// Jinyangho zoo in Jinju: the entrance on the park road, with the first cages behind it.
// Address (130, Namgang-ro 1beon-gil), a fountain inside, a guide map at the entrance and a tiger seated on
// a bench: https://xn--ok0b236bp0a.com/place/11661 . Roads: OpenStreetMap (ODbL). Opened in 1986.
// Estimated: every size, the gate design, cage plan, aviary and colours. No survey or drawing was found.
import { createLeveled, lathe, tube, ribbon, addBox, addStrut, slab, ringArea, walls, surface, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, win, rail, plate, lamp, gable, steps, letters } from './common.mjs';

const STONE = 0xa39c8e, CON = 0xc2bdb1, GREEN = 0x4c6e55, CREAM = 0xd2c8b2, TIGER = 0xc9873f, DARK = 0x37332e;

function cage(L, x, w, z0, z1, h, k) {
  const { b, d } = L, n = Math.round(w / .5);
  // Barred front and sides on a low wall, flat mesh roof on beams.
  addBox(b, x, x + w, 0, .5, z0, z0 + .2, CON);
  for (const y of [1.6, h]) ribbon(b, [[x, y, z0 + .1], [x + w, y, z0 + .1]], .09, GREEN);
  for (let i = 0; i <= n; i++) ribbon(i % 2 ? d : b, [[x + w * i / n, .5, z0 + .1], [x + w * i / n, h, z0 + .1]], .035, GREEN, { across: [1, 0, 0] });
  for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * i / 5; ribbon(b, [[x, h, z], [x + w, h, z]], .07, GREEN, { across: [0, 0, 1] }); }
  for (let i = 1; i < n; i += 2) ribbon(d, [[x + w * i / n, h, z0], [x + w * i / n, h, z1]], .03, GREEN, { across: [1, 0, 0] });
  for (const q of [x, x + w]) addStrut(b, [q, 0, z0 + .1], [q, h + .05, z0 + .1], .07, GREEN);
  // Dry branches and a shelf inside, a name board in front.
  if (k % 2) { tube(b, [[x + 1, 0, z1 - 1.4], [x + 1.6, 1.5, z1 - 1.7], [x + 3, 2.4, z1 - 1.2]], t => .13 - .07 * t, 0x7d6a55, { sides: 5 }); tube(b, [[x + 1.6, 1.5, z1 - 1.7], [x + 1.2, 2.6, z1 - 2]], .05, 0x7d6a55, { sides: 4 }); }
  else { plate(b, x + .5, x + w - .6, 1.3, 1.42, z1 - 1.1, z1 - .1, 0x8f7452); addBox(b, x + w - 1.8, x + w - .8, 0, .55, z1 - 2, z1 - 1.3, STONE); }
  const e = north(x + w / 2 - .5, x + w / 2 + .5, z0 - .5);
  for (const q of [x + w / 2 - .4, x + w / 2 + .4]) ribbon(b, [[q, 0, z0 - .46], [q, 1.1, z0 - .46]], .05, DARK, { across: [1, 0, 0] });
  e.quad(b, 0, 1, .75, 1.25, 0, 0xb9a06e); e.quad(d, .08, .92, .82, 1.18, .02, 0xd8d2bf);
}

export function zooJinju() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 }, emissive: [1, .84, .58] }), { b, d } = L;
  // Paved terrace held by a stone wall on the downhill side.
  const ring = [[-17, -13], [21, -13], [21, 11], [-17, 11]];
  slab(b, ring, .06, 0x98938a);
  walls(ring, e => { for (let y = -9; y < 0; y += 3) e.quad(b, 0, e.len, y, y + 3.06 - (y === -3 ? 0 : .06), 0, y === -6 ? 0x968f82 : STONE); });
  walls([[-16.9, -12.9], [20.9, -12.9], [20.9, 10.9], [-16.9, 10.9]], (e, i) => { if (i === 0) return; e.bar(b, 0, e.len, .06, .42, -.2, .16, CON); });
  for (let i = 0; i < 9; i++) for (const e of [south(-17, 21, 11)]) e.quad(d, i * 4.2 + 1, i * 4.2 + 1.08, -6, 0, .02, 0x7f786c);
  for (let i = 1; i < 10; i++) plate(d, -17 + i * 3.8 - .02, -17 + i * 3.8 + .02, .05, .068, -12.8, -4, 0x8d877b);
  rail(L, [[-16.8, .42, -12], [-16.8, .42, 10.8], [20.8, .42, 10.8], [20.8, .42, -12]], { h: 1.1, gap: 2.4, hex: GREEN, mid: 1 });

  // Entrance: two stone clad piers and a curved sign beam, letters in relief.
  for (const x of [-6.4, 4.2]) {
    addBox(b, x, x + 2.2, -1, 4.6, -11.6, -9.6, STONE);
    for (let r = 0; r < 9; r++) for (const e of [north(x, x + 2.2, -11.6), south(x, x + 2.2, -9.6), east(-11.6, -9.6, x + 2.2), west(-11.6, -9.6, x)])
      for (let c = 0; c < 3; c++) { const s = c * .74 + (r % 2 ? .1 : .02), q = [0x8f887a, 0xb1aa9b, 0x9a8f7c, 0xa8a59b][(r * 5 + c * 3) % 4]; if (s + .62 < e.len + .01) e.quad(c + r & 1 ? b : d, s, s + .62, r * .5 + .1, r * .5 + .53, .015, q); }
    plate(b, x - .15, x + 2.35, 4.6, 4.85, -11.75, -9.45, CON);
  }
  const arc = t => 5.35 + 1.3 * Math.sin(Math.PI * t), N = 14, X = t => -6.9 + 13.8 * t;
  for (let i = 0; i < N; i++) {
    const [p, q] = [i / N, (i + 1) / N];
    for (const [z, n] of [[-11.1, -1], [-10.1, 1]]) b.pushQuad(0, [X(p), 4.85, z], [X(q), 4.85, z], [X(q), arc(q), z], [X(p), arc(p), z], GREEN, [0, 0, n]);
    b.pushQuad(0, [X(p), arc(p), -11.2], [X(q), arc(q), -11.2], [X(q), arc(q), -10], [X(p), arc(p), -10], CREAM, [0, 1, 0]);
    for (const z of [-11.21, -9.99]) b.pushQuad(0, [X(p), arc(p) - .22, z], [X(q), arc(q) - .22, z], [X(q), arc(q), z], [X(p), arc(p), z], CREAM, [0, 0, Math.sign(z + 10.6)]);
  }
  b.pushQuad(0, [-6.9, 4.86, -11.1], [6.9, 4.86, -11.1], [6.9, 4.86, -10.1], [-6.9, 4.86, -10.1], CREAM, [0, -1, 0]);
  for (const x of [-6.9, 6.9]) b.pushQuad(0, [x, 4.85, -11.1], [x, 5.35, -11.1], [x, 5.35, -10.1], [x, 4.85, -10.1], GREEN, [Math.sign(x), 0, 0]);
  letters(b, north(-6.9, 6.9, -11.1), '동물원', 6.9, 5.08, 1.15, 0xdad5c6, .05);
  letters(b, south(-6.9, 6.9, -10.1), '동물원', 6.9, 5.08, 1.15, 0xdad5c6, .05);
  for (const x of [-3, 0, 3]) lamp(b, x, 4.78, -10.6, 0xd8c69c, .13);
  // Turnstile rails in the opening.
  for (const x of [-2.4, 0, 2.4]) { addBox(b, x - .12, x + .12, 0, 1, -11.4, -9.8, 0x8d9699); ribbon(d, [[x + .12, .85, -10.6], [x + .8, .85, -10.6]], .05, 0xb4babb); }

  // Ticket office beside the gate.
  addBox(b, 7.2, 11.6, -1, 3, -11.8, -8.4, CREAM, 0, { top: false });
  for (const e of [north(7.2, 11.6, -11.8), south(7.2, 11.6, -8.4), east(-11.8, -8.4, 11.6), west(-11.8, -8.4, 7.2)]) e.quad(b, 0, e.len, 0, .7, .02, 0x8b6f56);
  gable(b, 7.2, 11.6, -11.8, -8.4, 3, 1.15, .5, 0x5c6a62, { wall: CREAM });
  const t = north(7.2, 11.6, -11.8);
  win(L, t, .5, 1.05, 1.4, 1.1, { glow: true }); win(L, t, 2.5, 1.05, 1.4, 1.1);
  t.bar(b, .3, 4.1, .92, 1.02, 0, .35, CON);
  win(L, east(-11.8, -8.4, 11.6), 1, 1.1, 1.3, 1); south(7.2, 11.6, -8.4).quad(b, 1.6, 2.5, .06, 2.1, .03, 0x6b5a48); win(L, west(-11.8, -8.4, 7.2), 1, 1.1, 1.3, 1);

  // Guide map board and the tiger on its bench (both in visitor notes).
  for (const x of [-13, -10.4]) addStrut(b, [x, 0, -10.5], [x, 2.5, -10.5], .07, 0x6f5a45);
  gable(b, -13.1, -10.3, -10.8, -10.2, 2.5, .3, .15, 0x5b4c3d, { t: .06 });
  plate(b, -12.95, -10.45, .9, 2.35, -10.56, -10.44, 0x6f5a45);
  for (const e of [north(-12.85, -10.55, -10.56), south(-12.85, -10.55, -10.44)]) { e.quad(b, 0, 2.3, 1, 2.25, .01, 0xb9c4a2); e.quad(d, .3, 2, 1.3, 1.36, .02, 0xd9d3c0); e.quad(d, .9, .96, 1.1, 2.1, .02, 0xd9d3c0); e.quad(d, 1.2, 1.8, 1.55, 1.95, .02, 0x7f9aa0); e.quad(d, .3, .7, 1.6, 2, .02, 0x7b9464); }
  place(L, { x: -10.5, y: .06, z: -5.4, ry: 2.8 }, () => {
    plate(b, -1.3, 1.3, .4, .48, -.25, .3, 0x8a6a48); plate(b, -1.3, 1.3, .6, .95, -.36, -.3, 0x8a6a48);
    for (const x of [-1.1, 1.1]) addBox(b, x - .05, x + .05, 0, .9, -.34, .25, 0x55585a);
    const ball = (x, y, z, r, k, hex, s = 9, q = b) => surface(q, (u, v) => { const a = u * 2 * Math.PI, p = (v - .5) * Math.PI; return [x + r * Math.cos(p) * Math.cos(a), y + r * k * Math.sin(p), z - r * Math.cos(p) * Math.sin(a)]; }, s, 6, hex);
    ball(.45, .95, .02, .36, 1.35, TIGER); ball(.45, 1.6, .08, .29, .95, TIGER);
    ball(.45, 1.5, .33, .12, .8, 0xd8d2c4, 6); ball(.45, .92, .16, .27, 1.5, 0xd8d2c4, 7);
    for (const k of [-1, 1]) { ball(.45 + k * .2, 1.85, .05, .09, 1, TIGER, 6); tube(b, [[.45 + k * .3, 1.2, .1], [.45 + k * .42, .8, .3], [.45 + k * .3, .55, .45]], .1, TIGER, { sides: 6 }); tube(b, [[.45 + k * .18, .58, .2], [.45 + k * .2, .55, .6], [.45 + k * .2, .08, .62]], .13, TIGER, { sides: 6 }); ball(.45 + k * .1, 1.66, .34, .035, 1, DARK, 5, d); for (let i = 0; i < 3; i++) ribbon(d, [[.45 + k * .1, 1.75 + i * .05, .33 - i * .04], [.45 + k * .22, 1.72 + i * .05, .26 - i * .04]], .02, DARK); }
    // Stripes round the back and sides.
    for (const [y, r] of [[.72, .3], [.92, .375], [1.12, .335], [1.52, .3], [1.68, .29]]) ribbon(b, Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (.93 + i * .228); return [.45 + Math.cos(a) * r, y + (i % 2) * .03, (y > 1.4 ? .08 : .02) + Math.sin(a) * r]; }), .05, DARK);
    ball(.45, 1.56, .44, .035, 1, DARK, 5, d);
  });

  // Fountain basin.
  lathe(b, 0, -3.2, [[2.6, 0], [2.6, .55], [2.35, .6], [2.25, .55], [2.25, .3]], CON, { sides: 20 });
  slab(b, Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10) * 2.25, -3.2 + Math.sin(i * Math.PI / 10) * 2.25]), .42, 0x6f8b90);
  lathe(b, 0, -3.2, [[.35, .3], [.2, .8], [.2, 1.2], [.95, 1.45], [1, 1.52], [.1, 1.4], [.08, 1.9], [0, 2]], CON, { sides: 12 });

  // Cage row along the back: one long keeper house with barred yards in front.
  addBox(b, -16.2, 9.8, -1, 3.1, 7.6, 10.4, CREAM, 0, { top: false });
  plate(b, -16.6, 10.2, 3.1, 3.4, 7.2, 10.7, 0x8f948f);
  const back = south(-16.2, 9.8, 10.4), front = north(-16.2, 9.8, 7.6);
  front.quad(b, 0, 26, 0, .9, .015, 0x9aa58c); back.quad(b, 0, 26, 0, .9, .015, 0x9aa58c);
  for (let i = 0; i < 5; i++) {
    const x = -16.2 + i * 5.2;
    front.quad(b, 26 - i * 5.2 - 3.2, 26 - i * 5.2 - 2, .06, 1.5, .02, 0x4b4a45);
    win(L, back, i * 5.2 + 1.6, 1.4, 1.6, .9, { glow: i === 1 });
    cage(L, x, 5.2, 2.6, 7.6, 3, i);
    if (i) addBox(b, x - .08, x + .08, 0, 3, 2.7, 7.6, CON);
  }
  rail(L, [[-16, .06, 1.2], [9.8, .06, 1.2]], { h: .9, gap: 2.2, hex: 0x6f5a45, mid: 1 });

  // Round bird aviary.
  const cx = 15.4, cz = 3, R = 4.6, S = 12;
  lathe(b, cx, cz, [[R + .12, -.5], [R + .12, .6], [R - .1, .6]], STONE, { sides: S, hard: true });
  const prof = [[R, .6], [R, 4], [R * .82, 5.4], [R * .45, 6.4], [.3, 6.8]];
  for (let i = 0; i < S; i++) {
    const a = i / S * 2 * Math.PI, m = a + Math.PI / S, w = a + 2 * Math.PI / S, at = (q, f) => prof.map(([r, y]) => [cx + Math.cos(q) * r * f, y, cz + Math.sin(q) * r * f]);
    ribbon(b, at(a, 1), .1, GREEN, { across: [-Math.sin(a), 0, Math.cos(a)] });
    ribbon(d, at(m, Math.cos(Math.PI / S)), .035, GREEN, { across: [-Math.sin(m), 0, Math.cos(m)] });
    for (const [r, y] of [[R, 1.7], [R, 2.85], [R, 4], [R * .82, 5.4], [R * .45, 6.4]]) ribbon(y === 1.7 || y === 2.85 ? d : b, [[cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx + Math.cos(w) * r, y, cz + Math.sin(w) * r]], .07, GREEN);
  }
  lathe(b, cx, cz, [[.5, 6.75], [.35, 7], [0, 7.5]], GREEN, { sides: 8 });
  tube(b, [[cx, 0, cz], [cx + .2, 2.2, cz - .2], [cx - .3, 4.2, cz]], t => .2 - .12 * t, 0x7d6a55, { sides: 6 });
  for (const [u, v] of [[1.6, 1.1], [-1.5, .9], [.4, -1.7]]) tube(b, [[cx + .1, 2.4, cz], [cx + u, 3.5, cz + v]], .05, 0x7d6a55, { sides: 4 });

  // Lamp posts and benches.
  for (const [x, z] of [[-15, -7], [12.6, -6.4]]) { addStrut(b, [x, 0, z], [x, 3.6, z], .06, 0x4a4f4c); lamp(b, x, 3.7, z, 0xdccfa9, .17); plate(b, x - .28, x + .28, 3.88, 3.94, z - .28, z + .28, 0x4a4f4c); }
  for (const x of [-6.2, 6]) { plate(b, x - .9, x + .9, .42, .5, -3.5, -3, 0x8a6a48); for (const k of [-.7, .7]) addBox(b, x + k - .05, x + k + .05, 0, .42, -3.45, -3.05, 0x55585a); }
  return L;
}
