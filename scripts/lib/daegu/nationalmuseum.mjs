// Daegu National Museum: low red-brown brick blocks around a glazed entrance hall, stone pagoda on the lawn.
import { createLeveled, addBox, addStrut, addTaperedBox, ribbon } from '../leveled-kit.mjs';
import { roofRim, block, doors, edge, walls, slab, rectOf, grow, loft, GLASS, GLOW } from './facade.mjs';
import { steps } from './shapes.mjs';

const A = .2205, c = Math.cos(A), q = Math.sin(A), at = (p, r) => [p * c - r * q, p * q + r * c]; // p east, r south
const F = -1.4; // ground floor; the lawn on the east lies 2 to 4 m under the origin
export function nationalMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .88, metal: .02 }, emissive: [1, .88, .66] }), { b, d } = L;
  const C = { brick: 0x82594b, brick2: 0x755045, brick3: 0x906857, cap: 0xc2bcb0, stone: 0xa7a297, glass: 0x4b5c66, frame: 0x5d6163, roof: 0x8f8c86, metal: 0x6d7a78, gran: 0xaaa79f };
  const P = (p, y, r) => { const [x, z] = at(p, r); return [x, y, z]; };
  // Brick wall: soldier courses, shallow piers and joints up close.
  const brick = (e, y0, y1, { pier = 6.2, s0 = 0, s1 = e.len, slit = null } = {}) => {
    e.quad(b, s0, s1, y0, y1, 0, C.brick); const n = Math.max(1, Math.round((s1 - s0) / pier)), w = (s1 - s0) / n;
    for (let k = 0; k <= n; k++) { const s = Math.min(s1 - .45, Math.max(s0 + .45, s0 + k * w)); e.bar(b, s - .45, s + .45, y0, y1 - .9, 0, .35, C.brick2); }
    e.bar(b, s0, s1, y1 - .9, y1, 0, .45, C.cap); e.bar(b, s0, s1, F + 4.6, F + 5, 0, .18, C.brick3); e.quad(b, s0, s1, y0, F, .4, C.stone); b.pushQuad(0, e.p(s0, F, 0), e.p(s0, F, .4), e.p(s1, F, .4), e.p(s1, F, 0), C.stone, [0, 1, 0]);
    for (let y = F + .5; y < y1 - 1; y += .5) e.quad(d, s0, s1, y, y + .035, .02, 0x6b483d);
    for (let k = 0; k < n; k++) { const m = s0 + (k + .5) * w; if (!slit?.(k)) continue; e.quad(b, m - .7, m + .7, F + 5.6, y1 - 1.5, .03, C.glass, GLASS); e.bar(b, m - .9, m + .9, F + 5.35, F + 5.6, 0, .2, C.cap); e.quad(d, m - .04, m + .04, F + 5.6, y1 - 1.5, .07, C.frame); e.quad(d, m - .7, m + .7, F + 7.2, F + 7.28, .07, C.frame); }
  };
  // Blocks from the mapped outline: north and south galleries, hall between, two annexes.
  const B = [
    [rectOf(at, -33, 21.6, -60, -14.6), 8.4, 0], [rectOf(at, -32, 21.2, 12.6, 42), 8.4, 1], [rectOf(at, -27.6, -8.8, -79, -60), 5.4, 2], [rectOf(at, -6.4, 21.1, 42, 70.5), 6.4, 3],
  ];
  // Rings run north, east, south, west.
  for (const [ring, top, id] of B) {
    walls(ring, (e, i) => brick(e, -10, top, { slit: k => (i === 1 ? k % 2 === 1 : i === 3 ? k % 3 === 1 : id > 1 && k % 2 === 0) }));
    roofRim(b, ring, top, { hex: C.cap, top: C.roof, out: .45, rise: .5 });
  }
  // Low hipped metal roofs over the galleries, set back behind the parapet.
  const hip = (p0, p1, r0, r1, y0, y1, k) => { const o = rectOf(at, p0, p1, r0, r1), i = rectOf(at, p0 + k, p1 - k, r0 + k, r1 - k); loft(b, o, y0, i, y1, C.metal); slab(b, i, y1, C.metal); const n = 14; for (let j = 1; j < n; j++) { const p = p0 + (p1 - p0) * j / n, m = Math.max(p0 + k, Math.min(p1 - k, p)); for (const [ro, ri] of [[r0, r0 + k], [r1, r1 - k]]) ribbon(d, [P(p, y0 + .08, ro), P(m, y1 + .08, ri)], .12, 0x5c6866); } return i; };
  for (const [r0, r1] of [[-56, -18], [16, 38]]) { const i = hip(-28, 17, r0, r1, 8.4, 11, 9); block(b, grow(i, -2.5), 11, 12.3, 0x71868f, { top: C.glass }); walls(grow(i, -2.5), e => { for (let k = 0; k <= 6; k++) { const s = Math.min(e.len - .08, Math.max(.08, e.len * k / 6)); e.quad(b, s - .08, s + .08, 11, 12.3, .04, C.cap); } }); }
  // Entrance hall: taller glass box, brick towers each side.
  const H = rectOf(at, -24, 17, -14, 12); walls(H, (e, i) => {
    if (i === 0 || i === 2) return e.quad(b, 0, e.len, -10, 11.6, 0, C.brick);
    e.quad(b, 0, e.len, -10, F, 0, C.stone); e.quad(b, 0, e.len, F, 10.4, 0, C.glass, GLASS); e.quad(b, 0, e.len, 10.4, 11.6, 0, C.cap); const n = 8;
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .1, Math.max(.1, e.len * k / n)); e.bar(b, s - .1, s + .1, F, 10.4, 0, .3, C.frame); if (k < n) e.quad(d, s + 1.6, s + 1.66, F, 10.4, .08, C.frame); }
    for (const y of [1.2, 4.4, 7.4]) e.bar(b, 0, e.len, y, y + .2, 0, .2, C.frame); for (const y of [-.6, 2.8, 5.9, 8.9]) e.quad(d, 0, e.len, y, y + .06, .08, C.frame);
    for (let k = 1; k < n; k += 2) e.quad(b, e.len * k / n + .3, e.len * (k + 1) / n - .3, 6.7, 7.2, .22, 0xe6dcc4, GLOW);
    if (i !== 1) return;
    doors(L, { ...e }, 13, 9, F, 2.7, .35);
    // Porch: broad concrete lid on four brick piers, wide steps.
    e.bar(b, 1.5, 24.5, F + 4.4, F + 5.4, .3, 10, C.cap); e.bar(b, 1.2, 24.8, F + 5.4, F + 5.7, .3, 10.3, C.cap); for (const s of [3, 9, 17, 23]) { e.bar(b, s - .75, s + .75, -10, F + 4.4, 7.8, 9.3, C.brick2); for (const k of [-.75, .75]) d.pushQuad(0, e.p(s + k, F + .5, 9.3), e.p(s + k, F + .7, 9.3), e.p(s + k, F + .7, 7.8), e.p(s + k, F + .5, 7.8), C.cap); }
    for (let k = 0; k < 3; k++) e.bar(b, 5.4 + k * 6.2, 7.2 + k * 6.2, F + 4.32, F + 4.4, 4, 4.5, 0xe6dcc4, GLOW);
    e.bar(b, 0, 26, -10, F, 0, 11.5, C.stone); steps(b, e, 1, 25, F, 9, { o: 11.5, rise: .16, run: .42, hex: 0xb0aba0 });
    for (const s of [1, 13, 25]) for (const h of [.5, .95]) ribbon(d, [e.p(s, F + h, 11.4), e.p(s, F + h - 1.44, 15.3)], .05, C.frame);
    L.porch = [e.p(0, 0, 0), e.p(26, 0, 0), e.p(26, 0, 11.5), e.p(0, 0, 11.5)].map(v => [v[0], v[2]]);
  });
  roofRim(b, H, 11.6, { hex: C.cap, top: C.roof, out: .7, rise: .5 });
  for (const r of [-16.6, 14.6]) { const t = rectOf(at, 13.5, 24.6, r - 2.6, r + 2.6); walls(t, e => { e.quad(b, 0, e.len, -10, 13.4, 0, C.brick2); e.bar(b, 0, e.len, 12.4, 13.4, 0, .3, C.cap); for (let y = F + .5; y < 12; y += .5) e.quad(d, 0, e.len, y, y + .035, .02, 0x64443b); }); slab(b, grow(t, .3), 13.4, C.cap); }
  { const e = edge(at(24.6, 12), at(24.6, 17.2), 1); e.quad(b, 1.1, 4.1, 3.5, 10.5, e.p(0, 0, 1)[0] > e.p(0, 0, 0)[0] ? .06 : -.06, 0xb9a98a); } // blank banner
  // Five storey granite pagoda moved here from Jeongdosa temple site.
  { const [x, z] = at(43, 24), y0 = -4.1; const bx = (h, y, t, hex = C.gran) => addBox(b, x - h, x + h, y, y + t, z - h, z + h, hex); bx(2.6, y0 - 3, 3.25, C.stone); bx(1.25, y0 + .25, .3); bx(1, y0 + .55, .75); bx(1.2, y0 + 1.3, .18); bx(.85, y0 + 1.48, .7); bx(1.12, y0 + 2.18, .18); let y = y0 + 2.36;
    [[.62, .8], [.54, .36], [.47, .32], [.4, .28], [.34, .25]].forEach(([w, h], k) => { bx(w, y, h); y += h; for (let j = 0; j < 3; j++) addBox(d, x - w - .06 - j * .06, x + w + .06 + j * .06, y + j * .05 - .1, y + j * .05 - .05, z - w - .06 - j * .06, z + w + .06 + j * .06, 0x9b988f); const e = w + .36; addBox(b, x - e, x + e, y, y + .1, z - e, z + e, C.gran); addTaperedBox(b, x - e, x + e, z - e, z + e, x - w + .06, x + w - .06, z - w + .06, z + w - .06, y + .1, y + .34, 0x9f9c94); y += .34; }); bx(.14, y, .4);
    for (const [a, r] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const w = 2.5; ribbon(d, [[x + a * w - r * w, y0 + .8, z + r * w + a * w], [x + a * w + r * w, y0 + .8, z + r * w - a * w]], .05, C.frame); addStrut(d, [x + a * w - r * w, y0, z + r * w + a * w], [x + a * w - r * w, y0 + .85, z + r * w + a * w], .04, C.frame); } }
  const r1 = v => +v.toFixed(1), ring = r => r.map(p => p.map(r1));
  L.coll = [...B.map(([r, h]) => ({ pts: ring(r), h })), { pts: ring(H), h: 11.6 }]; { const [x, z] = at(43, 24); L.coll.push([r1(x - 1.3), r1(x + 1.3), r1(z - 1.3), r1(z + 1.3), 1]); }
  L.plat = [{ pts: ring(L.porch), h: F }];
  L.site = [at(-34, -66), at(-28.6, -66), at(-28.6, -80), at(-8, -80), at(-8, -68), at(23, -61), at(23, 72), at(-7, 72), at(-7, 47), at(-34, 43)];
  return L;
}
