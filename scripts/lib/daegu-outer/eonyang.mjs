// South gate Yeonghwaru of the Eonyang town wall with its half-round outer wall.
// Published (encykorea.aks.ac.kr E0036174): square plan on flat ground, wall about 6 m
// wide and up to 4.5 m high, half-round barbicans standing 10.3 m out with a 4.5 m
// opening, passage about 3.5 m, bastions 7 to 8 m wide and 8 to 9.7 m long beside the gates.
// Estimated: pavilion of three by two bays, parapet, stone sizes, opening on the east side,
// length of wall shown. Position: middle of the south side of the mapped fortress block,
// where the south road ends (OpenStreetMap, ODbL). Frame: x along the wall, +z outside.
import { createLeveled, addBox, slab } from '../leveled-kit.mjs';
import { C, place, at, boxPts, tone } from './hanok.mjs';
import { STONE, CAP, TURF, facing, face, parapet, pavilion } from './rampart.mjs';

export const F = { ry: -.07 };
const T = 4.5, HW = 3; // walk height, half thickness
/** Wall runs: x0, x1, top, outside ground, inside ground. */
export const RUNS = [[-30, -14, 4.3, -.2, .6], [-14, -6.2, T, -.2, .6], [6.2, 15, T, -.9, 0], [15, 26, 3.9, -1.8, -1], [26, 40, 3.3, -2.4, -1.3], [40, 60, 2.7, -2.6, -1.6]];
const AR = { cx: 0, cz: HW, out: 10.3, inn: 6.6, a0: Math.PI, a1: .5 };

export function eonyang() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 14 });
  place(L, F, L => {
    const { b, d } = L;
    RUNS.forEach(([x0, x1, top, g, gi], i) => {
      const e = facing([x0, HW], [x1, HW], [0, 50]);
      face(b, e, g - .3, top, { seed: 20 + i }); parapet(L, e, top, { seed: i });
      b.pushQuad(0, [x0, top, -1.2], [x1, top, -1.2], [x1, top, HW], [x0, top, HW], 0xa59a80, [0, 1, 0]);
      // Turfed bank down to the ground inside.
      b.pushQuad(0, [x0, top, -1.2], [x1, top, -1.2], [x1, gi - 1.4, -HW - 4.6], [x0, gi - 1.4, -HW - 4.6], TURF, [0, .7, -1]);
      const nx = RUNS[i + 1], px = RUNS[i - 1];
      for (const [x, k, n] of [[x0, -1, px && px[1] === x0 ? px[2] : null], [x1, 1, nx && nx[0] === x1 ? nx[2] : null]]) { if (n !== null && n >= top) continue; const lo = n ?? g - 1.5; if (n === null && Math.abs(x) > 20) face(b, facing([x, -1.2], [x, HW], [x + k * 50, 0]), g - .3, top, { seed: 160 + i, lean: 0 }); else b.pushQuad(0, [x, lo, -1.2], [x, lo, HW], [x, top, HW], [x, top, -1.2], tone(STONE, .85), [k, 0, 0]); b.pushTri(0, [x, top, -1.2], [x, lo - (n === null ? 0 : 3), -1.2], [x, gi - 1.4, -HW - 4.6], tone(TURF, .9), [k, 0, 0]); }
    });
    // Broken west end: loose stones.
    [[-31.2, 1.8, 1.1], [-31.5, .2, .8], [-32.6, 1.4, .6], [-30.8, -.9, 1.5], [-33.4, .1, .45]].forEach(([x, z, s], i) => addBox(b, x - s * .7, x + s * .7, -1.5, s * .8, z - s * .55, z + s * .55, tone(STONE, .9 + i * .04)));
    // Gate block with a square-headed passage 3.5 m wide.
    const W = 1.75, H = 3.55, X = 6.2, Zi = -3.1;
    for (const [z, to] of [[HW, 50], [Zi, -50]]) for (const s of [-1, 1]) { const e = facing(s < 0 ? [-X, z] : [W, z], s < 0 ? [-W, z] : [X, z], [0, to]); face(b, e, -.4, T, { seed: 40 + s + to, course: .55, len: 1.05, base: .95, lean: 0 }); }
    for (const s of [-1, 1]) { const e = facing([s * W, Zi], [s * W, HW], [0, 0]); face(b, e, -.3, T, { seed: 60 + s, course: .75, len: 1.5, base: .9, lean: 0 }); b.pushQuad(0, [s * X, -2, Zi], [s * X, -2, 0], [s * X, T, 0], [s * X, T, Zi], tone(STONE, .85), [s, 0, 0]); }
    for (let i = 0; i < 5; i++) { const z = Zi + .05 + i * 1.24; addBox(b, -W - .3, W + .3, H, H + .5, z, z + 1.1, i % 2 ? 0x6e513b : 0x775941, 0, { bottom: true }); }
    addBox(b, -W, W, H + .5, T, Zi, HW, tone(STONE, .95), 0, { bottom: true });
    addBox(b, -X, X, T - .02, T + .22, Zi - .12, HW + .12, CAP); addBox(b, -W, W, -1.4, .1, Zi - .8, HW + .8, 0x9a9387);
    for (let i = 1; i < 6; i++) d.pushQuad(0, [-W, .11, Zi - .8 + i * 1.28], [W, .11, Zi - .8 + i * 1.28], [W, .11, Zi - .76 + i * 1.28], [-W, .11, Zi - .76 + i * 1.28], C.joint, [0, 1, 0]);
    // Plank doors with iron straps, folded open.
    for (const s of [-1, 1]) { const x = s * 1.62; addBox(b, x - .07, x + .07, .12, H - .1, -.6, 1.05, 0x5b4434); for (const y of [.6, 1.5, 2.5]) { d.pushQuad(0, [x - s * .08, y, -.6], [x - s * .08, y, 1.05], [x - s * .08, y + .16, 1.05], [x - s * .08, y + .16, -.6], 0x2d2c2a, [-s, 0, 0]); } for (const z of [-.2, .2, .6]) d.pushQuad(0, [x - s * .075, .12, z], [x - s * .075, .12, z + .025], [x - s * .075, H - .1, z + .025], [x - s * .075, H - .1, z], 0x3d2d22, [-s, 0, 0]); addBox(b, s * 1.75 - .16, s * 1.75 + .16, .1, H, 1.05, 1.35, 0x6a4c37); }
    // Pavilion on the gate.
    pavilion(L, { xs: [-4.6, -1.65, 1.65, 4.6], zs: [-2.3, 0, 2.3], y: T + .22, h: 3, X: 6.5, Z: 4.2, rise: 2.8, rail: true });
    for (const s of [-1, 1]) { const e = facing(s < 0 ? [-X, HW] : [4.9, HW], s < 0 ? [-4.9, HW] : [X, HW], [0, 50]); parapet(L, e, T + .2, { step: 1.4 }); }
    // Stairs up the inside, both sides.
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const x = s * (12.6 - i * .66); addBox(b, Math.min(x, x - s * .66), Math.max(x, x - s * .66), -1.4, .3 + (T - .1) * (i + 1) / 10 - (i > 8 ? .2 : 0), Zi - 1.9, Zi - .1, i % 2 ? CAP : tone(CAP, .93)); }
    // Half-round outer wall, open at the east end next to the main wall.
    const n = 12, P = (i, r) => { const a = AR.a0 + (AR.a1 - AR.a0) * i / n; return [AR.cx + Math.cos(a) * r, AR.cz + Math.sin(a) * r]; }, top = T - .3;
    for (let i = 0; i < n; i++) {
      const eo = facing(P(i, AR.out), P(i + 1, AR.out), [P(i + .5, 40)[0], P(i + .5, 40)[1]]), ei = facing(P(i, AR.inn), P(i + 1, AR.inn), [AR.cx, AR.cz]);
      face(b, eo, -1.5, top, { seed: 80 + i, len: 1.25, foot: 1.6, lean: .2 }); face(b, ei, -.7, top, { seed: 100 + i, course: .8, len: 1.6, base: 0, foot: 1, lean: 0 }); parapet(L, eo, top, { step: 2.6, seed: 50 + i });
      const [p, q, r, s] = [P(i, AR.out), P(i + 1, AR.out), P(i + 1, AR.inn), P(i, AR.inn)]; b.pushQuad(0, [p[0], top, p[1]], [q[0], top, q[1]], [r[0], top, r[1]], [s[0], top, s[1]], i % 2 ? 0xa59a80 : 0xa09579, [0, 1, 0]);
    }
    { const p = P(n, AR.out), q = P(n, AR.inn), e = facing(p, q, [12, 3]); face(b, e, -1.4, top, { seed: 130, course: .6, len: 1.2, base: 1, lean: 0 }); }
    // Bastion east of the gate, 7.6 m wide and 8.6 m out.
    { const x0 = 32, x1 = 39.6, z1 = HW + 8.6, tp = 3.3, q = [[[x0, z1], [x1, z1], [36, 60]], [[x1, z1], [x1, HW], [80, 6]], [[x0, HW], [x0, z1], [-80, 6]]]; q.forEach(([p, r, to], i) => { const e = facing(p, r, to); face(b, e, -2.8, tp, { seed: 140 + i, foot: 1.6 }); parapet(L, e, tp, { seed: 9 + i, step: 2.7 }); }); slab(b, [[x0, HW - 1], [x1, HW - 1], [x1, z1], [x0, z1]], tp, 0xa59a80); }
  });
  const box = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h }), arc = Array.from({ length: 6 }, (_, i) => { const A = k => { const a = AR.a0 + (AR.a1 - AR.a0) * k / 6; return r => at(F, [Math.cos(a) * r, AR.cz + Math.sin(a) * r]); }; return { pts: [A(i)(AR.out), A(i + 1)(AR.out), A(i + 1)(AR.inn), A(i)(AR.inn)], h: 5.2 }; });
  return { L, coll: [box(-30, -1.8, -3, 3, 5.4), box(1.8, 15, -3, 3, 5.4), box(15, 60, -3, 3, 3.8), box(32, 39.6, 3, 11.6, 3.8), ...arc], poly: [[-34, -8], [61, -8], [61, 4], [41, 4], [41, 13], [31, 13], [31, 4], [11, 4], [9, 11], [0, 14.5], [-9, 11], [-11, 4], [-34, 4]].map(p => at(F, p)) };
}
