// Water culture hall above Imha dam, Andong. The dam (73 m high, 515 m long,
// 1992) is published; the hall is not in OpenStreetMap, so its plan, height,
// roof, round lookout, terrace and colours are estimated. It stands on the level
// shoulder beside the end of the mapped access road, facing the lake.
import { createLeveled, addPolyFrustum, edge, lathe, ribbon, surface, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { LIT } from './block.mjs';
import { lamp, prism, rail, turned } from './parts.mjs';

const TAU = Math.PI * 2, A = -Math.PI / 5; // long axis runs north east
const C = Math.cos(A), S = Math.sin(A);
export const at = (s, t) => [s * C - t * S, s * S + t * C]; // t > 0 looks at the lake
const W = 0xd3d0c7, STONE = 0x9c968a, METAL = 0x7f97a3, FR = 0xc9ccca, G = 0x4a6273;
export const HALL = [at(-15, -6.5), at(11, -6.5), at(11, 6.5), at(-15, 6.5)], DRUM = at(13, 1.5);

export function imha() {
  const L = createLeveled({ flat: true, emissive: [1, .87, .65], matte: { rough: .66, metal: .08 } }), { b, d } = L;
  const yr = s => 8.1 + 1.25 * Math.sin((s + 15) / 26 * Math.PI * 1.55 + .25), n = 13;
  // Four walls; the long ones follow the wave of the roof.
  for (const t of [-6.5, 6.5]) {
    const front = t > 0, e = edge(at(-15, t), at(11, t), front ? -1 : 1), nrm = [front ? -S : S, 0, front ? C : -C];
    e.quad(b, 0, 26, -4, .45, .04, STONE);
    for (let i = 0; i < n; i++) {
      const s0 = i * 2, s1 = s0 + 2, y0 = yr(s0 - 15) - .1, y1 = yr(s1 - 15) - .1;
      const wall = (a, c, lo, hi0, hi1) => b.pushQuad(0, e.p(a, lo, 0), e.p(a, hi0, 0), e.p(c, hi1, 0), e.p(c, lo, 0), W, nrm);
      const open = front ? i > 1 && i < 12 : i % 3 !== 0;
      if (!open) { wall(s0, s1, .45, y0, y1); continue; }
      e.quad(b, s0, s1, 3.65, 4.55, 0, W);
      const gap = front ? .5 : 1.4, h0 = y0 - gap, h1 = y1 - gap, top = Math.min(h0, h1), lo = front ? 4.55 : 5, upper = front || top > 5.7;
      if (!front) { e.quad(b, s0, s1, .45, 1.3, 0, W); e.quad(b, s0, s1, 4.55, 5, 0, W); }
      e.quad(b, s0, s1, front ? .45 : 1.3, 3.65, -.2, G, GLASS);
      if (upper) {
        b.pushQuad(GLASS, e.p(s0, lo, -.2), e.p(s0, h0, -.2), e.p(s1, h1, -.2), e.p(s1, lo, -.2), G, nrm);
        b.pushQuad(0, e.p(s0, h0, 0), e.p(s0, y0, 0), e.p(s1, y1, 0), e.p(s1, h1, 0), W, nrm);
        b.pushQuad(0, e.p(s0, h0, 0), e.p(s0, h0, -.2), e.p(s1, h1, -.2), e.p(s1, h1, 0), W, [0, -1, 0]);
      } else wall(s0, s1, lo, y0, y1);
      e.bar(b, s0 - .06, s0 + .06, front ? .45 : 1.3, 3.65, -.2, .03, FR); if (upper) e.bar(b, s0 - .06, s0 + .06, lo, h0, -.2, .03, FR);
      e.quad(d, s0 + .97, s0 + 1.03, front ? .45 : 1.3, 3.65, -.15, FR); if (upper) e.quad(d, s0 + .97, s0 + 1.03, lo, (h0 + h1) / 2, -.15, FR);
      e.quad(d, s0, s1, 2.7, 2.76, -.15, FR);
      if (front ? [3, 4, 8].includes(i) : i === 7) e.quad(b, s0 + .15, s1 - .15, front ? .6 : 1.4, 2.6, -.17, LIT, GLOW);
    }
    for (const s of front ? [4, 24] : []) b.pushQuad(0, e.p(s, .45, 0), e.p(s, 7, 0), e.p(s, 7, -.2), e.p(s, .45, -.2), W);
    // Sun shade over the lower windows.
    if (front) e.bar(b, 3.6, 24.4, 3.75, 3.9, 0, 1.3, METAL);
  }
  for (const [s, k] of [[-15, -1], [11, 1]]) {
    const e = edge(at(s, -6.5), at(s, 6.5), k), y = yr(s) - .1;
    e.quad(b, 0, 13, -4, .45, .04, STONE); e.quad(b, 0, 13, .45, y, 0, k < 0 ? STONE : W);
    if (k < 0) { for (let j = 1; j < 13; j++) { e.quad(d, 0, 13, .45 + j * .58, .47 + j * .58, .012, 0x827c71); for (let q = 0; q < 8; q++) { const x = (q + (j % 2) * .5 + .3) * 1.55; e.quad(d, x, x + .02, .47 + (j - 1) * .58, .45 + j * .58, .012, 0x827c71); } }
      e.bar(b, 3.5, 9.5, 5, 6.2, 0, .14, 0x4f7387); }
  }
  // Wave roof with deep eaves, standing seams and a fascia.
  surface(b, (u, v) => { const s = -16.4 + u * 28.4, t = 8 - v * 16, [x, z] = at(s, t); return [x, yr(s) + .3, z]; }, 18, 1, METAL);
  for (const t of [-8, 8]) for (let i = 0; i < 18; i++) {
    const q = k => { const s = -16.4 + k / 18 * 28.4, [x, z] = at(s, t); return [x, yr(s) + .12, z]; };
    ribbon(b, [q(i), q(i + 1)], .38, FR);
    const under = (k, r) => { const s = -16.4 + k / 18 * 28.4, [x, z] = at(s, r); return [x, yr(s) - .08, z]; };
    b.pushQuad(0, under(i, t), under(i + 1, t), under(i + 1, Math.sign(t) * 6.4), under(i, Math.sign(t) * 6.4), 0xb4afa3, [0, -1, 0]);
  }
  for (const s of [-16.4, 12]) { const p = at(s, -8), q = at(s, 8); ribbon(b, [[p[0], yr(s) + .12, p[1]], [q[0], yr(s) + .12, q[1]]], .38, FR); }
  for (let i = 1; i < 36; i++) { const s = -16.4 + i / 36 * 28.4, p = at(s, -7.95), q = at(s, 7.95); ribbon(d, [[p[0], yr(s) + .34, p[1]], [q[0], yr(s) + .34, q[1]]], .08, 0x6d8490); }

  // Round lookout at the north east end.
  const [dx, dz] = DRUM, R = 5.4;
  lathe(b, dx, dz, [[R + .1, -4], [R + .1, .6]], STONE, { sides: 24 });
  for (const [y0, y1, r, h, g] of [[.6, 3.6, R - .15, G, 1], [3.6, 4.5, R, W], [4.5, 7.2, R - .15, G, 1], [7.2, 8.2, R, W], [8.2, 11.2, R - .15, 0x52707f, 1], [11.2, 11.6, R, W]]) lathe(b, dx, dz, [[r, y0], [r, y1]], h, { sides: 24, bucket: g ? GLASS : 0 });
  for (const y of [.6, 4.5, 8.2]) lathe(b, dx, dz, [[R, y], [R - .15, y + .01]], FR, { sides: 24 });
  addPolyFrustum(b, { cx: dx, cz: dz, y0: 11.6, y1: 11.95, r0: R + 1.3, r1: R + 1.45, sides: 24, hex: FR, capBot: true });
  addPolyFrustum(b, { cx: dx, cz: dz, y0: 11.95, y1: 12.9, r0: R + 1.2, r1: .3, sides: 24, hex: METAL });
  tube(b, [[dx, 12.8, dz], [dx, 14.6, dz]], .05, FR, { sides: 4 });
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24, c = Math.cos(a), s = Math.sin(a), p = y => [dx + c * (R - .06), y, dz + s * (R - .06)];
    for (const [y0, y1] of [[.6, 3.6], [4.5, 7.2], [8.2, 11.2]]) ribbon(i % 2 ? d : b, [p(y0), p(y1)], .1, FR, { across: [-s, 0, c] });
  }
  lathe(b, dx, dz, [[R - .1, 10.75], [R - .1, 11.1]], LIT, { sides: 24, bucket: GLOW });
  lathe(d, dx, dz, [[R - .05, 9.2], [R - .05, 9.26]], FR, { sides: 24 });

  // Terrace towards the lake with paving, rail and two broad steps.
  const deck = [at(-13, 6.5), at(12, 6.5), at(12, 12.6), at(-13, 12.6)];
  prism(b, deck, -4, .3, 0xa8a398);
  const e = edge(deck[3], deck[2], -1);
  for (let k = 1; k < 10; k++) { const p = at(-13 + k * 2.5, 6.7), q = at(-13 + k * 2.5, 12.4); ribbon(d, [[p[0], .312, p[1]], [q[0], .312, q[1]]], .05, 0x8b867b, { across: [C, 0, S] }); }
  const r3 = ([x, z], y = .3) => [x, y, z];
  rail(b, [r3(at(3, 12.4)), r3(at(11.8, 12.4)), r3(at(11.8, 7.8))], { gap: 2.2 }); rail(b, [r3(at(-12.8, 7)), r3(at(-12.8, 12.4)), r3(at(-3, 12.4))], { gap: 2.2 });
  e.bar(b, 10, 16, -3, .15, 0, .45, 0x9a958a); e.bar(b, 10, 16, -3, 0, .45, .9, 0x9a958a);
  // Doors with frames under the sun shade.
  const f = edge(at(-15, 6.5), at(11, 6.5), -1);
  f.bar(b, 11.6, 16.4, .3, 3.5, 0, 1, 0x5b6468); f.quad(b, 11.8, 16.2, .32, 3.2, 1.02, 0x5a7182, GLASS);
  for (const s of [11.8, 12.9, 14, 15.1, 16.2]) f.quad(d, s - .04, s + .04, .32, 3.2, 1.05, FR);
  f.quad(d, 11.8, 16.2, 2.45, 2.53, 1.05, FR); f.quad(b, 12, 16, 2.65, 3.1, 1.04, LIT, GLOW);
  // Water drop in steel on a low round basin, benches and lamps.
  const [wx, wz] = at(-8.5, 9.8);
  addPolyFrustum(b, { cx: wx, cz: wz, y0: .3, y1: .7, r0: 1.35, r1: 1.35, sides: 14, hex: STONE });
  lathe(b, wx, wz, [[.12, .7], [.55, 1], [.78, 1.45], [.72, 1.95], [.45, 2.6], [.18, 3.3], [.02, 4]], 0xa3b4bb, { sides: 12 });
  for (const s of [-3.8, 5.2, 8.2]) { const p = at(s, 11.2); turned(b, ...p, A, 1.7, .45, .68, .76, 0x8a6e52, { bottom: true }); for (const k of [-.6, .6]) { const q = at(s + k, 11.2); turned(d, ...q, A, .1, .4, .3, .68, 0x5b6468); } }
  for (const [s, t] of [[-11.6, 11.5], [10.8, 11.5]]) lamp(b, d, ...at(s, t), 4, { y: .3, a: A - Math.PI / 2 });
  return { L };
}
