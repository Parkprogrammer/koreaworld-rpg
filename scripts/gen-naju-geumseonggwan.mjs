// Geumseonggwan, main hall of the Naju government guest house: 5 by 4 bays,
// column-head brackets with one step out, double-eaved hipped-gable roof, four
// lattice leaves in each of the three middle bays and two in the end bays, a
// stone terrace in front (encykorea.aks.ac.kr, dh.aks.ac.kr heritage wiki). The
// hall and the gate pavilion Manghwaru stand on their mapped outlines; the two
// wings, all heights, colours and joinery sizes are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1775), id = 'naju-geumseonggwan', G = 4;   // G: ground at the pivot
const C = { post: 0x74392c, stone: 0x9a9488, paper: 0xcfc4a6, frame: 0x57382a, board: 0x6f4534, wall: 0xd2c6ac, dado: 0xa39883, beam: 0x3f6a58, band: 0x6b3429, arm: 0x47705d, arm2: 0x7b4030, tip: 0xc9b283, rafter: 0x3f6656, soffit: 0x4d3a2e, gable: 0x7a3a2c, ceil: 0x4a3b30, motif: [0x8a3a2c, 0xbfa564], glass: 0x3b5564 };

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = wood, light = false, soffit = 0x54402f }) {
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const hipX = z => !hip || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg)), hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), side = hip && ax > hipX(az) + 1e-6, run = side ? hipZ(ax) : az, t = run / Z;
    const s = hip ? Math.max(0, (run - zg) / (Z - zg)) : t, c = !hip ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * (1.3 * t - .3 * t * t) + lift * s * s * Math.min(1, c) ** 3 + lift * (hip ? .35 * Math.min(1, ax / gx) ** 4 * (1 - t) : .5 * (ax / X) ** 3 * (1 - s));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z), put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex), up = (p, d) => [p[0], p[1] + d, p[2]];
  const slope = (len, top, point, sign) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    // Tiles between the rolls: three rows in one piece where the slope is not cut by a hip.
    const whole = i => i >= 0 && i < n && top(-len + i * w) === 0 && top(-len + (i + 1) * w) === 0, start = Array.from({ length: n }, (_, i) => i).findIndex(whole);
    const span = i => !whole(i) ? 1 : (i - start) % 3 ? 0 : whole(i + 2) ? 3 : whole(i + 1) ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, HUE.roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (span(i)) { const e = -len + (i + span(i)) * w, t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      if (!light || sign > 0 && len === X) { const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse); }
    }
  };
  // Fascia, boarded soffit and painted rafters.
  const under = (len, edge) => {
    const n = len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, 0x43302a); addQuad(b, up(p, -.13), up(edge(u0, inset), -.13), up(edge(u1, inset), -.13), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), g = (u + len) / 2 / len * n, j = Math.min(n - 1, g | 0), on = d => { const v = edge(mix(-len, len, j / n), d), w = edge(mix(-len, len, (j + 1) / n), d); return v.map((c, k) => mix(c, w[k], g - j) - (k === 1 ? .13 : 0)); }, p = on(0), q = on(inset), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k) => [o[0] + a[0] * k, o[1] - .015, o[2] + a[2] * k];
      addQuad(b, v(p, -1.4), v(q, -1.4), v(q, 1.4), v(p, 1.4), i % 2 ? rafter : shade(rafter, .8));
    }
  };
  // Ridges: tiles on a lime joint, with a raised end.
  const course = (v, w, h, end = 0) => {
    const d = Math.hypot(v[1][0] - v[0][0], v[1][2] - v[0][2]) || 1, nx = -(v[1][2] - v[0][2]) / d * w / 2, nz = (v[1][0] - v[0][0]) / d * w / 2, c = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, HUE.lime], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), HUE.lime); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), HUE.lime);
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(light && X < 9 ? 2 : 4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(light ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}
// Tapered eight-sided post without end caps.
function post(x, z, y0, y1, r, hex = C.post, n = 7, top = .9) {
  const p = (i, y, q) => { const a = (i + .5) / n * 2 * Math.PI; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; };
  for (let i = 0; i < n; i++) addQuad(b, p(i, y0, r), p(i + 1, y0, r), p(i + 1, y1, r * top), p(i, y1, r * top), hex);
}
// Square foundation stone, open below.
function pad(x, z, y0, y1, r, hex = C.stone) {
  const p = (i, y, q) => [x + (i % 4 === 0 || i % 4 === 3 ? -q : q), y, z + (i % 4 < 2 ? q : -q)];
  for (let i = 0; i < 4; i++) addQuad(b, p(i, y0, r * 1.12), p(i + 1, y0, r * 1.12), p(i + 1, y1, r), p(i, y1, r), hex);
  flat(x - r, x + r, z - r, z + r, y1, hex);
}
// Side frames of a hall centred on (cx, cz).
const sides = (cx, cz, U, W) => [['front', wallFrame('front', W, cx, cz), U], ['back', wallFrame('back', W, cx, cz), U], ['right', wallFrame('right', U, cx, cz), W], ['left', wallFrame('left', U, cx, cz), W]];
const flat = (x0, x1, z0, z1, y, hex, up = 1) => up > 0 ? addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex) : addQuad(b, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex);
// Timber on a wall: face and top only.
function lath(f, u0, u1, y0, y1, d0, d1, hex) { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, 0), f(u0, y1, 0), hex); }
// Lattice leaves: v verticals and h rails over paper, a board panel below.
function leaves(f, u0, u1, y0, y1, n, { v = 4, h = 6, solid = .26, bucket = 0, paperHex = C.paper } = {}) {
  const w = (u1 - u0) / n, m = y0 + (y1 - y0) * solid;
  panel(b, f, u0, u1, y0, y1, .02, C.frame);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .05, c = u0 + (i + 1) * w - .05;
    if (solid) panel(b, f, a + .03, c - .03, y0 + .07, m - .05, .036, C.board);
    panel(b, f, a, c, m, y1 - .06, .034, paperHex, bucket);
    for (let k = 1; k < v; k++) { const u = a + (c - a) * k / v; panel(b, f, u - .016, u + .016, m, y1 - .06, .05, C.frame); }
    for (let k = 1; k < h; k++) { const y = m + (y1 - .06 - m) * k / h; panel(b, f, a, c, y - .016, y + .016, .052, C.frame); }
  }
}
// One storey under a roof. Specs give one letter per bay: o open, l four leaves,
// d two leaves, s window, w plaster, b boards, g glass. U, W: half size on the column lines.
function hall({ cx = 0, cz = 0, U, W, F, P, nx, nz, xs, r = .22, spec = {}, bracket = .7, sets = 1, inner = false, ceil = C.ceil, foot = true, y0 = F, light = false, round = 7, ...rf }) {
  const H = F + P, us = xs || Array.from({ length: nx + 1 }, (_, i) => -U + 2 * U * i / nx), ws = Array.from({ length: nz + 1 }, (_, i) => -W + 2 * W * i / nz);
  us.forEach((u, i) => ws.forEach((w, j) => {
    const edge = i % us.length === 0 || i === us.length - 1 || j === 0 || j === nz; if (!edge && !inner) return;
    post(cx + u, cz + w, y0, H, r, C.post, round);
    if (foot) pad(cx + u, cz + w, y0 - .1, y0 + .16, r * 1.5);
  }));
  flat(cx - U, cx + U, cz - W, cz + W, H + .02, ceil, -1);
    // Height of the roof over a wall, so that the band closes against the boarded eaves.
  const R = { X: U + 1.6, Z: W + 1.6, eave: H + bracket + .1, ridge: H + 3, ...rf }, under = side => { const t = (side === 'front' || side === 'back' ? W : R.hip === false ? 0 : R.zg + (U - R.gx) / (R.X - R.gx) * (R.Z - R.zg)) / R.Z; return R.ridge - (R.ridge - R.eave) * (1.3 * t - .3 * t * t) - .06; };
  R.inset = Math.max(R.inset || 0, R.X - U, R.Z - W) + .03;
  for (const [side, f, half] of sides(cx, cz, U, W)) {
    const line = side === 'front' || side === 'back' ? us : ws, n = line.length - 1, s = spec[side] || 'o'.repeat(n);
    bar(b, f, -half, half, H - .34, H, -.12, .12, C.beam);
    for (let i = 0; i < n; i++) {
      const a = line[i], c = line[i + 1], m = (a + c) / 2, L = c - a, A = a + r * .8, E = c - r * .8;
      if (C.motif) for (const q of BOTH) C.motif.forEach((x, k) => { const u = q < 0 ? a + r + .12 + k * .15 : c - r - .12 - k * .15; panel(b, f, u - .05, u + .05, H - .31, H - .03, .13, x); });
      const t = s[i]; if (t === 'o' || !t) continue;
      if (t !== 'g') panel(b, f, a, c, F, H - .34, 0, jitter(b, C.wall, .03));
      if (t === 'g') { panel(b, f, a, c, F, H - .34, 0, C.glass, C.lit ? GLOW : 0); bar(b, f, a, c, F, F + .3, 0, .06, C.frame); for (let k = 1; k < 4; k++) bar(b, f, a + L * k / 4 - .04, a + L * k / 4 + .04, F + .3, H - .34, 0, .06, C.frame); bar(b, f, a, c, H - 1.1, H - 1.02, 0, .06, C.frame); continue; }
      if (t === 'l' || t === 'd') { const g = t === 'l' ? Math.min(L / 2 - r - .12, 1.9) : Math.min(L / 2 - r - .2, .95); leaves(f, m - g, m + g, F + .16, H - .62, t === 'l' ? 4 : 2, { v: t === 'l' ? 4 : 3, h: 6 }); lath(f, A, E, F, F + .16, 0, .1, C.frame); lath(f, A, E, H - .62, H - .5, 0, .08, C.frame); }
      if (t === 's') { lath(f, A, E, F + 1.1, F + 1.24, 0, .08, C.frame); leaves(f, m - .8, m + .8, F + 1.24, H - .8, 2, { solid: 0, v: 4, h: 5 }); lath(f, A, E, H - .8, H - .68, 0, .08, C.frame); panel(b, f, A, E, F, F + 1.1, .012, C.dado); }
      if (t === 'w') { lath(f, A, E, F + P * .46, F + P * .46 + .14, 0, .06, C.frame); lath(f, A, E, F, F + .14, 0, .08, C.frame); lath(f, m - .07, m + .07, F + .14, F + P * .46, 0, .05, C.frame); }
      if (t === 'b') { lath(f, A, E, F, F + .16, 0, .1, C.frame); const g = Math.min(L / 2 - r - .1, 1.5), q = Math.round(g * 3); panel(b, f, m - g, m + g, F + .16, H - .7, .015, C.soffit); for (let k = 0; k < q; k++) panel(b, f, m - g + 2 * g * k / q + .015, m - g + 2 * g * (k + 1) / q - .015, F + .16, H - .7, .03, jitter(b, C.board, .12)); for (const y of [F + .8, H - 1.4]) panel(b, f, m - g, m + g, y, y + .1, .045, C.frame); }
    }
        if (bracket) {   // boarded band with one bracket on every column, and between them if sets > 1
      panel(b, f, -half, half, H, Math.max(H + bracket, under(side)), 0, C.band);
      for (let i = 0; i < n * sets + 1; i++) {
        const k = Math.min(n - 1, i / sets | 0), u = line[k] + (line[k + 1] - line[k]) * (i / sets - k);
        const h = bracket; if (h < .5) { bar(b, f, u - .1, u + .1, H + h * .3, H + h * .95, 0, .62, C.arm); panel(b, f, u - .075, u + .075, H + h * .38, H + h * .87, .63, C.tip); continue; }
        bar(b, f, u - .11, u + .11, H + h * .08, H + h * .48, 0, .5, C.arm); panel(b, f, u - .08, u + .08, H + h * .13, H + h * .43, .51, C.tip);
        bar(b, f, u - .46, u + .46, H + h * .48, H + h * .66, .3, .5, C.arm2); bar(b, f, u - .11, u + .11, H + h * .62, H + h * .98, 0, .85, C.arm); panel(b, f, u - .08, u + .08, H + h * .67, H + h * .93, .86, C.tip);
      }
    }
  }
    roof({ cx, cz, rafter: C.rafter, soffit: C.soffit, gable: C.gable, light, ...R });
  }
// Railing with a boarded skirt along one side of an upper floor.
function railing(f, u0, u1, y, h = .85) {
  bar(b, f, u0, u1, y + h - .07, y + h, -.05, .05, C.post); bar(b, f, u0, u1, y, y + .08, -.05, .05, C.frame); 
  panel(b, f, u0, u1, y + .08, y + .36, 0, C.board); addQuad(b, f(u1, y + .08, -.01), f(u0, y + .08, -.01), f(u0, y + .36, -.01), f(u1, y + .36, -.01), C.board);
  const n = Math.max(1, Math.round((u1 - u0) / .9)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; panel(b, f, u - .05, u + .05, y + .08, y + h - .07, .055, C.frame); addQuad(b, f(u + .05, y + .43, -.045), f(u - .05, y + .43, -.045), f(u - .05, y + h - .07, -.045), f(u + .05, y + h - .07, -.045), C.frame); }
}
// Name board: dark field, pale frame, letters.
function plaque(f, text, u, y, size, d) {
  const w = size * ([...text].length * 1.04 + .5) / 2; bar(b, f, u - w - .07, u + w + .07, y - size * .3 - .07, y + size * 1.3 + .07, d - .1, d, C.tip); panel(b, f, u - w, u + w, y - size * .3, y + size * 1.3, d + .012, 0x24282a); signText(b, f, text, u, y, size, { d: d + .025, hex: 0xe6dfc8, gap: .12 });
}
const stone = C.stone;
// Coursed stone down to the lowest ground beside it (low), plain below.
function base(x0, x1, z0, z1, y, low, o = {}) {
  stoneBase(b, x0, x1, low, y, z0, z1, { course: .6, block: 2.4, hex: stone, cap: .16, lip: .05, ...o });
  addBox(b, x0 + .04, x1 - .04, low - 1.2, low + .02, z0 + .04, z1 - .04, shade(stone, .7));
}

// Main hall.
const F = G + 1.95;
base(-12.7, 12.7, -9.8, 9.8, F, G - .8);
hall({ U: 11.1, W: 8.3, F, P: 4.7, nx: 5, nz: 4, xs: [-11.1, -7, -2.45, 2.45, 7, 11.1], r: .29, bracket: 1, X: 13.6, Z: 10.8, eave: F + 5.75, ridge: F + 11.4, gx: 7.4, zg: 4.6, lift: .75, pitch: 1.05, seg: 2, inset: 2.3, raf: .8, rh: .62,
  spec: { front: 'dllld', back: 'wwbww', left: 'wssw', right: 'wssw' } });
plaque(wallFrame('front', 8.3), '금성관', 0, F + 4.3, .8, 1);
// Terrace with a flight in front and one on each side of the hall.
const T = F - .3; base(-6.2, 6.2, 9.8, 15.2, T, G - .4);
steps(b, { u: 0, w: 4.6, edge: 15.2, y0: G + .6, y1: T, n: 4, tread: .36, base: G - .3 });
for (const s of BOTH) steps(b, { u: s * 9.2, w: 2.6, edge: 9.8, y0: G + .55, y1: F, n: 5, tread: .34, base: G - .3 });

// Wings, lower than the hall, with open board floors towards the court.
for (const s of BOTH) {
  const cx = s * 22.7, f0 = G + (s < 0 ? 1.45 : .75), U = 7.5, W = 4.4, fl = f0 + .55;
  base(cx - U - .9, cx + U + .9, -W - .9 - 1, W + .9 - 1, f0, G - (s < 0 ? .6 : 1.4));
  hall({ cx, cz: -1, U, W, F: fl, y0: f0, P: 3.1, nx: 5, nz: 3, r: .21, round: 5, foot: false, bracket: .45, X: U + 1.75, Z: W + 1.8, eave: fl + 3.65, ridge: fl + 7, gx: U - 1.1, zg: 2.4, lift: .5, pitch: 1, seg: 1, inset: 1.6, raf: .9, light: true, rh: .45,
    spec: { front: s < 0 ? 'ddooo' : 'ooodd', back: 'wwbww', left: 'www', right: 'www' } });
  // Floor of the open bays, its edge, and the walls seen behind it.
  const x0 = s < 0 ? cx - 1.5 : cx - U, x1 = x0 + 9, f = wallFrame('front', 0, 0, 0);
  flat(x0, x1, -W - 1, W - 1 + .25, fl, 0x76553c); panel(b, f, cx - U, cx + U, fl - .3, fl, W - .75, C.frame);
  panel(b, f, cx - U, cx + U, f0, fl - .3, W - 1.4, 0x3a3029);
  panel(b, f, x0, x1, fl, fl + 3.1, -W - .98, C.wall); for (let i = 0; i < 3; i++) leaves((u, y, d) => [u, y, d - W - .96], x0 + i * 3 + .7, x0 + i * 3 + 2.3, fl + .1, fl + 2.4, 2, { solid: .9, v: 2, h: 1 });
  const q = s < 0 ? x0 : x1; addQuad(b, ...(s < 0 ? [[q, fl, W - 1], [q, fl, -W - 1], [q, fl + 3.1, -W - 1], [q, fl + 3.1, W - 1]] : [[q, fl, -W - 1], [q, fl, W - 1], [q, fl + 3.1, W - 1], [q, fl + 3.1, -W - 1]]), C.wall);
}
plaque(wallFrame('front', 3.4, 22.7), '벽오헌', -3, G + .75 + .55 + 2.75, .5, .2);

// Paved way from the gate to the terrace: a raised middle strip between two lower ones, laid on the slope.
const way = [[17, .62], [24, .52], [32, .12], [40, -.4], [50, -1.1], [60, -1.9], [70, -2.5], [73.5, -2.62]];
for (let i = 1; i < way.length; i++) {
  const [z0, h0] = way[i - 1], [z1, h1] = way[i], n = Math.round((z1 - z0) / 3.4);
  for (let k = 0; k < n; k++) for (const [x0, x1, u] of [[-2.7, -1.02, .1], [-1, 1, .2], [1.02, 2.7, .1]]) {
    const a = z0 + (z1 - z0) * k / n + .02, c = z0 + (z1 - z0) * (k + 1) / n - .02, y = z => G + u + h0 + (h1 - h0) * (z - z0) / (z1 - z0), hex = jitter(b, 0x968f82, .09);
    addQuad(b, [x0, y(c), c], [x1, y(c), c], [x1, y(a), a], [x0, y(a), a], hex);
    if (Math.abs(x0) !== 1.02 || x0 < 0) addQuad(b, [x0, y(a) - .4, a], [x0, y(c) - .4, c], [x0, y(c), c], [x0, y(a), a], shade(0x968f82, .8));
    if (Math.abs(x1) !== 1.02 || x1 > 0) addQuad(b, [x1, y(c) - .4, c], [x1, y(a) - .4, a], [x1, y(a), a], [x1, y(c), c], shade(0x968f82, .8));
  }
}

// Manghwaru: a two-storey gate pavilion of 3 by 2 bays on its mapped outline.
{
  const cx = 1.6, cz = 78.6, g = G - 2.35, f1 = g + 3.4, U = 4.6, W = 2.7;
  base(cx - U - .8, cx + U + .8, cz - W - .8, cz + W + .8, g, G - 2.8);
  for (let i = 0; i < 4; i++) for (const w of [-W, 0, W]) { post(cx - U + i * U * 2 / 3, cz + w, g, f1, .23); pad(cx - U + i * U * 2 / 3, cz + w, g - .05, g + .3, .36); }
  addBox(b, cx - U - .55, cx + U + .55, f1 - .3, f1, cz - W - .55, cz + W + .55, 0x6a4a35);
  for (const [, f, h] of sides(cx, cz, U + .5, W + .5)) railing(f, -h, h, f1, .8);
  const f = wallFrame('front', 0, cx, cz); for (let i = 0; i < 3; i++) for (const s of BOTH) { const m = (i - 1) * U * 2 / 3; bar(b, f, m + s * 1.02 - .36, m + s * 1.02 + .36, g + .1, f1 - .35, -.05, .05, C.board); addQuad(b, [cx + m + s * 1.02 + .36, g + .1, cz - .05], [cx + m + s * 1.02 - .36, g + .1, cz - .05], [cx + m + s * 1.02 - .36, f1 - .35, cz - .05], [cx + m + s * 1.02 + .36, f1 - .35, cz - .05], C.board); }
  hall({ cx, cz, U, W, F: f1, P: 2.6, nx: 3, nz: 2, r: .19, round: 5, foot: false, bracket: .4, X: U + 1.5, Z: W + 1.5, eave: f1 + 3.1, ridge: f1 + 5.6, gx: U - .7, zg: 1.6, lift: .45, pitch: .9, seg: 1, inset: 1.3, raf: .9, light: true, rh: .4 });
  plaque(wallFrame('front', W, cx, cz), '망화루', 0, f1 + 2.5, .5, .5);
}

await finishModel(b, id, { quantum: .004, fine: 1 });
