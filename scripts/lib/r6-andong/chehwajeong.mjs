// Chehwajeong pavilion, Pungsan, Andong. Published: built in 1761, raised two-storey pavilion of 3 by
// 2 bays, heated room in the middle bay with a small pane set in its door, wooden rooms on both sides
// with four-leaf doors that lift, veranda in front, curved-post railing on all four sides, round posts
// below and above, base of two tiers of natural stone, stone steps at the right bay, single wing
// brackets with bird heads (Encyclopedia of Korean Culture E0056928). Form, stone platform, steps, yellow
// fire chamber and blue tone of the tiles after the visitor photo on https://www.ktriptips.com/kor/tourspot/1621549,
// place and direction from the aerial view (both only looked at), size from the map footprint (ODbL).
// Estimated: bay widths, heights, back. The pond with three islands in front is not modelled: trees hide its outline.
import { createLeveled, addBox, addPolyFrustum, edge } from '../leveled-kit.mjs';
import { giwaRoof, body, place, tone, outEdges, boxPts } from './hanok.mjs';
import { nameBoard, gyeja, fieldstone } from './temple.mjs';

export const F = { ry: .795 };
const W = 3.4, xs = [-W, -1.15, 1.15, W], zs = [-2.35, .75, 2.05], FL = 1.75, G = .3;
const DY = 0;
export function build() {
  const L = createLeveled({ seed: 17, matte: { rough: .9, metal: 0 }, glass: { rough: .12, metal: .1 } });
  place(L, { ...F, y: DY }, () => {
    const { b, d } = L, wood = 0x5f4c3e, dark = 0x49392e;
    // One broad platform faced with natural stone, a pile of long blocks as steps at the right bay.
    fieldstone(b, edge([-6.1, 4.1], [6.1, 4.1], -1), { y0: -3.4, y1: G, row: .42, seed: 3 }); for (const s of [-1, 1]) fieldstone(b, edge([s * 6.1, 4.1], [s * 6.1, -4], -s), { y0: -3.4, y1: G, row: .6, seed: 6 + s });
    addBox(b, -6.1, 6.1, G - .05, G, -4, 4.15, 0xa49a85);
    for (let i = 0; i < 6; i++) addBox(b, 2.15 - i * .05, 4 + (i % 2) * .12, -3, FL - .1 - i * .42, 2.72 + i * .44, 2.72 + (i + 1) * .44, tone(0xa39c8e, [.95, 1.05, 1, .92, 1.06, .98][i]));
    // Lower posts and floor.
    for (const x of xs) for (const z of zs) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .28, r0: .34, r1: .26, sides: 6, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .26, y1: FL - .1, r0: .18, r1: .17, sides: 7, hex: wood, capTop: false }); }
    // Heated room stands on a plastered fire chamber.
    addBox(b, -1.05, 1.05, G, FL - .2, -2.3, .7, 0xb98d4c); addBox(b, -.35, .35, G + .05, G + .6, .68, .72, 0x2f2a26);
    const R = .62, X = W + R, Z0 = zs[0] - .55, Z1 = zs[2] + R;
    addBox(b, -X, X, FL - .16, FL, Z0, Z1, 0x6e5b4a, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .1, x + .1, FL - .38, FL - .16, Z0 + .1, Z1 - .1, dark, 0, { bottom: true, top: false });
    for (let i = 1; i < 16; i++) { const x = -X + i * 2 * X / 16; d.pushQuad(0, [x - .01, FL + .005, Z1], [x + .01, FL + .005, Z1], [x + .01, FL + .005, zs[1]], [x - .01, FL + .005, zs[1]], 0x5b4a39); }
    // Rooms, veranda posts.
    const head = FL + 2.3, opt = { paper: 0xd2c7ab, plaster: 0xcfc5b0, bars: 5 };
    body(L, { xs, zs: [zs[0], zs[1]], y0: FL, y1: head, r: .15, wood, base: .02, head: .24, footing: wood, opt: { ...opt, leaves: 4 }, round: 7, sides: { front: ['door', 'plaster', 'door'], back: ['plank', 'plaster', 'plank'], left: ['plank'], right: ['plank'] } });
    body(L, { xs, zs: [zs[1], zs[2]], y0: FL, y1: head, r: .15, wood, base: .02, head: .24, footing: wood, round: 7, sides: {} });
    const m = edge([-1.15, zs[1]], [1.15, zs[1]], -1); // middle door with the small pane
    m.quad(b, .45, 1.85, FL + .32, head - .26, .0, opt.paper); for (const s of [.45, 1.15, 1.85]) m.bar(b, s - .05, s + .05, FL + .22, head - .24, 0, .06, dark); for (const y of [FL + .24, head - .32]) m.bar(b, .4, 1.9, y, y + .1, 0, .06, dark);
    m.quad(b, .62, .98, FL + .85, FL + 1.25, .04, 0xe0d8c2); for (const [p, q, u, v] of [[.58, 1.02, .82, .87], [.58, 1.02, 1.23, 1.28], [.58, .63, .82, 1.28], [.97, 1.02, .82, 1.28]]) m.quad(b, p, q, FL + u, FL + v, .05, dark);
    gyeja(L, [[2.0, FL, Z1 - .08], [-X + .08, FL, Z1 - .08], [-X + .08, FL, Z0 + .08], [X - .08, FL, Z0 + .08], [X - .08, FL, Z1 - .08], [3.3, FL, Z1 - .08]], { h: .66, wood: 0x67564a, gap: .95, sides: 1 });
    // Wing brackets with a carved head at the front.
    outEdges(-W, W, zs[0], zs[2]).forEach((e, i) => { const c = i % 2 ? [0, i === 1 ? 1.3 : 3.1, 4.4] : xs.map(x => x + W); for (const s of c) { e.bar(b, s - .07, s + .07, head - .1, head + .16, 0, .42, tone(wood, .9)); e.bar(b, s - .32, s + .32, head + .04, head + .18, -.05, .06, tone(wood, 1.08)); if (!i) e.bar(d, s - .06, s + .06, head + .16, head + .34, .1, .56, 0x8d6a4c); } e.bar(b, -.1, e.len + .1, head + .2, head + .36, -.09, .09, wood); for (let k = 0; k + 1 < c.length; k++) e.bar(d, (c[k] + c[k + 1]) / 2 - .14, (c[k] + c[k + 1]) / 2 + .14, head, head + .2, -.05, .06, tone(wood, 1.05)); });
    b.pushQuad(0, [-W, head + .34, zs[0]], [W, head + .34, zs[0]], [W, head + .34, zs[2]], [-W, head + .34, zs[2]], 0x6d5c49, [0, -1, 0]);
    place(L, { z: -.15 }, () => giwaRoof(L, { X: 4.85, Z: 3.75, y: head + .2, h: 2.05, g: .5, wx: W, wz: 2.2, lift: .46, ridgeLift: .18, nu: 8, gap: .46, flat: true, rafters: .36, rafterR: .05, soffit: 0x77664f, rafter: 0x5f4f3d, gable: 0xc9bea7, tile: 0x47596a, rib: 0x5b7083, ridge: 0x3d4a58, ornament: .34, ridgeH: .36 }));
    nameBoard(L, { text: '棣華亭', w: 1.5, h: .56, face: (u, v, o) => [u, head - .3 + v, zs[2] + .3 + o + v * .25], frame: 0x6e5a46 });
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h: +(h + DY).toFixed(2), ...(low == null ? {} : { low: +(low + DY).toFixed(2) }) });
export const coll = [
  q(-6.1, 6.1, -4, 4.1, G), q(-1.05, 1.05, -2.3, .7, FL - .2), q(-3.5, 3.5, -2.45, .85, 4.9, FL), q(-4.02, 4.02, -2.9, 2.67, FL, FL - .16),
  ...Array.from({ length: 6 }, (_, i) => q(2.1, 4, 2.72 + i * .44, 2.72 + (i + 1) * .44, +(FL - .1 - i * .42).toFixed(2))),
];
