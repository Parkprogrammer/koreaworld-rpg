// Cheonan and Asan. Outlines, headings and tracks come from the map; the notes of each place say what is published and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/cheonan-asan.mjs [id ...]
import { createHeritageBuilder, addBox, addBlob, addGinkgoTree, addZelkovaTree, addStoneWall, addStoneLantern } from '../../lib/heritage-park-kit.mjs';
import {
  WALL, GLASS, LIT, rect, ellipse, prism, flat, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, stairs, flagpole, letters, finishSite, survey, toWorld, groundAt,
} from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { abs, min, max, hypot, PI, cos, sin, round } = Math;
const CHEONAN = { gu: '충남 천안시', enGu: 'Cheonan, Chungnam' }, ASAN = { gu: '충남 아산시', enGu: 'Asan, Chungnam' };

// ---- helpers --------------------------------------------------------------------------------------------------------
// The same builder with everything turned by ry and moved to (cx, cy, cz).
function place(b, cx, cz, ry = 0, cy = 0) {
  const c = cos(ry), s = sin(ry), P = p => [cx + p[0] * c + p[2] * s, p[1] + cy, cz - p[0] * s + p[2] * c], N = n => [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  return { rng: b.rng, buckets: b.buckets, pushTri: (k, p, q, r, h, n) => b.pushTri(k, P(p), P(q), P(r), h, n && N(n)),
    pushQuad: (k, p, q, r, t, h, n) => b.pushQuad(k, P(p), P(q), P(r), P(t), h, n && N(n)), pushIndexedMesh: (k, p, n, h, i) => b.pushIndexedMesh(k, p.map(P), n.map(N), h, i) };
}
// Quad turned so that it looks towards dir.
function face(b, k, p, q, r, t, hex, dir) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
  const d = (u[1] * v[2] - u[2] * v[1]) * dir[0] + (u[2] * v[0] - u[0] * v[2]) * dir[1] + (u[0] * v[1] - u[1] * v[0]) * dir[2];
  if (d >= 0) b.pushQuad(k, p, q, r, t, hex); else b.pushQuad(k, t, r, q, p, hex);
}
/**
 * Tiled roof with rows of cover tiles, ridge along x. g 0 = gable roof (matbae), g > 0 = hip and gable (paljak), the gable stands g inside the short eaves.
 * hx, hz half size at the eaves, wx, wz the walls under it (the soffit ends there), step the distance of the tile rows.
 */
function giwa(b, { hx, hz, g = 0, eave, ridge, lift = .5, pow = 1.3, step = .6, segs = 4, wx, wz, tile = '#4a5157', row = '#3c4247', ridgeHex = '#33383c', cap = null,
  gable = '#ddd8cc', soffit = '#8f6f55', fascia = '#5b4636', drop = .3, rafters = step, rafterHex = '#7a5a43', ridgeH = .8, ridgeW = .5, board = .6, ends = true, verge = ridgeW * .6 }) {
  const Y = (x, z) => {
    const u = abs(x) / hx, v = abs(z) / hz, d = g && abs(x) > hx - g - 1e-6 ? min(hz - abs(z), hx - abs(x)) : hz - abs(z), t = max(0, d / hz);
    return eave + (ridge - eave) * t ** pow + (g ? lift * u ** 4 * v ** 4 : lift * u ** 3 * (1 - .45 * t));
  };
  const X = d => (g ? (d < g - 1e-6 ? hx - d : hx - g) : hx), lv = [], sA = g ? max(2, round(segs * g / hz)) : 0;
  for (let i = 0; i < sA; i++) lv.push(g * i / sA);
  const r0 = g || 0, sB = max(2, segs - sA); for (let i = 0; i <= sB; i++) lv.push(r0 + (hz - r0) * i / sB);
  const m = 10, up = [0, 1, 0];
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < lv.length; i++) { // long slopes
      const d0 = lv[i], d1 = lv[i + 1], e0 = X(d0), e1 = d1 <= r0 + 1e-6 && g ? hx - d1 : X(d1);
      for (let k = 0; k < m; k++) {
        const a = -1 + 2 * k / m, c = a + 2 / m, z0 = s * (hz - d0), z1 = s * (hz - d1), p = (x, z) => [x, Y(x, z), z];
        face(b, WALL, p(a * e0, z0), p(c * e0, z0), p(c * e1, z1), p(a * e1, z1), tile, up);
      }
    }
    for (let i = 0; i < sA; i++) { // short slopes
      const d0 = lv[i], d1 = i + 1 < sA ? lv[i + 1] : g, p = (d, w) => { const z = w * (hz - d); return [s * (hx - d), Y(hx - d, z), z]; };
      for (let k = 0; k < 6; k++) face(b, WALL, p(d0, -1 + k / 3), p(d0, -1 + (k + 1) / 3), p(d1, -1 + (k + 1) / 3), p(d1, -1 + k / 3), tile, up);
    }
    // rows of cover tiles
    const w = step * .27, hh = step * .24, line = (pt, ax, n) => {
      for (let i = 0; i < n; i++) {
        const P = pt(i / n), Q = pt((i + 1) / n), o = (p, k, h) => [p[0] + (ax ? k : 0), p[1] + h, p[2] + (ax ? 0 : k)];
        face(b, WALL, o(P, -w, 0), o(P, 0, hh), o(Q, 0, hh), o(Q, -w, 0), row, ax ? [-1, 1, 0] : [0, 1, -1]);
        face(b, WALL, o(P, w, 0), o(P, 0, hh), o(Q, 0, hh), o(Q, w, 0), row, ax ? [1, 1, 0] : [0, 1, 1]);
      }
    };
    const nx = Math.floor((hx - .2) / step);
    for (let i = -nx; i <= nx; i++) { const x = i * step, D = g && abs(x) > hx - g ? hx - abs(x) : hz - .05; if (D > .3) line(t => { const z = s * (hz - D * t); return [x, Y(x, z), z]; }, true, max(1, round(segs * D / hz))); }
    if (g) for (let i = -Math.floor((hz - .2) / step); i * step < hz; i++) { const z = i * step, D = min(g, hz - abs(z)); if (D > .3) line(t => { const x = s * (hx - D * t); return [x, Y(x, z), z]; }, false, max(1, round(segs * D / hz))); }
  }
  // ridges: a raised band following the roof
  const band = (pts, h, w, hex, top = hex) => { for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / L * w / 2, nz = (q[0] - p[0]) / L * w / 2, o = (v, k, y) => [v[0] + nx * k, v[1] + y, v[2] + nz * k];
    for (const k of [1, -1]) face(b, WALL, o(p, k, -.2), o(q, k, -.2), o(q, k, h), o(p, k, h), hex, [nx * k, 0, nz * k]);
    face(b, WALL, o(p, 1, h), o(q, 1, h), o(q, -1, h), o(p, -1, h), top, up);
    for (const v of [i ? null : p, i + 2 < pts.length ? null : q]) if (v) b.pushQuad(WALL, o(v, 1, -.2), o(v, -1, -.2), o(v, -1, h), o(v, 1, h), hex);
  } };
  const rx = hx - g, wall = cap || ridgeHex, re = verge > ridgeW ? rx - verge : rx; // verge: distance of the descending ridges from the gable edge
  band(Array.from({ length: 13 }, (_, i) => { const x = -re + 2 * re * i / 12; return [x, Y(x * .999, 0), 0]; }), ridgeH, ridgeW, wall, ridgeHex);
  for (const sx of [1, -1]) {
    if (ends) addBox(b, sx * re - ridgeW * .9, sx * re + ridgeW * .9, Y(rx - .01, 0) - .1, Y(rx - .01, 0) + ridgeH * 1.75, -ridgeW * .62, ridgeW * .62, ridgeHex); // ridge end tile
    for (const s of [1, -1]) {
      const D = Array.from({ length: 5 }, (_, i) => r0 + (hz - r0) * i / 4);
      band(D.map(d => [sx * (rx - verge), Y(rx - .01 - (verge > ridgeW ? verge : 0), hz - d), s * (hz - d)]), ridgeH * .55, ridgeW * .8, wall, ridgeHex);
      if (g) band(Array.from({ length: 5 }, (_, i) => { const d = g * i / 4; return [sx * (hx - d), Y(hx - d, hz - d), s * (hz - d)]; }), ridgeH * .55, ridgeW * .8, wall, ridgeHex);
      // gable: board under the edge and the wall behind
      for (let i = 0; i < 4; i++) {
        const z = k => s * (hz - D[k]), y = k => Y(rx - .01, z(k)), gx = sx * (g ? rx - .25 : wx), base = g ? Y(hx - g - 1e-9 + 2e-6, 0) - .4 : eave - drop, x1 = sx * (rx + .02);
        face(b, WALL, [x1, y(i) - board, z(i)], [x1, y(i + 1) - board, z(i + 1)], [x1, y(i + 1) + .06, z(i + 1)], [x1, y(i) + .06, z(i)], fascia, [sx, 0, 0]);
        if (!g && abs(z(i + 1)) >= wz) continue;
        const za = g ? z(i) : s * min(abs(z(i)), wz), ya = Y(rx - .01, za) - .05;
        face(b, WALL, [gx, min(base, ya), za], [gx, min(base, y(i + 1)), z(i + 1)], [gx, y(i + 1) - .05, z(i + 1)], [gx, ya, za], gable, [sx, 0, 0]);
      }
    }
  }
  // eaves: fascia, soffit up to the walls, rafters
  const q = 12;
  for (const s of [1, -1]) {
    for (let k = 0; k < q; k++) {
      const a = -1 + 2 * k / q, c = a + 2 / q, e = u => Y(u * hx, hz), ix = g ? wx : hx, iy = u => Y(min(abs(u) * ix, hx - g), wz) - drop * 1.1;
      face(b, WALL, [a * hx, e(a) - drop, s * hz], [c * hx, e(c) - drop, s * hz], [c * hx, e(c), s * hz], [a * hx, e(a), s * hz], fascia, [0, 0, s]);
      const mx = (hx + ix) / 2, mz = (hz + wz) / 2, my = u => Y(u * mx, mz) - drop * 1.05;
      face(b, WALL, [a * hx, e(a) - drop, s * hz], [c * hx, e(c) - drop, s * hz], [c * mx, my(c), s * mz], [a * mx, my(a), s * mz], soffit, [0, -1, 0]);
      face(b, WALL, [a * mx, my(a), s * mz], [c * mx, my(c), s * mz], [c * ix, iy(c), s * wz], [a * ix, iy(a), s * wz], soffit, [0, -1, 0]);
      if (g && k < 8) {
        const A = -1 + k / 4, C = A + .25, f = u => Y(hx, u * hz), jy = Y(0, wz) - drop * 1.1;
        face(b, WALL, [s * hx, f(A) - drop, A * hz], [s * hx, f(C) - drop, C * hz], [s * hx, f(C), C * hz], [s * hx, f(A), A * hz], fascia, [s, 0, 0]);
        const ny = u => Y(mx, u * mz) - drop * 1.05;
        face(b, WALL, [s * hx, f(A) - drop, A * hz], [s * hx, f(C) - drop, C * hz], [s * mx, ny(C), C * mz], [s * mx, ny(A), A * mz], soffit, [0, -1, 0]);
        face(b, WALL, [s * mx, ny(A), A * mz], [s * mx, ny(C), C * mz], [s * wx, jy, C * wz], [s * wx, jy, A * wz], soffit, [0, -1, 0]);
      }
    }
    if (rafters) for (let x = -hx + rafters / 2; x < hx; x += rafters) {
      const x1 = g ? x * wx / hx : x, r = rafters * .2, y0 = Y(x, hz) - drop - .02, y1 = Y(min(abs(x1), hx - g), wz) - drop * 1.1 - .02, z0 = s * (hz - .15), z1 = s * wz;
      face(b, WALL, [x - r, y0 - r * 1.6, z0], [x + r, y0 - r * 1.6, z0], [x1 + r, y1 - r * 1.6, z1], [x1 - r, y1 - r * 1.6, z1], rafterHex, [0, -1, 0]);
      face(b, WALL, [x - r, y0 - r * 1.6, z0], [x + r, y0 - r * 1.6, z0], [x + r, y0, z0], [x - r, y0, z0], rafterHex, [0, 0, s]);
      for (const k of [-1, 1]) face(b, WALL, [x + k * r, y0 - r * 1.6, z0], [x1 + k * r, y1 - r * 1.6, z1], [x1 + k * r, y1, z1], [x + k * r, y0, z0], rafterHex, [k, 0, 0]);
    }
  }
  return Y;
}
const post = (b, x, z, y0, y1, r, hex, sides = 10) => lathe(b, x, z, [[r, y0], [r, y1]], hex, { sides });
// Lattice door leaves on a wall frame between u0 and u1.
function lattice(b, f, u0, u1, y0, y1, d, { n = 2, paper = '#d9cfb8', wood = '#5c4029', bars = 3, rows = 4, bucket = WALL } = {}) {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .05, c = a + w - .1, low = y0 + (y1 - y0) * .26, t = .045;
    pane(b, f, a, c, y0, y1, d, wood); pane(b, f, a + .1, c - .1, low, y1 - .1, d + .02, paper, bucket);
    for (let k = 1; k <= bars; k++) { const u = a + .1 + (c - a - .2) * k / (bars + 1); pane(b, f, u - t / 2, u + t / 2, low, y1 - .1, d + .04, wood); }
    for (let k = 1; k <= rows; k++) { const y = low + (y1 - .1 - low) * k / (rows + 1); pane(b, f, a + .1, c - .1, y - t / 2, y + t / 2, d + .05, wood); }
  }
}

// ---- Independence Hall ----------------------------------------------------------------------------------------------
sites['cheonan-independence-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 815, emissive: [.66, .52, .32], matteOpts: { rough: .72, metal: 0 } });
  const granite = '#d3d0c8', light = '#dedbd3', shade = '#b9b6ae', dark = '#3b4347';
  const T0 = 1.8, ZF = 45;
  prism(b, rect(-60, 60, -42, ZF), -9, T0, shade, { roofHex: '#c2bfb6' });
  for (const [y, o] of [[T0 - .45, .35]]) prism(b, rect(-60 - o, 60 + o, -42 - o, ZF + o), y, y + .45, light);
  stairs(b, -33, 33, ZF + .3, -.6, T0, '#c9c6bd', { n: 15, tread: .36 });
  for (const s of [-1, 1]) {
    prism(b, rect(...(s < 0 ? [-35.4, -33] : [33, 35.4]), ZF + .3, ZF + 5.9), -9, 2.5, light);
    for (const x of [0]) prism(b, rect(s * 34.2 - 1, s * 34.2 + 1, ZF + 3.8, ZF + 5.6), 2.5, 4.2, granite);
  }
  // colonnade
  const top = 18.2, cx = [-48, -37.4, -26.8, -16.2, -5.6, 5.6, 16.2, 26.8, 37.4, 48], cols = [];
  for (const x of cx) for (const z of [-31, 31]) cols.push([x, z]);
  for (const x of [-48, 48]) for (const z of [-10.4, 10.4]) cols.push([x, z]);
  for (const [x, z] of cols) {
    addBox(b, x - 1.75, x + 1.75, T0, 2.5, z - 1.75, z + 1.75, shade);
    lathe(b, x, z, [[1.3, 2.5], [1.36, 7.6], [1.08, top]], light, { sides: 16 });
    [[1.5, 0], [2.3, .8], [3.2, 1.6]].forEach(([r, y]) => addBox(b, x - r, x + r, top + y, top + y + .82, z - r * .72, z + r * .72, y === .8 ? shade : light, WALL, { bottom: true }));
  }
  for (const x of cx.slice(0, -1)) for (const z of [-31, 31]) addBox(b, x + 4.2, x + 6.4, top + 1.5, top + 2.4, z - 1.1, z + 1.1, light, WALL, { bottom: true }); // a bracket between two columns
  const ring = (o, y0, y1, w, hex) => { prism(b, rect(-48 - o, 48 + o, -31 - o, 31 + o), y0, y1, hex, { top: false }); prism(b, rect(-48 - o + w, 48 + o - w, -31 - o + w, 31 + o - w), y0, y1, hex, { top: false }); flat(b, rect(-48 - o, 48 + o, -31 - o, 31 + o), y0, shade, { up: false, holes: [rect(-48 - o + w, 48 + o - w, -31 - o + w, 31 + o - w)] }); };
  ring(.8, top + 2.4, top + 4.4, 1.6, granite);
  flat(b, rect(-47, 47, -30, 30), top + 4.3, '#cbc5b8', { up: false });
  for (let x = -42.4; x <= 43; x += 10.6) for (const z of [-15, 0, 15]) flat(b, rect(x - 3.6, x + 3.6, z - 3.6, z + 3.6), top + 4.2, '#efe3c4', { up: false, bucket: LIT });
  // wings on both sides of the open central hall
  for (const s of [-1, 1]) {
    const P = s < 0 ? rect(-43, -18, -24, 24) : rect(18, 43, -24, 24);
    prism(b, P, T0, top + 4.3, granite, { top: false });
    const Q = P, side = [[0, 1], [1, 2], [2, 3], [3, 0]];
    for (const [i, j] of side) {
      const f = wallFrame(Q[i], Q[j]), n = round(f.L / 5.8), w = f.L / n;
      for (let k = 0; k < n; k++) {
        const u = k * w + w / 2; pane(b, f, u - 1.7, u + 1.7, 3.8, 16.6, .06, dark, GLASS); pane(b, f, u - 1.45, u + 1.45, 5.4, 12.6, .09, '#8d8468', LIT);
        for (const d of [-1.1, -.37, .37, 1.1]) rib(b, f, u + d - .1, u + d + .1, 3.8, 16.6, .06, .26, shade, { ends: false, under: false });
        for (const y of [5.3, 12.7]) rib(b, f, u - 1.7, u + 1.7, y - .12, y + .12, .06, .3, shade, { ends: false });
        rib(b, f, u - 2.1, u + 2.1, 16.6, 17.2, 0, .5, light);
        rib(b, f, u - w / 2 - .45, u - w / 2 + .45, T0, top + 4.3, 0, .55, light, { under: false });
      }
    }
  }
  // the white granite group of the Indomitable Koreans in the middle of the hall
  prism(b, rect(-8, 8, -11, -1), T0, 4, shade); prism(b, rect(-7, 7, -10, -2), 4, 4.8, light);
  const stone = '#e6e3db';
  for (const [x, z, H, lean] of [[0, -6.5, 9.2, 1.2], [-2.6, -5.6, 7.4, 1], [2.7, -5.8, 7.6, 1.2], [-4.6, -5, 5.8, .8], [4.8, -5, 5.6, .9], [-1.3, -4, 5.4, 1], [1.5, -3.8, 5, 1], [-3.4, -3.4, 3.8, .7], [3.6, -3.4, 3.9, .7]]) {
    const y = 4.8, h = H * 1.42, k = h / 7.6;
    lathe(b, x, z, [[1.35 * k, y], [1.05 * k, y + h * .45], [1.25 * k, y + h * .72], [.42 * k, y + h * .83]], stone, { sides: 9, sz: .75 });
    addBlob(b, { x, y: y + h * .92, z: z + .15, rx: .52 * k, ry: .66 * k, rz: .56 * k, hex: stone, shadeHex: '#c4c0b6', sunHex: '#f0eee8', jit: .04, sub: 1, seed: round(h * 10) });
    tube(b, [[x + .9 * k, y + h * .7, z], [x + 1.25 * k, y + h * .78, z + .8 * lean], [x + .7 * k, y + h * (.9 + .08 * lean), z + 1.5 * lean]], .26 * k, stone, { sides: 6 });
  }
  // the roof: tiled gable roof, 112 x 80 m in the picture from above, white ridges, the descending ones set in from the gable edge
  const Y = giwa(b, { hx: 56, hz: 40, eave: 22.4, ridge: 42.6, verge: 5, lift: 1.5, pow: 1.32, step: 1.5, segs: 6, wx: 48, wz: 31, tile: '#566661', row: '#48554f', ridgeHex: '#dddcd5', gable: granite, soffit: '#cfccc3', fascia: '#c9c6bd', drop: .8, rafters: 1.5, rafterHex: '#e0ddd5', ridgeH: 1.7, ridgeW: 1.5, board: 2.1 });
  // beams and struts of the open gable, as on the hall of Sudeoksa
  for (const s of [-1, 1]) {
    const f = s > 0 ? wallFrame([48, -31], [48, 31]) : wallFrame([-48, 31], [-48, -31]);
    for (const [y, h] of [[25.2, 25], [30.4, 17], [35.4, 9]]) rib(b, f, 31 - h, 31 + h, y, y + 1.3, 0, .9, light);
    for (const [u, y0, y1] of [[-14.5, 22.6, 25.2], [14.5, 22.6, 25.2], [0, 22.6, 25.2], [-9, 26.5, 30.4], [9, 26.5, 30.4], [0, 26.5, 30.4], [-4.6, 31.7, 35.4], [4.6, 31.7, 35.4], [0, 36.7, 41]]) rib(b, f, 31 + u * 1.19 - .7, 31 + u * 1.19 + .7, y0, y1, 0, .8, light);
    for (const z of [-31, 0, 31]) addBox(b, s > 0 ? 48 : -55.4, s > 0 ? 55.4 : -48, Y(52, z) - 3, Y(52, z) - 1.5, z - .7, z + .7, light, WALL, { bottom: true });
  }
  const coll = [[-43, -18, -24, 24, 22], [18, 43, -24, 24, 22], [-8, 8, -11, -1, 4.8], [-60, 60, -42, ZF + .3, T0], ...[1.45, .95, .5].map((y, i) => [-33, 33, ZF + .3, ZF + 1.4 + i * 1.3, y])];
  for (const [x, z] of cols) coll.push([x - 1.2, x + 1.2, z - 1.2, z + 1.2, top]);
  await finishSite(b, { id: 'cheonan-independence-hall', name: '천안 독립기념관 겨레의 집', en: 'Independence Hall of Korea (Gyeoreui Jip)', ...CHEONAN, lat: 36.783514, lon: 127.223147, ry: .8956, h: 45, near: 2200, night: 1.2,
    footprint: rect(-60.6, 60.6, -42.6, 51), coll, notes: 'Heading and place from the mapped outline of the roof, 111 x 78.5 m (OpenStreetMap via Overture, ODbL). Position and outline compared with satellite imagery: green grey gable roof of about 112 x 80 m, white main ridge, white descending ridges about 5 m inside the gable edges with cross laid tiles outside them, paved terrace on the south-east side. Published size of the hall: 126 m long, 68 m deep, 45 m high, gable roof after the main hall of Sudeoksa, with the granite group of the Indomitable Koreans in the open central hall. These figures were given with the task, the length and depth do not agree with the picture from above, so only the height is used. Estimated: number of columns, window pattern, terrace height, stairs, gable beams. The sculpture is simplified, not a copy.' });
};


// ---- Cheonan-Asan station -------------------------------------------------------------------------------------------
// Local x runs along the tracks. Tracks on the viaduct at z -24, -10, -3.4, 2, 8 and 24.
sites['station-ktx-cheonan-asan'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.72, .68, .56], waterOpts: { rough: .15, metal: .35 } });
  const white = '#dcdeda', steel = '#aeb4b5', conc = '#b4b1a8', concD = '#8f8d86', glass = '#4c6b74', dark = '#3b4549', green = '#7fa39a', blue = '#4a78ad';
  // Two leaf shaped train sheds over the island platforms. x0, x1 tips, zc axis, W half width, bays set by the pale cross bands.
  const X0 = -190, X1 = 187, RIDGE = 20.2, H = 6.4, taper = 50;
  const wid = (x, W) => { const d = min(x - X0, X1 - x); return d >= taper ? W : W * sin(PI / 2 * max(0, d) / taper) ** .82; };
  const deck = 8.5;
  for (const [zc, W, tone] of [[-16.7, 13.8, 0], [16.4, 13.4, 1]]) {
    const at = (x, v, up = 0) => { const w = wid(x, W), k = w / W, a = abs(v); return [x, RIDGE - H * k ** .75 * a ** 1.75 + up - .25 * (k < 1 ? 0 : 0), zc + v * w]; };
    const bands = []; for (let x = -154; x < 160; x += 30.4) bands.push(x);
    const cuts = [X0, -186, -180, -172, -163, ...bands.flatMap(x => [x - 2.4, x + 2.4, x + 10.9, x + 19.4]).filter(x => x < 152), 152, 160, 169, 177, 183, X1];
    const V = [0, .3, .55, .8, 1];
    for (let i = 0; i + 1 < cuts.length; i++) for (const s of [1, -1]) for (let j = 0; j < 4; j++) {
      const [xa, xb] = [cuts[i], cuts[i + 1]], band = bands.some(x => abs((xa + xb) / 2 - x) < 1), hex = band ? '#b9c6bf' : j === 0 ? '#d3d5cf' : s > 0 === !tone ? '#e3e3de' : '#dddeda';
      const q = [[xa, V[j]], [xb, V[j]], [xb, V[j + 1]], [xa, V[j + 1]]];
      face(b, WALL, ...q.map(([x, v]) => at(x, s * v)), hex, [0, 1, 0]);
      if (j % 2 === 0) { const q2 = [[xa, V[j]], [xb, V[j]], [xb, V[j + 2]], [xa, V[j + 2]]]; face(b, band ? LIT : WALL, ...q2.map(([x, v]) => at(x, s * v, -.35)), band ? '#d9ded6' : '#c3c6c2', [0, -1, 0]); }
      if (j === 3) face(b, WALL, at(xa, s, -.5), at(xb, s, -.5), at(xb, s, .12), at(xa, s, .12), white, [0, 0, s]);
    }
    // narrow rooflight strips across the outer half of both slopes, seven a bay
    for (const x of [-184.4, ...bands]) for (let i = 0; i < 7; i++) { const u = x + 5.2 + i * 3.4; if (u > 166 || u < -170) continue; for (const s of [1, -1]) { const q = (du, v) => at(u + du, s * v, .05 + (v > .4 && v < .8 ? .04 : 0)); for (const [v0, v1] of [[.3, .55], [.55, .8]]) face(b, GLASS, q(0, v0), q(1.1, v0), q(1.1, v1), q(0, v1), '#a7a99f', [0, 1, 0]); } }
    // double ridge with a gutter between
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const xa = X0 + 1 + (X1 - X0 - 2) * i / 24, xb = X0 + 1 + (X1 - X0 - 2) * (i + 1) / 24; addBox(b, xa, xb, RIDGE - .1, RIDGE + .42, zc + s * .55 - .16, zc + s * .55 + .16, '#c9ccc6'); }
    // island platform, tactile strips, paired columns that branch to the shed, benches and lights
    prism(b, rect(-203, 240, zc - 5.4, zc + 5.4), 7.35, deck, '#a5a49c', { roofHex: '#b9b3a5' });
    for (const s of [-1, 1]) flat(b, rect(-203, 240, zc + s * 4.4 - .18, zc + s * 4.4 + .18), deck + .02, '#c8a548');
    for (let x = -169; x <= 166; x += 15.2) {
      const w = wid(x, W); tube(b, [[x, deck, zc], [x, 14.6, zc]], .34, white, { sides: 7 });
      for (const s of [-1, 1]) { const p = at(x, s * .82, -.5); tube(b, [[x, 13.4, zc], [x, 15.6, zc + s * w * .4], p], .17, white, { sides: 4 }); }
      if (w > 10) { addBox(b, x + 5, x + 9.6, 12.4, 12.56, zc - .2, zc + .2, '#f2efe2', LIT, { bottom: true }); addBox(b, x + 6, x + 8.6, deck, deck + .46, zc - .5, zc + .5, '#7a6a55'); }
    }
    // canopies of blue sheet beyond the southern tips
    for (let x = -231; x < -196; x += 13) tube(b, [[x + 3, deck - 1.2, zc], [x + 3, 11.9, zc]], .16, steel, { sides: 5 });
    prism(b, rect(-234, -203, zc - 5.4, zc + 5.4), 7.35, deck, '#a5a49c', { roofHex: '#b9b3a5' });
    face(b, WALL, [-234, 12, zc - 4.4], [-194, 12, zc - 4.4], [-194, 12.7, zc], [-234, 12.7, zc], blue, [0, 1, 0]); face(b, WALL, [-234, 12, zc + 4.4], [-194, 12, zc + 4.4], [-194, 12.7, zc], [-234, 12.7, zc], blue, [0, 1, 0]);
    flat(b, rect(-234, -194, zc - 4.4, zc + 4.4), 11.98, '#cfd4d3', { up: false });
  }
  // viaduct: deck, edge walls, six tracks, piers with cross heads
  prism(b, rect(-234, 240, -31, 31), 5.4, 7.2, conc, { roofHex: '#8b867b', bottom: true });
  for (const s of [-1, 1]) prism(b, rect(-234, 240, s * 30.8 - .18, s * 30.8 + .18), 7.2, 9.1, '#c4c1b8');
  for (const z of [-24, -9.6, -3.3, 2.6, 9, 24]) { flat(b, rect(-234, 240, z - 1.25, z + 1.25), 7.24, '#77736a'); for (const s of [-1, 1]) prism(b, rect(-234, 240, z + s * .72 - .06, z + s * .72 + .06), 7.24, 7.42, '#6b5548'); }
  for (const x of [-212, -188, -164, -140, -116, 86, 110, 134, 158, 182, 206, 230]) for (const z of [-22, 0, 22]) { prism(b, rect(x - 1.1, x + 1.1, z - 1.7, z + 1.7), -9, 4.4, conc); prism(b, rect(x - 1.4, x + 1.4, z - 6, z + 6), 4.3, 5.4, concD, { bottom: true }); }
  // steel ladder over the open slot between the sheds
  for (let x = -150; x <= 150; x += 7.6) tube(b, [[x, 13.7, -3.3], [x, 13.7, 3.3]], .13, dark, { sides: 4 });
  for (const z of [-1.2, 1.2]) tube(b, [[-150, 13.85, z], [150, 13.85, z]], .09, dark, { sides: 4 });
  // concourse under the tracks: glazed long sides with steel ribs
  const L0 = -98, L1 = 70;
  prism(b, rect(L0, L1, -31.6, 31.6), -9, 5.4, conc, { top: false });
  for (const [p, q] of [[[L1, 31.6], [L0, 31.6]], [[L0, -31.6], [L1, -31.6]]]) { windows(b, p, q, { y0: .2, floors: 1, fh: 5.1, bay: 4.2, style: 'curtain', glass, frame: '#c4c9c8', lit: .55, fin: .22, finDepth: .5 }); }
  for (const [p, q] of [[[L0, 31.6], [L0, -31.6]], [[L1, -31.6], [L1, 31.6]]]) windows(b, p, q, { y0: .2, floors: 1, fh: 4.6, bay: 5, style: 'ribbon', glass, frame: steel, lit: .3 });
  // west side: long green glazed canopy, entrance house with a flat pale roof, the name above it
  for (const [xa, xb, z0, z1] of [[6, 54, -39.4, -34.4], [-84, 4, -39, -33.4]]) { prism(b, rect(xa, xb, z0, z1), 5.6, 6, green, { bottom: true }); for (let x = xa + 2; x < xb; x += 9) lathe(b, x, z0 + .8, [[.18, -8], [.18, 5.6]], steel, { sides: 6 }); }
  prism(b, rect(-9, 8, -58, -40), -9, 7.4, '#cbc5b6', { roofHex: '#d6cfba' }); parapet(b, rect(-9, 8, -58, -40), 7.4, .7, '#b9b3a5');
  windows(b, [-9, -58], [8, -58], { y0: .1, floors: 1, fh: 4.6, bay: 2.8, style: 'curtain', glass, frame: '#c9cdcc', lit: .7 }); windows(b, [8, -58], [8, -40], { y0: .3, floors: 1, fh: 4.4, bay: 3, style: 'curtain', glass, frame: '#c9cdcc', lit: .5 }); windows(b, [-9, -40], [-9, -58], { y0: .3, floors: 1, fh: 4.4, bay: 3, style: 'curtain', glass, frame: '#c9cdcc', lit: .5 });
  prism(b, rect(-6, 5, -40.2, -31.4), -8, 5.2, '#bdb8ab'); letters(b, '천안아산역', { x: -.5, y: 5, z: -58, h: 1.5, bucket: LIT, hex: '#2f4a63', depth: .16, dir: [-1, 0] });
  // east side: covered bridge with a blue roof across the station road, stair and lift hall in the square
  const B0 = -29, B1 = -3, Z0 = 31.2, Z1 = 112;
  prism(b, rect(B0 + 1, B1 - 1, Z0, Z1), 5.2, 6.2, conc, { bottom: true });
  for (const [x, s] of [[B0 + 1, -1], [B1 - 1, 1]]) { const p = [x, s > 0 ? Z0 : Z1], q = [x, s > 0 ? Z1 : Z0]; const f = wallFrame(p, q); pane(b, f, 0, f.L, 6.2, 10.6, 0, glass, GLASS); for (let u = 0; u <= f.L + .1; u += f.L / 18) rib(b, f, u - .12, u + .12, 5.2, 10.8, 0, .3, white, { under: false }); for (const y of [6.2, 8.4, 10.5]) rib(b, f, 0, f.L, y, y + .16, 0, .16, white); }
  { const n = 8, m = 4, xm = (B0 + B1) / 2, hw = (B1 - B0) / 2 + .8, y = u => 10.9 + 1.7 * (1 - u * u); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u0 = -1 + 2 * i / n, u1 = u0 + 2 / n, za = Z0 + (Z1 + 2 - Z0) * j / m, zb = Z0 + (Z1 + 2 - Z0) * (j + 1) / m - .3; face(b, WALL, [xm + u0 * hw, y(u0), za], [xm + u1 * hw, y(u1), za], [xm + u1 * hw, y(u1), zb], [xm + u0 * hw, y(u0), zb], i % 2 ? blue : '#5283b8', [0, 1, 0]); if (!j) { face(b, WALL, [xm + u0 * hw, y(u0) - .2, Z0], [xm + u1 * hw, y(u1) - .2, Z0], [xm + u1 * hw, y(u1) - .2, Z1 + 2], [xm + u0 * hw, y(u0) - .2, Z1 + 2], '#d2d6d5', [0, -1, 0]); face(b, GLASS, [xm + u0 * hw, 6.2, Z1], [xm + u1 * hw, 6.2, Z1], [xm + u1 * hw, y(u1) - .2, Z1], [xm + u0 * hw, y(u0) - .2, Z1], glass, [0, 0, 1]); } } }
  prism(b, rect(B0, B1, Z1 - 9, Z1 - .2), -9, 5.2, '#c7c1b3', { top: false }); windows(b, [B1, Z1 - .2], [B0, Z1 - .2], { y0: .6, floors: 1, fh: 4.4, bay: 3.2, style: 'curtain', glass, frame: '#c9cdcc', lit: .7 });
  letters(b, '천안아산역', { x: (B0 + B1) / 2, y: 8.1, z: Z1 + .1, h: 2, bucket: LIT, hex: '#eef1f2', depth: .2 });
  for (const x of [B0 + 3, B1 - 3]) for (const z of [47, 62, 82]) prism(b, rect(x - .7, x + .7, z - .7, z + .7), -9, 5.2, conc);
  const coll = [[L0, L1, -31.6, 31.6, 20], [-9, 8, -58, -40, 7.4], [-6, 5, -40, -31.6, 5.2], [B0, B1, Z1 - 9, Z1, 12]];
  for (const x of [-212, -188, -164, -140, -116, 86, 110, 134, 158, 182, 206, 230]) for (const z of [-22, 0, 22]) coll.push([x - 1.1, x + 1.1, z - 1.7, z + 1.7, 5.4]);
  for (const x of [B0 + 3, B1 - 3]) for (const z of [47, 62, 82]) coll.push([x - .7, x + .7, z - .7, z + .7, 5.2]);
  await finishSite(b, { id: 'station-ktx-cheonan-asan', name: '천안아산역 KTX 역사', en: 'Cheonan-Asan KTX Station', ...ASAN, lat: 36.79446, lon: 127.104382, ry: 1.7731, near: 2600, night: 1.1, h: 21,
    footprint: [[-232, -32], [-84, -32], [-84, -40], [-10, -40], [-10, -59], [9, -59], [9, -40], [55, -40], [55, -32], [241, -32], [241, 32], [-2, 32], [-2, 114], [-30, 114], [-30, 32], [-232, 32]], coll,
    notes: 'Station under the high speed line with an arched outline said to suggest a crane taking off, ticket hall on the second and platforms on the fourth level (https://encykorea.aks.ac.kr/Article/E0081094). Tracks and heading come from the mapped rails (OpenStreetMap via Overture, ODbL). Position and outline compared with satellite imagery: two parallel white vaulted sheds about 377 m long and 27 m wide with pointed ends over two island platforms, pale cross bands about every 30 m, an open slot between them, a covered bridge with a blue roof on the east side, a small entrance house and green canopies on the west side. In the oblique picture the roofs stand several metres east of their feet, the model keeps to the mapped tracks. Estimated: all heights, section of the sheds, columns, facades below the tracks, form of the bridge and its stair hall.' });
};

// ---- Cheonan bus terminal -------------------------------------------------------------------------------------------
sites['terminal-cheonan'] = async () => {
  const b = createHeritageBuilder({ seed: 43, emissive: [.74, .62, .42], waterOpts: { rough: .16, metal: .35 } });
  const stone = '#c6c1b6', panel = '#d3d1cb', shade = '#a29e95', glass = '#4d6873', dark = '#42494d', roofC = '#a9aaa4', duct = '#9ba0a0';
  // roof plant as the picture shows it: rows of units and ducts between y and y + 2.6
  const plant = (x0, x1, z0, z1, y, n, seedHex = duct) => { for (let i = 0; i < n; i++) { const w = 2 + b.rng() * 4, d = 1.6 + b.rng() * 3, x = x0 + w / 2 + b.rng() * (x1 - x0 - w), z = z0 + d / 2 + b.rng() * (z1 - z0 - d); addBox(b, x - w / 2, x + w / 2, y, y + 1.1 + b.rng() * 1.6, z - d / 2, z + d / 2, i % 3 ? seedHex : '#c3c5c1'); } };
  // two tall shop blocks in the west, a narrow gap between them
  const block = (P, y1) => {
    prism(b, P, -6, y1, panel, { roofHex: roofC }); parapet(b, P, y1, 1.6, shade);
    for (let i = 0; i < 4; i++) { const Q = [...P].reverse(), f0 = wallFrame(P[i], P[(i + 1) % 4]), c = f0.at(f0.L / 2, 0, 1), m = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], e = f0.at(f0.L / 2, 0, 0), f = hypot(c[0] - m[0], c[2] - m[1]) > hypot(e[0] - m[0], e[2] - m[1]) ? f0 : wallFrame(P[(i + 1) % 4], P[i]);
      for (let y = 13.5; y < y1 - 1; y += 4.1) pane(b, f, .2, f.L - .2, y - .06, y + .06, .04, shade);
      for (let u = 4.6; u < f.L - 2; u += 4.6) pane(b, f, u - .05, u + .05, 9.6, y1, .04, shade);
      for (let u = 4; u < f.L - 8; u += 9.2) { pane(b, f, u, u + 7.4, y1 - 4.4, y1 - 1.8, .1, glass, b.rng() < .5 ? LIT : GLASS); rib(b, f, u - .2, u + 7.6, y1 - 4.7, y1 - 4.4, 0, .4, shade); } }
    windowsAll(b, P, { y0: .3, floors: 1, fh: 8.6, bay: 5.5, style: 'curtain', glass: '#5b6d70', frame: dark, lit: .45, minEdge: 9 });
  };
  block(rect(-115.5, -61, -24, 49.6), 38); block(rect(-58.4, -5, -23, 31.6), 36);
  windows(b, [-61, 49.8], [-84, 49.8], { y0: 9.6, floors: 5, fh: 3.95, bay: 3.4, style: 'curtain', glass, frame: '#c6cbcc', lit: .4, fin: .2, finDepth: .5 });
  addBox(b, -78, -70, 38, 42.4, 16, 44, shade); flat(b, rect(-77.4, -70.6, 17, 43), 42.42, '#5f8f95'); plant(-112, -80, -21, 46, 38, 22); plant(-68, -63, -21, 46, 38, 5);
  plant(-34, -7, -20, 29, 36, 18); plant(-56, -36, -21, -10, 36, 6); flat(b, rect(-54, -36, -9, 24), 36.03, '#cfcfc9');
  // lower front parts on the street, the corner one with a sunk glass roof
  prism(b, rect(-58.4, -26, 31.6, 49.4), -6, 13, stone, { roofHex: roofC }); parapet(b, rect(-58.4, -26, 31.6, 49.4), 13, .9, shade); plant(-56, -30, 34, 47, 13, 5);
  windows(b, [-26, 49.4], [-58.4, 49.4], { y0: .2, floors: 3, fh: 4.2, bay: 4, style: 'curtain', glass, frame: '#c6cbcc', lit: .5 });
  const K = rect(-23, -4, 32.4, 49.8); prism(b, K, -6, 11.4, '#d9d6cb', { roofHex: '#dcdad0' }); parapet(b, K, 11.4, 1.2, '#dcdad0', { t: 2.4 }); addBox(b, -19, -8, 11.4, 12.3, 35.4, 46.4, '#5d615c', GLASS);
  windows(b, [-4, 49.8], [-23, 49.8], { y0: .2, floors: 2, fh: 5.2, bay: 3.1, style: 'curtain', glass, frame: '#c6cbcc', lit: .6, fin: .24 }); windows(b, [-4, 32.4], [-4, 49.8], { y0: .2, floors: 2, fh: 5.2, bay: 3.1, style: 'curtain', glass, frame: '#c6cbcc', lit: .5, fin: .24 });
  // terminal in the east: higher range along the coach yard in the north, lower halls on the garden side
  const N = [[-5, -23], [98.4, -23], [98.4, -6], [-5, -6]], hn = 24; prism(b, N, -6, hn, stone, { roofHex: roofC }); parapet(b, N, hn, 1.2, shade); plant(2, 96, -21, -8, hn, 26, '#b5b6b1');
  windows(b, [-5, -23], [98.4, -23], { y0: 6.4, floors: 4, fh: 4.2, bay: 4.2, style: 'ribbon', sill: 1, head: .8, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  windows(b, [-5, -23], [98.4, -23], { y0: .1, floors: 1, fh: 5.2, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .7, fin: .24 });
  windows(b, [98.4, -23], [98.4, -10.6], { y0: 6.4, floors: 4, fh: 4.2, bay: 4, style: 'ribbon', sill: 1, head: .8, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  const E = [[-5, -6], [98.4, -6], [98.4, -10.6], [107.9, -10.6], [107.7, 23.1], [-5, 23.1]], he = 18; prism(b, E, -6, he, stone, { roofHex: roofC }); parapet(b, E, he, 1.1, shade);
  windows(b, [107.7, 23.1], [-5, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 3.8, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .35, sillHex: shade });
  windows(b, [107.7, 23.1], [-5, 23.1], { y0: .1, floors: 1, fh: 5.2, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .7, fin: .24 });
  windows(b, [107.9, -10.6], [107.7, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 4, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  // hall with a blue and white sheet roof, a second white roof, open light well and plant court beyond
  prism(b, rect(1, 26, -5.6, 21.6), he, 22.4, '#cfcfca', { top: false }); face(b, WALL, [.6, 22.4, -6], [26.4, 22.4, -6], [26.4, 23.8, 1.4], [.6, 23.8, 1.4], '#2f55a8', [0, 1, 0]); face(b, WALL, [.6, 23.8, 1.4], [26.4, 23.8, 1.4], [26.4, 22.4, 22], [.6, 22.4, 22], '#e2e2dc', [0, 1, 0]);
  for (const [x, s] of [[1, -1], [26, 1]]) face(b, WALL, [x, 22.3, -5.6], [x, 22.3, 21.6], [x, 23.75, 1.4], [x, 23.75, 1.4], '#cfcfca', [s, 0, 0]);
  prism(b, rect(27.5, 52, -4.6, 21), he, 20, '#cfcfca', { roofHex: '#dcd8cb' }); flat(b, rect(54.5, 60, -5, 21), he + .04, '#4e5350'); addBox(b, 62, 63, he, he + 1.8, -5, 22, shade); plant(65, 104, -3, 19, he, 9);
  // name over the entrance on the garden side, canopy along the front
  prism(b, rect(8, 58, 23.1, 25.4), 5.4, 20.6, '#56636a', { bottom: true }); letters(b, '천안종합터미널', { x: 33, y: 13, z: 25.4, h: 4.6, bucket: LIT, hex: '#e9eef0', depth: .35 });
  windows(b, [58, 25.4], [8, 25.4], { y0: 6.4, floors: 1, fh: 5, bay: 4, style: 'curtain', glass, frame: '#c6cbcc', lit: .6 });
  prism(b, rect(-3, 107, 23.1, 29.6), 4.7, 5.4, '#c9cccc', { bottom: true });
  for (let x = -1; x <= 105; x += 10.6) lathe(b, x, 28.6, [[.3, -5], [.3, 4.7]], '#8f9698', { sides: 9 });
  for (let x = 4; x < 104; x += 10.6) addBox(b, x - 1.4, x + 1.4, 4.62, 4.7, 26, 26.5, '#f3eedb', LIT, { bottom: true });
  // coach bays on the yard under a long canopy
  prism(b, rect(-3, 86, -31.4, -23), 5.6, 6.3, '#c9cccc', { bottom: true });
  for (let x = 0; x <= 84; x += 7) { lathe(b, x, -30, [[.28, -5], [.28, 5.6]], '#8f9698', { sides: 8 }); addBox(b, x - .1, x + .1, .02, .16, -31, -23.6, '#dcdcd6'); addBox(b, x + 2, x + 5, 3.9, 4.9, -23.4, -23.2, '#3f6f94', LIT); }
  await finishSite(b, { id: 'terminal-cheonan', name: '천안 종합버스터미널', en: 'Cheonan Bus Terminal', ...CHEONAN, lat: 36.819589, lon: 127.156267, ry: .0471, near: 1900,
    footprint: [[-120.5, 50.6], [-3, 50.8], [-3, 30.4], [108.6, 30.4], [108.6, -11.4], [99.3, -11.4], [99.3, -24], [87, -24], [87, -32], [-4, -32], [-6, -24], [-60, -25], [-116, -28.5], [-120.5, -26]],
    coll: [[-115.5, -61, -24, 49.6, 38], [-58.4, -5, -23, 31.6, 36], [-58.4, -26, 31.6, 49.4, 13], [-23, -4, 32.4, 49.8, 11.4], [-5, 98.4, -23, -6, 24], [-5, 107.8, -10.6, 23.1, 18]],
    notes: 'Position, heading and street front from the mapped building (OpenStreetMap via Overture, ODbL, 11,919 m2), the street side in the south agrees with the mapped bus stops. Position and outline compared with satellite imagery: two tall shop blocks with a gap between them in the west, a lower corner building with a sunk glass roof, the terminal range on the coach yard in the north, which the map outline leaves out, a hall with a blue and white roof and a garden in front. The mapped height of 43 m is used for the tallest part with its roof structures. Estimated: heights of all other parts, facades, canopies, coach bays, roof plant. The department store in the same complex is shown without its name or logo, the sculptures of the garden are left out.' });
};


// ---- Cheonan city hall ----------------------------------------------------------------------------------------------
sites['civic-cheonan-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 17, emissive: [.72, .62, .42], waterOpts: { rough: .14, metal: .38 } });
  const stone = '#d2d1cb', shade = '#a9a7a0', frame = '#d6d9d8', glass = '#3d545d', roofC = '#d9d8d1';
  const rib2 = (o = {}) => ({ style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .32, ...o });
  // office tower of ten storeys in the south-east, glass with close horizontal blades towards the court
  const T = rect(6.8, 37.3, -8.7, 39.3), top = 40;
  prism(b, T, -8, top, stone, { top: false });
  const W = wallFrame([6.8, 39.3], [6.8, -8.7]);
  pane(b, W, 1.4, W.L - .6, 4.6, top - 1.4, .06, glass, GLASS);
  for (let k = 0; k < 9; k++) for (let i = 0; i < 12; i++) if (b.rng() < .3) pane(b, W, 1.6 + i * 3.8, 5.2 + i * 3.8, 5.2 + k * 3.72, 7.6 + k * 3.72, .09, '#5a6f74', LIT);
  for (let y = 5; y < top - 1; y += 1.24) rib(b, W, 1.4, W.L - .6, y, y + .16, .06, .62, '#8d9a9d', { ends: false });
  for (let u = 1.4; u < W.L; u += 7.6) rib(b, W, u - .14, u + .14, 4.6, top - 1.4, .06, .75, frame, { under: false });
  windows(b, [6.8, 39.3], [6.8, 2], { y0: .2, floors: 1, fh: 4.4, bay: 3.1, style: 'curtain', glass: '#5d7378', frame: shade, lit: .6 });
  for (const [p, q, y0, n] of [[[37.3, 39.3], [6.8, 39.3], 8.9, 8], [[37.3, -8.7], [37.3, 39.3], 12.6, 7], [[6.8, -8.7], [37.3, -8.7], 16.3, 6]]) windows(b, p, q, rib2({ y0, floors: n, fh: 3.72, bay: 3.1, margin: 2.2 }));
  // roof: broad white rim round a sunk plant deck, a raised slab with the landing circle in the north-east
  parapet(b, T, top, 1.4, stone, { t: 1.6, copeHex: '#e0dfd9' }); flat(b, rect(8.4, 35.7, -7.1, 37.7), top, roofC);
  prism(b, rect(22.4, 37, -8, 16.6), top, 43.6, stone, { roofHex: '#dcdcd5' }); lathe(b, 29.7, 3.4, [[4.6, 43.64], [3.9, 43.66]], '#4c9a5c', { sides: 28, smooth: false });
  for (const [x0, x1, z0, z1] of [[27.6, 28.3, 1.4, 5.4], [31.1, 31.8, 1.4, 5.4], [28.3, 31.1, 3.05, 3.75]]) flat(b, rect(x0, x1, z0, z1), 43.68, '#4c9a5c');
  for (const [x, z, w, d, h] of [[13, 24, 4, 5, 2.4], [18, 31, 9, 5, 1.6], [28, 30, 9, 6, 2], [27, 23, 5, 4, 2.6]]) addBox(b, x - w / 2, x + w / 2, top, top + h, z - d / 2, z + d / 2, '#a7aaa7');
  letters(b, '천안시청', { x: 6, y: 34, z: 32, h: 2.6, dir: [0, 1], bucket: LIT, hex: '#eef0ee', depth: .3 });
  // long narrow range along the whole north side with an open steel pergola in the middle
  const N = rect(-92, 70, -33, -25.4), hn = 13.8; prism(b, N, -9, hn, stone, { top: false });
  flat(b, rect(-92, -27.5, -33, -25.4), hn, roofC); flat(b, rect(25, 70, -33, -25.4), hn, roofC); flat(b, rect(-27.5, 25, -33, -25.4), 12.2, '#8f938f');
  parapet(b, rect(-92, -27.5, -33, -25.4), hn, .7, stone); parapet(b, rect(25, 70, -33, -25.4), hn, .7, stone);
  for (let x = -27; x <= 25; x += 3.45) addBox(b, x - .16, x + .16, 13.9, 14.5, -33, -25.4, frame, WALL, { bottom: true }); for (const z of [-32.8, -30.3, -27.8, -25.6]) addBox(b, -27.5, 25, 14, 14.4, z - .14, z + .14, frame, WALL, { bottom: true });
  windows(b, [-92, -33], [44, -33], rib2({ y0: .5, floors: 3, fh: 4.1, bay: 3.6 })); 
  // glass entrance porch on the north side
  prism(b, rect(4, 18, -40.6, -33), 4.6, 5.1, '#8fb0b6', { bucket: GLASS, bottom: true }); for (const x of [4.8, 11, 17.2]) lathe(b, x, -40, [[.2, -9], [.2, 4.6]], shade, { sides: 7 });
  // three storey block on the court with two flat roofs, set back from the round hall
  const S = [[32.4, -25.4], [32.4, -8.7], [6.8, -8.7], [6.8, 2], [-45.4, 2], [-45.4, -25.4]], hs = 12.4;
  prism(b, S, -8, hs, stone, { roofHex: roofC }); parapet(b, [[32.4, -25.4], [32.4, -8.7], [6.8, -8.7], [6.8, 2], [-45.4, 2], [-45.4, -25.4]], hs, .7, stone); addBox(b, -21.4, -20.9, hs, hs + .6, -25, 1.8, shade);
  windows(b, [6.8, 2], [-45.4, 2], { y0: .2, floors: 3, fh: 4, bay: 2.9, style: 'curtain', glass: '#4c666f', frame, lit: .45, fin: .2, finDepth: .4 });
  windows(b, [-45.4, 2], [-45.4, -25.4], rib2({ y0: .5, floors: 3, fh: 3.9, bay: 3.4 }));
  prism(b, rect(-24, -4, 2, 8.4), 4.3, 4.9, frame, { bottom: true }); for (const x of [-22.6, -14, -5.4]) lathe(b, x, 7.6, [[.3, -5], [.3, 4.3]], shade, { sides: 10 });
  // east block on the rising ground, its roof with a sunk light well
  const E = rect(44.4, 83.4, -32.9, -8.5); prism(b, E, -4, 16.6, stone, { roofHex: roofC }); parapet(b, E, 16.6, .8, stone); addBox(b, 50, 63, 16.6, 16.9, -21, -15, '#5e696b', GLASS); addBox(b, 45, 49.6, 16.6, 18.6, -22, -14, stone);
  windows(b, [83.4, -8.5], [44.4, -8.5], rib2({ y0: 7.6, floors: 2, fh: 4.1, bay: 3.6 })); windows(b, [44.4, -32.9], [83.4, -32.9], rib2({ y0: 4.4, floors: 3, fh: 3.9, bay: 3.6 }));
  // west wing: council chamber and auditorium, high range outside, lower range on the court
  const A = rect(-92.6, -72.6, -25.4, 106.6), hw = 13; prism(b, A, -9, hw, stone, { roofHex: roofC }); parapet(b, A, hw, .8, stone);
  windows(b, [-92.6, 106.6], [-92.6, -25.4], rib2({ y0: -.5, floors: 3, fh: 4.1, bay: 4, margin: 3 })); windows(b, [-72.6, 106.6], [-92.6, 106.6], { y0: -.5, floors: 3, fh: 4.1, bay: 3.4, style: 'curtain', glass, frame, lit: .3 });
  windows(b, [-72.6, 8], [-72.6, 37], rib2({ y0: .3, floors: 3, fh: 4, bay: 3.4 }));
  prism(b, rect(-72.6, -59.8, 38.2, 87), -8, 9.6, stone, { roofHex: '#a5abb0' }); prism(b, rect(-72.6, -59.8, 87, 106.4), -8, 11.4, stone, { roofHex: '#aeb3b6' });
  windows(b, [-59.8, 38.2], [-59.8, 87], { y0: .1, floors: 2, fh: 4.4, bay: 3.2, style: 'curtain', glass: '#4c666f', frame, lit: .45, fin: .2, finDepth: .4 }); windows(b, [-59.8, 106.4], [-72.6, 106.4], rib2({ y0: .2, floors: 2, fh: 4.6 }));
  // round hall at the corner, higher than its neighbours, with a white rim
  const cx = -72.6, cz = -7.4, r = 14.9;
  lathe(b, cx, cz, [[r, -8], [r, 1]], shade, { sides: 40 }); lathe(b, cx, cz, [[r - .4, 1], [r - .4, 13]], (k, i) => (i % 2 ? glass : '#46606a'), { sides: 40, bucket: (k, i) => (i % 5 === 0 ? LIT : GLASS) });
  for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * PI + .078; addBox(place(b, cx + r * cos(t), cz + r * sin(t), -t), -.45, .3, -6, 13, -.32, .32, stone); }
  for (const y of [4.8, 8.8]) lathe(b, cx, cz, [[r - .4, y - .25], [r - .1, y - .25], [r - .1, y + .25], [r - .4, y + .25]], frame, { sides: 40, smooth: false });
  lathe(b, cx, cz, [[r - .4, 13], [r + .7, 13.2], [r + .7, 15.2], [r - .5, 15.2], [r - .5, 14.5], [0, 14.9]], [shade, stone, '#e2e1db', stone, roofC], { sides: 40, smooth: false });
  // low range and roof gardens south of the tower
  prism(b, rect(20.4, 31.6, 39.3, 88), -6, 11.6, stone, { roofHex: roofC }); parapet(b, rect(20.4, 31.6, 39.3, 88), 11.6, .6, stone); windows(b, [20.4, 88], [20.4, 39.3], rib2({ y0: 3.4, floors: 2, fh: 4, bay: 3.4 })); windows(b, [31.6, 88], [20.4, 88], rib2({ y0: 3.4, floors: 2, fh: 4 }));
  for (let z = 42; z < 84; z += 3.4) addBox(b, 26, 30.6, 11.62, 11.9, z, z + .5, frame);
  prism(b, rect(31.6, 46, 41, 88), -6, 9.4, '#b5ad9f', { roofHex: '#cdbca8' }); flat(b, rect(36.6, 44.6, 43, 86), 9.42, '#6d6a4a');
  // brick paved court with the stepped square of darker lines
  const pc = '#c98f6c', pl = '#8f6a4c'; prism(b, rect(-39, -11, 9.6, 38), -6, .12, pc);
  for (const [h, w] of [[8.6, .55], [5.8, .45], [3, .45]]) for (const s of [-1, 1]) { flat(b, rect(-25 - h, -25 + h, 23.8 + s * h - w / 2, 23.8 + s * h + w / 2), .14, pl); flat(b, rect(-25 + s * h - w / 2, -25 + s * h + w / 2, 23.8 - h, 23.8 + h), .14, pl); }
  for (let i = 0; i < 5; i++) flagpole(b, -36 + i * 2.6, 6.4, 11, ['#dfe8f4', '#cfe5d4', '#f4f4f2', '#cfe5d4', '#dfe8f4'][i]);
  await finishSite(b, { id: 'civic-cheonan-city-hall', name: '천안시청', en: 'Cheonan City Hall', ...CHEONAN, lat: 36.81496, lon: 127.11406, ry: -.2465, near: 1900, h: 43.6,
    footprint: [[-93, -33.9], [3, -33.9], [3, -41.6], [19, -41.6], [19, -33.9], [84.2, -33.9], [84.2, -7.6], [38.6, -7.6], [38.6, 40.4], [46.6, 40.4], [46.6, 88.8], [19.6, 88.8], [19.6, 40.4], [-10.4, 40.4], [-40, 38.6], [-59, 38], [-59, 107.4], [-93.4, 107.4]],
    coll: [[6.8, 37.3, -8.7, 39.3, 41], [-92, 70, -33, -25.4, 14], [-45.4, 32.4, -25.4, -8.7, 12.4], [-45.4, 6.8, -8.7, 2, 12.4], [44.4, 83.4, -32.9, -8.5, 16.6], [-92.6, -72.6, -25.4, 106.6, 13], [-72.6, -59.8, 38.2, 106.4, 9.6], { pts: ellipse(cx, cz, r, r, 12).flat(), h: 15 }, [20.4, 31.6, 39.3, 88, 11.6], [31.6, 46, 41, 88, 9.4]],
    notes: 'Outlines of tower, long north range, court block, round hall, west wing and east block come from the mapped buildings (OpenStreetMap via Overture, ODbL), the tower height of about 40 m too. Position and outline compared with satellite imagery: long white range along the north with an open pergola, round hall at the north-west corner, west wing with a lower part on the court, tower with horizontal lines on its court side and a landing circle on the roof, low range with roof gardens to the south, brick paved court. In the oblique picture the tower roof stands about 27 m east of its foot, the model follows the foot. The council building and the auditorium stand beside the main building (https://namu.wiki/w/%EC%B2%9C%EC%95%88%EC%8B%9C%EC%B2%AD). Estimated: heights of the lower parts, number of storeys, all facades that a picture from above does not show, position of the name.' });
};

// ---- Gongseri cathedral ---------------------------------------------------------------------------------------------
sites['asan-gongseri-cathedral'] = async () => {
  const b = createHeritageBuilder({ seed: 1922, emissive: [.8, .52, .24], matteOpts: { rough: .8, metal: 0 } });
  const red = '#85503f', redD = '#754537', grey = '#6d6a66', greyL = '#85817a', slate = '#4b5457', slateD = '#3f474a', stone = '#a49e93', glass = '#5c5a62';
  const hw = 5.9, back = -14.4, front = 8.6, eave = 7.6, ridge = 13.4;
  // pointed arch of n points between u0 and u1
  const arch = (u0, u1, y0, ys) => { const w = u1 - u0, m = (u0 + u1) / 2, P = [[u0, y0], [u1, y0]]; for (let i = 0; i <= 5; i++) { const t = i / 5 * PI / 3; P.push([u0 + w * cos(t), ys + w * sin(t)]); } for (let i = 4; i >= 0; i--) { const t = i / 5 * PI / 3; P.push([u1 - w * cos(t), ys + w * sin(t)]); } return { P, m, top: ys + w * sin(PI / 3) }; };
  const poly = (f, P, d, hex, k = WALL) => { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; const t = [f.at(c[0], c[1], d), f.at(p[0], p[1], d), f.at(q[0], q[1], d)]; b.pushTri(k, t[0], t[2], t[1], hex); }); };
  const window1 = (f, u, w, y0, ys, lit = true) => { // grey brick surround, stained glass, mullion, sill
    poly(f, arch(u - w / 2 - .32, u + w / 2 + .32, y0 - .15, ys).P, .05, grey); const g = arch(u - w / 2, u + w / 2, y0, ys); poly(f, g.P, .1, glass, lit ? LIT : GLASS);
    pane(b, f, u - .05, u + .05, y0, g.top - .1, .14, '#3a3634'); for (let y = y0 + .8; y < ys; y += .8) pane(b, f, u - w / 2, u + w / 2, y - .03, y + .03, .13, '#3a3634');
    rib(b, f, u - w / 2 - .4, u + w / 2 + .4, y0 - .35, y0 - .12, 0, .28, stone);
  };
  const quoin = (f, u, y0, y1, d = .04) => { for (let y = y0, i = 0; y < y1; y += .42, i++) { const w = i % 2 ? .62 : .4; pane(b, f, u < f.L / 2 ? u : u - w, u < f.L / 2 ? u + w : u, y, min(y1, y + .42), d, grey); } };
  // nave with an apse of three sides at the back
  const N = [[-hw, front], [-hw, back + 3.2], [-2.6, back], [2.6, back], [hw, back + 3.2], [hw, front]];
  prism(b, inset0(N, .25), -6, .9, stone); prism(b, N, .9, eave, red, { top: false });
  const sides = [wallFrame([-hw, back + 3.2], [-hw, front]), wallFrame([hw, front], [hw, back + 3.2])].map(f => (f.at(0, 0, 1)[0] * f.at(0, 0, 0)[0] > hw * hw ? f : wallFrame([f.at(f.L, 0)[0], f.at(f.L, 0)[2]], [f.at(0, 0)[0], f.at(0, 0)[2]])));
  for (const f of sides) {
    const n = 6, w = f.L / n;
    for (let i = 0; i <= n; i++) { // stepped buttresses with sloped grey caps
      const u = min(f.L - .4, max(.4, i * w)); rib(b, f, u - .36, u + .36, -4, 4.2, 0, 1, redD); rib(b, f, u - .36, u + .36, 4.2, 6.4, 0, .55, redD);
      for (const [y, d0, d1] of [[4.2, 1.06, .5], [6.4, .6, 0]]) b.pushQuad(WALL, f.at(u + .42, y, d0), f.at(u - .42, y, d0), f.at(u - .42, y + .55, d1), f.at(u + .42, y + .55, d1), greyL);
      if (i < n) window1(f, u + w / 2 + (i ? 0 : -.0), 1.25, 2.3, 4.9);
    }
    rib(b, f, 0, f.L, .9, 1.15, 0, .16, grey); rib(b, f, 0, f.L, 7, 7.25, 0, .14, grey); for (let u = .3; u < f.L - .2; u += .62) rib(b, f, u - .14, u + .14, 7.25, 7.55, 0, .2, grey, { under: false });
  }
  for (const [p, q] of [[[-hw, back + 3.2], [-2.6, back]], [[-2.6, back], [2.6, back]], [[2.6, back], [hw, back + 3.2]]]) { const f0 = wallFrame(p, q), f = f0.at(0, 0, 1)[2] < f0.at(0, 0, 0)[2] || f0.at(0, 0, 1)[2] < p[1] ? f0 : wallFrame(q, p); window1(f, f.L / 2, 1.1, 3, 4.9); rib(b, f, 0, f.L, 7, 7.25, 0, .14, grey); rib(b, f, -.2, .35, -4, 6.6, -.1, .6, redD); }
  // roof
  const o = .45, rb = back + 5.4, E = [[-hw - o, front], [-hw - o, back + 3], [-2.8, back - o], [2.8, back - o], [hw + o, back + 3], [hw + o, front]];
  const ey = eave - .15; for (let i = 0; i + 1 < E.length; i++) { const [p, q] = [E[i], E[i + 1]], A = i === 0 ? front : rb, B = i === E.length - 2 ? front : rb; face(b, WALL, [p[0], ey, p[1]], [q[0], ey, q[1]], [0, ridge, B], [0, ridge, A], i % 2 ? slateD : slate, [0, 1, 0]); }
  for (const s of [-1, 1]) { for (let z = rb + .6; z < front; z += .75) tube(b, [[s * (hw + o), ey + .05, z], [0, ridge + .04, z]], .035, slateD, { sides: 3 }); addBox(b, min(s * (hw + o - .1), s * (hw + o + .14)), max(s * (hw + o - .1), s * (hw + o + .14)), ey - .2, ey + .02, back + 3, front, greyL, WALL, { bottom: true }); }
  tube(b, [[0, ridge + .08, rb], [0, ridge + .08, front]], .14, slateD);
  for (const z of [-3.6, 3]) for (const s of [-1, 1]) { const P = place(b, s * 3.4, z, s * PI / 2, 9.1); prism(P, rect(-.55, .55, -1.2, .45), 0, 1.3, redD, { top: false }); face(P, WALL, [-.75, 1.2, .7], [0, 2.1, .7], [0, 2.1, -1.8], [-.75, 1.2, -1.8], slateD, [-1, 1, 0]); face(P, WALL, [.75, 1.2, .7], [0, 2.1, .7], [0, 2.1, -1.8], [.75, 1.2, -1.8], slateD, [1, 1, 0]); P.pushTri(WALL, [-.55, 1.3, .45], [.55, 1.3, .45], [0, 2, .45], redD); pane(P, wallFrame([.35, .45], [-.35, .45]), 0, .7, .15, 1.2, .04, glass, LIT); }
  // west front: gable wall, two corner turrets, tower in the middle
  const G = wallFrame([hw + .3, front], [-hw - .3, front]), F = G.at(1, 0, 1)[2] > front ? G : wallFrame([-hw - .3, front], [hw + .3, front]), fy = ridge + .9;
  for (const d of [0, -.6]) { const P = [[0, .5], [F.L, .5], [F.L, eave + .5], [F.L / 2, fy], [0, eave + .5]]; poly(F, P, d, red); }
  for (const s of [0, 1]) face(b, WALL, F.at(s * F.L, eave + .5, .15), F.at(F.L / 2, fy, .15), F.at(F.L / 2, fy, -.75), F.at(s * F.L, eave + .5, -.75), greyL, [0, 1, 0]);
  prism(b, rect(-hw - .5, hw + .5, front - .6, front + .25), -6, .9, stone);
  for (const s of [-1, 1]) {
    const x = s * (hw - .1), z = front + .1, t = rect(x - .85, x + .85, z - .85, z + .85); prism(b, t, -5, 11, redD); for (const y of [4.4, 7.6, 10.4]) prism(b, rect(x - 1, x + 1, z - 1, z + 1), y, y + .28, greyL, { bottom: true });
    for (const [p, q] of [[[x + .85, z + .85], [x - .85, z + .85]]]) { const f0 = wallFrame(p, q), f = f0.at(0, 0, 1)[2] > z + .85 ? f0 : wallFrame(q, p); window1(f, .85, .4, 8.2, 9.5, false); }
    lathe(b, x, z, [[1.12, 11], [.9, 11.35], [0, 14.6]], slate, { sides: 4, smooth: false, a0: PI / 4, a1: 2.25 * PI }); tube(b, [[x, 14.4, z], [x, 15.3, z]], .05, '#8a8a80', { sides: 4 });
    window1(F, F.L / 2 + s * 3.35, .95, 2.4, 4.7);
  }
  const tw = 2.35, tz = front + 1.55, T = rect(-tw, tw, tz - tw, tz + tw), ty = 16.2;
  prism(b, rect(-tw - .25, tw + .25, tz - tw, tz + tw + .25), -6, .9, stone); prism(b, T, .9, ty, red);
  for (const [i, f] of [wallFrame([tw, tz + tw], [-tw, tz + tw]), wallFrame([-tw, tz + tw], [-tw, tz - tw]), wallFrame([-tw, tz - tw], [tw, tz - tw]), wallFrame([tw, tz - tw], [tw, tz + tw])].entries()) {
    const c = f.at(tw, 0, .5), g = hypot(c[0], c[2] - tz) > tw ? f : wallFrame([f.at(f.L, 0)[0], f.at(f.L, 0)[2]], [f.at(0, 0)[0], f.at(0, 0)[2]]);
    if (i !== 2) for (const u of [0, g.L]) quoin(g, u, .9, ty - .7);
    for (const y of i === 2 ? [15.4] : [5.6, 10.6, 15.4]) { rib(b, g, -.15, g.L + .15, y, y + .3, 0, .2, greyL); if (y > 15) for (let u = .2; u < g.L; u += .56) rib(b, g, u - .12, u + .12, y - .45, y, 0, .16, grey, { under: false }); }
    if (i !== 2) for (const u of [-.72, .72]) { poly(g, arch(tw + u - .52, tw + u + .52, 11.4, 13.4).P, .05, grey); poly(g, arch(tw + u - .34, tw + u + .34, 11.6, 13.4).P, .09, '#3b3431'); for (let y = 11.9; y < 13.6; y += .36) rib(b, g, tw + u - .34, tw + u + .34, y, y + .1, .06, .2, '#6b5c4d', { ends: false }); }
    if (i === 0) { // door in stepped arches, round window
      poly(g, arch(tw - 1.55, tw + 1.55, .9, 2.7).P, .06, grey); poly(g, arch(tw - 1.25, tw + 1.25, .9, 2.8).P, .1, stone); poly(g, arch(tw - .98, tw + .98, .9, 2.9).P, .14, '#4a3325');
      pane(b, g, tw - .03, tw + .03, .9, 4.2, .18, '#2c1f17'); const c1 = Array.from({ length: 16 }, (_, k) => [cos(k / 8 * PI), sin(k / 8 * PI)]);
      poly(g, c1.map(([p, q]) => [tw + p * 1.35, 8.1 + q * 1.35]), .06, grey); poly(g, c1.map(([p, q]) => [tw + p, 8.1 + q]), .1, glass, LIT); for (let k = 0; k < 4; k++) { const t = k / 4 * PI; tube(b, [g.at(tw - cos(t), 8.1 - sin(t), .14), g.at(tw + cos(t), 8.1 + sin(t), .14)], .05, '#3a3634', { sides: 4 }); }
    } else if (i !== 2) window1(g, tw, .9, 6.8, 8.6);
  }
  lathe(b, 0, tz, [[tw * 1.5, ty], [tw * 1.42, ty + .3]], greyL, { sides: 4, smooth: false, a0: PI / 4, a1: 2.25 * PI }); flat(b, rect(-tw - .2, tw + .2, tz - tw - .2, tz + tw + .2), ty + .3, slate);
  for (const x of [-1, 1]) for (const z of [-1, 1]) lathe(b, x * (tw - .3), tz + z * (tw - .3), [[.46, ty + .2], [.46, ty + 1.3], [0, ty + 3]], [redD, slate], { sides: 6, smooth: false });
  lathe(b, 0, tz, [[tw * .98, ty + .3], [tw * .82, ty + 1], [0, ty + 10.2]], (k, i) => (i % 2 ? slate : slateD), { sides: 8, smooth: false, a0: PI / 8, a1: PI * 2.125 });
  for (let i = 0; i < 4; i++) { const t = i * PI / 2, P = place(b, 1.72 * sin(t), tz + 1.72 * cos(t), t, ty + 1.2); P.pushTri(WALL, [-.42, 0, .3], [.42, 0, .3], [0, 1.7, .1], greyL); P.pushTri(LIT, [-.24, .12, .33], [.24, .12, .33], [0, 1.1, .2], '#6b5a48'); face(P, WALL, [.42, 0, .3], [0, 1.7, .1], [0, 1.7, -.9], [.42, 0, -.5], slate, [1, 1, 0]); face(P, WALL, [-.42, 0, .3], [0, 1.7, .1], [0, 1.7, -.9], [-.42, 0, -.5], slate, [-1, 1, 0]); }
  tube(b, [[0, ty + 10, tz], [0, ty + 12.1, tz]], .07, '#b9b4a4', { sides: 5 }); tube(b, [[-.55, ty + 11.4, tz], [.55, ty + 11.4, tz]], .07, '#b9b4a4', { sides: 5 });
  stairs(b, -2.2, 2.2, tz + tw + .25, -1.5, .9, stone, { n: 15, tread: .34 }); for (const s of [-1, 1]) prism(b, rect(s * 2.4 - .2, s * 2.4 + .2, tz + tw + .2, tz + tw + 3), -4, 1.2, stone);
  // the old zelkovas on both sides of the front and a low hedge
  addZelkovaTree(b, { x: -12.5, z: 15.5, y: -.6, scale: 1.75, seed: 4 }); addZelkovaTree(b, { x: 13, z: 12, y: -.6, scale: 1.5, seed: 9 });
  await finishSite(b, { id: 'asan-gongseri-cathedral', name: '아산 공세리성당', en: 'Asan Gongseri Cathedral', ...ASAN, lat: 36.883481, lon: 126.91407, ry: .33, night: 1.1, town: false,
    footprint: [[-7.2, -15.4], [7.2, -15.4], [7.2, 13.6], [-7.2, 13.6]], coll: [[-6, 6, -14.4, 8.7, 12], [-2.4, 2.4, 8.7, 12.5, 26], [-6.8, -4.9, 7.7, 9.6, 11], [4.9, 6.8, 7.7, 9.6, 11]],
    notes: 'Gothic brick church consecrated on 8 October 1922 to the design of its priest Devise with Chinese masons (https://encykorea.aks.ac.kr/Article/E0004356). Size and axis from the mapped outline of 25.5 x 11 m on the top of the church hill (OpenStreetMap via Overture, ODbL). The map gives no name: this outline was chosen for its place on the hilltop and its proportions, the entrance towards the village in the south is assumed. Position and outline compared with satellite imagery, which moved the church about 5 m to the north-west along its axis. Estimated: heights, bays, windows, details of the tower. Red and grey brick, one pointed spire between two small turrets follow general descriptions.' });
};
const inset0 = (P, d) => P.map(([x, z]) => [x + Math.sign(x) * d, z + Math.sign(z) * d]);

// ---- Hyeonchungsa ---------------------------------------------------------------------------------------------------
sites['asan-hyeonchungsa'] = async () => {
  const B = createHeritageBuilder({ seed: 1545, emissive: [.62, .46, .26], matteOpts: { rough: .74, metal: 0 } });
  const up = 1.6, b = place(B, 0, 0, 0, up); // the slope rises behind the hall: everything stands a little higher
  const granite = '#b8b3a8', light = '#c9c5ba', red = '#8a3b2c', plaster = '#ddd6c6', green = '#4f7263', ochre = '#b98c4a';
  const y0 = 1.7, wx = 9.6, wz = 5.2, yc = 7.1;
  // terrace of two steps cut into the slope
  prism(b, rect(-13.2, 13.2, -10.4, 14.4), -9, .5, granite, { roofHex: '#c1bdb2' });
  prism(b, rect(-12, 12, -8, 8), .5, y0, light, { roofHex: '#c1bdb2' }); prism(b, rect(-12.2, 12.2, -8.2, 8.2), y0 - .28, y0 + .02, granite);
  for (const x of [-6.2, 0, 6.2]) { const w = x ? 1.3 : 2; stairs(b, x - w, x + w, 8.2, .5, y0, light, { n: 7, tread: .32 }); for (const s of [-1, 1]) prism(b, rect(x + s * (w + .18) - .18, x + s * (w + .18) + .18, 8.2, 10.5), .5, 1.15, granite); }
  stairs(b, -4, 4, 14.4, -5.6, .5, light, { n: 38, tread: .32 });
  for (const s of [-1, 1]) { // stone rail along the terrace
    for (let x = 4.6; x <= 13; x += 2.1) addBox(b, s * x - .14, s * x + .14, .5, 1.5, 14, 14.28, light);
    addBox(b, min(s * 4.6, s * 13), max(s * 4.6, s * 13), 1.12, 1.3, 14.05, 14.23, light, WALL, { bottom: true });
    for (let z = -8; z <= 14; z += 2.2) addBox(b, s * 13 - .14, s * 13 + .14, .5, 1.5, z - .14, z + .14, light);
    addBox(b, s * 13 - .09, s * 13 + .09, 1.12, 1.3, -8, 14, light, WALL, { bottom: true });
    addStoneLantern(b, { cx: s * 7.6, cz: 12.2, x: s * 7.6, z: 12.2, y: .5, scale: 1.1 });
  }
  // five by three bays of red columns
  const X = [-9.6, -5.9, -2.05, 2.05, 5.9, 9.6], Zs = [-5.2, -2.4, 2.4, 5.2];
  prism(b, rect(-wx + .1, wx - .1, -wz + .1, 2.4), y0, yc + .3, plaster, { top: false });
  for (const x of X) for (const z of Zs) if (abs(x) > 9 || abs(z) > 5 || z === 2.4) { post(b, x, z, y0 + .18, yc, .29, red, 12); lathe(b, x, z, [[.5, y0], [.42, y0 + .2]], light, { sides: 10 }); }
  const back = wallFrame([-wx, -wz + .1], [wx, -wz + .1]), fr = wallFrame([wx, 2.4], [-wx, 2.4]), f = fr.at(0, 0, 1)[2] > 2.4 ? fr : wallFrame([-wx, 2.4], [wx, 2.4]);
  const u = x => x + wx;
  for (let i = 0; i < 5; i++) { const a = u(X[i]) + .3, c = u(X[i + 1]) - .3; lattice(b, f, a, c, y0 + .15, yc - 1, .06, { n: 4, wood: red, paper: '#d6caaf', bars: 2, rows: 5, bucket: i === 2 ? LIT : WALL }); pane(b, f, a, c, yc - 1, yc, .05, plaster); rib(b, f, a, c, yc - 1.05, yc - .85, 0, .14, red); }
  const side = [wallFrame([-wx + .1, 5.2], [-wx + .1, -5.2]), wallFrame([wx - .1, -5.2], [wx - .1, 5.2]), back].map(g => { const m = g.at(g.L / 2, 0, 1), k = g.at(g.L / 2, 0, 0); return hypot(m[0], m[2]) > hypot(k[0], k[2]) ? g : wallFrame([g.at(g.L, 0)[0], g.at(g.L, 0)[2]], [g.at(0, 0)[0], g.at(0, 0)[2]]); });
  for (const [k, g] of side.entries()) for (const y of [y0 + 1.5, yc - 1]) { const cut = k < 2 ? 2.8 : 0, rev = g.at(0, 0)[2] > 0; rib(b, g, k < 2 && rev ? cut : 0, k < 2 && !rev ? g.L - cut : g.L, y, y + .22, 0, .12, red); }
  // painted beam, brackets, plaque in Hangul
  for (const [y, h, d, hex] of [[yc - .1, .5, .22, green], [yc + .4, .18, .34, red], [yc + .58, .3, .2, ochre]]) prism(b, rect(-wx - d, wx + d, -wz - d, wz + d), y, y + h, hex, { bottom: true, top: false });
  const br = (x, z, dx, dz) => { for (const [i, h] of [green, ochre, green].entries()) { const e = .34 + i * .3, w = .15 + i * .03, y = yc + .84 + i * .24; addBox(b, x - (dx ? .1 : w * 2.4), x + (dx ? .1 : w * 2.4), y, y + .16, z - (dz ? .1 : w * 2.4), z + (dz ? .1 : w * 2.4), h, WALL, { bottom: true }); addBox(b, x - (dx ? 0 : .09) + min(0, dx * e), x + (dx ? 0 : .09) + max(0, dx * e), y, y + .2, z - (dz ? 0 : .09) + min(0, dz * e), z + (dz ? 0 : .09) + max(0, dz * e), h, WALL, { bottom: true }); } };
  for (let i = 0; i <= 15; i++) for (const s of [-1, 1]) br(-wx + 2 * wx * i / 15, s * (wz + .1), 0, s);
  for (let i = 1; i < 8; i++) for (const s of [-1, 1]) br(s * (wx + .1), -wz + 2 * wz * i / 8, s, 0);
  addBox(b, -1.9, 1.9, yc + .15, yc + 1.55, wz + .62, wz + .8, '#2d2a28', WALL, { bottom: true }); letters(b, '현충사', { x: 0, y: yc + .42, z: wz + .8, h: .86, hex: '#e6dcc0', depth: .04 });
  giwa(b, { hx: 12.5, hz: 8.1, g: 3.1, eave: 8.35, ridge: 13.2, lift: 1.1, pow: 1.36, step: .52, segs: 7, wx: wx + .3, wz: wz + .3, ridgeH: .75, ridgeW: .42, cap: '#d8d4c9', gable: '#a8674e', soffit: '#6f8a78', fascia: '#6b4634', drop: .26, rafters: .5, rafterHex: '#8a5240', board: .5 });
  await finishSite(B, { id: 'asan-hyeonchungsa', name: '아산 현충사 본전', en: 'Hyeonchungsa Shrine Main Hall, Asan', ...ASAN, lat: 36.811343, lon: 127.032289, ry: .13, night: .9, town: false,
    footprint: rect(-13.4, 13.4, -12, 12.4), coll: [[-9.6, 9.6, -5.2, 2.5, 13 + up], ...X.map(x => [x - .3, x + .3, 4.9, 5.5, 7 + up]), [-12, 12, -8, 8, 1.7 + up], [-6, 6, 8, 9.2, 1.1 + up], [-13.2, 13.2, -10.4, 14.4, .5 + up], ...Array.from({ length: 12 }, (_, i) => [-4, 4, 14.4, 26.4 - i, up - 5.5 + i * .5])],
    notes: 'Shrine to Admiral Yi Sun-sin, main hall of the site enlarged in the 1960s, a concrete hall in timber forms. Position and heading from the mapped outline of 25.5 x 22.5 m on the wooded slope at the head of the precinct (OpenStreetMap via Overture, ODbL). The map gives no name: the outline was chosen because it is the only large building at the top of the axis. Estimated: five by three bays, heights, terrace, stairs, colours and brackets. The plaque in Hangul follows general knowledge of the site. Position, heading and roof outline compared with satellite imagery: they agree within about a metre.' });
};

// ---- Maengssi Haengdan ----------------------------------------------------------------------------------------------
sites['folk-asan-maengssi-haengdan'] = async () => {
  const b = createHeritageBuilder({ seed: 1330, emissive: [.7, .5, .26], matteOpts: { rough: .82, metal: 0 } });
  const wood = '#6a5240', woodD = '#57422f', plaster = '#d5ccb9', stone = '#9c968a', y0 = .85, yc = 3.5;
  prism(b, rect(-6.1, 6.1, -4.3, 4.3), -4, .45, '#8f897d', { roofHex: '#a69c8a' }); prism(b, rect(-6.3, 6.3, 4.3, 5), -4, .3, stone);
  for (let x = -6; x < 6; x += .74) for (const z of [4.32, -4.42]) addBox(b, x + .04, x + .68, -.5, .4 + .06 * sin(x * 7), z - .04, z + .12, sin(x * 13) > 0 ? '#a19b8f' : '#8c867a');
  addBox(b, -1.1, 1.1, -2, .28, 5, 5.6, stone);
  // four by three bays: an open hall in the two middle bays, heated rooms at both ends running from front to back
  const X = [-5.2, -2.6, 0, 2.6, 5.2], Z = [-3.4, -1.15, 1.15, 3.4];
  for (const x of X) for (const z of Z) if (abs(x) > 2 || abs(z) > 3) { addBox(b, x - .15, x + .15, .5, yc, z - .15, z + .15, wood); addBox(b, x - .3, x + .3, .4, .62, z - .3, z + .3, stone); }
  for (const s of [-1, 1]) {
    const x0 = min(s * 2.6, s * 5.2), x1 = max(s * 2.6, s * 5.2);
    prism(b, rect(x0 + .06, x1 - .06, -3.34, 3.34), .45, yc, plaster, { top: false });
    const outer = s > 0 ? wallFrame([5.14, -3.34], [5.14, 3.34]) : wallFrame([-5.14, 3.34], [-5.14, -3.34]), o1 = outer.at(1, 0, 1)[0] * s > 5.2 ? outer : wallFrame([outer.at(outer.L, 0)[0], outer.at(outer.L, 0)[2]], [outer.at(0, 0)[0], outer.at(0, 0)[2]]);
    for (const [y, h] of [[y0 - .12, .2], [2.45, .16], [yc - .28, .28]]) rib(b, o1, 0, o1.L, y, y + h, 0, .1, wood);
    pane(b, o1, 0, o1.L, .45, y0 - .12, .05, '#a08d72'); lattice(b, o1, 2.5, 3.9, y0 + .1, 2.45, .05, { n: 1, wood: woodD, bars: 4, rows: 6, bucket: LIT });
    for (const z of [1, -1]) {
      const g0 = wallFrame([x0, z * 3.34], [x1, z * 3.34]), g = (g0.at(1, 0, 1)[2] - z * 3.34) * z > 0 ? g0 : wallFrame([x1, z * 3.34], [x0, z * 3.34]);
      pane(b, g, .1, g.L - .1, .45, y0 - .12, .05, '#a08d72'); for (const [y, h] of [[y0 - .12, .2], [2.5, .16], [yc - .28, .28]]) rib(b, g, 0, g.L, y, y + h, 0, .1, wood);
      if (z > 0) lattice(b, g, .55, g.L - .55, y0 + .1, 2.5, .05, { n: 2, wood: woodD, bars: 4, rows: 7, bucket: LIT }); else pane(b, g, .8, g.L - .8, 1.5, 2.3, .06, woodD);
      lattice(b, wallFrame(...(s > 0 ? [[2.66, 3.3], [2.66, -3.3]] : [[-2.66, -3.3], [-2.66, 3.3]])), .5, 6.1, y0 + .1, 2.5, .05, { n: 4, wood: woodD, bars: 2, rows: 5 });
    }
  }
  prism(b, rect(-2.55, 2.55, -3.3, 3.3), .55, y0, '#8a6a4b'); for (let x = -2.4; x < 2.5; x += .3) flat(b, rect(x, x + .025, -3.28, 3.28), y0 + .006, '#6b5038'); // boarded floor
  for (const [z, s] of [[3.3, 1], [-3.3, -1]]) { addBox(b, -2.6, 2.6, yc - .32, yc, z - .13, z + .13, wood, WALL, { bottom: true }); for (const c of [-2.55, .05]) { const g0 = wallFrame([c, z], [c + 2.5, z]), g = (g0.at(1, 0, 1)[2] - z) * s > 0 ? g0 : wallFrame([c + 2.5, z], [c, z]); if (s < 0) lattice(b, g, .1, 2.4, y0, yc - .35, 0, { n: 2, paper: '#806248', wood: woodD, bars: 0, rows: 1 }); else lattice(b, g, .1, 2.4, y0 + 1.75, yc - .35, 0, { n: 2, wood: woodD, bars: 5, rows: 1 }); } }
  // low pitched roofs without a second row of rafters: a main ridge between two cross gables
  const tile = { tile: '#565a5a', row: '#464a4a', ridgeHex: '#3d4141', gable: plaster, soffit: '#8d755c', fascia: woodD, drop: .2, rafterHex: '#6f553f', step: .36, rafters: .36, segs: 4, ridgeH: .36, ridgeW: .28, board: .34, pow: 1.18 };
  giwa(b, { ...tile, hx: 3.6, hz: 3.85, eave: 3.72, ridge: 5.95, lift: 0, wx: 3.6, wz: 3.3, ends: false });
  for (const s of [-1, 1]) {
    const g = place(b, s * 4, 0, PI / 2); giwa(g, { ...tile, hx: 4.75, hz: 2.45, eave: 3.72, ridge: 5.75, lift: .22, wx: 3.36, wz: 1.3 });
    for (const z of [-1, 1]) { const w0 = wallFrame([s * 4 - 1.3, z * 3.36], [s * 4 + 1.3, z * 3.36]), w = (w0.at(1, 0, 1)[2] - z * 3.36) * z > 0 ? w0 : wallFrame([s * 4 + 1.3, z * 3.36], [s * 4 - 1.3, z * 3.36]); rib(b, w, 0, w.L, 4.25, 4.45, 0, .16, wood); rib(b, w, 1.2, 1.4, 4.45, 5.4, 0, .14, wood); }
  }
  // yard: long wall with the gate below the house, short walls beside and behind it, the two old ginkgos in the west
  const walls = [[16.2, 24, 11.4, 21.3], [7.6, 19.4, -17.5, 10.9], [-20.3, 17.1, -17.5, 10.9], [-17.5, 10.9, -5.8, -6.9], [17.2, -7.6, 1.5, -11.2], [1.5, -11.2, -10.2, -15.3]], S0 = survey(36.746432, 127.041977, 0, 10), G = (x, z) => { const [u, v] = toWorld(x, z, 2.884), h = groundAt([[S0.X, S0.Z], [S0.X + u, S0.Z + v]], false); return h[1] - h[0] - .1; };
  for (const [x0, z0, x1, z1] of walls) { const n = round(hypot(x1 - x0, z1 - z0) / 5) || 1; for (let i = 0; i < n; i++) { const p = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, c] = p(i / n), [d, e] = p((i + 1) / n); addStoneWall(b, { x0: a, z0: c, x1: d, z1: e, y: G((a + d) / 2, (c + e) / 2), height: 1.7, thick: .55, skirtDepth: 2.6 }); } }
  { const g = place(b, 9.5, 20.35, -.41, G(9.5, 20.35)), t = { ...tile, hx: 2.5, hz: 1.3, eave: 2.5, ridge: 3.4, lift: .1, wx: 1.7, wz: .3, segs: 2, ridgeH: .24, step: .5, rafters: 0 }; for (const x of [-1.5, 1.5]) addBox(g, x - .16, x + .16, -2, 2.5, -.16, .16, wood); addBox(g, -2, 2, 2.2, 2.45, -.2, .2, wood, WALL, { bottom: true }); giwa(g, t); }
  addGinkgoTree(b, { x: 24.4, z: 1.8, y: G(24.4, 1.8), scale: 1.9, autumn: false, seed: 3 }); addGinkgoTree(b, { x: 21.2, z: -3.4, y: G(21.2, -3.4), scale: 1.7, autumn: false, seed: 8 });
  await finishSite(b, { id: 'folk-asan-maengssi-haengdan', name: '아산 맹씨행단', en: 'Asan Maengssi Haengdan Scholar House', ...ASAN, lat: 36.746432, lon: 127.041977, ry: 2.884, near: 1500, night: .9, town: false,
    footprint: rect(-7.2, 7.2, -5.4, 5.8), coll: [[-5.4, -2.6, -3.5, 3.5, 5], [2.6, 5.4, -3.5, 3.5, 5], [-6.1, 6.1, -4.3, 4.3, .45], ...walls.map(([x0, z0, x1, z1]) => { const L = hypot(x1 - x0, z1 - z0), u = -(z1 - z0) / L * .3, v = (x1 - x0) / L * .3; return { pts: [[x0 + u, z0 + v], [x1 + u, z1 + v], [x1 - u, z1 - v], [x0 - u, z0 - v]], h: max(G(x0, z0), G(x1, z1)) + 1.6 }; }), [23.8, 25, 1.2, 2.4, 6], [20.6, 21.8, -4, -2.8, 6]],
    notes: 'House of four by three bays, an open boarded hall in the two middle bays, heated rooms at both ends, single eaves and a main ridge meeting a cross gable at each end with gables to the front and back, big ginkgo tree in the front yard (https://encykorea.aks.ac.kr/Article/E0034334). Position, heading and size from the mapped outline of 13 x 9.5 m, 25 m from the listed point (OpenStreetMap via Overture, ODbL), taken as the eaves. The front faces down the slope to the north, which is an assumption from the terrain. Estimated: bay widths, heights, doors, height and stones of the walls. Position and outline of house, yard walls and the big trees west of it compared with satellite imagery, the gate stands where the path meets the lower wall.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
