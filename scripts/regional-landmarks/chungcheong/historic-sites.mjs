// Wangheungsa temple site in Buyeo, Chungju Hyanggyo and the Yeonhahyeop footbridge in Goesan. Models of the actual places instead of shared archetypes.
// What is published and what is estimated is in each notes field. The hanok helpers follow gongju-buyeo.mjs.
// Run: node scripts/regional-landmarks/chungcheong/historic-sites.mjs [id ...]
import { createHeritageBuilder, addBox, addZelkovaTree, addKoreanPine, addHongsalmun, addStrut, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, LIT, rect, flat, prism, wallFrame, pane, rib, lathe, tube, stairs, letters, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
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
// Ground at local points as the game shows it, relative to the origin of a site.
function slopeOf(lat, lon, ry, town) { const [X, Z] = latLonToXZ(lat, lon), at = P => groundAt([[X, Z], ...P.map(([x, z]) => { const [a, c] = toWorld(x, z, ry); return [X + a, Z + c]; })], town).map((h, _, A) => h - A[0]).slice(1); return at; }
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(v + (y[i] - v) * max(0, min(1, t))).toString(16).padStart(2, '0')).join(''); };
const STONES = ['#a8a294', '#98917f', '#b3ab9b', '#8d8778', '#a29782'];
// Low stone base of a vanished building: face slabs between posts, a cap of separate stones round the edge, packed earth inside.
// open: spans [side, from, to] without cap stones (side 0 front, 1 right, 2 back, 3 left), worn: share of missing or sunken stones.
function base(b, x0, x1, z0, z1, top, { h = .75, cap = .62, unit = 1.35, earth = '#a8926b', worn = .12, face = '#8f8877', depth = 5 } = {}) {
  const R = b.rng, S = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]];
  prism(b, rect(x0 + .12, x1 - .12, z0 + .12, z1 - .12), top - depth, top - .14, face, { roofHex: earth });
  for (const [p, q] of S) {
    const f = wallFrame(p, q), n = max(2, round(f.L / unit)), w = f.L / n;
    for (let i = 0; i < n; i++) {
      const u = i * w, c = STONES[floor5(b)], g = R() < worn, d = g ? .1 + R() * .1 : R() * .025;
      const P = [f.at(u + .02, 0, -d * .4), f.at(u + w - .02, 0, -d * .4), f.at(u + w - .02, 0, -cap - R() * .12), f.at(u + .02, 0, -cap - R() * .12)].map(v => [v[0], v[2]]);
      prism(b, P, top - .2 - d * .5, top - d * .5, c);
      pane(b, f, u + .04, u + w - .04, top - h, top - .22, -.06 + R() * .03, STONES[floor5(b)]);
    }
    rib(b, f, 0, f.L, top - h - 2.5, top - h, -.2, .1, '#8a8373', { ends: false });
  }
}
// Rubble patch that once carried a column, and a flat footing stone on some.
function footing(b, x, z, y, r, stone) {
  const n = r < .4 ? 4 : 6; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + b.rng(), q = i ? r * (.45 + .5 * b.rng()) : 0, s = r * (.26 + .14 * b.rng()), t = b.rng() * PI; const P = Array.from({ length: 4 }, (_, k) => { const c = t + k * 1.5708; return [x + q * cos(a) + s * cos(c) * (.8 + .3 * b.rng()), z + q * sin(a) + s * sin(c)]; }); prism(b, P, y - .2, y + .05 + b.rng() * .07, STONES[floor5(b)]); }
  if (stone) lathe(b, x, z, [[r * .62, y - .1], [r * .6, y + .2], [0, y + .21]], '#aca595', { sides: 7, smooth: false });
}
const steps3 = (b, cx, z, y, w, s = 1, n = 3) => { for (let i = 0; i < n; i++) addBox(b, cx - w / 2, cx + w / 2, y - 3, y - .02 - i * .2, min(z + s * i * .32, z + s * (i + 1) * .32), max(z + s * i * .32, z + s * (i + 1) * .32), STONES[i % 5]); for (const k of [-1, 1]) addBox(b, cx + k * (w / 2 + .14) - .14, cx + k * (w / 2 + .14) + .14, y - 3, y - .1, min(z, z + s * n * .32), max(z, z + s * n * .32), '#a39c8c'); };
// Visitor board on two posts.
function board(b, x, z, y, w, h, text, a = 0, size = .3) { const g = at(b, x, z, a, y); for (const s of [-1, 1]) addBox(g, s * (w / 2 - .12) - .07, s * (w / 2 - .12) + .07, -2, h, -.07, .07, '#5a4a3a'); addBox(g, -w / 2, w / 2, h - 1, h, -.05, .1, '#4a3b2e', 0, { bottom: true }); addBox(g, -w / 2 - .1, w / 2 + .1, h, h + .08, -.16, .2, '#6b5642', 0, { bottom: true }); letters(g, text, { y: h - .5 - size / 2, z: .1, h: size, hex: '#e8e0cc', depth: .02 }); }

// ---- Wangheungsa temple site, Buyeo: pagoda, main hall and lecture hall bases on one axis, galleries both sides ---------
sites['ruin-buyeo-wangheungsaji'] = async () => {
  const b = createHeritageBuilder({ seed: 577, matteOpts: { rough: .93, metal: 0 } }), lat = 36.296022, lon = 126.906268, G = slopeOf(lat, lon, 0, false), g = (x, z) => G([[x, z]])[0];
  const hi = (x0, x1, z0, z1) => max(...G([[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]])), coll = [];
  // Pagoda: outer base 14 m, inner base 12.2 m, steps 2 m wide on four sides, central foundation stone.
  const p0 = hi(-7, 7, -7, 7) + .3, p1 = p0 + .55; base(b, -7, 7, -7, 7, p0, { h: .5, cap: .7 }); base(b, -6.1, 6.1, -6.1, 6.1, p1, { h: .5, cap: .55, unit: 1.2, earth: '#b09b75' }); coll.push([-7, 7, -7, 7, p1]);
  for (let k = 0; k < 4; k++) { const s = at(b, 0, 0, k * PI / 2); steps3(s, 0, 6.1, p1, 2, 1, 3); steps3(s, 0, 7, p0 - .02, 2, 1, 5); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) footing(b, -4.2 + i * 2.8, -4.2 + j * 2.8, p1 - .14, .48, (i === 0 || i === 3 || j === 0 || j === 3) && (i + j) % 3 !== 1);
  { const y = p1 - .14; flat(b, rect(-1.25, 1.25, -1.25, 1.25), y + .012, '#7d6a4c'); flat(b, rect(.5, 4.2, -.42, .42), y + .008, '#8b7755');
    const o = [[-.55, .5], [-.5, -.46], [.52, -.5], [.55, .44], [.1, .54]]; prism(b, o, y - .2, y + .24, '#aea797'); // 100 x 110 cm, reliquary slot 16 x 12 cm at its south
    flat(b, rect(-.08, .08, .2, .32), y + .245, '#2a251f'); addBox(b, .72, .97, y, y + .09, .5, .65, '#8f8878'); }
  // Main hall 22.7 x 16.6 m.
  const zk = -27, k1 = hi(-11.35, 11.35, zk - 8.3, zk + 8.3) + .55; base(b, -11.35, 11.35, zk - 8.3, zk + 8.3, k1, { h: .9, cap: .75 }); base(b, -9.6, 9.6, zk - 6.6, zk + 6.6, k1 + .3, { h: .3, cap: .5, unit: 1.6, worn: .3 }); coll.push([-11.35, 11.35, zk - 8.3, zk + 8.3, k1 + .2]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (i < 1 || i > 4 || j < 1 || j > 3) footing(b, -8.2 + i * 3.28, zk - 5.4 + j * 2.7, k1 + .16, .55, (i * 2 + j) % 4 < 2);
  steps3(b, 0, zk + 8.3, k1, 3.2, 1, 6); steps3(b, 0, zk - 8.3, k1, 3.2, -1, 4);
  // Lecture hall, two rooms behind.
  const zl = -58, l1 = hi(-19, 19, zl - 7, zl + 7) + .35; base(b, -19, 19, zl - 7, zl + 7, l1, { h: .8, unit: 1.6 }); coll.push([-19, 19, zl - 7, zl + 7, l1]);
  for (let i = 0; i < 9; i++) for (const z of [-5, 0, 5]) if (z || i === 4 || i % 4 === 0) footing(b, -16.4 + i * 4.1, zl + z, l1 - .14, .55, (i + (z > 0)) % 3 === 0);
  for (const x of [-9, 9]) steps3(b, x, zl + 7, l1, 2.6, 1, 6);
  // Galleries: 19 m from the pagoda base to the inner edge, stepping up the slope.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z1 = 9 - i * 10, z0 = z1 - 9.92, a = s > 0 ? 26 : -31.4, c = a + 5.4, y = hi(a, c, z0, z1) + .22; base(b, a, c, z0, z1, y, { h: .5, cap: .45, unit: 2.4, worn: .25 }); for (const x of [a + 1.1, c - 1.1]) for (const z of [z0 + 2, z0 + 5, z0 + 8]) footing(b, x, z, y - .14, .36, false); coll.push([a, c, z0, z1, y]); }
  // Stone embankment 18 m in front of the pagoda, with the causeway to the river that makes it a T.
  const wall = (x0, z0, x1, z1, y, h, t = .9) => { const L = hypot(x1 - x0, z1 - z0), w = at(b, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), y); addBox(w, -L / 2, L / 2, -h - 1.5, -.12, -t / 2 + .08, t / 2 - .08, '#6f6859');
    for (let r = 0; r < 3; r++) { const m = round(L / (1.15 + r * .1)), q = L / m, hh = h / 3; for (let i = 0; i < m; i++) { const j = (b.rng() - .5) * .1, u = -L / 2 + i * q; addBox(w, u + .03, u + q - .03, -(r + 1) * hh + .03 + (r === 2 ? -.6 : 0), -r * hh - (r ? .02 : b.rng() * .14), -t / 2 + .02 + j, t / 2 - .02 + j, STONES[floor5(b)]); } } };
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (5.6 + i * 8.6), c = s * (5.6 + (i + 1) * 8.6), y = max(g(a, 25), g(c, 25)) + .55; wall(min(a, c), 25, max(a, c), 25, y, 1.2); coll.push([min(a, c), max(a, c), 24.5, 25.5, y]); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const z0 = 25 + i * 11, z1 = z0 + 11, y = max(g(s * 5.6, z0), g(s * 5.6, z1)) + .42; wall(s * 5.6, z0, s * 5.6, z1, y, 1.05, .8); coll.push([s * 5.6 - .4, s * 5.6 + .4, z0, z1, y]); }
  for (let i = 0; i < 7; i++) { const z = 46.5 - i * 3.3, y = max(g(-5, z - 1.6), g(5, z - 1.6), g(-5, z + 1.6), g(5, z + 1.6)) + .1; addBox(b, -5.2, 5.2, y - 3, y, z - 1.65, z + 1.65, mix('#b7a37c', '#a8946f', b.rng())); }
  // Paving stones from the pagoda to the main hall, visitor boards, pines at the foot of the hill.
  for (let i = 0; i < 9; i++) { const z = -9.5 - i * .95; addBox(b, -.3 + (i % 2) * .08, .3 + (i % 2) * .08, g(0, z) - 1, g(0, z) + .08, z - .2, z + .2, STONES[i % 5]); }
  board(b, 14, 21, g(14, 21), 3.2, 2.3, '부여 왕흥사지', 0, .38); board(b, 10.2, 4, g(10.2, 4), 1.7, 1.7, '목탑지'); board(b, 14.6, zk + 9, g(14.6, zk + 9), 1.7, 1.7, '금당지'); board(b, 22, zl + 8, g(22, zl + 8), 1.7, 1.7, '강당지');
  for (const [x, z, h, sd] of [[-36, -52, 9, 1], [-37, -31, 8, 4], [-36, -8, 9.5, 7]]) addKoreanPine(b, { x, z, y: g(x, z) - .2, height: h, seed: sd });
  await finishSite(b, { id: 'ruin-buyeo-wangheungsaji', name: '부여 왕흥사지 유적', en: 'Wangheungsa Temple Site, Buyeo', gu: '충남 부여군', enGu: 'Buyeo, Chungnam', lat, lon, ry: 0, town: false, near: 1500, clear: 2, footprint: [[-38, 26], [-6.5, 26], [-6.5, 48.5], [6.5, 48.5], [6.5, 26], [32, 26], [32, -52], [20, -52], [20, -66], [-20, -66], [-38, -54]], coll,
    notes: 'Baekje royal temple of 577 known from excavation. Documented: pagoda, main hall and lecture hall in one north to south line, pagoda base 14 x 14 m with a double platform, main hall base 22.7 x 16.6 m, T shaped stone embankment in front (https://encykorea.aks.ac.kr/Article/E0039190); embankment 18 m south of the pagoda, upper platform 12.2 m, galleries 19 m from the pagoda, steps 2 m wide, central foundation stone 100 x 110 cm (https://koreascience.kr/article/JAKO201020733088277.pdf), reliquary slot 16 x 12 cm and entry ramp from the east (https://koreascience.kr/article/JAKO200865251814166.pdf). The model shows these remains open at ground level; on site the central stone lies buried and what is open to visitors may differ. Estimates: distances from the pagoda to the two halls, size of the lecture hall, width and length of the galleries and causeway, column positions, height and stones of the bases, boards, pines, exact axis.' });
};

// ---- Chungju Hyanggyo: lecture hall below, shrine hall on the upper terrace ----------------------------------------------
sites['hyanggyo-chungju'] = async () => {
  const b = createHeritageBuilder({ seed: 1398, emissive: [.8, .55, .25] }), UP = 2.05, LOW = -1.0; // two levels, twelve steps apart
  const fence = (x0, z0, x1, z1, y, h = 1.7) => { const L = hypot(x1 - x0, z1 - z0), w = at(b, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), y);
    addBox(w, -L / 2, L / 2, -4, .7, -.28, .28, '#8c867a'); addBox(w, -L / 2, L / 2, .7, h, -.24, .24, '#cfc5b0'); for (const u of [1.05, 1.4]) addBox(w, -L / 2, L / 2, u, u + .07, -.26, .26, '#9a8d78');
    for (const s of [1, -1]) { const P = [[-s * L / 2, h - .05, s * .55], [s * L / 2, h - .05, s * .55], [s * L / 2, h + .4, 0], [-s * L / 2, h + .4, 0]]; w.pushQuad(WALL, ...P, TILE.pan); for (let i = 0; i < L / 1.1; i++) { const u = s * (-L / 2 + i * 1.1); w.pushQuad(WALL, [u, h - .01, s * .55], [u + s * .32, h - .01, s * .55], [u + s * .32, h + .44, 0], [u, h + .44, 0], TILE.cap); } }
    addBox(w, -L / 2, L / 2, h + .34, h + .52, -.1, .1, TILE.ridge); };
  const pod = (h, hx, hz, y, steps = [0]) => { addBox(h, -hx, hx, -5, y, -hz, hz, '#a59e91'); addBox(h, -hx - .1, hx + .1, y - .16, y + .01, -hz - .1, hz + .1, '#bdb6a8'); for (const x of steps) stairs(h, x - .9, x + .9, hz + .1, 0, y, '#aaa396'); };
  // Upper terrace with a coursed stone face and the twelve steps
  addBox(b, -17.5, 17.5, -5, UP, -31, 4.6, '#978f80'); flat(b, rect(-17.4, 17.4, -30.9, 4.5), UP + .01, '#c3b596');
  { const f = wallFrame([17.5, 4.6], [-17.5, 4.6]), n = 26, w = 35 / n; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const u = (i + (r % 2) * .5) * w; if (u + w > 35.01) continue; pane(b, f, u + .03, u + w - .03, UP - .16 - (r + 1) * .74 + .03, UP - .18 - r * .74, .05 + b.rng() * .04, STONES[floor5(b)]); } rib(b, f, 0, 35, UP - .16, UP, -.5, .16, '#b9b2a3', { ends: false }); }
  stairs(b, -2, 2, 4.75, LOW + .75, UP, '#b0a99b', { n: 12, tread: .34 }); for (const s of [-1, 1]) prism(b, rect(s > 0 ? 2 : -2.35, s > 0 ? 2.35 : -2, 4.7, 8.9), -4, (x, z) => (z < 5 ? UP + .05 : LOW + 1), '#a39c8d');
  for (const s of [-1, 1]) b.pushQuad(WALL, [s > 0 ? 2 : -2.35, LOW + 1, 8.9], [s > 0 ? 2.35 : -2, LOW + 1, 8.9], [s > 0 ? 2.35 : -2, UP + .05, 4.7], [s > 0 ? 2 : -2.35, UP + .05, 4.7], '#bab3a5');
  { const h = at(b, 0, -21.2, .02, UP); // Daeseongjeon, five bays by two, gable roof, mapped roof 16 x 10.5 m
    pod(h, 7.7, 4.5, 1, [-5.2, 0, 5.2]); walls(h, 6.7, 3.4, 1, 4.3, ['ddddd', 'pp', 'ppppp', 'pp'], { r: .24, brackets: .6, slim: true, wide: 1.1, lit: .15, fine: 3 });
    gabled(h, { gx: 7.35, gz: 5.2, y1: 4.8, yR: 8.7, over: .65, end: .55, soffit: 1.7, gable: LIME, pitch: .5 });
    addBox(h, -1.25, 1.25, 4.15, 5.05, 4.42, 4.56, '#23211d', 0, { bottom: true }); letters(h, '대성전', { y: 4.33, z: 4.57, h: .56, hex: '#e8e2d2', depth: .03 }); }
  for (const s of [-1, 1]) { const h = at(b, s * 12.6, -7.6, -s * PI / 2, UP); // side shrines
    pod(h, 4.6, 2.3, .55); walls(h, 4, 1.7, .55, 3, ['ddd', 'p', 'ppp', 'p'], { r: .16, brackets: .25, lite: true, fine: 2, sides: 6, lit: .1 }); gabled(h, { gx: 4.5, gz: 2.8, y1: 3.3, yR: 5.2, over: .4, end: .3, soffit: 1, gable: LIME, pitch: .5, segs: 1 }); }
  { const h = at(b, 0, 20.4, -.03, LOW + .75); // Myeongnyundang, five bays by three, hip and gable roof, mapped roof 13.9 x 9.3 m
    pod(h, 6.2, 3.95, .85, [-2.3, 2.3]); walls(h, 5.35, 3.05, .85, 3.85, ['dooop', 'pwp', 'pwwwp', 'pwp'].map((k, i) => (i ? k : 'doood')), { r: .22, brackets: .4, slim: true, fine: 3, lit: .5, bars: 6 });
    { const f = wallFrame([3.3, 1.2], [-3.3, 1.2]); addBox(h, -3.3, 3.3, .85, 1.25, -2.9, 3, '#8d6a48'); pane(h, f, 0, f.L, 1.25, 3.85, 0, '#b9a585'); for (let i = 0; i < 6; i++) { pane(h, f, i * 1.1 + .1, i * 1.1 + 1, 1.35, 3.3, .02, PAPER, i % 2 ? LIT : WALL); for (const u of [.32, .55, .78]) pane(h, f, i * 1.1 + u - .02, i * 1.1 + u + .02, 1.35, 3.3, .04, '#6b4a36'); } pane(h, f, 0, f.L, 3.3, 3.85, .03, LIME); }
    paljak(h, { ex: 6.95, ez: 4.65, gx: 4.5, y0: 4.2, yR: 7.5, lift: .45, hx: 5.35, hz: 3.05, pitch: .5, segs: 2, end: .5 });
    addBox(h, -1.15, 1.15, 3.55, 4.35, 3.9, 4.02, '#23211d', 0, { bottom: true }); letters(h, '명륜당', { y: 3.7, z: 4.03, h: .5, hex: '#e8e2d2', depth: .03 }); }
  // Dormitories in front of the lecture hall
  for (const s of [-1, 1]) { const h = at(b, s * 12.8, 23.5, -s * PI / 2, LOW + .4); pod(h, 4.2, 2.2, .6); walls(h, 3.6, 1.6, .6, 3, ['dod', 'p', 'pwp', 'p'], { r: .15, red: '#6b4632', brackets: .2, lite: true, fine: 3, sides: 6, lit: .6 }); { const f = wallFrame([1.2, -.2], [-1.2, -.2]); pane(h, f, 0, f.L, .6, 3, 0, LIME); addBox(h, -1.2, 1.2, .6, 1, -.2, 1.5, '#8d6a48'); } gabled(h, { gx: 4, gz: 2.7, y1: 3.2, yR: 5, over: .4, end: .3, soffit: 1, gable: LIME, pitch: .5, segs: 1 }); }
  // Three door gates. The outer one has a raised middle roof.
  const gate = (z, y, w, tall) => { const g = at(b, 0, z, 0, y); pod(g, w + .35, 1.7, .4); const m = w * .36, H = tall ? 4 : 3;
    for (const x of [-w, -m, m, w]) for (const d of [-1.1, 1.1]) lathe(g, x, d, [[.19, .4], [.16, abs(x) < w ? H : 3]], RED, { sides: 7 });
    for (const [x0, x1, t] of [[-w, -m, 3], [-m, m, H], [m, w, 3]]) { const c = (x0 + x1) / 2; addBox(g, x0, x1, t - .35, t, -.12, .12, RED, 0, { bottom: true }); for (const d of [-1.1, 1.1]) addBox(g, x0, x1, t - .28, t + .05, d - .1, d + .1, GREEN, 0, { bottom: true });
      if (t === H && x0 === -m) for (const s of [-1, 1]) { addBox(g, s * (m - .12) - .04, s * (m - .12) + .04, .55, t - .4, -m + .1, -.1, '#7d3527'); for (const v of [1.1, 2.1]) addBox(g, s * (m - .16) - .05, s * (m - .16) + .05, v, v + .1, -m + .15, -.15, '#4a2a20'); } // open leaves of the middle door
      else for (const [u, v] of [[x0 + .18, c - .02], [c + .02, x1 - .18]]) { addBox(g, u, v, .5, t - .4, -.05, .05, '#7d3527', 0, { bottom: true }); for (const q of [1, 2]) addBox(g, u, v, q, q + .1, -.08, .08, '#4a2a20'); } }
    for (const s of [-1, 1]) addBox(g, s * w - .06, s * w + .06, .5, 3, -1, 1, LIME);
    if (tall) { for (const s of [-1, 1]) { const q = at(g, s * (m + (w - m) / 2 + .12), 0); gabled(q, { gx: (w - m) / 2 + .3, gz: 2.1, y1: 3.15, yR: 4.45, over: .2, end: .15, soffit: .95, gable: LIME, pitch: .5, segs: 1 }); addBox(g, s * m - .08, s * m + .08, 3, 4.4, -1, 1, LIME); }
      gabled(g, { gx: m + .5, gz: 2.4, y1: H + .2, yR: H + 1.8, over: .35, end: .45, soffit: 1.2, gable: LIME, pitch: .5, segs: 1 }); }
    else gabled(g, { gx: w + .4, gz: 2.2, y1: 3.15, yR: 4.7, over: .4, end: .35, soffit: 1, gable: LIME, pitch: .5, segs: 1 }); };
  gate(1.9, UP, 3.7, false); gate(33.5, LOW + .1, 4.2, true);
  for (const [x0, z0, x1, z1, y] of [[-17, -30.4, 17, -30.4, UP], [-17, -30.4, -17, 4.2, UP], [17, -30.4, 17, 4.2, UP], [-17, 2, -4, 2, UP], [4, 2, 17, 2, UP], [-17, 4.8, -17, 19, 0], [17, 4.8, 17, 19, 0], [-17, 19, -17, 33.5, -.55], [17, 19, 17, 33.5, -.55], [-17, 33.5, -4.6, 33.5, -.95], [4.6, 33.5, 17, 33.5, -.95]]) fence(x0, z0, x1, z1, y);
  addHongsalmun(b, { cx: 0, cz: 41.3, y: -1.7, width: 3.8, height: 5.4, spikes: 9 });
  addZelkovaTree(b, { x: -13, z: 11.5, y: -.2, scale: .85, seed: 5, detail: 'low' });
  await finishSite(b, { id: 'hyanggyo-chungju', name: '충주향교', en: 'Chungju Hyanggyo Confucian School', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 36.974434, lon: 127.938922, ry: -.06, near: 1500, footprint: rect(-17.6, 17.6, -31.2, 38),
    coll: [[-7.8, 7.8, -25.8, -16.6, 9], [-15, -10.2, -12.3, -2.9, 6], [10.2, 15, -12.3, -2.9, 6], [-6.3, 6.3, 16.4, 24.4, 6], [-15.1, -10.6, 19.2, 27.8, 5], [10.6, 15.1, 19.2, 27.8, 5], [-17.5, -2.3, -31, 4.7, UP], [2.3, 17.5, -31, 4.7, UP], [-17.3, -16.7, -30.4, 33.5, 3.8], [16.7, 17.3, -30.4, 33.5, 3.8], [-17, 17, -30.7, -30.1, 4], [-17, -1.4, 1.6, 2.4, 4], [1.4, 17, 1.6, 2.4, 4], [-17, -1.6, 33.1, 33.9, 3], [1.6, 17, 33.1, 33.9, 3]],
    notes: 'Moved about 800 m to the published address (Gyodong 8-gil 3, coordinates in https://www.ktriptips.com/kor/tourspot/1627220), where two mapped outlines stand behind each other on one axis: 13.9 x 9.3 m taken as the lecture hall and 16 x 10.5 m as the shrine hall. Documented: faces south on two levels, twelve stone steps between them; below the outer gate with a raised middle roof and the lecture hall, five by three bays, hip and gable roof; above the inner gate, the shrine hall, five by two bays, gable roof, and two gabled side shrines; round columns throughout (https://hangyo.com/mobile/article.html?no=64167). East and west dormitories are listed in the first source. Estimates: heights, colours, door patterns, size and place of the gates, side buildings, walls, red spiked gate and tree.' });
};
// ---- Yeonhahyeop bridge, Goesan Lake: 134 m span, one straight and one arched pylon ----------------------------------------
sites['sky-goesan-yeonhahyeop-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 2016, matteOpts: { rough: .5, metal: .1 }, emissive: [.9, .75, .5] }), lat = 36.739676, lon = 127.837299, ry = -.96, G = slopeOf(lat, lon, ry, false), g = (x, z = 0) => G([[x, z]])[0];
  const S = 67, E = 83.5, H = 13.6, white = '#d3d6d4', steel = '#7d8487', conc = '#9d9a91', wood = '#8a6a4a', cable = '#c4c8c9', hw = 1.05;
  const yE = g(E) + .15, yS = yE + .5, yW = g(-S) + .15, yF = g(-E) + .15;
  const deckY = x => (x > S ? yE + (yS - yE) * (E - x) / (E - S) : x < -S ? yW + (yF - yW) * (-S - x) / (E - S) : (yW + (yS - yW) * (x + S) / (2 * S)) + 1.5 * (1 - (x / S) ** 2));
  const top = s => (s > 0 ? yS : yW) + H, cz = 1.75, cy = x => { const t = (x + S) / (2 * S), ends = top(-1) - .5 + (top(1) - top(-1)) * t; return ends - (ends - deckY(x) - 1.55) * (1 - (x / S) ** 2); };
  // Walkway: plank edges, open steel grating down the middle, side beams, posts, rails and mesh wires.
  const n = 52, X = i => -S + 2 * S * i / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), ya = deckY(a), yc = deckY(c), q = (z0, z1, d, hex) => b.pushQuad(WALL, [a, ya + d, z1], [c, yc + d, z1], [c, yc + d, z0], [a, ya + d, z0], hex);
    q(-hw, -.38, 0, i % 2 ? wood : '#7f6143'); q(.38, hw, 0, i % 2 ? '#7f6143' : wood); q(-.38, .38, -.01, '#5a6063');
    for (let k = 1; k < 5; k++) { const x = a + (c - a) * k / 5, y = ya + (yc - ya) * k / 5; b.pushQuad(WALL, [x - .035, y + .012, .38], [x + .035, y + .012, .38], [x + .035, y + .012, -.38], [x - .035, y + .012, -.38], '#a7adae'); }
    b.pushQuad(WALL, [a, ya - .16, -hw], [c, yc - .16, -hw], [c, yc - .16, hw], [a, ya - .16, hw], '#6b7174');
    addBox(b, a - .07, a + .07, ya - .34, ya - .1, -cz, cz, steel, 0, { bottom: true });
    for (const s of [-1, 1]) {
      const z = s * hw, w = [[a, ya - .32, z], [c, yc - .32, z], [c, yc + .07, z], [a, ya + .07, z]]; b.pushQuad(WALL, ...(s > 0 ? w : w.reverse()), steel); const v = [[a, ya, z - s * .06], [a, ya + .07, z - s * .06], [c, yc + .07, z - s * .06], [c, yc, z - s * .06]]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), steel);
      for (const [h, r] of [[1.2, .042], [.9, .014], [.6, .014], [.3, .014]]) addStrut(b, [a, ya + h, z], [c, yc + h, z], r, white); addStrut(b, [a, ya, z], [a, ya + 1.2, z], .035, white);
      if (i) addStrut(b, [a, ya - .2, s * cz], [a, cy(a), s * cz], .024, cable);
    }
  }
  for (const s of [-1, 1]) { tube(b, Array.from({ length: 41 }, (_, i) => { const x = -S + 2 * S * i / 40; return [x, cy(x), s * cz]; }), .1, cable, { sides: 6 }); // main cables, wind cables below
    tube(b, Array.from({ length: 25 }, (_, i) => { const x = -S + 3 + 2 * (S - 3) * i / 24, k = 1 - (x / S) ** 2; return [x, deckY(x) - 1.1 + .5 * k - .9 * (1 - k), s * (cz + 3.4 * (1 - k))]; }), .045, cable, { sides: 5 });
    for (let i = 4; i < n; i += 4) { const x = X(i), k = 1 - (x / S) ** 2; addStrut(b, [x, deckY(x) - .25, s * cz], [x, deckY(x) - 1.1 + .5 * k - .9 * (1 - k), s * (cz + 3.4 * (1 - k))], .02, cable); } }
  // Straight pylon on the Sanmagi side: two upright legs, two cross beams
  const yb = g(-S) - 5; for (const s of [-1, 1]) { addBox(b, -S - .42, -S + .42, yW - .6, top(-1), s * 2.35 - .36, s * 2.35 + .36, white); addBox(b, -S - 1.2, -S + 1.2, yb, yW - .6, s * 2.5 - 1.1, s * 2.5 + 1.1, conc); addBox(b, -S - .5, -S + .5, top(-1), top(-1) + .18, s * 2.35 - .44, s * 2.35 + .44, steel); }
  for (const [y, h] of [[H - 1.4, .8], [H * .52, .55]]) addBox(b, -S - .34, -S + .34, yW + y, yW + y + h, -2.05, 2.05, white, 0, { bottom: true }); addBox(b, -S - .5, -S + .5, yW - .75, yW - .35, -2.2, 2.2, conc, 0, { bottom: true });
  // Arched pylon on the road side: a parabola of square section over the walkway
  { const N = 26, w = 4.3, P = t => { const u = -1 + 2 * t; return [u * w * (1 - .12 * u * u) / .88, yS - .9 + (H + 1.6) * (1 - Math.abs(u) ** 2.5)]; }, R = [];
    for (let i = 0; i <= N; i++) { const t = i / N, p = P(t), a = P(max(0, t - .01)), c = P(min(1, t + .01)), L = hypot(c[0] - a[0], c[1] - a[1]), m = [-(c[1] - a[1]) / L, (c[0] - a[0]) / L], e = .5; R.push([[S - .45, p[1] + m[1] * e, p[0] + m[0] * e], [S + .45, p[1] + m[1] * e, p[0] + m[0] * e], [S + .45, p[1] - m[1] * e, p[0] - m[0] * e], [S - .45, p[1] - m[1] * e, p[0] - m[0] * e]]); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.pushQuad(WALL, R[i][k], R[i + 1][k], R[i + 1][j], R[i][j], k % 2 ? '#c5c9c8' : white); }
    for (const s of [-1, 1]) prism(b, rect(S - 1.4, S + 1.4, s * w - 1.2, s * w + 1.2), g(S) - 6, yS - .8, conc); addBox(b, S - .3, S + .3, yS + H - 2.2, yS + H - 1.7, -2.45, 2.45, white, 0, { bottom: true }); addBox(b, S - .5, S + .5, yS - .75, yS - .35, -4, 4, conc, 0, { bottom: true });
    for (const s of [-1, 1]) addStrut(b, [S, yS + H - 1.9, s * cz], [S, top(1) - .5, s * cz], .13, steel); }
  // Backstays and anchor blocks
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = s * (E - 2.2), z = e * 3.2, y = g(x, z); addStrut(b, [s * S, top(s) - .5, e * cz], [x, y + .9, z], .1, cable); prism(b, rect(x - 1.5, x + 1.5, z - .9, z + .9), y - 4, y + 1, conc); }
  // Timber decks at both ends: level with benches and name on the road side, steps up the bank on the other
  prism(b, rect(S - .5, E, -2.2, 2.2), g(S) - 5, (x, z) => deckY(max(S, x)) - .05, conc); b.pushQuad(WALL, [S - .5, deckY(S), 2.25], [E, yE, 2.25], [E, yE, -2.25], [S - .5, deckY(S), -2.25], '#94724f');
  for (const s of [-1, 1]) { for (let i = 0; i <= 7; i++) { const x = S + 1 + i * 2, y = deckY(x); addBox(b, x - .05, x + .05, y - .1, y + 1.15, s * 2.15 - .05, s * 2.15 + .05, '#6f5238'); if (i < 7) for (const h of [.35, .72, 1.12]) addStrut(b, [x, y + h, s * 2.15], [x + 2, deckY(x + 2) + h, s * 2.15], .04, '#82623f'); } addBox(b, S + 6, S + 8, deckY(S + 7) + .4, deckY(S + 7) + .5, s * 1.75 - .2, s * 1.75 + .2, '#a07a52', 0, { bottom: true }); for (const x of [6.2, 7.8]) addBox(b, S + x - .05, S + x + .05, deckY(S + 7) - .1, deckY(S + 7) + .4, s * 1.75 - .15, s * 1.75 + .15, steel); }
  addBox(b, S + .5, S + .75, yS + 4.6, yS + 5.8, -2.9, 2.9, '#5e4632', 0, { bottom: true }); letters(b, '연하협구름다리', { x: S + .75, y: yS + 4.85, z: 0, h: .62, dir: [0, -1], hex: '#f1e9d2', bucket: LIT, depth: .06 });
  for (const s of [-1, 1]) addStrut(b, [S + .6, yS + 5.7, s * 2.6], [S, yS + 9.4, s * 3.35], .05, steel);
  { const m = max(6, round((yF - yW) / .17)), r = (E - S) / m; for (let i = 0; i < m; i++) { const x1 = -S - i * r, y = yW + (yF - yW) * (i + 1) / m; addBox(b, x1 - r, x1, y - 5, y, -1.3, 1.3, i % 2 ? '#94724f' : '#8a6a49'); }
    addBox(b, -S, -S + .7, yW - 1, yW, -1.3, 1.3, wood); for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) { const x = -S - i * (E - S) / 8, y = deckY(x), q = deckY(x - (E - S) / 8); addBox(b, x - .05, x + .05, y - .6, y + 1.15, s * 1.35 - .05, s * 1.35 + .05, '#6f5238'); if (i < 8) for (const h of [.5, 1.12]) addStrut(b, [x, y + h, s * 1.35], [x - (E - S) / 8, q + h, s * 1.35], .04, '#82623f'); } }
  const PY = [[-S - 1.2, -S + 1.2, 1.5, 3.6, yW + H], [-S - 1.2, -S + 1.2, -3.6, -1.5, yW + H], [S - 1.4, S + 1.4, 3.1, 5.5, yS + 8], [S - 1.4, S + 1.4, -5.5, -3.1, yS + 8]];
  await finishSite(b, { id: 'sky-goesan-yeonhahyeop-bridge', lines: true, name: '괴산 산막이 연하협구름다리', en: 'Yeonhahyeop Suspension Footbridge, Goesan Lake', gu: '충북 괴산군', enGu: 'Goesan, Chungbuk', lat, lon, ry, town: false, near: 2200, night: .8, clear: 2, footprint: rect(-84, 84, -5.6, 5.6), coll: PY,
    notes: 'Moved about 2.5 km from the old rough point on a mountainside to the published position 36.739049,127.837831 (https://info.koreacharts.com/tour/en/4198415/contents.html), beside the lake road and taken as the road side end. Documented: suspension footbridge between the Sanmagi trail and Chungcheongdo Yangban-gil, 167 m long, 134 m span, 2.1 m wide, opened in 2016, an upright and an arched pylon facing each other (https://www.telltrip.com/domestic-travel/goesan-yeonhahyup-suspension-bridge-lake-walk/), steel grating in part of the floor (https://www.telltrip.com/domestic-travel/goesan-yeonhyeop-gureumdari-bridge-sanmagi-yetgil/, which calls it a bridge without pylons). The first source is followed for the pylons. Estimates: heading (the shortest crossing of the mapped lake that fits the span), which side has which pylon, pylon size and shape in detail, colours, cables, railings, end decks, benches and the name board. No imagery.' });
};


for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
