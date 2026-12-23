// Juheulgwan, first gate of Mungyeong Saejae: arch 3.4 m wide, 3.6 m high and
// 5.4 m long, three by two bay pavilion, side doors. Both walls curve forward round
// the lawn before the gate as in an aerial view, with grassed steps behind them.
import { createLeveled, addBox, addPolyFrustum, mulberry32, edge, GLOW } from '../leveled-kit.mjs';
import { C, place, at, giwaRoof, body, tone, masonry, balustrade, strip, steps } from './hanok.mjs';

export const SPEC = { ry: .43 }, TOP = 5;
// Lawn side of the walls in world axes from the gate outward: x, z, wall-walk height, ground.
const CURVE = {
  w: [[-5.6, 5.5, 4.6, -.8], [-8.3, 9.4, 4, -.9], [-9.3, 14.5, 3.7, -.8], [-8.4, 21, 3.5, -.7], [-5.9, 28, 3.4, -.6], [-4.2, 35.5, 3.3, -.6], [-3.1, 43, 3.3, -.6]],
  e: [[7.85, -.65, 4.8, .8], [15.7, -3.7, 5.4, 1.9], [22, -5.9, 6.2, 2.7], [28.5, -7, 7, 3.3], [34.5, -6.4, 7.8, 3.9], [40.5, -3.9, 8.6, 4.8], [46.4, 1.5, 9.4, 5.9], [50.2, 7.5, 10.2, 6.9], [52.9, 14, 11, 7.6], [54.9, 21.5, 11.8, 8.4]],
};
/** Straight wall pieces: frame with x along the piece and +z to the lawn. */
export const WALLS = Object.entries(CURVE).flatMap(([side, P]) => P.slice(1).map((q, i) => {
  const [a, c] = side === 'w' ? [q, P[i]] : [P[i], q], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { side, i, x: a[0], z: a[1], ry: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), len, top: (a[2] + c[2]) / 2, foot: Math.min(a[3], c[3]), water: side === 'e' && i === 2 };
}));
export const DEPTH = 3.4;
const GRAN = 0x979083;

/** Stone face at z with an arched opening. face = 1 south, -1 north. */
function archFace(b, x0, x1, y0, y1, z, face, { cx, w, h, course = .55, seed = 1, len = 1.1 }) {
  const rng = mulberry32(seed), rows = Math.round((y1 - y0) / course), k = (y1 - y0) / rows, spring = h - w;
  const half = y => y <= spring ? w : y >= h ? 0 : Math.sqrt(w * w - (y - spring) ** 2);
  const q = (a, e, a1, e1, u, v, o, c) => b.pushQuad(0, [a, u, z + o * face], [e, u, z + o * face], [e1, v, z + o * face], [a1, v, z + o * face], c, [0, 0, face]);
  for (let r = 0; r < rows; r++) {
    const u = y0 + r * k, v = u + k, g = half(u), t = half(v), m = Math.max(g, t) + (g || t ? .22 : 0);
    if (g || t) { q(x0, cx - g, x0, cx - t, u, v, 0, C.joint); q(cx + g, x1, cx + t, x1, u, v, 0, C.joint); } else q(x0, x1, x0, x1, u, v, 0, C.joint);
    for (const [a, e] of m ? [[x0, cx - m], [cx + m, x1]] : [[x0, x1]]) for (let s = a; s < e - .02;) { let n = Math.min(e, s + len * (.65 + rng() * .8)); if (e - n < len * .4) n = e;
      q(s + .025, n - .025, s + .025, n - .025, u + .025, v - .025, .02 + rng() * .03, tone(GRAN, .87 + rng() * .26)); s = n; }
  }
  // Voussoirs.
  const n = 13, D = .55, cap = (r, a) => [cx + Math.cos(a) * r, spring + Math.sin(a) * r];
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n + .012, e = Math.PI * (i + 1) / n - .012, o = z + .1 * face, P = ([x, y]) => [x, y, o]; b.pushQuad(0, P(cap(w - .02, a)), P(cap(w - .02, e)), P(cap(w + D, e)), P(cap(w + D, a)), tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.pushQuad(0, [cx + s * (w - .02), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * (i + 1) / 3 - .02, z + .1 * face], [cx + s * (w - .02), spring * (i + 1) / 3 - .02, z + .1 * face], tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]);
}
function tunnel(b, cx, w, h, z0, z1, foot = 0) {
  const sp = h - w, pts = [[cx - w, foot], [cx - w, sp]]; for (let i = 1; i < 10; i++) { const a = Math.PI * (1 - i / 10); pts.push([cx + Math.cos(a) * w, sp + Math.sin(a) * w]); } pts.push([cx + w, sp], [cx + w, foot]);
  const n = 6; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const [p, q] = [pts[i], pts[i + 1]], a = z0 + (z1 - z0) * k / n, e = z0 + (z1 - z0) * (k + 1) / n; b.pushQuad(0, [...p, a], [...p, e], [...q, e], [...q, a], tone(0x8f887c, .9 + ((i * 5 + k * 3) % 7) * .03)); }
}

export function juheulgwan() {
  const L = createLeveled({ matte: { rough: .85, metal: 0 }, emissive: [1, .78, .45], seed: 6 });
  const RED = 0x7a4335, GREEN = 0x587467;
  place(L, SPEC, L => {
    const { b, d } = L, Z = 2.7;
    // Gate block with the arch.
    for (const f of [1, -1]) archFace(b, -7.4, 7.4, 0, TOP, f * Z, f, { cx: 0, w: 1.7, h: 3.6, seed: 9 + f });
    for (const s of [-1, 1]) { b.pushQuad(0, [s * 7.4, -4, -Z], [s * 7.4, -4, Z], [s * 7.4, TOP, Z], [s * 7.4, TOP, -Z], tone(GRAN, .8)); for (const f of [-1, 1]) b.pushQuad(0, [s * 1.7, -4, f * Z], [s * 7.4, -4, f * Z], [s * 7.4, 0, f * Z], [s * 1.7, 0, f * Z], tone(GRAN, .85)); }
    tunnel(b, 0, 1.7, 3.6, -Z, Z, -1);
    addBox(b, -1.75, 1.75, -1.5, .06, -Z - 1.6, Z + 1.6, 0x9a9387);
    for (let i = 0; i < 6; i++) d.pushQuad(0, [-1.7, .068, -3.9 + i * 1.4], [-1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.9 + i * 1.4], C.joint);
    // Plank doors, iron studded, folded back against the passage.
    for (const s of [-1, 1]) { const x = s * 1.6; addBox(b, x - .06, x + .06, .08, 2.6, -.4, 1.35, 0x4e4238); for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) { const y = .3 + i * .34, z = -.25 + k * .36; d.pushQuad(0, [x - s * .075, y, z], [x - s * .075, y + .1, z + .05], [x - s * .075, y, z + .1], [x - s * .075, y - .1, z + .05], 0x77716a); } }
    addBox(b, -7.6, 7.6, TOP, TOP + .2, -Z - .12, Z + .12, 0xaaa396);
    // Pavilion.
    const y = TOP + .2, xs = [-4.2, -1.45, 1.45, 4.2], zs = [-2.05, 0, 2.05], wt = y + 2.75;
    body(L, { xs, zs, y0: y, y1: wt, r: .19, wood: RED, round: 8, head: .34, base: .16, sides: { front: 'plank', back: 'plank', left: 'plank', right: 'plank' }, opt: { wood: 0x6a7a6c } });
    // Wing brackets on the columns.
    for (const x of [...xs, -2.85, 0, 2.85]) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) addBox(d, x - .1, x + .1, wt + k * .17, wt + .15 + k * .17, s * 2.05 - .1 - .22 * (k + 1), s * 2.05 + .1 + .22 * (k + 1), k ? 0x9a5a44 : GREEN, 0, { bottom: true });
    addBox(b, -4.35, 4.35, wt, wt + .36, -2.2, 2.2, 0xa88f6c);
    for (const s of [-1, 1]) addBox(b, -4.5, 4.5, wt - .02, wt + .1, s * 2.08 - .13, s * 2.08 + .13, GREEN);
    giwaRoof(L, { X: 6.15, Z: 4.1, y: wt + .1, h: 2.7, g: .46, lift: .5, wx: 4.2, wz: 2.05, nu: 8, gap: .5, rafters: .46, soffit: 0x7d9184, rafter: 0x8a4d3c, gable: 0x8d5243, lime: true, ornament: .35 });
    addBox(b, -1.1, 1.1, wt - .5, wt + .2, 2.28, 2.38, 0x2b2a28); d.pushQuad(0, [-1, wt - .42, 2.39], [1, wt - .42, 2.39], [1, wt + .12, 2.39], [-1, wt + .12, 2.39], 0xc9c0aa);
    addBox(b, -.13, .13, 3.28, 3.58, -.12, .12, 0xf0d7a0, GLOW, { bottom: true });
    // Side doors standing on the wall walk beside the pavilion.
    for (const s of [-1, 1]) {
      const x = s * 6.75, t = TOP + .2;
      for (const z of [-.95, .95]) addBox(b, x - .1, x + .1, t, t + 2.1, z - .1, z + .1, RED);
      addBox(b, x - .05, x + .05, t + .1, t + 1.95, -.85, .85, 0x66766a); addBox(b, x - .12, x + .12, t + 1.95, t + 2.15, -1.2, 1.2, RED);
      place(L, { x, y: t + 2.2, ry: Math.PI / 2 }, L => giwaRoof(L, { X: 1.5, Z: .75, y: 0, h: .62, kind: 'matbae', lift: .08, ridgeLift: .05, wx: 1, wz: .1, nu: 2, gap: .3, rafters: 0, ridgeH: .18, ridgeW: .2, ornament: 0, soffit: 0x6d5540 }));
      for (const f of [-1, 1]) addBox(b, x - .2, x + .2, t, t + 1.35, f * 1.75 - .8, f * 1.75 + .75, tone(GRAN, .95));
    }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = s * (4.9 + k * 0), z = Z; if (k) continue; addBox(b, Math.min(a, s * 7.4), Math.max(a, s * 7.4), TOP + .2, TOP + 1.2, z - .45, z, 0xaca597); }
    // Stone stair to the wall walk behind the west side.
    const n = 13; for (let i = 0; i < n; i++) addBox(b, -14 + i * .48, -7.4, -2.5, -.9 + (i + 1) * (TOP + .9) / n, -4.5, -2.7, tone(GRAN, i % 2 ? .95 : 1.05));
  });
  const { b } = L, back = DEPTH, grass = 0x7f7b55;
  WALLS.forEach((w, i) => {
    const n = WALLS[i + 1]?.side === w.side ? WALLS[i + 1] : null;
    place(L, w, L => {
      const { b, d } = L, { len, top, foot } = w;
      // Lawn face, back course, walk and the end faces that show where the walk steps.
      if (w.water) archFace(b, 0, len, foot - 1, top, 0, 1, { cx: len / 2, w: 1, h: foot + 1.6, seed: 40, course: .6 }), b.pushQuad(0, [len / 2 - 1.1, foot - 1, -.5], [len / 2 + 1.1, foot - 1, -.5], [len / 2 + 1.1, foot + 1.7, -.5], [len / 2 - 1.1, foot + 1.7, -.5], 0x25231f, [0, 0, 1]);
      else masonry(b, edge([0, 0], [len, 0], -1), { y0: foot, y1: top, course: .62, len: 1.25, hex: GRAN, seed: 50 + i });
      b.pushQuad(0, [0, foot - 2.5, 0], [len, foot - 2.5, 0], [len, foot, 0], [0, foot, 0], tone(GRAN, .8), [0, 0, 1]);
      b.pushQuad(0, [0, top + .01, -back], [0, top + .01, 0], [len, top + .01, 0], [len, top + .01, -back], 0x9c9483, [0, 1, 0]);
      for (const [x, k] of [[0, -1], [len, 1]]) b.pushQuad(0, [x, foot - 2.5, -back], [x, foot - 2.5, 0], [x, top, 0], [x, top, -back], tone(GRAN, .86), [k, 0, 0]);
      // Three grassed steps with low stone risers behind.
      for (let k = 0; k < 3; k++) { const h = (top - foot - .2) / 3, y = top - k * h, z = -back - k * 1.5; b.pushQuad(0, [0, y - h, z], [len, y - h, z], [len, y, z], [0, y, z], tone(GRAN, .9 - k * .03), [0, 0, -1]); b.pushQuad(0, [0, y - h, z - 1.5], [0, y - h, z], [len, y - h, z], [len, y - h, z - 1.5], tone(grass, 1 + k * .04), [0, 1, 0]); if (k === 2) b.pushQuad(0, [0, y - h - 2.5, z - 1.5], [len, y - h - 2.5, z - 1.5], [len, y - h, z - 1.5], [0, y - h, z - 1.5], tone(GRAN, .8), [0, 0, -1]); }
      const m = Math.max(1, Math.round(len / 2.4)), q = len / m;
      for (let k = 0; k < m; k++) { const a = k * q + .08, e = (k + 1) * q - .08; addBox(b, a, e, top, top + 1.05, -.5, -.04, tone(0xaca597, .94 + (k * 3 % 4) * .04)); addBox(b, a - .05, e + .05, top + 1.05, top + 1.2, -.6, .06, 0x857f75, 0, { bottom: true });
        for (const [u, v] of [[.25, .45], [.5, .3], [.75, .45]]) for (const [z, f] of [[-.025, 1], [-.515, -1]]) { const x = a + (e - a) * u; d.pushQuad(0, [x - .09, top + v, z], [x + .09, top + v, z], [x + .09, top + v + .22, z], [x - .09, top + v + .22, z], 0x35322e, [0, 0, f]); } }
    });
    // Wedge that closes the bend at the back.
    if (n) { const [p, q] = w.side === 'w' ? [n, w] : [w, n], O = [q.x, q.z], A = at(p, [p.len, -back - 4.5]), B = at(q, [0, -back - 4.5]), t = Math.min(p.top, q.top), f = Math.min(p.foot, q.foot);
      if ((A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]) !== 0) { const M = k => [k(A), k(B)], mix = (C, r) => [O[0] + (C[0] - O[0]) * r, O[1] + (C[1] - O[1]) * r], r0 = back / (back + 4.5);
        const tri = (r, y, c) => { const [a1, b1] = M(C => mix(C, r)); const up = (a1[1] - O[1]) * (b1[0] - O[0]) - (a1[0] - O[0]) * (b1[1] - O[1]) > 0, [u, v] = up ? [a1, b1] : [b1, a1]; b.pushTri(0, [O[0], y, O[1]], [u[0], y, u[1]], [v[0], y, v[1]], c); };
        tri(r0, t, 0x9c9483); for (let k = 0; k < 3; k++) { const h = (t - f - .2) / 3, r = (back + k * 1.5) / (back + 4.5), y = t - k * h, [a1, b1] = M(C => mix(C, r)); b.pushQuad(0, [a1[0], y - h, a1[1]], [b1[0], y - h, b1[1]], [b1[0], y, b1[1]], [a1[0], y, a1[1]], tone(GRAN, .88)); tri((back + (k + 1) * 1.5) / (back + 4.5), y - h, tone(grass, 1 + k * .04)); } } }
  });
  return { L };
}
