// Changwon House, 59 Sarim-ro 16beon-gil, Uichang-gu, Changwon: old house of the Sunheung An family.
// Published (seoul.co.kr 2016-02-22, news 20160222012001): about 10,208 m2, restored 1984 to 1986; raised gate
// with the name board, inner gate range, then the men's hall Seongtoeheon (four bays by one and a half) and the
// women's house (six bays by one and a half) one behind the other; farm tool hall, folk education hall, an
// animal driven stone mill, and an octagonal pavilion of two storeys on the rear rise that looks over it all.
// The map has no outlines here: the compound sits in the empty block of that size between four lanes
// (OpenStreetMap, ODbL), its rear on the higher side. Estimated: exact places, angle, heights, roof forms,
// bay widths, side halls and walls.
// Local frame: x to the east end, z to the front; y = 0 at 33.9 m.
import { createLeveled, addBox, addPolyFrustum, addOctagonalRoof, lathe, GLOW } from '../leveled-kit.mjs';
import { C, place, tone } from './timber.mjs';
import { tileWall, wing, room, board, heights } from './parts.mjs';
import { steps as flight } from './modern.mjs';
import { shed } from './light.mjs';
import { gateRange, jars } from './gate.mjs';

export const RY = -.4;
export const ground = heights(-40, -40, 8, [
  [-1.6, -.9, -.2, .1, .3, .8, 1.2, 1.3, 1.1, .6, .2], [-1.1, -.6, 0, .3, .6, 1, 1.1, 1.1, .9, .5, .1], [-.8, -.7, -.2, .3, .8, 1.2, 1.3, 1.1, .7, .1, -.2], [-.8, -.8, -.5, 0, .7, 1.1, 1.3, 1.1, .6, -.2, -.7], [-.9, -.9, -.7, -.1, .3, .6, .9, .8, .3, -.5, -1], [-1.4, -1.2, -.9, -.5, -.2, 0, .2, .2, -.4, -1.1, -1.5],
  [-2.4, -2.1, -1.6, -1.2, -1, -.7, -.4, -.5, -1.2, -1.8, -2], [-3.6, -3.4, -2.6, -2.1, -1.8, -1.4, -1, -1, -1.5, -1.9, -2.2], [-4.5, -4.1, -3.4, -2.8, -2.4, -2, -1.5, -1.3, -1.6, -1.8, -2.2], [-4.7, -4.2, -3.7, -3.2, -2.8, -2.2, -1.8, -1.8, -2, -2.2, -2.5], [-5, -4.3, -3.8, -3.3, -2.9, -2.4, -2.1, -2.3, -2.6, -2.8, -2.8]]);
/** Places in the local frame: x, z, turn. */
export const AT = { gate: { x: 1, z: 30 }, mid: { x: -1, z: 16.5 }, sarang: { x: -2, z: 5.5 }, anchae: { x: -1, z: -9.5 }, tools: { x: -19.5, z: -4, ry: Math.PI / 2 }, folk: { x: 19.5, z: -3, ry: -Math.PI / 2 }, tower: { x: 14, z: -20.4 }, mill: { x: 21, z: 15 } };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 15 }), { b, d } = L, W = tone(C.wood, .96), g = ground;
  place(L, { ry: RY }, () => {
    // Men's hall: four bays, open hall in the middle, veranda along the front.
    place(L, AT.sarang, () => {
      const y = 1.15; room(L, { bays: 4, w: 11.2, z: 4.4, zs: [-2.2, 1.1, 2.3], y, h: 2.6, r: .15, deep: -2, out: [.6, .9], front: 0, sides: { front: 'open', back: ['window', 'plank', 'window', 'plaster'], left: ['plaster', 'none'], right: ['window', 'none'] }, opt: { bars: 3 } });
      inner(L, [-5.6, -2.8, 0, 2.8, 5.6], 1.1, y, 2.36, ['door', null, 'door', 'door']);
      wing(L, 7.1, 3.6, y + 2.45, 2.3, { kind: 'paljak', wx: 5.6, wz: 2.3, g: .44, gap: 1.2, lift: .34, ridgeLift: .18, rafters: 1.2 }); board(L, -1.4, y + 2.1, 1.2, 1.7, .55);
      flight(b, -2.2, -.6, 3.2, -.75, y - .3, 4, 0xa59d8e); addBox(b, -5.4, -3.2, y - .3, y - .06, 2.5, 3, 0x958d7f);
    });
    // Women's house: six bays, kitchen at the west end, two bays of open hall.
    place(L, AT.anchae, () => {
      const y = 1.75; room(L, { bays: 6, w: 16.2, z: 4.4, zs: [-2.2, 1.1, 2.3], y, h: 2.6, r: .15, deep: -1.4, out: [.6, .9], sides: { front: 'open', back: ['plank', 'window', 'plank', 'plank', 'window', 'plaster'], left: ['plank', 'none'], right: ['window', 'none'] }, opt: { bars: 3 } });
      inner(L, [-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1], 1.1, y, 2.36, ['plank', 'door', null, null, 'door', 'door']);
      wing(L, 9.6, 3.6, y + 2.45, 2.35, { kind: 'paljak', wx: 8.1, wz: 2.3, g: .44, gap: 1.2, lift: .34, ridgeLift: .18, rafters: 1.2 });
      flight(b, -1.6, 1.6, 3.2, .35, y - .3, 4, 0xa59d8e);
    });
    jars(L, -13, -13.2, g(-13, -13) + .1, 3); addPolyFrustum(b, { cx: -10.6, cz: -13, y0: 0, y1: 4.6, r0: .5, r1: .34, sides: 6, hex: 0x9d7a5c }); addPolyFrustum(b, { cx: -10.6, cz: -13, y0: 4.6, y1: 4.9, r0: .55, r1: .2, sides: 6, hex: C.tileDark });
    // Farm tool hall and folk education hall on the two sides of the court.
    place(L, AT.tools, () => shed(L, { bays: 5, w: 13, z: 4.6, y: 1, h: 2.6, deep: -2.4, front: ['plank', 'door', 'plank'], back: ['plaster', 'window'], over: 1, side: .9 }));
    place(L, AT.folk, () => shed(L, { bays: 5, w: 13, z: 4.8, y: 1.35, h: 2.6, deep: -1.8, front: ['door', 'door', 'open', 'open', 'door'], back: ['window', 'plaster'], over: 1.05, side: .9 }));
    // Inner gate range and raised main gate.
    place(L, AT.mid, () => gateRange(L, { y: -.75, deep: -4, half: 1.3, t: 2.95, lift: 1.1, spikes: false, sign: false, left: { bays: 3, w: 7.8, front: ['window', 'plaster', 'plank'] }, right: { bays: 3, w: 7.8, front: ['plank', 'plaster', 'window'] } }));
    place(L, AT.gate, () => gateRange(L, { y: -1.45, deep: -4.6, half: 1.7, t: 4.1, d: 3, left: { bays: 2, w: 5.6, front: ['plaster', 'window'] }, right: { bays: 2, w: 5.6, front: ['window', 'plaster'] } }));
    // Lanterns under the two gates and at the halls.
    for (const [x, y, z] of [[1, 1.7, 30], [-1, 1.35, 16.5], [-2, 3.2, 7.2], [-1.2, 3.8, -7.8]]) { addPolyFrustum(b, { cx: x, cz: z, y0: y - .2, y1: y + .12, r0: .13, r1: .17, sides: 6, hex: 0xcbbd98, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .12, y1: y + .2, r0: .19, r1: .06, sides: 6, hex: 0x3a3632 }); }
    // Octagonal pavilion of two storeys on the rise at the back.
    place(L, { ...AT.tower, y: g(14, -20) }, () => {
      const R = 2.75, f = 3.1, top = 5.75, P = (i, r) => { const a = (i + .5) / 8 * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }, red = 0x7d4a38;
      lathe(b, 0, 0, [[4.1, -1.8], [4.1, .35], [0, .35]], 0xa49d90, { sides: 8, hard: true, from: Math.PI / 8, to: Math.PI * 2 + Math.PI / 8 });
      for (let i = 0; i < 8; i++) { const [x, z] = P(i, R), [u, v] = P(i + 1, R), o = P(i, R + .7), q = P(i + 1, R + .7), m = [x + u, 0, z + v];
        addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: top, r0: .18, r1: .15, sides: 5, hex: red, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: .3, y1: .62, r0: .32, r1: .22, sides: 6, hex: C.granite });
        for (const [y0, y1, r, hex] of [[f - .5, f - .28, R + .02, red], [f - .28, f, R + .7, tone(W, .85)], [top - .3, top, R + .05, red], [top, top + .22, R + .16, 0x5c7a69]]) { const [a, c] = [P(i, r), P(i + 1, r)]; b.pushQuad(0, [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]], [c[0], y0, c[1]], hex, m); }
        for (const y of [f - .28, f]) b.pushTri(0, [0, y, 0], [o[0], y, o[1]], [q[0], y, q[1]], tone(W, y === f ? 1.05 : .75), [0, y === f ? 1 : -1, 0]);
        const e = P(i, 4.1), h = P(i + 1, 4.1), t = top + .3; b.pushQuad(0, [x, top + .2, z], [u, top + .2, v], [h[0], t - .12, h[1]], [e[0], t - .12, e[1]], 0x6b7d6c, [0, -1, 0]);
        // Rail with crossed bars.
        for (const [y, hh] of [[f + .28, .07], [f + .82, .1]]) b.pushQuad(0, [o[0] * .97, y, o[1] * .97], [o[0] * .97, y + hh, o[1] * .97], [q[0] * .97, y + hh, q[1] * .97], [q[0] * .97, y, q[1] * .97], red, m);
        for (let k = 0; k < 4; k++) { const s = (k + .5) / 4, x0 = (o[0] + (q[0] - o[0]) * s) * .97, z0 = (o[1] + (q[1] - o[1]) * s) * .97, w = .05; (k ? d : b).pushQuad(0, [x0 - w * m[2] / 6, f, z0 + w * m[0] / 6], [x0 + w * m[2] / 6, f, z0 - w * m[0] / 6], [x0 + w * m[2] / 6, f + .84, z0 - w * m[0] / 6], [x0 - w * m[2] / 6, f + .84, z0 + w * m[0] / 6], red, m); } }
      addOctagonalRoof(b, { eaveR: 4.25, eaveY: top + .3, apexY: top + 2.75, addGlow: false, rings: 2, eaveLift: .35 });
      for (let k = 0; k < 8; k++) { const y0 = .35 + k * f / 9, r = 1.75, a = k * .42 + .3, s = [Math.cos(a), Math.sin(a)], n = [-s[1] * .28, s[0] * .28]; b.pushQuad(0, [s[0] * .5 - n[0], y0 + .3, s[1] * .5 - n[1]], [s[0] * r - n[0], y0 + .3, s[1] * r - n[1]], [s[0] * r + n[0], y0 + .3, s[1] * r + n[1]], [s[0] * .5 + n[0], y0 + .3, s[1] * .5 + n[1]], W, [0, 1, 0]); }
      board(L, 0, top - .1, R + .1, 1.2, .42); });
    // Stone mill: round bed, upright roller and its beam.
    place(L, { ...AT.mill, y: g(21, 15) }, () => { lathe(b, 0, 0, [[1.55, -.8], [1.55, .5], [1.35, .62], [.3, .55], [0, .55]], 0x9a958a, { sides: 14 }); const N = 10, r = .62; for (let i = 0; i < N; i++) { const [p, q] = [i, i + 1].map(k => k / N * Math.PI * 2), c = (a, x) => [x, 1.2 + Math.sin(a) * r, Math.cos(a) * r]; b.pushQuad(0, c(p, .55), c(q, .55), c(q, .95), c(p, .95), 0xa7a196, [0, Math.sin(p), Math.cos(p)]); for (const x of [.55, .95]) b.pushTri(0, [x, 1.2, 0], c(p, x), c(q, x), 0x8e897e, [x - .75, 0, 0]); } addBox(b, -.12, 2.6, 1.12, 1.28, -.07, .07, W, 0, { bottom: true }); addBox(b, -.12, .12, .55, 1.6, -.12, .12, W); });
    // Walls with tiled caps, stepped with the slope.
    tileWall(L, [[-6.5, 30], [-34, 30], [-34, 1], [-34, -28]], g, { seed: 1, h: 1.8, len: 14 }); tileWall(L, [[-34, -28], [34, -24.5]], g, { seed: 2, h: 1.8, len: 17 }); tileWall(L, [[34, -24.5], [34, 1], [34, 30], [8.5, 30]], g, { seed: 3, h: 1.8, len: 14 });
    tileWall(L, [[-10.4, 16.5], [-25, 16.5], [-25, 4]], g, { seed: 4, h: 1.5, len: 13 }); tileWall(L, [[8.4, 16.5], [14.5, 16.5], [14.5, 5.5]], g, { seed: 5, h: 1.5, len: 11 });
  });
  return L;
}
/** Wall set back behind the veranda; null leaves a bay open as a floored hall. */
function inner({ b, d }, xs, z, y, h, types) {
  const W = tone(C.wood, .92), q = (k, x0, x1, y0, y1, o, hex, m = 0) => k.pushQuad(m, [x0, y0, z + o], [x1, y0, z + o], [x1, y1, z + o], [x0, y1, z + o], hex, [0, 0, 1]);
  xs.slice(0, -1).forEach((x, i) => { const x1 = xs[i + 1], t = types[i], m = (x + x1) / 2;
    for (const [s, n] of [[x, i ? types[i - 1] : t], [x1, types[i + 1] ?? t]]) if (!t && n) b.pushQuad(0, [s, y, -2.1], [s, y, z], [s, y + h, z], [s, y + h, -2.1], C.plaster, [m - s, 0, 0]);
    if (!t) return; const p = t === 'plank';
    q(b, x, x1, y, y + h, 0, p ? tone(W, .95) : C.plaster); q(b, x, x1, y, y + .24, .02, W); q(b, x, x1, y + h - .2, y + h, .03, W); if (p) { for (let k = 1; k < 6; k++) q(d, x + (x1 - x) * k / 6 - .015, x + (x1 - x) * k / 6 + .015, y + .2, y + h - .2, .015, tone(W, .6)); q(b, m - .06, m + .06, y + .2, y + h - .2, .03, tone(W, .8)); return; }
    const u = .9, a = y + .24, c = y + h - .3, on = i % 4 === 2; q(b, m - u, m + u, a, c, .02, on ? 0xb9ad90 : C.paper, on ? GLOW : 0); q(b, m - u, m + u, a, a + .4, .035, W); for (const v of [-u, -.05, u - .1]) q(b, m + v, m + v + .1, a, c, .045, tone(W, .85));
    for (const v of [-.68, -.48, -.28, .28, .48, .68]) q(d, m + v * u - .012, m + v * u + .012, a + .4, c, .03, tone(W, .75)); for (const v of [.35, .6, .85]) q(d, m - u, m + u, a + (c - a) * v, a + (c - a) * v + .026, .035, tone(W, .75)); });
}
