// Expressway rest areas of Chungcheong. Outlines and headings come from the mapped buildings, form and materials from the public
// sources in each note.
// Run: node scripts/regional-landmarks/chungcheong/rest-areas.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addMatbaeRoof, addKoreanPine, addZelkovaTree } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, flat, prism, parapet, wallFrame, pane, rib, windows, tube, sheet, lathe, letters, stairs, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, round, sqrt } = Math;
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
// Ground heights at local points, relative to the anchor.
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
const front = (x0, x1, z) => wallFrame([x1, z], [x0, z]), back = (x0, x1, z) => wallFrame([x0, z], [x1, z]);
// Paving that starts level at a wall (y0 at z0) and meets the ground at z1.
const apron = (b, at, x0, x1, z0, z1, y0, hex, n = 6) => {
  const g = at(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z1]));
  sheet(b, (u, v) => { const i = min(n - 1, Math.floor(u * n)), t = u * n - i; return [x0 + (x1 - x0) * u, y0 + ((g[i] * (1 - t) + g[i + 1] * t) + .06 - y0) * v, z0 + (z1 - z0) * v]; }, n, 2, hex);
};
const parasol = (b, x, y, z, hex) => {
  tube(b, [[x, y, z], [x, y + 2.6, z]], .04, '#d8d8d2', { sides: 4 }); lathe(b, x, z, [[1.55, y + 2.1], [.02, y + 2.75]], hex, { sides: 8, smooth: false }); lathe(b, x, z, [[.02, y + 2.7], [1.5, y + 2.08]], hex, { sides: 8, smooth: false });
  lathe(b, x, z, [[.55, y + .7], [.55, y + .76], [.02, y + .76]], '#8f6a48', { sides: 8 });
  for (const s of [-1, 1]) { box(b, x + s * 1.05 - .22, x + s * 1.05 + .22, y + .02, y + .45, z - .55, z + .55, '#7d5b3e'); }
};

// Geumgang: two storeys of timber and full-height glass between the car park and the river, with decks stepping down to the bank.
sites['rest-geumgang'] = async () => {
  const b = builder(61), lat = 36.278979, lon = 127.672135, ry = -3.0189, at = pts => ground(lat, lon, ry, pts, false);
  const wood = '#96724f', wood2 = '#7d5d42', pale = '#ae8a64', dark = '#4b4a48', stone = '#a8a196', white = '#d9d8d1', glass = '#5e7276', roofHex = '#6c7173';
  const F = 2.5, F2 = F + 4.7, X0 = -28.8, X1 = 28.7, Z0 = -11.7, Z1 = 11.8, roof = z => F + 10.1 + (Z1 - z) * .075;
  // Base and core. The river side shows a stone storey below the hall.
  box(b, X0, X1, -5, F, Z0, Z1, stone); prism(b, rect(X0, X1, Z0, Z1), F, (x, z) => roof(z) - .3, '#77736b');
  { const f = back(X0, X1, Z0); for (let y = -1; y < F - .6; y += .7) pane(b, f, 0, f.L, y, y + .06, .03, '#8b857a'); }
  // River front: glass from floor to roof, timber mullions, a timber floor band.
  { const f = back(X0, X1, Z0), n = 24, w = f.L / n;
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u, u + w, F + .1, F2 - .35, .06, glass, b.rng() < .55 ? LIT : GLASS); pane(b, f, u, u + w, F2 + .1, roof(Z0) - .8, .06, i % 5 === 2 ? '#5f7a82' : glass, b.rng() < .45 ? LIT : GLASS); }
    for (let i = 0; i <= n; i++) rib(b, f, i * w - .09, i * w + .09, F, roof(Z0) - .4, 0, .34, i % 4 ? wood : wood2, { under: false });
    rib(b, f, 0, f.L, F2 - .4, F2 + .12, 0, .42, pale, { ends: false }); rib(b, f, 0, f.L, F + 2.5, F + 2.6, 0, .16, wood2, { ends: false }); }
  // Balcony of the upper restaurant under the eave.
  box(b, X0 + 7, X1 - 7, F2 - .35, F2, Z0 - 2.6, Z0, pale, { bottom: true });
  { const z = Z0 - 2.55; for (const h of [.45, .75, 1.05]) box(b, X0 + 7, X1 - 7, F2 + h - .04, F2 + h + .03, z - .03, z + .03, wood2, { bottom: true }); for (let x = X0 + 7; x <= X1 - 6.9; x += 2.18) box(b, x - .05, x + .05, F2, F2 + 1.05, z - .05, z + .05, wood2); }
  // Raking glulam columns carry the eave over the deck.
  for (let i = 0; i <= 9; i++) { const x = X0 + 1.2 + i * (X1 - X0 - 2.4) / 9; tube(b, [[x, F, Z0 - 3.6], [x, roof(Z0 - 5) - .35, Z0 - 5]], .2, wood2, { sides: 6 }); tube(b, [[x, F2 + 2.2, Z0 - 4.35], [x, roof(Z0) - .45, Z0 - .2]], .11, wood, { sides: 5 }); }
  // Roof: one thin plane rising to the river, timber soffit with rafters.
  sheet(b, (u, v) => { const z = Z0 - 6 + (Z1 + 3.2 - Z0 + 6) * v; return [X0 - 2.2 + (X1 - X0 + 4.4) * u, roof(z) + .35, z]; }, 1, 1, roofHex, { thick: .62, underHex: pale });
  for (let i = 0; i <= 28; i++) { const x = X0 - 1.6 + i * (X1 - X0 + 3.2) / 28; b.pushQuad(WALL, [x - .07, roof(Z0 - 5.8) - .5, Z0 - 5.8], [x + .07, roof(Z0 - 5.8) - .5, Z0 - 5.8], [x + .07, roof(Z0) - .5, Z0], [x - .07, roof(Z0) - .5, Z0], wood2);
    b.pushQuad(WALL, [x - .06, roof(Z1 + 3) + .37, Z1 + 3], [x + .06, roof(Z1 + 3) + .37, Z1 + 3], [x + .06, roof(Z0 - 5.8) + .37, Z0 - 5.8], [x - .06, roof(Z0 - 5.8) + .37, Z0 - 5.8], '#83898a'); }
  for (const [x, w, d] of [[-15, 6, 4], [4, 9, 5], [19, 5, 4]]) { box(b, x - w / 2, x + w / 2, roof(2) + .1, roof(2) + 1.9, 2 - d / 2, 2 + d / 2, '#8e9394'); for (let k = 0; k < 5; k++) pane(b, front(x - w / 2, x + w / 2, 2 + d / 2), .3, w - .3, roof(2) + .5 + k * .26, roof(2) + .58 + k * .26, .03, dark); }
  // Side walls: weathered boards with two tall windows.
  for (const [p, q] of [[[X1, Z0], [X1, Z1]], [[X0, Z1], [X0, Z0]]]) { const f = wallFrame(p, q); pane(b, f, 0, f.L, F, F + 9.7, .03, wood); for (let y = F + .4; y < F + 9.6; y += .55) pane(b, f, 0, f.L, y, y + .05, .05, wood2); for (const u of [3.5, 14]) { pane(b, f, u, u + 5.4, F + .5, F + 3.9, .08, glass, GLASS); pane(b, f, u, u + 5.4, F2 + .5, F2 + 3.6, .08, glass, LIT); for (const k of [0, 1.8, 3.6, 5.4]) rib(b, f, u + k - .07, u + k + .07, F + .4, F2 + 3.7, 0, .2, wood2, { under: false }); } }
  // Car park front: glazed shops below, timber louvres over ribbon windows above, a white entrance frame in the middle.
  { const f = front(X0, X1, Z1), n = 18, w = f.L / n;
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u, u + w, F + .15, F + 3.1, .06, i % 3 ? glass : '#c9b487', i % 3 ? GLASS : LIT); rib(b, f, u - .08, u + .08, F, F + 3.2, 0, .22, dark, { under: false }); }
    pane(b, f, 0, f.L, F + 3.1, F2 + .5, .08, wood); pane(b, f, 0, f.L, F2 + .5, F + 8.2, .05, glass, GLASS); for (let i = 0; i < 7; i++) pane(b, f, 2 + i * 8, 5.4 + i * 8, F2 + .6, F + 8.1, .07, '#8a8468', LIT);
    pane(b, f, 0, f.L, F + 8.2, F + 9.9, .08, wood);
    for (let u = .3; u < f.L; u += .82) if (u < 21 || u > 36.4) rib(b, f, u, u + .16, F2 + .1, F + 9.7, .35, .62, b.rng() < .3 ? pale : wood, { under: true });
    for (const y of [F2 + .1, F + 9.5]) rib(b, f, 0, f.L, y, y + .16, .1, .38, wood2, { ends: false }); }
  // Canopy over the snack stalls and the entrance hall.
  for (const [a, c] of [[X0, -8.2], [8.2, X1]]) { box(b, a, c, F + 3.25, F + 3.6, Z1, Z1 + 4, wood2, { bottom: true, roofHex: '#7d8183' }); for (let x = a + 1; x < c; x += 4.6) box(b, x - .11, x + .11, -4, F + 3.25, Z1 + 3.5, Z1 + 3.72, wood); pane(b, front(a, c, Z1 + 4), .2, c - a - .2, F + 3.3, F + 3.55, .02, '#d8c9a0', LIT); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = s * (10.8 + i * 4.1); box(b, x - 1.7, x + 1.7, F, F + 1.05, Z1 + .3, Z1 + 1.3, ['#c7bda8', '#a9583f', '#c39a4a', '#66785c', '#8b7a68'][i]); pane(b, front(x - 1.7, x + 1.7, Z1 + .3), 0, 3.4, F + 2.55, F + 3.1, .05, ['#d8c8a2', '#d99a72', '#e2c98b', '#b9c7a4', '#d8cfc0'][i], LIT); }
  { box(b, -7.6, 7.6, F, F + 8.6, Z1, Z1 + 2.6, glass, { bucket: GLASS, top: false }); flat(b, rect(-8, 8, Z1, Z1 + 3.4), F + 8.6, white, { up: false });
    box(b, -8, 8, F + 8.6, F + 9.2, Z1, Z1 + 3.4, white); for (const x of [-8, 7.4]) box(b, x, x + .6, -4, F + 8.6, Z1, Z1 + 3.4, white);
    const f = front(-7.4, 7.4, Z1 + 2.6); for (let i = 0; i <= 8; i++) rib(b, f, i * 1.85 - .06, i * 1.85 + .06, F, F + 8.6, 0, .16, dark, { under: false }); for (const y of [F + 2.9, F + 5.2]) rib(b, f, 0, f.L, y, y + .14, 0, .18, dark, { ends: false });
    pane(b, f, 3.7, 11.1, F + .1, F + 2.8, .08, '#e0cfa2', LIT); for (const u of [5.55, 7.4, 9.25]) rib(b, f, u - .05, u + .05, F, F + 2.9, 0, .15, dark);
    box(b, -7.2, 7.2, F + 5.5, F + 8.2, Z1 + 2.75, Z1 + 3.05, wood2, { bottom: true }); letters(b, '금강휴게소', { y: F + 5.95, z: Z1 + 3.05, h: 1.85, bucket: LIT, hex: '#f0ece0', depth: .2 }); }
  apron(b, at, X0, X1, Z1, 15.9, F, '#a59f94', 8);
  // Upper deck level with the hall, railing hung with love locks, parasol tables.
  const D0 = -18.4;
  box(b, X0, X1, F - .4, F, D0, Z0, '#9a7450', { bottom: true }); for (let z = D0 + .5; z < Z0; z += .75) box(b, X0, X1, F, F + .012, z, z + .05, '#77573a', { bottom: false });
  for (let i = 0; i <= 11; i++) { const x = X0 + .4 + i * (X1 - X0 - .8) / 11; box(b, x - .2, x + .2, -5, F - .4, D0 + .1, D0 + .5, stone); }
  const rail = (x0, x1, z0, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = max(1, round(L / 1.9)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; box(b, x - .05, x + .05, y, y + 1.1, z - .05, z + .05, wood2); } for (const h of [.4, .72, 1.08]) tube(b, [[x0, y + h, z0], [x1, y + h, z1]], h > 1 ? .06 : .03, h > 1 ? pale : '#8d8f8e', { sides: 4 }); };
  rail(X0, 17.5, D0, D0, F); rail(22.5, X1, D0, D0, F); for (const x of [X0, X1]) rail(x, x, D0, Z0, F);
  for (let i = 0; i < 90; i++) { const x = -15 + b.rng() * 18, y = F + .35 + b.rng() * .65; pane(b, back(x, x + .11, D0 - .05), 0, .11, y, y + .14, .03, ['#b84d42', '#c9a13f', '#4d7295', '#b7b9ba', '#c06f8c', '#5d8a5f'][i % 6]); }
  for (let i = 0; i < 9; i++) parasol(b, -25 + i * 5.2, F, -15.2 - (i % 2) * .7, ['#b3493a', '#d9cdb2', '#4d7a68'][i % 3]);
  // Lower deck by the riverside lane, stair between the two, and the swing for couples.
  const L0 = .3; box(b, -20, X1, -5, L0, -22.9, D0, '#8f6c4a'); stairsBack(b, 17.6, 22.4, D0, L0, F, '#8a857b');
  rail(-20, 24, -22.8, -22.8, L0); { const x = -8, z = -20.6, y = L0; for (const s of [-1, 1]) { tube(b, [[x + s * 1.7, y, z - 1], [x + s * 1.5, y + 2.7, z]], .08, white, { sides: 5 }); tube(b, [[x + s * 1.7, y, z + 1], [x + s * 1.5, y + 2.7, z]], .08, white, { sides: 5 }); tube(b, [[x + s * .8, y + 2.7, z], [x + s * .8, y + .6, z]], .025, dark, { sides: 3 }); }
    tube(b, [[x - 1.7, y + 2.7, z], [x + 1.7, y + 2.7, z]], .08, white, { sides: 5 }); box(b, x - .9, x + .9, y + .5, y + .58, z - .28, z + .28, '#b3493a', { bottom: true }); box(b, x - .9, x + .9, y + .58, y + 1.15, z + .24, z + .3, '#b3493a', { bottom: true });
    tube(b, Array.from({ length: 17 }, (_, i) => { const t = i / 16 * 2 * PI; return [x + .062 * 16 * sin(t) ** 3, y + 3.7 + .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)), z]; }), .07, '#b3493a', { sides: 5 }); }
  for (const x of [2, 7, 12]) parasol(b, x, L0, -20.7, '#d9cdb2');
  // Toilets and small shop in the east wing, joined by a covered walk.
  const A = [-67, -37.6, -7.6, 4.8]; box(b, A[0], A[1], -4, F + 4.3, A[2], A[3], '#b8b1a4', { roofHex: '#8b8f8e' }); box(b, A[0] - .8, A[1] + .8, F + 4.3, F + 4.8, A[2] - .8, A[3] + 1.4, wood2, { bottom: true, roofHex: roofHex });
  { const f = front(A[0], A[1], A[3]); pane(b, f, 0, f.L, F + 3.2, F + 4.3, .05, wood); for (let u = .4; u < f.L; u += .7) if (u < 11 || u > 17.6) rib(b, f, u, u + .16, F + .2, F + 4.2, .02, .24, b.rng() < .35 ? pale : wood); pane(b, f, 11.4, 17.4, F, F + 3, .08, '#d6c79f', LIT); rib(b, f, 14.2, 14.6, F, F + 3, 0, .2, dark); letters(b, '화장실', { x: (A[0] + A[1]) / 2 + .3, y: F + 3.35, z: A[3] + .06, h: .75, bucket: LIT, hex: '#f0ece0', depth: .12 });
    windows(b, [A[0], A[2]], [A[1], A[2]], { y0: F, floors: 1, fh: 4.2, bay: 2.6, sill: 2.1, glass, frame: dark }); }
  apron(b, at, A[0], A[1], A[3], 13, F, '#a59f94', 5); box(b, A[1], X0, F + 3.4, F + 3.7, -1, 4, wood2, { bottom: true, roofHex: '#7d8183' }); box(b, A[1], X0, -4, F, -1, 4, stone); for (const x of [-35.4, -31]) box(b, x - .1, x + .1, F, F + 3.4, 3.6, 3.8, wood);
  { const T = [[-50, -13], [-60, -14], [-33.5, -10], [33, -14], [34, -20]], Y = at(T); T.forEach(([x, z], k) => (k % 2 ? addZelkovaTree : addKoreanPine)(b, { x, z, y: Y[k], scale: 1 + k % 3 * .12, seed: k + 5, detail: 'low' })); }
  await finishSite(b, { id: 'rest-geumgang', name: '금강휴게소', en: 'Geumgang Rest Area', gu: '충북 옥천군', enGu: 'Okcheon, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-67.8, -10], [-36, -10], [-29.5, -23], [29.5, -23], [29.5, 16.4], [-29.5, 14.4], [-67.8, 7]],
    coll: [[X0, X1, Z0, Z1, F + 10.5], [A[0], A[1], A[2], A[3], F + 4.8]],
    notes: 'One rest area for both directions, reopened on 26 December 2003 as a two storey building in place of the long single storey one of 1971 (https://namu.wiki/w/%EA%B8%88%EA%B0%95%ED%9C%B4%EA%B2%8C%EC%86%8C). Mainly New Zealand timber and floor to ceiling glass, outdoor deck over the river, restaurant upstairs (https://weekly.khan.co.kr/article/10541). It faces the river with the car park behind, rear terrace with a swing for couples, a railing with love locks and stairs down to the bank (https://m.ekn.kr/view.php?key=452775). Position moved about 220 m west onto the mapped 57 x 23 m building in the service area by the interchange; the old point stood where the map has no building. Wing, heading and size from the mapped outlines. Heights, roof shape, bay rhythm, columns, louvres, entrance frame, signs, stall fronts, deck levels, colours and the use of the east wing are estimates. No imagery, brands or logos.' });
};
// Manghyang, Busan-bound side: a long building split by a covered plaza. Oval metal roofs over the two halls, tall tent peaks between.
sites['rest-manghyang'] = async () => {
  const b = builder(62), lat = 36.855394, lon = 127.18077, ry = 1.1343, at = pts => ground(lat, lon, ry, pts, true);
  const alu = '#c6cacb', alu2 = '#a9afb1', roofHex = '#9aa3a7', dark = '#4d5357', glass = '#5f7a80', white = '#dddcd6', pave = '#aba69c', wood = '#8a6243';
  const tint = ['#b9694a', '#c9a352', '#7d9a77', '#5f8a96', '#c9a352', '#a8584a'], F = -.6;
  // Half of an ellipse in section, the plan drawn in towards both ends.
  const oval = (x0, x1, z0, z1, y, rise, { n = 26, m = 12, over = 1.6, bow = 1.6 } = {}) => {
    const cx = (x0 + x1) / 2, a = (x1 - x0) / 2 + over, cz = (z0 + z1) / 2, d = (z1 - z0) / 2 + over;
    const P = (u, v) => { const s = 2 * u - 1, t = -cos(v * PI), e = d + bow * (1 - s * s); return [cx + s * a, y + rise * sqrt(max(0, 1 - t * t)) * (.72 + .28 * sqrt(max(0, 1 - s * s))), cz + t * e]; };
    sheet(b, P, n, m, (u, v) => (abs(v - .5) < .07 && u > .08 && u < .92 ? '#7f979f' : roofHex));
    sheet(b, (u, v) => { const s = 2 * u - 1; return [cx + s * a, y - .02, cz + (1 - 2 * v) * (d + bow * (1 - s * s))]; }, n, 1, '#c9c6bc');
    for (let i = 1; i < n; i += 1) tube(b, Array.from({ length: 9 }, (_, k) => { const p = P(i / n, k / 8); return [p[0], p[1] + .03, p[2]]; }), .07, '#aeb6b9', { sides: 3 });
    for (const s of [0, 1]) { const p = Array.from({ length: m + 1 }, (_, k) => P(s, k / m)); for (let k = 0; k < m; k++) { const q = [[p[k][0], y, p[k][2]], [p[k + 1][0], y, p[k + 1][2]], p[k + 1], p[k]]; b.pushQuad(WALL, ...(s ? q : q.reverse()), alu); } }
    for (const s of [0, 1]) { const E = Array.from({ length: n + 1 }, (_, i) => P(i / n, s)); for (let i = 0; i < n; i++) { const [p, q] = s ? [E[i], E[i + 1]] : [E[i + 1], E[i]]; b.pushQuad(WALL, [p[0], y - .35, p[2]], [q[0], y - .35, q[2]], [q[0], y + .06, q[2]], [p[0], y + .06, p[2]], white); } }
  };
  // One hall: aluminium panels, tall glazing with a coloured grille above the doors.
  const hall = (x0, x1, z0, z1, h, sign) => {
    box(b, x0, x1, -7, F + h, z0, z1, alu, { top: false });
    const f = front(x0, x1, z1), n = round((x1 - x0) / 3.1), w = f.L / n;
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u + .1, u + w - .1, F + .1, F + 3, .06, glass, b.rng() < .6 ? LIT : GLASS); pane(b, f, u + .1, u + w - .1, F + 3.7, F + h - .4, .06, i % 4 === 1 ? '#8fa79f' : glass, b.rng() < .4 ? LIT : GLASS); rib(b, f, u - .1, u + .1, F, F + h - .1, 0, .3, alu2, { under: false }); }
    rib(b, f, 0, f.L, F + 3, F + 3.7, 0, .32, dark, { ends: false }); rib(b, f, f.L - .1, f.L + .1, F, F + h - .1, 0, .3, alu2, { under: false });
    for (let u = .5, k = 0; u < f.L - .4; u += .62, k++) if (u < f.L / 2 - 7.2 || u > f.L / 2 + 7.2) rib(b, f, u, u + .13, F + 3.75, F + h - .35, .42, .74, tint[(k * 7 + (k >> 2)) % 6]);
    for (const y of [F + 3.72, F + h - .5]) rib(b, f, 0, f.L, y, y + .12, .3, .5, dark, { ends: false });
    rib(b, f, f.L / 2 - 7, f.L / 2 + 7, F + 3.8, F + h - .5, 0, .8, dark); letters(b, sign, { x: (x0 + x1) / 2, y: F + 4.25, z: z1 + .8, h: h > 8 ? 1.9 : 1.4, bucket: LIT, hex: '#f1efe8', depth: .18 });
    // Stalls under a glass canopy.
    box(b, x0, x1, F + 3.05, F + 3.3, z1 + .3, z1 + 3.4, alu2, { bottom: true }); for (let x = x0 + .3; x <= x1; x += (x1 - x0 - .6) / 6) box(b, x - .09, x + .09, -7, F + 3.05, z1 + 3.05, z1 + 3.23, alu2);
    const m = Math.floor((x1 - x0) / 5.2); for (let i = 0; i < m; i++) { const x = x0 + 3 + i * (x1 - x0 - 6) / (m - 1); if (abs(x - (x0 + x1) / 2) < 3) continue; box(b, x - 1.8, x + 1.8, F, F + 1.05, z1 + .35, z1 + 1.35, tint[i % 6]); pane(b, front(x - 1.8, x + 1.8, z1 + .35), 0, 3.6, F + 2.4, F + 2.95, .05, ['#dcc9a0', '#d9a07c', '#c4cdb0'][i % 3], LIT); }
    // Panel joints and small windows on the sides and the back.
    for (const [p, q] of [[[x1, z0], [x1, z1]], [[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]]]) { const s = wallFrame(p, q); for (let y = F + 1.2; y < F + h; y += 1.2) pane(b, s, 0, s.L, y, y + .05, .02, alu2); for (let u = 3; u < s.L; u += 3) pane(b, s, u, u + .05, F - 2, F + h - .2, .02, alu2); windows(b, p, q, { y0: F + 1.6, floors: 1, fh: 4, bay: 6, gap: 3, sill: 1.6, glass, frame: dark, lit: .4 }); }
  };
  const L = [-62, -21.5, .4, 21.6], R = [14, 61.6, .4, 21.6];
  hall(...L, 6.6, '식당가'); hall(...R, 8.4, '망향휴게소');
  oval(...L, F + 6.6, 3.4); oval(...R, F + 8.4, 4);
  // Rear range with offices and kitchens, lower and flat, and the block behind the plaza.
  box(b, -33.5, 47.2, -5, 6.2, -21.6, -12.4, alu2, { roofHex: '#8c9192' }); parapet(b, rect(-33.5, 47.2, -21.6, -12.4), 6.2, .7, alu);
  windows(b, [-33.5, -21.6], [47.2, -21.6], { y0: F + 2.2, floors: 1, fh: 4.2, bay: 3.4, sill: 1, glass, frame: dark, lit: .4 });
  box(b, 14, 47.2, -5, 5, -12.4, .4, alu2, { roofHex: '#8c9192' }); box(b, -21.5, 14, -5, 5.4, -12.4, -3, white, { roofHex: '#8c9192' });
  for (const [x, z] of [[-24, -17], [-6, -17], [16, -17], [33, -17], [26, -6], [38, -6]]) { const y = z > -12 ? 5 : 6.2; box(b, x - 2.2, x + 2.2, y, y + 1.9, z - 1.5, z + 1.5, '#9ba1a2'); for (let k = 0; k < 4; k++) pane(b, front(x - 2.2, x + 2.2, z + 1.5), .3, 4.1, y + .4 + k * .32, y + .5 + k * .32, .03, dark); }
  // Toilets at the back of the plaza: a raised hanok gate between lattice screens.
  { const f = front(-21.5, 14, -3), X = -3.75; pane(b, f, 0, f.L, F, 5.4, .02, '#d6d0c2');
    for (const [x0, x1] of [[-20.5, X - 3.4], [X + 3.4, 13]]) { const g = front(x0, x1, -3); pane(b, g, 0, g.L, F + .5, F + 3.7, .06, '#e0d2ac', LIT); for (let u = 0; u <= g.L + .01; u += g.L / 26) rib(b, g, max(0, u - .035), u + .035, F + .5, F + 3.7, .06, .16, wood, { ends: false, under: false }); for (const y of [.5, .95, 1.4, 2.8, 3.25, 3.7]) pane(b, g, 0, g.L, F + y - .04, F + y + .04, .17, wood); for (let k = 0; k <= 4; k++) rib(b, g, k * g.L / 4 - .16, k * g.L / 4 + .16, F, F + 4.4, 0, .34, '#6f4a33'); rib(b, g, 0, g.L, F + 4, F + 4.4, 0, .4, '#6f4a33'); }
    box(b, X - 3.2, X + 3.2, F + 4.3, F + 5, -3, -.7, '#6f4a33', { bottom: true }); for (const x of [X - 2.9, X + 2.9]) box(b, x - .24, x + .24, F - 3, F + 4.3, -1.3, -.8, '#6f4a33'); pane(b, front(X - 2.6, X + 2.6, -2.9), 0, 5.2, F, F + 3.8, .05, '#d9c79a', LIT);
    addMatbaeRoof(b, { cx: X, cz: -1.6, ridgeHalf: 4.3, slopeHalf: 2.7, eaveH: F + 5, ridgeH: F + 7, topH: F + 7.35, addGlow: false, addJapsang: false });
    letters(b, '화장실', { x: X, y: F + 4.38, z: -.7, h: .55, bucket: LIT, hex: '#f1ead8', depth: .08 }); }
  // Plaza: paving, a round flower bed, benches.
  box(b, -21.5, 14, -7, F, -3, 21.6, pave); for (let x = -18; x < 13; x += 4) flat(b, rect(x, x + .14, -.6, 21.6), F + .015, '#8f897e');
  lathe(b, -3.75, 11, [[3.6, F], [3.6, F + .5], [3.25, F + .5], [3.1, F + .4]], '#b9b3a6', { sides: 20 }); lathe(b, -3.75, 11, [[3.2, F + .42], [2.2, F + .85], [.02, F + 1.1]], ['#7f9155', '#6c8449'], { sides: 14 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .5 + 2.3 * sqrt(i / 26), x = -3.75 + r * cos(a), z = 11 + r * sin(a), y = F + 1.12 - r * .2; lathe(b, x, z, [[.26, y], [.2, y + .26], [.02, y + .34]], ['#c06a7a', '#d6b04e', '#cfcac4', '#a65a8a'][i % 4], { sides: 5 }); }
  for (const [x, z] of [[-13, 7], [-13, 15], [5.5, 7], [5.5, 15]]) { box(b, x - 1.6, x + 1.6, F, F + .45, z - .3, z + .3, wood); }
  // Tent: three tall peaks on masts, saddles between, edge cables to raking posts.
  { const x0 = -20.6, x1 = 13.1, z0 = -.2, z1 = 23.4, w = (x1 - x0) / 3, top = 17.5, low = F + 7.6, cz = (z0 + z1) / 2, d = (z1 - z0) / 2;
    for (let i = 0; i < 3; i++) { const cx = x0 + w * (i + .5), H = i === 1 ? top : top - 2.6;
      sheet(b, (u, v) => { // u around, v from the ring down to the edge; the outline is a rectangle with scalloped sides
        const a = -u * 2 * PI, c = cos(a), s = sin(a), k = 1 / max(abs(c) / (w / 2), abs(s) / d), corner = min(abs(c) / (w / 2), abs(s) / d) * k, r = .45 + (k - .45) * v;
        const edge = low + 1.5 * (1 - corner) * (abs(c) / (w / 2) > abs(s) / d ? 1 : .55), y = edge + (H - edge) * (1 - v) ** 2.3;
        return [cx + c * r, y, cz + s * r * (abs(s) / d > abs(c) / (w / 2) ? 1 - .05 * (1 - corner) * v : 1)];
      }, 32, 9, (u, v) => (v < .04 ? '#b8bcbc' : '#e2e0d8'), { thick: .05, underHex: '#d3d0c6' });
      tube(b, [[cx, H - .8, cz], [cx, H + 1.7, cz]], .13, '#e4e4df', { sides: 6 }); lathe(b, cx, cz, [[.5, H - .1], [.5, H + .15], [.02, H + .5]], '#b3b8b9', { sides: 12 });
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; tube(b, [[cx, H - .8, cz], [cx + cos(a) * w * .42, F + 7, cz + sin(a) * d * .55]], .07, '#c9cccb', { sides: 4 }); } }
    for (let i = 0; i <= 3; i++) { const x = x0 + w * i; for (const [z, s] of [[z1, 1], [z0 + .3, -1]]) tube(b, [[x, s > 0 ? -7 : F, z - s * .2 + (s > 0 ? .7 : 0)], [x, low, z]], .19, '#d6d8d5', { sides: 7 }); tube(b, [[x, low - .1, z0 + .3], [x, low - .1, z1]], .08, '#c9cccb', { sides: 4 }); } }
  // Paving runs down to the car park.
  for (const [x0, x1, n] of [[L[0], L[1], 5], [L[1], R[0], 5], [R[0], R[1], 6]]) apron(b, at, x0, x1, 21.6, 31, F, pave, n);
  { const T = [[-68, 12], [-66, -4], [-50, -8], [68, 12], [66, -6], [55, -10]], Y = at(T); T.forEach(([x, z], k) => (k % 3 === 2 ? addZelkovaTree : addKoreanPine)(b, { x, z, y: Y[k], scale: 1.05 + k % 3 * .1, seed: k + 9, detail: 'low' })); }
  await finishSite(b, { id: 'rest-manghyang', name: '망향휴게소', en: 'Manghyang Rest Area', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', lat, lon, ry,
    footprint: [[-63.5, -1], [-35, -9], [-35, -23], [48.5, -23], [57.5, -17], [64, -4], [64, 24], [-63.5, 24]],
    coll: [[...L, F + 9.5], [...R, F + 12], [-33.5, 47.2, -21.6, -12.4, 6.9], [14, 47.2, -12.4, .4, 5], [-21.5, 14, -12.4, -3.1, 5.4]],
    notes: 'Busan-bound rest area. The form follows the winning competition scheme published by the architects association: a long building with a central rest plaza under a tall tent structure that links open, half open and closed rooms, oval roof, aluminium panels, coloured double glazing and coloured grilles, toilets grouped in the centre, two storeys and one below ground, 2,887 m2 built on (https://koreascience.kr/article/JAKO200574553483291.pdf). Whether every part was built as drawn is not confirmed. The toilets have an entrance like the raised gate of a hanok, lattice patterns and a flower bed (https://news.tf.co.kr/read/ogmeta/2143001.htm). Position moved about 110 m west from the slip road onto the two mapped buildings (2,284 and 900 m2) beside it; the map does not name them. Overall length, depth, the gap for the plaza and the heading follow those outlines. Exact plan, heights, number of tent peaks, colours, signs, stalls and planting are estimates. No imagery, brands or logos.' });
};
// Flight going down towards -z from a deck edge.
function stairsBack(b, x0, x1, z, y0, y1, hex) {
  const n = max(2, round((y1 - y0) / .17)), t = .3; for (let i = 0; i < n; i++) box(b, x0, x1, y0 - .1, y1 - (y1 - y0) * (i + 1) / n + .01, z - t * (i + 1), z - t * i, hex);
}

for (const [id, make] of Object.entries(sites)) if (!only.length || only.includes(id)) await make();
