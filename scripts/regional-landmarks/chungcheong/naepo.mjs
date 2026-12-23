// West Chungnam (Naepo): Sudeoksa main hall, Haemi fortress gate, provincial office, Yedang bridge and others.
// Outlines and headings come from the mapped buildings, forms from public descriptions listed in the notes.
// Run: node scripts/regional-landmarks/chungcheong/naepo.mjs [id ...]
import { createHeritageBuilder, addBox, addStrut, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { abs, min, max, hypot, PI, cos, sin, round, ceil, floor, sqrt } = Math;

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
  await finishSite(b, { id: 'yesan-sudeoksa-daeungjeon', name: '예산 수덕사 대웅전', en: 'Yesan Sudeoksa Daeungjeon Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .9,
    lat: 36.663288, lon: 126.622679, ry: -.095, footprint: rect(-9.2, 9.2, -8, 8), coll: [[-X - .2, X + .2, -Z - .2, Z + .2, 11], [-8.8, 8.8, -7.1, 7.1, F]],
    notes: 'Place from the mapped roof outline (18 x 15.5 m), ridge line, heading and front eave compared with satellite imagery. Documented: built 1308, 3 bays wide and 4 deep, open gable roof on column-head brackets, eleven purlins, high base of long dressed stones with stairs left and right, three diagonal lattice leaves a bay in front, board door and two windows behind, single lattice door in the front bay of each side, bellied columns, plain ochre plaster with the frame showing on the gables (https://encykorea.aks.ac.kr/Article/E0031276). Column spacing, heights, timber sections, colours and night glow are estimates. Hand-drawn board, no imagery.' });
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
    const K = s * 14, q = (z0, y0, z1, y1, hex, A = a) => { for (let i = 0; i < n; i++) { const x0 = A + (e - A) * i / n, x1 = A + (e - A) * (i + 1) / n, [l, r] = [min(x0, x1), max(x0, x1)]; b.pushQuad(WALL, [l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1], hex); } };
    q(zf + .12, H, zf - .7, H + .02, '#b0a898'); q(zf - .7, H + .02, .2, H, '#a3987c'); q(.2, H, -.6, H - .1, grass); q(-.6, H - .1, -4.2, 2.3, grass, K); 
    { const m = [[-4.2, 2.3], [-8.4, -.2], [-13, -3.6]]; for (let i = 0; i < 2; i++) q(m[i][0], m[i][1], m[i + 1][0], m[i + 1][1], i ? '#74814f' : '#78854f', K); }
    const prof = [[zf + .3, -4], [zf, H], [.2, H], [-.6, H - .1], [-4.2, 2.3], [-8.4, -.2], [-13, -3.6], [-13, -4]]; // cut end of the stretch, stone faced
    for (let i = 1; i + 1 < prof.length; i++) { const t = [prof[0], prof[i], prof[i + 1]].map(([z, y]) => [e, y, z]); b.pushTri(WALL, ...(s > 0 ? t.reverse() : t), '#8d8778'); }
    { // the bank ends short of the gate, there the wall shows its inner stone face with steps along it
      const c = [[-.6, -4], [-.6, H - .1], [-4.2, 2.3], [-8.4, -.2], [-13, -3.6], [-13, -4]]; for (let i = 1; i + 1 < c.length; i++) { const v = [c[0], c[i], c[i + 1]].map(([z, y]) => [K, y, z]); b.pushTri(WALL, ...(s > 0 ? v : v.reverse()), '#8a8474'); }
      const g = s > 0 ? wallFrame([a, -.6], [K, -.6]) : wallFrame([K, -.6], [a, -.6]); pane(b, g, 0, g.L, -4, H - .1, 0, dark); rubble(b, g, H - .12, { bottom: -.6, big: .7 });
      for (let i = 0; i < 15; i++) { const y = H - .1 - (i + 1) * .3, x = s * (B + .1 + i * .44); addBox(b, min(x, x + s * .44), max(x, x + s * .44), -3, y, -2.7, -.62, i % 2 ? '#aaa292' : '#b4ac9c'); }
      addBox(b, min(s * (B - 1.6), s * (B + .1)), max(s * (B - 1.6), s * (B + .1)), HB - .02, HB + .02, -2.7, -.6, '#b4ac9c'); }
    // signal flags along the wall
    const cl = ['#b89a45', '#4a6189', '#9c4c40', '#d8d4c8', '#4c4a52'];
    for (let i = 0; i < 6; i++) { const x = s * (B + 3.4 + i * 4.1), y = H; tube(b, [[x, y - .3, zf - .9], [x, y + 3.3, zf - .9]], .035, '#6b5038', { sides: 5 }); const c = cl[(i + (s > 0 ? 2 : 0)) % 5]; sheet(b, (u, v) => [x + .03 + u * 1.15, y + 2 + v * 1.15 - u * .12, zf - .9 + .09 * sin(u * 6 + i)], 4, 1, c, { thick: .012, underHex: c }); }
  }
  // low parapet of the gate deck and the pavilion of 3 by 2 bays
  pavilion(b, { xs: [-4.7, -1.65, 1.65, 4.7], zs: [-2.75, 0, 2.75].map(z => z - .25), y0: HB + .12, h: 2.75, hx: 7.4, hz: 5.2, rx: 5, rise: 3.3 });
  flat(b, rect(-5.1, 5.1, -3.4, 2.9), HB + .1, '#8a7257'); prism(b, rect(-5.15, 5.15, -3.45, 2.95), HB, HB + .1, '#9c9484', { top: false });
  plaque(b, '鎭南門', 0, HB + 3.05, 3.1, .62, { bg: '#e8e2d2', ink: '#26231f' });
  await finishSite(b, { id: 'seosan-haemieupseong-jinnammun', name: '서산 해미읍성 진남문', en: 'Seosan Haemieupseong Jinnammun Gate', gu: '충남 서산시', enGu: 'Seosan, Chungnam', town: false,
    lat: 36.711495, lon: 126.547414, ry: -.8625, footprint: rect(-32, 32, -7, 6), coll: [-1, 1].flatMap(s => [[aw, B, zi, zf + .3, H], [B, 14, -.6, zf + .3, H], [14, E, -4.2, zf + .3, H]].map(([p, q, ...r]) => [min(s * p, s * q), max(s * p, s * q), ...r])),
    notes: 'Position and heading compared with satellite imagery (gate roof about 15 x 10 m, front of the wall in line on both sides). Stands on the mapped 13.5 x 10.5 m roof outline that stands alone inside the ring road where the street from the town meets the south-west side of the fortress; read as the south gate by its size, position and heading. Documented: arched stone gate with a 3 bay pavilion, stone wall 5 to 6 m high today (https://encykorea.aks.ac.kr/Article/E0062584), two storey gate of arch and pavilion in the old gazetteer (https://dh.aks.ac.kr/Edu/wiki/index.php/서산_해미읍성(瑞山海美邑城)). Arch size, pavilion depth and height, stone pattern, colours, flags and the 31 m of wall modelled on each side are estimates; the rest of the 1.8 km wall is not modelled.' });
};

// Hill of offices: rows run from the high end to the foot of the lawn, each [height, what lies below it, five points: outer and
// inner edge of the left frame, bend, inner and outer edge of the right frame]. 'slot' is an open court cut through the roof.
const HILLS = {
  main: [
    [29, 'white', [[-105.7,-27.7],[-99.3,-25.4],[-29.3,-0.4],[15.2,45.5],[20.7,50.6]]],
    [33, 'teal', [[-105.3,-15.7],[-92.9,-9.3],[-38.4,8.9],[2.5,53.4],[9.8,58.3]]],
    [31.5, 'slot', [[-105.1,-0.5],[-96.9,2.0],[-43.7,19.1],[-5.7,61.6],[1.6,65.3]]],
    [27.5, 'white', [[-112.0,13.8],[-103.8,18.0],[-57.1,38.9],[-18.0,74.7],[-12.0,77.8]]],
    [27, 'green', [[-113.5,16.2],[-106.0,21.6],[-58.6,40.9],[-21.1,77.3],[-14.8,80.3]]],
    [25, 'white', [[-120.6,30.2],[-113.8,33.9],[-67.8,51.1],[-29.3,88.4],[-22.9,87.9]]],
    [24.6, 'slot', [[-122.0,32.8],[-114.8,36.2],[-68.8,53.1],[-31.5,90.4],[-24.8,89.8]]],
    [22, 'white', [[-126.6,42.3],[-118.4,45.6],[-72.9,62.9],[-39.3,96.3],[-33.9,97.8]]],
    [21.6, 'green', [[-128.9,46.5],[-121.1,49.8],[-76.2,65.6],[-42.9,98.9],[-36.9,100.7]]],
    [18.5, 'cliff', [[-137.5,62.8],[-130.2,64.7],[-85.3,81.9],[-52.9,116.5],[-50.2,112.8]]],
    [[-0.5, -3.2], 'tip', [[-173.8,134.4],[-167.8,137.5],[-116.6,137.1],[-75.7,134.4],[-63.8,130.7]]],
  ],
  north: [
    [19, 'white', [[-15.1,-23.3],[-9.7,-25.6],[29.7,-44.9],[71.4,-83.6],[76.1,-87.4]]],
    [23, 'metal', [[-18.9,-33.4],[-16.6,-34.9],[24.3,-53.8],[61.4,-89.0],[65.3,-91.3]]],
    [20, 'slot', [[-25.1,-49.2],[-20.0,-56.1],[13.8,-71.6],[40.2,-97.1],[43.6,-100.2]]],
    [18, 'white', [[-32.1,-60.8],[-26.2,-65.4],[6.9,-82.1],[25.9,-98.8],[29.7,-104.8]]],
    [17.5, 'green', [[-37.5,-65.2],[-32.1,-69.0],[5.0,-85.3],[21.2,-100.7],[24.8,-106.6]]],
    [15, 'cliff', [[-52.2,-77.3],[-45.2,-80.7],[-5.0,-98.2],[5.3,-108.2],[9.3,-112.9]]],
    [[0.4, -0.7], 'tip', [[-76.6,-96.4],[-70.7,-99.5],[-56.8,-111.1],[-42.9,-122.7],[-34.4,-126.9]]],
  ],
  east: [
    [19, 'white', [[89.1,-55.1],[84.7,-51.0],[63.6,-29.6],[53.4,-5.6],[50.8,-2.0]]],
    [22, 'metal', [[101.0,-52.6],[104.4,-49.0],[74.2,-21.4],[68.0,-3.2],[67.3,0.2]]],
    [20.5, 'slot', [[106.5,-51.0],[110.2,-42.3],[80.6,-16.1],[77.9,-7.4],[73.1,1.1]]],
    [18, 'white', [[124.0,-45.5],[122.8,-39.4],[92.0,-8.4],[87.6,3.5],[81.8,9.3]]],
    [17.5, 'green', [[129.1,-44.3],[126.9,-37.0],[95.6,-7.9],[92.0,8.8],[86.9,14.6]]],
    [15.5, 'cliff', [[137.8,-41.3],[135.6,-35.5],[101.4,-2.8],[96.4,14.7],[91.3,19.8]]],
    [[-4.2, -2.4], 'tip', [[193.1,-18.9],[186.5,-14.2],[144.4,7.6],[107.3,29.4],[105.4,37.0]]],
  ],
  west: [
    [18, 'white', [[-133.2,-52.1],[-134.7,-52.1],[-145.5,-14.2],[-159.4,5.1],[-161.0,6.3]]],
    [22, 'metal', [[-144.0,-54.5],[-144.7,-53.7],[-157.9,-17.1],[-171.0,3.5],[-172.6,4.3]]],
    [20, 'white', [[-161.7,-56.8],[-163.7,-53.7],[-173.3,-27.4],[-192.2,-4.2],[-193.4,0.4]]],
    [19.6, 'green', [[-165.9,-59.7],[-167.9,-54.3],[-174.9,-28.8],[-195.0,-4.8],[-196.2,0.3]]],
    [19, 'green', [[-174.9,-67.2],[-176.4,-61.0],[-182.6,-33.2],[-200.1,-4.9],[-201.1,-0.1]]],
    [17, 'white', [[-190.3,-60.5],[-188.8,-54.8],[-196.2,-31.6],[-205.5,-4.6],[-207.3,-0.2]]],
    [16.6, 'green', [[-191.6,-59.7],[-190.3,-52.3],[-197.3,-29.9],[-206.5,-4.4],[-208.4,-0.1]]],
    [14, 'cliff', [[-210.4,-51.3],[-209.6,-46.3],[-215.8,-25.8],[-224.0,-5.7],[-225.9,-0.9]]],
    [[-0.7, 0], 'tip', [[-255.2,-27.0],[-252.9,-25.8],[-266.0,-18.0],[-284.6,-8.5],[-287.7,-4.9]]],
  ],
};
function hillBlock(b, rows, { fh = 4.3, yb = -10, glass = '#6f8790', white = '#e9e7e1' } = {}) {
  const col = { white: '#dfddd6', metal: '#aeb0b2', teal: '#7f9a9b', green: '#7f8558' }, Y = (r, j) => (Array.isArray(r[0]) ? r[0][0] + (r[0][1] - r[0][0]) * j / 4 : r[0]);
  const P = (r, j, d = 0) => [r[2][j][0], Y(r, j) + d, r[2][j][1]], n = rows.length, mid = rows[floor(n / 2)][2][2];
  const up = (q, hex, B = WALL) => { const [p, r, s] = q; b.pushQuad(B, ...((r[2] - p[2]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[2] - p[2]) > 0 ? q : [...q].reverse()), hex); };
  // glass wall under a sloping edge, away from the reference point. a and c are top corners
  const face = (a, c, from, { base = yb, edge = 1.1, band = 1, fins = 1, floor0 = 0, lit = .3 } = {}) => {
    const out = (c[2] - a[2]) * (a[0] - from[0]) - (c[0] - a[0]) * (a[2] - from[1]) > 0; if (!out) [a, c] = [c, a];
    const f = wallFrame([a[0], a[2]], [c[0], c[2]]), m = max(1, round(f.L / 3.6)), w = f.L / m, T = u => a[1] + (c[1] - a[1]) * u / f.L;
    const v = (u0, u1, y0, d, hex, B, k = 0) => b.pushQuad(B, f.at(u1, y0(u1), d), f.at(u0, y0(u0), d), f.at(u0, T(u0) - k, d), f.at(u1, T(u1) - k, d), hex);
    v(0, f.L, () => base, 0, glass, GLASS);
    if (edge) { v(0, f.L, u => T(u) - edge, .35, white, WALL); b.pushQuad(WALL, f.at(0, T(0) - edge, 0), f.at(f.L, T(f.L) - edge, 0), f.at(f.L, T(f.L) - edge, .35), f.at(0, T(0) - edge, .35), '#a5a49e'); }
    for (let k = 0; k < m; k++) for (let y = floor0; y + fh < min(T(k * w), T(k * w + w)) - edge + .6; y += fh) if (b.rng() < lit) pane(b, f, k * w + .15, k * w + w - .15, y + .7, min(y + fh - .5, T(k * w) - edge, T(k * w + w) - edge), .05, glass, LIT);
    if (band) for (let y = floor0 + fh; y < max(T(0), T(f.L)) - edge; y += fh) { const g = u => T(u) - edge > y + .25; let u0 = 0, u1 = f.L; while (u0 < u1 && !g(u0)) u0 += w; while (u1 > u0 && !g(u1)) u1 -= w; if (u1 - u0 > 1) rib(b, f, u0, u1, y - .45, y + .25, 0, .2, '#cbc9c2', { ends: false }); }
    if (fins) for (let k = 1; k < m; k++) { const y = T(k * w) - edge; if (y > floor0 + 2) rib(b, f, k * w - .06, k * w + .06, floor0, y, 0, .3, '#d6d4cd', { under: false }); }
  };
  for (let i = 0; i + 1 < n; i++) {
    const r = rows[i], s = rows[i + 1], k = r[1], last = k === 'cliff', lawn = 5, lid = i ? 1 : .0;
    for (const [o, e] of [[0, 1], [4, 3]]) { // frames that run down both long sides, standing a little above the roof
      const h1 = i ? 1 : 0, A = P(r, o, h1), B = P(r, e, h1), C = P(s, e, s[1] === 'tip' ? .4 : 1), D = P(s, o, s[1] === 'tip' ? .4 : 1); up([A, B, C, D], white);
      face(A, D, mid, { fins: !last }); // outside
      const low = last ? P(s, e, 0)[1] : Y(s, e), t = last ? lawn : k === 'slot' ? .2 : Y(r, e); // inside lip, or the full wall over a court or the lawn
      const q = [[B[0], t - .3, B[2]], [C[0], (k === 'slot' ? .2 : low) - .3, C[2]], C, B], c = [r[2][2], s[2][2]], nx = (C[2] - B[2]), nz = -(C[0] - B[0]), into = nx * ((c[0][0] + c[1][0]) / 2 - B[0]) + nz * ((c[0][1] + c[1][1]) / 2 - B[2]) > 0;
      b.pushQuad(WALL, ...(into ? [q[1], q[0], q[3], q[2]] : q), '#d2d0c9');
      if (last) { const g = [[D[0], yb, D[2]], [C[0], yb, C[2]], C, D]; b.pushQuad(WALL, ...g, white); b.pushQuad(WALL, ...[g[1], g[0], g[3], g[2]], white); }
    }
    for (const [e, c] of [[1, 2], [2, 3]]) {
      if (k === 'slot') { up([P(r, e), P(r, c), P(s, c), P(s, e)].map(p => [p[0], .2, p[2]]), '#6f6e68');
        const m = [(P(r, e)[0] + P(s, c)[0]) / 2, (P(r, e)[2] + P(s, c)[2]) / 2], far = [2 * (P(r, e)[0] + P(r, c)[0]) / 2 - m[0], (P(r, e)[2] + P(r, c)[2]) - m[1]], far2 = [(P(s, e)[0] + P(s, c)[0]) - m[0], (P(s, e)[2] + P(s, c)[2]) - m[1]];
        face(P(r, e), P(r, c), far, { base: .2, edge: .8, fins: 0 }); face(P(s, e), P(s, c), far2, { base: .2, edge: .8, fins: 0 }); }
      else if (last) { const m = r[2][2], g = [P(r, e), P(r, c)].map(p => [p[0], lawn, p[2]]); face(P(r, e), P(r, c), rows[i - 1][2][2], { base: lawn - 2, edge: .9, fins: 0, floor0: lawn - fh }); up([g[0], g[1], P(s, c), P(s, e)], '#9a8f5f'); const [x, z] = [P(s, e), P(s, c)]; for (const q of [[x, z], [z, x]]) b.pushQuad(WALL, [q[0][0], yb, q[0][2]], [q[1][0], yb, q[1][2]], q[1], q[0], '#8d8468'); }
      else { up([P(r, e), P(r, c), P(s, c), P(s, e)], col[k], k === 'teal' ? GLASS : WALL);
        if (k === 'green') { const f = [P(r, e), P(r, c)], g = [P(s, e), P(s, c)]; for (const [[p, q], t] of [[f, .07], [g, .93]]) { const o = t < .5 ? g : f, l = (u, v, w) => [u[0] + (v[0] - u[0]) * w, u[1] + (v[1] - u[1]) * w + .06, u[2] + (v[2] - u[2]) * w], a = t < .5 ? .1 : .1; up([l(p, o[0], 0), l(q, o[1], 0), l(q, o[1], a), l(p, o[0], a)], '#dcdad3'); } } }
    }
    // the joint line of the metal roof
    if (k === 'metal') for (const [e, c] of [[1, 2], [2, 3]]) { const l = (j, w) => { const a = P(r, j), z = P(s, j); return [a[0] + (z[0] - a[0]) * w, a[1] + (z[1] - a[1]) * w + .05, a[2] + (z[2] - a[2]) * w]; }; up([l(e, .42), l(c, .42), l(c, .46), l(e, .46)], '#6d6f71'); }
  }
  // high end
  const t = rows[0]; face(P(t, 0), P(t, 2), rows[1][2][2], { edge: 1.6 }); face(P(t, 2), P(t, 4), rows[1][2][2], { edge: 1.6 });
}
const hillColl = rows => rows.slice(0, -2).map((r, i) => { const s = rows[i + 1]; return { pts: [r[2][0], r[2][2], r[2][4], s[2][4], s[2][2], s[2][0]].flat(), h: min(r[0], s[0]) }; });

// ---- South Chungcheong provincial office ----------------------------------------------------------------------------
sites['civic-chungnam-office'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.7, .6, .4], waterOpts: { rough: .14, metal: .4 } });
  for (const k in HILLS) hillBlock(b, HILLS[k]);
  // bridges between the cores inside the courts
  for (const [x, z, a, w, l, y] of [[-65.8, 20.5, 1.22, 4, 16, 28], [-79, 53.5, 1.22, 3.5, 13, 22], [7.6, -76, -1.1, 5, 13, 16.5], [90, -30.5, .95, 6, 15, 16]]) { const [c, s] = [cos(a), sin(a)], Q = [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); prism(b, Q, .2, y, '#9fb0b5', { bucket: GLASS, roofHex: '#e4e2dc' }); }
  // long roof hall on the lawn of the eastern block
  { const Q = [[148.5, -27.4], [154.5, -23.2], [125.7, 7], [119, 1.2]]; prism(b, Q, -8, 9.4, '#cfc9bb', { roofHex: '#ddd3c2' }); parapet(b, Q, 9.4, .5, '#e4e2dc'); windowsAll(b, Q, { y0: 5.2, floors: 1, fh: 3.8, bay: 3, style: 'ribbon', sill: .6, head: .7, glass: '#5d7078' }); }
  // footbridges over the mall
  for (const [p, q, w, y] of [[[14, 38], [51, 11], 3.4, 5], [[-133.5, -47], [-108, -31], 4, 6], [[52, -56], [66, -34], 3.4, 5]]) { const L = hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * w / 2, nz = (q[0] - p[0]) / L * w / 2, Q = [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]]; prism(b, Q, y - .7, y, '#dcdad3', { bottom: true, roofHex: '#b9b4a8' });
    const O = outward(Q); O.forEach((u, i) => { const v = O[(i + 1) % 4], f = wallFrame(u, v); if (f.L > 6) { pane(b, f, 0, f.L, y, y + 1.1, -.05, '#8fa6ae', GLASS); const g = wallFrame(v, u); pane(b, g, 0, g.L, y, y + 1.1, .05, '#8fa6ae', GLASS); } }); for (const s of [.25, .75]) lathe(b, p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, [[.4, -6], [.4, y - .6]], '#cbc9c2', { sides: 8 }); }
  // main entrance in the bend of the north front of the main block, with the name on the roof edge
  { const [A, B, C] = [HILLS.main[0][2][0], HILLS.main[0][2][2], HILLS.main[0][2][4]], f = wallFrame(A, B), g = wallFrame(B, C), W = f.L;
    rib(b, f, W - 33, W - 3, 5, 5.7, 0, 6.5, '#e9e7e1'); for (const u of [W - 5, W - 14, W - 23, W - 31]) { const p = f.at(u, 0, 5.8); lathe(b, p[0], p[2], [[.35, -4], [.35, 5]], '#d6d4cd', { sides: 10 }); }
    for (let i = 0; i < 9; i++) pane(b, f, W - 7 - i * 3.1, W - 4.2 - i * 3.1, .1, 4.4, .12, '#7d96a0', LIT); rib(b, f, W - 34, W - 2, -5, .05, 0, 9, '#bdb8ad');
    const p = f.at(f.L * .5, 0, .4), d = [(A[0] - B[0]) / f.L, (A[1] - B[1]) / f.L]; letters(b, '충청남도', { x: p[0], y: 24.4, z: p[2], h: 2.6, dir: d, bucket: LIT, hex: '#f3f1ea', depth: .3 });
    rib(b, g, 4, 24, 5, 5.6, 0, 3.5, '#e9e7e1'); }
  for (let i = 0; i < 5; i++) { const x = -4 + i * 3, z = 2 - i * 1.2; flagpole(b, x, z, 13, ['#f4f4f2', '#dfe6ee', '#e4ece0', '#f0eadb', '#e6e6ea'][i]); prism(b, rect(x - .4, x + .4, z - .4, z + .4), -4, .4, '#b8b4aa'); }
  const o = (k, i, j) => HILLS[k][i][2][j];
  await finishSite(b, { id: 'civic-chungnam-office', name: '충청남도청 내포청사', en: 'Chungnam Provincial Government Naepo', gu: '충남 홍성군', enGu: 'Hongseong, Chungnam',
    lat: 36.6596, lon: 126.6737, ry: 0, footprint: [o('west', 8, 4), o('west', 8, 0), o('west', 4, 0), o('west', 0, 0), [-60, -76], o('north', 6, 0), o('north', 6, 4), o('north', 0, 4), o('east', 0, 0), o('east', 6, 0), o('east', 6, 4), [22, 52], o('main', 10, 4), [-90, 138], o('main', 10, 0), [-140, 40], o('west', 0, 4)],
    coll: Object.values(HILLS).flatMap(hillColl),
    notes: 'Position and outline compared with satellite imagery: four separate hill-shaped blocks round an open mall, each climbing from a lawn at its outer end to a high front at the mall, with long roof courts, planted roof strips and pale frames on both sides; the outlines of the mapped buildings agree with the feet of the walls. Documented: called The Great Hill, up to seven storeys and two basements, 22,365 m2 footprint, 104,933 m2 floor area, four buildings (main office, council, annex, culture hall) joined by the Baekje Mall, clustered low hills forming one peak (https://www.chungnam.go.kr/cnportal/main/contents.do?menuNo=500993). Heights of every step, facade grid, glass, court facades, canopy, footbridges, flags and lettering are estimates; which block holds which office is not stated.' });
};

// ---- Yedang lake suspension bridge ----------------------------------------------------------------------------------
// Local x runs along the mapped way from the south-west shore to the north-east one, the tower stands in the middle of the lake.
sites['sky-yesan-yedang-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 402, emissive: [.45, .62, .8] });
  const L = 201, white = '#eceeed', steel = '#c9ced0', deckY = x => 7.3 + 4.2 * (1 - (x / L) ** 2), cabY = x => deckY(x) + 1.5 + (58.5 - deckY(0) - 1.5) * (1 - min(1, abs(x) / 197)) ** 2, cabZ = x => 1.9 + .4 * sin(min(1, abs(x) / 197) * PI);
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
  // tower 64 m high: two slender blades side by side, one on each side of the deck, that close in towards the top
  const leg = [[4.3, -8], [4.25, 4], [4.1, 11], [3.6, 21], [3, 32], [2.45, 43], [2.05, 53]], box = (y, z, w, d) => [[-w, y, z + d], [w, y, z + d], [w, y, z - d], [-w, y, z - d]];
  const loft = R => { for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(WALL, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], i % 2 ? '#dfe3e3' : white); } const T = R[R.length - 1]; b.pushQuad(WALL, ...T, white); };
  for (const s of [-1, 1]) { const top = s < 0 ? 64 : 61, w = y => 1.75 - 1 * max(0, y) / 60; loft([...leg.map(([z, y]) => box(y, s * z, w(y), .95 - .3 * max(0, y) / 60)), box(58.5, s * 1.85, .8, .6), box(top - 2, s * 1.75, .55, .45), box(top, s * 1.7, .15, .15)]);
    for (const x of [-1, 1]) { const q = [[14, 3.95], [44, 2.4]].map(([y, z]) => [x * (w(y) + .03), y, s * z]), v = [[q[0][0], q[0][1], q[0][2] + .1], [q[0][0], q[0][1], q[0][2] - .1], [q[1][0], q[1][1], q[1][2] - .1], [q[1][0], q[1][1], q[1][2] + .1]]; b.pushQuad(LIT, ...(x > 0 ? v : v.reverse()), '#e6edf0'); } }
  for (const [y, z, h] of [[30, 3, .8], [46, 2.2, .7]]) addBox(b, -.6, .6, y, y + h, -z, z, white, 0, { bottom: true });
  // two round viewing decks at the foot of the tower, one on each side, standing on a broad pier
  const D0 = deckY(0), pr = 8.1, pz = 3.2;
  for (const s of [-1, 1]) {
    const y = D0 - (s > 0 ? .02 : .04); lathe(b, 0, s * pz, [[2.6, y - 1.6], [pr - .4, y - .7], [pr, y - .5], [pr, y]], ['#9da3a4', '#aab0b2', white], { sides: 40 }); flat(b, ellipse(0, s * pz, pr, pr, 40), y, '#a88b78');
    lathe(b, 0, s * pz, [[pr - 1.05, y + .015], [pr - 1.25, y + .015]], '#8e735f', { sides: 40 });
    const vis = i => { const a = i / 40 * 2 * PI, x = pr * cos(a), z = s * pz + pr * sin(a); return hypot(x, z + s * pz) > pr && !(abs(z) < 1.9); }; for (let i = 0; i < 40; i++) { if (!vis(i) || !vis(i + 1)) continue; const p = [i, i + 1].map(k => [(pr - .15) * cos(k / 40 * 2 * PI), s * pz + (pr - .15) * sin(k / 40 * 2 * PI)]); for (const h of [.4, .8]) tube(b, p.map(([x, z]) => [x, y + h, z]), .025, steel, { sides: 3 }); tube(b, p.map(([x, z]) => [x, y + 1.18, z]), .06, white, { sides: 4 }); tube(b, [[p[0][0], y, p[0][1]], [p[0][0], y + 1.18, p[0][1]]], .04, steel, { sides: 4 }); const e = [i, i + 1].map(k => [(pr + .02) * cos(k / 40 * 2 * PI), s * pz + (pr + .02) * sin(k / 40 * 2 * PI)]); b.pushQuad(LIT, [e[1][0], y - .35, e[1][1]], [e[0][0], y - .35, e[0][1]], [e[0][0], y - .2, e[0][1]], [e[1][0], y - .2, e[1][1]], '#dfeaf0'); }
    lathe(b, 0, s * 4.2, [[3.6, -9], [3.6, 1.4], [3.2, 1.8], [2.4, 1.8], [2.6, D0 - 1.6]], '#b7b9b5', { sides: 20 });
  }
  // abutments with the anchor blocks and the landing at both ends
  for (const e of [-1, 1]) { const y = deckY(L); for (const [x0, x1, z, t] of [[L, L + 11, 3.2, y], [L + 7, L + 14, 5, 4.6]]) prism(b, rect(min(e * x0, e * x1), max(e * x0, e * x1), -z, z), -8, t, '#b9b6ad', { roofHex: '#a79f92' });
    for (const s of [-1, 1]) { addBox(b, e * (L + 5.5) - 5.4, e * (L + 5.5) + 5.4, y, y + 1.1, s * 3.05 - .1, s * 3.05 + .1, '#cfccc3'); addBox(b, e * L - .35, e * L + .35, y - 1, y + 4.6, s * 2.45 - .3, s * 2.45 + .3, white); }
    addBox(b, e * L - .3, e * L + .3, y + 3.6, y + 4.4, -2.7, 2.7, white, 0, { bottom: true }); letters(b, '예당호출렁다리', { x: e * (L + .31), y: y + 3.72, z: 0, h: .56, dir: [0, -e], hex: '#40606e', depth: .05 }); }
  const dk = +(D0 - .03).toFixed(2), coll = [[-1.6, 1.6, 3.2, 5.2, 30], [-1.6, 1.6, -5.2, -3.2, 30]]; for (const [x, z] of [[4.5, 10.3], [6.7, 8.1], [8, 5]]) coll.push([-x, x, -z, z, dk, null, +(dk - .6).toFixed(2)]); for (let i = 0; i < 50; i++) { const a = -L + i * 2 * L / 50, y = +deckY(a + L / 50).toFixed(2); coll.push([+a.toFixed(2), +(a + 2 * L / 50).toFixed(2), -1.6, 1.6, y, null, +(y - .6).toFixed(2)]); }
  for (const e of [-1, 1]) coll.push([min(e * L, e * (L + 11)), max(e * L, e * (L + 11)), -3.2, 3.2, +deckY(L).toFixed(2)]);
  await finishSite(b, { id: 'sky-yesan-yedang-bridge', lines: true, name: '예산 예당호 출렁다리', en: 'Yesan Yedang Lake Suspension Bridge', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, clear: -150, near: 2600, h: 64,
    lat: 36.63883, lon: 126.80201, ry: 1.17518, footprint: [[-215, -5], [-9, -5], [-9, -12.5], [9, -12.5], [9, -5], [215, -5], [215, 5], [9, 5], [9, 12.5], [-9, 12.5], [-9, 5], [-215, 5]], coll,
    notes: 'Line across the lake from the mapped footway 36.63704,126.80107 to 36.64062,126.80295; its middle lies within 10 m of the published position 36.638858,126.802082 with two suspended spans (https://www.bridgemeister.com/bridge.php?bid=5335). Documented: 402 m long, tower 64 m, 384 hangers, white, timber deck with a steel grating down the middle, tower as the body and head of a stork and cables as its wings, coloured lights along the deck after dark (https://m.seoul.co.kr/news/2019/05/31/20190531033001). Deck height above the water, tower outline, deck width, railings and end portals are estimates. Line of the deck, the tower in the middle with its two slender blades and the two round decks at its foot were compared with satellite imagery.' });
};

// ---- Sapgyoho Ferris wheel ------------------------------------------------------------------------------------------
sites['dangjin-sapgyoho-wheel'] = async () => {
  const b = createHeritageBuilder({ seed: 1503, emissive: [.75, .5, .45] });
  const R = 27.5, Y = 32, N = 36, steel = '#dcdedc', w = 1.5, red = '#c9643f', P = (a, r, z) => [r * sin(a), Y + r * cos(a), z];
  const ring = (r, z, t, hex, B = WALL, n = 72) => tube(b, Array.from({ length: n + 1 }, (_, i) => P(i / n * 2 * PI, r, z)), t, hex, { sides: 4, bucket: B });
  const hue = ['#5f8fc0', '#7fa8cf', '#8f86c4', '#c79ac0', '#d89a96', '#e0b98a', '#8fbf9a', '#6fb0a8'], lit = i => hue[floor(i / N * hue.length)];
  for (const s of [-1, 1]) {
    ring(R, s * w, .15, steel); ring(R - 2, s * w, .1, steel); ring(R * .38, s * w * .85, .1, '#f0f0ec', WALL, 36); ring(R * .7, s * w * .95, .07, steel, WALL, 36); ring(R + .02, s * (w + .18), .07, '#f1d9c8', LIT);
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI, c = (i + 1) / N * 2 * PI, g = (i + 1.5) / N * 2 * PI;
      tube(b, [P(a, 1.2, s * w * .8), P(a, R, s * w)], .07, steel, { sides: 4 }); 
      tube(b, [P(a, R * .4, s * (w + .02)), P(a, R - 2.1, s * (w + .14))], .09, lit(i), { sides: 3, bucket: LIT }); tube(b, [P(c, 1.6, s * (w * .85 + .06)), P(c, R * .38, s * (w * .85 + .06))], .16, '#f2f1ec', { sides: 3, bucket: LIT }); // white fan round the hub
      for (const [p, q] of [[a, c], [c, g]]) tube(b, [P(p, p === a ? R : R - 2, s * w), P(q, p === a ? R - 2 : R, s * w)], .05, steel, { sides: 3 }); }
    // orange lattice stand: two raking legs of four chords each, on wide feet, tied by horizontals and diagonals
    const leg = (e, t, u = 0, v = 0) => { const k = 1 - t; return [e * (13.5 * k + .7 * t) + u * (.8 * k + .25), (Y + .1) * t, s * (4 * k + 2.4 * t) + v * (.55 * k + .2)]; };
    for (const e of [-1, 1]) { for (const u of [-1, 1]) for (const v of [-1, 1]) tube(b, [leg(e, -.06, u, v), leg(e, 0, u, v), leg(e, 1, u, v)], .15, red, { sides: 5 }); for (let k = 0; k < 13; k++) { const a = k / 13, c = (k + 1) / 13; for (const v of [-1, 1]) tube(b, [leg(e, a, k % 2 ? 1 : -1, v), leg(e, c, k % 2 ? -1 : 1, v)], .06, red, { sides: 3 }); for (const u of [-1, 1]) tube(b, [leg(e, a, u, k % 2 ? 1 : -1), leg(e, c, u, k % 2 ? -1 : 1)], .06, red, { sides: 3 }); }
      const q = leg(e, 0); addBox(b, q[0] - 1.6, q[0] + 1.6, -4, .6, q[2] - 1.2, q[2] + 1.2, '#a9a69d'); }
    for (const t of [.24, .46, .66]) for (const v of [-1, 1]) tube(b, [leg(-1, t, 0, v), leg(1, t, 0, v)], .12, red, { sides: 5 });
    for (const [t, u] of [[.02, .24], [.24, .46], [.46, .66]]) for (const e of [-1, 1]) { const m = leg(1, u); tube(b, [leg(e, t), [0, m[1], m[2]]], .1, red, { sides: 4 }); }
    // maintenance ladder up one leg
    for (const o of [-.25, .25]) tube(b, [leg(-1, .02, o + 1.4, 0), leg(-1, .97, o + 1.4, 0)], .035, '#d9d4c6', { sides: 3 });
  }
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI; tube(b, [P(a, R, -w), P(a, R, w)], .07, steel, { sides: 4 }); tube(b, [P(a, R - 2, -w), P(a, R - 2, w)], .05, steel, { sides: 3 }); }
  tube(b, [[0, Y, -3.2], [0, Y, 3.2]], .75, '#b9bcba', { sides: 12 }); for (const s of [-1, 1]) { tube(b, [[0, Y, s * 1.1], [0, Y, s * 1.45]], 2, '#e9e9e4', { sides: 18 }); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, c = (i + 1) / 18 * 2 * PI, z = s * 1.46, f = [[0, Y, z], P(a, 2, z), P(c, 2, z)]; b.pushTri(LIT, ...(s < 0 ? f : [f[0], f[2], f[1]]), i % 2 ? '#e6c5a2' : '#f2efe6'); const g = [[0, Y, s * 3.2], P(a, .75, s * 3.2), P(c, .75, s * 3.2)]; b.pushTri(WALL, ...(s < 0 ? g : [g[0], g[2], g[1]]), '#9a9f9f'); } }
  // round cabins in fairground colours, hanging upright from the rim
  const pal = ['#b5524a', '#d0a24a', '#4f7f9a', '#5f8f6e', '#c8794a', '#8a6fa3'];
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, [x, yr] = P(a, R, 0), c = pal[i % 6], y = yr - 2.6;
    tube(b, [[x, yr, -w], [x, yr, w]], .07, '#8f9594', { sides: 4 }); for (const s of [-1, 1]) tube(b, [[x, yr, s * .1], [x + s * .5, y + 2.05, 0]], .05, '#8f9594', { sides: 3 });
    lathe(b, x, 0, [[.0, y], [.8, y + .04], [1.04, y + .9]], c, { sides: 8 }); lathe(b, x, 0, [[1.02, y + .9], [.96, y + 1.6]], '#91a7ad', { sides: 8, bucket: i % 2 ? LIT : GLASS });
    lathe(b, x, 0, [[1.14, y + 1.58], [.55, y + 2.05], [0, y + 2.15]], i % 2 ? c : '#e2ddcf', { sides: 8 }); for (let k = 0; k < 4; k++) { const t = (k + .5) / 4 * 2 * PI; addBox(b, x + cos(t) - .04, x + cos(t) + .04, y + .88, y + 1.62, sin(t) - .04, sin(t) + .04, c, 0, { top: false }); } }
  // boarding deck under the wheel, steps, railings, ticket booth on the park side
  prism(b, rect(-9, 9, -2.8, 6.4), -4, .72, '#9aa09f', { roofHex: '#8b7a64' }); stairs(b, 3.6, 7.6, 6.4, 0, .72, '#a7aaa7', { n: 4 }); stairs(b, -7.6, -3.6, 6.4, 0, .72, '#a7aaa7', { n: 4 });
  for (const [x0, x1, z0, z1] of [[-9, 9, -2.8, -2.8], [-9, -9, -2.8, 6.4], [9, 9, -2.8, 6.4], [-3.6, 3.6, 6.4, 6.4]]) { for (const y of [1.2, 1.75]) tube(b, [[x0, y, z0], [x1, y, z1]], .04, '#c9a45a', { sides: 4 }); const n = max(1, round(hypot(x1 - x0, z1 - z0) / 1.8)); for (let i = 0; i <= n; i++) tube(b, [[x0 + (x1 - x0) * i / n, .7, z0 + (z1 - z0) * i / n], [x0 + (x1 - x0) * i / n, 1.75, z0 + (z1 - z0) * i / n]], .04, '#c9a45a', { sides: 3 }); }
  const bt = rect(-1.5, 1.5, 9.4, 11.8); prism(b, bt, -4, 2.6, '#d8cdb6'); pane(b, wallFrame([1.5, 11.8], [-1.5, 11.8]), .4, 2.6, 1, 2, .04, '#a9bcc0', LIT); prism(b, rect(-1.9, 1.9, 9, 12.4), 2.6, 2.95, '#a85a4c', { bottom: true }); letters(b, '매표소', { x: 0, y: 2.05, z: 11.82, h: .42, hex: '#6d3a32', depth: .03 });
  await finishSite(b, { id: 'dangjin-sapgyoho-wheel', lines: true, name: '삽교호 대관람차', en: 'Sapgyoho Ferris Wheel', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2600, night: 1.5,
    lat: 36.889616, lon: 126.822192, ry: 3.3516, footprint: rect(-16, 16, -6.5, 13), coll: [[-15.1, -11.9, 2.8, 5.2, 6], [11.9, 15.1, 2.8, 5.2, 6], [-15.1, -11.9, -5.2, -2.8, 6], [11.9, 15.1, -5.2, -2.8, 6], [-9, 9, -2.8, 6.4, .72], [-1.5, 1.5, 9.4, 11.8, 2.9]],
    notes: 'Static wheel. Position, heading and span compared with satellite imagery: the orange lattice stand has its feet about 27 m apart at the southern edge of the amusement park, 40 m south of the earlier guess, the rim measures about 55 to 59 m across and lies nearly east to west, with coloured spokes and a white fan round the hub. Documented: large wheel of the amusement park at Sapgyocheon 3-gil 15, retro and many coloured (https://www.ktriptips.com/kor/tourspot/2718545), LED lights that change colour, rice fields on one side and the sea with Seohae Bridge on the other (https://brunch.co.kr/@qrssa/5050). No published height or cabin count was found, so the 60 m height, 36 cabins, lattice, boarding deck, booth and exact colours are estimates. The changing light is shown as one steady glow.' });
};

// ---- Ongdo lighthouse -----------------------------------------------------------------------------------------------
// Local axes are east and south. The level top of the island with the tower at its south-west end.
sites['taean-ongdo-lighthouse'] = async () => {
  const b = createHeritageBuilder({ seed: 1907, emissive: [1, .86, .55] });
  const white = '#eceae3', shade = '#d8d6ce', glass = '#4c626c', grey = '#a7a59c', G = .35;
  const T = outward([[-26.4, 17.3], [-21.7, 10.6], [-21.7, -1.5], [-19.7, -4.2], [-13.5, -10.8], [-4.2, -15.5], [5.2, -21.3], [10.3, -17.8], [17.7, -17.4], [22.7, -9.6], [25, 2], [19.6, 5.7], [8.3, 13.4], [.5, 17.6], [-7.3, 22.3], [-15.1, 29.7], [-25.2, 20]]);
  prism(b, T, -22, G, '#8d887b', { roofHex: '#b7b3aa' }); { const I = inset(T, -1.6), J = inset(T, -1.9); T.forEach((_, i) => { const j = (i + 1) % T.length; b.pushQuad(WALL, [I[i][0], G + .02, I[i][1]], [J[i][0], G + .02, J[i][1]], [J[j][0], G + .02, J[j][1]], [I[j][0], G + .02, I[j][1]], '#97938a'); }); }
  T.forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q); rubble(b, f, G - .05, { bottom: -4, big: 1.2, d: .05 }); const n = max(1, round(f.L / 2.2)), gate = p[0] > 22 && q[0] > 22 || q[0] > 22 && p[0] > 22;
    if (gate) return; for (let k = 0; k <= n; k++) { const c = f.at(f.L * k / n, 0, -.3); addBox(b, c[0] - .05, c[0] + .05, .3, 1.45, c[2] - .05, c[2] + .05, white, 0, { top: false }); } for (const y of [.85, 1.4]) tube(b, [f.at(0, y, -.3), f.at(f.L, y, -.3)], .04, white, { sides: 4 }); });
  // round lawn with the big earthen jar that gave the island its name
  { const x = 12.6, z = 3.2; lathe(b, x, z, [[5.95, G], [5.95, G + .22], [5.7, G + .22]], '#cfcbc0', { sides: 36 }); flat(b, ellipse(x, z, 5.7, 5.7, 36), G + .2, '#5d7d55'); lathe(b, x - 1.1, z, [[1.5, G + .1], [1.5, G + .5], [0, G + .5]], '#c4c0b5', { sides: 20 }); lathe(b, x - 1.1, z, [[.75, G + .5], [1.25, 1.7], [1.5, 2.7], [1.35, 3.6], [.85, 4.3], [.8, 4.5], [1, 4.7], [.98, 4.82], [.7, 4.8], [.6, 4]], '#e6e3d2', { sides: 24 }); for (const y of [2.1, 3.3]) lathe(b, x - 1.1, z, [[1.49 - abs(y - 2.7) * .16, y], [1.53 - abs(y - 2.7) * .16, y + .06], [1.49 - abs(y - 2.7) * .16, y + .12]], '#b9b59f', { sides: 24 }); }
  // exhibition building round the foot of the tower, straight to the west and rounded to the plaza
  const A = outward([[-14.3, 8.4], [-13.5, 17.7], [-8.5, 19.7], [-3.4, 16.2], [-1.9, 14], [-1.5, 12.3], [-2, 10.6], [-3, 9.2], [-6.5, 7.2]]); prism(b, A, -3, 4.6, white, { roofHex: '#c3b7a2' }); parapet(b, A, 4.6, .8, white, { copeHex: shade });
  A.forEach((p, i) => { const q = A[(i + 1) % A.length], f = wallFrame(p, q); rib(b, f, 0, f.L, G, .9, 0, .08, '#9fa3a2', { ends: false }); rib(b, f, 0, f.L, 4.1, 4.4, 0, .15, shade, { ends: false });
    if (f.L > 5) windows(b, p, q, { y0: .6, floors: 1, fh: 3.4, bay: 2.8, sill: .9, head: .6, gap: 1.3, glass, lit: .4, frame: shade }); else windows(b, p, q, { y0: .4, floors: 1, fh: 3.2, bay: 1.7, style: 'curtain', margin: .12, glass, lit: .7, frame: shade }); });
  { const i = A.findIndex(p => p[0] === -8.5), j = A.findIndex(p => p[0] === -3.4), f = i < j && j - i === 1 ? wallFrame(A[i], A[j]) : wallFrame(A[j], A[i]), c = f.at(f.L / 2, 0, .1), d = f.at(0, 0, 0), e = f.at(f.L, 0, 0); letters(b, '옹도등대', { x: c[0], y: 4.62, z: c[2], h: .62, dir: [(d[0] - e[0]) / f.L, (d[2] - e[2]) / f.L], hex: '#38546b', depth: .06 }); }
  const cx = -10, cz = 13.4, S = 28; // tower 14 m from the ground to the top of the lantern
  lathe(b, cx, cz, [[3.3, 4.6], [3.3, 6.5], [3.5, 6.5], [3.5, 6.8], [2, 6.8]], [white, shade, shade, '#b7b6ae'], { sides: S }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, q = (t, y) => [cx + 3.33 * cos(t), y, cz + 3.33 * sin(t)]; b.pushQuad(LIT, q(a + .22, 5.3), q(a - .22, 5.3), q(a - .22, 6.2), q(a + .22, 6.2), glass); }
  lathe(b, cx, cz, [[2.05, 6.7], [1.8, 10], [1.88, 10.15], [2.7, 10.6], [2.7, 10.85]], [white, white, shade, white], { sides: S }); flat(b, ellipse(cx, cz, 2.7, 2.7, S), 10.85, '#a9aaa5');
  lathe(b, cx, cz, [[1.42, 10.85], [1.42, 11.5]], white, { sides: S }); lathe(b, cx, cz, [[1.34, 11.5], [1.34, 13.1]], '#a9bfc5', { sides: 12, bucket: GLASS }); lathe(b, cx, cz, [[.0, 11.6], [.42, 11.7], [.5, 12.2], [.42, 12.7], [0, 12.8]], '#f0dfae', { sides: 10, bucket: LIT });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; tube(b, [[cx + 1.36 * cos(a), 11.5, cz + 1.36 * sin(a)], [cx + 1.36 * cos(a), 13.1, cz + 1.36 * sin(a)]], .045, white, { sides: 4 }); }
  lathe(b, cx, cz, [[1.62, 13.05], [1.62, 13.25], ...dome(1.5, .8, 13.25, 5)], white, { sides: S }); tube(b, [[cx, 14, cz], [cx, 15, cz]], .05, '#8f9696', { sides: 5 }); lathe(b, cx, cz, [[0, 14.03], [.16, 14.15], [0, 14.35]], white, { sides: 8 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, c = (i + 1) / 20 * 2 * PI, q = (t, y) => [cx + 2.58 * cos(t), y, cz + 2.58 * sin(t)]; tube(b, [q(a, 10.85), q(a, 11.85)], .03, white, { sides: 4 }); for (const y of [11.35, 11.85]) tube(b, [q(a, y), q(c, y)], .03, white, { sides: 4 }); }
  for (const [y, a] of [[7.6, .4], [8.9, 1.4], [8.2, -1.2]]) { const r = 2.05 - (y - 6.7) / 3.3 * .25 + .03, w = .16, q = (t, Y) => [cx + r * cos(t), Y, cz + r * sin(t)]; b.pushQuad(LIT, q(a + w, y), q(a - w, y), q(a - w, y + .8), q(a + w, y + .8), glass); }
  // low machine house beside it with a timber deck as its roof
  { const K = [[-21.3, 16.9], [-18, 14.2], [-12, 20.4], [-15.1, 22.8]]; prism(b, inset(K, .8), -3, 2.4, '#d9d6cb', { roofHex: '#5f6f5e' }); prism(b, K, 2.4, 2.65, '#b08c72', { bottom: true, roofHex: '#bd9a80' }); windowsAll(b, inset(K, .8), { y0: .4, floors: 1, fh: 2.1, bay: 2.4, sill: .7, head: .35, gap: 1.1, glass, lit: .4, frame: shade }); }
  // row of pergolas across the plaza with three white shades
  { const p = [-2.4, -2], q = [14, -13.4], L = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], at = (u, y, v) => [p[0] + d[0] * u - d[1] * v, y, p[1] + d[1] * u + d[0] * v];
    for (const v of [-1.1, 1.1]) { tube(b, [at(0, 2.75, v), at(L, 2.75, v)], .09, '#7a5b42', { sides: 4 }); for (let i = 0; i <= 8; i++) tube(b, [at(L * i / 8, .2, v), at(L * i / 8, 2.75, v)], .08, '#7a5b42', { sides: 5 }); tube(b, [at(.6, .85, v), at(L - .6, .85, v)], .12, '#93745a', { sides: 4 }); }
    for (let i = 0; i <= 26; i++) tube(b, [at(L * i / 26, 2.87, -1.5), at(L * i / 26, 2.87, 1.5)], .05, '#8a6a4f', { sides: 4 }); for (const u of [3.1, 10, 17]) b.pushQuad(WALL, at(u - 1, 3, 1.1), at(u + 1, 3, 1.1), at(u + 1, 3, -1.1), at(u - 1, 3, -1.1), '#efece2'), b.pushQuad(WALL, at(u - 1, 2.98, -1.1), at(u + 1, 2.98, -1.1), at(u + 1, 2.98, 1.1), at(u - 1, 2.98, 1.1), '#d9d6cc'); }
  // paler slabs on the north side
  for (const P of [[[2.9, -16.3], [5.6, -19.6], [10.1, -16.4], [7.5, -13.5]], [[-11.9, -6.9], [-8.6, -10.2], [-4.2, -6.1], [-7.3, -1.5]]]) prism(b, P, G, G + .12, '#c6c5c2');
  // stepped path down the eastern slope between two fields of solar panels
  const gy = x => (x < 26 ? 0 : -4.6 - (x - 26) * .43); // ground along the slope as the elevation data has it
  for (let i = 0; i < 38; i++) { const x = 23 + i, y = G - i * .5, c = -4.2 - (x - 23) * .27; prism(b, rect(x, x + 1.02, c - 1.1, c + 1.1), y - 6, y, i % 2 ? '#aaa79c' : '#b3b0a6'); }
  for (const [z0, z1, s] of [[-11.5, -6.6, 0], [-1.4, 5.4, 1]]) for (let k = 0; k < 6; k++) { const x = 31 + k * 4.9, y = gy(x + 2.4) + 1.3, m = -.28 * (x - 31), Z0 = z0 + m, Z1 = z1 + m, q = [[x, y - .4, Z1], [x + 4.7, y - .4, Z1], [x + 4.7, y + 1.5, Z0], [x, y + 1.5, Z0]]; b.pushQuad(GLASS, ...q, '#2c3c54'); b.pushQuad(WALL, ...q.map(v => [v[0], v[1] - .08, v[2]]).reverse(), '#8c9296');
    for (let i = 1; i < 4; i++) { const u = x + i * 1.175; b.pushQuad(WALL, [u - .03, y - .38, Z1], [u + .03, y - .38, Z1], [u + .03, y + 1.52, Z0], [u - .03, y + 1.52, Z0], '#a9b0b5'); } b.pushQuad(WALL, [x, y + .52, (Z0 + Z1) / 2 + .04], [x + 4.7, y + .52, (Z0 + Z1) / 2 + .04], [x + 4.7, y + .6, (Z0 + Z1) / 2 - .12], [x, y + .6, (Z0 + Z1) / 2 - .12], '#a9b0b5'); for (const u of [x + .6, x + 4.1]) for (const [z, h] of [[Z0 + .5, 1.3], [Z1 - .5, -.3]]) addBox(b, u - .06, u + .06, y - 6, y + h, z - .06, z + .06, '#8c9296', 0, { top: false }); }
  // clipped shrubs along the north and west edge
  for (const [x, z, r] of [[-17, -5.2, .9], [-14.8, -7.4, .8], [-2.5, -13.4, .9], [-.4, -14.8, .75], [14, -14.6, .8], [19.6, -11, .85], [6, 2.4, .7], [5.6, 6.6, .8], [7.3, 9.4, .7], [-19.6, 2, .8], [-19.4, 5.4, .9]]) lathe(b, x, z, [[r * .8, .2], [r, r * .7 + .2], [r * .8, r * 1.3 + .2], [r * .35, r * 1.6 + .2], [0, r * 1.65 + .2]], (k, i) => (i * 7 + k * 5) % 11 === 0 ? '#9a4a4c' : (i + k) % 2 ? '#4d6140' : '#566b47', { sides: 9, smooth: false });
  await finishSite(b, { id: 'taean-ongdo-lighthouse', name: '태안 옹도 등대', en: 'Taean Ongdo Lighthouse', gu: '충남 태안군', enGu: 'Taean, Chungnam', town: false, near: 2600, h: 15,
    lat: 36.64767, lon: 126.0088, ry: 0, footprint: [[-27.4, 17.3], [-22.7, -2], [-14, -12], [5.2, -22.5], [24, -18], [61, -22], [61, 0], [30, 7], [21, 7], [9, 14.6], [-15.1, 31], [-26, 21]], coll: [{ pts: A.flat(), h: 5.4 }, { pts: [-20.3, 16.9, -18, 15.2, -13, 20.4, -15.1, 21.8], h: 2.65 }, [-12, -8, 11.4, 15.4, 11], [10.2, 12.8, 1.9, 4.5, 4.8]],
    notes: 'Position and layout compared with satellite imagery: the level top of the island with the tower at its south-west end beside a building rounded towards the plaza, a low house with a timber coloured roof further west, a round green with a tall pale sculpture to the east, a row of pergolas with three white shades and two dark panel fields down the eastern slope with a path between them; no building is mapped there. Documented: station of 1907, present tower of 2009, 14 m round white concrete tower with lantern and gallery rising from a museum building of one and a half storeys, focal plane 75 m above the sea, reached by boat only (https://ibiblio.org/lighthouse/krtaea.htm). The sculpture as a jar follows the name of the island and is a guess, as are the panels being solar, all heights but the tower, windows, planting and lettering.' });
};

// ---- Yun Bong-gil memorial hall --------------------------------------------------------------------------------------
sites['memorial-yesan-yunbonggil'] = async () => {
  const b = createHeritageBuilder({ seed: 1932, emissive: [.75, .6, .36] });
  const F = 1.2, wall = '#ded9cc', post = '#a2988a', stone = '#b7b1a4', wood = '#7d7062', X = 21.4, Z = 6.6, E = F + 4.9;
  gidan(b, 22.6, 8, F, { depth: -5, len: 3.2, course: .4 }); steps(b, -4.6, 4.6, 8.1, F, -1, stone, .34);
  for (const x of [-4.9, 4.9]) addBox(b, x - .3, x + .3, -4, F + .1, 8, 11.4, '#c5bfb1');
  // the hall: one long plain gable roof of dark tiles
  prism(b, rect(-X, X, -Z, Z), F - .3, E + .7, wall, { top: false });
  const R = giwa(b, { pitch: .42, rafter: .9, seg: 6, tile: '#39443f', tile2: '#48544e', wood: '#8d8273', gable: '#cfc8b9', hx: 23.1, hz: 8.8, ey: E + .25, ry: E + 5.6, L: .45, over: 2.1, curve: 1.15 });
  for (const s of [-1, 1]) { const x = s * X, P = Array.from({ length: 11 }, (_, i) => { const z = (i / 5 - 1) * Z; return [x, R.yF(X, 8.8 - abs(z)) - .3, z]; }); for (let i = 0; i < 10; i++) { const v = [[x, E, P[i + 1][2]], [x, E, P[i][2]], P[i], P[i + 1]]; b.pushQuad(WALL, ...(s > 0 ? v : v.reverse()), wall); }
    const f = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]); bar(b, f, [0, E + .3], [2 * Z, E + .3], .5, .2, post); bar(b, f, [Z - 3.6, E + 2.5], [Z + 3.6, E + 2.5], .36, .2, post); for (const u of [Z - 3.3, Z, Z + 3.3]) bar(b, f, [u, E + .3], [u, E + (u === Z ? 4.8 : 2.7)], .34, .16, post); }
  const xs = Array.from({ length: 10 }, (_, i) => -X + i * 2 * X / 9), zs = [-Z, -Z / 3, Z / 3, Z];
  for (const s of [-1, 1]) {
    for (const x of xs) { lathe(b, x, s * Z, [[.36, F - .1], [.36, E - .1]], post, { sides: 10 }); addBox(b, x - .14, x + .14, E - .65, E + .05, min(s * Z, s * (Z + 1.3)), max(s * Z, s * (Z + 1.3)), wood, 0, { bottom: true }); addBox(b, x - .75, x + .75, E - .26, E, s * Z - .26, s * Z + .26, wood, 0, { bottom: true }); }
    for (const z of zs.slice(1, -1)) lathe(b, s * X, z, [[.36, F - .1], [.36, E + .3]], post, { sides: 10 });
    addBox(b, -X - .4, X + .4, E - 1.1, E - .65, s * Z - .24, s * Z + .24, post, 0, { bottom: true }); addBox(b, s * X - .24, s * X + .24, E - 1.1, E - .65, -Z - .4, Z + .4, post, 0, { bottom: true });
    const f = s > 0 ? wallFrame([X, Z], [-X, Z]) : wallFrame([-X, -Z], [X, -Z]), g = s > 0 ? wallFrame([X, -Z], [X, Z]) : wallFrame([-X, Z], [-X, -Z]), w = f.L / 9, v = g.L / 3;
    if (s > 0) for (let i = 0; i < 9; i++) { const u0 = i * w + .6, u1 = (i + 1) * w - .6;
      if (i > 2 && i < 6) { pane(b, f, u0 - .2, u1 + .2, F, E - 1.1, .05, '#6f8489', LIT); for (let k = 0; k <= 4; k++) rib(b, f, u0 - .2 + (u1 - u0 + .4) * k / 4 - .05, u0 - .2 + (u1 - u0 + .4) * k / 4 + .05, F, E - 1.1, .05, .16, '#5e564b', { under: false }); rib(b, f, u0 - .2, u1 + .2, F + 2.4, F + 2.55, .05, .16, '#5e564b', { ends: false }); }
      else lattice(b, f, u0 + .2, u1 - .2, F + .9, E - 1.4, { leaves: 2, step: .5, hex: '#6b5f50', paper: '#9fa9a4' }); }
    for (let i = 0; i < 3; i += 2) lattice(b, g, i * v + 1, (i + 1) * v - 1, F + .9, E - 1.4, { leaves: 2, step: .5, hex: '#6b5f50', paper: '#9fa9a4' });
    rib(b, f, 0, f.L, F, F + .5, 0, .12, stone, { ends: false }); rib(b, g, 0, g.L, F, F + .5, 0, .12, stone, { ends: false });
  }
  addBox(b, -3.6, 3.6, E - 1.15, E - .25, Z + 1.35, Z + 1.5, '#3a332c', 0, { bottom: true }); letters(b, '윤봉길의사기념관', { x: 0, y: E - .98, z: Z + 1.5, h: .56, hex: '#e6dfcc', depth: .04 });
  // flat-roofed exhibition wing behind, longer to the north, its roof coated bright green
  { const A = [[-28, -15.8], [11, -15.8], [11, -12.8], [18, -12.8], [18, -8], [-23.4, -8], [-23.4, -6.4], [-28, -6.4]]; prism(b, A, -5, 4.4, wall, { roofHex: '#3f8a58' }); parapet(b, A, 4.4, .55, '#d5d0c3', { copeHex: '#bdb8ab' }); windowsAll(b, A, { y0: .3, floors: 1, fh: 3.8, bay: 3.6, sill: 1, head: .8, gap: 1.8, glass: '#5b6c70', frame: post, lit: .35 }); outward(A).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % Q.length]); rib(b, f, 0, f.L, -.6, .5, 0, .1, stone, { ends: false }); });
    for (const z of [-12, -9.4]) tube(b, [[-1, 5.7, z], [11.5, 5.7, z]], .09, '#e4e4df', { sides: 5 }); for (let i = 0; i <= 5; i++) { const x = -1 + i * 2.5; tube(b, [[x, 5.7, -12], [x, 5.7, -9.4]], .07, '#e4e4df', { sides: 4 }); for (const z of [-12, -9.4]) tube(b, [[x, 4.4, z], [x, 5.7, z]], .06, '#e4e4df', { sides: 4 }); } for (const x of [.4, 3.2, 9]) addBox(b, x - .7, x + .7, 4.4, 5.5, -11.2, -10.2, '#d9dad6'); }
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = s * (7.5 + k * 3), z = 11.8; flagpole(b, x, z, 9, k ? '#e7ebe4' : '#f4f4f2'); addBox(b, x - .5, x + .5, -4, .3, z - .5, z + .5, stone); }
  await finishSite(b, { id: 'memorial-yesan-yunbonggil', name: '예산 윤봉길의사기념관', en: 'Yesan Yun Bong-gil Memorial Hall', gu: '충남 예산군', enGu: 'Yesan, Chungnam', town: false, yOff: .3, clear: 1,
    lat: 36.686455, lon: 126.651326, ry: -1.4, footprint: [[-28.8, -18], [24, -18], [24, 12.4], [-24, 12.4], [-24, -5], [-28.8, -5]], coll: [[-X - .4, X + .4, -Z - .4, Z + .4, 10], [-28, 11, -15.8, -8, 4.9], [11, 18, -12.8, -8, 4.9], [-22.6, 22.6, -8, 8, F]],
    notes: 'Position, heading and roof compared with satellite imagery: one plain gable roof of dark tiles about 46 x 17.5 m with its ridge nearly north to south, and a flat bright green roof along its east side that reaches 5 m further north. It stands in the mapped 54 x 31 m outline that holds both published positions of the hall, 36.68648,126.65136 (https://www.ktriptips.com/kor/culture/2514045) and 36.68648,126.65141 (https://mom-mom.net/travel/places/6a165cad157d79dbcdf7ec1f). Documented: opened 2001 inside the historic site beside the shrine Chunguisa of 1968 (https://encykorea.aks.ac.kr/Article/E0018016). No source that could be opened describes the walls, so posts, windows, base, wall colours, the west-facing entrance and all heights are estimates in the manner of the site. The shrine, birthplace houses and gates are not modelled.' });
};

// ---- Haengdamdo service area ----------------------------------------------------------------------------------------
sites['rest-haengdamdo'] = async () => {
  const b = createHeritageBuilder({ seed: 15, emissive: [.8, .68, .45] });
  const wall = '#e4dac4', trim = '#f1ede2', base = '#bfa98a', glass = '#5f7a86', tile = ['#c97f59', '#bf7550', '#cf8761'], ridge = '#a9613f', awn = '#9a6459', E = 6.4;
  const up = (q, hex, B = WALL) => { const [p, r, s] = q; b.pushQuad(B, ...((r[2] - p[2]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[2] - p[2]) > 0 ? q : [...q].reverse()), hex); };
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), down = q => b.pushQuad(WALL, ...((q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) < 0 ? q : [...q].reverse()), '#b7a58c');
  // tiled slope between the eave line p-q and the ridge line r-s (r above q): courses with a small lip, and a closed underside
  const slope = (p, q, r, s, n = 9) => { for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, L = t => [mix(p, s, t), mix(q, r, t)], [A, B] = L(a), [D, C] = L(c), h = .09; A[1] += h; B[1] += h; up([A, B, C, D], tile[(i * 5 + (i >> 1)) % 3]); if (i) { const lo = [[...A], [...B]]; lo[0][1] -= h; lo[1][1] -= h; b.pushQuad(WALL, lo[0], lo[1], B, A, ridge); b.pushQuad(WALL, lo[1], lo[0], A, B, ridge); } }
    const d = v => [v[0], v[1] - .28, v[2]]; down([p, q, r, s].map(d)); for (const [u, v] of [[p, q], [q, r], [s, p]]) { const k = [d(u), d(v), [v[0], v[1] + .09, v[2]], [u[0], u[1] + .09, u[2]]]; b.pushQuad(WALL, ...k, '#e3d5bd'); b.pushQuad(WALL, k[1], k[0], k[3], k[2], '#e3d5bd'); } };
  const cap = (p, q) => tube(b, [p, q].map(v => [v[0], v[1] + .1, v[2]]), .2, ridge, { sides: 6 });
  const tri = (p, q, r, hex = wall) => { b.pushTri(WALL, p, q, r, hex); b.pushTri(WALL, q, p, r, hex); };
  // house with the ridge along x: eaves at zn and zs, ridge at zr
  const long = (x0, x1, zn, zs, zr, ye, yr, { o = .7, gn = .5, gs = .5 } = {}) => { slope([x0 - o, ye, zn - gn], [x1 + o, ye, zn - gn], [x1 + o, yr, zr], [x0 - o, yr, zr]); slope([x0 - o, ye, zs + gs], [x1 + o, ye, zs + gs], [x1 + o, yr, zr], [x0 - o, yr, zr]); cap([x0 - o, yr, zr], [x1 + o, yr, zr]); for (const x of [x0, x1]) tri([x, ye - .2, zn], [x, ye - .2, zs], [x, yr - .2, zr]); };
  // gable that stands across a slope: face at zf, its ridge runs back until it meets the slope at zi
  const cross = (xc, w, zf, zi, zeave, ye, yr, win = 1) => { const s = Math.sign(zf - zi), z1 = zf + s * .5; for (const e of [-1, 1]) slope([xc + e * w, ye, z1], [xc + e * w, ye, zeave], [xc, yr, zi], [xc, yr, z1], 6); cap([xc, yr, z1], [xc, yr, zi]); const f = s > 0 ? wallFrame([xc + w, zf], [xc - w, zf]) : wallFrame([xc - w, zf], [xc + w, zf]);
    tri([xc - w, ye - .2, zf], [xc + w, ye - .2, zf], [xc, yr - .25, zf], trim); pane(b, f, 0, 2 * w, 1, ye, 0, wall); if (win) { pane(b, f, w - 1.1, w + 1.1, ye - .1, ye + 1.9, .06, glass, LIT); rib(b, f, w - 1.3, w + 1.3, ye - .3, ye - .1, 0, .2, trim); for (const u of [w - 1.2, w - .05, w + 1.1]) rib(b, f, u, u + .1, ye - .1, ye + 1.9, .05, .14, trim, { under: false }); } };
  const back = { y0: .2, floors: 2, fh: 3, bay: 4, sill: 1, head: .7, gap: 2.2, glass, frame: trim, lit: .35 };
  const body = (x0, x1, z0, z1, y1 = E, opt = back) => { const P = rect(x0, x1, z0, z1); prism(b, P, -5, y1, wall, { top: false }); outward(P).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % 4]); rib(b, f, 0, f.L, -.5, .9, 0, .08, base, { ends: false }); }); if (opt) windowsAll(b, P, opt); };
  // two outer wings, each with two gables to the north and a taller one to the south
  for (const [x0, x1, g, s] of [[-56.5, -27.3, [-48, -33.5], -37.5], [34.3, 64, [41, 55.5], 45]]) {
    body(x0, x1, -31, 3.5); long(x0, x1, -31, 3.5, -15, E, 14); for (const x of g) cross(x, 4.4, -32, -19, -31, E, 12); cross(s, 4.4, 5, -11, 3.5, E, 12.3);
  }
  // middle range with four light wells at its corners, and two broad gables each way
  body(-27.3, 34.3, -23.4, -7.4); body(-19, 26, -31, 2.4); long(-19, 26, -31, 2.4, -16, E, 13); 
  { const h = z => E + 6.6 * (z < -16 ? (z + 31.5) / 15.5 : (2.9 - z) / 18.9); for (const [x0, x1] of [[-27.3, -19], [26, 34.3]]) { slope([x0, h(-23.2), -23.2], [x1, h(-23.2), -23.2], [x1, 13, -16], [x0, 13, -16], 5); slope([x0, h(-7.6), -7.6], [x1, h(-7.6), -7.6], [x1, 13, -16], [x0, 13, -16], 5); cap([x0, 13, -16], [x1, 13, -16]); for (const [z, s] of [[-23.4, -1], [-7.4, 1]]) { const f = s > 0 ? wallFrame([x1, z], [x0, z]) : wallFrame([x0, z], [x1, z]); pane(b, f, 0, f.L, E - .5, h(z) - .1, 0, trim); } } }
  for (const [x0, x1, z0, z1, hex, B] of [[-27.3, -19, -30.5, -23.4, '#5c5a5a', GLASS], [26, 34.3, -30.5, -23.4, '#9aa09f', WALL], [-27.3, -19, -7.4, 2, '#5c5a5a', GLASS], [26, 34.3, -7.4, 2, '#6f9a5c', WALL]]) { const P = rect(x0, x1, z0, z1); prism(b, P, -5, 5.6, wall, { top: false }); flat(b, P, 5.6, hex, { bucket: B }); parapet(b, P, 5.6, .8, trim); if (z1 > 0) addBox(b, x0, x1, 5.6, 7.6, 1.7, 2.6, trim); }
  for (const x of [-11.8, 18.8]) { cross(x, 6.6, 3, -15.5, 2.4, E, 12.4); cross(x, 6.6, -31.6, -16.5, -31, E, 12.4); }
  // tall central gable from the back court to the entrance
  { const xc = 3.5, w = 8.2, z0 = -35.5, z1 = 8.6, ye = 7.8, yr = 16.4; prism(b, rect(xc - w + .3, xc + w - .3, z0, z1), -5, ye, wall, { top: false }); for (const e of [-1, 1]) slope([xc + e * (w + .4), ye - .3, z0 - .6], [xc + e * (w + .4), ye - .3, z1 + .8], [xc, yr, z1 + .8], [xc, yr, z0 - .6], 11); cap([xc, yr, z0 - .6], [xc, yr, z1 + .8]); for (const z of [z0, z1]) tri([xc - w + .3, ye - .2, z], [xc + w - .3, ye - .2, z], [xc, yr - .3, z], trim);
    const f = wallFrame([xc + w - .3, z1], [xc - w + .3, z1]); pane(b, f, .8, f.L - .8, .1, 4.4, .08, '#7d959c', LIT); for (let i = 0; i <= 7; i++) rib(b, f, .8 + i * (f.L - 1.7) / 7, .9 + i * (f.L - 1.7) / 7, .1, 4.4, .08, .22, trim, { under: false }); 
    const m = f.L / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * PI, c = (i + 1) / 10 * PI, R = 2.1, Y = 11.2; b.pushTri(LIT, f.at(m, Y, .1), f.at(m + R * cos(a), Y + R * sin(a), .1), f.at(m + R * cos(c), Y + R * sin(c), .1), glass); bar(b, f, [m + R * cos(a), Y + R * sin(a)], [m + R * cos(c), Y + R * sin(c)], .22, .3, base); } rib(b, f, m - 2.3, m + 2.3, 11, 11.2, 0, .3, base); rib(b, f, m - .06, m + .06, 11.2, 13.3, .1, .2, trim);
    rib(b, f, 1.6, f.L - 1.6, 7.3, 9.9, 0, .3, '#a5553c'); letters(b, '행담도휴게소', { x: xc, y: 7.75, z: z1 + .3, h: 1.65, hex: '#f6f1e2', bucket: LIT, depth: .2 });
    // white porch with a glazed roof
    for (const x of [-4.3, .9, 6.1, 11.3]) for (const z of [9.6, 14]) lathe(b, x, z, [[.42, -4], [.42, .4], [.3, .5], [.28, 4.4], [.45, 4.8]], trim, { sides: 10 }); prism(b, rect(-4.9, 11.9, 9.1, 9.9), 4.8, 5.5, trim, { bottom: true }); prism(b, rect(-4.9, 11.9, 13.6, 14.5), 4.8, 5.5, trim, { bottom: true }); for (let i = 0; i <= 8; i++) addBox(b, -4.8 + i * 2.05, -4.6 + i * 2.05, 5, 5.5, 9.9, 13.6, trim, 0, { bottom: true }); up([[-4.8, 5.52, 9.9], [11.8, 5.52, 9.9], [11.8, 5.52, 13.6], [-4.8, 5.52, 13.6]], '#a9bdc2', GLASS); down([[-4.8, 5.5, 9.9], [11.8, 5.5, 9.9], [11.8, 5.5, 13.6], [-4.8, 5.5, 13.6]]); }
  // corner turrets with pointed roofs and the round bays at both ends
  for (const [x, z] of [[-52.2, 3], [60, 2.4]]) { lathe(b, x, z, [[4.1, -5], [4.1, .9], [3.8, .95], [3.8, 9]], [base, base, wall], { sides: 8, smooth: false }); for (const y of [1.6, 5.4]) lathe(b, x, z, [[3.86, y], [3.86, y + 2.2]], (k, i) => (i % 2 ? glass : wall), { sides: 16, a0: PI / 16, a1: 2 * PI + PI / 16, bucket: (k, i) => (i % 2 ? LIT : WALL), smooth: false }); lathe(b, x, z, [[3.8, 8.6], [4.9, 8.7]], trim, { sides: 8, smooth: false }); lathe(b, x, z, [[4.9, 8.7], [3.4, 10.9], [1.7, 13.4], [0, 16]], (k, i) => tile[(k + i) % 3], { sides: 8, smooth: false }); lathe(b, x, z, [[.18, 15.6], [.1, 17]], ridge, { sides: 6 }); }
  for (const [x, r, sz, a] of [[-56.5, 7.4, .85, PI / 2], [64, 4.8, 1, -PI / 2]]) { const o = { sides: 12, a0: a, a1: a + PI, sz }; const at = -15 * 1; lathe(b, x, at, [[r, -5], [r, .8]], base, o); lathe(b, x, at, [[r, .8], [r, 3.6]], glass, { ...o, bucket: LIT }); lathe(b, x, at, [[r + .05, 3.6], [r + .05, 4.6], [r + .7, 4.6], [r * .5, 6.8], [0, 8.6]], [wall, trim, tile[0], tile[1]], o); for (let i = 0; i <= 12; i++) { const t = a + PI * i / 12; tube(b, [[x + r * cos(t), .8, at + r * sin(t) * sz], [x + r * cos(t), 3.6, at + r * sin(t) * sz]], .1, trim, { sides: 4 }); } }
  // food stalls under the long lean-to roof on the car park side
  for (const [x0, x1] of [[-49.5, -4.9], [11.9, 55.4]]) {
    const n = round((x1 - x0) / 5.5), w = (x1 - x0) / n, f = wallFrame([x1, 3.5], [x0, 3.5]);
    slope([x0, 4.1, 13.6], [x1, 4.1, 13.6], [x1, 5.7, 3.4], [x0, 5.7, 3.4], 1); up([[x0, 4.22, 13.6], [x1, 4.22, 13.6], [x1, 5.84, 3.4], [x0, 5.84, 3.4]], awn); for (let i = 0; i <= n * 2; i++) up([[x0 + i * w / 2 - .05, 4.26, 13.6], [x0 + i * w / 2 + .05, 4.26, 13.6], [x0 + i * w / 2 + .05, 5.88, 3.4], [x0 + i * w / 2 - .05, 5.88, 3.4]], '#7f5048');
    for (let i = 0; i <= n; i++) { const x = x0 + .3 + i * (w - .6 / n); lathe(b, x, 13, [[.26, -4], [.26, .5], [.17, .6], [.17, 4.1]], trim, { sides: 8 }); }
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u + .3, u + w - .3, .9, 3, .1, '#a8895f', LIT); rib(b, f, u + .2, u + w - .2, .1, .95, 0, .9, i % 2 ? '#8f6b4c' : '#a07a58'); rib(b, f, u + .3, u + w - .3, 3.05, 3.8, .1, .3, ['#9c5a42', '#4f6f62', '#b08a4a', '#54687c', '#8a4f55'][i % 5], { bucket: LIT }); rib(b, f, u - .12, u + .12, 0, 4.6, 0, .3, trim, { under: false }); }
    prism(b, rect(x0, x1, 3.4, 14), -4, .12, '#b5a593');
  }
  // two tiled halls behind, joined by the arched link to the northern car park
  for (const [x0, x1] of [[-25.5, -2], [9.6, 33.5]]) { body(x0, x1, -50, -35.6, 6); long(x0, x1, -50, -35.6, -43, 6, 10.6, { o: .5, gn: .4, gs: .4 }); addBox(b, x0 + 4, x0 + 5, 7, 11.2, -47.4, -46.6, wall); addBox(b, x1 - 5, x1 - 4, 7, 11.2, -47.4, -46.6, wall); }
  prism(b, rect(-1, 8.6, -51.5, -35.5), -5, 5, wall, { top: false }); sheet(b, (u, v) => [-1.4 + 10.4 * u, 5 + 3.2 * sin(PI * u), -52 + 16.6 * v], 12, 1, '#a9adab', { thick: .25 }); { const f = wallFrame([-1, -51.5], [8.6, -51.5]); pane(b, f, .8, 8.8, .1, 4, .08, '#7d959c', LIT); for (let i = 0; i <= 4; i++) rib(b, f, .8 + i * 1.95, .95 + i * 1.95, .1, 4, .08, .2, trim, { under: false }); for (let i = 0; i < 12; i++) { const X = t => -1 + 9.6 * t, Y = t => 4.9 + 3.1 * sin(PI * t), a = i / 12, c = (i + 1) / 12; for (const z of [-51.5, -35.6]) { const q = [[X(a), 4.9, z], [X(c), 4.9, z], [X(c), Y(c), z], [X(a), Y(a), z]]; b.pushQuad(GLASS, ...(z < -40 ? [q[1], q[0], q[3], q[2]] : q), '#8fa3a8'); } } }
  for (const x of [-60, -58, 66]) { const z = x > 0 ? -6 : x + 62; tube(b, [[x, 0, z], [x, 2.6, z]], .05, '#8b8f8d', { sides: 5 }); lathe(b, x, z, [[1.5, 2.1], [0, 2.75]], '#e8e4d8', { sides: 8, smooth: false }); lathe(b, x, z, [[0, .72], [.6, .72], [.6, .8], [0, .8]], '#d6d1c4', { sides: 8 }); }
  await finishSite(b, { id: 'rest-haengdamdo', name: '행담도휴게소', en: 'Haengdamdo Service Area', gu: '충남 당진시', enGu: 'Dangjin, Chungnam', near: 2000,
    lat: 36.944766, lon: 126.807558, ry: .5604, footprint: [[57, 15], [-51, 15], [-58, 8], [-65, -8], [-65, -24], [-57, -33], [-27, -33], [-27, -52], [35, -52], [35, -33], [65, -33], [70, -16], [66, 6]],
    coll: [[-56.5, 64, -31, 3.5, 9], [-4.7, 11.7, -35.5, 8.6, 12], [-25.5, 33.5, -51.5, -35.6, 7], [-56.4, -48, -1, 7, 9], [55.8, 64.2, -1.6, 6.4, 9], [-63.5, -56.5, -21, -9, 6], [64, 68.8, -19.8, -10.2, 6]],
    notes: 'Position and outline compared with satellite imagery: a 120 m long building between the two car parks under terracotta tiled gable roofs, with a tall central cross gable, narrower gables on both wings, light wells, two pointed corner turrets, round bays at the ends, a long lean-to roof on the south side and two tiled halls behind with a grey arched link to the northern car park; main outline also in the map (4,516 m2). Documented: one building for both directions, food halls and shops on the first floor, an outlet on the second (https://www.wassupkorea.com/Travel/discovering-haengdamdo-rest-area-a-unique-coastal-stopover/?page=4). All heights, wall colour, windows, stalls, porch columns and the sign are estimates. Stall signs are plain colour panels without brands. The separate red-roofed house to the west is not modelled.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
