// Water culture centre of Namgang dam: two storeys on the hill above the lake, stone exhibition box,
// glazed entrance hall under a wave roof, and an open viewing terrace on the lake side (north).
import { addBox, edge, ribbon, slab, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, steps } from './timber.mjs';
import { bands, curtain, fin, panels, parapet, plant, rect, sheet, walls } from './modern.mjs';

export const FRAME_OF = { x: 0, z: 0, ry: -Math.atan2(.349, .937) };
const STONE = 0xb7ad9c, DARK = 0x7d7a74, PALE = 0xd3d0c7, FRAME = 0xbfc5c6, PANE = 0x587682, BLUE = 0x4d7f95, DECK = 0x93795f, low = -6;

/** Upright glass rail with a steel cap. */
function glassRail({ b, d }, pts, y) {
  for (let i = 0; i + 1 < pts.length; i++) { const e = edge(pts[i], pts[i + 1]), n = Math.max(1, Math.round(e.len / 1.6));
    e.quad(b, 0, e.len, y + .1, y + 1.05, 0, 0x8fa9b0, GLASS); e.bar(b, 0, e.len, y + 1.05, y + 1.14, -.05, .05, FRAME); e.quad(b, 0, e.len, y + 1.05, y + 1.14, -.05, FRAME);
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .03, Math.max(.03, e.len * k / n)); e.bar(d, s - .03, s + .03, y, y + 1.05, -.04, .04, FRAME); } }
}

export function waterMuseum(L) {
  place(L, FRAME_OF, L => {
    const { b, d } = L, y0 = .45, F = 4.9;
    // Exhibition box: honed stone in large panels, few openings.
    const box = rect(-19, -5, -12.4, 12.4), T = 10.6;
    walls(box, (e, i) => {
      panels(L, e, 0, e.len, low, T, STONE, { w: 2.35, h: 1.06, joint: 0x8b8374 }); fin(b, e, 0, e.len, low, .5, 0, .12, DARK);
      if (i === 1) return;
      if (i === 2) { e.quad(b, 1.4, 12.6, 1.2, 9.6, .04, BLUE); // Relief on the front: stacked wave lines on a blue field.
        for (let k = 0; k < 9; k++) { const y = 1.75 + k * .9, p = Array.from({ length: 13 }, (_, j) => e.p(1.5 + j * 11 / 12, y + Math.sin(j * .9 + k * .55) * .26, .1)); ribbon(b, p, k % 3 ? .16 : .3, k % 2 ? 0xc2d2d6 : 0x9fbcc6); }
        for (const [a, c, u, v] of [[1.2, 12.8, 1, 1.22], [1.2, 12.8, 9.58, 9.8], [1.2, 1.42, 1.2, 9.6], [12.58, 12.8, 1.2, 9.6]]) e.bar(b, a, c, u, v, 0, .2, PALE); return; }
      for (let k = 0; k < (i === 3 ? 6 : 3); k++) { const s = 2 + k * 3.9; e.quad(b, s, s + 1.1, 1.6, 9.2, .03, PANE, GLASS); fin(b, e, s - .12, s, 1.5, 9.3, 0, .2, PALE); fin(b, e, s + 1.1, s + 1.22, 1.5, 9.3, 0, .2, PALE); fin(b, e, s, s + 1.1, 4.7, 5.5, .03, .14, STONE); for (const y of [3.1, 7.3]) fin(d, e, s, s + 1.1, y, y + .08, .03, .1, FRAME); }
    });
    parapet(b, box, T, .9, PALE);
    // Entrance hall, full height glass set back from the front.
    const hall = edge([-5, 9.6], [9, 9.6], 1), out = hall.p(1, 0, 1)[2] > 9.6 ? hall : edge([9, 9.6], [-5, 9.6], 1);
    out.quad(b, 0, 14, low, y0, 0, DARK); curtain(L, out, 0, 14, y0, 10.4, { step: 1.75, rows: 5, depth: .02, glass: 0x5f8390, frame: FRAME, major: 2, lit: (c, r) => r === 0 && c % 3 !== 1 || r === 2 && c % 2 === 0, glow: 0xcfc09f }); fin(b, out, 0, 14, 4.75, 5.35, 0, .25, PALE);
    addBox(b, -1.2, 5.2, 3.5, 3.95, 9.6, 14.6, PALE, 0, { bottom: true }); for (const x of [-.8, 4.8]) addBox(b, x - .14, x + .14, -1, 3.5, 13.9, 14.2, FRAME, 0, { top: false }); for (const x of [.4, 2, 3.6]) addBox(b, x - .22, x + .22, 3.43, 3.49, 11.9, 12.3, 0xf0e2c0, GLOW, { bottom: true, top: false });
    addBox(b, .3, 3.7, y0, 3.1, 9.6, 10.9, 0x6d8d97, GLASS); addBox(d, .2, 3.8, 3, 3.2, 9.6, 11, FRAME); for (const x of [.3, 2, 3.7]) addBox(d, x - .05, x + .05, y0, 3, 10.86, 10.96, FRAME); for (const x of [1.75, 2.25]) addBox(d, x - .025, x + .025, 1.2, 1.9, 10.96, 11.04, 0xd4d6d6);
    // East wing: seminar and rest rooms.
    const wing = rect(9, 19, -6, 12.4), W = y0 + 2 * F - .8;
    walls(wing, (e, i) => { if (i === 3) return; bands(L, e, { y0, floors: 2, h: F - .4, low, bay: 3.4, band: 1.4, wall: PALE, pier: STONE, pierW: .7, out: .2, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c + f * 2 + i) % 3 === 0 }); });
    parapet(b, wing, W, .7, PALE);
    // Lower rear storey carrying the viewing terrace.
    for (const [p, q, k] of [[[19, -12.4], [-5, -12.4], 0], [[19, -6], [19, -12.4], 1]]) { const e = edge(p, q, 1), c = e.p(1, 0, 1), f = (k ? c[0] > 19 : c[2] < -12.4) ? e : edge(q, p, 1); f.quad(b, 0, f.len, low, y0, 0, DARK); bands(L, f, { y0, floors: 1, h: F - .55, low: y0, bay: 3.4, band: .9, wall: PALE, pier: STONE, pierW: .7, out: .2, glass: PANE, frame: FRAME, mull: 2, lit: (c, r) => c % 3 === 1 }); fin(b, f, 0, f.len, F - .2, F + .1, 0, .35, PALE); }
    b.pushQuad(0, [-5, F, -12.4], [-5, F, -6], [19, F, -6], [19, F, -12.4], DECK, [0, 1, 0]); for (let k = 1; k < 24; k++) d.pushQuad(0, [-5 + k, F + .012, -12.3], [-5 + k, F + .012, -6], [-4.95 + k, F + .012, -6], [-4.95 + k, F + .012, -12.3], 0x6d5843, [0, 1, 0]);
    glassRail(L, [[-5, -12.3], [18.9, -12.3], [18.9, -6]], F);
    const back = edge([9, -6], [-5, -6], 1), B = back.p(1, 0, 1)[2] < -6 ? back : edge([-5, -6], [9, -6], 1); curtain(L, B, 0, 14, F, 10.4, { step: 1.75, rows: 3, depth: .02, glass: 0x5f8390, frame: FRAME, major: 2, lit: (c, r) => r === 0 && c % 2 === 0, glow: 0xcfc09f });
    // Viewing scopes and benches on the terrace.
    for (const x of [1, 7, 13]) { tube(d, [[x, F, -11.4], [x, F + 1.1, -11.4]], .07, DARK); tube(d, [[x, F + 1.1, -11.1], [x, F + 1.25, -11.85]], [.12][0], BLUE); }
    for (const x of [4, 10, 15.5]) { addBox(b, x - 1, x + 1, F + .38, F + .46, -8.6, -8.1, 0xa4886a, 0, { bottom: true }); for (const s of [-.8, .8]) addBox(d, x + s - .06, x + s + .06, F, F + .38, -8.55, -8.15, DARK); }
    // Wave roof from the box over the hall toward the wing, on slender posts.
    const wave = (u, v) => [-7.5 + u * 18.5, 11.75 + Math.sin(u * Math.PI * 1.5 + .35) * 1.15 + (v - .5) * .5, -9.8 + v * 22.6];
    sheet(b, wave, 12, 1, .38, 0xaab2b3, 0xbfb9ab, PALE);
    for (let k = 1; k < 14; k++) { const v = k / 14; ribbon(d, Array.from({ length: 9 }, (_, i) => { const p = wave(i / 8, v); return [p[0], p[1] + .03, p[2]]; }), .08, 0x8b9596); }
    for (const [x, z] of [[-3.6, 11.9], [7.4, 11.9], [-2, -9], [2, -9], [6, -9]]) { const u = (x + 7.5) / 18.5, y = wave(u, (z + 9.8) / 22.6)[1] - .36; tube(b, [[x, z > 0 ? -1 : F, z], [x, y, z]], .14, PALE, { sides: 7 }); }
    for (const [z0, z1] of [[9.6, 9.6], [-6, -6]]) for (let i = 0; i < 8; i++) { const x = -5 + i * 1.75, q = x + 1.75, h = X => wave((X + 7.5) / 18.5, (z0 + 9.8) / 22.6)[1] - .36; b.pushQuad(GLASS, [x, 10.4, z0], [x, h(x), z0], [q, h(q), z1], [q, 10.4, z1], 0x6f8f99, [0, 0, z0 > 0 ? 1 : -1]); }
    plant(L, 14, 2, W, 4.5, 5, 1.6); plant(L, -14.5, -5, T, 5, 6, 1.4);
    // Forecourt within the plot: steps, planter walls, lamps.
    addBox(b, -5, 9, low, y0, 9.6, 15, 0xaca79c); for (let k = 1; k < 7; k++) addBox(d, -5 + k * 2, -4.95 + k * 2, y0, y0 + .012, 11, 15, 0x86827a); steps(b, -5, 9, 15, 16.2, -.5, y0, 5, 0xb1aca0);
    addBox(b, -19, -5.2, low, .55, 13.4, 14.2, STONE); addBox(b, 9.2, 19, low, .55, 13.4, 14.2, STONE);
    for (const x of [-15, -9.5, 12, 17]) { addBox(b, x - .12, x + .12, .55, 1.15, 13.7, 13.94, DARK); addBox(b, x - .13, x + .13, 1.15, 1.35, 13.69, 13.95, 0xf0e2c0, GLOW); }
  });
}
