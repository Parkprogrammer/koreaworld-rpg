// West Chungnam (Naepo): Sudeoksa main hall, Haemi fortress gate, provincial office, Yedang bridge and others.
// Outlines and headings come from the mapped buildings, forms from public descriptions listed in the notes.
// Run: node scripts/regional-landmarks/chungcheong/naepo.mjs [id ...]
import { createHeritageBuilder, addBox, addStrut, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { abs, min, max, hypot, PI, cos, sin, round, ceil, floor, sqrt } = Math;
const group = 'naepo';

// ---- tiled roofs ----------------------------------------------------------------------------------------------------
// Korean tile roof, ridge along x. hx, hz half size at the eaves, rx half length of the ridge: rx = hx gives an open gable
// roof, smaller a hip-and-gable roof whose hips run at 45 degrees. ey, ry eave and ridge height, L corner lift.
function giwa(b, { cx = 0, cz = 0, hx, hz, rx = hx, ey, ry, L = .35, over = 2, pitch = .34, tile = '#4a4e52', tile2 = '#5b6064', wood = '#6d4a33', gable = '#b99a5a', rafter = .5, curve = 1.22, seg = 6, skirt = 0 }) { // skirt: only the lowest metres of the slope, a roof that runs round a taller core
  if (skirt) rx = hx - skirt;
  const D = hx - rx, H = d => (ry - ey) * (d / hz) ** curve;
  const lift = (e, d) => L * max(0, 1 - e / (hx * .62)) ** 2 * max(0, 1 - d / hz);
  const yF = (x, d) => ey + H(d) + lift(max(0, hx - abs(x) - (D ? d : 0)), d), yS = (z, d) => ey + H(d) + lift(max(0, hz - abs(z) - d), d);
  const F = (x, d, s) => [cx + x * s, yF(x, d), cz + s * (hz - d)], S = (z, d, s) => [cx + s * (hx - d), yS(z, d), cz - z * s];
  const T = .2, w = d => max(rx, hx - d);
  const rows = (n, d1, d0 = 0) => [d0, d1, n];
  const slope = (f, wd, [d0, d1, n]) => sheet(b, (u, v) => { const d = d1 + (d0 - d1) * v; return f((u * 2 - 1) * wd(d), d); }, 10, n, tile, { thick: T, underHex: wood });
  const cover = (f, a, dm) => { // one line of round cover tiles from the eave up
    const n = max(1, round(seg * dm / hz)), r = .085, h = .1;
    let p = null;
    for (let i = 0; i <= n; i++) {
      const d = dm * i / n, q = [f(a - r, d), f(a, d), f(a + r, d)]; q[1][1] += h; q[0][1] -= .01; q[2][1] -= .01;
      if (p) { b.pushQuad(WALL, p[0], p[1], q[1], q[0], tile2); b.pushQuad(WALL, p[1], p[2], q[2], q[1], tile2); }
      else b.pushQuad(WALL, [q[0][0], q[0][1] - .12, q[0][2]], [q[2][0], q[2][1] - .12, q[2][2]], q[2], q[1], '#7b7f80') && b.pushTri(WALL, [q[0][0], q[0][1] - .12, q[0][2]], q[1], q[0], '#7b7f80');
      p = q;
    }
  };
  for (const s of [-1, 1]) {
    const f = (x, d) => F(x, d, s), g = (z, d) => S(z, d, s);
    if (D) { slope(f, w, rows(3, D)); if (!skirt) slope(f, w, rows(5, hz, D)); slope(g, d => hz - d, rows(3, D)); } else slope(f, w, rows(seg, hz));
    const n = floor(hx * 2 / pitch);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * pitch, a = abs(x); if (a < hx - .15) cover(f, x, a > rx ? hx - a : skirt || hz); }
    if (D) { const m = floor(hz * 2 / pitch); for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * pitch, a = abs(z); if (a < hz - .15) cover(g, z, min(D, hz - a)); } }
    // rafters under the eaves, two rows as in a double eave
    const raf = (q, a, o) => {
      const p0 = q(a, .12), p1 = q(a, o); p0[1] -= T + .1; p1[1] -= T + .1; addStrut(b, p0, p1, .075, '#7d583c');
    };
    const k = floor(hx * 2 / rafter); for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * rafter; raf(f, x, D ? min(over, max(.4, hx - abs(x))) : over); }
    if (D) { const j = floor(hz * 2 / rafter); for (let i = 0; i < j; i++) { const z = (i - (j - 1) / 2) * rafter; raf(g, z, min(over, max(.4, hz - abs(z)))); } }
  }
  const crest = (pts, h, t, hex = '#3f4346', low = .05) => { for (let i = 0; i + 1 < pts.length; i++) { // standing ridge of stacked tiles
    const [p, q] = [pts[i], pts[i + 1]], l = hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * t, nz = (q[0] - p[0]) / l * t;
    const c = (o, s, y) => [o[0] + nx * s, o[1] + y, o[2] + nz * s];
    b.pushQuad(WALL, c(p, 1, -low), c(q, 1, -low), c(q, 1, h), c(p, 1, h), hex); b.pushQuad(WALL, c(q, -1, -low), c(p, -1, -low), c(p, -1, h), c(q, -1, h), hex);
    b.pushQuad(WALL, c(p, 1.25, h), c(q, 1.25, h), c(q, 0, h + .12), c(p, 0, h + .12), tile2); b.pushQuad(WALL, c(q, -1.25, h), c(p, -1.25, h), c(p, 0, h + .12), c(q, 0, h + .12), tile2);
    if (!i || i + 2 === pts.length) { const o = i ? q : p, e = i ? [1, -1] : [-1, 1]; b.pushQuad(WALL, c(o, e[0], -low), c(o, e[1], -low), c(o, e[1], h), c(o, e[0], h), '#74787a'); if (pts.length === 2) b.pushQuad(WALL, c(q, 1, -low), c(q, -1, -low), c(q, -1, h), c(q, 1, h), '#74787a'); }
  } };
  const top = Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * (rx - .05); return [cx + x, ry + L * .5 * (x / rx) ** 2, cz]; });
  if (!skirt) crest(top, .5, .16, '#3f4346', .1 + L * .5);
  if (!skirt) for (const s of [-1, 1]) { b.pushTri(WALL, [cx + s * rx, ry, cz - .2], [cx + s * rx, ry, cz + .2], [cx + s * rx, ry + .9, cz], '#4a4e52'); addBox(b, cx + s * rx - .18, cx + s * rx + .18, ry + L * .4, ry + L * .5 + .95, cz - .14, cz + .14, '#4a4e52'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const e = D || .0, path = Array.from({ length: 5 }, (_, i) => { const d = hz - (hz - e) * (i / 4) - (D ? 0 : i / 4 * .15); return [cx + sx * (rx - .22), yF(rx - .22, max(d, 0)), cz + sz * (hz - max(d, 0))]; });
    if (!skirt) crest(path, .3, .13);
    if (D) crest(Array.from({ length: 4 }, (_, i) => { const d = D * (1 - i / 3) + .1 * i / 3; return [cx + sx * (hx - d), yF(hx - d, d), cz + sz * (hz - d)]; }), .28, .13);
    // barge boards on the gable
    if (!skirt) for (let i = 0; i < 6; i++) { const [d0, d1] = [D + (hz - D) * i / 6, D + (hz - D) * (i + 1) / 6], x = cx + sx * (rx + .03), p = d => [x, yF(rx, d) - .02, cz + sz * (hz - d)], [P, Q] = [p(d0), p(d1)], W = .42;
      const q = [[P[0], P[1] - W, P[2]], [Q[0], Q[1] - W, Q[2]], Q, P]; b.pushQuad(WALL, ...(sx * sz > 0 ? q : q.reverse()), wood); const i4 = q.map(v => [v[0] - sx * .06, v[1], v[2]]).reverse(); b.pushQuad(WALL, ...i4, wood); }
  }
  if (D && !skirt) for (const s of [-1, 1]) { // closed gable of a hip-and-gable roof
    const x = cx + s * (rx - .35), P = []; for (let i = -5; i <= 5; i++) { const z = i / 5 * (hz - D); P.push([x, yF(rx, hz - abs(z)) - .1, cz + z]); }
    const y0 = yF(rx, D) - .3; for (let i = 0; i < 10; i++) { const [p, q] = [P[i], P[i + 1]], v = [[x, y0, q[2]], [x, y0, p[2]], p, q]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), gable); }
  }
  return { yF, yS };
}
// Beam drawn on a wall frame between two points [u, y].
function bar(b, f, p, q, w, d, hex, d0 = 0) {
  const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
  const c = [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]], A = c.map(([u, y]) => f.at(u, y, d)), B = c.map(([u, y]) => f.at(u, y, d0));
  b.pushQuad(WALL, A[1], A[0], A[3], A[2], hex);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, A[i], A[j], B[j], B[i], hex); }
}
const arc = (b, f, pts, w, d, hex) => { for (let i = 0; i + 1 < pts.length; i++) bar(b, f, pts[i], pts[i + 1], w, d, hex); };
// Lattice door or window: paper that glows at night behind wooden bars. kind 'x' diagonal, '+' upright grid.
function lattice(b, f, u0, u1, y0, y1, { kind = '+', step = .3, leaves = 1, hex = '#6b4a33', paper = '#cfc09b', board = 0, d = .06 } = {}) {
  const W = (u1 - u0) / leaves;
  for (let k = 0; k < leaves; k++) {
    const a = u0 + k * W, c = a + W, yb = y0 + board;
    pane(b, f, a, c, yb, y1, d, paper, LIT); if (board) pane(b, f, a, c, y0, yb, d + .03, hex);
    for (const [p, q] of [[a, a + .09], [c - .09, c]]) rib(b, f, p, q, y0, y1, d, d + .07, hex);
    for (const y of [yb, y1 - .09]) rib(b, f, a, c, y, y + .09, d, d + .07, hex, { ends: false });
    const w = .022, D = d + .035;
    if (kind === '+') { for (let u = a + step; u < c - .1; u += step) pane(b, f, u - w, u + w, yb, y1, D, hex); for (let y = yb + step; y < y1 - .1; y += step) pane(b, f, a, c, y - w, y + w, D, hex); }
    else for (const s of [1, -1]) { const h = y1 - yb, S = step * 1.41;
      for (let o = -h + S / 2; o < W; o += S) { const t0 = max(0, o), t1 = min(W, o + h); if (t1 - t0 < .1) continue; const X = t => (s > 0 ? a + t : c - t), p = [X(t0), yb + t0 - o], q = [X(t1), yb + t1 - o];
        const A = f.at(p[0], p[1] - w * 1.4, D), B = f.at(q[0], q[1] - w * 1.4, D), C = f.at(q[0], q[1] + w * 1.4, D), E = f.at(p[0], p[1] + w * 1.4, D); b.pushQuad(WALL, ...(s > 0 ? [B, A, E, C] : [A, B, C, E]), hex); } }
  }
}
// Round wooden column with a slight belly on a stone.
const column = (b, x, z, y0, y1, r, hex, stone = '#a9a498') => { lathe(b, x, z, [[r * 1.7, y0 - .1], [r * 1.6, y0 + .12]], stone, { sides: 10 }); flat(b, ellipse(x, z, r * 1.6, r * 1.6, 10), y0 + .12, stone); lathe(b, x, z, [[r * .95, y0 + .12], [r * 1.08, y0 + (y1 - y0) * .35], [r * .84, y1]], hex, { sides: 10 }); };
// Masonry base of long dressed stones, courses drawn with small changes of colour and a lip on top.
function gidan(b, hx, hz, y1, { cz = 0, depth = -4, hex = ['#a8a294', '#b3ad9f', '#9f998c', '#aea899'], course = .36, len = 2.2 } = {}) {
  prism(b, rect(-hx + .06, hx - .06, cz - hz + .06, cz + hz - .06), depth, y1 - .22, '#837d71', { top: false });
  const Q = outward(rect(-hx, hx, cz - hz, cz + hz));
  Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % 4]); let k = 0; for (let y = y1 - .22; y > -1.6; y -= course, k++) for (let u = 0; u < f.L - .01;) { const v = min(f.L, u + len * (k % 2 && !u ? .5 : 1) * (.8 + b.rng() * .4)); pane(b, f, u + .012, v - .012, y - course + .025, y, 0, hex[floor(b.rng() * 4)]); u = v; } });
  prism(b, rect(-hx - .1, hx + .1, cz - hz - .1, cz + hz + .1), y1 - .22, y1, '#bdb7a9', { bottom: true });
}
// Hand drawn strokes for the board over a gate, one glyph in a 0..1 box.
const HAN = {
  '大': 'M0,.62 1,.62|.5,1 .48,.55 .3,.2 0,0|.52,.55 .75,.2 1,0', '門': 'M.05,0 .05,1 .42,1 .42,.6 .05,.6|.05,.8 .42,.8|.58,1 .95,1 .95,.02 .85,.05|.58,1 .58,.6 .95,.6|.58,.8 .95,.8',
  '南': 'M.1,.85 .9,.85|.5,1 .5,.68|.06,0 .06,.68 .94,.68 .94,0 .85,.04|.35,.62 .4,.5|.65,.62 .6,.5|.25,.46 .75,.46|.2,.28 .8,.28|.5,.46 .5,.02',
  '鎭': 'M.22,1 0,.72|.22,1 .45,.74|.1,.66 .36,.66|.05,.46 .4,.46|.23,.66 .23,.06|.08,.34 .13,.16|.38,.34 .32,.16|0,.06 .45,.08|.72,1 .55,.86|.7,.92 .95,.92|.6,.8 .6,.36|.92,.8 .92,.36|.6,.8 .92,.8|.6,.65 .92,.65|.6,.5 .92,.5|.52,.34 1,.34|.52,.18 1,.18|.68,.12 .55,0|.84,.12 .98,0',
  '雄': 'M0,.78 .46,.78|.2,1 .16,.5 0,.1|.24,.56 .1,.2 .4,.2|.32,.34 .44,.1|.62,1 .5,.66|.6,.8 .6,0|.6,.8 1,.8|.62,.55 .96,.55|.62,.3 .96,.3|.6,.04 1,.04|.78,1 .78,.04',
  '殿': 'M.08,.95 .48,.95 .48,.75 .08,.75|.08,.95 .08,.4 0,.05|.14,.55 .5,.55|.24,.66 .24,.36|.38,.66 .38,.36|.1,.36 .54,.36|.24,.28 .14,.08|.4,.28 .5,.08|.64,.95 .62,.6|.64,.95 .86,.95 .86,.62 1,.62|.6,.45 .92,.45 .6,.05|.62,.4 1,.05',
  '忠': 'M.15,.9 .85,.9 .85,.6 .15,.6 .15,.9|.5,1 .5,.4|.05,.3 .02,.08|.25,.34 .28,.05 .75,.05 .78,.18|.5,.36 .56,.2|.85,.32 .98,.12',
  '義': 'M.32,1 .38,.88|.68,1 .62,.88|.1,.86 .9,.86|.18,.73 .82,.73|.5,.86 .5,.58|.02,.6 .98,.6|.3,.54 .1,.42|0,.36 1,.36|.28,.5 .28,.04 .18,.08|.05,.16 .45,.24|.6,.54 .7,.2 .98,.02|.92,.26 .5,.02|.8,.5 .9,.42', '祠': 'M.2,1 .26,.86|.04,.76 .4,.76 .04,.34|.24,.55 .24,0|.3,.48 .42,.36|.5,.92 .95,.92 .95,.02 .84,.06|.52,.7 .82,.7|.56,.52 .8,.52 .8,.24 .56,.24 .56,.52',
};
function plaque(b, text, x, y, z, h, { bg = '#2e2b28', ink = '#d8d2c0', rtl = true } = {}) {
  const n = text.length, w = n * h * 1.12 + h * .5, H = h * 1.5;
  addBox(b, x - w / 2, x + w / 2, y - H / 2, y + H / 2, z - .1, z, bg, 0, { bottom: true });
  for (const [a, c, d, e] of [[-w / 2 - .06, w / 2 + .06, H / 2, H / 2 + .08], [-w / 2 - .06, w / 2 + .06, -H / 2 - .08, -H / 2], [-w / 2 - .06, -w / 2, -H / 2, H / 2], [w / 2, w / 2 + .06, -H / 2, H / 2]]) addBox(b, x + a, x + c, y + d, y + e, z - .1, z + .05, '#7b3a2c', 0, { bottom: true });
  [...text].forEach((c, i) => { const k = rtl ? n - 1 - i : i, x0 = x + (k - (n - 1) / 2) * h * 1.12 - h / 2, y0 = y - h / 2;
    for (const l of HAN[c].slice(1).split('|')) { const p = l.split(' ').map(q => q.split(',').map(Number)); for (let j = 0; j + 1 < p.length; j++) { const [A, B] = [p[j], p[j + 1]], L = hypot(B[0] - A[0], B[1] - A[1]) || 1, t = .045 * h, ex = (B[0] - A[0]) / L * t, ey = (B[1] - A[1]) / L * t, P = (q, a, d) => [x0 + q[0] * h + a * ex - d * ey, y0 + q[1] * h + a * ey + d * ex, z + .02]; b.pushQuad(WALL, P(A, -1, -1), P(B, 1, -1), P(B, 1, 1), P(A, -1, 1), ink); } } });
}
// Stair flight that keeps going under the ground on a slope.
const steps = (b, x0, x1, z, y1, y0, hex, tread = .3) => { const n = max(2, ceil((y1 - y0) / .2)); stairs(b, x0, x1, z, y1 - n * .2, y1, hex, { n, tread }); };

// ---- Sudeoksa main hall ---------------------------------------------------------------------------------------------
sites['yesan-sudeoksa-daeungjeon'] = async () => {
  const b = createHeritageBuilder({ seed: 1308, emissive: [.62, .45, .2] });
  const wood = '#8a6a52', dark = '#6d5140', ochre = '#d2b06c', F = 1.7, X = 7.05, Z = 5.35, col = 3.75, C = F + col;
  gidan(b, 8.7, 7, F);
  for (const s of [-1, 1]) { steps(b, s * 5.2 - 1, s * 5.2 + 1, 7.1, F, -2.6, '#b5afa1'); for (const o of [-1.15, 1.15]) { const x = s * 5.2 + o; b.pushQuad(WALL, [x - .15, F + .1, 7.1], [x - .15, -2.6, 13.5], [x + .15, -2.6, 13.5], [x + .15, F + .1, 7.1], '#c0baab'); for (const e of [-1, 1]) { const q = [[x + e * .15, -4, 7.1], [x + e * .15, -4, 13.5], [x + e * .15, -2.6, 13.5], [x + e * .15, F + .1, 7.1]]; b.pushQuad(WALL, ...(e < 0 ? q : q.reverse()), '#aaa496'); } } }
  const R = giwa(b, { hx: 8.95, hz: 7.72, ey: C + 1.05, ry: C + 5.55, L: .22, over: 2.3, wood: '#6a4733', pitch: .335 });
  const roofAt = z => R.yF(X, 7.72 - abs(z)) - .3;
  // purlins run through both gables, their ends show under the wide roof edge
  for (const z of [0, 1.35, 2.7, 4.05, 5.35, 6.5]) for (const s of z ? [-1, 1] : [1]) { const y = roofAt(z) - .16; tube(b, [[-8.8, y, z * s], [8.8, y, z * s]], .16, wood, { sides: 6 }); addBox(b, -8.7, 8.7, y - .36, y - .15, z * s - .06, z * s + .06, dark, 0, { bottom: true }); for (const e of [-1, 1]) addBox(b, e * 8.7, e * 8.84, y - .13, y + .13, z * s - .13, z * s + .13, '#a08a63'); }
  // long walls: front three bays with three lattice leaves each, back with a board door and two windows
  prism(b, rect(-X + .05, X - .05, -Z + .05, Z - .05), F - .3, C + .8, ochre, { top: false });
  const front = wallFrame([X, Z], [-X, Z]), back = wallFrame([-X, -Z], [X, -Z]);
  const xs = [-X, -2.4, 2.4, X], long = [[front, 1], [back, -1]];
  for (const [f, s] of long) {
    const U = x => (s > 0 ? X - x : x + X);
    for (const x of xs) column(b, x, Z * s, F, C, .3, wood);
    rib(b, f, 0, f.L, C - .42, C - .08, -.05, .14, wood); rib(b, f, 0, f.L, F, F + .28, -.05, .16, dark);
    for (let i = 0; i < 3; i++) {
      const [a, c] = [U(xs[i]), U(xs[i + 1])].sort((p, q) => p - q), u0 = a + .3, u1 = c - .3;
      for (const [p, q] of [[a + .2, u0 + .1], [u1 - .1, c - .2]]) if (s > 0) rib(b, f, p, q, F + .28, C - .42, 0, .12, wood);
      if (s > 0) lattice(b, f, u0 + .1, u1 - .1, F + .28, C - .45, { kind: 'x', leaves: 3, step: .19, board: .3, hex: wood });
      else if (i === 1) { for (let k = 0; k < 2; k++) { const w = (u1 - u0 - .8) / 2, p = u0 + .4 + k * w; rib(b, f, p + .02, p + w - .02, F + .28, C - .7, 0, .1, '#7f5b41'); for (const y of [F + .7, C - 1.2]) rib(b, f, p + .1, p + w - .1, y, y + .12, .1, .15, dark); } }
      else { lattice(b, f, (u0 + u1) / 2 - .85, (u0 + u1) / 2 + .85, F + 1.2, C - 1, { leaves: 2, step: .2, hex: wood }); rib(b, f, a, c, F + 1.02, F + 1.2, 0, .1, wood); }
    }
    // brackets on the column heads: block, two arms along the wall, two tongues stepping out to the outer purlin
    const zz = (d0, d1) => [min(Z * s + d0 * s, Z * s + d1 * s), max(Z * s + d0 * s, Z * s + d1 * s)];
    for (const x of xs) {
      addBox(b, x - .27, x + .27, C - .02, C + .24, ...zz(-.27, .27), wood, 0, { bottom: true });
      addBox(b, x - .65, x + .65, C + .24, C + .46, ...zz(-.08, .08), wood, 0, { bottom: true }); addBox(b, x - .95, x + .95, C + .56, C + .76, ...zz(-.08, .08), wood, 0, { bottom: true });
      addBox(b, x - .1, x + .1, C + .1, C + .32, ...zz(-.5, .72), dark, 0, { bottom: true }); addBox(b, x - .1, x + .1, C + .38, C + .6, ...zz(-.5, 1.12), wood, 0, { bottom: true });
      addBox(b, x - .5, x + .5, C + .62, C + .78, ...zz(1.07, 1.23), wood, 0, { bottom: true });
      for (const o of [-.55, .55]) addBox(b, x + o - .11, x + o + .11, C + .46, C + .57, ...zz(-.11, .11), dark);
    }
  }
  plaque(b, '大雄殿', 0, C + .48, Z + .75, .58, { bg: '#1f2a26', ink: '#cfc7a8' });
  // the two gable walls: ochre plaster with every timber of the frame showing
  for (const s of [-1, 1]) {
    const f = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]), u = z => Z + z, y0 = F - .3;
    for (let i = 0; i < 12; i++) { const a = -Z + i * Z / 6, c = a + Z / 6; b.pushQuad(WALL, f.at(u(c), y0, 0), f.at(u(a), y0, 0), f.at(u(a), roofAt(a), 0), f.at(u(c), roofAt(c), 0), ochre); }
    for (const z of [-Z, Z]) bar(b, f, [u(z), F], [u(z), C + .1], .5, .2, wood);
    for (const z of [-2.7, 2.7]) bar(b, f, [u(z), F], [u(z), C + 1.32], .44, .24, wood);
    bar(b, f, [u(0), F], [u(0), C + 1.5], .36, .26, wood);
    bar(b, f, [0, F + .12], [2 * Z, F + .12], .26, .16, dark); for (const [p, q] of s > 0 ? [[0, Z + 3.35], [Z + 4.55, 2 * Z]] : [[0, Z - 4.55], [Z - 3.35, 2 * Z]]) bar(b, f, [p, F + 1.55], [q, F + 1.55], .16, .13, wood); bar(b, f, [0, C - .25], [2 * Z, C - .25], .32, .18, wood);
    // side beams from the outer to the taller inner posts, the main beam and the upper beam, each deepest at the middle
    for (const q of [-1, 1]) { bar(b, f, [u(q * Z), C + .62], [u(q * 2.6), C + .62], .3, .24, wood); bar(b, f, [u(q * 4.05), C + .78], [u(q * 4.05), roofAt(4.05) - .3], .26, .18, wood); }
    bar(b, f, [u(-3.05), C + 1.62], [u(3.05), C + 1.62], .5, .32, wood); bar(b, f, [u(-2.3), C + 1.4], [u(2.3), C + 1.4], .16, .3, dark);
    bar(b, f, [u(-1.75), C + 3.05], [u(1.75), C + 3.05], .36, .3, wood);
    for (const q of [-1, 1]) {
      bar(b, f, [u(q * 2.7), C + 1.85], [u(q * 2.7), roofAt(2.7) - .3], .3, .2, wood); bar(b, f, [u(q * 1.35), C + 1.85], [u(q * 1.35), C + 2.9], .42, .22, wood); bar(b, f, [u(q * 1.35), C + 3.2], [u(q * 1.35), roofAt(1.35) - .3], .26, .2, wood);
      // the curved "ox tail" beams climbing from purlin to purlin
      const curve = (z0, z1, Y0, Y1) => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [u(q * (z0 + (z1 - z0) * t)), Y0 + (Y1 - Y0) * t + .34 * sin(t * PI) - .1 * sin(t * 2 * PI)]; });
      arc(b, f, curve(Z, 4.05, C + .85, roofAt(4.05) - .55), .25, .26, wood); arc(b, f, curve(4.05, 2.7, C + 1.35, roofAt(2.7) - .55), .25, .27, wood); arc(b, f, curve(2.7, 1.35, C + 2.25, roofAt(1.35) - .55), .24, .26, wood);
      bar(b, f, [u(q * 1.2), C + 3.25], [u(0), roofAt(0) - .35], .2, .2, wood);
    }
    bar(b, f, [u(0), C + 1.85], [u(0), C + 2.9], .5, .22, wood); bar(b, f, [u(0), C + 3.2], [u(0), roofAt(0) - .3], .6, .2, wood); bar(b, f, [u(-.55), C + 3.55], [u(.55), C + 3.55], .18, .28, dark);
    // small lattice door in the front bay of the side
    const fz = s > 0 ? [Z + 3.35, Z + 4.55] : [Z - 4.55, Z - 3.35]; lattice(b, f, fz[0], fz[1], F + .28, C - .45, { kind: 'x', step: .19, board: .3, hex: wood });
  }
  await finishSite(b, { group, id: 'yesan-sudeoksa-daeungjeon', name: '예산 수덕사 대웅전', en: 'Yesan Sudeoksa Daeungjeon Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .9,
    lat: 36.663284, lon: 126.622683, ry: -.1473, footprint: rect(-9.2, 9.2, -8, 8), coll: [[-X - .2, X + .2, -Z - .2, Z + .2, 11], [-8.8, 8.8, -7.1, 7.1, F]],
    notes: 'Place and heading from the mapped roof outline (18 x 15.5 m). Documented: built 1308, 3 bays wide and 4 deep, open gable roof on column-head brackets, eleven purlins, high base of long dressed stones with stairs left and right, three diagonal lattice leaves a bay in front, board door and two windows behind, single lattice door in the front bay of each side, bellied columns, plain ochre plaster with the frame showing on the gables (https://encykorea.aks.ac.kr/Article/E0031276). Column spacing, heights, timber sections, colours and night glow are estimates. Hand-drawn board, no imagery.' });
};

// Fortress face of rough stones, big at the foot and smaller above. skip(u, y) leaves openings. f is a wall frame.
const STONE = ['#a49c8c', '#968f82', '#b0a797', '#8b8478', '#a89d88', '#9d9a92', '#b5ad9e'];
function rubble(b, f, top, { bottom = -1.5, skip = () => false, d = .1, big = .75, batter = 0, u0 = 0, u1 = f.L } = {}) {
  const T = typeof top === 'function' ? top : () => top; let y = bottom, k = 0;
  const M = max(T(u0), T(u1));
  while (y < M - .05) {
    const h = max(.26, big * (1 - .6 * max(0, y) / M)) * (.9 + b.rng() * .2), Y = M - y - h < .2 ? M : y + h;
    for (let u = u0; u < u1 - .02;) {
      let v = u + h * (1.1 + b.rng() * 1.1); if (u1 - v < h * .7) v = u1;
      const t = min(T(u), T(v)); if (y < t && !skip(u, v, y, min(Y, t))) {
        const g = .035, e = d + b.rng() * .06, D = q => e + batter * (M - q) / M, a = y + g, c = min(Y, t) - g, j = () => (b.rng() - .5) * .09;
        if (c > a) b.pushQuad(WALL, f.at(v - g + j(), a, D(a)), f.at(u + g + j(), a, D(a)), f.at(u + g + j(), c, D(c)), f.at(v - g + j(), c, D(c)), STONE[floor(b.rng() * 7)]);
      } u = v;
    } y = Y; k++;
  }
}
// Wooden pavilion on a stone base: columns, painted lintels, brackets, railing and a hip-and-gable roof.
function pavilion(b, { xs, zs, y0, h, hx, hz, rx, rise, L = .5, col = '#8e4131', rail = 1, over = 1.9, r = .19, green = '#4f7566', wall = null }) {
  const X = xs[xs.length - 1], Z = zs[zs.length - 1], y1 = y0 + h, ends = (a, i) => i === 0 || i === a.length - 1;
  xs.forEach((x, i) => zs.forEach((z, j) => { if (ends(xs, i) || ends(zs, j)) column(b, x, z, y0, y1, r, col); }));
  for (const s of [-1, 1]) {
    addBox(b, -X - .4, X + .4, y1 - .36, y1 - .06, s * Z - .1, s * Z + .1, green, 0, { bottom: true }); addBox(b, s * X - .1, s * X + .1, y1 - .36, y1 - .06, -Z - .4, Z + .4, green, 0, { bottom: true });
    addBox(b, -X - .3, X + .3, y1 - .46, y1 - .36, s * Z - .08, s * Z + .08, '#a5452f', 0, { bottom: true }); addBox(b, s * X - .08, s * X + .08, y1 - .46, y1 - .36, -Z - .3, Z + .3, '#a5452f', 0, { bottom: true });
    addBox(b, -X - .5, X + .5, y1 + .42, y1 + .66, s * Z - .12, s * Z + .12, '#7a4330', 0, { bottom: true }); addBox(b, s * X - .12, s * X + .12, y1 + .42, y1 + .66, -Z - .5, Z + .5, '#7a4330', 0, { bottom: true });
    addBox(b, -X, X, y1 - .06, y1 + .42, s * Z - .04, s * Z + .04, '#cfc3a6', 0); addBox(b, s * X - .04, s * X + .04, y1 - .06, y1 + .42, -Z, Z, '#cfc3a6', 0);
    for (const x of xs) { addBox(b, x - .11, x + .11, y1 - .3, y1 + .42, min(s * Z, s * (Z + .62)), max(s * Z, s * (Z + .62)), green, 0, { bottom: true }); addBox(b, x - .5, x + .5, y1 + .06, y1 + .24, s * Z - .1, s * Z + .1, '#6d8d7a', 0, { bottom: true }); }
    for (const z of zs) { addBox(b, min(s * X, s * (X + .62)), max(s * X, s * (X + .62)), y1 - .3, y1 + .42, z - .11, z + .11, green, 0, { bottom: true }); addBox(b, s * X - .1, s * X + .1, y1 + .06, y1 + .24, z - .5, z + .5, '#6d8d7a', 0, { bottom: true }); }
  }
  flat(b, rect(-X - .4, X + .4, -Z - .4, Z + .4), y1 + .64, '#a07a58', { up: false, bucket: LIT });
  if (rail) for (const s of [-1, 1]) for (const [a, c, along] of [[-X, X, 1], [-Z, Z, 0]]) {
    const o = s * ((along ? Z : X) + .28), bx = (p, q, y, Y, t, hex) => (along ? addBox(b, p, q, y, Y, o - t, o + t, hex, 0, { bottom: true }) : addBox(b, o - t, o + t, y, Y, p, q, hex, 0, { bottom: true }));
    bx(a - .3, c + .3, y0 + .95, y0 + 1.03, .05, '#9a4a36'); bx(a - .3, c + .3, y0 + .1, y0 + .5, .03, '#5d7d6c'); bx(a - .3, c + .3, y0 + .5, y0 + .58, .05, '#9a4a36'); const n = round((c - a) / .8); for (let i = 0; i <= n; i++) bx(a + (c - a) * i / n - .04, a + (c - a) * i / n + .04, y0, y0 + .95, .04, '#9a4a36');
  }
  return giwa(b, { hx, hz, rx, ey: y1 + .5 - (hz - Z) * .28 + .25, ry: y1 + .5 + rise, L, over, wood: '#8a5038', gable: '#8f4a37' });
}

// ---- Haemi fortress south gate --------------------------------------------------------------------------------------
sites['seosan-haemieupseong-jinnammun'] = async () => {
  const b = createHeritageBuilder({ seed: 1491, emissive: [.6, .42, .2] });
  const E = 31, B = 6.6, H = 4.7, HB = 5.3, zf = 3.6, zi = -4.4, aw = 1.75, as = 2.15, dark = '#6f695e', grass = '#7d8a55';
  const arch = (r, y0 = -4) => [[r, y0], ...Array.from({ length: 13 }, (_, i) => [r * cos(i / 12 * PI), as + r * sin(i / 12 * PI)]), [-r, y0]];
  // gate block: backing, rough stones, arch ring of cut stones on both faces, vault between them
  const inArch = (u, v, y, Y, r = aw + .5) => { const x0 = u - B, x1 = v - B, x = x0 * x1 < 0 ? 0 : min(abs(x0), abs(x1)); return x < r && (y < as || hypot(x, max(0, y - as)) < r); };
  for (const s of [1, -1]) {
    const f = s > 0 ? wallFrame([B, zf + .3], [-B, zf + .3]) : wallFrame([-B, zi], [B, zi]), A = arch(aw), z = s > 0 ? zf + .3 : zi;
    // backing as strips above and beside the arch
    for (const q of [-1, 1]) { const u = [B + q * aw, B + q * B].sort((p, r) => p - r); pane(b, f, u[0], u[1], -4, HB, 0, dark); }
    for (let i = 1; i < 13; i++) { const [p, q] = [A[i], A[i + 1]]; b.pushQuad(WALL, ...(s > 0 ? [[q[0], q[1], z], [p[0], p[1], z], [p[0], HB, z], [q[0], HB, z]] : [[p[0], p[1], z], [q[0], q[1], z], [q[0], HB, z], [p[0], HB, z]]), dark); }
    rubble(b, f, HB - .25, { skip: (u, v, y, Y) => inArch(u, v, y, Y), big: .85 });
    const O = arch(aw + .55); for (let i = 1; i < 13; i++) { const c = [A[i], A[i + 1], O[i + 1], O[i]].map(([x, y]) => [x * (s > 0 ? 1 : -1), y]), P = c.map(([x, y]) => [x, y, z + s * .2]); b.pushQuad(WALL, ...(s > 0 ? [P[1], P[0], P[3], P[2]] : [P[1], P[0], P[3], P[2]]), i % 2 ? '#c2b9a8' : '#b4ab9a'); const I = c.slice(0, 2).map(([x, y]) => [x, y, z]); b.pushQuad(WALL, P[0], P[1], I[1], I[0], '#a29a8b'); }
    for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { const y0 = k ? as * k / 4 : -3.5, y1 = as * (k + 1) / 4; const x0 = q * aw, x1 = q * (aw + .5 + (k % 2) * .25); addBox(b, min(x0, x1), max(x0, x1), y0, y1 - .03, min(z, z + s * .2), max(z, z + s * .2), k % 2 ? '#b9b0a0' : '#aca393'); }
  }
  for (let i = 0; i < 14; i++) { const A = arch(aw), p = A[i], q = A[i + 1]; const n = 4; for (let k = 0; k < n; k++) { const z0 = zi + (zf + .3 - zi) * k / n, z1 = zi + (zf + .3 - zi) * (k + 1) / n; b.pushQuad(WALL, [p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], (i + k) % 2 ? '#8f8778' : '#9b9384'); } }
  for (const s of [-1, 1]) { // open door leaves of iron-clad boards against the passage walls
    addBox(b, s * (aw - .16) - .07, s * (aw - .16) + .07, .08, as + .5, .4, 2.1, '#4d4238', 0, { bottom: true });
    for (let y = .4; y < as + .4; y += .42) for (let z = .6; z < 2.1; z += .3) addBox(b, s * (aw - .23) - .03, s * (aw - .23) + .03, y, y + .1, z, z + .1, '#2f2b28');
    const side = s > 0 ? wallFrame([B, zi], [B, zf + .3]) : wallFrame([-B, zf + .3], [-B, zi]); pane(b, side, 0, side.L, -4, HB, 0, dark); rubble(b, side, HB - .25, { bottom: 1 });
  }
  flat(b, rect(-B, B, zi, zf + .3), HB - .02, '#a69e8f'); 
  const cope = rect(-B - .12, B + .12, zi - .12, zf + .5); prism(b, cope, HB - .26, HB, '#b9b1a1', { bottom: true });
  // fortress wall left and right: battered stone outside, a walk on top, a grassed earth bank inside
  for (const s of [-1, 1]) {
    const a = s * B, e = s * E, f = s > 0 ? wallFrame([E, zf], [B, zf]) : wallFrame([-B, zf], [-E, zf]), n = 6;
    b.pushQuad(WALL, f.at(f.L, -4, .3), f.at(0, -4, .3), f.at(0, H, 0), f.at(f.L, H, 0), dark);
    rubble(b, f, H, { batter: .3, big: .8 });
    const q = (z0, y0, z1, y1, hex) => { for (let i = 0; i < n; i++) { const x0 = a + (e - a) * i / n, x1 = a + (e - a) * (i + 1) / n, [l, r] = [min(x0, x1), max(x0, x1)]; b.pushQuad(WALL, [l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1], hex); } };
    q(zf + .12, H, zf - .7, H + .02, '#b0a898'); q(zf - .7, H + .02, .2, H, '#a3987c'); q(.2, H, -.6, H - .1, grass); q(-.6, H - .1, -4.2, 2.3, grass); 
    { const m = [[-4.2, 2.3], [-8.4, -.2], [-13, -3.6]]; for (let i = 0; i < 2; i++) q(m[i][0], m[i][1], m[i + 1][0], m[i + 1][1], i ? '#74814f' : '#78854f'); }
    const prof = [[zf + .3, -4], [zf, H], [.2, H], [-.6, H - .1], [-4.2, 2.3], [-8.4, -.2], [-13, -3.6], [-13, -4]]; // cut end of the stretch, stone faced
    for (let i = 1; i + 1 < prof.length; i++) { const t = [prof[0], prof[i], prof[i + 1]].map(([z, y]) => [e, y, z]); b.pushTri(WALL, ...(s > 0 ? t.reverse() : t), '#8d8778'); }
    // stone steps from the inside up to the gate deck
    for (let i = 0; i < 16; i++) { const y = HB - (i + 1) * .33, z = zi + .4 - i * .36; addBox(b, min(s * (B + .15), s * (B + 2.2)), max(s * (B + .15), s * (B + 2.2)), y - 2.4, y, z - .36, z, i % 2 ? '#aaa292' : '#b4ac9c'); }
    // signal flags along the wall
    const cl = ['#b89a45', '#4a6189', '#9c4c40', '#d8d4c8', '#4c4a52'];
    for (let i = 0; i < 6; i++) { const x = s * (B + 3.4 + i * 4.1), y = H; tube(b, [[x, y - .3, zf - .9], [x, y + 3.3, zf - .9]], .035, '#6b5038', { sides: 5 }); const c = cl[(i + (s > 0 ? 2 : 0)) % 5]; sheet(b, (u, v) => [x + .03 + u * 1.15, y + 2 + v * 1.15 - u * .12, zf - .9 + .09 * sin(u * 6 + i)], 4, 1, c, { thick: .012, underHex: c }); }
  }
  // low parapet of the gate deck and the pavilion of 3 by 2 bays
  pavilion(b, { xs: [-4.7, -1.65, 1.65, 4.7], zs: [-2.75, 0, 2.75].map(z => z - .25), y0: HB + .12, h: 2.75, hx: 6.75, hz: 5.2, rx: 4.3, rise: 3.3 });
  flat(b, rect(-5.1, 5.1, -3.4, 2.9), HB + .1, '#8a7257'); prism(b, rect(-5.15, 5.15, -3.45, 2.95), HB, HB + .1, '#9c9484', { top: false });
  plaque(b, '鎭南門', 0, HB + 3.05, 3.1, .62, { bg: '#e8e2d2', ink: '#26231f' });
  await finishSite(b, { group, id: 'seosan-haemieupseong-jinnammun', name: '서산 해미읍성 진남문', en: 'Seosan Haemieupseong Jinnammun Gate', gu: '충남 서산시', enGu: 'Seosan, Chungnam', town: false,
    lat: 36.711493, lon: 126.547373, ry: -.8345, footprint: rect(-32, 32, -7, 6), coll: [[-E, -aw, -4.6, zf + .3, H], [aw, E, -4.6, zf + .3, H]],
    notes: 'Placed on the mapped 13.5 x 10.5 m roof outline that stands alone inside the ring road where the street from the town meets the south-west side of the fortress; read as the south gate by its size, position and heading. Documented: arched stone gate with a 3 bay pavilion, stone wall 5 to 6 m high today (https://encykorea.aks.ac.kr/Article/E0062584), two storey gate of arch and pavilion in the old gazetteer (https://dh.aks.ac.kr/Edu/wiki/index.php/서산_해미읍성(瑞山海美邑城)). Arch size, pavilion depth and height, stone pattern, colours, flags and the 31 m of wall modelled on each side are estimates; the rest of the 1.8 km wall is not modelled.' });
};

// Office block under one curved roof. P convex outline, a heading of the roof curve, H(t) roof height along it (t 0..1).
// Glass walls with floor bands and fins that end under the roof line, a deep pale roof edge.
function hill(b, P, a, H, { fh = 4.2, bay = 3.2, band = '#d3cfc5', roof = '#c3c6c4', edge = '#e4e2dc', glass = '#6f8993', lit = .28, over = 1.3, thick = .9, y0 = -5, solid = [], n = 14, fin = .4 } = {}) {
  const C = cos(a), Q = sin(a), to = ([x, z]) => [x * C + z * Q, -x * Q + z * C], back = (s, q) => [s * C - q * Q, s * Q + q * C];
  const O = outward(P), S0 = min(...O.map(p => to(p)[0])), S1 = max(...O.map(p => to(p)[0])), h = p => H(max(0, min(1, (to(p)[0] - S0) / (S1 - S0))));
  const R = inset(O, over).map(to), r0 = min(...R.map(p => p[0])), r1 = max(...R.map(p => p[0])), hs = s => H(max(0, min(1, (s - S0) / (S1 - S0))));
  const cuts = [...new Set([...Array.from({ length: n + 1 }, (_, i) => r0 + (r1 - r0) * i / n), ...R.map(p => p[0])].map(v => +v.toFixed(3)))].sort((p, q) => p - q);
  const span = s => { let lo = 1e9, hi = -1e9; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; if (abs(p[0] - q[0]) < 1e-6) { if (abs(p[0] - s) < 2e-3) { lo = min(lo, p[1], q[1]); hi = max(hi, p[1], q[1]); } return; } const t = (s - p[0]) / (q[0] - p[0]); if (t > -1e-3 && t < 1.001) { const v = p[1] + (q[1] - p[1]) * t; lo = min(lo, v); hi = max(hi, v); } }); return [lo, hi]; };
  for (let i = 0; i + 1 < cuts.length; i++) { const [s, t] = [cuts[i], cuts[i + 1]]; if (t - s < .02) continue; const A = span(s), B = span(t), p = (u, q, d) => { const [x, z] = back(u, q); return [x, hs(u) - d, z]; };
    for (const [d, hex, up] of [[0, roof, 1], [thick, '#a9a7a0', 0]]) { const v = [p(s, A[1], d), p(t, B[1], d), p(t, B[0], d), p(s, A[0], d)]; b.pushQuad(WALL, ...(up ? v : v.reverse()), hex); } }
  const E = inset(O, over); E.forEach((p, i) => { const q = E[(i + 1) % E.length], m = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / 7)); for (let k = 0; k < m; k++) { const [u, v] = [k / m, (k + 1) / m].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); b.pushQuad(WALL, [v[0], h(v) - thick, v[1]], [u[0], h(u) - thick, u[1]], [u[0], h(u), u[1]], [v[0], h(v), v[1]], edge); } });
  O.forEach((p, i) => { const q = O[(i + 1) % O.length], f = wallFrame(p, q), m = max(1, round(f.L / bay)), w = f.L / m, at = u => h([p[0] + (q[0] - p[0]) * u / f.L, p[1] + (q[1] - p[1]) * u / f.L]) - thick + .02, stone = solid.includes(i);
    for (let k = 0; k < m; k++) { const u = k * w, v = u + w; b.pushQuad(stone ? WALL : GLASS, f.at(v, y0, 0), f.at(u, y0, 0), f.at(u, at(u), 0), f.at(v, at(v), 0), stone ? band : glass); }
    if (stone) { for (let y = fh; y < max(at(0), at(f.L)); y += fh) for (let k = 0; k < m; k++) if (min(at(k * w), at(k * w + w)) > y + .1) pane(b, f, k * w, k * w + w, y - .05, y + .05, .02, '#aaa69c'); return; }
    for (let k = 0; k < m; k++) for (let j = 0; (j + 1) * fh < min(at(k * w), at(k * w + w)) + .5; j++) if (b.rng() < lit) pane(b, f, k * w + .1, k * w + w - .1, j * fh + .5, min((j + 1) * fh - .3, at(k * w), at(k * w + w)), .05, glass, LIT);
    for (let j = 0; j * fh < max(at(0), at(f.L / 2), at(f.L)); j++) { const y = j * fh, Y = y + (j ? .55 : .35); let s = -1; for (let k = 0; k <= m; k++) { const ok = k < m && min(at(k * w), at(k * w + w)) > Y; if (ok && s < 0) s = k; if (!ok && s >= 0) { rib(b, f, s * w, k * w, y - (j ? .45 : 3), Y, 0, .22, band, { ends: false }); s = -1; } } }
    if (fin) for (let k = 0; k <= m; k++) rib(b, f, k * w - .07, k * w + .07, 0, at(min(f.L, max(0, k * w))), 0, fin, '#dcdad3', { under: false });
  });
}

// ---- South Chungcheong provincial office ----------------------------------------------------------------------------
sites['civic-chungnam-office'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.7, .6, .4], waterOpts: { rough: .14, metal: .4 } });
  const bump = (lo, hi, c, w) => t => lo + (hi - lo) * max(0, cos(min(1, abs(t - c) / (t < c ? c : 1 - c)) * PI / 2)) ** w;
  // main building along the front, its roof climbing like a hill to seven storeys
  hill(b, [[-155, 51], [-14.4, 51], [-17, 17], [-189, 17]], 0, bump(9, 33.5, .72, .9));
  // annex on the back edge and the low planted middle between the two
  hill(b, [[-211, -8], [-83, -67.6], [-72, -44], [-190, 13]], -.4356, bump(8, 24.5, .55, .9));
  const mid = [[-188, 15], [-27.5, 15], [-27.5, -42.8], [-60, -57], [-71, -43]]; prism(b, mid, -5, 9.2, '#b9b5ab', { roofHex: '#7f8f62' }); windowsAll(b, mid, { y0: 0, floors: 2, fh: 4.2, bay: 4, style: 'ribbon', glass: '#48616c' }); parapet(b, mid, 9.2, .9, '#cbc8bf');
  for (const x of [-140, -105, -70]) { prism(b, rect(x, x + 18, -8, 4), 9.2, 10.4, '#8fa6ae', { bucket: GLASS }); parapet(b, rect(x, x + 18, -8, 4), 9.2, 1.4, '#d8d6cf', { t: .25 }); }
  // council: long block on the north-east edge and the drum of the assembly chamber
  hill(b, [[47, -118], [87, -17], [61, -7], [20, -110]], 1.192, bump(8, 25.5, .42, .9));
  const low = [[1, -121], [19, -112], [58, -14], [3, -35]]; prism(b, low, -5, 9.2, '#b9b5ab', { roofHex: '#849270' }); windowsAll(b, low, { y0: 0, floors: 2, fh: 4.2, bay: 4, style: 'ribbon', glass: '#48616c' }); parapet(b, low, 9.2, .9, '#cbc8bf');
  lathe(b, 20, -66, [[13.5, 9], [14.5, 17.5], [15.2, 17.6], [15.2, 18.6], [9, 20.6], [0, 21.4]], ['#d3cfc5', '#e4e2dc', '#e4e2dc', '#c3c6c4', '#c3c6c4'], { sides: 36 });
  lathe(b, 20, -66, [[14.05, 12.2], [14.35, 15.2]], '#48616c', { sides: 36, bucket: GLASS });
  // culture hall on the right of the forecourt: stone clad, with the stage tower behind
  hill(b, [[87, -14], [110.5, 22], [82.4, 68.3], [58.3, 79.1], [42, 42], [64, 0]], 1.0, bump(9, 21, .5, .8), { solid: [0, 1, 2] });
  const stage = rect(68, 88, 8, 28); prism(b, stage, 12, 25.5, '#cbc7bc', { roofHex: '#a5a7a3' }); parapet(b, stage, 25.5, .8, '#dedbd3');
  // glass mall that ties the four together, with the public entrance
  const mall = [[-17, 22.4], [40.3, 42], [64, 2], [58, -13], [3, -35], [-27, -42], [-27, 17]];
  prism(b, mall, -5, 15.5, '#5b7682', { bucket: GLASS, top: false });
  { const f = wallFrame([40.3, 42], [-17, 22.4]); for (let i = 0; i <= 18; i++) rib(b, f, f.L * i / 18 - .09, f.L * i / 18 + .09, 0, 15.5, 0, .5, '#e4e2dc', { under: false }); for (const y of [4.6, 9, 13]) rib(b, f, 0, f.L, y, y + .25, 0, .3, '#e4e2dc', { ends: false });
    for (let i = 0; i < 18; i++) for (const y of [.2, 4.9, 9.3]) if (b.rng() < .6) pane(b, f, f.L * i / 18 + .15, f.L * (i + 1) / 18 - .15, y, y + 3.9, .06, '#5b7682', LIT);
    rib(b, f, f.L * .2, f.L * .8, 4.9, 5.5, 0, 7, '#e4e2dc'); for (const t of [.24, .41, .59, .76]) { const p = f.at(f.L * t, 0, 6.2); lathe(b, p[0], p[2], [[.35, -3], [.35, 4.9]], '#d6d4cd', { sides: 10 }); }
    for (let i = 0; i < 5; i++) { const u = f.L * (.32 + i * .075); pane(b, f, u, u + f.L * .07, .1, 3, .12, '#7d96a0', LIT); }
    for (let k = 0; k < 24; k++) rib(b, f, f.L * .12, f.L * .88, -.15 * (k + 1) - .6, -.15 * k, 7 + k * .4, 7.4 + k * .4, '#bdb8ad', { under: false }); rib(b, f, f.L * .06, f.L * .94, -4, 0, 0, 7, '#c6c1b6'); }
  { const m = 12, T = (u, v) => { const A = [-27 + (40.3 + 27) * u, 22 + 20 * u - (1 - u) * 5], B = [-27 + (58 + 27) * u, -42 + 29 * u]; return [A[0] + (B[0] - A[0]) * v, 15.4 + 3.4 * sin(PI * v) ** .8, A[1] + (B[1] - A[1]) * v]; }; sheet(b, T, 10, m, '#7d959d', { bucket: GLASS, thick: .3, underHex: '#dfe1df' }); for (let i = 0; i <= 10; i++) tube(b, Array.from({ length: m + 1 }, (_, j) => { const p = T(i / 10, j / m); p[1] += .1; return p; }), .16, '#e4e2dc', { sides: 4 }); }
  addBox(b, -60.5, -43.5, 25, 30, 51, 51.75, '#dcd9d0', 0, { bottom: true }); letters(b, '충청남도', { x: -52, y: 26, z: 51.75, h: 3, bucket: LIT, hex: '#3d4c58', depth: .3 });
  for (let i = 0; i < 5; i++) { flagpole(b, -9 + i * 3, 63, 13, ['#f4f4f2', '#dfe6ee', '#e4ece0', '#f0eadb', '#e6e6ea'][i]); prism(b, rect(-9.4 + i * 3, -8.6 + i * 3, 62.6, 63.4), -4, .4, '#b8b4aa'); }
  await finishSite(b, { group, id: 'civic-chungnam-office', name: '충청남도청 내포청사', en: 'Chungnam Provincial Government Naepo', gu: '충남 홍성군', enGu: 'Hongseong, Chungnam',
    lat: 36.6596, lon: 126.6737, ry: .72, footprint: [[-1, -124], [48, -120], [89, -16], [112, 22], [83, 70], [57, 81], [-16, 53], [-157, 53], [-216, -8], [-83, -70], [-2, -46]],
    coll: [{ pts: [-155, 51, -14.4, 51, -17, 17, -189, 17], h: 24 }, { pts: [-211, -8, -83, -67.6, -27.5, -42.8, -27.5, 17, -189, 17], h: 10 }, { pts: [1, -121, 47, -118, 87, -17, 61, -7, 3, -35], h: 18 }, { pts: [87, -14, 110.5, 22, 82.4, 68.3, 58.3, 79.1, 42, 42, 64, 0], h: 18 }, { pts: [-17, 22.4, 40.3, 42, 64, 2, 3, -35, -27, -42, -27, 17], h: 15 }],
    notes: 'Outline and heading from the mapped building (31,800 m2, simplified in the map). Documented: called The Great Hill, seven storeys and two basements, 22,365 m2 footprint, 104,933 m2 floor area, four buildings (main, council, annex, culture hall) joined by a mall, several low hills rising to one peak, soft curves (https://www.chungnam.go.kr/cnportal/main/contents.do?menuNo=500993). Which part of the outline holds which building, storey heights, facade grid, glass, roof edge, entrance and lettering are estimates.' });
};

// ---- Yedang lake suspension bridge ----------------------------------------------------------------------------------
// Local x runs along the mapped way from the south-west shore to the north-east one, the tower stands in the middle of the lake.
sites['sky-yesan-yedang-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 402, emissive: [.45, .62, .8] });
  const L = 201, white = '#eceeed', steel = '#c9ced0', deckY = x => 7.3 + 4.2 * (1 - (x / L) ** 2), cabY = x => deckY(x) + 1.5 + (58.5 - deckY(0) - 1.5) * (1 - min(1, abs(x) / 197)) ** 2, cabZ = x => 1.75 + .55 * sin(min(1, abs(x) / 197) * PI);
  const n = 80, X = i => -L + 2 * L * i / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), A = deckY(a), C = deckY(c), q = (z0, z1, d, hex, up = 1, B = WALL) => { const v = [[a, A + d, z1], [c, C + d, z1], [c, C + d, z0], [a, A + d, z0]]; b.pushQuad(B, ...(up ? v : v.reverse()), hex); };
    q(-1.5, -.45, 0, i % 2 ? '#8d7356' : '#957b5d'); q(.45, 1.5, 0, i % 2 ? '#957b5d' : '#8d7356'); q(-.45, .45, .01, '#8e9496'); // timber on both sides, steel grating in the middle
    q(-1.75, 1.75, -.55, '#aab0b2', 0);
    for (const s of [-1, 1]) { const side = (z, y0, y1, hex, B = WALL, f = s) => { const v = [[a, A + y0, z], [c, C + y0, z], [c, C + y1, z], [a, A + y1, z]]; b.pushQuad(B, ...(f > 0 ? v : v.reverse()), hex); };
      side(s * 1.75, -.55, .12, white); side(s * 1.76, -.32, -.18, '#dfeaf0', LIT); side(s * 1.5, 0, .12, white, WALL, -s); q(s > 0 ? 1.5 : -1.75, s > 0 ? 1.75 : -1.5, .12, white);
      for (const y of [.35, .62, .89]) { side(s * 1.6, y, y + .035, steel); side(s * 1.6, y, y + .035, steel, WALL, -s); }
      side(s * 1.66, 1.14, 1.24, white); side(s * 1.54, 1.14, 1.24, white, WALL, -s); q(s * 1.6 - .06, s * 1.6 + .06, 1.24, white);
    }
  }
  for (let i = 0; i <= 2 * n; i++) { const x = X(i / 2), y = deckY(x); for (const s of [-1, 1]) addBox(b, x - .03, x + .03, y + .1, y + 1.14, s * 1.6 - .03, s * 1.6 + .03, steel, 0, { top: false }); if (i % 4 === 0) addBox(b, x - .12, x + .12, y - .85, y - .55, -1.9, 1.9, '#b5bbbd', 0, { bottom: true }); }
  // two main cables, 96 hangers on each side of each half: 384
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    tube(b, Array.from({ length: 33 }, (_, i) => { const x = e * 197 * i / 32; return [x, cabY(x), s * cabZ(x)]; }), .13, white, { sides: 6 });
    for (let i = 1; i <= 96; i++) { const x = e * (i * 2.03 + 1.2), y = cabY(x); if (y - deckY(x) > .15) tube(b, [[x, deckY(x) - .3, s * 1.78], [x, y, s * cabZ(x)]], .022, '#dde1e2', { sides: 3 }); }
    tube(b, [[e * 197, cabY(197), s * cabZ(197)], [e * 212, 4.2, s * 2.9]], .13, white, { sides: 6 });
  }
  // tower 64 m high: two legs that lean in above the deck and grow together into one tall neck with a pointed head
  const leg = [[10.2, -8], [9.4, 0], [7.4, 9], [5.4, 19], [3.7, 30], [2.4, 41], [1.6, 50], [1.05, 58]], box = (y, z, w, d) => [[-w, y, z + d], [w, y, z + d], [w, y, z - d], [-w, y, z - d]];
  const loft = R => { for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], i % 2 ? '#dfe3e3' : white); } const T = R[R.length - 1]; b.pushQuad(WALL, ...T, white); };
  for (const s of [-1, 1]) { loft(leg.map(([z, y]) => box(y, s * z, 1.25 - .5 * max(0, y) / 60, .95 - .3 * max(0, y) / 60))); lathe(b, 0, s * 9.9, [[3.1, -9], [3.1, 1.4], [2.7, 1.8], [0, 1.8]], '#b7b9b5', { sides: 20 }); for (const x of [-1, 1]) b.pushQuad(LIT, ...((x * s > 0) ? [[x * 1.06, 14, s * 6.6 + .1], [x * 1.06, 14, s * 6.6 - .1], [x * .9, 44, s * 2.05 - .1], [x * .9, 44, s * 2.05 + .1]] : [[x * 1.06, 14, s * 6.6 + .1], [x * 1.06, 14, s * 6.6 - .1], [x * .9, 44, s * 2.05 - .1], [x * .9, 44, s * 2.05 + .1]]), '#e6edf0'); }
  loft([box(56.4, 0, .82, 1.75), box(59, 0, .78, 1.55), box(61.5, 0, .6, .95), box(64, 0, .2, .22)]);
  for (const [y, z, h] of [[8.6, 7.4, 1.1], [33, 3.3, .8]]) addBox(b, -.8, .8, y, y + h, -z, z, white, 0, { bottom: true });
  // abutments with the anchor blocks and the landing at both ends
  for (const e of [-1, 1]) { const y = deckY(L); for (const [x0, x1, z, t] of [[L, L + 11, 3.2, y], [L + 7, L + 14, 5, 4.6]]) prism(b, rect(min(e * x0, e * x1), max(e * x0, e * x1), -z, z), -8, t, '#b9b6ad', { roofHex: '#a79f92' });
    for (const s of [-1, 1]) { addBox(b, e * (L + 5.5) - 5.4, e * (L + 5.5) + 5.4, y, y + 1.1, s * 3.05 - .1, s * 3.05 + .1, '#cfccc3'); addBox(b, e * L - .35, e * L + .35, y - 1, y + 4.6, s * 2.45 - .3, s * 2.45 + .3, white); }
    addBox(b, e * L - .3, e * L + .3, y + 3.6, y + 4.4, -2.7, 2.7, white, 0, { bottom: true }); letters(b, '예당호출렁다리', { x: e * (L + .31), y: y + 3.72, z: 0, h: .56, dir: [0, -e], hex: '#40606e', depth: .05 }); }
  const coll = [[-1.4, 1.4, 5, 11.4, 30], [-1.4, 1.4, -11.4, -5, 30]]; for (let i = 0; i < 50; i++) { const a = -L + i * 2 * L / 50, y = +deckY(a + L / 50).toFixed(2); coll.push([+a.toFixed(2), +(a + 2 * L / 50).toFixed(2), -1.6, 1.6, y, null, +(y - .6).toFixed(2)]); }
  for (const e of [-1, 1]) coll.push([min(e * L, e * (L + 11)), max(e * L, e * (L + 11)), -3.2, 3.2, +deckY(L).toFixed(2)]);
  await finishSite(b, { group, id: 'sky-yesan-yedang-bridge', lines: true, name: '예산 예당호 출렁다리', en: 'Yesan Yedang Lake Suspension Bridge', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, clear: -150, near: 2600, h: 64,
    lat: 36.63883, lon: 126.80201, ry: 1.17518, footprint: rect(-215, 215, -5, 5), coll,
    notes: 'Line across the lake from the mapped footway 36.63704,126.80107 to 36.64062,126.80295; its middle lies within 10 m of the published position 36.638858,126.802082 with two suspended spans (https://www.bridgemeister.com/bridge.php?bid=5335). Documented: 402 m long, tower 64 m, 384 hangers, white, timber deck with a steel grating down the middle, tower as the body and head of a stork and cables as its wings, coloured lights along the deck after dark (https://m.seoul.co.kr/news/2019/05/31/20190531033001). Deck height above the water, tower outline, deck width, railings, end portals and the position of the tower in the middle are estimates.' });
};

// ---- Sapgyoho Ferris wheel ------------------------------------------------------------------------------------------
sites['dangjin-sapgyoho-wheel'] = async () => {
  const b = createHeritageBuilder({ seed: 1503, emissive: [.75, .5, .45] });
  const R = 20, Y = 24, N = 30, steel = '#dadcda', w = 1.35, P = (a, r, z) => [r * sin(a), Y + r * cos(a), z];
  const ring = (r, z, t, hex, B = WALL, n = 60) => tube(b, Array.from({ length: n + 1 }, (_, i) => P(i / n * 2 * PI, r, z)), t, hex, { sides: 4, bucket: B });
  for (const s of [-1, 1]) {
    ring(R, s * w, .14, steel); ring(R - 1.5, s * w, .09, steel); ring(R * .52, s * w * .9, .07, steel, WALL, 30); ring(R + .02, s * (w + .16), .06, '#f1d9c8', LIT);
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI, c = (i + 1) / N * 2 * PI; tube(b, [P(a, .9, s * w * .8), P(a, R, s * w)], .06, steel, { sides: 4 }); tube(b, [P(a, R * .55, s * (w + .02)), P(a, R - 1.6, s * (w + .12))], .05, ['#efc9c4', '#e8dcc0', '#c9dbe6'][i % 3], { sides: 3, bucket: LIT });
      for (const [p, q] of [[a, c], [c, (i + 1.5) / N * 2 * PI]]) tube(b, [P(p, p === a ? R : R - 1.5, s * w), P(q, p === a ? R - 1.5 : R, s * w)], .045, steel, { sides: 3 }); }
    // A-frame stands, splayed sideways and outwards, with cross ties
    for (const e of [-1, 1]) { tube(b, [[e * 9.5, -4, s * 5.6], [e * 9.05, 0, s * 5.45], [e * .35, Y - .2, s * 2.5]], .32, '#e6e7e4', { sides: 8 }); const q = [e * 9.2, s * 5.5]; addBox(b, q[0] - .9, q[0] + .9, -4, .5, q[1] - .9, q[1] + .9, '#a9a69d'); }
    for (const t of [.3, .58]) { const x = 9.05 * (1 - t) + .35 * t, z = s * (5.45 * (1 - t) + 2.5 * t), y = (Y - .2) * t; tube(b, [[-x, y, z], [x, y, z]], .15, '#e6e7e4', { sides: 6 }); }
    tube(b, [[-6.4, Y * .3 * .98, s * 4.55], [3.7, Y * .58, s * 3.75]], .1, '#e6e7e4', { sides: 5 });
  }
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI; tube(b, [P(a, R, -w), P(a, R, w)], .07, steel, { sides: 4 }); tube(b, [P(a, R - 1.5, -w), P(a, R - 1.5, w)], .05, steel, { sides: 3 }); }
  tube(b, [[0, Y, -3.1], [0, Y, 3.1]], .55, '#b9bcba', { sides: 12 }); for (const s of [-1, 1]) tube(b, [[0, Y, s * .95], [0, Y, s * 1.25]], 1.5, '#8d9496', { sides: 16 });
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, c = (i + 1) / 16 * 2 * PI, f = [[0, Y, s * 1.26], P(a, 1.5, s * 1.26), P(c, 1.5, s * 1.26)]; b.pushTri(i % 2 ? LIT : WALL, ...(s < 0 ? f : [f[0], f[2], f[1]]), i % 2 ? '#e6c5a2' : '#a65a4a'); const g = [[0, Y, s * 3.1], P(a, .55, s * 3.1), P(c, .55, s * 3.1)]; b.pushTri(WALL, ...(s < 0 ? g : [g[0], g[2], g[1]]), '#9a9f9f'); }
  // round cabins in faded fairground colours, hanging upright from the rim
  const pal = ['#b5524a', '#d0a24a', '#4f7f9a', '#5f8f6e', '#c8794a', '#ded8c8'];
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, [x, yr] = P(a, R, 0), c = pal[i % 6], y = yr - 2.55;
    tube(b, [[x, yr, -w], [x, yr, w]], .07, '#8f9594', { sides: 4 }); for (const s of [-1, 1]) tube(b, [[x, yr, s * .1], [x + s * .5, y + 2.05, 0]], .05, '#8f9594', { sides: 3 });
    lathe(b, x, 0, [[.0, y], [.72, y + .04], [.98, y + .4], [1.02, y + .9]], c, { sides: 10 }); lathe(b, x, 0, [[.99, y + .9], [.95, y + 1.6]], '#91a7ad', { sides: 10, bucket: i % 2 ? LIT : GLASS });
    lathe(b, x, 0, [[1.1, y + 1.58], [1.06, y + 1.72], [.55, y + 2.05], [0, y + 2.15]], i % 6 === 5 ? '#b5524a' : '#e2ddcf', { sides: 10 }); for (let k = 0; k < 5; k++) { const t = (k + .5) / 5 * 2 * PI; addBox(b, x + cos(t) - .04, x + cos(t) + .04, y + .88, y + 1.62, sin(t) - .04, sin(t) + .04, c, 0, { top: false }); } }
  // boarding deck in the bottom of the wheel, steps, railings, ticket booth
  prism(b, rect(-6.5, 6.5, -2.6, 4.4), -4, .72, '#9aa09f', { roofHex: '#8b7a64' }); stairs(b, 2.6, 6, 4.4, 0, .72, '#a7aaa7', { n: 4 }); stairs(b, -6, -2.6, 4.4, 0, .72, '#a7aaa7', { n: 4 });
  for (const [x0, x1, z0, z1] of [[-6.5, 6.5, -2.6, -2.6], [-6.5, -6.5, -2.6, 4.4], [6.5, 6.5, -2.6, 4.4], [-2.6, 2.6, 4.4, 4.4]]) { for (const y of [1.2, 1.75]) tube(b, [[x0, y, z0], [x1, y, z1]], .04, '#c9a45a', { sides: 4 }); const n = max(1, round(hypot(x1 - x0, z1 - z0) / 1.6)); for (let i = 0; i <= n; i++) tube(b, [[x0 + (x1 - x0) * i / n, .7, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, 1.75, z0 + (z1 - z0) * i / n]], .04, '#c9a45a', { sides: 4 }); }
  const bt = rect(8.6, 11.4, 6.6, 9); prism(b, bt, -4, 2.6, '#d8cdb6'); pane(b, wallFrame([11.4, 9], [8.6, 9]), .4, 2.4, 1, 2, .04, '#a9bcc0', LIT); prism(b, rect(8.2, 11.8, 6.2, 9.7), 2.6, 2.95, '#a85a4c', { bottom: true }); letters(b, '매표소', { x: 10, y: 2.05, z: 9.02, h: .42, hex: '#6d3a32', depth: .03 });
  for (let i = 0; i < 26; i++) { const x = -12.5 + i; if (x > -6.4 && x < -2.2 || x > 2.2 && x < 6.4) continue; addBox(b, x - .05, x + .05, -3, 1.1, 10.4, 10.5, '#d9d4c6'); if (i < 25 && !(x + 1 > -6.4 && x + 1 < -2.2) && !(x + 1 > 2.2 && x + 1 < 6.4)) for (const y of [.35, .95]) addBox(b, x, x + 1, y, y + .08, 10.42, 10.48, '#d9d4c6', 0, { bottom: true }); }
  await finishSite(b, { group, id: 'dangjin-sapgyoho-wheel', lines: true, name: '삽교호 대관람차', en: 'Sapgyoho Ferris Wheel', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2200, night: 1.5,
    lat: 36.88996, lon: 126.82233, ry: -.7854, footprint: rect(-13, 13, -7, 11), coll: [[-10.1, -8.3, 4.6, 6.4, 6], [8.3, 10.1, 4.6, 6.4, 6], [-10.1, -8.3, -6.4, -4.6, 6], [8.3, 10.1, -6.4, -4.6, 6], [-6.5, 6.5, -2.6, 4.4, .72], [8.6, 11.4, 6.6, 9, 2.9]],
    notes: 'Static wheel. Documented: stands in the amusement park at Sapgyocheon 3-gil 15, park position 36.88996,126.82284, retro and many coloured (https://www.ktriptips.com/kor/tourspot/2718545), LED lights that change colour, rice fields on one side and the sea with Seohae Bridge on the other (https://brunch.co.kr/@qrssa/5050). The wheel is not in the map data: it stands on free ground 45 m west of the published park position. No published height or cabin count was found, so the 45 m height, 30 cabins, heading, stands, boarding deck and colours are estimates. The changing light is shown as one steady glow.' });
};

// ---- Ongdo lighthouse -----------------------------------------------------------------------------------------------
sites['taean-ongdo-lighthouse'] = async () => {
  const b = createHeritageBuilder({ seed: 1907, emissive: [1, .86, .55] });
  const white = '#eceae3', shade = '#d8d6ce', glass = '#4c626c', grey = '#a7a59c';
  // terrace cut into the top of the island, stone faced
  const T = [[-17, -11], [12, -13], [19, -7], [19, 9], [8, 15], [-13, 13], [-19, 5]]; prism(b, T, -16, .35, '#8d887b', { roofHex: '#b1aca0' });
  outward(T).forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q); rubble(b, f, .3, { bottom: -7, big: 1.1, d: .05 }); if (i !== 3) { const n = max(1, round(f.L / 2)); for (let k = 0; k <= n; k++) { const c = f.at(f.L * k / n, 0, -.3); addBox(b, c[0] - .05, c[0] + .05, .3, 1.45, c[2] - .05, c[2] + .05, white); } for (const y of [.85, 1.4]) tube(b, [f.at(0, y, -.3), f.at(f.L, y, -.3)], .04, white, { sides: 4 }); } });
  stairs(b, 11.5, 15, 13, -5.6, .35, grey, { n: 34, tread: .3 });
  // exhibition building, one and a half storeys, with the round tower growing out of its middle
  const A = rect(-9.5, 5.5, -5, 4); prism(b, A, -3, 4.4, white, { roofHex: '#b7b6ae' }); parapet(b, A, 4.4, .7, white, { copeHex: shade });
  const U = rect(-5, 3, -5, 1.4); prism(b, U, 4.4, 6.7, white, { roofHex: '#b7b6ae' }); parapet(b, U, 6.7, .5, white, { copeHex: shade });
  const F = wallFrame([5.5, 4], [-9.5, 4]); rib(b, F, 0, F.L, .35, .9, 0, .08, '#9fa3a2', { ends: false }); rib(b, F, -.15, F.L + .15, 4, 4.4, 0, .3, shade);
  for (const u of [1.2, 3.6, 10.6, 12.8]) { pane(b, F, u, u + 1.5, 1.5, 3.3, .04, glass, LIT); rib(b, F, u - .1, u + 1.6, 1.38, 1.5, 0, .15, shade); pane(b, F, u + .72, u + .78, 1.5, 3.3, .07, white); }
  for (const u of [6.7, 7.85]) { pane(b, F, u, u + 1.05, .4, 2.8, .05, '#6f868e', LIT); pane(b, F, u + .1, u + .95, .5, .75, .08, '#8e989a'); } prism(b, rect(-3.9, -.3, 4, 6.2), 2.95, 3.2, shade, { bottom: true }); for (const x of [-3.7, -.5]) addBox(b, x - .1, x + .1, 0, 2.95, 5.9, 6.1, white); prism(b, rect(-4.2, 0, 4, 6.4), -2, .45, grey);
  letters(b, '옹도등대', { x: -2.1, y: 3.36, z: 4.06, h: .58, hex: '#38546b', depth: .06 });
  for (const [p, q] of [[[-9.5, 4], [-9.5, -5]], [[-9.5, -5], [5.5, -5]], [[5.5, -5], [5.5, 4]]]) windows(b, p, q, { y0: .5, floors: 1, fh: 3.4, bay: 3, sill: 1, head: .6, gap: 1.5, glass, lit: .4, frame: shade });
  windows(b, [3, 1.4], [-5, 1.4], { y0: 4.7, floors: 1, fh: 2, bay: 1.6, style: 'ribbon', sill: .5, head: .3, glass, lit: .6, frame: white });
  const cx = -1, cz = -1.6, S = 28; // tower 14 m from the ground to the top of the lantern
  lathe(b, cx, cz, [[2.15, 4], [1.95, 9.4], [2.02, 9.6], [2.75, 10.15], [2.75, 10.4]], [white, white, shade, white], { sides: S }); flat(b, ellipse(cx, cz, 2.75, 2.75, S), 10.4, '#a9aaa5');
  lathe(b, cx, cz, [[1.42, 10.4], [1.42, 11.1]], white, { sides: S }); lathe(b, cx, cz, [[1.34, 11.1], [1.34, 12.75]], '#a9bfc5', { sides: 12, bucket: GLASS }); lathe(b, cx, cz, [[.0, 11.2], [.42, 11.3], [.5, 11.8], [.42, 12.3], [0, 12.4]], '#f0dfae', { sides: 10, bucket: LIT });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; tube(b, [[cx + 1.36 * cos(a), 11.1, cz + 1.36 * sin(a)], [cx + 1.36 * cos(a), 12.75, cz + 1.36 * sin(a)]], .045, white, { sides: 4 }); }
  lathe(b, cx, cz, [[1.62, 12.7], [1.62, 12.9], ...dome(1.5, .8, 12.9, 5), ], white, { sides: S }); tube(b, [[cx, 13.6, cz], [cx, 14.6, cz]], .05, '#8f9696', { sides: 5 }); lathe(b, cx, cz, [[0, 13.68], [.16, 13.8], [0, 14]], white, { sides: 8 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, c = (i + 1) / 20 * 2 * PI, r = 2.62, q = (t, y) => [cx + r * cos(t), y, cz + r * sin(t)]; tube(b, [q(a, 10.4), q(a, 11.4)], .03, white, { sides: 4 }); for (const y of [10.9, 11.4]) tube(b, [q(a, y), q(c, y)], .03, white, { sides: 4 }); }
  for (const [y, a] of [[7.4, .9], [8.6, 1.9], [6.2, 2.4]]) { const r = 2.15 - (y - 4) / 5.4 * .2 + .02, w = .16, q = (t, Y) => [cx + r * cos(t), Y, cz + r * sin(t)]; b.pushQuad(LIT, q(a + w, y), q(a - w, y), q(a - w, y + .8), q(a + w, y + .8), glass); }
  // keepers' quarters, antenna mast, solar panels, clipped camellias
  const K = rect(8.5, 16.5, -8.5, -1); prism(b, K, -3, 3.6, '#e2dfd5', { roofHex: '#b0aea5' }); parapet(b, K, 3.6, .5, '#e2dfd5', { copeHex: shade }); windowsAll(b, K, { y0: .4, floors: 1, fh: 3, bay: 2.6, sill: .9, head: .6, gap: 1.2, glass, lit: .5, frame: shade });
  for (let i = 0; i < 4; i++) { const x = 9.4 + i * 1.75; b.pushQuad(GLASS, [x, 4.2, -2.2], [x + 1.6, 4.2, -2.2], [x + 1.6, 5.1, -3.8], [x, 5.1, -3.8], '#26364c'); b.pushQuad(WALL, [x, 5.1, -3.8], [x + 1.6, 5.1, -3.8], [x + 1.6, 4.2, -2.2], [x, 4.2, -2.2], '#8c9296'); for (const z of [-2.3, -3.7]) addBox(b, x + .7, x + .8, 3.6, z < -3 ? 5.05 : 4.25, z - .05, z + .05, '#8c9296'); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI; tube(b, [[-14 + .5 * cos(a), -.5, -7 + .5 * sin(a)], [-14 + .12 * cos(a), 11, -7 + .12 * sin(a)]], .05, '#b9bdbd', { sides: 4 }); } for (let y = 1; y < 11; y += 1.1) { const r = .5 - y / 11 * .38; for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI, c = (k + 1) / 3 * 2 * PI; tube(b, [[-14 + r * cos(a), y, -7 + r * sin(a)], [-14 + r * cos(c), y + .9, -7 + r * sin(c)]], .03, '#b9bdbd', { sides: 3 }); } }
  for (const [x, z, r] of [[-13, 9, .9], [-10.5, 10.2, .75], [-15.5, 4, .85], [6, 11, .8], [15.5, 3, .9], [16, 6, .7]]) lathe(b, x, z, [[r * .8, .2], [r, r * .7], [r * .8, r * 1.3], [r * .35, r * 1.6], [0, r * 1.65]], (k, i) => (i * 7 + k * 5) % 11 === 0 ? '#9a4a4c' : (i + k) % 2 ? '#4d6140' : '#566b47', { sides: 10, smooth: false });
  await finishSite(b, { group, id: 'taean-ongdo-lighthouse', name: '태안 옹도 등대', en: 'Taean Ongdo Lighthouse', gu: '충남 태안군', enGu: 'Taean, Chungnam', town: false, near: 2600, h: 14.6,
    lat: 36.64772, lon: 126.00893, ry: .45, footprint: rect(-20, 20, -14, 16), coll: [[-9.5, 5.5, -5, 4, 4.4], [8.5, 16.5, -8.5, -1, 3.6]],
    notes: 'Stands on the summit of Ongdo island as the elevation data shows it; no building is mapped there. Documented: station of 1907, present tower of 2009, 14 m round white concrete tower with lantern and gallery rising from a museum building of one and a half storeys, focal plane 75 m above the sea, reached by boat only (https://ibiblio.org/lighthouse/krtaea.htm). Building plan, heading, quarters, mast, terrace, planting and lettering are estimates.' });
};

// ---- Yun Bong-gil memorial hall --------------------------------------------------------------------------------------
sites['memorial-yesan-yunbonggil'] = async () => {
  const b = createHeritageBuilder({ seed: 1932, emissive: [.75, .6, .36] });
  const F = 1.35, wall = '#dcd6c8', post = '#a59c8d', stone = '#b7b1a4', wood = '#8b7f70', X = 23.6, Z = 12.2, E = F + 5.3;
  gidan(b, 25, 13.8, F, { depth: -5, len: 3.2, course: .42 }); steps(b, -5, 5, 13.9, F, -1, stone, .34);
  for (const x of [-5.3, 5.3]) addBox(b, x - .3, x + .3, -4, F + .1, 13.8, 17.4, '#c5bfb1');
  const giwaOpt = { pitch: .52, rafter: 1.1, seg: 5, tile: '#4b5054', tile2: '#5d6367', wood: '#8d8273', gable: '#cfc8b9' };
  prism(b, rect(-X, X, -Z, Z), F - .3, E + 1.05, wall, { top: false });
  giwa(b, { ...giwaOpt, hx: 27.1, hz: 15.7, skirt: 8, ey: E, ry: E + 7.8, L: .7, over: 3, curve: 1.12 });
  // raised core with a band of windows and the main hip-and-gable roof
  prism(b, rect(-19.1, 19.1, -7.7, 7.7), E + 1.5, E + 6.6, wall, { top: false });
  windowsAll(b, rect(-19.1, 19.1, -7.7, 7.7), { y0: E + 4.1, floors: 1, fh: 1.9, bay: 2.8, style: 'ribbon', sill: .3, head: .3, glass: '#5b6c70', frame: post, lit: .5 });
  giwa(b, { ...giwaOpt, hx: 21.6, hz: 10.4, rx: 16.6, ey: E + 6, ry: E + 11.4, L: .75, over: 2.4 });
  // concrete frame in the manner of a timber hall: round posts, lintels and bracket arms
  const xs = Array.from({ length: 10 }, (_, i) => -X + i * 2 * X / 9), zs = Array.from({ length: 6 }, (_, i) => -Z + i * 2 * Z / 5);
  for (const s of [-1, 1]) {
    for (const x of xs) { lathe(b, x, s * Z, [[.42, F - .1], [.42, E - .1]], post, { sides: 10 }); addBox(b, x - .16, x + .16, E - .75, E + .05, min(s * Z, s * (Z + 1.5)), max(s * Z, s * (Z + 1.5)), wood, 0, { bottom: true }); addBox(b, x - .9, x + .9, E - .28, E, s * Z - .3, s * Z + .3, wood, 0, { bottom: true }); }
    for (const z of zs.slice(1, -1)) { lathe(b, s * X, z, [[.42, F - .1], [.42, E - .1]], post, { sides: 10 }); addBox(b, min(s * X, s * (X + 1.5)), max(s * X, s * (X + 1.5)), E - .75, E + .05, z - .16, z + .16, wood, 0, { bottom: true }); }
    addBox(b, -X - .5, X + .5, E - 1.25, E - .75, s * Z - .28, s * Z + .28, post, 0, { bottom: true }); addBox(b, s * X - .28, s * X + .28, E - 1.25, E - .75, -Z - .5, Z + .5, post, 0, { bottom: true });
    const f = s > 0 ? wallFrame([X, Z], [-X, Z]) : wallFrame([-X, -Z], [X, -Z]), g = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]), w = f.L / 9, v = g.L / 5;
    for (let i = 0; i < 9; i++) { const u0 = i * w + .7, u1 = (i + 1) * w - .7;
      if (s > 0 && i > 2 && i < 6) { pane(b, f, u0 - .3, u1 + .3, F, E - 1.25, .05, '#6f8489', LIT); for (let k = 0; k <= 4; k++) rib(b, f, u0 - .3 + (u1 - u0 + .6) * k / 4 - .06, u0 - .3 + (u1 - u0 + .6) * k / 4 + .06, F, E - 1.25, .05, .16, '#5e564b', { under: false }); rib(b, f, u0 - .3, u1 + .3, F + 2.4, F + 2.55, .05, .16, '#5e564b', { ends: false }); }
      else if (i % 2 === (s > 0 ? 0 : 1)) lattice(b, f, u0 + .3, u1 - .3, F + .9, E - 1.6, { leaves: 2, step: .62, hex: '#6b5f50', paper: '#9fa9a4' }); }
    for (let i = 0; i < 5; i++) if (i % 2) lattice(b, g, i * v + 1.2, (i + 1) * v - 1.2, F + .9, E - 1.6, { leaves: 2, step: .62, hex: '#6b5f50', paper: '#9fa9a4' });
    rib(b, f, 0, f.L, F, F + .5, 0, .12, stone, { ends: false }); rib(b, g, 0, g.L, F, F + .5, 0, .12, stone, { ends: false });
  }
  addBox(b, -4.1, 4.1, E - 1.32, E - .3, Z + 1.55, Z + 1.7, '#3a332c', 0, { bottom: true }); letters(b, '윤봉길의사기념관', { x: 0, y: E - 1.12, z: Z + 1.7, h: .64, hex: '#e6dfcc', depth: .04 });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = s * (8.5 + k * 3), z = 17.6; flagpole(b, x, z, 9, k ? '#e7ebe4' : '#f4f4f2'); addBox(b, x - .5, x + .5, -4, .3, z - .5, z + .5, stone); }
  await finishSite(b, { group, id: 'memorial-yesan-yunbonggil', name: '예산 윤봉길의사기념관', en: 'Yesan Yun Bong-gil Memorial Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .3, clear: 1,
    lat: 36.686556, lon: 126.651386, ry: -1.3867, footprint: rect(-27.4, 27.4, -16, 16), coll: [[-X - .5, X + .5, -Z - .5, Z + .5, 14], { pts: [-25, -13.8, 25, -13.8, 25, 13.8, -20.5, 13.8, -25, 10], h: F }],
    notes: 'Moved about 830 m from the old entry to the mapped 54 x 31 m building that holds both published positions of the hall, 36.68648,126.65136 (https://www.ktriptips.com/kor/culture/2514045) and 36.68648,126.65141 (https://mom-mom.net/travel/places/6a165cad157d79dbcdf7ec1f). Documented: opened 2001 inside the historic site beside the shrine Chunguisa of 1968 (https://encykorea.aks.ac.kr/Article/E0018016). No source that could be opened describes the building itself, so the tiled two-tier roof, posts, base, colours, west-facing entrance towards the site path and all heights are estimates in the manner of the site. The shrine, birthplace houses and gates are not modelled.' });
};

// ---- Haengdamdo service area ----------------------------------------------------------------------------------------
sites['rest-haengdamdo'] = async () => {
  const b = createHeritageBuilder({ seed: 15, emissive: [.8, .68, .45] });
  const wall = '#dcd9d0', dark = '#7f8583', glass = '#5f7a86', H = 10.4;
  const P = [[59.2, 10.6], [54.8, 7.4], [-46.9, 7.4], [-50.9, 10.8], [-55.2, 9.1], [-56.5, -1.2], [-62.2, -5.4], [-56.2, -27.6], [62.7, -27.6], [64.3, -18], [71.5, -10]];
  prism(b, P, -5, H, wall, { roofHex: '#a4a69f' }); parapet(b, P, H, 1.1, '#e6e4dd', { copeHex: '#c9c8c1' });
  outward(P).forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q), front = abs(p[1] - 7.4) < .1 && abs(q[1] - 7.4) < .1, back = p[1] < -27 && q[1] < -27;
    if (front) for (const [u0, u1] of [[0, 41.6], [59.8, f.L]]) { // glazed shops below, a long window band to the upper floor
      const a = f.at(u0, 0, 0), c = f.at(u1, 0, 0), A = [a[0], a[2]], C = [c[0], c[2]]; windows(b, A, C, { y0: .3, floors: 1, fh: 4.4, bay: 3.4, style: 'curtain', glass, frame: '#e2e2dc', lit: .8, margin: .4 }); windows(b, A, C, { y0: 5.4, floors: 1, fh: 4.4, bay: 3.4, style: 'ribbon', sill: .9, head: .8, glass, frame: dark, lit: .5, margin: .6 });
      rib(b, f, u0, u1, 4.5, 5, 0, 4.2, '#e6e4dd'); rib(b, f, u0 + .2, u1 - .2, 4.38, 4.5, .2, 4, '#b98f62', { ends: false }); const n = round((u1 - u0) / 7); for (let k = 0; k <= n; k++) { const c2 = f.at(u0 + .5 + (u1 - u0 - 1) * k / n, 0, 3.7); tube(b, [[c2[0], -3, c2[2]], [c2[0], 4.5, c2[2]]], .16, '#e2e2dc', { sides: 8 }); }
      for (let k = 0; k < 5; k++) { const u = u0 + 2.2 + k * (u1 - u0 - 6) / 4.6; rib(b, f, u, u + 4.6, 3.45, 4.15, .2, .42, ['#9c5a42', '#4f6f62', '#b08a4a', '#54687c', '#8a4f55'][k], { bucket: LIT }); }
    } else if (f.L > 9) windows(b, p, q, { y0: .3, floors: 2, fh: 5, bay: back ? 5 : 3, style: back ? 'punched' : 'ribbon', sill: 1.3, head: 1, gap: 2, glass, frame: dark, lit: .4 });
    else windows(b, p, q, { y0: .3, floors: 2, fh: 5, bay: 2.2, style: 'curtain', glass, frame: '#e2e2dc', lit: .5, margin: .2 }); });
  // entrance hall in the middle, glazed two storeys high under a shallow curved roof
  const X0 = -5, X1 = 13.2, Zf = 14, M = (X0 + X1) / 2; prism(b, rect(X0, X1, -6, Zf), -5, 11.6, glass, { bucket: GLASS, top: false });
  const f = wallFrame([X1, Zf], [X0, Zf]); for (let i = 0; i <= 8; i++) rib(b, f, f.L * i / 8 - .1, f.L * i / 8 + .1, 0, 11.6, 0, .4, '#e6e6e0', { under: false }); for (const y of [3.3, 5, 11.3]) rib(b, f, 0, f.L, y, y + .3, 0, .3, '#e6e6e0', { ends: false });
  for (let i = 0; i < 8; i++) { pane(b, f, f.L * i / 8 + .14, f.L * (i + 1) / 8 - .14, .1, 3.3, .06, '#7d959c', LIT); if (b.rng() < .6) pane(b, f, f.L * i / 8 + .14, f.L * (i + 1) / 8 - .14, 8.8, 11.2, .06, glass, LIT); }
  sheet(b, (u, v) => { const x = X0 - 1.6 + (X1 - X0 + 3.2) * u; return [x, 11.7 + 2.3 * sin(PI * (.12 + .76 * u)), -8 + (Zf + 11) * v]; }, 14, 1, '#dfe1dd', { thick: .45, underHex: '#c5a57c' });
  { const n = 14, y = u => 11.4 + 2.3 * sin(PI * (.12 + .76 * u)); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, x = u => max(X0, min(X1, X0 - 1.6 + (X1 - X0 + 3.2) * u)); b.pushQuad(GLASS, [x(a), 11.5, Zf], [x(c), 11.5, Zf], [x(c), y(c), Zf], [x(a), y(a), Zf], glass); b.pushQuad(WALL, [x(c), 11.5, -6], [x(a), 11.5, -6], [x(a), y(a), -6], [x(c), y(c), -6], wall); } }
  rib(b, f, 1.4, f.L - 1.4, 5.55, 8.15, .3, .5, '#f0eee6'); letters(b, '행담도휴게소', { x: M, y: 6, z: Zf + .5, h: 1.75, hex: '#2f5f7c', bucket: LIT, depth: .25 });
  // roof plant and the glazed end lanterns
  for (const [x, z, w, d, h] of [[-38, -14, 9, 5, 2.6], [-22, -18, 5, 5, 1.8], [30, -15, 10, 5, 2.6], [46, -18, 5, 4, 1.8], [18, -20, 6, 4, 2]]) { prism(b, rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2), H, H + h, '#b9bab3', { roofHex: '#94978f' }); }
  for (const [x, z] of [[-53, 1], [61, -1]]) { lathe(b, x, z, [[4.6, H], [4.6, 13.4]], '#6f8a94', { sides: 20, bucket: GLASS }); lathe(b, x, z, [[5.3, 13.4], [5.3, 13.8], [0, 15]], '#dfe1dd', { sides: 20 }); flat(b, ellipse(x, z, 5.3, 5.3, 20), 13.4, '#c9c8c1', { up: false }); for (let i = 0; i < 10; i++) { const a = i / 5 * PI; tube(b, [[x + 4.62 * cos(a), H, z + 4.62 * sin(a)], [x + 4.62 * cos(a), 13.4, z + 4.62 * sin(a)]], .1, '#e2e2dc', { sides: 4 }); } }
  // forecourt: paving, tables under parasols, benches and the windmill at the side
  prism(b, rect(-46, 54, 7, 18.5), -4, .12, '#b7b1a5');
  for (const x of [-38, -31, -24, -17, 24, 31, 38]) { tube(b, [[x, .1, 15.2], [x, 2.7, 15.2]], .05, '#8b8f8d', { sides: 5 }); lathe(b, x, 15.2, [[1.6, 2.2], [0, 2.85]], x % 2 ? '#b8ad95' : '#7f9a92', { sides: 8, smooth: false }); lathe(b, x, 15.2, [[0, .72], [.65, .72], [.65, .8], [0, .8]], '#d6d1c4', { sides: 10 }); for (const s of [-1, 1]) addBox(b, x + s * 1.1 - .2, x + s * 1.1 + .2, .1, .5, 14.7, 15.7, '#8f7355'); }
  { const x = 49, z = 14.8; lathe(b, x, z, [[1.9, -3], [1.9, .5], [1.35, 5], [1.2, 5.4]], ['#a59b8b', '#d9d3c5', '#d9d3c5'], { sides: 8, smooth: false }); lathe(b, x, z, [[1.55, 5.4], [.9, 6.6], [0, 7.2]], '#7c4a3b', { sides: 8, smooth: false }); addBox(b, x - .4, x + .4, .1, 2, z + 1.55, z + 1.9, '#6b4d38'); tube(b, [[x, 5.7, z + .6], [x, 5.7, z + 2.1]], .12, '#6b4d38');
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .5, c = cos(a), q = sin(a), Q = (u, v, d = 0) => [x + c * u - q * v, 5.7 + q * u + c * v, z + 2 + d]; b.pushQuad(WALL, Q(.2, -.06), Q(3.4, -.06), Q(3.4, .06), Q(.2, .06), '#6b4d38'); b.pushQuad(WALL, Q(.8, .06), Q(3.3, .06), Q(3.3, .75), Q(.8, .75), '#e4dfd2'); b.pushQuad(WALL, Q(.8, .75, -.02), Q(3.3, .75, -.02), Q(3.3, .06, -.02), Q(.8, .06, -.02), '#cfc9ba'); } }
  for (let i = 0; i < 3; i++) flagpole(b, 16.5 + i * 2.2, 17, 10, ['#f4f4f2', '#e3ebe6', '#e6e9ef'][i]);
  await finishSite(b, { group, id: 'rest-haengdamdo', name: '행담도휴게소', en: 'Haengdamdo Service Area', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2000,
    lat: 36.944766, lon: 126.807558, ry: .5604, footprint: [[60, 12], [15, 14.5], [14, 19], [-6, 19], [-7, 14.5], [-52, 12.5], [-64, -5], [-57.5, -28.6], [64, -28.6], [73, -10]], coll: [{ pts: P.flat(), h: H }, [X0, X1, 7, Zf, 12]],
    notes: 'Outline and heading from the mapped main building (4,516 m2, 134 x 42 m) between the two car parks on the island. Documented: one building for both directions, food halls and shops on the first floor, an outlet on the second, a windmill sculpture at one side (https://www.wassupkorea.com/Travel/discovering-haengdamdo-rest-area-a-unique-coastal-stopover/?page=4). No description of the facade was found: height, glazing, canopy, curved entrance roof, end lanterns, colours, sign and forecourt are estimates shaped by the outline. Shop signs are plain colour panels without brands.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
