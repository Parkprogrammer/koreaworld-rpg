// Rest stop of the national bike path at the Gangjeong end of the Gangjeong Goryeong weir:
// red stamp booth, small guide house, shade roof, racks with bikes, map board, air pump.
// Place between the riverside path and the weir bridge from the map; the furniture is estimated.
// Frame: +z faces the riverside path, x along it.
import { createLeveled, addBox, addStrut, ribbon, edge, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, tone, strip } from './hanok.mjs';
import { write, textWidth } from './letters.mjs';

export const F = { ry: 2.753 };
const RED = 0xb23a30, WHITE = 0xd6d5d0, STEEL = 0x8d9598, DARK = 0x3f464a, WOOD = 0x9b7450, PAVE = 0xa9a599, GL = 0x62808a, LIT = 0xb9b59f, BLUE = 0x2f6fae;

/** Four faces of a box as outward edges: front, right, back, left. */
const faces = (x0, x1, z0, z1) => [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].map(([p, q], i) => { const e = edge(p, q, 1), n = [[0, 1], [1, 0], [0, -1], [-1, 0]][i], a = e.p(0, 0), b = e.p(0, 0, 1); return (b[0] - a[0]) * n[0] + (b[2] - a[2]) * n[1] > 0 ? e : edge(p, q, -1); });

function bike({ b, d }, x, z, hex) { // Standing across the rack, about 1.7 m long.
  for (const zz of [-.52, .52]) { const n = 12, r = .34, P = (a, q) => [x, .36 + Math.sin(a) * q, z + zz + Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; (i % 1 ? d : b).pushQuad(0, P(a, r), P(c, r), P(c, r - .045), P(a, r - .045), 0x2d3032, [1, 0, 0]); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ribbon(d, [P(a, r), P(a + Math.PI, r)], .012, 0x9a9fa1, { across: [0, Math.cos(a), -Math.sin(a)] }); } }
  const S = [x, .82, z - .16], C = [x, .34, z - .06], H = [x, .84, z + .36], R = [x, .36, z - .52], W = [x, .36, z + .52];
  for (const [p, q] of [[S, C], [S, H], [C, H], [R, C], [R, S], [H, W]]) addStrut(b, p, q, .022, hex);
  addStrut(d, S, [x, .98, z - .2], .015, DARK); addBox(d, x - .07, x + .07, .97, 1.02, z - .32, z - .08, 0x26282a); addStrut(d, H, [x, 1, z + .32], .016, DARK); addStrut(d, [x - .24, 1.02, z + .34], [x + .24, 1.02, z + .34], .016, 0x26282a); addBox(d, x - .1, x + .1, .3, .36, z - .1, z - .02, STEEL);
}

export function gangjeong() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .84, .58], seed: 12 });
  place(L, F, L => {
    const { b, d } = L;
    // Block paving with a kerb and the blue guide line of the national route.
    addBox(b, -14, 14, -1.6, .08, -5.6, 7.2, PAVE); addBox(b, -14.2, 14.2, -1.6, .13, -5.8, -5.6, 0xb9b4a8); for (const s of [-1, 1]) addBox(b, s > 0 ? 14 : -14.2, s > 0 ? 14.2 : -14, -1.6, .13, -5.6, 7.2, 0xb9b4a8);
    for (let i = -13; i < 14; i += 2) b.pushQuad(0, [i, .09, -5.6], [i + 1, .09, -5.6], [i + 1, .09, 5.2], [i, .09, 5.2], tone(PAVE, .93), [0, 1, 0]);
    for (let k = 0; k < 10; k++) d.pushQuad(0, [-14, .1, -5 + k * 1.05], [14, .1, -5 + k * 1.05], [14, .1, -4.97 + k * 1.05], [-14, .1, -4.97 + k * 1.05], 0x86827a, [0, 1, 0]);
    b.pushQuad(0, [-14, .1, 6.1], [14, .1, 6.1], [14, .1, 6.25], [-14, .1, 6.25], BLUE, [0, 1, 0]);
    // Guide house: timber slats, glass front, one thin sloping roof over a deck.
    const x0 = -12, x1 = -2.4, z0 = -4.6, z1 = .4, y = .45, h0 = 3.1, h1 = 3.7;
    addBox(b, x0 - .3, x1 + .3, -1, y, z0 - .2, z1 + 2.2, 0x8a6b4c); for (let i = 0; i < 14; i++) d.pushQuad(0, [x0 - .3, y + .01, z1 + .1 + i * .15], [x1 + .3, y + .01, z1 + .1 + i * .15], [x1 + .3, y + .01, z1 + .115 + i * .15], [x0 - .3, y + .01, z1 + .115 + i * .15], 0x5c4632, [0, 1, 0]);
    addBox(b, x0 + .6, x1 - .6, -.6, .24, z1 + 2.2, z1 + 2.6, 0x7d6044);
    const [f, r, k, l] = faces(x0, x1, z0, z1);
    f.quad(b, 0, f.len, y, y + h1, 0, 0x5a4a3a); k.quad(b, 0, k.len, y, y + h0, 0, WOOD);
    for (const [e, s] of [[r, 1], [l, -1]]) { const q = e.p(0, 0)[2] > e.p(e.len, 0)[2]; b.pushQuad(0, e.p(0, y), e.p(e.len, y), e.p(e.len, y + (q ? h0 : h1)), e.p(0, y + (q ? h1 : h0)), WOOD, [s, 0, 0]); for (let i = 1; i < 24; i++) { const t = i / 24, s0 = t * e.len, top = y + (q ? h1 + (h0 - h1) * t : h0 + (h1 - h0) * t); e.quad(d, s0 - .03, s0 + .03, y, top, .04, tone(WOOD, i % 2 ? .78 : 1.12)); } }
    for (let i = 1; i < 44; i++) k.quad(d, i * k.len / 44 - .03, i * k.len / 44 + .03, y, y + h0, .04, tone(WOOD, i % 2 ? .78 : 1.12));
    k.quad(b, 2, 4, y + 1.2, y + 2.2, .05, GL, GLASS);
    for (let i = 0; i < 6; i++) { const w = f.len / 6, on = i === 1 || i === 2 || i === 4; f.quad(b, i * w + .07, (i + 1) * w - .07, y + .1, y + 2.5, .03, on ? LIT : GL, on ? GLOW : GLASS); f.quad(b, i * w + .07, (i + 1) * w - .07, y + 2.62, y + h1 - .15, .03, tone(GL, .9), GLASS); f.bar(d, i * w - .05, i * w + .05, y, y + h1, 0, .1, DARK); if (i === 2 || i === 3) f.bar(d, i === 2 ? (i + 1) * w - .3 : i * w + .22, i === 2 ? (i + 1) * w - .24 : i * w + .28, y + .9, y + 1.5, .06, .14, STEEL); }
    f.bar(b, 0, f.len, y + 2.5, y + 2.62, 0, .1, DARK);
    { const a = [x0 - .7, x1 + .7], P = (x, z, u) => [x, y + h0 + (h1 - h0) * (z - z0) / (z1 - z0) + u, z], za = z0 - .5, zb = z1 + 2.3; b.pushQuad(0, P(a[0], za, .24), P(a[1], za, .24), P(a[1], zb, .24), P(a[0], zb, .24), 0x7d8587, [0, 1, 0]); b.pushQuad(0, P(a[0], za, 0), P(a[1], za, 0), P(a[1], zb, 0), P(a[0], zb, 0), 0xa98660, [0, -1, 0]);
      for (const z of [za, zb]) b.pushQuad(0, P(a[0], z, 0), P(a[1], z, 0), P(a[1], z, .24), P(a[0], z, .24), WHITE, [0, 0, z > 0 ? 1 : -1]); for (const x of a) b.pushQuad(0, P(x, za, 0), P(x, zb, 0), P(x, zb, .24), P(x, za, .24), WHITE, [x > -7 ? 1 : -1, 0, 0]);
      for (let i = 1; i < 18; i++) { const x = a[0] + (a[1] - a[0]) * i / 18; addStrut(d, P(x, za, .26), P(x, zb, .26), .025, 0x6a7275); }
      for (const x of [x0 + .3, (x0 + x1) / 2, x1 - .3]) addStrut(b, [x, y, zb - .4], P(x, zb - .4, 0), .06, DARK); }
    // Red stamp booth, open to the path.
    { const bx = 1.1, bz = 2.2, w = .62; addBox(b, bx - w - .1, bx + w + .1, -.5, .2, bz - w - .1, bz + w + .1, 0x9d998f);
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addBox(b, bx + i * w - .06, bx + i * w + .06, .2, 2.5, bz + j * w - .06, bz + j * w + .06, RED, 0, { top: false });
      addBox(b, bx - w - .14, bx + w + .14, 2.5, 2.95, bz - w - .14, bz + w + .14, RED, 0, { bottom: true }); addBox(b, bx - w + .05, bx + w - .05, 2.95, 3.06, bz - w + .05, bz + w - .05, tone(RED, .85));
      const F4 = faces(bx - w, bx + w, bz - w, bz + w);
      F4.forEach((e, i) => { if (!i) return; e.quad(b, .06, e.len - .06, .2, .95, 0, tone(RED, .92)); e.quad(b, .06, e.len - .06, .95, 2.5, -.02, i === 2 ? 0xc9c5b8 : GL, i === 2 ? 0 : GLASS); for (const u of [1.45, 1.95]) e.quad(d, .06, e.len - .06, u, u + .04, 0, RED); e.quad(d, e.len / 2 - .02, e.len / 2 + .02, .95, 2.5, 0, RED); });
      addBox(b, bx - .5, bx + .5, 1, 1.06, bz - .55, bz - .1, 0xc7c3b7, 0, { bottom: true }); addBox(d, bx - .3, bx - .12, 1.06, 1.16, bz - .42, bz - .24, 0x2f3437); addBox(d, bx + .08, bx + .34, 1.06, 1.09, bz - .45, bz - .22, BLUE); addBox(d, bx - .32, bx + .32, 1.4, 2.1, bz - .57, bz - .55, 0xe0ddd0);
      b.pushQuad(GLOW, [bx - .3, 2.48, bz - .3], [bx + .3, 2.48, bz - .3], [bx + .3, 2.48, bz + .3], [bx - .3, 2.48, bz + .3], 0xd8d2b8, [0, -1, 0]);
      const size = .26, tw = textWidth('인증센터', size), front = faces(bx - w - .14, bx + w + .14, bz - w - .14, bz + w + .14); for (const i of [0, 1, 3]) { const e = front[i], a = e.p(0, 0), c = e.p(e.len, 0), out = e.p(0, 0, 1), rx = [-(out[2] - a[2]), out[0] - a[0]], flip = (c[0] - a[0]) * -rx[0] + (c[2] - a[2]) * -rx[1] < 0; write(i ? d : b, e, '인증센터', { s: flip ? e.len / 2 + tw / 2 : e.len / 2 - tw / 2, dir: flip ? -1 : 1, y: 2.6, size, o: .015, hex: 0xe6e2d6 }); } }
    // Shade roof on two bent frames, benches below.
    { const xa = 3.2, xb = 12.6, prof = [[-3.6, 2.7], [-2.2, 3.15], [-.6, 3.35], [1, 3.3], [2.4, 3]]; for (let i = 0; i + 1 < prof.length; i++) { const [p, q] = [prof[i], prof[i + 1]]; for (const [u, hex, n] of [[.12, WHITE, 1], [0, 0xbfc0bb, -1]]) b.pushQuad(0, [xa, p[1] + u, p[0]], [xb, p[1] + u, p[0]], [xb, q[1] + u, q[0]], [xa, q[1] + u, q[0]], hex, [0, n, 0]); for (const x of [xa, xb]) b.pushQuad(0, [x, p[1], p[0]], [x, q[1], q[0]], [x, q[1] + .12, q[0]], [x, p[1] + .12, p[0]], WHITE, [x > 5 ? 1 : -1, 0, 0]); for (let j = 1; j < 8; j++) { const x = xa + (xb - xa) * j / 8; ribbon(d, [[x, p[1] + .13, p[0]], [x, q[1] + .13, q[0]]], .05, 0x9aa0a0, { across: [1, 0, 0] }); } }
      for (const p of [prof[0], prof.at(-1)]) b.pushQuad(0, [xa, p[1], p[0]], [xb, p[1], p[0]], [xb, p[1] + .12, p[0]], [xa, p[1] + .12, p[0]], WHITE, [0, 0, Math.sign(p[0])]);
      for (const x of [xa + 1, (xa + xb) / 2, xb - 1]) { addStrut(b, [x, 0, -2.9], [x, 2.9, -2.9], .07, DARK); strip(b, prof.map(([z, y]) => [x, y - .12, z]), .1, .11, DARK); addStrut(b, [x, 1.9, -2.9], [x, 3.12, -.8], .05, DARK); addBox(d, x - .16, x + .16, .08, .12, -3.06, -2.74, STEEL); }
      for (const x of [xa + 1.3, xa + 5.2]) { for (let i = 0; i < 3; i++) addBox(b, x, x + 2.9, .46, .5, -2.3 + i * .15, -2.17 + i * .15, WOOD, 0, { bottom: true }); for (const q of [.25, 2.65]) addBox(b, x + q - .04, x + q + .04, .08, .46, -2.28, -1.9, DARK, 0, { top: false }); } }
    // Racks and bikes.
    for (let i = 0; i < 7; i++) { const x = 4 + i * 1.25; tube(i % 2 ? d : b, [[x, .08, 1.7], [x, .72, 1.7], [x, .86, 1.85], [x, .86, 2.45], [x, .72, 2.6], [x, .08, 2.6]], .028, 0xaeb4b5, { sides: 4 }); }
    bike(L, 4.18, 2.15, 0x2f6fae); bike(L, 5.43, 2.15, 0xc9c6bd); bike(L, 9.18, 2.15, 0x2e3437); bike(L, 11.68, 2.15, 0xc27a2c);
    // Route map board, air pump, bollards and path lamps.
    { const x = -.9; for (const q of [-1, 1]) addBox(b, x - 1.3 + (q > 0 ? 2.52 : 0), x - 1.22 + (q > 0 ? 2.52 : 0), 0, 2.3, 4.32, 4.4, DARK); addBox(b, x - 1.22, x + 1.22, .85, 2.15, 4.33, 4.39, 0x35505c, 0, { bottom: true }); for (const [z, n] of [[4.4, 1], [4.32, -1]]) { b.pushQuad(0, [x - 1.12, .95, z], [x + 1.12, .95, z], [x + 1.12, 2.05, z], [x - 1.12, 2.05, z], 0xcfd4c4, [0, 0, n]); const riv = [[-1, 1.9], [-.6, 1.62], [-.35, 1.7], [0, 1.4], [.4, 1.36], [.7, 1.12], [1, 1.05]].map(([a, u]) => [x + a, u, z + n * .008]); ribbon(d, riv, .11, 0x6f9fc0); ribbon(d, riv.map(([a, u, w]) => [a, u + .1, w + n * .004]), .03, RED); } }
    addBox(b, 2.9, 3.14, .08, 1.15, 3.9, 4.14, BLUE); addStrut(d, [3.14, .95, 4.02], [3.4, .2, 4.02], .015, 0x26282a); addBox(d, 2.94, 3.1, .8, .98, 4.14, 4.16, 0xd8d6d0);
    for (let i = 0; i < 6; i++) { const x = -12.5 + i * 5; if (i !== 2) { addBox(b, x - .08, x + .08, .08, .85, 5.4, 5.56, DARK); d.pushQuad(0, [x - .085, .66, 5.565], [x + .085, .66, 5.565], [x + .085, .76, 5.565], [x - .085, .76, 5.565], 0xd0c060, [0, 0, 1]); } }
    for (const x of [-13.4, 13.4]) { addStrut(b, [x, 0, 4.6], [x, 5, 4.6], .06, DARK); addStrut(b, [x, 4.95, 4.6], [x, 5.1, 5.7], .04, DARK); addBox(b, x - .14, x + .14, 5.06, 5.14, 5.3, 6, DARK); b.pushQuad(GLOW, [x - .11, 5.05, 5.34], [x + .11, 5.05, 5.34], [x + .11, 5.05, 5.96], [x - .11, 5.05, 5.96], 0xd8d2b8, [0, -1, 0]); }
  });
  return { L, coll: [[-12, -2.4, -4.6, .4, 4], [.4, 1.8, 1.5, 2.1, 3], [-2.2, .4, 4.2, 4.5, 2.2]].map(([a, c, e, g, h]) => ({ pts: boxPts(F, a, c, e, g), h })), poly: [[-15, -6.5], [15, -6.5], [15, 8], [-15, 8]].map(p => at(F, p)) };
}
