// Eunhaesa, Yeongcheon: the two storey gate pavilion Bohwaru, the main hall behind its court and the long west hall.
// Places and roof outlines from OpenStreetMap (ODbL) and an aerial view. Front of Bohwaru compared with a public tourism
// photograph; the halls' roofs with a second one. Estimated: all heights and bay widths, the front of the main hall.
import { addBox, addPolyFrustum, addTaperedBox, createLeveled } from '../leveled-kit.mjs';
import { place, boxPts, tone, stoneBase, outEdges, masonry, balustrade } from './hanok.mjs';
import { hall, stairs, rubbleTerrace, P } from './temple.mjs';

const G = { x: -3.6, y: 0, z: 34.8, ry: -.16 }, M = { x: 9.2, y: 4.6, z: -38.8, ry: -.17 }, W = { x: -13.2, y: 2.9, z: -24.8, ry: Math.PI / 2 - .12 };
export const SITE = { lat: 35.991835, lon: 128.789534, near: 900, dem: 160.7, name: '영천 은해사', nameEn: 'Eunhaesa Temple, Yeongcheon', gu: '경북 영천시',
  notes: 'Places and roof outlines from OpenStreetMap (ODbL) and an aerial view; the gate pavilion was compared with a public tourism photograph, the halls only by their roofs. Heights, bay widths and the front of the main hall are estimated.',
  note: '은해사 들머리의 다섯 칸 2층 누각 보화루가 높은 돌 주초 위에 서 있고, 마당 안쪽 돌단 위에 단청을 올린 큰 법당과 긴 서쪽 요사가 자리합니다.' };
export const POLY = [[0, -51], [21, -47.5], [19, -29], [0.5, -28.5], [-5.5, -11], [-1, 24], [11.5, 28.5], [9.5, 46], [-16.5, 42], [-13, 24.5], [-13, -10.5], [-21, -12.5], [-18, -39], [-4, -38]];

const RED = 0x8a3f33, GOLD = 0xc79f4f, TEAL = 0x3f8577;
const NEW = { ...P, post: RED, green: 0x3f7663, greenDark: 0x33604f, paper: 0x6d9c91, door: TEAL, plaster: GOLD, soffit: 0x4d7a62, rafter: 0x3f6a55, board: 0x7b3a32 };
const OLD = { ...NEW, post: 0x7a4234, plaster: 0xc7a35e, paper: 0xc9c2a8, door: 0x6f8272, green: 0x54705f, soffit: 0x6a5a46, rafter: 0x5b4a3a };

function gate(L) {
  const { b, d } = L, xs = [-6.9, -4.15, -1.4, 1.4, 4.15, 6.9], zs = [-3.5, 0, 3.5], F = 3.45;
  // broad steps, floor and the tapering stone feet of the posts
  for (let i = 0; i < 5; i++) addBox(b, -9.3 - (i ? .3 : 0), 9.3 + (i ? .3 : 0), -1.5, .8 - i * .17, -5, 5.4 + i * .38, i % 2 ? 0xa39e92 : 0xb3aea2); 
  for (let i = 0; i < 5; i++) for (let x = -8 + (i % 2); x < 9; x += 3.1) d.pushQuad(0, [x, .63 - i * .17, 5.41 + i * .38], [x + .03, .63 - i * .17, 5.41 + i * .38], [x + .03, .8 - i * .17, 5.41 + i * .38], [x, .8 - i * .17, 5.41 + i * .38], 0x7c776c, [0, 0, 1]);
  for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < 2) continue; addTaperedBox(b, x - .38, x + .38, z - .38, z + .38, x - .26, x + .26, z - .26, z + .26, .8, 1.5, 0xbab5a9); addPolyFrustum(b, { cx: x, cz: z, y0: 1.5, y1: F, r0: .26, r1: .25, sides: z > 0 ? 8 : 5, hex: RED, capTop: false }); }
  // floor beams, deck, painted lower doors in the outer bays, stone and tile side walls
  addBox(b, -8, 8, F - .1, F + .12, -4.6, 4.7, 0x7a3a2e, 0, { bottom: true }); for (const x of xs) addBox(b, x - .16, x + .16, F - .45, F - .1, -4.4, 4.75, RED, 0, { bottom: true }); for (const z of zs) addBox(b, -7.6, 7.6, F - .5, F - .1, z - .14, z + .14, 0x35604f, 0, { bottom: true });
  for (const s of [-1, 1]) { const m = s * 5.52; addBox(b, m - 1.12, m + 1.12, .8, F - .5, -.12, .12, RED); for (const k of [-1, 1]) { addBox(b, m + k * .52 - .47, m + k * .52 + .47, .95, F - .7, .12, .17, TEAL); d.pushQuad(0, [m + k * .52 - .3, 1.3, .18], [m + k * .52 + .3, 1.3, .18], [m + k * .52 + .3, 2.5, .18], [m + k * .52 - .3, 2.5, .18], 0x8fb3a2, [0, 0, 1]); d.pushQuad(0, [m + k * .52 - .2, 1.5, .19], [m + k * .52 + .16, 1.45, .19], [m + k * .52 + .22, 2.3, .19], [m + k * .52 - .1, 2.35, .19], 0x5d8a86, [0, 0, 1]); } 
    const o = s * 9.7, w = [Math.min(s * 7.3, s * 12.2), Math.max(s * 7.3, s * 12.2)]; outEdges(...w, -.35, .35).forEach((e, i) => { e.quad(b, 0, e.len, -1.5, 2.1, 0, 0x9b8b72); if (!(i % 2)) masonry(d, e, { y0: 0, y1: 2.1, course: .52, len: 1.1, seed: 3 + i, o: .02, hex: 0xa3937a }); }); const X0 = w[0] - .1, X1 = w[1] + .1; for (const k of [-1, 1]) { b.pushQuad(0, [X0, 2.05, k * .75], [X1, 2.05, k * .75], [X1, 2.55, 0], [X0, 2.55, 0], 0x4d5156, [0, 1, k * .7]); for (let x = X0 + .2; x < X1; x += .6) d.pushQuad(0, [x, 2.11, k * .75], [x + .2, 2.11, k * .75], [x + .2, 2.61, 0], [x, 2.61, 0], 0x6a6f74, [0, 1, k * .7]); } addBox(b, X0, X1, 2.5, 2.72, -.12, .12, 0x3d4145); }
  hall(L, { xs, zs, y0: F + .1, colH: 2.55, br: .95, over: 1.75, rise: 2.75, kind: 'paljak', g: .36, pal: NEW, per: 1.375, out: .75, lift: .5, gap: .68, raf: 1.4, leaves: 2, lattice: 'plain', sides: { front: ['door', 'open', 'open', 'open', 'door'], back: ['wall', 'open', 'open', 'open', 'wall'], left: 'wall', right: 'wall' }, plaque: 0, r: .22, nu: 8, ridgeH: .45, ornament: .5 });
  // yellow side panels and open leaves of the three middle bays
  for (const m of [-2.78, 0, 2.78]) for (const s of [-1, 1]) { addBox(b, m + s * .98 - .24, m + s * .98 + .24, F + .5, F + 2.05, 3.42, 3.5, GOLD); addBox(d, m + s * .98 - .28, m + s * .98 + .28, F + 1.2, F + 1.28, 3.5, 3.53, RED); addBox(b, m + s * .6 - .1, m + s * .6 + .1, F + .2, F + 2.05, 3.3, 3.46, TEAL); }
  for (const m of [-5.52, -2.78, 2.78, 5.52]) addBox(b, m - .85, m + .85, F + 2.78, F + 3.3, 3.72, 3.8, GOLD);
  addBox(b, -1.25, 1.25, F + 2.45, F + 3.35, 4.3, 4.42, 0x23211f); addBox(d, -1.32, 1.32, F + 3.35, F + 3.42, 4.28, 4.45, 0x8a6a3c); for (const x of [-.78, 0, .78]) { d.pushQuad(0, [x - .24, F + 2.62, 4.43], [x - .14, F + 2.62, 4.43], [x - .14, F + 3.2, 4.43], [x - .24, F + 3.2, 4.43], 0xd8d2c2, [0, 0, 1]); d.pushQuad(0, [x - .1, F + 2.85, 4.43], [x + .26, F + 2.85, 4.43], [x + .26, F + 2.95, 4.43], [x - .1, F + 2.95, 4.43], 0xd8d2c2, [0, 0, 1]); d.pushQuad(0, [x + .06, F + 2.62, 4.43], [x + .16, F + 2.62, 4.43], [x + .16, F + 3.2, 4.43], [x + .06, F + 3.2, 4.43], 0xd8d2c2, [0, 0, 1]); }
  const y = F + .12, X = 7.8, Z = 4.5; balustrade(L, [[-X, y, -4.4], [-X, y, Z], [X, y, Z], [X, y, -4.4]], { h: .95, wood: RED, gap: .9 }); for (let x = -7.3; x < 7.4; x += 1.4) addBox(d, x - .3, x + .3, y + .12, y + .3, Z + .01, Z + .05, TEAL);
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84 } }), { b, d } = L;
  place(L, G, () => gate(L));
  place(L, M, () => { // main hall on its terrace above the court
    const fy = 1.35; rubbleTerrace(L, -9.6, 9.6, -7.6, 9, -3, 1, { faces: [0, 1, 3], course: .6, len: 2, hex: 0xa59f92, floor: 0xb9ad96 }); stoneBase(L, -8, 8, -5.9, 5.9, .4, fy); for (const x of [0]) stairs(L, x - 1.6, x + 1.6, 9.06, 11, -.6, 1, { hex: 0xaea99d });
    hall(L, { xs: [-6.7, -4.1, -1.45, 1.45, 4.1, 6.7], zs: [-4.6, -1.5, 1.5, 4.6], y0: fy, colH: 3.5, br: 1.2, over: 2.3, rise: 3.6, kind: 'paljak', g: .42, pal: OLD, per: 1.38, out: .95, lift: .6, gap: .9, raf: 1.9, leaves: 3, lattice: 'plain', sides: { front: 'door', right: ['wall', 'wall', 'door'], left: ['door', 'wall', 'wall'], back: 'wall' }, plaque: 2.1, r: .25, nu: 6, ridgeH: .5, ornament: .6 });
  });
  place(L, W, () => { // long west hall facing the court
    stoneBase(L, -10.9, 10.9, -4.4, 4.4, -2.5, .6);
    hall(L, { xs: [-10, -6.7, -3.35, 0, 3.35, 6.7, 10], zs: [-3.5, 0, 3.5], y0: .6, colH: 3, br: .4, over: 1.75, rise: 2.6, kind: 'paljak', g: .4, pal: OLD, per: 3.4, out: .4, lift: .45, gap: 1.3, raf: 5, leaves: 2, lattice: 'plain', sides: { front: 'door', back: 'wall', left: 'wall', right: 'wall' }, plaque: 0, r: .19, round: 5, nu: 4, ridgeH: .42, ornament: .45 });
  });
  return L;
}
export const COLL = () => [{ pts: boxPts(G, -9.3, 9.3, -5, 5.4), h: .8 }, ...[-6.9, -4.15, -1.4, 1.4, 4.15, 6.9].flatMap(x => [-3.5, 3.5].map(z => ({ pts: boxPts(G, x - .38, x + .38, z - .38, z + .38), h: 9 }))), { pts: boxPts(G, -12.2, -4.4, -.35, .35), h: 2.6 }, { pts: boxPts(G, 4.4, 12.2, -.35, .35), h: 2.6 }, { pts: boxPts(M, -9.6, 9.6, -7.6, 9), h: 5.6 }, { pts: boxPts(M, -6.8, 6.8, -4.7, 4.7), h: 14 }, { pts: boxPts(W, -10.2, 10.2, -3.6, 3.6), h: 8 }];
