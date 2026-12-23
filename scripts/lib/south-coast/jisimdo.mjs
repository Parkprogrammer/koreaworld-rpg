// Small unmanned lighthouse on the west slope of Jisimdo, Geoje.
// Source: a round structure about 12 m across and 15 m tall in OpenStreetMap (ODbL) above the west shore, taken here as
// the light and its terrace. No published drawing or list entry with dimensions was found, so the tower's size, form,
// colours and fittings are estimated after the usual white round concrete lights of this coast.
import { createLeveled, addBox, addStrut, addBlob, ribbon, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, stairs, loft, TAU } from './parts.mjs';

const WHITE = 0xd8d6cf, SHADE = 0xc2c0b8, STONE = 0x9f998c, PAVE = 0xb5afa3, STEEL = 0xa7aeb1, DARK = 0x4a5257;

export function jisimdo() {
  const L = createLeveled({ seed: 41, flat: true, emissive: [1, .9, .66] }), { b, d } = L;
  const P = 2.4, circle = (n, r, y, a0 = 0, a1 = TAU) => Array.from({ length: n + (a1 - a0 < TAU - .01 ? 1 : 0) }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const UP = .785; // the hill rises to the south-east
  // Round terrace: stone retaining wall downhill, a cut wall against the hill.
  lathe(b, 0, 0, [[6.2, -6.5], [5.9, P - .25]], STONE, { sides: 32 }); lathe(b, 0, 0, [[6.05, P - .25], [6.05, P]], SHADE, { sides: 32 }); slab(b, circle(32, 6.05, 0).map(p => [p[0], p[2]]), P, PAVE);
  for (let r = 0; r < 9; r++) { const y = -4.6 + r * .75, R = 6.14 - (y + 6.5) / 8.65 * .3 + .02; ribbon(d, circle(20, R, y, UP + 1.3, UP + TAU - 1.3), .05, 0x7d776b); for (let k = 0; k < 14; k++) { const a = UP + 1.45 + (k + (r % 2) * .5) / 14 * 3.3; ribbon(d, [[Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(a) * (R - .02), y + .75, Math.sin(a) * (R - .02)]], .05, 0x7d776b, { across: [-Math.sin(a), 0, Math.cos(a)] }); } }
  { const n = 12, a0 = UP - 1.25, a1 = UP + 1.25; for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, E = a0 + (a1 - a0) * (i + 1) / n; if (i === 6) continue; const h = t => P + .9 + 2.5 * Math.cos((t - UP) / 1.25 * Math.PI / 2), q = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
    facet(b, [q(A, 5.95, P), q(E, 5.95, P), q(E, 5.95, h(E)), q(A, 5.95, h(A))], q((A + E) / 2, 9, 3), STONE); facet(b, [q(A, 6.35, P - 1), q(E, 6.35, P - 1), q(E, 6.35, h(E)), q(A, 6.35, h(A))], [0, 3, 0], STONE);
    facet(b, [q(A, 5.9, h(A)), q(E, 5.9, h(E)), q(E, 6.4, h(E)), q(A, 6.4, h(A))], [0, -9, 0], SHADE); } }
  // Terrace rail on the open side.
  const span = circle(22, 5.8, P, UP + 1.3, UP + TAU - 1.3);
  for (const [k, w, B] of [[1.1, .075, b], [.75, .04, d], [.4, .04, d]]) ribbon(B, span.map(p => [p[0], p[1] + k, p[2]]), w, WHITE); span.forEach((p, i) => addStrut(i % 2 ? d : b, p, [p[0], p[1] + 1.1, p[2]], .035, WHITE));
  // Steps down from the hill path.
  { const S = placedL(L, { ry: -UP + Math.PI / 2 }); stairs(S.b, { x: -.72, y: P, z: 5.7, n: 15, rise: .235, run: .25, w: 1.4, ry: Math.PI, hex: PAVE, foot: P - 1 }); addBox(S.b, -1.42, -.02, P + 1.4, P + 15 * .235, 9.45, 10.6, PAVE); for (const x of [-1.38, -.06]) { addStrut(S.b, [x, P + 1, 5.8], [x, P + 1 + 3.4, 9.6], .035, STEEL); for (let k = 0; k < 4; k++) addStrut(S.d, [x, P + .1 + k * 1.03, 5.95 + k * 1.15], [x, P + 1.1 + k * 1.03, 5.95 + k * 1.15], .03, STEEL); } }

  // Tower: flared foot, tapered shaft, gallery on a cove, lantern room with a low dome.
  const T = [-.6, -.6], Y = P, ring = (n, r, y) => Array.from({ length: n }, (_, i) => [T[0] + Math.cos(i / n * TAU) * r, y, T[1] + Math.sin(i / n * TAU) * r]);
  lathe(b, ...T, [[2.5, Y], [2.5, Y + .3], [2.3, Y + .3]], SHADE, { sides: 28 }); slab(b, ring(28, 2.5, 0).map(p => [p[0], p[2]]), Y + .3, SHADE);
  const shaft = [[2.1, Y + .3], [1.86, Y + .9], [1.66, Y + 2.6], [1.5, Y + 5.2], [1.4, Y + 8.1], [1.46, Y + 8.5], [1.72, Y + 8.85], [2.15, Y + 9.05], [2.2, Y + 9.05], [2.2, Y + 9.25], [1.1, Y + 9.25]];
  lathe(b, ...T, shaft, WHITE, { sides: 28 });
  for (const [y, r] of [[2.6, 1.68], [5.2, 1.52], [7.9, 1.43]]) lathe(d, ...T, [[r, Y + y - .09], [r + .06, Y + y - .05], [r + .06, Y + y + .05], [r, Y + y + .09]], SHADE, { sides: 28 });
  lathe(b, ...T, [[1.05, Y + 9.25], [1.05, Y + 9.95], [1.12, Y + 9.95], [1.12, Y + 10.05], [.95, Y + 10.05]], WHITE, { sides: 16 });
  lathe(b, ...T, [[.98, Y + 10.05], [.98, Y + 11.5]], 0x9dbcc2, { sides: 10, hard: true, bucket: GLASS });
  lathe(b, ...T, [[1.0, Y + 10.45], [1.0, Y + 11.1]], 0xfff0c4, { sides: 10, hard: true, bucket: GLOW });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; addStrut(b, [T[0] + Math.cos(a) * 1.02, Y + 10, T[1] + Math.sin(a) * 1.02], [T[0] + Math.cos(a) * 1.02, Y + 11.5, T[1] + Math.sin(a) * 1.02], .03, WHITE); }
  for (const y of [10.45, 11.1]) tube(d, ring(10, 1.03, Y + y), .02, WHITE, { sides: 4, closed: true });
  lathe(b, ...T, [[1.0, Y + 11.48], [1.24, Y + 11.48], [1.24, Y + 11.62], [1.08, Y + 11.85], [.72, Y + 12.2], [.3, Y + 12.4], [.16, Y + 12.42], [.16, Y + 12.62], [.24, Y + 12.7], [0, Y + 12.95]], WHITE, { sides: 20 });
  addStrut(b, [T[0], Y + 12.9, T[1]], [T[0], Y + 14.1, T[1]], .025, STEEL);
  for (const [k, w, B] of [[1.05, .07, b], [.7, .035, d], [.35, .035, d]]) ribbon(B, [...ring(20, 2.1, Y + 9.25 + k), ring(20, 2.1, Y + 9.25 + k)[0]], w, WHITE); ring(20, 2.1, Y + 9.25).forEach((p, i) => addStrut(i % 2 ? d : b, p, [p[0], p[1] + 1.05, p[2]], .028, WHITE));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a); facet(d, [[T[0] + c * 1.42, Y + 8.3, T[1] + s * 1.42], [T[0] + c * 1.45, Y + 9.03, T[1] + s * 1.45], [T[0] + c * 2.05, Y + 9.03, T[1] + s * 2.05]], [T[0] + c * 1.6 + s, Y + 8.8, T[1] + s * 1.6 - c], SHADE); }
  const face = (a, r) => placedL(L, { x: T[0] + Math.cos(a) * r, z: T[1] + Math.sin(a) * r, ry: Math.PI / 2 - a });
  // Door toward the steps with a hood and two risers, slit windows round the shaft.
  { const D = face(UP, 1.78); addBox(D.b, -.62, .62, Y + .3, Y + 2.65, -.6, .32, WHITE); addBox(D.b, -.42, .42, Y + .32, Y + 2.3, .32, .35, 0x5d7f8c); addBox(D.b, -.8, .8, Y + 2.65, Y + 2.8, -.5, .75, SHADE, 0, { bottom: true }); addBox(D.d, .24, .3, Y + 1.2, Y + 1.36, .35, .41, DARK); for (const y of [.75, 1.55]) addBox(D.d, -.3, .3, Y + y, Y + y + .5, .35, .365, 0x6f92a0); addBox(D.b, -.12, .12, Y + 2.4, Y + 2.56, .32, .44, 0xfff0c4, GLOW); addBox(D.b, -.7, .7, Y, Y + .16, .3, 1.1, SHADE); }
  for (const [a, y, r] of [[UP + 2.2, 3.6, 1.56], [UP - 2.2, 5.9, 1.46], [UP + .5, 6.6, 1.43], [UP + 3.2, 1.6, 1.74]]) { const F = face(a, r); addBox(F.b, -.27, .27, Y + y - .08, Y + y + .95, -.2, .07, SHADE); F.b.pushQuad(GLASS, [-.17, Y + y + .03, .08], [.17, Y + y + .03, .08], [.17, Y + y + .84, .08], [-.17, Y + y + .84, .08], 0x3f5661, [0, 0, 1]); addBox(F.d, -.33, .33, Y + y + .95, Y + y + 1.03, -.15, .17, WHITE, 0, { bottom: true }); addBox(F.d, -.015, .015, Y + y + .03, Y + y + .84, .08, .11, WHITE); }
  { const F = face(UP + Math.PI / 2, 1.03); addBox(F.b, -.3, .3, Y + 9.25, Y + 9.9, -.1, .05, 0x7d8a8e); }
  // Caged ladder up the shaft.
  { const F = face(UP - 1.2, 1.75), q = (x, y, z) => [x, Y + y, z - (y - 2.5) * .035]; for (const s of [-.21, .21]) addStrut(F.b, q(s, 2.3, .12), q(s, 10.2, .68), .03, STEEL); for (let k = 0; k < 22; k++) ribbon(F.d, [q(-.21, 2.5 + k * .34, .12 + k * .024), q(.21, 2.5 + k * .34, .12 + k * .024)], .04, STEEL); for (let k = 0; k < 6; k++) { const y = 3.8 + k * .95, o = .2 + k * .06; ribbon(F.d, [[-.3, 0], [-.36, .4], [0, .68], [.36, .4], [.3, 0]].map(([x, z]) => q(x, y, z + o)), .05, STEEL); } for (const [x, z] of [[-.36, .4], [0, .68], [.36, .4]]) ribbon(F.d, [q(x, 3.8, z + .2), q(x, 8.55, z + .5)], .04, STEEL, { across: [1, 0, 0] }); }
  // Battery hut and tilted solar panels, facing south.
  { const H = placedL(L, { x: -3.4, y: P, z: 1.9, ry: 0 }); addBox(H.b, -1.0, 1.0, -.1, 2.1, -.9, .9, WHITE); addBox(H.b, -1.15, 1.15, 2.1, 2.25, -1.05, 1.05, SHADE, 0, { bottom: true }); addBox(H.b, 1.0, 1.03, 0, 1.85, -.4, .4, 0x7f8b8f); addBox(H.d, 1.03, 1.08, .9, 1.05, .2, .28, DARK); for (let k = 0; k < 4; k++) addBox(H.d, -.5, .5, 1.3 + k * .13, 1.37 + k * .13, .9, .93, 0x8c9498);
    for (const x of [-.55, .55]) { loft(H.b, [[x - .5, 2.45, .95], [x + .5, 2.45, .95], [x + .5, 3.35, -.6], [x - .5, 3.35, -.6]], [[x - .5, 2.5, .98], [x + .5, 2.5, .98], [x + .5, 3.4, -.57], [x - .5, 3.4, -.57]], 0x2f4560, { bottom: true }); for (const t of [.25, .5, .75]) ribbon(H.d, [[x - .5, 2.51 + .9 * t, .985 - 1.55 * t], [x + .5, 2.51 + .9 * t, .985 - 1.55 * t]], .03, 0xb3babd, { across: [0, .5, -.86] }); addStrut(H.b, [x, 2.25, -.55], [x, 3.35, -.55], .035, STEEL); addStrut(H.d, [x, 2.25, .85], [x, 2.45, .85], .035, STEEL); } }
  tube(d, [[-2.4, P + .05, 1.4], [-2.0, P + .05, .6], [-1.6, P + .05, .5]], .04, DARK, { sides: 4 });
  // Rocks at the foot of the wall on the sea side.
  for (const [a, r, k, y] of [[2.6, 6.9, 1.5, -5], [3.5, 7.1, 1.9, -5.8], [4.3, 7.0, 1.4, -5.2], [3.0, 8.0, 1.0, -6]]) addBlob(b, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, rx: k * 1.2, ry: k * .8, rz: k, hex: 0x8a8479, shadeHex: 0x6b665d, sunHex: 0xa09a8d, jit: .22, sub: 1, seed: Math.round(a * 10) });
  return L;
}
