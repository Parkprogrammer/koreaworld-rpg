// Daegu Art Museum: a long pale building set into a slope, tall glass hall to the north.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { panelWall, finWall, roofRim, block, doors, edge, walls, slab, grow, GLASS, GLOW } from './facade.mjs';
import { plate, mix, steps } from './shapes.mjs';

const F = -4.5; // front floor, the ground there is 5 m lower than at the origin
const S = [[-48.5, -3.6], [-85.2, -7.1], [-88.3, 22.8], [23.7, 33.8], [38.7, 27.4], [40.1, 3], [28.6, 2.1], [-42.2, -11.7]];
const N = [[-45, -34.8], [-27.6, -33], [45, -37.3], [45, -19.2], [30.2, -15.8], [28.6, 2.1], [-42.2, -11.7]];
const T = [[45, -37.3], [89.7, -39.9], [100.8, -48.7], [110.2, -37.4], [119.3, -36.3], [45, -19.2]];
export function artMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .03 }, emissive: [1, .93, .78] }), { b, d } = L;
  const C = { white: 0xcfcec8, pale: 0xbdbdb8, dark: 0x81868a, glass: 0x5b7482, frame: 0xc6caca, stone: 0xa39f96, roof: 0xa5a49e };
  const NT = 14.5, ST = 12.4, TT = 4.4;
  // North block. Edge 1 is the 73 m front: the tall hall, 55 m of glass between slim fins.
  walls(N, (e, i) => {
    if (i === 5) return e.quad(b, 0, e.len, ST, NT, 0, C.pale);
    if (i !== 1) { panelWall(L, e, -9, NT, i % 2 ? C.pale : C.white, { w: 3.6, h: 2.4, from: F, tone: 0xb8b8b3 }); return; }
    panelWall(L, e, -9, NT, C.white, { s0: 0, s1: 6, from: F, w: 3, h: 2.4, tone: 0xc5c5bf }); panelWall(L, e, -9, NT, C.white, { s0: 61, s1: e.len, from: F, w: 3, h: 2.4, tone: 0xbfbfba });
    e.quad(b, 6, 61, -9, F + .4, 0, C.stone); e.quad(b, 6, 61, F + .4, NT - 1.6, -.9, C.glass, GLASS);
    e.quad(b, 6, 61, NT - 1.6, NT, 0, C.white); b.pushQuad(0, e.p(6, NT - 1.6, 0), e.p(6, NT - 1.6, -.9), e.p(61, NT - 1.6, -.9), e.p(61, NT - 1.6, 0), C.pale, [0, -1, 0]); b.pushQuad(0, e.p(6, F + .4, 0), e.p(6, F + .4, -.9), e.p(61, F + .4, -.9), e.p(61, F + .4, 0), C.stone, [0, 1, 0]);
    for (const s of [6, 61]) b.pushQuad(0, e.p(s, F + .4, 0), e.p(s, NT - 1.6, 0), e.p(s, NT - 1.6, -.9), e.p(s, F + .4, -.9), C.pale, [e.dx * (s < 9 ? 1 : -1), 0, e.dz * (s < 9 ? 1 : -1)]);
    for (let k = 0; k <= 20; k++) { const s = 6 + 55 * k / 20; e.bar(b, Math.max(6, s - .11), Math.min(61, s + .11), F + .4, NT - 1.6, -.9, .1, C.white); if (k < 20) e.quad(d, s + 1.35, s + 1.41, F + .4, NT - 1.6, -.84, C.frame); }
    for (const y of [-.4, 4.2, 8.8]) e.bar(b, 6, 61, y - .12, y + .12, -.9, -.6, C.frame); for (const y of [-2.4, 1.9, 6.5, 11]) e.quad(d, 6, 61, y - .04, y + .04, -.84, C.frame);
    // Ceiling lamps of the hall seen through the glass.
    for (let k = 1; k < 20; k += 2) e.quad(b, 6 + 55 * k / 20 + .3, 6 + 55 * (k + 1) / 20 - .3, NT - 2.6, NT - 2.2, -.8, 0xd9d6ca, GLOW);
    // Entrance: doors in a white portal under a thin canopy.
    e.bar(b, 24.5, 39.5, F + 3.9, F + 4.5, -.9, 6.2, C.white); for (const s of [25, 39]) e.bar(b, s - .25, s + .25, -8, F + 3.9, 5.3, 5.8, C.white);
    e.bar(b, 26, 38, F, F + 3.9, -.9, .4, C.dark); doors(L, { ...e, p: (s, y, o) => e.p(s, y, o + .4), quad: (k, a, z, y0, y1, o, h, m) => e.quad(k, a, z, y0, y1, o + .4, h, m), bar: (k, a, z, y0, y1, o0, o1, h, m) => e.bar(k, a, z, y0, y1, o0 + .4, o1 + .4, h, m) }, 32, 10, F + .05);
    for (let k = 0; k < 4; k++) e.bar(b, 27 + k * 3.2, 28.4 + k * 3.2, F + 3.82, F + 3.9, 2, 2.4, 0xdcd8c8, GLOW);
    // Two blank exhibition banners.
    e.quad(b, 1.2, 4.8, 2, 11, .12, 0x9a5b4c); e.quad(b, 63.2, 69.5, 6, 11.5, .12, 0x58717d);
    // Forecourt and steps toward the road.
    const p = [e.p(-6, 0, 0), e.p(-6, 0, 13), e.p(80, 0, 13), e.p(80, 0, 0)].map(v => [v[0], v[2]]); slab(b, p, F, 0xb5b1a7); walls(p, w => w.quad(b, 0, w.len, -11, F, 0, C.stone)); L.fore = p;
    steps(b, e, 20, 44, F, 8, { o: 13, hex: 0xaca89f });
    for (let k = 0; k < 14; k++) e.quad(d, -5.5 + k * 6.2, -5.4 + k * 6.2, F + .02, F + .03, 0, C.stone);
    for (const [a, z] of [[-5.5, 19.5], [44.5, 79.5]]) { for (const h of [.55, 1.05]) ribbon(d, [e.p(a, F + h, 12.7), e.p(z, F + h, 12.7)], .05, C.dark); for (let s = a; s <= z; s += 2.5) e.quad(d, s, s + .05, F, F + 1.05, 12.7, C.dark); }
    for (const s of [6, 50, 70]) { const q = e.p(s, F, 10.5); addStrut(b, q, [q[0], F + 4.4, q[2]], .07, C.dark); addBox(b, q[0] - .3, q[0] + .3, F + 4.3, F + 4.5, q[2] - .12, q[2] + .12, 0xd9d6ca, GLOW); }
    // Low stone benches.
    for (const s of [9, 14.5, 52, 58]) e.bar(b, s, s + 3.4, F, F + .45, 8, 8.6, 0x8f8b83);
  });
  roofRim(b, N, NT, { hex: C.white, top: C.roof, out: .1 });
  // South bar: closed galleries, a strip of windows high up, office windows to the west.
  walls(S, (e, i) => {
    if (i >= 6) return i === 7 ? panelWall(L, e, -9, ST, C.pale, { w: 3.6, h: 2.4, tone: 0xb7b7b2 }) : null;
    if (i === 1) { e.quad(b, 0, e.len, -6, 4.2, 0, C.stone); finWall(L, e, { y0: 4.2, y1: ST - .8, rows: 2, bay: 3, wall: C.white, glass: C.glass, lit: (c, r) => c === 3 && !r }); e.quad(b, 0, e.len, ST - .8, ST, 0, C.white); return; }
    panelWall(L, e, -6, ST, i === 2 ? C.white : C.pale, { w: 3.7, h: 2.4, from: 1, tone: 0xb7b7b2 });
    if (i !== 2) return;
    e.bar(b, 6, e.len - 8, 9.4, 11, 0, .12, C.dark); e.quad(b, 6.3, e.len - 8.3, 9.6, 10.8, .15, C.glass, GLASS); for (let s = 10; s < e.len - 9; s += 4) e.quad(d, s, s + .08, 9.6, 10.8, .18, C.frame);
    for (const s of [30, 82]) { e.bar(b, s - 5, s + 5, 3, 8.4, 0, .5, C.white); e.quad(b, s - 4.6, s + 4.6, 3.4, 8, .52, C.glass, GLASS); for (let k = 1; k < 4; k++) e.quad(b, s - 4.6 + k * 2.3 - .06, s - 4.6 + k * 2.3 + .06, 3.4, 8, .56, C.frame); e.quad(d, s - 4.6, s + 4.6, 5.6, 5.7, .56, C.frame); }
  });
  roofRim(b, S, ST, { hex: C.white, top: C.roof, out: .1 });
  // North lights over the galleries.
  const along = edge(S[2], S[3], 1);
  for (let k = 0; k < 9; k++) { const s = 9 + k * 10.6, w = 6.6, a = 5, z = 24; const q = (u, y, o) => along.p(s + u, y, o);
    b.pushQuad(0, q(0, ST + .3, a), q(0, ST + .3, z), q(w, ST + 2.6, z), q(w, ST + 2.6, a), C.white, [0, 1, 0]); b.pushQuad(GLASS, q(w, ST, a), q(w, ST + 2.6, a), q(w, ST + 2.6, z), q(w, ST, z), 0x7c929d, [along.dx, 0, along.dz]);
    for (const o of [a, z]) b.pushTri(0, q(0, ST, o), q(w, ST, o), q(w, ST + 2.6, o), C.pale); for (let j = 1; j < 5; j++) { const o = a + (z - a) * j / 5; b.pushQuad(0, q(w + .03, ST, o - .06), q(w + .03, ST + 2.6, o - .06), q(w + .03, ST + 2.6, o + .06), q(w + .03, ST, o + .06), C.white, [along.dx, 0, along.dz]); } }
  // Plant rooms and lift head.
  const box = (x0, x1, z0, z1, y0, y1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex);
  box(-34, -20, -24, -16, NT, NT + 2.6, C.pale); box(4, 20, -22, -13, NT, NT + 2.2, C.pale);
  for (let k = 0; k < 5; k++) box(-12 + k * 2.6, -10.2 + k * 2.6, -20, -17.6, NT, NT + 1.4, C.dark);
  // East tail: low wing with a covered terrace that narrows to a point.
  walls(T, (e, i) => { if (i === 5) return; if (i === 0) { e.quad(b, 0, e.len, -9, F + .3, 0, C.stone); finWall(L, e, { y0: F + .3, y1: TT - .7, rows: 2, bay: 3.4, wall: C.white, glass: C.glass, sill: .22, lit: (c, r) => !r && c % 4 === 1 }); e.quad(b, 0, e.len, TT - .7, TT, 0, C.white); } else if (i === 4) { panelWall(L, e, -9, TT, C.pale, { w: 3.6, h: 2.2, from: F, tone: 0xb8b8b3 }); for (let s = 6; s < e.len - 8; s += 8) { e.quad(b, s, s + 5, .6, 2.6, .05, C.glass, GLASS); e.quad(d, s + 2.46, s + 2.54, .6, 2.6, .09, C.frame); } } else panelWall(L, e, -9, TT, C.white, { w: 3, h: 2.2, from: F, tone: 0xb3b3ae }); });
  roofRim(b, T, TT, { hex: C.white, top: 0xb0aca2, out: .1, rise: 1.05 });
  const q = p => +p.toFixed(1), ring = r => r.map(p => p.map(q));
  L.coll = [{ pts: ring(N), h: NT }, { pts: ring(S), h: ST }, { pts: ring(T), h: TT }]; L.plat = [{ pts: ring(L.fore), h: F }];
  L.site = [[-49, -35], [-49, -4], [-86, -8], [-89, 23.5], [24, 34.6], [39.5, 28], [41, 3], [30, 1], [32, -15], [120, -36], [101, -50], [89, -41], [-28, -34]];
  return L;
}
