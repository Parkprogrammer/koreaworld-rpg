// Things that stand about in the streets of the fabric market and the shoe arcade: loaded motorbikes, bolts of cloth, sacks, cartons, parasols, awnings.
// All go into the one mesh of their part (dongdaemun-art.js builder). Sizes from the road view of June 2026 by eye, no brand of any vehicle.
import { cell, P, shade } from './dongdaemun-art.js';
const { sin, cos, max, round, floor } = Math, TAU = Math.PI * 2;
export const CARTON = ['#b08a5c', '#a57f52', '#bd9a6c', '#c9a678'], CLOTHS = ['#a2513a', '#e9e0c9', '#27324f', '#7d8a5c', '#d9d6cf', '#b23a55', '#5a5148', '#93a7b8', '#d9b45a', '#3f6f5a'];
export const pick = (r, a) => a[floor(r() * a.length)];
/** awning of w metres, from y at the wall to R metres out; second colour: stripes */
export function awning(B, x, w, y, R, a, b, fall = .3) {
  const n = b ? max(3, round(w / .36)) : 1, lip = y - fall * R; for (let k = 0; k < n; k++) { const l = x - w / 2 + w * k / n, r = l + w / n, hex = k & 1 ? b : a; B.quad([l, lip, R], [r, lip, R], [r, y, .08], [l, y, .08], hex).quad([l, lip - .22, R + .01], [r, lip - .22, R + .01], [r, lip, R], [l, lip, R], shade(hex, .9)); }
  for (const s of [-1, 1]) B.quad([x + s * w / 2, lip, R], [x + s * w / 2, lip - .02, R], [x + s * w / 2, y - .25, .08], [x + s * w / 2, y, .08], shade(a, .8));
}
/** the outer unit of an air conditioner on its bracket */
export function outdoor(B, x, y, z = .28) { B.box(x, y, z, .8, .55, .3, '#dcdcd6', { sides: 'flrtu' }); for (let k = 0; k < 8; k += 2) { const p = i => [x - .12 + cos(i / 8 * TAU) * .2, y + .28 + sin(i / 8 * TAU) * .2, z + .155]; B.quad([x - .12, y + .28, z + .155], p(k), p(k + 1), p(k + 2), '#6a6d6e'); } }
export function cartons(B, r, x, z, n, hex = CARTON, w = .5) { let y = 0; for (let k = 0; k < n; k++) { const h = .24 + r() * .14, a = w * (.8 + r() * .3); B.box(x + (r() - .5) * .08, y, z + (r() - .5) * .08, a, h, a * .8, pick(r, hex)); y += h; } return y; }
/** a bolt of cloth in a thin bag, leaning (lean metres to the wall) or lying */
export function bolt(B, x, z, h, lean, hex, rr = .09) { B.rod([x, .02, z], [x + lean * .2, h, z - lean], rr, rr, 6, hex, shade(hex, 1.15)); B.rod([x + lean * .2, h - .02, z - lean], [x + lean * .21, h + .05, z - lean * 1.02], .022, .022, 5, '#c9b28a', '#c9b28a'); }
export function sack(B, x, z, r, h, hex = '#e4e2da') { const n = 8, R = [[0, .8], [.25, 1.05], [.7, 1], [.92, .62], [1, .2]]; for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const q = (a, b) => [x + cos(a / n * TAU) * R[b][1] * r * (1 + .07 * sin(a * 2.4 + b)), R[b][0] * h, z + sin(a / n * TAU) * R[b][1] * r]; B.quad(q(k + 1, j), q(k, j), q(k, j + 1), q(k + 1, j + 1), (k + j) & 1 ? hex : shade(hex, .94)); } }
export function parasol(B, x, z, hexes, h = 2.3, r = 1.25) { B.rod([x, 0, z], [x, h, z], .022, .022, 5, '#d8d8d4'); B.rod([x, 0, z], [x, .1, z], .24, .2, 8, '#6f7274', '#7d8082'); const n = 8; for (let k = 0; k < n; k++) { const p = (i, q, y) => [x + cos(i / n * TAU) * q, y, z + sin(i / n * TAU) * q]; B.quad(p(k + 1, r, h - .42), p(k, r, h - .42), p(k, r * .5, h - .12), p(k + 1, r * .5, h - .12), hexes[k % hexes.length]).quad(p(k + 1, r * .5, h - .12), p(k, r * .5, h - .12), [x, h, z], [x, h, z], hexes[k % hexes.length]).quad(p(k + 1, r, h - .6), p(k, r, h - .6), p(k, r, h - .42), p(k + 1, r, h - .42), shade(hexes[k % hexes.length], .88)); } }
export function stool(B, x, z, hex = '#2f6fb0', h = .36) { B.rod([x, 0, z], [x, h, z], .17, .13, 7, hex, shade(hex, 1.1)); }
/** A delivery motorbike 1.9 m long, front towards +z of the last at(), with a rack over the back wheel and what it carries */
export function bike(B, r, x, z) {
  const hex = pick(r, ['#b23a34', '#26292d', '#d9dadb', '#27466f', '#3a3d41', '#7a2f2a']), dark = '#1d1f21', steel = '#8f9497', w = (zz, rr) => { B.rod([x - .05, rr, zz], [x + .05, rr, zz], rr, rr, 10, dark, '#3b3e41'); B.rod([x - .055, rr, zz], [x + .055, rr, zz], rr * .55, rr * .55, 6, steel, steel); };
  w(z + .62, .28); w(z - .6, .28);
  for (const s of [-.07, .07]) B.rod([x + s, .28, z + .62], [x + s, .92, z + .36], .02, .024, 4, steel);
  B.box(x, .5, z + .6, .13, .05, .42, hex).rod([x, .42, z + .3], [x, .95, z + .34], .13, .12, 6, hex, hex).box(x, .3, z + .02, .2, .2, .42, '#4a4d50').box(x, .44, z - .2, .2, .26, .7, hex, { sides: 'flrtb' }).box(x, .7, z - .1, .25, .09, .62, dark);
  B.rod([x - .33, 1, z + .3], [x + .33, 1, z + .3], .016, .016, 4, dark).box(x, .94, z + .38, .2, .16, .1, hex, { sides: 'flrtb' }).box(x, .97, z + .435, .12, .09, .01, '#f3f1e2', { sides: 'f' }); for (const s of [-1, 1]) B.rod([x + s * .22, 1, z + .3], [x + s * .3, 1.2, z + .26], .007, .007, 3, dark).box(x + s * .31, 1.18, z + .25, .1, .07, .02, '#33373a', { sides: 'fb' });
  B.rod([x + .13, .3, z - .1], [x + .15, .36, z - .85], .035, .045, 5, steel, dark).rod([x - .1, .28, z], [x - .24, .0, z - .06], .012, .012, 3, dark);
  // rack: a steel frame over the seat back, as the porters of the market weld on
  const t = .84, l = .8, zc = z - .72; for (const s of [-.24, .24]) B.rod([x + s, t, zc - l / 2], [x + s, t, zc + l / 2], .012, .012, 4, steel).rod([x + s, .36, zc + .1], [x + s, t, zc - .1], .01, .01, 3, steel); B.box(x, t, zc, .54, .02, l, '#6d7275', { sides: 'tu' });
  const k = r(); if (k < .4) { for (let i = 0, n = 2 + floor(r() * 4); i < n; i++) { const h = pick(r, CLOTHS), y = t + .1 + (i > 2 ? .17 : 0), xx = x - .18 + (i % 3) * .18; B.rod([xx, y, zc - .62], [xx, y, zc + .5], .085, .085, 6, h, shade(h, 1.15)); } }
  else if (k < .62) { let y = t; const h = pick(r, ['#2f6fb0', '#e8e4d8', '#d9d6cf', '#4a8f7a']); B.box(x, y + .02, zc, .62, .5, .72, h, { front: cell(P.tarp), sides: 'flrtb' }); }
  else if (k < .82) { let y = t + .02; for (let i = 0; i < 2 + r() * 2; i++) { const h = .26 + r() * .1; B.box(x + (r() - .5) * .06, y, zc, .52, h, .5, pick(r, CARTON), { sides: 'flrtb' }); y += h; } }
  else { B.quad([x - .27, t, zc + l / 2], [x + .27, t, zc + l / 2], [x + .27, t + .45, zc + l / 2], [x - .27, t + .45, zc + l / 2], '#5a5f62', cell(P.shutter)); }
}
