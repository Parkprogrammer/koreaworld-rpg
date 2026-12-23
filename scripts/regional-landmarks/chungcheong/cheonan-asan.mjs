// Cheonan and Asan. Outlines, headings and tracks come from the map; the notes of each place say what is published and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/cheonan-asan.mjs [id ...]
import { createHeritageBuilder, addBox, addBlob, addGinkgoTree, addZelkovaTree, addStoneWall, addStoneLantern } from '../../lib/heritage-park-kit.mjs';
import {
  WALL, GLASS, LIT, rect, ellipse, prism, flat, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, stairs, flagpole, letters, finishSite,
} from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'cheonan-asan';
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
  gable = '#ddd8cc', soffit = '#8f6f55', fascia = '#5b4636', drop = .3, rafters = step, rafterHex = '#7a5a43', ridgeH = .8, ridgeW = .5, board = .6, ends = true }) {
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
  const rx = hx - g, wall = cap || ridgeHex;
  band(Array.from({ length: 13 }, (_, i) => { const x = -rx + 2 * rx * i / 12; return [x, Y(x * .999, 0), 0]; }), ridgeH, ridgeW, wall, ridgeHex);
  for (const sx of [1, -1]) {
    if (ends) addBox(b, sx * rx - ridgeW * .9, sx * rx + ridgeW * .9, Y(rx - .01, 0) - .1, Y(rx - .01, 0) + ridgeH * 1.75, -ridgeW * .62, ridgeW * .62, ridgeHex); // ridge end tile
    for (const s of [1, -1]) {
      const D = Array.from({ length: 5 }, (_, i) => r0 + (hz - r0) * i / 4);
      band(D.map(d => [sx * (rx - ridgeW * .6), Y(rx - .01, hz - d), s * (hz - d)]), ridgeH * .55, ridgeW * .8, wall, ridgeHex);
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
  prism(b, rect(-61, 61, -39, 30), -17, 4.2, shade, { roofHex: '#c2bfb6' });
  for (const [y, o] of [[3.75, .35], [1.7, .2]]) prism(b, rect(-61 - o, 61 + o, -39 - o, 30 + o), y, y + .45, light);
  stairs(b, -33, 33, 30.3, -3, 4.2, '#c9c6bd', { n: 45, tread: .33 });
  for (const s of [-1, 1]) {
    prism(b, rect(...(s < 0 ? [-35.4, -33] : [33, 35.4]), 30.3, 38.8), -17, 4.9, light);
    for (const x of [0]) prism(b, rect(s * 34.2 - 1, s * 34.2 + 1, 36.6, 38.6), 4.9, 6.6, granite);
  }
  // colonnade
  const top = 18.2, cx = [-54, -42, -30, -18, -6, 6, 18, 30, 42, 54], cols = [];
  for (const x of cx) for (const z of [-26, 26]) cols.push([x, z]);
  for (const x of [-54, 54]) for (const z of [-9, 9]) cols.push([x, z]);
  for (const [x, z] of cols) {
    addBox(b, x - 1.75, x + 1.75, 4.2, 4.9, z - 1.75, z + 1.75, shade);
    lathe(b, x, z, [[1.3, 4.9], [1.36, 9], [1.08, top]], light, { sides: 16 });
    [[1.5, 0], [2.3, .8], [3.2, 1.6]].forEach(([r, y]) => addBox(b, x - r, x + r, top + y, top + y + .82, z - r * .72, z + r * .72, y === .8 ? shade : light, WALL, { bottom: true }));
  }
  for (const x of cx.slice(0, -1)) for (const z of [-26, 26]) addBox(b, x + 4.9, x + 7.1, top + 1.5, top + 2.4, z - 1.1, z + 1.1, light, WALL, { bottom: true }); // a bracket between two columns
  const ring = (o, y0, y1, w, hex) => { prism(b, rect(-54 - o, 54 + o, -26 - o, 26 + o), y0, y1, hex, { top: false }); prism(b, rect(-54 - o + w, 54 + o - w, -26 - o + w, 26 + o - w), y0, y1, hex, { top: false }); flat(b, rect(-54 - o, 54 + o, -26 - o, 26 + o), y0, shade, { up: false, holes: [rect(-54 - o + w, 54 + o - w, -26 - o + w, 26 + o - w)] }); };
  ring(.8, top + 2.4, top + 4.4, 1.6, granite);
  flat(b, rect(-53, 53, -25, 25), top + 4.3, '#cbc5b8', { up: false });
  for (let x = -48; x <= 48; x += 12) for (const z of [-13, 0, 13]) flat(b, rect(x - 3.6, x + 3.6, z - 3.6, z + 3.6), top + 4.2, '#efe3c4', { up: false, bucket: LIT });
  // wings on both sides of the open central hall
  for (const s of [-1, 1]) {
    const P = s < 0 ? rect(-49, -20, -20, 20) : rect(20, 49, -20, 20);
    prism(b, P, 4.2, top + 4.3, granite, { top: false });
    const Q = P, side = [[0, 1], [1, 2], [2, 3], [3, 0]];
    for (const [i, j] of side) {
      const f = wallFrame(Q[i], Q[j]), n = round(f.L / 5.8), w = f.L / n;
      for (let k = 0; k < n; k++) {
        const u = k * w + w / 2; pane(b, f, u - 1.7, u + 1.7, 6.2, 16.6, .06, dark, GLASS); pane(b, f, u - 1.45, u + 1.45, 7.6, 12.6, .09, '#8d8468', LIT);
        for (const d of [-1.1, -.37, .37, 1.1]) rib(b, f, u + d - .1, u + d + .1, 6.2, 16.6, .06, .26, shade, { ends: false, under: false });
        for (const y of [7.5, 12.7]) rib(b, f, u - 1.7, u + 1.7, y - .12, y + .12, .06, .3, shade, { ends: false });
        rib(b, f, u - 2.1, u + 2.1, 16.6, 17.2, 0, .5, light);
        rib(b, f, u - w / 2 - .45, u - w / 2 + .45, 4.2, top + 4.3, 0, .55, light, { under: false });
      }
    }
  }
  // the white granite group of the Indomitable Koreans in the middle of the hall
  prism(b, rect(-8, 8, -11, -1), 4.2, 6.4, shade); prism(b, rect(-7, 7, -10, -2), 6.4, 7.2, light);
  const stone = '#e6e3db';
  for (const [x, z, H, lean] of [[0, -6.5, 9.2, 1.2], [-2.6, -5.6, 7.4, 1], [2.7, -5.8, 7.6, 1.2], [-4.6, -5, 5.8, .8], [4.8, -5, 5.6, .9], [-1.3, -4, 5.4, 1], [1.5, -3.8, 5, 1], [-3.4, -3.4, 3.8, .7], [3.6, -3.4, 3.9, .7]]) {
    const y = 7.2, h = H * 1.32, k = h / 7.6;
    lathe(b, x, z, [[1.35 * k, y], [1.05 * k, y + h * .45], [1.25 * k, y + h * .72], [.42 * k, y + h * .83]], stone, { sides: 9, sz: .75 });
    addBlob(b, { x, y: y + h * .92, z: z + .15, rx: .52 * k, ry: .66 * k, rz: .56 * k, hex: stone, shadeHex: '#c4c0b6', sunHex: '#f0eee8', jit: .04, sub: 1, seed: round(h * 10) });
    tube(b, [[x + .9 * k, y + h * .7, z], [x + 1.25 * k, y + h * .78, z + .8 * lean], [x + .7 * k, y + h * (.9 + .08 * lean), z + 1.5 * lean]], .26 * k, stone, { sides: 6 });
  }
  // the roof: tiled gable roof, 126 x 68 m, ridge 45 m above the ground
  const Y = giwa(b, { hx: 63, hz: 34, eave: 22.4, ridge: 42.6, lift: 1.5, pow: 1.32, step: 1.5, segs: 6, wx: 54, wz: 26, tile: '#68736f', row: '#56615e', ridgeHex: '#4b5552', gable: granite, soffit: '#cfccc3', fascia: '#c9c6bd', drop: .8, rafters: 1.5, rafterHex: '#e0ddd5', ridgeH: 1.7, ridgeW: 1.5, board: 2.1 });
  // beams and struts of the open gable, as on the hall of Sudeoksa
  for (const s of [-1, 1]) {
    const f = s > 0 ? wallFrame([54, -26], [54, 26]) : wallFrame([-54, 26], [-54, -26]);
    for (const [y, h] of [[25.2, 21], [30.4, 14.4], [35.4, 7.6]]) rib(b, f, 26 - h, 26 + h, y, y + 1.3, 0, .9, light);
    for (const [u, y0, y1] of [[-14.5, 22.6, 25.2], [14.5, 22.6, 25.2], [0, 22.6, 25.2], [-9, 26.5, 30.4], [9, 26.5, 30.4], [0, 26.5, 30.4], [-4.6, 31.7, 35.4], [4.6, 31.7, 35.4], [0, 36.7, 41]]) rib(b, f, 26 + u - .7, 26 + u + .7, y0, y1, 0, .8, light);
    for (const z of [-26, 0, 26]) addBox(b, s > 0 ? 54 : -62.4, s > 0 ? 62.4 : -54, Y(58, z) - 3, Y(58, z) - 1.5, z - .7, z + .7, light, WALL, { bottom: true });
  }
  const coll = [[-49, -20, -20, 20, 22], [20, 49, -20, 20, 22], [-8, 8, -11, -1, 7.2]];
  for (let i = 0; i < 9; i++) coll.push([i ? -33 : -61, i ? 33 : 61, i ? 30.3 : -39, i ? 38.6 - (i - 1) * .92 : 30.3, i ? .5 * i : 4.2]);
  for (const [x, z] of cols) coll.push([x - 1.2, x + 1.2, z - 1.2, z + 1.2, top]);
  await finishSite(b, { group, id: 'cheonan-independence-hall', name: '천안 독립기념관 겨레의 집', en: 'Independence Hall of Korea (Gyeoreui Jip)', ...CHEONAN, lat: 36.783528, lon: 127.223089, ry: .8956, h: 45, near: 2200, night: 1.2,
    footprint: rect(-63, 63, -39.6, 39.6), coll, notes: 'Position, heading and the front towards the square and the axis road come from the mapped outline (OpenStreetMap via Overture, ODbL, 111 x 78.5 m, taken as the terrace). Published size of the hall: 126 m long, 68 m deep, 45 m high, gable roof after the main hall of Sudeoksa, with the granite group of the Indomitable Koreans in the open central hall. The published pages could not be opened while modelling, these figures were given with the task. Estimated from general knowledge: number of columns, window pattern, roof colour, stairs, gable beams. The sculpture is a simplified group, not a copy.' });
};


// ---- Cheonan-Asan station -------------------------------------------------------------------------------------------
// Local x runs along the tracks. Tracks on the viaduct at z -24, -10, -3.4, 2, 8 and 24.
sites['station-ktx-cheonan-asan'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.72, .68, .56], waterOpts: { rough: .15, metal: .35 } });
  const white = '#d5d8d8', steel = '#b9bfc1', pale = '#c3c5c1', glass = '#5a7884', dark = '#3e474c';
  const L = 66, Z0 = -39.8, Z1 = 28.6, R = u => 14.6 + 11.4 * sin(PI * min(1, max(0, u))) ** .62; // roof section over all tracks
  // the lower storey encloses the concourse under the viaduct
  for (const [z, f] of [[Z1, wallFrame([L, Z1], [-L, Z1])], [Z0, wallFrame([-L, Z0], [L, Z0])]]) {
    const s = z > 0 ? 1 : -1, n = 22, w = f.L / n;
    prism(b, rect(-L, L, min(z, z - s * .5), max(z, z - s * .5)), -6, 5.6, pale);
    for (let i = 0; i < n; i++) {
      const u = i * w, door = i >= 9 && i <= 12;
      pane(b, f, u + .5, u + w - .5, door ? .1 : .9, 4.6, .06, door ? '#d9cda6' : glass, door || i % 3 === 1 ? LIT : GLASS);
      if (door) for (const d of [.33, .66]) pane(b, f, u + w * d - .06, u + w * d + .06, .1, 4.6, .1, dark);
      // glazed wall of the train hall, a steel rib at every bay
      const y1 = R(z > 0 ? .985 : .015);
      pane(b, f, u, u + w, 5.6, y1, .02, b.rng() < .25 ? '#66838d' : glass, b.rng() < .2 ? LIT : GLASS);
      rib(b, f, u - .22, u + .22, .1, y1 + .3, .02, .75, white, { under: false });
      pane(b, f, u + w / 2 - .06, u + w / 2 + .06, 5.6, y1, .08, steel);
    }
    for (const y of [5.5, 8.4, 11.3]) rib(b, f, 0, f.L, y, y + (y < 6 ? .7 : .14), .02, y < 6 ? 1.1 : .16, y < 6 ? white : steel);
    // entrance canopy on round columns, station name above it
    const z0 = s > 0 ? z : z - 8, z1 = s > 0 ? z + 8 : z;
    prism(b, rect(-16, 16, z0, z1), 5.3, 6, white, { bottom: true });
    for (const x of [-13, -4.5, 4.5, 13]) lathe(b, x, z + s * 6.6, [[.32, -4], [.32, 5.3]], steel, { sides: 10 });
    addBox(b, -9.2, 9.2, 8, 11.7, min(z + s * .3, z + s * .85), max(z + s * .3, z + s * .85), '#45535b', WALL, { bottom: true });
    letters(b, '천안아산역', { x: 0, y: 8.7, z: z + s * .85, h: 2.3, bucket: LIT, hex: '#eef1f2', depth: .3, dir: [s, 0] });
  }
  // arched roof of the train hall, thick edge, ribs below, glazed upper ends (open for the trains)
  const at = (x, u) => [x, R(u), Z0 - 1.6 + (Z1 - Z0 + 3.2) * u];
  sheet(b, (u, v) => at(-L - 3 + (2 * L + 6) * v, u), 26, 4, (u, v) => '#d3d7d8', { thick: .5, underHex: '#b3b9bb' });
  for (let i = 0; i <= 11; i++) { const x = -L + 12 * i; tube(b, Array.from({ length: 17 }, (_, k) => { const p = at(x, .01 + .98 * k / 16); return [p[0], p[1] + .32, p[2]]; }), .3, white, { sides: 5 }); tube(b, Array.from({ length: 13 }, (_, k) => { const p = at(x, .02 + .96 * k / 12); return [p[0], p[1] - 1.2 - 1.1 * sin(PI * k / 12), p[2]]; }), .16, steel, { sides: 4 }); }
  for (const s of [-1, 1]) {
    const n = 18; for (let i = 0; i < n; i++) { // glazed end above the trains
      const p = at(s * L, .02 + .96 * i / n), q = at(s * L, .02 + .96 * (i + 1) / n), y = 14.9;
      b.pushQuad(GLASS, [p[0], y, p[2]], [q[0], y, q[2]], [q[0], max(y, q[1] - .5), q[2]], [p[0], max(y, p[1] - .5), p[2]], glass);
      tube(b, [[p[0] + s * .1, y, p[2]], [p[0] + s * .1, max(y + .1, p[1] - .4), p[2]]], .11, white, { sides: 4 });
    }
    addBox(b, s * L - .4, s * L + .4, 14.4, 15, Z0, Z1, white, WALL, { bottom: true });
    letters(b, 'CHEONAN ASAN', { x: s * L + s * .5, y: 16.2, z: -5.6, h: 1.5, hex: '#3f5563', depth: .1, dir: [0, -s] });
  }
  // two island platforms with their own canopies beyond the hall
  for (const [z0, z1] of [[-22, -12], [10, 22]]) {
    const zc = (z0 + z1) / 2;
    prism(b, rect(-200, 200, z0, z1), 7.3, 8.5, '#a9aaa5', { bottom: true });
    for (const z of [z0 + .9, z1 - .9]) flat(b, rect(-200, 200, z - .15, z + .15), 8.52, '#c7a545');
    for (const s of [-1, 1]) {
      const f = (u, v) => [s * (L + 2 + (196 - L) * u), 13 + 1.1 * abs(2 * v - 1) ** 1.6, z0 + .6 + (z1 - z0 - 1.2) * v];
      sheet(b, f, 4, 6, '#ced2d3', { thick: .25, underHex: '#dadcdb' });
      for (let x = L + 8; x < 197; x += 12) { tube(b, [[s * x, 8.4, zc], [s * x, 12.9, zc]], .22, steel, { sides: 6 }); for (const e of [-1, 1]) tube(b, [[s * x, 11.6, zc], [s * x, 13.5, zc + e * (z1 - z0) * .38]], .1, steel, { sides: 4 }); addBox(b, s * x - 2.4, s * x + 2.4, 12.55, 12.7, zc - .16, zc + .16, '#f2efe2', LIT, { bottom: true }); }
    }
    for (let x = -L + 6; x <= L - 6; x += 12) { addBox(b, x - 1.2, x + 1.2, 8.5, 8.98, zc - .45, zc + .45, '#7a6a55'); tube(b, [[x + 6, 8.5, zc], [x + 6, 24.4, zc]], .3, white, { sides: 7 }); }
  }
  for (let i = 0; i < 9; i++) lathe(b, -20 + i * 5, 41, [[.14, -3], [.14, .85], [.05, .9]], '#8e9496', { sides: 7 });
  await finishSite(b, { group, id: 'station-ktx-cheonan-asan', name: '천안아산역 KTX 역사', en: 'Cheonan-Asan KTX Station', ...ASAN, lat: 36.79446, lon: 127.104382, ry: 1.769, near: 2200, night: 1.1,
    footprint: rect(-67, 67, -41, 37), coll: [[-66, 66, -39.8, -39.3, 14], [-66, 66, 28.1, 28.6, 14], ...[-13, -4.5, 4.5, 13].flatMap(x => [[x - .4, x + .4, 34.8, 35.6, 5.3], [x - .4, x + .4, -46.8, -46, 5.3]])],
    notes: 'Tracks, heading and width come from the mapped rails and the mapped station area (OpenStreetMap via Overture, ODbL): six elevated tracks with two island platforms, hall about 67 m wide, forecourt on the east side. The game keeps drawing the mapped concourse under the viaduct, this model encloses it. Estimated: the form of the curved roof, all heights, facade, length of the hall and of the platform canopies. No source with drawings or dimensions could be opened.' });
};

// ---- Cheonan bus terminal -------------------------------------------------------------------------------------------
sites['terminal-cheonan'] = async () => {
  const b = createHeritageBuilder({ seed: 43, emissive: [.74, .62, .42], waterOpts: { rough: .16, metal: .35 } });
  const stone = '#c9c4b9', panel = '#d6d4ce', shade = '#a29e95', glass = '#4d6873', dark = '#42494d';
  // tall shop block in the west
  const W = [[-116, 49.5], [-7, 49.8], [-7, 23], [-19.8, 23], [-19.8, -22.5], [-26.3, -25.2], [-114.6, -28.8], [-120, -25.3], [-115.9, 29.5]];
  prism(b, W, -6, 9.5, stone, { top: false });
  const up = rect(-114, -21, -23, 46);
  flat(b, W, 9.5, '#8e918f', { holes: [] });
  prism(b, up, 9.5, 38, panel, { roofHex: '#8b8f8e' }); parapet(b, up, 38, 1.4, shade);
  prism(b, rect(-84, -44, -8, 22), 38, 43, shade);
  for (const [x, z] of [[-104, -10], [-104, 4], [-104, 18], [-32, -8], [-32, 8]]) addBox(b, x - 4, x + 4, 38, 40.6, z - 4.5, z + 4.5, '#9ba0a0');
  // ground floor shop fronts all round
  windowsAll(b, W, { y0: .3, floors: 1, fh: 8.6, bay: 5.5, style: 'curtain', glass: '#5b6d70', frame: dark, lit: .45, minEdge: 9 });
  // closed panel walls with joints, glass corner to the square, a slit of windows at the top floor
  const south = wallFrame([-21, 46], [-114, 46]), f2 = wallFrame([-114, 46], [-114, -23]), f3 = wallFrame([-114, -23], [-21, -23]), f4 = wallFrame([-21, -23], [-21, 46]);
  for (const f of [south, f2, f3, f4]) {
    for (let y = 13.5; y < 37; y += 4.1) pane(b, f, .2, f.L - .2, y - .06, y + .06, .04, shade);
    for (let u = 4.6; u < f.L - 2; u += 4.6) pane(b, f, u - .05, u + .05, 9.6, 38, .04, shade);
    for (let u = 6; u < f.L - 8; u += 9.2) { pane(b, f, u, u + 7.4, 33.6, 36.2, .1, glass, b.rng() < .5 ? LIT : GLASS); rib(b, f, u - .2, u + 7.6, 33.3, 33.6, 0, .4, shade); }
  }
  windows(b, [-21, 46.2], [-49, 46.2], { y0: 9.6, floors: 6, fh: 3.95, bay: 3.4, style: 'curtain', glass, frame: '#c6cbcc', lit: .4, fin: .2, finDepth: .5 });
  rib(b, south, 0, 28, 33.2, 34.2, 0, 1.4, '#dfe1df');
  // long and lower terminal wing in the east
  const E = [[-19.8, -5.1], [62.3, -4.3], [71.7, -12.9], [98.1, -30.3], [97.7, -10.5], [107.9, -10.6], [107.7, 23.1], [-19.8, 23.1]];
  prism(b, E, -6, 17.6, stone, { roofHex: '#8d908d' }); parapet(b, E, 17.6, 1.1, shade);
  windows(b, [107.7, 23.1], [-7, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 3.8, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .35, sillHex: shade });
  windows(b, [107.7, 23.1], [-7, 23.1], { y0: .1, floors: 1, fh: 5.2, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .7, fin: .24 });
  windows(b, [107.9, -10.6], [107.7, 23.1], { y0: 6.2, floors: 3, fh: 3.7, bay: 4, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  windows(b, [-19.8, -5.1], [62.3, -4.3], { y0: 6.2, floors: 3, fh: 3.7, bay: 4, style: 'ribbon', sill: .9, head: .6, glass, frame: '#bfc2c0', lit: .3, sillHex: shade });
  windows(b, [-19.8, -5.1], [62.3, -4.3], { y0: .1, floors: 1, fh: 5, bay: 4.4, style: 'curtain', glass: '#64767a', frame: dark, lit: .6, fin: .24 });
  addBox(b, 40, 58, 17.6, 21.2, 0, 14, shade); addBox(b, 82, 94, 17.6, 20.6, 0, 12, '#9ba0a0');
  // entrance bay with the name
  prism(b, rect(8, 58, 23.1, 25.4), 5.4, 20.6, '#56636a', { bottom: true });
  letters(b, '천안종합터미널', { x: 33, y: 13, z: 25.4, h: 4.6, bucket: LIT, hex: '#e9eef0', depth: .35 });
  windows(b, [58, 25.4], [8, 25.4], { y0: 6.4, floors: 1, fh: 5, bay: 4, style: 'curtain', glass, frame: '#c6cbcc', lit: .6 });
  prism(b, rect(-6, 107, 23.1, 30.2), 4.7, 5.4, '#c9cccc', { bottom: true });
  for (let x = -2; x <= 104; x += 10.6) lathe(b, x, 29, [[.3, -5], [.3, 4.7]], '#8f9698', { sides: 9 });
  for (let x = 4; x < 104; x += 10.6) addBox(b, x - 1.4, x + 1.4, 4.62, 4.7, 26, 26.5, '#f3eedb', LIT, { bottom: true });
  // coach bays at the back under a long canopy
  prism(b, rect(-14, 60, -17, -6), 5.6, 6.3, '#c9cccc', { bottom: true });
  for (let x = -10; x <= 58; x += 8.5) { lathe(b, x, -15.4, [[.28, -5], [.28, 5.6]], '#8f9698', { sides: 8 }); addBox(b, x - .12, x + .12, .02, .16, -16.5, -6, '#dcdcd6'); }
  for (let i = 0; i < 8; i++) addBox(b, -7 + i * 8.5, -4.6 + i * 8.5, 3.9, 4.9, -6.6, -6.4, '#3f6f94', LIT);
  await finishSite(b, { group, id: 'terminal-cheonan', name: '천안 종합버스터미널', en: 'Cheonan Bus Terminal', ...CHEONAN, lat: 36.819589, lon: 127.156267, ry: .0471, near: 1900,
    footprint: [[-121, 50.5], [-6, 50.8], [-6, 30.5], [108.6, 30.5], [108.6, -11.4], [98.6, -11.4], [98.9, -31.2], [71, -17.4], [-18.5, -17.4], [-18.5, -27], [-116, -30], [-121, -26.5]],
    coll: [{ pts: W.flat(), h: 9.5 }, [-114, -21, -23, 46, 38], { pts: E.flat(), h: 17.6 }],
    notes: 'Outline and heading from the mapped building (OpenStreetMap via Overture, ODbL, 11,919 m2), the street side in the south agrees with the mapped bus stops of the terminal. Height of the tall part from the mapped building height of 43 m. Estimated: which part is tall, the height of the terminal wing, facade, canopies and coach bays. The department store in the same complex is shown without its name or logo.' });
};


// ---- Cheonan city hall ----------------------------------------------------------------------------------------------
sites['civic-cheonan-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 17, emissive: [.72, .62, .42], waterOpts: { rough: .14, metal: .38 } });
  const stone = '#cbc8bf', shade = '#a5a29a', frame = '#d3d6d5', glass = '#48656f', roofC = '#8c908d';
  // main tower, 40 m
  const T = rect(6.8, 37.3, -8.7, 39.3);
  prism(b, T, -8, 37.6, stone, { roofHex: roofC }); parapet(b, T, 37.6, 1.3, shade);
  windows(b, [6.8, 39.3], [6.8, 2], { y0: 5, floors: 8, fh: 3.95, bay: 3.1, style: 'curtain', glass, frame, lit: .3, fin: .2, finDepth: .35 });
  windows(b, [6.8, 39.3], [6.8, 5.6], { y0: .2, floors: 1, fh: 4.6, bay: 3.1, style: 'curtain', glass: '#5d7378', frame: shade, lit: .6 });
  windows(b, [37.3, 39.3], [6.8, 39.3], { y0: 5, floors: 8, fh: 3.95, bay: 3.1, style: 'ribbon', sill: 1, head: .7, glass, frame: shade, lit: .3, margin: 3 });
  windows(b, [37.3, -8.7], [37.3, 39.3], { y0: 9, floors: 7, fh: 3.95, bay: 3.2, style: 'punched', sill: 1, head: .8, glass, frame: shade, lit: .3 });
  windows(b, [6.8, -8.7], [37.3, -8.7], { y0: 20.8, floors: 4, fh: 3.95, bay: 3.2, style: 'punched', sill: 1, head: .8, glass, frame: shade, lit: .3 });
  for (const z of [3.5, 37.8]) addBox(b, 5.9, 8.4, -6, 38.9, z - 1.4, z + 1.4, stone);
  prism(b, rect(4.6, 39, 1, 40.6), 38.9, 39.6, frame, { bottom: true }); // thin roof plate on short posts
  for (const x of [8, 36]) for (const z of [4, 14, 26, 38]) addBox(b, x - .3, x + .3, 37.6, 38.9, z - .3, z + .3, shade);
  addBox(b, 15, 29, 39.6, 41.4, 8, 26, shade);
  letters(b, '천안시청', { x: 6.3, y: 33.7, z: 20.6, h: 3, dir: [0, 1], bucket: LIT, hex: '#eef0ee', depth: .3 });
  // four storey slab behind the forecourt, entrance hall of glass
  const S = [[32.4, -33], [32.4, -8.7], [6.8, -8.7], [6.8, 2], [-45.4, 2], [-45.4, -33]];
  prism(b, S, -8, 17.4, stone, { roofHex: roofC }); parapet(b, S, 17.4, 1.1, shade);
  windows(b, [-14, 2], [-45.4, 2], { y0: .4, floors: 4, fh: 4.15, bay: 3.2, style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .35 });
  windows(b, [32.4, -33], [32.4, -8.7], { y0: 5, floors: 3, fh: 4, bay: 3.2, style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .3 });
  windows(b, [-45.4, -33], [32.4, -33], { y0: .4, floors: 4, fh: 4.15, bay: 3.2, style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .3 });
  const A = [[6.8, 5.6], [-13.4, 5.6], [-13.4, 1.6], [6.8, 1.6]], a = '#5b7a84';
  prism(b, A, -6, 16.4, a, { bucket: GLASS, roofHex: frame });
  windows(b, [6.8, 5.6], [-13.4, 5.6], { y0: .1, floors: 4, fh: 4.05, bay: 2.5, style: 'curtain', glass: a, frame, lit: .55, margin: .1, fin: .22, finDepth: .3 });
  prism(b, rect(-12, 5.6, 5.6, 12.4), 4.6, 5.3, frame, { bottom: true });
  for (const x of [-10.8, -3.2, 4.4]) lathe(b, x, 11.4, [[.35, -5], [.35, 4.6]], shade, { sides: 10 });
  // links and the round hall in the west
  const K = rect(-91.9, -45.4, -32.9, -22.2);
  prism(b, K, -8, 9.4, stone, { roofHex: roofC }); parapet(b, K, 9.4, .8, shade);
  windows(b, [-91.9, -32.9], [-45.4, -32.9], { y0: .4, floors: 2, fh: 4.2, bay: 3.6, style: 'ribbon', glass, frame: shade, lit: .3 });
  const cx = -72.5, cz = -7.3, r = 14.4;
  lathe(b, cx, cz, [[r, -8], [r, 1]], shade, { sides: 40 });
  lathe(b, cx, cz, [[r - .5, 1], [r - .5, 12.4]], (k, i) => (i % 2 ? glass : '#54717b'), { sides: 40, bucket: (k, i) => (i % 5 === 0 ? LIT : GLASS) });
  for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * PI + .078; addBox(place(b, cx + r * cos(t), cz + r * sin(t), -t), -.45, .35, -6, 13, -.32, .32, stone); }
  for (const y of [4.6, 8.6]) lathe(b, cx, cz, [[r - .5, y - .25], [r - .2, y - .25], [r - .2, y + .25], [r - .5, y + .25]], frame, { sides: 40, smooth: false });
  lathe(b, cx, cz, [[r - .5, 12.4], [r + 1.4, 13], [r + 1.4, 14], [r - 1, 14.4], [5.2, 16], [5.2, 17.4], [0, 18.2]], [shade, frame, frame, '#a9aeac', '#a9aeac', frame, frame], { sides: 40, smooth: false });
  // forecourt
  for (let i = 0; i < 5; i++) flagpole(b, -30 + i * 2.6, 16, 11, ['#dfe8f4', '#cfe5d4', '#f4f4f2', '#cfe5d4', '#dfe8f4'][i]);
  prism(b, rect(-38, -20, 20, 21), -5, 1.3, '#8f8b82'); letters(b, '천안시청', { x: -29, y: .3, z: 21, h: .75, hex: '#e6e4dc', depth: .06 });
  await finishSite(b, { group, id: 'civic-cheonan-city-hall', name: '천안시청', en: 'Cheonan City Hall', ...CHEONAN, lat: 36.81496, lon: 127.11406, ry: -.2465, near: 1900, h: 41.4,
    footprint: [[39.2, -33.9], [39.2, 40.8], [4.4, 40.8], [4.4, 13], [-46, 13], [-58, 8.4], [-72.5, 9.6], [-90, 2], [-93, -8], [-93, -33.9]],
    coll: [[6.8, 37.3, -8.7, 39.3, 37.6], [-45.4, 32.4, -33, -8.7, 17.4], [-45.4, 6.8, -8.7, 2, 17.4], [-13.4, 6.8, 2, 5.6, 16.4], [-91.9, -45.4, -32.9, -22.2, 9.4], { pts: ellipse(cx, cz, r, r, 12).flat(), h: 13 }],
    notes: 'All outlines (40 m office tower, long slab, link and round hall) and the tower height come from the mapped buildings (OpenStreetMap via Overture, ODbL). The ground rises about 5 m to the south-east, the lowest storey of the tower is cut into the slope there. Estimated: the front towards the square, height of the lower parts, number of storeys, facade, roof plate, use of the round hall. No page with drawings or photographs could be opened, so the facade is a plausible one, not the recorded one.' });
};

// ---- Gongseri cathedral ---------------------------------------------------------------------------------------------
sites['asan-gongseri-cathedral'] = async () => {
  const b = createHeritageBuilder({ seed: 1922, emissive: [.8, .52, .24], matteOpts: { rough: .8, metal: 0 } });
  const red = '#85503f', redD = '#754537', grey = '#6d6a66', greyL = '#85817a', slate = '#4b5457', slateD = '#3f474a', stone = '#a49e93', glass = '#5c5a62';
  const hw = 5.5, back = -13, front = 9.2, eave = 7.6, ridge = 13.4;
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
  await finishSite(b, { group, id: 'asan-gongseri-cathedral', name: '아산 공세리성당', en: 'Asan Gongseri Cathedral', ...ASAN, lat: 36.883439, lon: 126.914089, ry: .342, night: 1.1, town: false,
    footprint: [[-6.8, -14], [6.8, -14], [6.8, 14], [-6.8, 14]], coll: [[-5.6, 5.6, -13, 9.3, 12], [-2.4, 2.4, 9.3, 13.1, 26], [-6.4, -4.5, 8.3, 10.2, 11], [4.5, 6.4, 8.3, 10.2, 11]],
    notes: 'Gothic brick church consecrated on 8 October 1922 to the design of its priest Devise with Chinese masons (https://encykorea.aks.ac.kr/Article/E0004356). Position, size and axis from the mapped outline of 25.5 x 11 m on the top of the church hill (OpenStreetMap via Overture, ODbL). The map gives no name: this outline was chosen for its place on the hilltop and its proportions, the entrance towards the village in the south is assumed. Estimated: heights, bays, windows, details of the tower. Red and grey brick, one pointed spire between two small turrets follow general descriptions.' });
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
  await finishSite(B, { group, id: 'asan-hyeonchungsa', name: '아산 현충사 본전', en: 'Hyeonchungsa Shrine Main Hall, Asan', ...ASAN, lat: 36.811343, lon: 127.032289, ry: .13, night: .9, town: false,
    footprint: rect(-13.4, 13.4, -12, 12.4), coll: [[-9.6, 9.6, -5.2, 2.5, 13 + up], ...X.map(x => [x - .3, x + .3, 4.9, 5.5, 7 + up]), [-12, 12, -8, 8, 1.7 + up], [-6, 6, 8, 9.2, 1.1 + up], [-13.2, 13.2, -10.4, 14.4, .5 + up], ...Array.from({ length: 12 }, (_, i) => [-4, 4, 14.4, 26.4 - i, up - 5.5 + i * .5])],
    notes: 'Shrine to Admiral Yi Sun-sin, main hall of the site enlarged in the 1960s, a concrete hall in timber forms. Position and heading from the mapped outline of 25.5 x 22.5 m on the wooded slope at the head of the precinct (OpenStreetMap via Overture, ODbL). The map gives no name: the outline was chosen because it is the only large building at the top of the axis. Estimated: five by three bays, heights, terrace, stairs, colours and brackets. The plaque in Hangul follows general knowledge of the site.' });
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
  // yard: low stone wall with a gap for the gate, the two old ginkgos
  for (const [x0, z0, x1, z1] of [[-9, -7.2, 17, -7.2], [17, -7.2, 17, 13], [17, 13, 8.4, 13], [5.6, 13, -8, 13]]) addStoneWall(b, { x0, z0, x1, z1, y: -.6, height: 1.7, thick: .55, skirtDepth: 3.4 });
  for (const x of [5.5, 8.5]) addBox(b, x - .16, x + .16, -3, 2.4, 12.84, 13.16, wood); addBox(b, 5, 9, 2.2, 2.45, 12.8, 13.2, wood, WALL, { bottom: true });
  { const g = place(b, 7, 13); giwa(g, { ...tile, hx: 2.3, hz: 1.2, eave: 2.5, ridge: 3.3, lift: .1, wx: 1.7, wz: .3, segs: 2, ridgeH: .24 }); }
  addGinkgoTree(b, { x: 12.6, z: 7.4, y: -.5, scale: 1.9, autumn: false, seed: 3 }); addGinkgoTree(b, { x: 12.8, z: -1.6, y: -.2, scale: 1.7, autumn: false, seed: 8 });
  await finishSite(b, { group, id: 'folk-asan-maengssi-haengdan', name: '아산 맹씨행단', en: 'Asan Maengssi Haengdan Scholar House', ...ASAN, lat: 36.746432, lon: 127.041977, ry: 2.884, near: 1500, night: .9, town: false,
    footprint: rect(-7.2, 7.2, -5.4, 5.8), coll: [[-5.4, -2.6, -3.5, 3.5, 5], [2.6, 5.4, -3.5, 3.5, 5], [-6.1, 6.1, -4.3, 4.3, .45], [-9, 17, -7.5, -6.9, 1.1], [16.7, 17.3, -7.2, 13, 1.1], [8.6, 17, 12.7, 13.3, 1.1], [-8, 5.4, 12.7, 13.3, 1.1], [12, 13.2, 6.8, 8, 6], [12.2, 13.4, -2.2, -1, 6]],
    notes: 'House of four by three bays, an open boarded hall in the two middle bays, heated rooms at both ends, single eaves and a main ridge meeting a cross gable at each end with gables to the front and back, big ginkgo tree in the front yard (https://encykorea.aks.ac.kr/Article/E0034334). Position, heading and size from the mapped outline of 13 x 9.5 m, 25 m from the listed point (OpenStreetMap via Overture, ODbL), taken as the eaves. The front faces down the slope to the north, which is an assumption from the terrain. Estimated: bay widths, heights, doors, yard wall, gate and the places of the trees.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
