// Gongju and Buyeo: museums, the 1937 brick church, the rebuilt Baekje palace and temple, the county hall and memorials.
// Positions, headings and plan sizes come from the mapped outlines. What is published and what is estimated is in each notes field.
// Run: node scripts/regional-landmarks/chungcheong/gongju-buyeo.mjs [id ...]
import { createHeritageBuilder, addBox, addStonePodium, addZelkovaTree, addHongsalmun } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, tube, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'gongju-buyeo';
const floor5 = b => Math.floor(b.rng() * 5);
const { cos, sin, hypot, PI, max, min, round, abs } = Math;

// ---- helpers --------------------------------------------------------------------------------------------------------
// The same builder with everything pushed through it turned by a, scaled by k and moved to x, y, z.
function at(b, x, z, a = 0, y = 0, k = 1) {
  const c = cos(a), s = sin(a), T = p => [x + (p[0] * c + p[2] * s) * k, p[1] * k + y, z + (p[2] * c - p[0] * s) * k], N = n => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { ...b, rng: b.rng, buckets: b.buckets,
    pushTri: (m, p, q, r, h, n) => b.pushTri(m, T(p), T(q), T(r), h, n && N(n)),
    pushQuad: (m, p, q, r, t, h, n) => b.pushQuad(m, T(p), T(q), T(r), T(t), h, n && N(n)),
    pushIndexedMesh: (m, P, n, C, I) => b.pushIndexedMesh(m, P.map(T), n.map(N), C, I) };
}
const TILE = { cap: '#50565a', pan: '#3c4145', edge: '#2d3134', ridge: '#33383b', lime: '#c9c5ba' };
// Rows of tiles as column edges from -L to L: wide trough, narrow round tile.
function rows(L, pitch) {
  const n = max(2, round(2 * L / pitch)), w = 2 * L / n, U = [];
  for (let i = 0; i < n; i++) U.push([-L + i * w, -L + (i + .64) * w, 0], [-L + (i + .64) * w, -L + (i + 1) * w, 1]);
  return U;
}
const SIDES = [(u, y, w) => [u, y, w], (u, y, w) => [w, y, -u], (u, y, w) => [-u, y, -w], (u, y, w) => [-w, y, u]];
// Four sided tiled skirt from the eave (ex, ez, y0) up to (tx, tz, y1), corners swept up by lift, eave edge and painted rafters
// back to the wall (hx, hz). It is the whole lower roof of a hall in tiers and the lower half of a hip and gable roof.
function skirt(b, { ex, ez, tx, tz, y0, y1, lift = .5, bow = .35, pitch = .62, segs = 3, hx = tx, hz = tz, under = ['#7a3a2a', '#2f5d50'], hipR = .17, tile = TILE }) {
  const Y = (u, v, L, l) => y0 + (y1 - y0) * (v * (1 - bow) + bow * v * v) + lift * (abs(u) / max(.01, L - (L - l) * v)) ** 4 * (1 - v) ** 2;
  SIDES.forEach((S, k) => {
    const [L, D, l, d, hL, hD] = k % 2 ? [ez, ex, tz, tx, hz, hx] : [ex, ez, tx, tz, hx, hz];
    const end = u => (abs(u) <= l ? 1 : max(0, (L - abs(u)) / (L - l))), P = (u, v) => S(u, Y(u, v, L, l), D - (D - d) * v);
    for (const [a, c, up] of rows(L, pitch)) {
      const va = end(a), vc = end(c);
      for (let i = 0; i < segs; i++) b.pushQuad(WALL, P(a, va * i / segs), P(c, vc * i / segs), P(c, vc * (i + 1) / segs), P(a, va * (i + 1) / segs), up ? tile.cap : tile.pan);
    }
    const t = .2;
    for (const [a, c, up] of rows(L, pitch * 3)) {
      const A = P(a, 0), C = P(c, 0), dn = (p, h) => [p[0], p[1] - h, p[2]], q = u => S(u * hL / L, y0 - t + .25, hD);
      b.pushQuad(WALL, dn(A, t), dn(C, t), C, A, up ? '#4b5054' : tile.edge);
      b.pushQuad(WALL, q(a), q(c), dn(C, t), dn(A, t), under[up]);
    }
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(b, [0, .3, .65, 1].map(v => [sx * (ex - (ex - tx) * v), Y(ex - (ex - tx) * v, v, ex, tx) + .1 + (v ? 0 : .1), sz * (ez - (ez - tz) * v)]), hipR, tile.ridge, { sides: 5 });
}
// Bird tail ridge end, facing +x or -x.
function chimi(b, x, y, h, s, hex = '#40464a') {
  const P = [[-.18, 0], [.62, 0], [.6, .42], [.34, .66], [.05, 1], [-.12, .98], [.06, .62], [-.02, .3]].map(([u, v]) => [x + s * -u * h, y + v * h]), w = .13 * h;
  const c = [x - s * .24 * h, y + .36 * h];
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], o = s > 0 ? [q, p] : [p, q];
    b.pushTri(WALL, [c[0], c[1], w], [...o[0], w], [...o[1], w], hex); b.pushTri(WALL, [c[0], c[1], -w], [...o[1], -w], [...o[0], -w], hex);
    b.pushQuad(WALL, [...o[0], w], [...o[0], -w], [...o[1], -w], [...o[1], w], hex); });
}
// Two slopes from (x half length gx, z half depth gz, height y1) to the ridge, with gables, barge boards and ridge courses.
function gabled(b, { gx, gz, y1, yR, pitch = .62, segs = 2, over = .5, gable = '#8b4a35', barge = '#6b3425', lift = .15, bow = .2, end = 1.2, chimiHex, tile = TILE, soffit = 0 }) {
  const X = gx + over, y = (u, v) => y1 + (yR - y1) * (v * (1 - bow) + bow * v * v) + lift * (u / X) ** 4;
  for (const s of [1, -1]) {
    const P = (u, v) => [s * u, y(u, v), s * gz * (1 - v)];
    for (const [a, c, up] of rows(X, pitch)) for (let i = 0; i < segs; i++) b.pushQuad(WALL, P(a, i / segs), P(c, i / segs), P(c, (i + 1) / segs), P(a, (i + 1) / segs), up ? tile.cap : tile.pan);
    if (soffit) for (const [a, c, up] of rows(X, pitch * 3)) { const A = P(a, 0), C = P(c, 0), k = p => [p[0], p[1] - .2, p[2]], q = p => [p[0], y1 + .15, p[2] - s * soffit];
      b.pushQuad(WALL, k(A), k(C), C, A, up ? '#4b5054' : tile.edge); b.pushQuad(WALL, q(A), q(C), k(C), k(A), up ? '#2f5d50' : '#7a3a2a'); }
  }
  for (const s of [1, -1]) {
    const x = s * gx, G = [[x, y(gx, 0) - .15, gz], [x, y(gx, .5) - .1, gz / 2], [x, yR - .05, 0], [x, y(gx, .5) - .1, -gz / 2], [x, y(gx, 0) - .15, -gz]], m = [x, y1, 0];
    for (let i = 0; i < 4; i++) b.pushTri(WALL, m, ...(s > 0 ? [G[i], G[i + 1]] : [G[i + 1], G[i]]), gable);
    for (const q of [1, -1]) { // barge board under the tile edge, both faces
      const E = [0, .5, 1].map(v => [s * X, y(X, v), q * gz * (1 - v)]);
      for (let i = 0; i < 2; i++) { const [a, c] = [E[i], E[i + 1]], lo = p => [p[0], p[1] - .42, p[2]]; b.pushQuad(WALL, lo(a), lo(c), c, a, barge); b.pushQuad(WALL, lo(c), lo(a), a, c, barge); }
      tube(b, E.map(p => [p[0] - s * .25, p[1] + .1, p[2]]), .15, tile.ridge, { sides: 5 });
    }
  }
  const h = .2 + .22 * end;
  addBox(b, -X + .1, X - .1, yR - .1, yR + h * .5, -.24, .24, tile.lime); addBox(b, -X, X, yR + h * .5, yR + h, -.2, .2, tile.ridge);
  if (end) for (const s of [1, -1]) chimi(b, s * (X - .1), yR + .05, end * 1.25, s, chimiHex);
}
// Hip and gable roof: (ex, ez) eave half sizes, gx gable half length, g share of the depth below the gables.
function paljak(b, { ex, ez, gx, g = .45, y0, yR, lift = .5, hx, hz, pitch, end, chimiHex, gable, barge, segs = 3, ...o }) {
  const y1 = y0 + (yR - y0) * g * .82;
  skirt(b, { ex, ez, tx: gx, tz: ez * (1 - g), y0, y1, lift, hx, hz, pitch, segs, ...o });
  gabled(b, { gx: gx - .5, gz: ez * (1 - g), y1, yR, pitch, end, chimiHex, gable, barge, lift: 0, bow: 0, segs: 1 });
}
const RED = '#8d3a2b', GREEN = '#3c6b5a', LIME = '#ded6c4', PAPER = '#cdb98c';
// One side of a timber building on a wall frame, bays between columns from y0 to y1. kinds: one letter a bay.
// d leafed doors, w window with upright bars, p plaster, o open.
function bays(b, p, q, kinds, y0, y1, { r = .2, red = RED, wide = 1, cols = true, lit = .4, brackets = 0, bars = 7, fine = 3, sides = 6, lite = false, slim = false, first = true } = {}) {
  const f = wallFrame(p, q), n = kinds.length, mid = (n - 1) / 2, W = [...kinds].map((_, i) => (i === mid ? wide : 1)), sum = W.reduce((a, c) => a + c, 0), U = [0];
  W.forEach(w => U.push(U.at(-1) + w / sum * f.L));
  if (cols) U.forEach((u, i) => { if (i < n && (i || first)) { const c = f.at(u, 0, 0); lathe(b, c[0], c[2], [[r * 1.08, y0], [r * .9, y1]], red, { sides }); } });
  rib(b, f, 0, f.L, y1 - .38, y1, -.12, .12, red, { ends: false }); rib(b, f, -.2, f.L + .2, y1 - .08, y1 + .1, -.2, .2, GREEN);
  [...kinds].forEach((k, i) => {
    const a = U[i] + r * .7, c = U[i + 1] - r * .7, w = c - a, top = y1 - .38;
    if (k === 'o') return;
    rib(b, f, a, c, y0, y0 + .22, -.1, .1, red, { ends: false, under: false });
    if (k === 'd') {
      const m = max(2, round(w / (lite ? 1.5 : 1))), t = top - (top - y0 > 4 ? 1.1 : .5); // leaves under a lattice transom
      pane(b, f, a, c, y0 + .22, top, -.06, red);
      for (let j = 0; j < m; j++) { const u = a + w * j / m + .08, v = a + w * (j + 1) / m - .08, L = b.rng() < lit ? LIT : WALL, s = y0 + .22 + (t - y0) * .28;
        pane(b, f, u, v, s, t, -.02, PAPER, L); pane(b, f, u, v, y0 + .3, s - .1, -.02, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u + (v - u) * g / fine - .025, u + (v - u) * g / fine + .025, s, t, .01, GREEN);
        for (let g = 1; g < fine; g++) pane(b, f, u, v, s + (t - s) * g / fine - .025, s + (t - s) * g / fine + .025, .01, GREEN);
        if (!lite) pane(b, f, u, v, t + .12, top - .08, -.02, GREEN); }
    } else {
      pane(b, f, a, c, y0 + .22, top, -.06, LIME);
      if (k === 'w') { const s = y0 + (top - y0) * .36, t = top - .35, u0 = a + w * .12, u1 = c - w * .12, m = max(3, min(bars, round((u1 - u0) / .42)));
        pane(b, f, u0 - .12, u1 + .12, s - .12, t + .12, -.03, red); pane(b, f, u0, u1, s, t, -.01, '#3b332a');
        for (let j = 0; j < m; j++) pane(b, f, u0 + (u1 - u0) * (j + .22) / m, u0 + (u1 - u0) * (j + .78) / m, s, t, .02, GREEN);
      } else pane(b, f, a, c, (y0 + top) / 2 - .1, (y0 + top) / 2 + .1, .0, red);
    }
  });
  if (brackets) { // plaster band with the Baekje inverted V struts, block brackets over the columns
    const h = brackets; pane(b, f, 0, f.L, y1 + .1, y1 + h + .25, -.05, LIME); rib(b, f, 0, f.L, y1 + h - .12, y1 + h + .12, -.05, .16, red, { ends: false });
    U.forEach((u, i) => {
      if (i || first) { rib(b, f, u - .16, u + .16, y1 + .1, y1 + h * .55, -.05, .45, GREEN, { under: !lite }); if (lite || slim) { if (slim) rib(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); return; } rib(b, f, u - .55, u + .55, y1 + h * .32, y1 + h * .6, -.05, .3, red); rib(b, f, u - .14, u + .14, y1 + h * .55, y1 + h, -.05, .95, red); }
      if (i < n) { const m = (u + U[i + 1]) / 2, w = min(.8, (U[i + 1] - u) * .28), t = y1 + h - .12, o = .02;
        for (const s of [-1, 1]) { const A = [f.at(m + s * w, y1 + .1, o), f.at(m + s * (w - .24), y1 + .1, o), f.at(m - s * .02, t, o), f.at(m + s * .2, t, o)]; b.pushQuad(WALL, ...(s > 0 ? [A[0], A[1], A[2], A[3]] : [A[1], A[0], A[3], A[2]]), red); }
      }
    });
  }
}
// Four walls of a timber hall. k = [front, right, back, left] bay letters.
function walls(b, hx, hz, y0, y1, k, o = {}) {
  const Q = [[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]];
  [[Q[3], Q[0]], [Q[0], Q[1]], [Q[1], Q[2]], [Q[2], Q[3]]].forEach(([p, q], i) => bays(b, q, p, k[i], y0, y1, { ...o, wide: i % 2 ? 1 : o.wide }));
}
// Long gabled gallery along x with an open front (+z) and a barred back wall.
function gallery(b, L, D, { y0 = .4, y1 = 3.2, yR = 5.6, back = true, pitch = 3, over = 1, open = true, end = 0 } = {}) {
  const hx = L / 2, hz = D / 2, n = max(2, round(L / 5.6));
  addBox(b, -hx - .2, hx + .2, -5, y0, -hz - .5, hz + .5, '#a7a196');
  for (let i = 0; i <= n; i++) { const x = -hx + L * i / n; lathe(b, x, hz - .2, [[.17, y0], [.15, y1]], RED, { sides: 5 }); }
  addBox(b, -hx, hx, y1 - .3, y1, hz - .32, hz - .08, RED, 0, { bottom: true });
  const wall = (p, q) => { const f = wallFrame(p, q); pane(b, f, 0, f.L, y0, y1 + .2, 0, LIME); pane(b, f, 0, f.L, y1 - .3, y1, .04, RED); pane(b, f, 0, f.L, y0, y0 + .3, .04, RED);
    for (let i = 0; i < n; i++) { const u = f.L * i / n, w = f.L / n; pane(b, f, u, u + .24, y0, y1, .03, RED); pane(b, f, u + w * .3, u + w * .85, 1.5, 2.6, .02, GREEN); for (let j = 0; j < 2; j++) pane(b, f, u + w * (.38 + j * .2), u + w * (.5 + j * .2), 1.55, 2.55, .04, '#2a2d28'); } };
  if (back) { wall([-hx, -hz + .2], [hx, -hz + .2]); if (open) wall([hx, -hz + .3], [-hx, -hz + .3]); }
  if (!open) wall([-hx, hz - .3], [hx, hz - .3]);
  gabled(b, { gx: hx - .3, gz: hz + over, y1: y1 + .05, yR, pitch, segs: 1, over: .3, end, soffit: over, gable: LIME });
}
const stonePath = (b, x0, x1, z0, z1, y = .06) => { addBox(b, x0, x1, -3, y, z0, z1, '#b3aa99'); };

// ---- Baekje Cultural Land -------------------------------------------------------------------------------------------
const SRC_BJ = 'Sources: https://www.wikitree.co.kr/articles/1126487 (five storeys, 38 m, first rebuilt Baekje wooden pagoda, painted timber and tiled roofs) and https://www.chungnam.go.kr/cnportal/main/contents.do?menuNo=500248 (parts of the complex).';

sites['buyeo-baekje-neungsa'] = async () => {
  const b = createHeritageBuilder({ seed: 38, emissive: [.8, .55, .25] });
  // Pagoda: square, three bays a side, five diminishing tiers and a tall bronze finial.
  addStonePodium(b, { halfX: 6.2, halfZ: 6.2, height: 1.3, skirtDepth: 5, stairs: ['S', 'N', 'E', 'W'].map(side => ({ side, offset: 0, width: 2.6, steps: 6, run: 1.8 })) });
  let y = 1.3; const T = [[3.65, 6.75, 3.3], [3.35, 6.2, 2.35], [2.95, 5.6, 2.2], [2.55, 5.0, 2.05], [2.15, 4.4, 1.9]];
  T.forEach(([h, e, H], i) => {
    if (i) { for (const [p, q] of [[[-h - .75, h + .75], [h + .75, h + .75]], [[h + .75, h + .75], [h + .75, -h - .75]], [[h + .75, -h - .75], [-h - .75, -h - .75]], [[-h - .75, -h - .75], [-h - .75, h + .75]]]) { const f = wallFrame(q, p); rib(b, f, 0, f.L, y + .0, y + .14, -.7, 0, RED); for (const k of [.45, .8]) rib(b, f, 0, f.L, y + k, y + k + .09, -.05, .05, RED); for (let j = 0; j <= 6; j++) pane(b, f, f.L * j / 6 - .06, f.L * j / 6 + .06, y, y + .95, .06, GREEN); } }
    walls(b, h, h, y, y + H, ['wdw', 'wdw', 'wdw', 'wdw'], { r: .2, brackets: 1.15, wide: 1.25, lit: .7, slim: i > 0, bars: i ? 4 : 7, fine: i ? 1 : 3, sides: i ? 5 : 6 });
    const ye = y + H + 1.0, nx = T[i + 1], top = i < 4 ? nx[0] + .75 : .55, rise = i < 4 ? 1.75 : 3.1;
    skirt(b, { ex: e, ez: e, tx: top, tz: top, y0: ye, y1: ye + rise, lift: .42, hx: h, hz: h, pitch: .95, segs: 2, bow: .3 });
    y = ye + rise - (i < 4 ? .1 : 0);
  });
  const br = '#8f7a45', fin = 38 - y;
  addBox(b, -.62, .62, y - .1, y + .55, -.62, .62, br);
  lathe(b, 0, 0, [[.62, y + .55], [.55, y + .95], [.2, y + 1.2]], br, { sides: 12 });
  tube(b, [[0, y + 1, 0], [0, 38, 0]], .1, br, { sides: 6 });
  for (let i = 0; i < 9; i++) { const Y = y + 1.55 + i * (fin - 4.6) / 9, r = .72 - i * .045; lathe(b, 0, 0, [[r - .16, Y], [r, Y], [r, Y + .16], [r - .16, Y + .16]], br, { sides: 12 }); for (const a of [0, PI / 2]) b.pushQuad(WALL, [-r * cos(a), Y + .1, -r * sin(a)], [r * cos(a), Y + .1, r * sin(a)], [r * cos(a), Y + .02, r * sin(a)], [-r * cos(a), Y + .02, -r * sin(a)], br); }
  for (const a of [0, PI / 2]) for (const s of [0, PI]) { const c = cos(a + s), d = sin(a + s), Y = 38 - 2.9; for (const w of [1, -1]) b.pushQuad(WALL, ...(w > 0 ? [[.05 * c, Y, .05 * d], [.62 * c, Y + .5, .62 * d], [.4 * c, Y + 1.5, .4 * d], [.05 * c, Y + 1.2, .05 * d]] : [[.05 * c, Y + 1.2, .05 * d], [.4 * c, Y + 1.5, .4 * d], [.62 * c, Y + .5, .62 * d], [.05 * c, Y, .05 * d]]), br); }
  lathe(b, 0, 0, [[.05, 38 - 1], [.26, 38 - .75], [.05, 38 - .4]], '#b59a55', { sides: 8 });
  // Main hall behind, two tiered roof look kept to one roof on the mapped 22 x 18 m outline.
  { const h = at(b, -.6, -20.3, 0, 1.3);
    addStonePodium(h, { halfX: 11, halfZ: 8.4, height: 1.4, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 3.4, steps: 6, run: 1.8 }] });
    walls(h, 8.6, 6, 1.4, 5.4, ['wdddw', 'pwp', 'ppdpp', 'pwp'], { r: .26, brackets: 1.3, wide: 1.15, fine: 2, bars: 5, sides: 5 });
    paljak(h, { ex: 11.2, ez: 8.7, gx: 7.2, y0: 6.5, yR: 12.6, lift: .6, hx: 8.6, hz: 6, pitch: 1.35, segs: 2, end: 1.5 }); }
  { const g = at(b, 0, 18.3); // middle gate, open passage
    addStonePodium(g, { halfX: 6, halfZ: 3.7, height: .7, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 3.6, steps: 3, run: .9 }, { side: 'N', offset: 0, width: 3.6, steps: 3, run: .9 }] });
    walls(g, 4.7, 2.5, .7, 4.1, ['ooo', 'pp', 'ooo', 'pp'], { r: .22, brackets: .8, wide: 1.2, sides: 5 });
    for (const s of [-1, 1]) { addBox(g, s * 1.75 - .1, s * 1.75 + .1, .7, 3.8, -.15, .15, RED); addBox(g, s * 1.75, s * 4.6, .7, 3.8, -.08, .08, RED); addBox(g, s * 1.62 - .06, s * 1.62 + .06, .9, 3.5, -.2, -1.7, '#8d3a2b'); }
    addBox(g, -4.7, 4.7, 3.7, 4.4, -.1, .1, LIME, 0, { bottom: true });
    gabled(g, { gx: 5.2, gz: 4.1, y1: 4.75, yR: 7.9, over: .8, end: 1, segs: 1, soffit: 1.5, gable: LIME }); }
  // Lecture hall and the two side halls at the back, galleries round the court.
  { const h = at(b, -1.5, -52.5, 0, 3); // mapped 39 x 16.5 m
    addStonePodium(h, { halfX: 19, halfZ: 7.9, height: 1.2, skirtDepth: 6, stairs: [-8, 8].map(offset => ({ side: 'S', offset, width: 3, steps: 5, run: 1.6 })) });
    walls(h, 16.6, 5.4, 1.2, 4.8, ['pdpdpdp', 'pp', 'pppp', 'pp'], { r: .22, brackets: 1, fine: 1, sides: 5, lite: true });
    paljak(h, { ex: 19.2, ez: 8.1, gx: 15, y0: 5.6, yR: 11.2, lift: .5, hx: 16.6, hz: 5.4, pitch: 2.4, segs: 2, end: 1.3 }); }
  for (const [x, z, a] of [[-28.7 + 1, -36, PI / 2], [32, -35.7, -PI / 2]]) { const h = at(b, x, z, a, 2.2); // mapped 13.4 x 18 m
    addStonePodium(h, { halfX: 8.6, halfZ: 6.2, height: .9, skirtDepth: 5, stairs: [{ side: 'S', offset: 0, width: 2.6, steps: 4, run: 1.2 }] });
    walls(h, 6.9, 4.2, .9, 4.2, ['pdp', 'p', 'pp', 'p'], { r: .2, brackets: .8, fine: 1, sides: 5, lite: true }); gabled(h, { gx: 7.6, gz: 6.4, y1: 4.9, yR: 8.8, over: .9, end: 0, soffit: 2.2, gable: LIME, pitch: 2, segs: 1 }); }
  for (const [x, z, L, a] of [[-22, 18.4, 31, PI], [23, 18.2, 34, PI], [-24, -5, 42, PI / 2], [28.8, -5, 42, -PI / 2]]) gallery(at(b, x, z, a, a === PI ? .7 : 1.4), L, 4.6);
  stonePath(b, -1.8, 1.8, 8.2, 13.5); 
  await finishSite(b, { group, id: 'buyeo-baekje-neungsa', name: '백제문화단지 능사 오층목탑', en: 'Baekje Cultural Land, Neungsa Five-Storey Wooden Pagoda', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.307558, lon: 126.908188, ry: 0, maxTris: 18000, footprint: [[-37.5, 21], [-37.5, 14.5], [-28.5, 14.5], [-28.5, -26], [-35, -26], [-35, -45.5], [-22, -45.5], [-22, -62], [19, -62], [19, -45.5], [39.5, -45.5], [39.5, -25], [32, -25], [32, 14.5], [41.5, 14.5], [41.5, 21.5]],
    coll: [[-6.2, 6.2, -6.2, 6.2, 8], [-11.6, 10.4, -28.7, -11.9, 9], [-20.5, 17.5, -60.4, -44.6, 8], [-6, -1.8, 15.8, 20.8, 5], [1.8, 6, 15.8, 20.8, 5], [-37.5, -6.5, 16, 20.7, 4], [6, 40, 16, 20.5, 4], [-26.3, -22, -26, 16, 4], [26.5, 31, -26, 16, 4], [-34, -21.5, -44.6, -27.4, 6], [25.8, 38.2, -44.3, -27.1, 6]],
    notes: `Rebuilt royal temple of Baekje. Documented: five storeys, three by three bays, 38 m to the top of the finial (37.5 m and a 16 pyeong ground floor in https://koreascience.kr/article/CFKO201230533391414.pdf), projecting lever brackets. Plan sizes and places of the pagoda, main hall, middle gate, lecture hall, side halls and galleries follow the mapped outlines. Tier heights, bay counts, brackets, colours, finial parts and the heights of the other halls are estimates. ${SRC_BJ}` });
};

// The middle gate hall, two tiers, on the mapped 24 x 16 m outline.
function tierGate(b, { hx, hz, ex, ez, y0, h1, h2, yR, front, back, sides: sd, up, gx, pod = 1, stairW = 9, brackets = 1.05 }) {
  addStonePodium(b, { halfX: hx + 1.7, halfZ: hz + 1.8, height: pod, skirtDepth: 6, stairs: ['S', 'N'].map(side => ({ side, offset: 0, width: stairW, steps: round(pod / .17), run: pod * 1.5 })) });
  walls(b, hx, hz, y0, y0 + h1, [front, sd, back, sd], { r: .27, brackets, wide: 1.2 });
  const e1 = y0 + h1 + brackets - .15, X = hx * .86, Z = hz * .72, u0 = e1 + 1.75;
  skirt(b, { ex, ez, tx: X + .3, tz: Z + .3, y0: e1, y1: u0 + .15, lift: .6, hx, hz, pitch: .8, segs: 2 });
  walls(b, X, Z, u0, u0 + h2, [up, 'ww', up, 'ww'], { r: .22, brackets, wide: 1.2, bars: 6, slim: true, lit: .6, sides: 5 });
  paljak(b, { ex: ex - 1.3, ez: ez - 1.2, gx, y0: u0 + h2 + brackets - .15, yR, lift: .7, hx: X, hz: Z, pitch: .8, segs: 2, end: 1.7 });
  return u0;
}
sites['buyeo-baekje-jeongyangmun'] = async () => {
  const b = createHeritageBuilder({ seed: 5, emissive: [.8, .55, .25] });
  const u0 = tierGate(b, { hx: 9.4, hz: 4.6, ex: 12, ez: 7.9, y0: 1, h1: 4.4, h2: 1.9, yR: 15.6, front: 'ooooo', back: 'ooooo', sides: 'pp', up: 'wwwww', gx: 7.6 });
  // Three pairs of open board doors on the middle line, plastered end bays.
  const W = 18.8 / 5.2, x = i => (i === 0 ? 0 : Math.sign(i) * (W * 1.2 / 2 + (abs(i) - 1) * W));
  for (const s of [-1, 1]) for (const i of [1, 2, 3]) lathe(b, x(s * i), 0, [[.27, 1], [.24, 5.4]], RED, { sides: 6 });
  addBox(b, -9.3, 9.3, 4.7, 5.6, -.14, .14, LIME, 0, { bottom: true }); addBox(b, -9.3, 9.3, 4.5, 4.75, -.2, .2, RED, 0, { bottom: true });
  for (const s of [-1, 1]) { addBox(b, s * x(2), s * 9.3, 1, 4.6, -.1, .1, LIME); addBox(b, s * x(2), s * 9.3, 2.6, 2.85, -.16, .16, RED); }
  for (const [a, c] of [[x(-2), x(-1)], [x(-1), x(1)], [x(1), x(2)]]) for (const [u, s] of [[a + .3, 1], [c - .3, -1]]) { addBox(b, u - .07, u + .07, 1.1, 4.5, -.25, -1.75, '#7b2f24'); for (const y of [1.7, 2.8, 3.9]) addBox(b, u - .1, u + .1, y, y + .12, -.25, -1.75, '#3b3531'); }
  flat(b, rect(-9.3, 9.3, -4.5, 4.5), 5.75, '#6b4a36', { up: false });
  // Board with the name over the middle bay.
  addBox(b, -2, 2, u0 + 1.55, u0 + 2.95, 3.6, 3.95, '#2a3a36', 0, { bottom: true }); letters(b, '정양문', { y: u0 + 1.8, z: 3.96, h: .9, hex: '#d9b968', depth: .04 });
  for (const s of [-1, 1]) { addBox(b, s * 11.2, s * 12, -5, 3.1, -.35, .35, '#d8d0bf'); addBox(b, s * 11.1, s * 12.1, 3.1, 3.4, -.75, .75, TILE.pan); }
  await finishSite(b, { group, id: 'buyeo-baekje-jeongyangmun', name: '백제문화단지 정양문', en: 'Baekje Cultural Land, Jeongyangmun Gate', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.3055985, lon: 126.906579, ry: 0, footprint: rect(-12.2, 12.2, -8.2, 8.2),
    coll: [[-12, -x(2), -.5, .5, 5], [x(2), 12, -.5, .5, 5], [-9.7, -9.1, -4.8, 4.8, 6], [9.1, 9.7, -4.8, 4.8, 6]],
    notes: `Front gate of the rebuilt Sabi palace. Place, heading and roof size follow the mapped outline (24 x 16 m) on the palace axis. Two tiers, five by two bays, heights, brackets, colours and the name board are estimates, the real board is lettered in Chinese characters. ${SRC_BJ}` });
};

// Throne hall court: hall on two terraces, inner gate, galleries stepping down the slope.
sites['buyeo-baekje-cheonjeongjeon'] = async () => {
  const b = createHeritageBuilder({ seed: 9, emissive: [.8, .55, .25] });
  addBox(b, -17.5, 17.5, -7, .3, -11.5, 15.5, '#a9a294'); addBox(b, -17.8, 17.8, .05, .32, -11.8, 15.8, '#c0b9ab');
  for (const x of [-7, 0, 7]) stairs(b, x - 1.7, x + 1.7, 15.8, -2.4, .32, '#b8b1a3');
  { const h = at(b, 0, 0, 0, .3); addStonePodium(h, { halfX: 14.6, halfZ: 9.6, height: 1.6, skirtDepth: .2, stairs: [-7, 0, 7].map(offset => ({ side: 'S', offset, width: 3, steps: 8, run: 2.2 })) });
    walls(h, 12.4, 6.9, 1.6, 6.3, ['wdddddw', 'pwp', 'ppdddpp', 'pwp'], { r: .3, brackets: 1.35, wide: 1.2, fine: 2, bars: 6 });
    skirt(h, { ex: 15.6, ez: 10.1, tx: 10.9, tz: 5.5, y0: 7.5, y1: 9.8, lift: .7, hx: 12.4, hz: 6.9, pitch: .85, segs: 2 });
    walls(h, 10.6, 5.2, 9.7, 11.9, ['wwwwwww', 'ww', 'wwwwwww', 'ww'], { r: .24, brackets: 1.15, bars: 4, slim: true, lit: .7, wide: 1.2, sides: 5 });
    paljak(h, { ex: 13.7, ez: 8.2, gx: 9.2, y0: 12.9, yR: 19, lift: .75, hx: 10.6, hz: 5.2, pitch: .85, segs: 2, end: 2, chimiHex: '#4b5053' });
    addBox(h, -2.1, 2.1, 11.6, 13, 6.3, 6.6, '#2a3a36', 0, { bottom: true }); letters(h, '천정전', { y: 11.85, z: 6.61, h: .9, hex: '#d9b968', depth: .04 }); }
  { const g = at(b, -1, 59.4, 0, -5.4); // Cheonjeongmun, mapped 21 x 12 m
    addStonePodium(g, { halfX: 9.5, halfZ: 4.9, height: .8, skirtDepth: 5, stairs: ['S', 'N'].map(side => ({ side, offset: 0, width: 7, steps: 4, run: 1.2 })) });
    walls(g, 8, 3.3, .8, 4.6, ['ooooo', 'pp', 'ooooo', 'pp'], { r: .24, brackets: .9, wide: 1.2, sides: 5 });
    flat(g, rect(-8, 8, -3.3, 3.3), 4.8, '#6b4a36', { up: false }); addBox(g, -8, 8, 3.9, 4.7, -.12, .12, LIME, 0, { bottom: true });
    for (const s of [-1, 1]) { addBox(g, s * 4.9, s * 8, .8, 4, -.1, .1, LIME); addBox(g, s * 1.85 - .13, s * 1.85 + .13, .8, 4, -.13, .13, RED); addBox(g, s * 4.9 - .13, s * 4.9 + .13, .8, 4, -.13, .13, RED); for (const u of [1.6, 2.1, 4.6]) addBox(g, s * u - .06, s * u + .06, .9, 3.8, -.2, -1.6, '#7b2f24'); }
    paljak(g, { ex: 10.4, ez: 5.9, gx: 7, y0: 5.4, yR: 9.9, lift: .5, hx: 8, hz: 3.3, pitch: 1, segs: 2, end: 1.2 }); }
  // Galleries: down both sides in three steps, along the front, and the links beside the hall.
  for (const [x, a, D] of [[-29.6, PI / 2, 7], [31.6, -PI / 2, 7]]) for (const [z, y] of [[-3.7, .3], [16.3, -1.7], [36.3, -3.7]]) gallery(at(b, x, z, a, y), 20, D, { over: .8, yR: 6 });
  for (const [x, L, y] of [[-26.3, 30, -4.9], [27.5, 36, -4.9]]) gallery(at(b, x, 58.3, PI, y), L, 6.4, { over: .8, yR: 6 });
  for (const [x, L] of [[-21, 10], [21.6, 12]]) gallery(at(b, x, -1, 0, .6), L, 7, { over: .8, yR: 6 });
  await finishSite(b, { group, id: 'buyeo-baekje-cheonjeongjeon', name: '백제문화단지 천정전', en: 'Baekje Cultural Land, Cheonjeongjeon Throne Hall', gu: '충남 부여군', enGu: 'Buyeo, Chungnam',
    lat: 36.307428, lon: 126.906599, ry: 0, near: 2200, footprint: [[-33.6, -10.8], [34.8, -10.8], [34.8, 53.8], [36, 53.8], [36, 63], [-33.6, 63]],
    coll: [[-17.8, 17.8, -11.8, 15.8, .35], [-14.6, 14.6, -9.6, 9.6, 1.95], [-12.6, 12.6, -7.1, 7.1, 14], [-33, -26, -13.7, 46.3, 4], [28.1, 35, -13.7, 46.3, 4], [-41, -11.4, 55, 61.5, 0], [9.6, 45, 55, 61.5, 0], [-9.2, -5.9, 59, 59.8, 0], [3.9, 7.2, 59, 59.8, 0], [-26, -16, -4.5, 2.5, 5], [15.6, 27.6, -4.5, 2.5, 5]],
    notes: `Main hall of the rebuilt Sabi palace with its inner gate and galleries. Places and plan sizes follow the mapped outlines (hall roof 31 x 20 m). Two tiers, bay counts, heights, terraces, brackets and colours are estimates, the real board is lettered in Chinese characters. The court steps down with the slope of the elevation data. ${SRC_BJ}` });
};

// ---- Gongju Jungdong cathedral --------------------------------------------------------------------------------------
const BRICK = '#8c4a3a', BRICK2 = '#7a3f33', TRIM = '#a9a59b', SLATE = '#4a4d50';
// Pointed arch opening centred at u on frame f: glass, brick reveal and grey band. s adds a sill.
function lancet(b, f, u, y, w, h, { d = .04, hex = '#3d4a55', bucket = GLASS, band = .16, bandHex = TRIM, mull = true } = {}) {
  const shape = k => { const W = w / 2 + k, r = [[W, y - k], [-W, y - k], [-W, y + h - w * .8]]; for (const [a, c] of [[.78, .42], [.42, .74], [0, 1]]) r.push([-W * a, y + h - w * .8 + (w * .8 + k * 1.4) * c]); for (const [a, c] of [[.42, .74], [.78, .42], [1, 0]]) r.push([W * a, y + h - w * .8 + (w * .8 + k * 1.4) * c]); return r; };
  const fan = (P, e, h2, bk) => { for (let i = 1; i < P.length; i++) { const q = P[(i + 1) % P.length]; if (i + 1 < P.length) b.pushTri(bk, f.at(u + P[0][0], P[0][1], e), f.at(u + P[i][0], P[i][1], e), f.at(u + q[0], q[1], e), h2); } };
  if (band) fan(shape(band), d, bandHex, WALL);
  fan(shape(0), d + .03, hex, bucket);
  if (mull) { pane(b, f, u - .04, u + .04, y, y + h * .9, d + .05, '#d6d2c6'); for (const t of [.33, .62]) pane(b, f, u - w / 2, u + w / 2, y + h * t, y + h * t + .06, d + .05, '#d6d2c6'); }
}
sites['gongju-jungdong-cathedral'] = async () => {
  const raw = createHeritageBuilder({ seed: 37, emissive: [.8, .58, .3], waterOpts: { rough: .2, metal: .3 } }), b = at(raw, 0, 0, 0, 0, .87); // drawn larger, scaled to the mapped width
  const zF = 15.6, zB = -12, N = 4.4, A = 7.4, glow = () => (b.rng() < .5 ? LIT : GLASS);
  const wallBox = (x0, x1, z0, z1, y, hex = BRICK) => { prism(b, rect(x0, x1, z0, z1), -4, y, hex, { top: false }); prism(b, rect(x0 - .1, x1 + .1, z0 - .1, z1 + .1), -4, .9, TRIM); };
  const slope = (P, hex = SLATE) => b.pushQuad(WALL, ...P, hex);
  // Seven bay nave with side aisles.
  wallBox(-A, A, zB, zF - 2.6, 5.6); prism(b, rect(-N, N, zB - 3, zF - 2.6), 5, 11, BRICK, { top: false });
  for (const s of [-1, 1]) {
    const f = wallFrame(...(s > 0 ? [[A, zB], [A, zF - 2.6]] : [[-A, zF - 2.6], [-A, zB]])), g = wallFrame(...(s > 0 ? [[N, zB], [N, zF - 2.6]] : [[-N, zF - 2.6], [-N, zB]]));
    const q = (a, y0, c, y1, z0, z1) => slope(s > 0 ? [[a, y0, z1], [a, y0, z0], [c, y1, z0], [c, y1, z1]] : [[-a, y0, z0], [-a, y0, z1], [-c, y1, z1], [-c, y1, z0]]);
    q(A + .45, 5.45, N, 7.9, zB - .3, zF - 2.4); q(N + .5, 10.8, 0, 15.6, zB - 3.2, zF - 2.4);
    rib(b, f, 0, f.L, 5.1, 5.45, 0, .25, TRIM); rib(b, g, 0, g.L, 10.4, 10.8, 0, .25, TRIM);
    for (let i = 0; i < 7; i++) { const u = (i + .5) * f.L / 7; lancet(b, f, u, 1.6, 1.15, 2.9, { bucket: glow() }); lancet(b, g, u, 8.3, .8, 1.7, { bucket: glow(), mull: false }); }
    for (let i = 0; i <= 7; i++) { const u = max(.35, min(f.L - .35, i * f.L / 7)); if (i > 0 && i < 7) { rib(b, f, u - .32, u + .32, -3.5, 3.4, 0, .75, BRICK2); rib(b, f, u - .3, u + .3, 3.4, 4.7, 0, .42, BRICK2); rib(b, f, u - .36, u + .36, 3.3, 3.45, 0, .8, TRIM, { under: false }); } }
    // Transept arm with its own gable.
    const x0 = s * (A - .1), x1 = s * 9.6, z0 = zB - .2, z1 = zB + 6.4, zm = (z0 + z1) / 2, Q = rect(min(0, x1), max(0, x1), z0, z1); prism(b, Q, -4, 9, BRICK, { top: false }); prism(b, inset(Q, .1), -4, .9, TRIM);
    const e = wallFrame(...(s > 0 ? [[x1, z0], [x1, z1]] : [[x1, z1], [x1, z0]])); b.pushTri(WALL, e.at(e.L, 9, 0), e.at(0, 9, 0), e.at(e.L / 2, 13.2, 0), BRICK);
    for (const k of [1, -1]) { const E = [[0, 8.75, zm + k * 3.8], [s * 10, 8.75, zm + k * 3.8], [s * 10, 13.4, zm], [0, 13.4, zm]]; slope(s * k > 0 ? E : [E[1], E[0], E[3], E[2]]); }
    lancet(b, e, e.L / 2 - 1.3, 2, 1.1, 5, { bucket: LIT }); lancet(b, e, e.L / 2 + 1.3, 2, 1.1, 5, { bucket: LIT });
    const O = ellipse(0, 0, .85, .85, 12), c = [e.L / 2, 9.4]; for (const [r, h, bk, d] of [[1.25, TRIM, WALL, .04], [1, '#5b5f78', LIT, .07]]) O.forEach((p, i) => { const n = O[(i + 1) % 12]; b.pushTri(bk, e.at(...c, d), e.at(c[0] + p[0] * r, c[1] + p[1] * r, d), e.at(c[0] + n[0] * r, c[1] + n[1] * r, d), h); });
    // Sacristy beside the front and the front end of the aisle.
    lancet(b, wallFrame([s > 0 ? A : -2.7, zF - 2.6], [s > 0 ? 2.7 : -A, zF - 2.6]), 2.35, 1.4, 1.1, 3, { bucket: LIT });
  }
  // West wall gable of nave and aisles, facing +z.
  const W = zF - 2.6, tri = (p, q, r, z = W) => b.pushTri(WALL, [...p, z], [...q, z], [...r, z], BRICK);
  for (const s of [-1, 1]) { const P = [[s * 2, 5.5], [s * A, 5.5], [s * N, 7.8], [s * 2, 7.8]].map(p => [...p, W]); b.pushQuad(WALL, ...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), BRICK);
    prism(b, rect(s > 0 ? N - .4 : -N - .4, s > 0 ? N + .4 : -N + .4, W - .1, W + .7), -4, 12.2, BRICK2); lathe(b, s * N, W + .3, [[.62, 12.2], [.05, 14.4]], TRIM, { sides: 4, smooth: false, a0: PI / 4, a1: PI * 2.25 });
    prism(b, rect(s > 0 ? A - .5 : -A - .3, s > 0 ? A + .3 : -A + .5, W - .1, W + .6), -4, 6.6, BRICK2); lathe(b, s * (A - .1), W + .25, [[.62, 6.6], [.05, 8.2]], TRIM, { sides: 4, smooth: false, a0: PI / 4, a1: PI * 2.25 }); }
  tri([-N, 11], [N, 11], [0, 15.4]);
  // Apse, five sides of an octagon.
  { const P = [[-N, zB - 3], [N, zB - 3], [N * .55, zB - 5.6], [-N * .55, zB - 5.6]]; prism(b, P, -4, 9.4, BRICK, { top: false }); const O = outward(P);
    O.forEach((p, i) => { const q = O[(i + 1) % 4]; if (p[1] > zB - 3.1 && q[1] > zB - 3.1) return; b.pushTri(WALL, [q[0], 9.4, q[1]], [p[0], 9.4, p[1]], [0, 13, zB - 3], SLATE); const f = wallFrame(p, q); lancet(b, f, f.L / 2, 3, 1.1, 4.4, { bucket: LIT }); rib(b, f, 0, f.L, 9, 9.4, 0, .2, TRIM); });
    b.pushTri(WALL, [N, 11, zB - 3], [-N, 11, zB - 3], [0, 15.4, zB - 3], BRICK); }
  // Bell tower over the middle door.
  const t = 2.75, zc = zF - .6, sq = k => rect(-k, k, zc - k, zc + k);
  prism(b, sq(t), -4, 18.4, BRICK, { top: false }); prism(b, sq(t + .12), -4, .9, TRIM);
  for (const y of [6.6, 12.1, 17.9]) prism(b, sq(t + .16), y, y + .35, TRIM, { bottom: true });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = rect(x * t - .45, x * t + .45, zc + z * t - .45, zc + z * t + .45); prism(b, k, -4, 12.4, BRICK2, { roofHex: TRIM }); prism(b, rect(x * t - .3, x * t + .3, zc + z * t - .3, zc + z * t + .3), 12.4, 19, BRICK2); lathe(b, x * t, zc + z * t, [[.52, 19], [.04, 21.8]], SLATE, { sides: 4, smooth: false, a0: PI / 4, a1: PI * 2.25 }); }
  outward(sq(t)).forEach((p, i, O) => { const f = wallFrame(p, O[(i + 1) % 4]), isFront = f.at(1, 0, 5)[2] > zc + 6;
    for (const u of [-.95, .95]) { lancet(b, f, f.L / 2 + u, 13.1, 1.15, 3.9, { hex: '#2b2a2b', bucket: WALL, mull: false }); for (let k = 0; k < 6; k++) pane(b, f, f.L / 2 + u - .52, f.L / 2 + u + .52, 13.3 + k * .5, 13.55 + k * .5, .1, '#6f6b64'); }
    if (isFront) { lancet(b, f, f.L / 2, 7.6, 1.7, 3.9, { bucket: LIT, hex: '#5a6478' });
      lancet(b, f, f.L / 2, .75, 2.9, 5, { hex: '#5b3a2a', bucket: WALL, mull: false, band: .4 }); lancet(b, f, f.L / 2, .75, 2.2, 4.3, { hex: '#6d4632', bucket: WALL, mull: false, d: .1, band: .1 }); pane(b, f, f.L / 2 - .04, f.L / 2 + .04, .75, 3.4, .16, '#33241c'); pane(b, f, f.L / 2 - 1.1, f.L / 2 + 1.1, 3.4, 3.55, .16, '#33241c');
    } else if (i !== 0 || f.at(1, 0, 5)[2] > zc - 6) lancet(b, f, f.L / 2, 7.9, 1.1, 3, { bucket: LIT }); });
  lathe(b, 0, zc, [[3.5, 18.25], [2.45, 19.7], [.06, 29.6]], SLATE, { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 });
  for (const a of [0, 1, 2, 3]) { const f = at(b, 0, zc, a * PI / 2); addBox(f, -.55, .55, 19.6, 21, 1.5, 2.25, SLATE); addBox(f, -.35, .35, 19.8, 20.8, 2.25, 2.3, '#6f6b64'); f.pushTri(WALL, [-.7, 21, 2.3], [.7, 21, 2.3], [0, 22, 2.1], SLATE); }
  tube(b, [[0, 29.3, zc], [0, 31.8, zc]], .07, '#d9d4c4', { sides: 5 }); addBox(b, -.55, .55, 30.8, 30.95, zc - .07, zc + .07, '#d9d4c4', 0, { bottom: true });
  prism(b, rect(-4.6, 4.6, zc + 2.2, zc + 5.2), -4, .72, '#b9b3a6'); stairs(b, -4.6, 4.6, zc + 5.2, -.6, .72, '#b9b3a6');
  await finishSite(raw, { group, id: 'gongju-jungdong-cathedral', name: '공주 중동성당', en: 'Gongju Jungdong Cathedral', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.454967, lon: 127.127400, ry: -1.701, town: false,
    footprint: [[-10.3, -16.3], [10.4, -16.3], [10.4, 17.2], [-10.3, 17.2]], coll: [[-6.6, 6.6, -10.5, 11.4, 12], [-8.4, 8.4, -10.7, -4.8, 11], [-4, 4, -15.4, -10.4, 10], [-2.8, 2.8, 10.4, 15.6, 24]],
    notes: 'Moved about 250 m from the old rough point to the church at Seongdang-gil 6 (coordinates in https://www.ktriptips.com/eng/tourspot/3459136). Mapped outline (about 30 x 19 m) gives place, axis, the chancel in the east and the front in the west. Documented there and in https://encykorea.aks.ac.kr/Article/E0004503 and https://www.gongju.go.kr/prog/tursmCn/tour/sub02_03/view.do?cntno=41: red brick Gothic church finished in 1937, Latin cross, three aisles and seven bays, tall pointed bell tower over the middle entrance, pointed arches over doors and windows, on a hill. Heights, window sizes, transept, roof colour and grey bands are estimates.' });
};

// ---- Gongsanseong north gate ----------------------------------------------------------------------------------------
sites['gongju-gongsanseong-gongbungnu'] = async () => {
  const b = createHeritageBuilder({ seed: 64, emissive: [.8, .55, .25] }), hx = 7.1, hz = 2.9, F = 4.1;
  const stone = (x0, x1, z0, z1, y0, y1) => { const n = max(1, round((x1 - x0) / 1.1)), m = round((y1 - y0) / .62), c = ['#8f897c', '#9d978a', '#858074', '#a59f91', '#7d786d']; prism(b, rect(x0, x1, z0, z1), -5, y1, '#77726a');
    for (const s of [-1, 1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, o = j % 2 ? .35 : 0, a = max(x0, x0 + (i + o) * w), e = min(x1, x0 + (i + 1 + o) * w), z = s > 0 ? z1 + .05 : z0 - .05, y = y0 + j * (y1 - y0) / m, h = (y1 - y0) / m; const P = [[a + .03, y + .03, z], [e - .03, y + .03, z], [e - .03, y + h, z], [a + .03, y + h, z]]; b.pushQuad(WALL, ...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), c[floor5(b)]); } };
  const W = 2 * hx / 5;
  for (const s of [-1, 1]) { stone(s > 0 ? W * 1.5 + .25 : -hx - 7, s > 0 ? hx + 7 : -W * 1.5 - .25, -2.1, 2.1, -.6, 3.1);
    for (let i = 0; i < 6; i++) { const x = s * (hx + .9 + i * 1.12); addBox(b, x - .45, x + .45, 3.1, 4.05, .95, 1.55, '#9a9488'); addBox(b, x - .5, x + .5, 4.05, 4.18, .88, 1.62, '#7d786d'); } }
  // Tall posts on stone feet, open below, floor and rail above.
  for (let i = 0; i <= 5; i++) for (const z of [-hz, 0, hz]) { const x = -hx + i * W; lathe(b, x, z, [[.42, -4], [.36, .75]], '#a8a296', { sides: 6 }); lathe(b, x, z, [[.25, .75], [.22, F + 3.1]], RED, { sides: 7 }); }
  addBox(b, -hx - .75, hx + .75, F - .32, F, -hz - .75, hz + .75, '#7b4a33', 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, -hx - .8, hx + .8, F - .36, F + .04, s * (hz + .72), s * (hz + .84), GREEN);
  for (const [p, q] of [[[hx + .7, hz + .7], [-hx - .7, hz + .7]], [[-hx - .7, -hz - .7], [hx + .7, -hz - .7]], [[hx + .7, -hz - .7], [hx + .7, hz + .7]], [[-hx - .7, hz + .7], [-hx - .7, -hz - .7]]]) { const f = wallFrame(q, p); for (const y of [.42, .85]) rib(b, f, 0, f.L, F + y, F + y + .09, -.05, .05, RED); const n = round(f.L / 1.2); for (let i = 0; i <= n; i++) rib(b, f, f.L * i / n - .05, f.L * i / n + .05, F, F + .95, -.05, .05, i % 2 ? GREEN : RED); }
  walls(b, hx, hz, F, F + 3.1, ['ooooo', 'oo', 'ooooo', 'oo'], { r: .22, brackets: .7, cols: false, slim: true });
  flat(b, rect(-hx, hx, -hz, hz), F + 3.3, '#5d4434', { up: false });
  paljak(b, { ex: 8.75, ez: 4.55, gx: 6, y0: F + 3.75, yR: F + 6.9, lift: .5, hx, hz, pitch: .6, segs: 2, end: .7 });
  addBox(b, -1.2, 1.2, F + 2.55, F + 3.35, hz + .25, hz + .4, '#26332f', 0, { bottom: true }); letters(b, '공북루', { y: F + 2.7, z: hz + .41, h: .5, hex: '#e4dfcf', depth: .03 });
  for (const s of [-1, 1]) addBox(b, s * (W * .5 - .32), s * (W * .5 - .22), .1, 3.4, .1, 1.35, '#5e3626'); // open plank gate
  for (let i = 0; i < 12; i++) addBox(b, W * 1.05, W * 1.95, -1, F * (i + 1) / 13, -hz - 3.8 + i * .32, -hz - 3.48 + i * .32, '#8a5b40');
  await finishSite(b, { group, id: 'gongju-gongsanseong-gongbungnu', name: '공주 공산성 공북루', en: 'Gongju Gongsanseong Fortress, Gongbungnu North Gate', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.464664, lon: 127.126666, ry: PI - .6136, town: false,
    footprint: rect(-9.2, 9.2, -5, 5), coll: [[-hx - 7, -W * 1.5, -2.2, 2.2, 4.1], [W * 1.5, hx + 7, -2.2, 2.2, 4.1]],
    notes: 'North gate of the fortress towards the Geum river. Documented (https://dh.aks.ac.kr/Edu/wiki/index.php/%EA%B3%B5%EC%A3%BC_%EA%B3%B5%EC%82%B0%EC%84%B1): two storey pavilion, five by two bays, hip and gable roof, passage through the middle bay, repaired in 1964. Place, heading and roof size follow the mapped outline (17.5 x 9 m). Heights, stonework, the short lengths of wall, stair, colours and board are estimates, the real board is lettered in Chinese characters.' });
};

// ---- museums --------------------------------------------------------------------------------------------------------
const METAL = { cap: '#6a7074', pan: '#5a6064', edge: '#43484b', ridge: '#4b5053', lime: '#5a6064' };
// Low hipped metal roof with deep eaves over a rectangle.
function hip(b, x0, x1, z0, z1, y, rise, over = 1.6, tile = METAL) {
  const w = (x1 - x0) / 2, d = (z1 - z0) / 2, k = min(w, d) + over;
  skirt(at(b, (x0 + x1) / 2, (z0 + z1) / 2), { ex: w + over, ez: d + over, tx: max(.05, w + over - k), tz: max(.05, d + over - k), y0: y + .2, y1: y + .2 + rise, lift: 0, bow: 0, pitch: 1.6, segs: 1, hx: w, hz: d, under: ['#8b8a84', '#8b8a84'], hipR: .12, tile });
  if (w > d) addBox(b, x0 - over + k, x1 + over - k, y + rise, y + rise + .4, (z0 + z1) / 2 - .15, (z0 + z1) / 2 + .15, tile.ridge); else addBox(b, (x0 + x1) / 2 - .15, (x0 + x1) / 2 + .15, y + rise, y + rise + .4, z0 - over + k, z1 + over - k, tile.ridge);
}
// Granite wall on an outline: plinth, panel joints, a cornice.
function granite(b, P, y1, { hex = '#c4bcac', base = '#8f897d', joint = '#a69f90', step = 3.2, rows: R = [], bay = 6, y0 = -5, top = false } = {}) {
  prism(b, P, y0, y1, hex, { top, roofHex: '#8a8d8b' }); const O = outward(P);
  O.forEach((p, i) => { const f = wallFrame(p, O[(i + 1) % O.length]); if (f.L < 1) return;
    pane(b, f, 0, f.L, y0, 1.1, .05, base); for (let y = 1.1 + step; y < y1 - .5; y += step) pane(b, f, 0, f.L, y - .03, y + .03, .02, joint);
    const n = max(1, round(f.L / bay)); for (let k = 1; k < n; k++) pane(b, f, f.L * k / n - .03, f.L * k / n + .03, 1.1, y1, .02, joint);
    rib(b, f, 0, f.L, y1 - .45, y1, 0, .3, R[0] || base, { ends: false }); });
}
// Narrow full height window slots, n on the wall from p to q.
const slots = (b, p, q, n, y0, y1, w = .9) => { const f = wallFrame(p, q); for (let i = 0; i < n; i++) { const u = f.L * (i + .5) / n; pane(b, f, u - w / 2 - .12, u + w / 2 + .12, y0 - .12, y1 + .12, .04, '#6d6a63'); pane(b, f, u - w / 2, u + w / 2, y0, y1, .07, '#3a4c57', b.rng() < .35 ? LIT : GLASS); } };

sites['gongju-national-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 71, emissive: [.74, .62, .4], waterOpts: { rough: .15, metal: .35 } });
  // Exhibition wing, two floors, long side along z.
  const wing = rect(-19.2, 14.5, -70.2, 15.3), head = rect(-44.4, 10.7, 15.3, 42), side = rect(14.6, 35.3, 17.4, 48.5);
  granite(b, wing, 12.4); granite(b, head, 11); granite(b, side, 9.6, { hex: '#b9b1a2' });
  slots(b, [-19.2, 10], [-19.2, -66], 9, 2.2, 10.2); slots(b, [14.5, -66], [14.5, 0], 8, 2.2, 10.2); slots(b, [-19.2, -70.2], [14.5, -70.2], 4, 2.2, 10.2); slots(b, [-44.4, 42], [-44.4, 15.3], 5, 2, 9);
  windowsAll(b, side, { y0: .6, floors: 2, fh: 4.1, bay: 3.4, style: 'ribbon', sill: .9, head: .9, lit: .4, frame: '#d1d0ca' });
  hip(b, -19.2, 14.5, -70.2, 15.3, 12.4, 4.6, 2.2); hip(b, -44.4, 10.7, 15.3, 42, 11, 3.6, 2.4); hip(b, 14.6, 35.3, 17.4, 48.5, 9.6, 3, 1.6);
  // Glazed lobby in the middle of the front with a deep porch on granite piers.
  const L = rect(-25, -7, 40, 43.6); prism(b, L, -4, 9.2, '#50656f', { bucket: GLASS, roofHex: '#8a8d8b' }); windowsAll(b, L, { y0: .3, floors: 2, fh: 4.4, bay: 2.3, style: 'curtain', lit: .75, glass: '#46606c', frame: '#cfd1d0', minEdge: 3 });
  prism(b, rect(-28, -4, 42, 50), 9.2, 10.7, '#6a7074', { bottom: true }); for (const x of [-26.6, -19.6, -12.4, -5.4]) prism(b, rect(x - .55, x + .55, 48, 49.1), -5, 9.2, '#b3ab9b', { top: false });
  for (const u of [6, 8, 10]) pane(b, wallFrame([-7, 43.6], [-25, 43.6]), u, u + 1.9, .3, 3.2, .3, '#33454f', LIT);
  prism(b, rect(-29, -3, 43.6, 52), -5, .25, '#aaa395'); stairs(b, -29, -3, 52, -1, .25, '#b5ae9f', { n: 6 });
  // Bridge between the exhibition wing and the education and office wing, open passage below.
  prism(b, rect(10.7, 14.6, 24, 30), 4.6, 9, '#50656f', { bucket: GLASS, bottom: true, roofHex: '#8a8d8b' }); windowsAll(b, rect(10.7, 14.6, 24, 30), { y0: 4.6, floors: 1, fh: 4.3, bay: 1.5, style: 'curtain', minEdge: 3, lit: .8 });
  slots(b, [-29, 42], [-44, 42], 4, 2, 8.6); slots(b, [10.2, 42], [-3.4, 42], 4, 2, 8.6);
  letters(b, '국립공주박물관', { x: -16, y: 9.42, z: 50, h: 1.05, hex: '#eceae4', bucket: LIT, depth: .06 });
  // Guardian beast of the royal tomb, a large stone copy beside the approach.
  { const s = at(b, 3.5, 56, .35, -.2), c = '#8e8a7e'; addBox(s, -1.7, 1.7, -5, 1, -2.7, 2.7, '#b4ad9f'); addBox(s, -1.85, 1.85, .85, 1.05, -2.85, 2.85, '#c9c2b4');
    const blob = (x, y, z, rx, ry, rz) => lathe(s, x, z, Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + PI * i / 6; return [max(.01, cos(a)), y + sin(a) * ry]; }), c, { sides: 12, sx: rx, sz: rz });
    blob(0, 2.55, -.2, 1.05, .95, 2.15); blob(0, 3.05, 1.65, .8, .85, .85); addBox(s, -.5, .5, 2.55, 3.05, 2.2, 2.65, c); addBox(s, -.42, .42, 2.62, 2.74, 2.64, 2.68, '#7a3c30');
    for (const x of [-.6, .6]) for (const z of [-1.4, 1.1]) addBox(s, x - .3, x + .3, 1.05, 2.1, z - .35, z + .35, c); tube(s, [[0, 3.8, 1.6], [0, 4.5, 1.4], [.05, 4.75, 1]], .1, '#5b4c3f', { sides: 5 }); for (const x of [-.95, .95]) addBox(s, x - .08, x + .08, 2.3, 2.9, -1.2, .8, '#7d796d'); }
  for (const x of [-34, -38]) flagpole(b, x, 54, 9);
  await finishSite(b, { group, id: 'gongju-national-museum', name: '국립공주박물관', en: 'Gongju National Museum', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.465486, lon: 127.112206, ry: -.781, town: false,
    footprint: [[-46, 14], [-20.6, 14], [-20.6, -71.8], [18.5, -71.8], [18.5, 16.4], [36.6, 16.4], [36.6, 50], [-46, 50]], coll: [[-19.2, 14.5, -70.2, 15.3, 14], [-44.4, 10.7, 15.3, 42, 13], [-25, -7, 42, 43.6, 9], [14.6, 35.3, 17.4, 48.5, 11], [1.6, 5.6, 53, 59, 4]],
    notes: 'Outline and heading from the mapped building. Documented by the architects (https://junglim.com/en/natl-gongju-museum/): two floors over one basement, building area 5,093 m2, exhibition wing apart from the education and office wing and joined to it by a second floor bridge, axis on the approach road, finished 2003. Which side holds the entrance, wall stone, roof form, window slots, porch, heights and the stone guardian beast by the approach are estimates.' });
};

sites['buyeo-national-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 93, emissive: [.78, .62, .38], waterOpts: { rough: .15, metal: .3 } }), G = '#cbbfae';
  prism(b, rect(-31, 35, -29.3, 14), -6, 6.4, G, { roofHex: '#8c8d88' }); parapet(b, rect(-31, 35, -29.3, 14), 6.4, .7, G);
  // Four galleries under hip and gable tiled roofs round the octagonal court.
  const H = [[-19.6, 7, 13.2, 11.8, 8.2, 'S'], [21.3, 7.6, 15.6, 12.2, 8.2, 'S'], [-17, -24.2, 15.8, 11.8, 8.8, 'N'], [21.6, -20, 15.3, 9.6, 8.8, 'N']];
  for (const [x, z, hx, hz, y] of H) { const h = at(b, x, z), P = rect(-hx, hx, -hz, hz);
    prism(h, P, -6, y, G, { top: false }); const O = outward(P);
    O.forEach((p, i) => { const f = wallFrame(p, O[(i + 1) % 4]), n = round(f.L / 4.4), w = f.L / n; pane(h, f, 0, f.L, -6, 1, .06, '#8e867a'); rib(h, f, 0, f.L, y - 1.1, y - .8, 0, .22, '#a79c8c', { ends: false }); rib(h, f, 0, f.L, y - .3, y, 0, .5, '#a79c8c', { ends: false });
      for (let k = 0; k <= n; k++) { const u = max(.35, min(f.L - .35, k * w)); rib(h, f, u - .35, u + .35, -6, y - .3, 0, .38, '#d6cbbb', { under: false }); if (k < n) { pane(h, f, k * w + 1.35, (k + 1) * w - 1.35, 2, y - 1.9, .05, '#6f6a62'); pane(h, f, k * w + 1.5, (k + 1) * w - 1.5, 2.15, y - 2.05, .08, '#3b4b54', h.rng() < .35 ? LIT : GLASS); } } });
    paljak(h, { ex: hx + 2, ez: hz + 2, gx: hx - 3.2, g: .5, y0: y + .3, yR: y + 7.2, lift: .7, hx, hz, pitch: 1.05, segs: 2, end: 1.5, gable: '#b9ad9b', barge: '#6e675c', under: ['#a79c8c', '#8c8375'] }); }
  // Octagonal court in the middle, glazed, with a stepped glass roof.
  const cx = 2, cz = -7, o8 = { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 }, K = [[8.7, 10.8], [7.6, 12.9], [5.5, 14.7], [2.8, 15.8], [1, 16.1]];
  lathe(b, cx, cz, [[9, 6], [9, 10.2]], '#4d646f', { ...o8, bucket: LIT }); lathe(b, cx, cz, [[9, 10.2], [9.7, 10.2], [9.7, 10.8], [8.7, 10.8]], '#a79c8c', o8); lathe(b, cx, cz, K, '#6f8791', { ...o8, bucket: GLASS }); lathe(b, cx, cz, [[1.1, 16], [1, 16.7], [.02, 17.1]], '#8c8d88', o8);
  for (let i = 0; i < 16; i++) { const a = (i + 1) * PI / 8, q = i % 2 ? cos(PI / 8) : 1; tube(b, K.map(([r, y]) => [cx + r * q * cos(a), y + .05, cz + r * q * sin(a)]), .08, '#d3d5d3', { sides: 4 }); tube(b, [[cx + 9 * q * cos(a), 6, cz + 9 * q * sin(a)], [cx + 9 * q * cos(a), 10.3, cz + 9 * q * sin(a)]], .16, '#d6cbbb', { sides: 4 }); }
  // Entrance between the two front halls: glass wall, porch roof on round columns, broad steps.
  const E = rect(-6.4, 5.7, 13.9, 15); prism(b, E, -4, 7.4, '#4d646f', { bucket: GLASS, roofHex: '#8c8d88' }); windowsAll(b, E, { y0: .5, floors: 2, fh: 3.4, bay: 2, style: 'curtain', lit: .8, minEdge: 3, margin: .2 });
  { const g = at(b, -.35, 19.4); for (const x of [-5, -1.8, 1.8, 5]) lathe(g, x, 1.6, [[.42, -5], [.36, 4.7]], '#d6cbbb', { sides: 10 }); addBox(g, -5.6, 5.6, 4.7, 5.3, -4.5, 2.1, '#a79c8c', 0, { bottom: true }); addBox(g, -6, 6, -5, .45, -5, 3, '#b2a999'); stairs(g, -6, 6, 3, -.9, .45, '#bdb4a4');
    gabled(g, { gx: 6, gz: 4.3, y1: 5.3, yR: 8, over: .6, end: .9, segs: 1, soffit: 1.6, gable: '#b9ad9b', barge: '#6e675c', pitch: .9 }); letters(g, '국립부여박물관', { y: 4.76, z: 2.1, h: .5, hex: '#3b3a36', depth: .05 }); }
  // Stone basin of Buyeo on its stand in the front yard.
  lathe(b, 13, 25.6, [[1.1, -4], [1.1, .3], [.55, .35], [.5, .95], [.85, 1.05], [1.15, 1.6], [1.2, 2.4], [1.08, 2.4], [1, 1.9]], '#aaa396', { sides: 16 });
  for (const x of [-11, -13.5]) flagpole(b, x, 24, 9);
  await finishSite(b, { group, id: 'buyeo-national-museum', name: '국립부여박물관', en: 'Buyeo National Museum', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat: 36.27636, lon: 126.917546, ry: .135, town: false,
    footprint: [[-35, -38], [38.5, -38], [38.5, 22], [-35, 22]], coll: [[-32.8, -1.2, -36, 13.9, 14], [-1.2, 36.9, -29.6, 13.9, 14], [-32.8, -6.4, 13.9, 18.8, 14], [5.7, 36.9, 13.9, 19.8, 14]],
    notes: 'Outline and heading from the mapped building (70 x 56 m). Documented (https://encykorea.aks.ac.kr/Article/E0006225): opened in 1993 at the foot of Mt. Geumseong, exhibition, education, office and conservation buildings, the Buyeo stone basin among its stone works. Documented (https://www.ktriptips.com/kor/culture/130062): traditional Korean design with an octagonal central court and four galleries round it. The form of the four tiled roofs, the glass over the court, granite walls, bays, porch, heights, colours and where the basin stands are estimates.' });
};

sites['ancient-gongju-seokjangri'] = async () => {
  const b = createHeritageBuilder({ seed: 64, emissive: [.8, .6, .34], waterOpts: { rough: .15, metal: .3 } }), S = '#8f7c66';
  const main = [[-9.9, -11.7], [10.1, -8.7], [11, -18.6], [40.2, -14], [35.4, 15.1], [.4, 15.1], [-12.9, 8.4]], small = [[-9.9, -3], [-21.2, -3.2], [-22.6, 7.7], [-18.8, 12.6], [-12.9, 8.4]];
  prism(b, main, -8, 7.6, S, { top: false }); prism(b, small, -8, 4.6, '#8d8578', { roofHex: '#77736a' }); parapet(b, small, 4.6, .5, '#8d8578');
  const O = outward(main), R = inset(O, 1.1), roof = ([x, z]) => 8.6 + (x + 13) * .062 + (15 - z) * .05; // single pitch roof rising up the hill
  O.forEach((p, i) => { const q = O[(i + 1) % O.length], u = R[i], v = R[(i + 1) % O.length], f = wallFrame(p, q);
    b.pushQuad(WALL, [q[0], 7.5, q[1]], [p[0], 7.5, p[1]], [p[0], roof(p), p[1]], [q[0], roof(q), q[1]], '#6b5a48');
    b.pushQuad(WALL, [v[0], roof(v) - .1, v[1]], [u[0], roof(u) - .1, u[1]], [u[0], roof(u) + .5, u[1]], [v[0], roof(v) + .5, v[1]], '#4e4a45');
    b.pushQuad(WALL, [q[0], roof(q) - .1, q[1]], [p[0], roof(p) - .1, p[1]], [u[0], roof(u) - .1, u[1]], [v[0], roof(v) - .1, v[1]], '#8a7258');
    // Rough stone base, upright timber battens above.
    pane(b, f, 0, f.L, -8, 1.3, .08, '#7f786c'); const n = round(f.L / .95); for (let k = 0; k <= n; k++) { const c = f.L * k / n; rib(b, f, max(0, c - .1), min(f.L, c + .1), 1.3, 7.6, 0, .16, k % 2 ? '#7d6750' : '#6a5745', { ends: false, under: false }); } });
  const V = main.map(m => R[O.findIndex(p => p[0] === m[0] && p[1] === m[1])]).map(p => [p[0], roof(p) + .5, p[1]]);
  for (const [i, j, k] of [[0, 1, 5], [0, 5, 6], [1, 4, 5], [1, 3, 4], [1, 2, 3]]) b.pushTri(WALL, V[i], V[k], V[j], '#6f7168');
  // Glass entrance on the slanted front corner, canopy, name.
  const f = wallFrame([.4, 15.1], [-12.9, 8.4]); rib(b, f, 1.2, f.L - 1.2, .2, 5.4, 0, .3, '#4a5f69', { bucket: GLASS }); for (let i = 0; i <= 6; i++) { const u = 1.2 + (f.L - 2.4) * i / 6; rib(b, f, u - .07, u + .07, .2, 5.4, .3, .42, '#4a433b', { under: false }); } pane(b, f, 5.4, 9.4, .25, 2.9, .36, '#5f7681', LIT);
  rib(b, f, 0, f.L, 5.4, 5.8, 0, 3, '#4e4a45'); rib(b, f, .4, f.L - .4, -8, .2, 0, 5, '#a39c8e');
  { const [p, q] = [f.at(1, 0), f.at(0, 0)], d = [q[0] - p[0], q[2] - p[2]], m = f.at(f.L / 2, 0, 2.9); letters(b, '석장리박물관', { x: m[0], y: 5.85, z: m[2], h: .95, hex: '#efe7d6', bucket: LIT, dir: d, depth: .12 }); }
  windows(b, [35.4, 15.1], [.4, 15.1], { y0: 1.4, floors: 1, fh: 4.4, bay: 3.2, style: 'ribbon', sill: .3, head: .8, margin: 5, lit: .6, frame: '#4a433b', glass: '#3e525c' });
  // Paleolithic shelters rebuilt on the slope in front: pole frames under hides and reeds.
  for (const [x, z, r, y] of [[13, 27, 2.6, -3.6], [21.5, 29.5, 2.2, -3.9], [29, 26, 2.7, -3.1]]) { lathe(b, x, z, [[r, y - 3], [r, y + .5], [r * .62, y + 2], [.3, y + 3.1]], (k, i) => ['#8a7450', '#9b8259', '#7c6846', '#a08a62'][(i * 3 + k) % 4], { sides: 11, smooth: false });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; tube(b, [[x + cos(a) * r * 1.04, y, z + sin(a) * r * 1.04], [x + cos(a) * r * .66, y + 2, z + sin(a) * r * .66], [x - cos(a) * .3, y + 3.7, z - sin(a) * .3]], .06, '#5f4a34', { sides: 4 }); }
    const w = wallFrame([x - .6, z + r * .87], [x + .6, z + r * .87]); pane(b, w, 0, 1.2, y, y + 1.5, .12, '#2a221b'); }
  // Large copy of a hand axe on a plinth in the forecourt.
  { const x = -3, z = 22.5, y = -2.6; addBox(b, x - 1.1, x + 1.1, y - 3, y + .5, z - .8, z + .8, '#9b9488'); lathe(b, x, z, [[.5, y + .5], [.95, y + 1.1], [.9, y + 1.7], [.55, y + 2.5], [.04, y + 3.2]], (k, i) => ['#6d6a62', '#7f7b71', '#5f5c55'][(i * 2 + k) % 3], { sides: 9, sz: .45, smooth: false }); }
  await finishSite(b, { group, id: 'ancient-gongju-seokjangri', name: '공주 석장리 구석기 유적', en: 'Gongju Seokjangri Paleolithic Site', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.447625, lon: 127.189542, ry: -.353, town: false,
    footprint: [[-11.5, -13.5], [9.2, -11], [10, -20.3], [42, -15.4], [36.6, 17], [0, 17], [-13.4, 10.2], [-19, 14.6], [-24.4, 8.4], [-22.8, -5], [-11.8, -4.6]], coll: [{ pts: main.flat(), h: 9 }, { pts: small.flat(), h: 5 }, [10.8, 15.2, 24.8, 29.2, 0], [19.6, 23.4, 27.6, 31.4, 0], [26.7, 31.3, 23.7, 28.3, 0]],
    notes: 'Seokjangri Museum at the Paleolithic site by the Geum river. Outline and heading from the mapped building, moved here from a point on the river bank. Documented (https://encykorea.aks.ac.kr/Article/E0069359): opened in 2006, open air display with rebuilt Paleolithic shelters; https://www.ktriptips.com/kor/culture/1184872: position, statues and stone tool copies outside. Wall and roof materials, the single pitch roof, height, glass entrance and the number and place of the shelters and the hand axe are estimates.' });
};

sites['county-buyeo-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.74, .64, .42], waterOpts: { rough: .16, metal: .35 } }), P = rect(-29.6, 27.9, -16, 3.5), W = '#cfc8b9', D = '#8d8779';
  prism(b, P, -5, 15.6, W, { roofHex: '#8c8f8c' }); prism(b, inset(P, .08), -5, 1, D, { top: false });
  windowsAll(b, P, { y0: .9, floors: 4, fh: 3.6, bay: 3.2, style: 'ribbon', sill: .95, head: .75, lit: .35, glass: '#3f5663', frame: '#e2dfd6', minEdge: 5 });
  const f = wallFrame([27.9, 3.5], [-29.6, 3.5]); for (let i = 0; i <= 18; i++) { const u = max(.3, min(f.L - .3, f.L * i / 18)); if (abs(u - 27) > 7.5) rib(b, f, u - .26, u + .26, -5, 15.6, 0, .42, W, { under: false }); }
  parapet(b, inset(P, .35), 15.6, 1.2, '#b8b0a0', { t: .5 }); rib(b, f, 0, f.L, 15.2, 15.6, 0, .6, '#b8b0a0');
  // Middle bay stands forward, porch over the drive, name above the doors.
  const M = rect(-7.5, 9.4, 3.4, 9); prism(b, M, -5, 5.4, W, { roofHex: '#8c8f8c' }); const C = rect(-5.6, 7.5, 3.4, 5); prism(b, C, 5.4, 17.8, '#b8b0a0', { roofHex: '#8c8f8c' });
  windows(b, [7.5, 5], [-5.6, 5], { y0: 5.7, floors: 3, fh: 3.4, bay: 2.1, style: 'curtain', lit: .6, glass: '#486270', frame: '#d9dad6', margin: 1.2 });
  windows(b, [9.4, 9], [-7.5, 9], { y0: .25, floors: 1, fh: 4, bay: 2.4, style: 'curtain', lit: .9, glass: '#4a6470', frame: '#d9dad6', margin: 1.4 });
  letters(b, '부여군청', { x: .95, y: 15.95, z: 5, h: 1.4, hex: '#2f4a56', depth: .15 });
  prism(b, rect(-8.6, 10.5, 9, 14.4), 4.6, 5.5, '#b8b0a0', { bottom: true }); for (const x of [-7.4, -2, 3.9, 9.3]) lathe(b, x, 13.4, [[.42, -4], [.42, 4.6]], W, { sides: 12 });
  prism(b, rect(-8.6, 10.5, 9, 13), -4, .2, '#b2ab9d'); stairs(b, -8.6, 10.5, 13, -.15, .2, '#b2ab9d', { n: 2 });
  prism(b, rect(14, 21, -12, -5), 15.6, 18.6, '#b8b0a0'); prism(b, rect(-22, -17, -11, -6), 15.6, 17.4, '#a7a69f'); for (const x of [-12, -9, 24]) prism(b, rect(x - .9, x + .9, -9, -7.2), 15.6, 16.9, '#9aa0a1');
  for (let i = 0; i < 4; i++) flagpole(b, -18 + i * 2.4, 14, 10, ['#f4f4f2', '#dfe8f4', '#e3efe0', '#f3ecd6'][i]); prism(b, rect(-19.4, -9.4, 13.2, 14.8), -3, .5, '#b2ab9d');
  await finishSite(b, { group, id: 'county-buyeo-hall', name: '부여군청', en: 'Buyeo County Office', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat: 36.275677, lon: 126.909899, ry: PI / 2,
    footprint: [[-30.6, -17], [28.8, -17], [28.8, 5], [10.6, 5], [10.6, 14.8], [-8.7, 14.8], [-8.7, 5], [-30.6, 5]], coll: [[-29.6, 27.9, -16, 3.5, 16.8], [-7.5, 9.4, 3.5, 9, 6]],
    notes: 'Outline, heading and the projecting middle bay on the main road side come from the mapped building (57.5 x 19.5 m). No published description was found: the building is identified by its position, size and road front, and its four floors, stone, windows, porch, sign and roof plant are estimates.' });
};

// ---- Gongju Hyanggyo ------------------------------------------------------------------------------------------------
sites['hyanggyo-gongju'] = async () => {
  const b = createHeritageBuilder({ seed: 16, emissive: [.8, .55, .25] });
  // Wall of rubble and lime under a tile cap, level on each length.
  const fence = (x0, z0, x1, z1, y, h = 1.7) => { const L = hypot(x1 - x0, z1 - z0), w = at(b, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), y);
    addBox(w, -L / 2, L / 2, -5, .7, -.28, .28, '#8c867a'); addBox(w, -L / 2, L / 2, .7, h, -.24, .24, '#cfc5b0'); for (const u of [1.05, 1.4]) addBox(w, -L / 2, L / 2, u, u + .07, -.26, .26, '#9a8d78');
    for (const s of [1, -1]) { const P = [[-s * L / 2, h - .05, s * .55], [s * L / 2, h - .05, s * .55], [s * L / 2, h + .4, 0], [-s * L / 2, h + .4, 0]]; w.pushQuad(WALL, ...P, TILE.pan); for (let i = 0; i < L / 1.1; i++) { const u = s * (-L / 2 + i * 1.1); w.pushQuad(WALL, [u, h - .01, s * .55], [u + s * .32, h - .01, s * .55], [u + s * .32, h + .44, 0], [u, h + .44, 0], TILE.cap); } }
    addBox(w, -L / 2, L / 2, h + .34, h + .52, -.1, .1, TILE.ridge); };
  const base = (h, hx, hz, y, steps = [0]) => { addBox(h, -hx, hx, -5, y, -hz, hz, '#a59e91'); addBox(h, -hx - .1, hx + .1, y - .16, y + .01, -hz - .1, hz + .1, '#bdb6a8'); for (const x of steps) stairs(h, x - .9, x + .9, hz + .1, -.5, y, '#aaa396'); };
  { const h = at(b, .6, -13.6, 0, .7); // shrine hall, mapped 10.9 x 9 m, gabled, open porch bay in front
    base(h, 5.3, 4.2, 1.1, [-3, 0, 3]);
    walls(h, 4.3, 3.1, 1.1, 4.3, ['ooo', 'pp', 'ppp', 'pp'], { r: .23, brackets: .55, slim: true, wide: 1.1 }); bays(h, [4.3, 1.5], [-4.3, 1.5], 'ddd', 1.1, 4.3, { r: .2, fine: 3, lit: .3, wide: 1.1 });
    gabled(h, { gx: 5, gz: 4.5, y1: 4.75, yR: 8.1, over: .65, end: .5, soffit: 1.4, gable: LIME, pitch: .55 }); }
  { const h = at(b, -1.05, 14.1, 0, -1); // lecture hall, mapped 15.5 x 10 m, hip and gable
    base(h, 7, 4.3, 1, [-3.6, 0, 3.6]); walls(h, 6.1, 3.3, 1, 4, ['pdddp', 'pwp', 'pwdwp', 'pwp'], { r: .22, brackets: .45, slim: true, fine: 3, lit: .5 });
    paljak(h, { ex: 7.75, ez: 5, gx: 4.9, y0: 4.35, yR: 7.7, lift: .45, hx: 6.1, hz: 3.3, pitch: .55, segs: 2, end: .5 }); }
  // Three door gates: the inner one before the shrine court, the outer one on the slope below.
  for (const [z, y, w] of [[-1.5, .1, 3.3], [27.2, -3.4, 3.7]]) { const g = at(b, 0, z, 0, y); base(g, w + .3, 1.6, .45, [0]);
    walls(g, w, 1.05, .45, 3.1, ['ooo', 'p', 'ooo', 'p'], { r: .16, brackets: .25, lite: true, wide: 1.15, sides: 6 }); const f = wallFrame([w, 0], [-w, 0]);
    for (let i = 0; i < 3; i++) { const u0 = f.L * [0, .317, .683][i] + .16, u1 = f.L * [.317, .683, 1][i] - .16, m = (u0 + u1) / 2; for (const [a, c] of [[u0, m - .03], [m + .03, u1]]) { rib(g, f, a, c, .55, 2.75, -.04, .04, '#7d3527'); pane(g, f, a, c, .55, 2.75, -.05, '#7d3527'); for (const v of [1, 2.2]) pane(g, f, a, c, v, v + .1, .05, '#4a2a20'); } }
    gabled(g, { gx: w + .35, gz: 2.3, y1: 3.4, yR: 5, over: .45, end: .35, soffit: 1.1, gable: LIME, pitch: .55, segs: 1 }); }
  // East and west side shrines, and the dormitory and book store beside the lecture hall.
  for (const [x, z, a, y, L] of [[-10.6, -9, PI / 2, .9, 3.2], [11.4, -9, -PI / 2, -.6, 3.2], [12.6, 13.5, -PI / 2, -2, 4.1], [-12.4, 9, PI / 2, -.6, 2.2]]) { const h = at(b, x, z, a, y); base(h, L + .5, 2.1, .6); walls(h, L, 1.6, .6, 3, [L > 3 ? 'pdp' : 'd', 'p', 'pp', 'p'], { r: .16, brackets: .25, lite: true, fine: 2, sides: 6 }); gabled(h, { gx: L + .4, gz: 2.6, y1: 3.3, yR: 5, over: .35, end: .3, soffit: 1, gable: LIME, pitch: .6, segs: 1 }); }
  for (const [p, q, y] of [[[-15, -19.5], [15.4, -19.5], 1.2], [[-15, -19.5], [-15, -1.5], .9], [[15.4, -19.5], [15.4, -1.5], -.4], [[-15, -1.5], [-3.7, -1.5], .4], [[3.7, -1.5], [15.4, -1.5], -.7], [[-15, -1.5], [-15, 13], -.2], [[-15, 13], [-15, 27.2], -2], [[15.4, -1.5], [15.4, 13], -2], [[15.4, 13], [15.4, 27.2], -4], [[-15, 27.2], [-4.1, 27.2], -2.8], [[4.1, 27.2], [15.4, 27.2], -4.2]]) fence(...p, ...q, y);
  addHongsalmun(b, { cx: 0, cz: 34, y: -4.7, width: 3.8, height: 5.4, spikes: 9 });
  for (const [x, z, y, sd] of [[-11.5, 22, -2, 3], [11.5, 22.4, -3.4, 8]]) addZelkovaTree(b, { x, z, y, scale: .8, seed: sd, detail: 'low' });
  await finishSite(b, { group, id: 'hyanggyo-gongju', name: '공주향교', en: 'Gongju Hyanggyo Confucian School', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat: 36.458455, lon: 127.116778, ry: .7, town: false,
    footprint: [[-16, -20.5], [16.4, -20.5], [16.4, 28.6], [-16, 28.6]], coll: [[-4.7, 5.9, -17.8, -9.4, 7], [-8.05, 5.95, 9.8, 18.4, 6], [-15.3, 15.7, -19.8, -19.2, 3], [-15.3, -14.7, -19.5, 27.2, 2.5], [15.1, 15.7, -19.5, 27.2, 2], [-15, -3.5, -1.8, -1.2, 2.2], [3.5, 15.4, -1.8, -1.2, 1.5], [-15, -4, 26.9, 27.5, 0], [4, 15.4, 26.9, 27.5, 0]],
    notes: 'Moved about 640 m from the old rough point to the address (Hyanggyo 1-gil 26, coordinates in https://www.ktriptips.com/kor/tourspot/1954463), where two mapped outlines stand behind each other on one axis up the slope: they are taken as the lecture hall (15.5 x 10 m) and the shrine hall (10.9 x 9 m). Documented (https://encykorea.aks.ac.kr/Article/E0004510): shrine hall of three bays with a gable roof, lecture hall with a hip and gable roof, inner and outer three door gates, side shrines, dormitory, book store, red spiked gate, moved here in 1623. Heights, colours, bay count of the lecture hall, and size and place of the gates, side buildings and walls are estimates. The lecture pavilion and keeper house are left out.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
