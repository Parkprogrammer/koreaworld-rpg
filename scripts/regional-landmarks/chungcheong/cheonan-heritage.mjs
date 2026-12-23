// Cheonan and Asan: the shrine of Yu Gwan-sun, her rebuilt thatched birthplace, and the scholar's house at the heart of Oeam village.
// Timber halls come from the Wonju builder. Thatch, rubble walls, jars, pond and gates are made here.
// Run: node scripts/regional-landmarks/chungcheong/cheonan-heritage.mjs [id ...]
import { addKoreanPine, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { rect, ellipse, flat, lathe, letters, sheet, toWorld, tube, groundAt, finishSite } from '../../lib/modern-kit.mjs';
import { Kit, C, bay, hall, podium, stairs, wall } from '../gangwon/wonju-hanok.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, abs, min, max, hypot, pow, round, sign, atan2 } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => round(lerp(v, y[i], min(1, max(0, t)))).toString(16).padStart(2, '0')).join(''); };
// Raw ground at local x, z relative to the origin of a site.
function slopeOf(lat, lon, ry) {
  const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0];
  return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; };
}
const STRAW = ['#a98f5c', '#8b744a'], WOOD = '#6f5038', MUD = '#c9b48c';

// ---- thatch ---------------------------------------------------------------------------------------------------------
// Rounded hip of straw: hx, hz half sizes at the eave, r half ridge, thick shaggy edge, rope net and a plaited ridge.
function thatch(k, { hx, hz, r, y, h, t = .42, wx, wz, nu = 36, nv = 6, ropes = 1 }) {
  const e = (u, v, o = 0) => {
    const a = -PI / 2 + u * 2 * PI, c = cos(a), s = sin(a), p = 2 / 4.5, x = sign(c) * pow(abs(c), p), z = sign(s) * pow(abs(s), p);
    return k.w([lerp(x * hx, x * r, v), y + h * (.8 * v + .2 * (1 - (1 - v) ** 2)) + o + .05 * sin(a * 9) * (1 - v), lerp(z * hz, z * .16, v)]);
  };
  const tone = (u, v) => mix(...STRAW, .3 + .3 * sin(u * 97) * cos(v * 23 + u * 31) + .35 * (1 - v) * (sin(u * 211) > .2 ? 1 : .2));
  sheet(k.b, (u, v) => e(u, v), nu, nv, tone);
  const low = (u, v) => { const p = e(u, 0), q = k.w([0, 0, 0]), s = lerp(.965, 1, v); return [q[0] + (p[0] - q[0]) * s, p[1] - t * (1 - v), q[2] + (p[2] - q[2]) * s]; };
  sheet(k.b, low, nu, 1, u => mix('#7d6841', '#5f4d31', .5 + .5 * sin(u * 173)));
  const inn = (u, v) => { const a = -PI / 2 + u * 2 * PI, c = cos(a), s = sin(a), m = max(abs(c), abs(s)), q = k.w([c / m * wx, y - t + .28, s / m * wz]), p = low(u, 0); return p.map((n, i) => lerp(q[i], n, v)); };
  sheet(k.b, inn, 20, 1, '#5a452e');
  if (ropes) {
    // Ropes over the ridge at even steps along the front, a few more round each end.
    const U = [], q = 4.5 / 2, n = max(3, round(2 * hx / ropes)); for (let i = 0; i <= n; i++) { const x = (2 * i / n - 1) * .93, a = Math.acos(sign(x) * pow(abs(x), q)); U.push((a + PI / 2) / (2 * PI), (2.5 * PI - a) / (2 * PI)); }
    U.push(.25, .75, 0, .5); const line = (P, w = .035) => tube(k.b, P, w, '#6f5a38', { sides: 3 });
    for (const u of U) line([0, .45, 1].map(v => e(u % 1, v, .035)));
    for (const v of [.12, .5]) line(Array.from({ length: 21 }, (_, i) => e(i / 20, v, .04)));
  }
  k.beam([-r - .15, y + h + .08, 0], [r + .15, y + h + .08, 0], .5, .26, '#94794a', { ends: 'both' });
  for (let i = 0, n = round(2 * r / .5); i < n; i++) k.beam([-r + 2 * r * i / n, y + h + .22, -.2], [-r + 2 * r * (i + .5) / n, y + h + .22, .2], .1, .07, '#6f5a38', { ends: '' });
}
// Thatched house on low field stones: bx bay widths along the front, d depth, faces as in bay().
function cottage(k, { bx, d, base = .4, colH = 2.1, s, n, e = ['wall'], w = ['wall'], over = .95, end = .8, rise = 1.75, panel = MUD, lod = 1, deep = 3, porch = [], fine = {} }) {
  const W = bx.reduce((a, c) => a + c, 0), X = W / 2, Z = d / 2, P = bx.reduce((a, c) => [...a, a.at(-1) + c], [-X]), y1 = base + colH;
  podium(k, X + .55, Z + .75, base, { plain: true, deep, top: '#a08d6c' });
  const face = (f, at, wd, kinds, z) => kinds.forEach((t, i) => { const a = at[i], c = at[i + 1]; if (t !== 'open') bay(f.at((a + c) / 2, z), t, c - a - .16, base, y1, { lod, wood: WOOD, panel, glow: t === 'door' }); });
  face(k.at(0, 0), P, W, s, Z); face(k.at(0, 0, PI), P.map(v => -v).reverse(), W, n, Z);
  face(k.at(0, 0, PI / 2), e.map((_, i) => -Z + d * i / e.length).concat(Z), d, e, X); face(k.at(0, 0, -PI / 2), w.map((_, i) => -Z + d * i / w.length).concat(Z), d, w, X);
  for (const x of P) for (const z of [-Z, Z]) { k.box(x - .09, x + .09, base, y1, z - .09, z + .09, WOOD); k.box(x - .2, x + .2, base - .06, base + .1, z - .2, z + .2, C.stoneHi); }
  s.forEach((t, i) => { if (t === 'open') { // plank floor and the lit room door behind it
    const a = P[i], c = P[i + 1]; k.box(a, c, base + .25, base + .42, -Z + .1, Z + .1, '#8d6d4a', { skip: '' }); bay(k.at((a + c) / 2, -Z + .3), 'wall', c - a - .1, base + .3, y1, { lod, wood: WOOD, panel }); } });
  for (const i of porch) k.box(P[i] + .1, P[i + 1] - .1, base + .28, base + .4, Z, Z + .55, '#8d6d4a', { skip: '' });
  for (const z of [-Z, Z]) k.beam([-X - .2, y1 + .02, z], [X + .2, y1 + .02, z], .17, .2, WOOD, { ends: 'both' });
  for (const x of [-X, X]) k.beam([x, y1 + .02, -Z], [x, y1 + .02, Z], .17, .2, WOOD, { ends: '' });
  thatch(k, { hx: X + end, hz: Z + over, r: max(.6, X - Z * .5), y: y1 + .22, h: rise, wx: X, wz: Z, ...fine });
  return { X, Z, top: y1 + rise };
}
// Dry field stone wall along [x, z, ground] with rounded stones on top. Outside is the left hand side when walking along it.
function rubble(k, pts, { h = 1.5, t = .7, deep = 2.2, size = .72, rows = 3, both = true } = {}) {
  const tones = ['#8d8576', '#a0988a', '#7a7466', '#978a74', '#6f6d62', '#888b78'], R = k.rng;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0, g0] = pts[i], [x1, z1, g1] = pts[i + 1], L = hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, atan2(-(z1 - z0), x1 - x0)), g = u => lerp(g0, g1, u / L);
    for (const s of both ? [1, -1] : [1]) {
      const q = (P, c) => f.poly(s > 0 ? P : [...P].reverse(), c);
      q([[0, g0 - deep, s * t / 2], [L, g1 - deep, s * t / 2], [L, g1 + h, s * t / 2 * .8], [0, g0 + h, s * t / 2 * .8]], '#4d473c');
      const rn = s > 0 ? rows : rows - 1, sz = s > 0 ? size : size * 1.5;
      for (let j = 0; j < rn; j++) { const n = max(1, round(L / sz));
        for (let m = 0; m < n; m++) { const o = (j % 2) * .5 / n * L, a = min(L, L * m / n + o + R() * .08) + .03, c = min(L, L * (m + 1) / n + o + R() * .08) - .03; if (c - a < .12) continue;
          const y = v => h * v / rn, z = v => s * (t / 2 * lerp(1, .8, v / rn) + .05), J = () => (R() - .5) * .1, col = k.v(tones[Math.floor(R() * 6)], .1), dk = col.map(v => v * .7);
          q([[a, g(a) + y(j) + .02 + J() * .5, z(j)], [c, g(c) + y(j) + .02 + J() * .5, z(j)], [c - .05, g(c) + y(j + 1) - .03 + J(), z(j + 1)], [a + .05, g(a) + y(j + 1) - .03 + J(), z(j + 1)]], [dk, dk, col, col]); } }
    }
    for (let m = 0, n = round(L / size); m < n; m++) { const a = L * m / n, c = L * (m + .96) / n, y = g(a) + h + .1 + R() * .12, col = k.v(tones[Math.floor(R() * 6)], .1), w = t * .42;
      f.poly([[a, g(a) + h - .1, w], [c, g(c) + h - .1, w], [c - .08, y, w * .45], [a + .08, y, w * .45]], col); f.poly([[c, g(c) + h - .1, -w], [a, g(a) + h - .1, -w], [a + .08, y, -w * .45], [c - .08, y, -w * .45]], col);
      f.poly([[a + .08, y, w * .45], [c - .08, y, w * .45], [c - .08, y, -w * .45], [a + .08, y, -w * .45]], col.map(v => v * 1.1)); }
    for (const [u, r] of [[0, 1], [L, 0]]) { const P = [[u, g(u) - deep, t / 2], [u, g(u) + h, t / 2 * .8], [u, g(u) + h, -t / 2 * .8], [u, g(u) - deep, -t / 2]]; f.poly(r ? P : P.reverse(), '#7f786a'); }
  }
}
const jars = (k, x, z, y, n = 6) => { for (let i = 0; i < n; i++) { const s = .62 + k.rng() * .4, [X, Y, Z] = k.w([x + (i % 3) * .75, y, z + Math.floor(i / 3) * .75]); lathe(k.b, X, Z, [[.2 * s, Y], [.38 * s, Y + .35 * s], [.36 * s, Y + .62 * s], [.24 * s, Y + .82 * s], [.3 * s, Y + .84 * s], [.27 * s, Y + .94 * s], [.02, Y + 1 * s]], k.rng() < .5 ? '#4d2f22' : '#5c3a29', { sides: 8 }); } };
// Level court on a slope: stone facing down to the ground, sandy top.
const court = (k, P, y, deep, top = '#b7a585') => { for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; k.poly([[...a.slice(0, 1), y - deep, a[1]], [c[0], y - deep, c[1]], [c[0], y, c[1]], [a[0], y, a[1]]], C.stone); } k.poly(P.map(p => [p[0], y, p[1]]), top); };
const box4 = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

// ---- Yu Gwan-sun shrine, Byeongcheon --------------------------------------------------------------------------------
sites['memorial-cheonan-yugwansun'] = async () => {
  const lat = 36.758849, lon = 127.308815, ry = -2.4176, k = new Kit({ seed: 1919, rough: .84 }), b = k.b, G = slopeOf(lat, lon, ry);
  const front = 14.5, back = -9.8, X = 12.5, yc = .5, yb = 2.3, red = '#83301f';
  // Lower court behind the gate, upper court with the hall, both faced in granite.
  court(k, box4(-X - .5, X + .5, 5.2, front + 1.6), yc, 8, '#b9b0a0'); court(k, box4(-X - .5, X + .5, back - .6, 5.2), yb, 8, '#b3a890');
  for (const s of [0, 1]) for (let r = 0; r < (s ? 3 : 6); r++) for (let i = 0; i < 15; i++) { const w = (2 * X + 1) / 15, a = -X - .5 + w * i + (r % 2 ? .4 : 0), y = (s ? yb : yc) - .42 * r, z = (s ? 5.2 : front + 1.6) + .03; k.poly([[a + .02, y - .4, z], [min(X + .5, a + w) - .02, y - .4, z], [min(X + .5, a + w) - .02, y - .02, z], [a + .02, y - .02, z]], k.v(C.stone, .13)); }
  stairs(k.at(0, 5.25, 0, yc), 4.2, yb - yc, { rise: .17, tread: .32 });
  const zs = front + 1.65, down = G(0, zs + 9); stairs(k.at(0, zs), 5.4, yc, { y0: down - .1, rise: .165, tread: .31 });
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 7; j++) if (abs(i) < 2) k.poly([[i * 1.2 - .57, yc + .015, 7.2 + j * .95 + .92], [i * 1.2 + .57, yc + .015, 7.2 + j * .95 + .92], [i * 1.2 + .57, yc + .015, 7.2 + j * .95], [i * 1.2 - .57, yc + .015, 7.2 + j * .95]], k.v('#c4bcad', .1));
  // Hall: three by two bays under a gabled roof, on a granite base.
  const H = hall(k.at(0, 0, 0, yb), { bx: [3.4, 3.7, 3.4], bz: [4.1, 4.1], base: 1.1, colH: 3.35, over: 2.2, overEnd: 1.95, rise: 3.5, kind: 'matbae', bracket: 'ik', painted: true, colCol: red, beamCol: C.green, wood: red, panel: '#cbbfa6', gable: '#8a4a38', r: .23, podiumOut: 1.25, podium: true,
    faces: { s: ['door', 'door', 'door'], n: 'wall', e: ['wall', 'wall'], w: ['wall', 'wall'] }, glow: ['s0', 's1', 's2'], steps: [{ side: 's', at: 0, w: 3.4 }], deep: 1, pitch: .4, rows: 3, sides: 10 });
  const yt = yb + 1.1 + 3.35; k.box(-1.25, 1.25, yt - .2, yt + .75, H.Z + .55, H.Z + .68, '#20221f', { skip: '' }); letters(b, '추모각', { y: yt + .02, z: H.Z + .69, h: .55, hex: '#d8b45c', depth: .03 });
  // Granite incense table and a pair of lanterns.
  k.box(-.9, .9, yc, yc + .12, 9.3, 10.3, C.stoneHi); 
  for (const s of [-1, 1]) lathe(b, s * 6.4, 8.6, [[.5, yc], [.5, yc + .25], [.18, yc + .4], [.16, yc + 1.35], [.42, yc + 1.55], [.3, yc + 1.62], [.3, yc + 2.05], [.62, yc + 2.12], [.2, yc + 2.42], [.05, yc + 2.7]], '#b4ada0', { sides: 6, smooth: false });
  // Three door gate with a raised middle, and the wall with its tiled coping stepping up the hill.
  const g = { bz: [2.6], lod: 1, base: .25, kind: 'matbae', bracket: 'none', podiumOut: .55, painted: true, colCol: red, beamCol: C.green, wood: red, panel: '#cbbfa6', gable: '#8a4a38', r: .17, deep: 1, steps: [], pitch: .4, rows: 2, sides: 7, lift: .1, over: 1.05, overEnd: .6 }, gt = k.at(0, front, 0, yc);
  hall(gt, { ...g, bx: [2.9], colH: 3.15, rise: 1.45, faces: { s: 'open', n: 'open', e: 'open', w: 'open' } });
  for (const s of [-1, 1]) { hall(gt.at(s * 2.85, 0), { ...g, bx: [2.5], colH: 2.45, rise: 1.25, buried: true, faces: { s: 'open', n: 'open', e: s > 0 ? 'wall' : 'open', w: s < 0 ? 'wall' : 'open' } });
    for (const [x, w, h] of [[s * 2.85, 2.2, 2.2]]) bay(gt.at(x, 0), 'board', w, .27, .25 + h, { wood: C.timberDark, panel: red }), bay(gt.at(x, 0, PI), 'board', w, .27, .25 + h, { wood: C.timberDark, panel: red });
    gt.at(s * 1.32, -.05, s * 1.35).box(s > 0 ? -.05 : 0, s > 0 ? 1.25 : 1.3, .3, 3.0, -.05, .05, red, { skip: '' }); }
  const y = z => (z > 5.2 ? yc : yb), W = (P, h = 2.05) => wall(k, P.map(([x, z, q]) => [x, z, q ?? y(z)]), { h, t: .5, seg: 2.4, deep: 1.2, body: '#b5aa94' });
  for (const s of [-1, 1]) { const a = [s * 4.5, front], c = [s * X, front]; W(s > 0 ? [a, c] : [c, a]); const u = [[s * X, front], [s * X, 5.3]], v = [[s * X, 5.2], [s * X, back]]; W(u); W(v); }
  W([[X, back], [-X, back]]);
  for (const [x, z, h] of [[-9.8, 9.5, 6.4], [9.9, 9.2, 5.6], [-10.2, -5.5, 5.2]]) addKoreanPine(b, { x: x, z: z, y: y(z) - .1, scale: h / 5.6, seed: round(h * 10), detail: 'low' });
  await finishSite(b, { id: 'memorial-cheonan-yugwansun', clear: 16, name: '천안 유관순열사기념관', en: 'Yu Gwan-sun Memorial, Cheonan', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', lat, lon, ry, town: false, night: .8,
    footprint: rect(-X - .7, X + .7, back - .8, zs + 9), coll: [[-H.X - 1.2, H.X + 1.2, -H.Z - 1.2, H.Z + 1.2, yb + 1.1], [-H.X, H.X, -H.Z, H.Z, yb + 8], [-X - .5, X + .5, back - .6, 5.2, yb], [-X - .5, X + .5, 5.2, zs, yc], [-X - .3, -4.4, front - .3, front + .3, 2.6], [4.4, X + .3, front - .3, front + .3, 2.6], [-4.2, -1.5, front - .3, front + .3, 4], [1.5, 4.2, front - .3, front + .3, 4], [-X - .3, -X + .3, back, front, 3.6], [X - .3, X + .3, back, front, 3.6], [-X, X, back - .3, back + .3, 3.8]],
    notes: NOTE.shrine });
};
// ---- Birthplace, Yongdu-ri ------------------------------------------------------------------------------------------
sites['ancient-cheonan-yugwansun-birthplace'] = async () => {
  const lat = 36.757179, lon = 127.316777, ry = -1.0308, k = new Kit({ seed: 1902, rough: .92 }), b = k.b, G = slopeOf(lat, lon, ry);
  const y = .95, X = 9.4, L = -8.1, back = -4.6, front = 8.6;
  court(k, box4(L, X, back, front), y, 6, '#b09c78');
  // Field stone facing of the levelled yard, low earth and stone wall on it, brushwood gate at the steps.
  const low = (P, h, o = {}) => rubble(k, P.map(([x, z, q = y]) => [x, z, q]), { h, t: .55, size: .55, rows: 2, deep: .4, ...o });
  for (const [a, c] of [[[X + .02, front], [X + .02, back]], [[L, front + .02], [-1.5, front + .02]], [[1.5, front + .02], [X, front + .02]]]) rubble(k, [[...a, y - 2.6], [...c, y - 2.6]], { h: 2.5, t: .3, size: .55, rows: 6, both: false, deep: 2 });
  low([[L + .3, front - .3], [-1.3, front - .3]], .5); low([[1.3, front - .3], [X - .3, front - .3]], .5); low([[X - .3, front - .3], [X - .3, back + .3]], .5); low([[X - .3, back + .3], [L + .3, back + .3]], .7); low([[L + .3, back + .3], [L + .3, front - .3]], .7);
  stairs(k.at(0, front), 2.4, y, { y0: G(0, front + 2.2) - .1, rise: .17, tread: .34, color: C.stone });
  for (const s of [-1, 1]) { k.cyl(s * 1.25, front - .3, y - .1, y + 1.75, .08, .07, 6, WOOD); }
  { const d = k.at(-1.2, front - .35, 1.15, y); for (let i = 0; i < 11; i++) d.beam([.1 + i * .2, .12, 0], [.13 + i * .2, 1.35 + .12 * sin(i * 2.3), .02], .06, .06, i % 2 ? '#7d6644' : '#6a5437', { ends: '' }); for (const h of [.35, .95]) d.beam([.05, h, .05], [2.2, h, .05], .07, .06, WOOD); }
  // Main house on the mapped 14 x 8 m outline: kitchen, two rooms and an open floor between them.
  const H = cottage(k.at(.0, -.35, 0, y), { bx: [2.7, 2.6, 2.5, 2.6, 1.5], d: 4.3, s: ['board', 'door', 'open', 'door', 'wall'], n: ['wall', 'window', 'board', 'window', 'wall'], e: ['wall', 'wall'], w: ['wall', 'board'], porch: [1, 3], over: 1.15, end: .95, rise: 1.9, deep: 1 });
  // Shed of the yard, open to the front, under its own small thatch.
  cottage(k.at(-6.2, 5.1, PI / 2, y), { bx: [2, 1.9], d: 2.1, base: .15, colH: 1.75, s: ['open', 'board'], n: ['wall', 'wall'], over: .6, end: .55, rise: 1.05, deep: 1 });
  jars(k, 6.4, -3.9, y, 0); jars(k, 6.2, 2.9, y, 6); k.box(5.9, 8.3, y, y + .12, 2.5, 4.1, C.stone);
  // Memorial stone with a poem beside the house.
  { const m = k.at(5.6, 6.3, -.25, y); m.box(-1.5, 1.5, 0, .3, -.6, .6, C.stoneHi); m.box(-1.15, 1.15, .3, .62, -.42, .42, C.stone); m.box(-.95, .95, .62, 2.15, -.16, .16, '#55565a');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 1; j++) { const x = .78 - i * .19, t = 1.95, q = 1.0 + .25 * abs(sin(i * 2.1)); m.poly([[x - .025, q, .165], [x + .025, q, .165], [x + .025, t, .165], [x - .025, t, .165]], '#c4c1b8'); } m.box(-1.05, 1.05, 2.15, 2.3, -.24, .24, C.stoneHi); }
  // Millstone, chimney and firewood.
  k.cyl(3.2, 5.6, y, y + .3, .5, .48, 10, C.stone, { cap: true }); k.cyl(-6.9 + 14.2, -1.4, y, y + 2.2, .24, .2, 6, '#8d7a5d', { cap: true });
  for (let i = 0; i < 14; i++) k.beam([-6.1, y + .55 + .17 * Math.floor(i / 5), -2.9 - .17 * (i % 5)], [-4.6, y + .55 + .17 * Math.floor(i / 5), -2.9 - .17 * (i % 5)], .15, .15, '#80633f', { ends: 'both', endCol: '#b59468' });
  await finishSite(b, { id: 'ancient-cheonan-yugwansun-birthplace', name: '천안 아우내 유관순 열사 생가 유적', en: 'Yu Gwan-sun Birthplace Historic Site, Cheonan', gu: '충남 천안시', enGu: 'Cheonan, Chungnam', lat, lon, ry, town: false, night: .8,
    footprint: rect(L - .3, X + .3, back - .3, front + 1.4), coll: [[L, X, back, front, y], [-H.X, H.X, -.35 - H.Z, -.35 + H.Z, y + 4], [-7.3, -5.1, 3.1, 7.1, y + 2.6], [4.1, 7.1, 5.7, 6.9, y + 2.2], [L, -1.3, front - .6, front, y + 1], [1.3, X, front - .6, front, y + 1], [X - .6, X, back, front, y + 1], [L, L + .6, back, front, y + 1], [L, X, back, back + .6, y + 1]],
    notes: NOTE.birth });
};

// ---- Geonjae house, Oeam ----------------------------------------------------------------------------------------------
sites['folk-asan-oeam-village'] = async () => {
  const lat = 36.7304518, lon = 127.01623, ry = -1.181, k = new Kit({ seed: 1869, rough: .88 }), b = k.b, G = slopeOf(lat, lon, ry);
  const level = (x, z, w, d) => max(...[-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => G(x + i * w / 2, z + j * d / 2))));
  const base = { colCol: WOOD, beamCol: WOOD, wood: WOOD, panel: '#d3c8b2', gable: '#cdc1a8', lod: 2, deep: 4, r: .13, sides: 4, pitch: .62, rafters: .7, rows: 2, steps: [], lift: .22 };
  const x0 = -15.5, x1 = 20.5, z0 = -26, z1 = 22, coll = [];
  // Gate range: one long wing with a taller gate bay.
  const yg = level(0, 19, 18, 3) + .05; { const g = k.at(-1.5, 19.6, 0, yg);
    for (const [cx, bx, s, n] of [[-6.1, [2.4, 2.4, 2.4], ['window', 'wall', 'window'], ['door', 'board', 'door']], [5.6, [2.3, 2.3, 2.3, 2.3], ['wall', 'window', 'wall', 'wall'], ['board', 'door', 'board', 'board']]]) {
      const w = bx.length * bx[0]; hall(g.at(cx, 0), { ...base, bx, bz: [2.7], base: .35, colH: 2.25, over: .9, overEnd: .35, rise: 1.35, kind: 'matbae', bracket: 'none', podiumOut: .5, faces: { s: s.map(t => (t === 'wall' ? 'stonewall' : t)), n, e: 'stonewall', w: 'stonewall' } });
      coll.push([-1.5 + cx - w / 2, -1.5 + cx + w / 2, 18.25, 20.95, yg + 4]); }
    hall(g.at(-.75, 0), { ...base, bx: [3.1], bz: [2.7], base: .2, colH: 3.05, over: .95, overEnd: .5, rise: 1.4, kind: 'matbae', bracket: 'none', podiumOut: .4, r: .15, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' } });
    for (const s of [-1, 1]) g.at(-.75 + s * 1.35, -.1).box(-.05, .05, .25, 2.75, -1.4, 0, '#5c422e', { skip: '' }); }
  // Men's hall: five bays by two, hip and gable roof, raised open room at the end near the lane.
  const ys = level(1, 0, 14, 7) + .1; { const s = k.at(1.5, 0, 0, ys);
    const H = hall(s, { ...base, bx: [2.7, 2.5, 2.6, 2.5, 2.4], bz: [2.6, 2.2], base: .75, colH: 2.75, over: 1.35, rise: 2.55, kind: 'paljak', bracket: 'none', podiumOut: 1, r: .15, rows: 3, faces: { s: ['open', 'door', 'open', 'door', 'door'], n: ['open', 'window', 'board', 'window', 'wall'], e: ['wall', 'window'], w: ['open', 'open'] }, steps: [{ side: 's', at: 0, w: 2 }], floor: .5, glow: ['s1', 's3'], lod: 1, sides: 6, pitch: .44, rafters: .75, plasterRidge: true });
    // walls behind the open floors and the rail of the raised room
    const X = H.X, Z = H.Z, y1 = .75; bay(s.at(-X + 2.7, 0, -PI / 2), 'door', 4.5, y1 + .5, y1 + 2.45, { lod: 1, wood: WOOD, panel: base.panel }); bay(s.at(0, -Z + .3), 'door', 2.4, y1 + .5, y1 + 2.45, { lod: 1, wood: WOOD, panel: base.panel });
    for (const [p, q] of [[[-X, 0, Z + .25], [-X + 2.6, 0, Z + .25]], [[-X - .25, 0, -Z], [-X - .25, 0, Z + .25]]]) { const f = .75 + .5; for (const h of [.08, .42]) s.beam([p[0], f + h, p[2]], [q[0], f + h, q[2]], .07, .08, WOOD, { ends: 'both' }); const n = 6; for (let i = 0; i <= n; i++) s.beam([lerp(p[0], q[0], i / n), f, lerp(p[2], q[2], i / n)], [lerp(p[0], q[0], i / n), f + .42, lerp(p[2], q[2], i / n)], .06, .06, WOOD, { ends: '' }); }
    s.box(-X - .3, -X + 2.6, 1.1, 1.24, -Z, Z + .3, '#80603f', { skip: '' });
    s.box(-1.1, 1.1, 2.88, 3.38, Z + .1, Z + .18, '#2b2620', { skip: '' });
    coll.push([1.5 - X - 1, 1.5 + X + 1, -Z - 1, Z + 1, ys + .75], [1.5 - X, 1.5 + X, -Z, Z, ys + 6]); }
  // Women's hall: L plan, open floor in the middle, closing the back court together with the men's hall.
  const ya = level(0, -13, 16, 8) + .1; { const a = k.at(1, -15.5, 0, ya);
    hall(a, { ...base, bx: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5], bz: [2.2, 2.2], base: .6, colH: 2.6, over: 1.2, rise: 2.35, kind: 'paljak', bracket: 'none', podiumOut: .8, faces: { s: ['board', 'door', 'open', 'open', 'door', 'door'], n: ['wall', 'window', 'board', 'board', 'window', 'wall'], e: 'wall', w: 'wall' }, floor: .45, glow: ['s1', 's4'] });
    bay(a.at(0, -1.85), 'board', 4.8, 1.05, 3, { wood: WOOD });
    hall(a.at(-5.7, 6.4, PI / 2), { ...base, bx: [2.5, 2.5, 2.4], bz: [3.4], base: .55, colH: 2.35, over: 1, overEnd: .5, rise: 1.8, kind: 'matbae', bracket: 'none', podiumOut: .5, faces: { s: ['door', 'board', 'door'], n: ['wall', 'window', 'wall'], e: 'wall', w: 'wall' }, glow: ['s0'] });
    coll.push([1 - 7.5, 1 + 7.5, -17.7, -13.3, ya + 6], [-6.5, -3, -12.8, -5.4, ya + 5]); }
  // Storehouses left and right, family shrine at the back right behind its own wall.
  for (const [x, z, r, n, f] of [[14.8, -8.5, -PI / 2, 4, 'board'], [-12.2, 3.2, PI / 2, 3, 'board']]) { const y = level(x, z, 4, n * 2.3) + .05; hall(k.at(x, z, r, y), { ...base, bx: Array(n).fill(2.3), bz: [2.9], base: .35, colH: 2.25, over: .85, overEnd: .5, rise: 1.4, kind: 'matbae', bracket: 'none', podiumOut: .45, faces: { s: f, n: 'stonewall', e: 'stonewall', w: 'stonewall' }, panel: '#cbbd9f', pitch: .7, rafters: 0 }); coll.push([x - 1.45, x + 1.45, z - n * 1.15, z + n * 1.15, y + 4]); }
  const yh = level(14.5, -21, 7, 5) + .1; hall(k.at(14.5, -21.5, 0, yh), { ...base, bx: [1.9, 2, 1.9], bz: [1.4, 2.2], base: .6, colH: 2.3, over: .95, overEnd: .7, rise: 1.75, kind: 'matbae', bracket: 'none', podiumOut: .5, porch: 1, faces: { s: 'door', n: 'wall', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 1.6 }] }); coll.push([11.6, 17.4, -23.3, -19.7, yh + 5]);
  // Back range on the one outline that the map has inside the walls.
  { const y = level(-.4, -25.8, 11, 4) + .05; hall(k.at(-.4, -25.8, 0, y), { ...base, bx: [3.3, 3.3, 3.3], bz: [2.9], base: .3, colH: 2.2, over: .9, overEnd: .6, rise: 1.35, kind: 'matbae', bracket: 'none', podiumOut: .45, faces: { s: 'board', n: 'stonewall', e: 'stonewall', w: 'stonewall' }, pitch: .75, rafters: 0 }); coll.push([-5.4, 4.6, -27.25, -24.35, y + 4]); }
  // Garden of the men's court: pond with a stone bridge, rocks and an old bent pine.
  { const px = 11, pz = 9.5, y = level(px, pz, 6, 5) + .06, P = ellipse(px, pz, 3.4, 2.3, 16).map(([x, z], i) => [x + .35 * sin(i * 2.4), z + .3 * cos(i * 1.7)]);
    flat(b, P, y, '#4d5d50', { bucket: 1 }); P.forEach(([x, z], i) => { const s = .3 + .22 * k.rng(), r = k.at(x, z, i * 1.3); r.box(-s * 1.2, s * 1.2, y - 1.5, y + .22 + s * .6, -s * .8, s * .8, i % 2 ? '#8b8577' : '#777264'); });
    k.at(px, pz, .5).beam([-.2, y + .42, -2.9], [.2, y + .42, 2.9], .9, .2, '#a29b8c', { ends: 'both' });
    for (const [x, z, h] of [[8, 13.4, 1.1], [14.8, 12.9, 1.6], [15.9, 8.4, 1.3], [12.6, 5.6, .9]]) { const Y = G(x, z), r = k.at(x, z, x); r.poly([[-.6, Y - 1, .45], [.6, Y - 1, .45], [.25, Y + h, .1], [-.2, Y + h * .85, .15]], '#8d8778'); r.poly([[.6, Y - 1, .45], [.5, Y - 1, -.5], [.25, Y + h, .1]], '#7b7568'); r.poly([[.5, Y - 1, -.5], [-.6, Y - 1, -.4], [-.2, Y + h * .85, .15], [.25, Y + h, .1]], '#6f6a5e'); r.poly([[-.6, Y - 1, -.4], [-.6, Y - 1, .45], [-.2, Y + h * .85, .15]], '#7f796b'); }
    addKoreanPine(b, { x: 6.4, z: 11.2, y: G(6.4, 11.2) - .1, scale: 6.6 / 5.6, seed: 31, detail: 'low' }); addKoreanPine(b, { x: 17.4, z: 3.6, y: G(17.4, 3.6) - .1, scale: 7.6 / 5.6, seed: 12, detail: 'low' }); addKoreanPine(b, { x: -9.5, z: 13.4, y: G(-9.5, 13.4) - .1, scale: 5.4 / 5.6, seed: 8, detail: 'low' }); }
  jars(k, 9.9, -19, level(10.5, -18.6, 2, 2), 6);
  // Outer walls of field stone along the lanes, following the ground.
  const run = P => P.flatMap((p, i) => { if (i + 1 === P.length) return [p]; const q = P[i + 1], n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / 9)); return Array.from({ length: n }, (_, j) => [lerp(p[0], q[0], j / n), lerp(p[1], q[1], j / n)]); }).map(([x, z]) => [x, z, G(x, z)]);
  const outer = [[-11.3, 20.6], [x0, 20.6], [x0, -12], [-12.6, -17], [-9.5, z0 - 3]], other = [[-9.5, z0 - 3], [x1, z0 - 3], [x1, 20.6], [8.9, 20.6]];
  for (const P of [outer, other]) { const w = run(P); rubble(k, w.reverse(), { h: 1.55, size: .95 }); for (let i = 0; i + 1 < P.length; i++) { const [a, c] = [P[i], P[i + 1]], L = hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L * .35, uz = (c[1] - a[1]) / L * .35; coll.push({ pts: [[a[0] - uz, a[1] + ux], [c[0] - uz, c[1] + ux], [c[0] + uz, c[1] - ux], [a[0] + uz, a[1] - ux]], h: max(G(...a), G(...c)) + 1.6 }); } }
  rubble(k, run([[10, -16.6], [10, -25.5]]), { h: 1.3, size: 1, rows: 2 });
  // Thatched servants' house outside the wall, L plan with the measured bays.
  { const x = -26, z = 3.5, y = level(x, z, 8, 9) + .05, c = k.at(x, z, .5, y);
    cottage(c, { bx: [2.45, 2.25, 2.32, 2.32], d: 2.5, s: ['board', 'door', 'open', 'door'], n: ['wall', 'window', 'board', 'window'], porch: [1], rise: 1.55, over: 1, colH: 2.13, lod: 2, fine: { nu: 28, nv: 4, ropes: 1.6 } });
    cottage(c.at(-3.45, 3.9, PI / 2), { bx: [2.32, 2.3], d: 2.3, s: ['door', 'board'], n: ['wall', 'window'], rise: 1.35, over: .85, end: .7, colH: 2.0, lod: 2, fine: { nu: 28, nv: 4, ropes: 1.6 } });
    const Q = (u, v) => [x + u * cos(.5) + v * sin(.5), z - u * sin(.5) + v * cos(.5)]; coll.push({ pts: [[-4.7, -1.25], [4.7, -1.25], [4.7, 1.25], [-4.7, 1.25]].map(p => Q(...p)), h: y + 3.6 }, { pts: [[-4.6, 1.3], [-2.3, 1.3], [-2.3, 6.2], [-4.6, 6.2]].map(p => Q(...p)), h: y + 3.4 });
    rubble(k, run([Q(1, 7.6), Q(5.9, 7.6), Q(5.9, -2.9), Q(-5.9, -2.9), Q(-6.3, 7.6), Q(-2, 7.6)]), { h: 1.2, size: 1, rows: 2 }); jars(c, 3.6, 3.2, 0, 5); }
  await finishSite(b, { id: 'folk-asan-oeam-village', clear: 6, name: '아산 외암민속마을', en: 'Oeam Folk Village, Asan', gu: '충남 아산시', enGu: 'Asan, Chungnam', lat, lon, ry, town: false, night: .8, maxTris: 18000,
    footprint: [[x0 - .5, 21.6], [x0 - 5, 14], [-35, 14], [-35, -6], [-22, -9], [x0 - .5, -12], [-13.2, -17.4], [-10.2, -29.5], [x1 + .5, -29.5], [x1 + .5, 21.6]], coll, notes: NOTE.oeam });
};

const NOTE = {
  birth: 'Rebuilt thatched birthplace of Yu Gwan-sun in Yongdu-ri. Documented by the City of Cheonan (https://www.cheonan.go.kr/yugwansun/sub03_02_01.do): only an empty plot was left, the thatched house was rebuilt in 1991, and a monument with a poem stands beside it. The tourist office pin (https://www.ktriptips.com/kor/tourspot/2769773) lies 5 m from the mapped 14 x 8 m outline that is used here for place, heading and roof size. That this outline is the house is inferred from the pin. The number and kind of rooms, which side is the front, wall and roof heights, the shed, stone walls, gate, jars, firewood and the shape of the monument are estimates in the manner of central Korean farmhouses, no usable photograph was at hand.', oeam: 'Geonjae house in the middle of Oeam village stands for the whole village, with field stone walls and one thatched servants house. Published: walled compound with gate range, five by two bay hipped and gabled men\'s hall with a raised open room at its west end, L-shaped women\'s hall, storehouses, family shrine, garden with pond, stone bridge and pines, thatched house outside the wall (https://encykorea.aks.ac.kr/Article/E0034329, https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%95%84%EC%82%B0_%EC%99%B8%EC%95%94%EB%A7%88%EC%9D%84_%EA%B1%B4%EC%9E%AC%EA%B3%A0%ED%83%9D). The L plan and main wing bays of 2.45, 2.25, 2.32 and 2.32 m of the thatched house are measured in https://koreascience.kr/article/JAKO201809258121170.pdf. The village has about 60 old houses and 5.3 km of stone walls (https://brunch.co.kr/@6fe5671e95844e0/596). The position is the tourist office pin of the house, https://www.ktriptips.com/kor/tourspot/2822429, in the gap that the map leaves between the lanes. Sources disagree on the heading, south-west or north-west, so it follows the lane between them. The arrangement inside the walls, all other sizes, heights, wall line, roof of the small wings, colours and planting are estimates.',
  shrine: 'Shrine (Chumogak) of the Yu Gwan-sun memorial site in Byeongcheon, not the exhibition hall below it, whose look could not be sourced. Documented by the City of Cheonan (https://www.cheonan.go.kr/yugwansun/sub03_02_01.do): a timber building on a granite base, three bays wide and two deep, gabled roof, 86.58 m2, a wall around it with a three-door gate. Place, heading and the 15 x 13.5 m roof follow the mapped outline that fits this size, uphill from the exhibition hall. That this outline is the shrine, and not the nearby one of 180 m2 to the west, is inferred from the site plan of the city. All heights, bay widths, painted colours, doors, brackets, terraces, stairs, lanterns, trees, wall line and the Korean name board are estimates.',
};

const run = only.length ? only : Object.keys(sites);
for (const id of run) await sites[id]();
