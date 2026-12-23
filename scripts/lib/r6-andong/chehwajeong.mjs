// Chehwajeong pavilion, Pungsan, Andong. Published: built in 1761, raised two-storey pavilion of 3 by
// 2 bays, heated room in the middle bay with a small pane set in its door, wooden rooms on both sides
// with four-leaf doors that lift, veranda in front, curved-post railing on all four sides, round posts
// below and above, base of two tiers of natural stone, stone steps at the right bay, single wing
// brackets with bird heads; a square pond in front with three round islands (Encyclopedia of Korean
// Culture E0056928, ktriptips.com 1621549). Roof outline of 9.5 by 7.4 m, place and direction from
// the map footprint (ODbL). Estimated: hip and gable roof from general knowledge, bay widths, heights,
// pond size and level, planting, colours.
import { createLeveled, addBox, addPolyFrustum, addBlob, edge, lathe, GLASS, mulberry32 } from '../leveled-kit.mjs';
import { giwaRoof, body, steps, place, tone, outEdges, boxPts } from './hanok.mjs';
import { nameBoard, gyeja, fieldstone } from './temple.mjs';

export const F = { ry: .795 };
const W = 3.4, xs = [-W, -1.15, 1.15, W], zs = [-2.35, .75, 2.05], FL = 2.2, G = .3;
const P = { x0: -12.5, x1: 12.5, z0: 13, z1: 25.5, w: -3.25, e: -2.85 }, DY = -.9;
export function build() {
  const L = createLeveled({ seed: 17, matte: { rough: .9, metal: 0 }, glass: { rough: .12, metal: .1 } });
  place(L, { ...F, y: DY }, () => {
    const { b, d } = L, wood = 0x75624f, dark = 0x5b4a3b;
    // Two tiers of natural stone.
    fieldstone(b, edge([-6.6, 5], [6.6, 5], -1), { y0: -3, y1: -.35, row: .66, seed: 3 }); for (const s of [-1, 1]) fieldstone(b, edge([s * 6.6, 5], [s * 6.6, -4], -s), { y0: -3, y1: -.35, row: .85, seed: 6 + s });
    addBox(b, -6.6, 6.6, -.4, -.35, -4, 5.05, 0xa49a85);
    fieldstone(b, edge([-4.7, 3.55], [4.7, 3.55], -1), { y0: -.4, y1: G, row: .4, seed: 9 }); for (const s of [-1, 1]) fieldstone(b, edge([s * 4.7, 3.55], [s * 4.7, -3.8], -s), { y0: -.4, y1: G, row: .45, seed: 12 + s });
    addBox(b, -4.7, 4.7, G - .05, G, -3.8, 3.6, 0xaea48f);
    steps(b, 1.9, 3.4, 5, 8.6, -2.6, -.37, 6, 0x9f9788); steps(b, 2.05, 3.25, 2.95, 4.75, -.38, FL - .1, 8, 0xa49c8e);
    // Lower posts and floor.
    for (const x of xs) for (const z of zs) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .28, r0: .34, r1: .26, sides: 6, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .26, y1: FL - .1, r0: .18, r1: .17, sides: 7, hex: wood, capTop: false }); }
    // Heated room stands on a plastered fire chamber.
    addBox(b, -1.05, 1.05, G, FL - .2, -2.3, .7, 0xb5a78e); addBox(b, -.35, .35, G + .05, G + .6, .68, .72, 0x2f2a26);
    const R = .62, X = W + R, Z0 = zs[0] - .55, Z1 = zs[2] + R;
    addBox(b, -X, X, FL - .16, FL, Z0, Z1, 0x86725a, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .1, x + .1, FL - .38, FL - .16, Z0 + .1, Z1 - .1, dark, 0, { bottom: true, top: false });
    for (let i = 1; i < 16; i++) { const x = -X + i * 2 * X / 16; d.pushQuad(0, [x - .01, FL + .005, Z1], [x + .01, FL + .005, Z1], [x + .01, FL + .005, zs[1]], [x - .01, FL + .005, zs[1]], 0x5b4a39); }
    // Rooms, veranda posts.
    const head = FL + 2.3, opt = { paper: 0xd2c7ab, plaster: 0xcfc5b0, bars: 5 };
    body(L, { xs, zs: [zs[0], zs[1]], y0: FL, y1: head, r: .15, wood, base: .02, head: .24, footing: wood, opt: { ...opt, leaves: 4 }, round: 7, sides: { front: ['door', 'plaster', 'door'], back: ['plank', 'plaster', 'plank'], left: ['plank'], right: ['plank'] } });
    body(L, { xs, zs: [zs[1], zs[2]], y0: FL, y1: head, r: .15, wood, base: .02, head: .24, footing: wood, round: 7, sides: {} });
    const m = edge([-1.15, zs[1]], [1.15, zs[1]], -1); // middle door with the small pane
    m.quad(b, .45, 1.85, FL + .32, head - .26, .0, opt.paper); for (const s of [.45, 1.15, 1.85]) m.bar(b, s - .05, s + .05, FL + .22, head - .24, 0, .06, dark); for (const y of [FL + .24, head - .32]) m.bar(b, .4, 1.9, y, y + .1, 0, .06, dark);
    for (let k = 1; k < 10; k++) if (k !== 5) { const s = .45 + k * .14; m.quad(d, s - .012, s + .012, FL + .34, head - .3, .015, dark); } for (const y of [.7, 1.15, 1.6]) m.quad(d, .45, 1.85, FL + y, FL + y + .025, .02, dark);
    m.quad(b, .62, .98, FL + .85, FL + 1.25, .04, 0xe0d8c2); for (const [p, q, u, v] of [[.58, 1.02, .82, .87], [.58, 1.02, 1.23, 1.28], [.58, .63, .82, 1.28], [.97, 1.02, .82, 1.28]]) m.quad(b, p, q, FL + u, FL + v, .05, dark);
    gyeja(L, [[2.0, FL, Z1 - .08], [-X + .08, FL, Z1 - .08], [-X + .08, FL, Z0 + .08], [X - .08, FL, Z0 + .08], [X - .08, FL, Z1 - .08], [3.3, FL, Z1 - .08]], { h: .66, wood: 0x7d6954, gap: .95, sides: 1 });
    // Wing brackets with a carved head at the front.
    outEdges(-W, W, zs[0], zs[2]).forEach((e, i) => { const c = i % 2 ? [0, i === 1 ? 1.3 : 3.1, 4.4] : xs.map(x => x + W); for (const s of c) { e.bar(b, s - .07, s + .07, head - .1, head + .16, 0, .42, tone(wood, .9)); e.bar(b, s - .32, s + .32, head + .04, head + .18, -.05, .06, tone(wood, 1.08)); if (!i) e.bar(d, s - .06, s + .06, head + .16, head + .34, .1, .56, 0x8d6a4c); } e.bar(b, -.1, e.len + .1, head + .2, head + .36, -.09, .09, wood); for (let k = 0; k + 1 < c.length; k++) e.bar(d, (c[k] + c[k + 1]) / 2 - .14, (c[k] + c[k + 1]) / 2 + .14, head, head + .2, -.05, .06, tone(wood, 1.05)); });
    b.pushQuad(0, [-W, head + .34, zs[0]], [W, head + .34, zs[0]], [W, head + .34, zs[2]], [-W, head + .34, zs[2]], 0x6d5c49, [0, -1, 0]);
    place(L, { z: -.15 }, () => giwaRoof(L, { X: 4.85, Z: 3.75, y: head + .2, h: 2.05, g: .5, wx: W, wz: 2.2, lift: .46, ridgeLift: .18, nu: 8, gap: .46, flat: true, rafters: .36, rafterR: .05, soffit: 0x77664f, rafter: 0x5f4f3d, gable: 0xc9bea7, ornament: .34, ridgeH: .36 }));
    nameBoard(L, { text: '棣華亭', w: 1.5, h: .56, face: (u, v, o) => [u, head - .3 + v, zs[2] + .3 + o + v * .25], frame: 0x6e5a46 });
    // Square pond, stone banks, three round islands.
    const { x0, x1, z0, z1, w, e: bank } = P, t = .7;
    b.pushQuad(GLASS, [x0, w, z0], [x0, w, z1], [x1, w, z1], [x1, w, z0], 0x43524a, [0, 1, 0]);
    for (const [p, q] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) fieldstone(b, edge(p, q, -1), { y0: w - .15, y1: bank, row: .5, seed: Math.round(p[0] + p[1] * 3) & 63 });
    for (const [p, q] of [[[x0 - t, z0 - t], [x1 + t, z0 - t]], [[x1 + t, z0 - t], [x1 + t, z1 + t]], [[x1 + t, z1 + t], [x0 - t, z1 + t]], [[x0 - t, z1 + t], [x0 - t, z0 - t]]]) fieldstone(b, edge(p, q, 1), { y0: -6.6, y1: bank, row: 1, seed: Math.round(p[0] * 5 + p[1]) & 63 });
    for (const [a, c, f, g] of [[x0 - t, x1 + t, z0 - t, z0], [x0 - t, x1 + t, z1, z1 + t], [x0 - t, x0, z0, z1], [x1, x1 + t, z0, z1]]) b.pushQuad(0, [a, bank, f], [a, bank, g], [c, bank, g], [c, bank, f], 0x928b74, [0, 1, 0]);
    const rng = mulberry32(9);
    [[-7.6, 18.6, 1.7], [0, 19.6, 2.1], [7.6, 18.6, 1.7]].forEach(([x, z, r], i) => {
      lathe(b, x, z, [[r + .12, w - .1], [r, w + .42]], 0x8f8777, { sides: 12, hard: true }); lathe(b, x, z, [[r, w + .42], [r * .6, w + .7], [.02, w + .8]], 0x85855c, { sides: 12 });
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, c = a + .4; d.pushQuad(0, ...[[a + .02, w], [c - .02, w], [c - .02, w + .36], [a + .02, w + .36]].map(([q, y]) => { const o = r + .14 - (y - w) * .25; return [x + Math.cos(q) * o, y + .02, z + Math.sin(q) * o]; }), tone(0xa09886, .85 + rng() * .3)); }
      for (let k = 0; k < 3; k++) { const a = k * 2.2 + i, o = r * .42; addBlob(b, { x: x + Math.cos(a) * o, y: w + 1.05, z: z + Math.sin(a) * o, rx: .5, ry: .42, rz: .5, hex: [0x5d6a43, 0x6b7049][k % 2], jit: .12, sub: 1 }); }
    });
    for (let k = 0; k < 46; k++) { const x = x0 + .8 + rng() * (x1 - x0 - 1.6), z = z0 + .5 + rng() * 3.4; const r = .2 + rng() * .2; addPolyFrustum(d, { cx: x, cz: z + (k % 3 ? 0 : 8), y0: w + .02, y1: w + .05, r0: r, r1: r, sides: 7, hex: [0x66743f, 0x7a7a48, 0x59683c][k % 3] }); }
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h: +(h + DY).toFixed(2), ...(low == null ? {} : { low: +(low + DY).toFixed(2) }) });
export const coll = [
  q(-6.6, 6.6, -4, 5, -.35), q(-4.7, 4.7, -3.8, 3.55, G), q(-1.05, 1.05, -2.3, .7, FL - .2), q(-3.5, 3.5, -2.45, .85, 5.5, FL), q(-4.02, 4.02, -2.9, 2.67, FL, FL - .16),
  ...Array.from({ length: 4 }, (_, i) => q(1.9, 3.4, 5, 8.6 - i * .9, +(-2.1 + i * .55).toFixed(2))),
  ...Array.from({ length: 4 }, (_, i) => q(2.05, 3.25, 2.67, 4.75 - i * .45, +(.2 + i * .63).toFixed(2))),
  q(P.x0 - .7, P.x1 + .7, P.z0 - .7, P.z0, P.e), q(P.x0 - .7, P.x1 + .7, P.z1, P.z1 + .7, P.e), q(P.x0 - .7, P.x0, P.z0, P.z1, P.e), q(P.x1, P.x1 + .7, P.z0, P.z1, P.e), q(P.x0, P.x1, P.z0, P.z1, P.w),
];
