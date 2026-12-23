// Woljeonggyo, the rebuilt Silla covered bridge over Namcheon, with both two-storey gate pavilions.
// Published: 66.15 m long without the gatehouses, bridge structure 2008 to 2013, gatehouses 2016 to
// 2018 (en.wikipedia.org/wiki/Woljeonggyo); four ship-shaped stone piers about 13.9 m long and 2.7 m
// wide, 12.7 m apart (koreascience.kr JAKO200731235451692). Roof outlines: OpenStreetMap (ODbL).
// Estimated: heights, bay sizes, bracket and lattice patterns, colours, step count.
import { createLeveled, addBox, GLOW } from '../leveled-kit.mjs';
import { giwaRoof, place, at, boxPts, outEdges, tone } from './hanok.mjs';
import { P, skirt, brackets, posts, rail, lattice } from './parts.mjs';

const DECK = 4, RY = .0085, FRAME = { ry: RY }, GN = -44.6, GS = 44.7;
const OX = [-9, -5.7, -2.2, 2.2, 5.7, 9], OZ = [-5.1, -1.8, 1.8, 5.1];

/** Pier with a pointed bow at both ends, x along the stream. */
function pier(b, z) {
  const ring = (k, h) => [[-7.2 * k, 0], [-5.2 * k, -1.45 * h], [5.2 * k, -1.45 * h], [7.2 * k, 0], [5.2 * k, 1.45 * h], [-5.2 * k, 1.45 * h]];
  const ys = [-3, -.9, -.1, .7, 1.5, 2.3], tones = [0x8d877c, 0xa39d92, 0xb0aa9f, 0xa8a297, 0xb4aea3];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ring(1 - .008 * i, 1 - .012 * i);
    a.forEach((p, j) => { const q = a[(j + 1) % 6]; b.pushQuad(0, [p[0], ys[i], z + p[1]], [q[0], ys[i], z + q[1]], [q[0], ys[i + 1], z + q[1]], [p[0], ys[i + 1], z + p[1]], tones[(i * 2 + j) % 5]); });
  }
  const t = ring(.97, .96); for (let i = 1; i < 5; i++) b.pushTri(0, [t[0][0], 2.3, z + t[0][1]], [t[i][0], 2.3, z + t[i][1]], [t[i + 1][0], 2.3, z + t[i + 1][1]], P.granite, [0, 1, 0]);
}
function gallery(L) {
  const { b, d } = L, z0 = -36.6, z1 = 36.8, xs = [-5.6, -2.5, 2.5, 5.6];
  for (const z of [-19.1, -6.37, 6.37, 19.1]) {
    pier(b, z);
    // Stepped timber cushions that carry the deck beams.
    for (const [w, y, l] of [[.9, 2.3, 6.1], [1.9, 2.75, 6.2]]) addBox(b, -l, l, y, y + .45, z - w, z + w, y > 2.5 ? P.red : P.redDark, 0, { bottom: true });
  }
  // Deck: edge beam, underside and boards.
  addBox(b, -6.35, 6.35, 3.2, DECK, z0, z1, P.red, 0, { bottom: true, top: false });
  b.pushQuad(0, [-6.35, DECK, z0], [-6.35, DECK, z1], [6.35, DECK, z1], [6.35, DECK, z0], 0x9a7d5f, [0, 1, 0]);
  for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8; d.pushQuad(0, [x - .015, DECK + .01, z0], [x + .015, DECK + .01, z0], [x + .015, DECK + .01, z1], [x - .015, DECK + .01, z1], 0x6f5842, [0, 1, 0]); }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = -33.4 + i * 6.12; d.pushQuad(0, [s * 6.38, 3.3, z - .16], [s * 6.38, 3.3, z + .16], [s * 6.38, 3.62, z + .16], [s * 6.38, 3.62, z - .16], P.ochre, [s, 0, 0]); }
  const n = 22, bay = (z1 - z0 - 1) / n, zs = Array.from({ length: n + 1 }, (_, i) => z0 + .5 + i * bay);
  posts(L, zs.flatMap(z => [[xs[0], z], [xs[3], z]]), DECK, 8.1, .24, { sides: 5 });
  posts({ b, d: { ...d, pushQuad() {}, pushTri() {} } }, zs.flatMap(z => [[xs[1], z], [xs[2], z]]), DECK, 8.6, .24, { sides: 4 });
  for (const x of xs) { const o = Math.abs(x) > 4; addBox(b, x - .15, x + .15, o ? 7.45 : 8.2, o ? 7.9 : 8.6, z0, z1, o ? P.teal : P.tealDark, 0, { bottom: true, top: false }); }
  // Cross beams, brackets on the outer posts.
  zs.forEach((z, i) => {
    addBox(i % 2 ? d : b, -5.6, 5.6, 7.9, 8.25, z - .14, z + .14, P.tealDark, 0, { bottom: true, top: false });
    for (const s of [-1, 1]) {
      b.pushQuad(0, [s * 5.9, 7.9, z - .5], [s * 5.9, 7.9, z + .5], [s * 6.5, 8.35, z + .75], [s * 6.5, 8.35, z - .75], P.teal, [s, -.5, 0]);
      d.pushQuad(0, [s * 6.56, 8.02, z - .12], [s * 6.56, 8.02, z + .12], [s * 6.56, 8.24, z + .12], [s * 6.56, 8.24, z - .12], P.ochre, [s, 0, 0]);
    }
  });
  for (const s of [-1, 1]) {
    b.pushQuad(0, [s * 5.75, 7.9, z0], [s * 5.75, 7.9, z1], [s * 5.75, 8.5, z1], [s * 5.75, 8.5, z0], P.tealDark, [s, 0, 0]);
    rail(L, [s * 6.05, z0], [s * 6.05, z1], DECK, { gap: 73.4 / 22 });
    // Lamp strip on the inner beams, the warm ceiling light seen at night.
    b.pushQuad(GLOW, [s * 2.7, 8.2, z0 + 1], [s * 2.7, 8.2, z1 - 1], [s * 2.7, 8.6, z1 - 1], [s * 2.7, 8.6, z0 + 1], 0xe8c890, [s, 0, 0]);
    b.pushQuad(GLOW, [s * 5.78, 7.96, z0 + 1], [s * 5.78, 7.96, z1 - 1], [s * 5.78, 8.16, z1 - 1], [s * 5.78, 8.16, z0 + 1], 0xd9b078, [s, 0, 0]);
  }
  b.pushQuad(0, [-5.6, 8.62, z0], [-5.6, 8.62, z1], [5.6, 8.62, z1], [5.6, 8.62, z0], 0x77745a, [0, -1, 0]);
  b.pushQuad(GLOW, [-2.3, 8.58, z0 + 1], [-2.3, 8.58, z1 - 1], [2.3, 8.58, z1 - 1], [2.3, 8.58, z0 + 1], 0xb98d58, [0, -1, 0]);
  place(L, { ry: Math.PI / 2, z: .1 }, () => giwaRoof(L, { X: 37.2, Z: 7.5, y: 8.75, h: 3.7, kind: 'matbae', lift: 0, ridgeLift: 0, wx: 37, wz: 5.7, nu: 4, gap: 2.2, flat: true, soffit: P.teal, rafter: P.redDark, rafters: 0, gable: P.white, ornament: 0, ridgeH: .5, ribW: .11 }));
}

function gate(L) {
  const { b, d } = L, W = 9, D = 5.1, lamp = 0xe8c890;
  // Stone terrace.
  addBox(b, -11.6, 11.6, -3, DECK - .22, -8.3, 8.3, 0xa39d92, 0, { top: false });
  addBox(b, -11.75, 11.75, DECK - .22, DECK, -8.45, 8.45, 0xb9b3a7);
  for (const e of outEdges(-11.6, 11.6, -8.3, 8.3)) for (let r = 0; r < 2; r++) { const y = DECK - .22 - r * .75; e.quad(d, 0, e.len, y - .02, y + .02, .012, P.joint); const n = Math.round(e.len / 4.2); for (let i = 0; i < n; i++) { const s = e.len * (i + (r % 2 ? .75 : .25)) / n; e.quad(d, s - .02, s + .02, y - .75, y, .012, P.joint); } }
  // Open ground storey.
  posts(L, OX.flatMap(x => OZ.map(z => [x, z])).filter(([x, z]) => Math.abs(z) > 4 || Math.abs(x) > 8 || Math.abs(x) < 6 && Math.abs(x) > 5), DECK, 8.7, .3, { sides: 5 });
  addBox(b, -W, W, 8.55, 8.75, -D, D, 0x6f7a63, 0, { bottom: true, top: false });
  for (const e of outEdges(-W, W, -D, D)) { e.bar(b, 0, e.len, 7.95, 8.5, -.14, .14, P.teal); e.quad(b, 0, e.len, 7.95, 8.5, -.14, P.teal); e.quad(d, 0, e.len, 8.12, 8.3, .15, P.ochre); e.quad(b, .6, e.len - .6, 7.86, 7.95, -.1, lamp, GLOW); }
  // End bays keep low rails, the middle three stay open.
  for (const s of [-1, 1]) { rail(L, [s * W, -D], [s * W, D], DECK, { gap: 1.7 }); for (const z of [-D, D]) rail(L, [s * W, z], [s * 5.7, z], DECK, { gap: 1.65 }); }
  brackets(L, -W, W, -D, D, 8.7, 9.45, { gap: 3.6, out: .9, near: false });
  skirt(L, { X: 11.75, Z: 7.95, tx: 8.2, tz: 4.35, y: 9.5, h: 1.5, lift: .5, nu: 5, gap: 2.1 });
  // Upper storey with lattice windows all round and a small gallery rail.
  for (const e of outEdges(-8.05, 8.05, -4.2, 4.2)) {
    const n = e.len > 10 ? 5 : 3; e.quad(b, 0, e.len, 10.7, 11.35, .02, P.red); e.quad(b, 0, e.len, 13.1, 13.45, .06, P.teal); e.quad(d, 0, e.len, 13.2, 13.32, .08, P.ochre);
    for (let i = 0; i < n; i++) lattice(L, e, e.len * i / n + .18, e.len * (i + 1) / n - .18, 11.35, 13.1, { leaves: 4, bars: 2, rows: 2, bar: P.tealDark, lit: n === 5 ? i % 2 === 0 : i === 1, paper: n === 5 && i % 2 === 0 || n === 3 && i === 1 ? 0xd9c196 : P.cream });
    for (let i = 0; i <= n; i++) e.quad(b, Math.max(0, e.len * i / n - .2), Math.min(e.len, e.len * i / n + .2), 10.7, 13.45, .14, P.red);
    e.quad(b, -.6, e.len + .6, 11.6, 11.74, .6, P.red); e.quad(b, -.5, e.len + .5, 11.05, 11.38, .58, P.teal);
    const m = Math.round(e.len / 2); for (let i = 0; i <= m; i++) e.quad(d, e.len * i / m - .05, e.len * i / m + .05, 11.0, 11.62, .62, P.red);
  }
  brackets(L, -8.05, 8.05, -4.2, 4.2, 13.45, 14.1, { gap: 3.6, out: .8, near: false });
  giwaRoof(L, { X: 11.2, Z: 7.4, y: 14.1, h: 3.7, g: .46, lift: .6, wx: 8.05, wz: 4.2, nu: 5, gap: 1.9, flat: true, soffit: P.teal, rafter: P.redDark, rafters: 2.6, gable: P.red, ornament: .7, ridgeH: .5 });
  // Blank name board under the upper eave.
  const e = outEdges(-8.05, 8.05, -4.2, 4.2).find(q => q.p(0, 0, 1)[2] > 5); e.quad(b, 6.6, 9.5, 12.9, 14, 1.15, 0x2f3431); e.quad(d, 6.45, 9.65, 12.75, 14.15, 1.13, P.ochre);
}

const steps = 10;
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .72, .4], matte: { rough: .82, metal: .02 } }), { b, d } = L;
  place(L, FRAME, () => {
    gallery(L);
    place(L, { z: GN, ry: Math.PI }, () => gate(L)); place(L, { z: GS }, () => gate(L));
    // Wide steps from each bank.
    for (const s of [-1, 1]) for (let i = 0; i < steps; i++) { const y = DECK - .17 * (i + 1), z = s * (53 + .34 * i), e = s * (53 + .34 * (i + 1)); b.pushQuad(0, [-5, y, z], [5, y, z], [5, y, e], [-5, y, e], 0xb4aea3, [0, 1, 0]); b.pushQuad(0, [-5, i === steps - 1 ? .3 : y - .17, e], [5, i === steps - 1 ? .3 : y - .17, e], [5, y, e], [-5, y, e], 0x968f84, [0, 0, s]); }
    for (const s of [-1, 1]) for (const x of [-5.35, 5.35]) { const z = s * 53, e = s * 56.4; b.pushQuad(0, [x, .3, z], [x, .3, e], [x, 2.3, e], [x, 4, z], P.granite, [Math.sign(x), 0, 0]); for (const w of [-.3, .3]) b.pushQuad(0, [x + w, .3, z], [x + w, .3, e], [x + w, 2.35, e], [x + w, 4.05, z], P.granite, [w, 0, 0]); b.pushQuad(0, [x - .3, 4.05, z], [x + .3, 4.05, z], [x + .3, 2.35, e], [x - .3, 2.35, e], 0xbab4a8, [0, 1, .4 * s]); b.pushQuad(0, [x - .3, .3, e], [x + .3, .3, e], [x + .3, 2.35, e], [x - .3, 2.35, e], P.granite, [0, 0, s]); }
  });
  return L;
}
const box = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(FRAME, x0, x1, z0, z1), h, ...(low != null ? { low } : {}) });
export const coll = [
  box(-6.35, 6.35, -36.6, 36.8, DECK, 3.2),
  ...[-1, 1].map(s => box(s * 6.05 - .1, s * 6.05 + .1, -36.6, 36.8, 5, 3.2)),
  ...[-19.1, -6.37, 6.37, 19.1].map(z => box(-6.2, 6.2, z - 1.45, z + 1.45, 2.3)),
  ...[GN, GS].flatMap(z => [box(-11.75, 11.75, z - 8.45, z + 8.45, DECK), ...[-9, 9].map(x => box(x - .3, x + .3, z - 5.1, z + 5.1, 5)), ...[-5.7, 5.7].flatMap(x => [-5.1, 5.1].map(q => box(x - .3, x + .3, z + q - .3, z + q + .3, 8.6))), ...[-1, 1].flatMap(s => [-5.1, 5.1].map(q => box(Math.min(s * 9, s * 5.7), Math.max(s * 9, s * 5.7), z + q - .1, z + q + .1, 5))), box(-8, 8, z - 4.2, z + 4.2, 17, 8.6)]),
];
const slope = s => { // plane y = DECK at |z| = 53 falling .17 per .34
  const c = Math.cos(RY), n = Math.sin(RY), k = -.5 * s; // local z = -x sin + z cos ... in the turned frame
  return [DECK + 53 * .5, +(k * c).toFixed(5), 0, +(k * n).toFixed(5)];
};
export const plat = [
  { pts: boxPts(FRAME, -6.35, 6.35, -36.6, 36.8), h: DECK },
  ...[GN, GS].map(z => ({ pts: boxPts(FRAME, -11.75, 11.75, z - 8.45, z + 8.45), h: DECK })),
  ...[-1, 1].map(s => ({ pts: boxPts(FRAME, -5, 5, Math.min(s * 53, s * 56.6), Math.max(s * 53, s * 56.6)), slope: slope(s) })),
];
export const site = { frame: FRAME, at, tone };
