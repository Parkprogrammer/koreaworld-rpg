// Sejong: library, presidential archives, arboretum greenhouse, city hall, arts centre, lake stage and the ring footbridge.
// Outlines and headings come from the map, forms from published descriptions, heights and facade details are estimates.
// Run: node scripts/regional-landmarks/chungcheong/sejong.mjs [id ...]
import { ShapeUtils, Vector2 } from 'three';
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, flat, prism, parapet, lathe, outward, wallFrame, pane, rib, windows, windowsAll, tube, sheet, letters, stairs, flagpole, toLocal, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, { sin, cos, PI, hypot, min, max, abs, round, sqrt } = Math;
const gu = '세종특별자치시', enGu = 'Sejong Special Self-Governing City';
const lerp = (a, c, t) => a + (c - a) * t;
// Triangles of an outline, each turned so that it faces up.
const tri = P => ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), []).map(([i, j, k]) => ((P[j][0] - P[i][0]) * (P[k][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[k][0] - P[i][0]) > 0 ? [i, k, j] : [i, j, k]));
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);

// Glass wall whose head and foot follow curves: top(u) and bot(u) in metres along the wall. Panes, floor bands, slim fins.
function curvedWall(b, p, q, { top, bot = () => 0, fh = 4.5, bay = 2.6, y0 = 0, glass = '#4d6674', frame = '#d5d9da', fin = .3, band = .5, lit = .35 }) {
  const f = wallFrame(p, q), n = max(1, round(f.L / bay)), w = f.L / n;
  for (let i = 0; i < n; i++) {
    const u0 = i * w, u1 = u0 + w, t0 = top(u0), t1 = top(u1), b0 = bot(u0), b1 = bot(u1);
    for (let y = y0; y < max(t0, t1); y += fh) for (const [lo, hi, d, hex, bucket] of [[y, y + fh - band, 0, glass, b.rng() < lit ? LIT : GLASS], [y + fh - band, y + fh, .05, frame, WALL]]) {
      const a0 = max(lo, b0), a1 = max(lo, b1), c0 = min(hi, t0), c1 = min(hi, t1);
      if (c0 <= a0 + .01 && c1 <= a1 + .01) continue;
      b.pushQuad(bucket, f.at(u1, a1, d), f.at(u0, a0, d), f.at(u0, max(a0, c0), d), f.at(u1, max(a1, c1), d), hex);
    }
  }
  if (fin) for (let i = 0; i <= n; i++) { const u = i * w, lo = max(y0, bot(u)); if (top(u) > lo + .3) rib(b, f, u - .07, u + .07, lo, top(u), 0, fin, frame, { under: false }); }
}
const doors = (b, x, z, n, h = 2.6) => { for (let i = 0; i < n; i++) { const u = x + (i - n / 2) * 1.7, f = wallFrame([u + 1.6, z], [u, z]); pane(b, f, .05, 1.55, .1, h, .06, '#7f97a0', LIT); } };

// ---------------------------------------------------------------------------------------------------------------------
// National Library: an open book, the roof sheet sags in the middle and curls up at both ends, glass between.
sites['lib-national-sejong'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.8, .7, .5], waterOpts: { rough: .1, metal: .35 } });
  const white = '#e6e7e4', shade = '#b9bcba', grey = '#a9adab', X = 43.4, Zf = 30.4, base = 33, H = 26.5;
  const roof = x => 17.5 + (H - 17.5) * (abs(x) / X) ** 2.1;                 // top of the page
  const side = x => (abs(x) <= base ? 0 : (H - 1.4) * ((abs(x) - base) / (X - .9 - base)) ** .62); // the curl at the ends
  const zf = 27.4, cx = [-14.8, 18.9], cz = [-11.2, 11.4], deckY = 11;     // the open court in the middle of the roof
  box(b, -base - 1, base + 1, -zf, zf, -9, .05, '#a9aaa6');
  // roof sheet in four fields around the court
  for (const [x0, x1, z0, z1, n] of [[-X, cx[0], -Zf, Zf, 14], [cx[1], X, -Zf, Zf, 13], [...cx, -Zf, cz[0], 8], [...cx, cz[1], Zf, 8]])
    sheet(b, (u, v) => { const x = lerp(x0, x1, u); return [x, roof(x), lerp(z0, z1, v)]; }, n, 1, white, { thick: 1.3, underHex: shade });
  for (const s of [-1, 1]) sheet(b, (u, v) => { const t = u, y = (H - .7) * t, x = s * (base + (X - .7 - base) * t ** (1 / .62)); return [x, y, lerp(-Zf, Zf, s > 0 ? 1 - v : v)]; }, 14, 1, white, { thick: 1.1, underHex: shade });
  for (const s of [-1, 1]) {
    const p = s > 0 ? [-X + 1, zf] : [X - 1, -zf], q = [-p[0], p[1]], f = wallFrame(q, p), at = u => f.at(u, 0)[0];
    curvedWall(b, q, p, { top: u => roof(at(u)) - 1.25, bot: u => side(at(u)) + (abs(at(u)) > base ? .9 : 0), fh: 4.6, bay: 2.23, fin: .55, band: .45, glass: '#587581', frame: '#dfe2e2', lit: .5 });
  }
  // court: lawn, timber deck, planting, glazed walls all round
  flat(b, rect(...cx, ...cz), deckY, '#77736c'); box(b, cx[0], 3, -.5, cz[1], deckY, deckY + .12, '#8f9466'); box(b, 3, 14, 0, cz[1], deckY, deckY + .08, '#c3bfb4'); box(b, 13.5, cx[1], -6, 5, deckY, deckY + .9, '#5f7a45');
  { const C = [[cx[0], cz[0]], [cx[0], cz[1]], [cx[1], cz[1]], [cx[1], cz[0]]]; C.forEach((p, i) => { const q = C[(i + 1) % 4], f = wallFrame(p, q); curvedWall(b, p, q, { top: u => roof(f.at(u, 0)[0]) - .6, y0: deckY, fh: 4, bay: 2.8, fin: .15, band: .4, glass: '#57707b', frame: shade, lit: .45 }); }); }
  // roof blocks beside the court: two louvred plant houses, a long bar, a sunken terrace
  const house = (x0, x1, z0, z1, top, n) => { const y = min(roof(x0), roof(x1)) - 1.6; box(b, x0, x1, z0, z1, y, top, '#c5c8c6', { roofHex: grey }); parapet(b, rect(x0, x1, z0, z1), top, .6, '#cfd2d0', { t: .5 }); for (let i = 0; i < n; i++) { const x = lerp(x0 + .8, x1 - .8, (i + .22) / n), w = (x1 - x0) / n * .42; box(b, x, x + w, z0 + 1, z1 - 1, top, top + .12, '#3d474c'); } };
  house(-33.2, -16.8, 1.7, 18.3, 23, 3); house(20, 41.8, -7.7, 11.2, 25.6, 5);
  house(-28, 22.6, -20, -11.4, 20.6, 0); for (const [x, z] of [[-26, -17], [-24.4, -17], [-22.8, -17], [9, -14], [11, -17], [13, -14], [15, -17.5], [18, -15]]) box(b, x, x + 1.1, z, z + 1.2, 20.6, 21.7, '#d9dbd8');
  box(b, 22.6, 33.4, -18, -8.4, 18, 20.4, '#d5d6d2', { roofHex: '#dddcd6' }); parapet(b, rect(22.6, 33.4, -18, -8.4), 20.4, 1.1, shade); box(b, 27, 30, -16, -13.4, 20.4, 21.8, '#8e9496');
  box(b, -29.6, -23.4, -8.4, 3, 19, 21.4, '#d9dad6'); 
  // long glazed recess at each short end and the skylights over the reading rooms
  const slot = (x0, x1, z0, z1, hex) => { const y = x => roof(x) + .07; b.pushQuad(GLASS, [x0, y(x0), z1], [x1, y(x1), z1], [x1, y(x1), z0], [x0, y(x0), z0], hex); };
  for (const [a, c, z0, z1] of [[-41, -35.6, -9.6, -4.6], [-35.6, -30.2, -9.6, -4.6], [38.6, 42.4, 15, 20.2]]) slot(a, c, z0, z1, '#46545b');
  for (const [x, z, w] of [[-10, 14.4, 2.3], [-5.6, 15.6, 1.6], [-5.6, 13.1, 1.6], [0, 14.2, 1.4], [1.5, 20, 1.1], [7.5, 17, 1.1]]) { const y = roof(x); box(b, x - w, x + w, z - w * .8, z + w * .8, y - .5, y + .35, '#cbcdca', { roofHex: '#6f8188' }); }
  for (let i = 0; i < 5; i++) for (const z of [19.5, 23.5]) { const x = -31 + i * 3.6; slot(x, x + 1.4, z, z + 1.5, '#c0c3c1'); }
  // shallow terrace cut into the roof on the park side
  for (let i = 0; i < 6; i++) { const x0 = -26 + i * 7.4, x1 = x0 + 7.4, y = x => roof(x) + .05; b.pushQuad(WALL, [x0, y(x0), -20.4], [x1, y(x1), -20.4], [x1, y(x1), -28.4], [x0, y(x0), -28.4], i % 2 ? '#d6d7d3' : '#d9dad6'); }
  // entrance on the plaza
  box(b, -9, 9, zf, zf + 7.5, 4.3, 4.9, white, { bottom: true });
  for (const x of [-8.3, 8.3]) box(b, x - .25, x + .25, zf + 6.4, zf + 6.9, -4, 4.3, shade, { top: false });
  box(b, -7, 7, zf - .1, zf + 2.6, -4, 4.3, '#6f8791', { bucket: GLASS, top: false });
  doors(b, 0, zf + 2.6, 6, 2.8);
  letters(b, '국립세종도서관', { y: 5.1, z: zf + 7.1, h: 1.25, hex: '#3d474c', depth: .2 });
  box(b, -24, 24, zf, zf + 9, -9, .12, '#b4b1a8');
  for (const s of [-1, 1]) { box(b, s * 18 - 4, s * 18 + 4, zf + 3, zf + 6, -3, .65, '#9a988f'); box(b, s * 18 - 3.7, s * 18 + 3.7, zf + 3.3, zf + 5.7, .6, .85, '#5c7048'); }
  await finishSite(b, { id: 'lib-national-sejong', name: '국립세종도서관', en: 'National Library of Korea, Sejong', gu, enGu, lat: 36.498839, lon: 127.26835, ry: -1.939, clear: 3,
    footprint: rect(-X - .3, X + .3, -Zf - .3, Zf + 6), coll: [[-base - 1.5, base + 1.5, -zf, zf, 18]],
    notes: 'Heading and position from the mapped building. The roof plan with its open court, plant houses, long bar, terrace and skylights was compared with satellite imagery. Documented: a curved form like a page being turned, a glazed curtain wall front with a pedestrian plaza, four storeys above ground (https://www.arch2o.com/?p=62505, https://www.re-thinkingthefuture.com/2023/03/13/a9564-national-library-of-sejong-city-by-samoo-architects-engineers/). The height, how far the roof sags and the ends curl, the level of the court, heights of the roof blocks, mullion widths, canopy, colours and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Presidential Archives: a clear glass box holding a stone box, after the royal seal casket.
sites['sejong-presidential-archives'] = async () => {
  const b = createHeritageBuilder({ seed: 22, emissive: [.78, .66, .44], waterOpts: { rough: .08, metal: .4 } });
  const stone = '#c4bba9', steel = '#d3d8d8', X = 39.2, Z = 24.4, P = 8.6, H = 21, grass = '#7d8258';
  // long low base with a planted roof and a white rim
  const B = rect(-X, X, -Z, Z); prism(b, B, -7, P, stone, { roofHex: grass });
  { const Q = [[X, -Z], [X, Z], [-X, Z], [-X, -Z]];
    for (let i = 0; i < 4; i++) { const f = wallFrame(Q[i], Q[(i + 1) % 4]), n = round(f.L / 3.4), w = f.L / n;
      for (let k = 0; k < n; k++) for (const [y0, y1] of [[.7, 3.8], [4.7, 7.6]]) { const u = k * w, full = i === 1 || i === 0; if (!full && k % 3 === 0) continue; pane(b, f, u + .3, u + w - .3, y0, y1, .03, ['#6d8893', '#64808b', '#75909a'][(k * 5 + i) % 3], b.rng() < .4 ? LIT : GLASS); rib(b, f, u - .12, u + .12, .4, P - .3, 0, .32, '#d9d4c8', { under: false }); }
      rib(b, f, 0, f.L, 3.95, 4.55, 0, .18, '#aea592', { ends: false }); } }
  parapet(b, inset(B, .15), P - .5, 1.3, '#e9e9e5', { t: .55 });
  for (const [x, z, w, d, h] of [[-31, 20.5, 5, 1.6, '#8f7f66'], [-8, 19.5, 17, .5, '#a88d74'], [14, 17.2, 7, 1, '#a88d74'], [30, 19, 4, 2.4, '#b08a72'], [-32, 0, 3, 14, '#6d7a48'], [0, -17, 24, 3, '#6a7846']]) box(b, x - w, x + w, z - d, z + d, P, P + .06, h);
  for (const [x, z] of [[14, 16.5], [16.6, 18.6], [19, 15.5], [24.5, 17], [27, 18.5], [36, 19]]) prism(b, ellipse(x, z, 1.15, 1.15, 7), P, P + 1.7, '#4c5f37');
  // glass edged volume on the roof with a sunken deck
  const x0 = -25.6, x1 = 25.4, z0 = -10.2, z1 = 12.2, R = rect(x0, x1, z0, z1), top = 11.8;
  [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach((q, i, A) => { if (i === 1) return; const p = A[(i + 1) % 4], f = wallFrame(q, p), n = round(f.L / 2.8), w = f.L / n; for (let k = 0; k < n; k++) pane(b, f, k * w, k * w + w, P, top, .05, k % 2 ? '#7f9ea3' : '#89a8ab', GLASS); for (let k = 0; k <= n; k++) rib(b, f, max(0, k * w - .07), min(f.L, k * w + .07), P, top, 0, .12, steel, { under: false }); });
  parapet(b, R, P + .1, top - P - .1, '#dfe3e1', { t: .7 }); flat(b, inset(R, -.7), P + .12, '#c9c2b2'); for (let i = 0; i < 4; i++) box(b, -21 + i * 2.6, -19.6 + i * 2.6, 6.5, 8, P, P + 1.1, '#b9bcba');
  // the casket: a glass cube around a stone box
  const c0 = 24.8, c1 = 43.6, d0 = -6.9, d1 = 12.3, Q = [[c1, d0], [c1, d1], [c0, d1], [c0, d0]], rows = 6, y0 = .4, dy = (H - y0) / rows;
  box(b, c0 - .3, c1 + .3, d0 - .3, d1 + .3, -7, .4, '#a8a59d'); box(b, c0 + 1.6, c1 - 1.6, d0 + 1.6, d1 - 1.6, H - 2, H + .1, stone, { roofHex: '#d3c8b2' }); 
  for (let i = 0; i < 4; i++) { const f = wallFrame(Q[i], Q[(i + 1) % 4]), n = 10, w = f.L / n;
    for (let u = 0; u < n; u++) for (let k = 0; k < rows; k++) { const inner = u > 0 && u < n - 1 && k > 0 && k < rows, slit = inner && (u * 3 + k * 5 + i) % 11 === 0; pane(b, f, u * w, u * w + w, y0 + k * dy, y0 + k * dy + dy, -.15, slit ? '#d8c493' : inner ? ['#ab9f88', '#a4987f', '#b2a68f'][(u + k * 2) % 3] : ['#8fabb4', '#87a3ad', '#98b2ba'][(u + k) % 3], slit || (!inner && b.rng() < .5) ? LIT : GLASS); }
    for (let k = 0; k <= rows; k++) rib(b, f, 0, f.L, y0 + k * dy - .09, y0 + k * dy + .09, -.15, .1, steel, { ends: false }); for (let u = 0; u <= n; u++) rib(b, f, max(0, u * w - .08), min(f.L, u * w + .08), y0, H + .5, -.15, .22, steel, { under: false }); }
  flat(b, rect(c0, c1, d0, d1), H - .5, '#7d989e', { bucket: GLASS }); parapet(b, rect(c0, c1, d0, d1), H - .5, 1, '#b9cdcc', { t: .35 }); for (let i = 0; i < 4; i++) box(b, 29 + i * 1.2, 29.8 + i * 1.2, -3.4, -2.6, H + .1, H + .9, '#54585a');
  // entrance under the cube
  box(b, 22, 38, Z - .5, Z + 5.4, 4.4, 4.9, '#e1e2df', { bottom: true }); for (const x of [22.6, 37.4]) box(b, x - .2, x + .2, Z + 4.6, Z + 5, -4, 4.4, '#8f9596', { top: false });
  box(b, 24, 36, Z - 2, Z + .6, .2, 4.4, '#7894a0', { bucket: GLASS, top: false }); doors(b, 30, Z + .62, 6, 3); box(b, 19, 38.6, Z, Z + 6, -5, .2, '#b1ada3'); stairs(b, 19, 38.6, Z + 6, 0, .2, '#b8b4aa');
  letters(b, '대통령기록관', { x: 5, y: 8.75, z: Z + .02, h: 1.3, hex: '#4b4a45', depth: .22 }); for (let i = 0; i < 3; i++) flagpole(b, 8 + i * 2.6, Z + 4, 11, ['#f4f4f2', '#e4ebf3', '#f4f4f2'][i]);
  await finishSite(b, { id: 'sejong-presidential-archives', name: '대통령기록관', en: 'Presidential Archives', gu, enGu, lat: 36.500284, lon: 127.271184, ry: .589, town: false,
    footprint: rect(-X - .4, c1 + .5, -Z - .4, Z + 6.5), coll: [[-X, X, -Z, Z, P], [c0, c1, d0, d1, H]],
    notes: 'Position and heading from the mapped outline beside Sejong Lake Park. The plan of the planted low base, the raised volume with its sunken deck and the cube at the north-east end were compared with satellite imagery. Documented: a cube-like box of stone and glass after a royal seal casket, across from the Prime Minister\'s office and beside the lake park, four floors above ground and two below, a rooftop garden (https://m.go.seoul.co.kr/news/2015/05/13/20150513012014, https://www.designboom.com/?p=279847). All heights, the facades of the base, the panel grid, the entrance and its side, sign and colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arboretum greenhouse: three glass petals of an iris around a low hall.
sites['arboretum-sejong'] = async () => {
  const b = createHeritageBuilder({ seed: 23, emissive: [.62, .62, .48], waterOpts: { rough: .08, metal: .3 } }), ry = -1.0926;
  const steel = '#eceeed', white = '#e3e2dc', tone = ['#7f9a9b', '#76918f', '#88a2a1', '#6f8a8c'], cx = -5, cz = -8.2, ring = 23.4;
  // outlines: straight flanks from the court, a wide rounded end outside. w: angle range of the inner arc.
  const petals = [
    { low: 10.5, high: 30, a: [1.32, -.33], P: [[.6, 15.2], [29.1, 44.7], [35.5, 47], [41.1, 46.6], [47, 43.4], [51.6, 38.9], [55.8, 33.2], [59.1, 27.1], [62.2, 21], [64.5, 14.3], [65.7, 7.7], [65.3, 1.6], [63.3, -3.4], [59.4, -7.2], [54.8, -9.8], [49.6, -11.7], [18.6, -15.4]] },
    { low: 10.5, high: 28, a: [-.42, -2.3], P: [[18, -18.4], [32, -40.9], [36.4, -47], [37.7, -51.8], [37.6, -56.6], [35.8, -60.7], [32.8, -63.8], [29, -65.9], [21.6, -68.7], [13.8, -70.3], [4.8, -71.6], [-4.5, -72], [-11.8, -71.8], [-18.3, -70.4], [-23.2, -68.6], [-26.3, -65.8], [-28.7, -62.6], [-29.6, -58.8], [-20.6, -26.4]] },
    { low: 10, high: 26, a: [-3.32, -4.31], P: [[-28.2, -12.9], [-58.7, -4.3], [-64, -1.6], [-67.8, 1.4], [-69.8, 7], [-70, 14.2], [-67.8, 23.8], [-64.1, 32.9], [-61.4, 41.2], [-58.1, 48.2], [-52.5, 50], [-46.3, 49.1], [-40.6, 48.2], [-35.9, 45.8], [-13.9, 13.6]] }];
  const cutLine = (P, o, d) => { const T = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], D = d[0] * ez - d[1] * ex; if (abs(D) < 1e-9) return; const s = ((p[0] - o[0]) * d[1] - (p[1] - o[1]) * d[0]) / D, t = ((p[0] - o[0]) * ez - (p[1] - o[1]) * ex) / D; if (s >= 0 && s < 1) T.push(t); }); return T.sort((m, n) => m - n); };
  const colls = [];
  for (const { low, high, a, P } of petals) {
    const inner = Array.from({ length: 9 }, (_, i) => { const t = lerp(a[1], a[0], i / 8); return [cx + ring * cos(t), cz + ring * sin(t)]; }), O = outward([...P, ...inner.slice(1, -1)]);
    const am = (a[0] + a[1]) / 2, ax = [cos(am), sin(am)], bx = [-ax[1], ax[0]], along = ([x, z]) => (x - cx) * ax[0] + (z - cz) * ax[1], far = max(...O.map(along)), near = min(...O.map(along));
    const Y = p => low + (high - low) * (along(p) - near) / (far - near), at = (u, v) => [cx + ax[0] * u + bx[0] * v, cz + ax[1] * u + bx[1] * v]; // one tilted plane, highest at the outer end
    prism(b, inset(O, .5), -6, .9, '#b5b3aa', { roofHex: '#6d7f58' }); prism(b, O, -6, .5, '#b5b3aa', { top: false });
    const T = O.map(p => [...p]); for (const [i, j, k] of tri(T)) b.pushTri(GLASS, ...[i, j, k].map(n => [T[n][0], Y(T[n]), T[n][1]]), '#6d8787');
    // walls: glass between white steel ribs, following the slope of the roof
    O.forEach((p, i) => { const q = O[(i + 1) % O.length], f = wallFrame(p, q); curvedWall(b, p, q, { top: u => lerp(Y(p), Y(q), u / f.L) - .1, y0: .5, fh: 5.2, bay: 4.2, fin: .35, band: .28, glass: tone[(i * 3) % 4], frame: steel, lit: .22 }); });
    // square grid of the roof with a darker and a lighter pane here and there
    const G = 4.6, up = ([x, z], d = .1) => [x, Y([x, z]) + d, z], inP = p => { let c = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if ((O[i][1] > p[1]) !== (O[j][1] > p[1]) && p[0] < (O[j][0] - O[i][0]) * (p[1] - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) c = !c; return c; };
    for (let u = near + G / 2; u < far; u += G) for (let v = -11 * G; v < 11 * G; v += G) { const C = [at(u, v), at(u + G, v), at(u + G, v + G), at(u, v + G)]; if (C.every(inP)) b.pushQuad(GLASS, ...C.map(p => up(p, .05)).reverse(), tone[(b.rng() * 4) | 0]); }
    const bar = (o, d, w) => { const S = cutLine(O, o, d), n = [-d[1] * w, d[0] * w]; for (let i = 0; i + 1 < S.length; i += 2) { const p = [o[0] + d[0] * S[i], o[1] + d[1] * S[i]], q = [o[0] + d[0] * S[i + 1], o[1] + d[1] * S[i + 1]]; const V = [[p[0] - n[0], p[1] - n[1]], [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]]]; b.pushQuad(WALL, ...V.map(v => up(v, .14)), steel); } };
    let c = 0; for (let u = near + G / 2; u < far; u += G) bar(at(u, 0), bx, c++ % 2 ? .13 : .22); c = 0; for (let v = -11 * G; v <= 11 * G; v += G) bar(at(near, v), ax, c++ % 2 ? .22 : .13);
    tube(b, [...O, O[0]].map(p => up(p, .1)), .45, '#f4f5f2', { sides: 5 });
    // glazed lean-to between the court roof and the petal
    for (let i = 0; i < 12; i++) { const m = lerp(a[1] + .06, a[0] - .06, i / 12), n = lerp(a[1] + .06, a[0] - .06, (i + 1) / 12), p = (r, t, y) => [cx + r * cos(t), y, cz + r * sin(t)]; b.pushQuad(GLASS, p(17.6, m, 6.9), p(17.6, n, 6.9), p(ring, n, 9.4), p(ring, m, 9.4), i % 2 ? '#5c7a86' : '#6b8993'); const w = .012; b.pushQuad(WALL, p(17.5, m - w, 7), p(17.5, m + w, 7), p(ring, m + w, 9.5), p(ring, m - w, 9.5), steel); }
    colls.push({ pts: O.filter((_, i) => i % 2 === 0).flat().map(v => +v.toFixed(1)), h: +low.toFixed(1) + 6 });
  }
  // round court roof with the open ring in the middle and a small garden below
  const disc = ellipse(cx, cz, ring + .2, ring + .2, 48), eye = ellipse(cx, cz, 6, 6, 28), dy = 6.6;
  flat(b, disc, dy, white, { holes: [eye] }); for (let i = 0; i < 28; i++) { const p = eye[i], q = eye[(i + 1) % 28]; b.pushQuad(GLASS, [p[0], .2, p[1]], [q[0], .2, q[1]], [q[0], dy, q[1]], [p[0], dy, p[1]], i % 2 ? '#4f6871' : '#5c7680'); }
  lathe(b, cx, cz, [[6, dy], [6, dy + .9], [6.5, dy + .9], [6.5, dy]], '#d3d2cb', { sides: 28, smooth: false }); flat(b, eye, .2, '#6a7550'); for (const [x, z, r] of [[-2, 1, 1.6], [2, -1.6, 1.9], [1, 2.6, 1.2], [-1.6, -2.6, 1.3]]) lathe(b, cx + x, cz + z, [[r * .7, .2], [r, 1.6], [r * .7, 3], [0, 3.6]], '#566b3c', { sides: 7 });
  prism(b, disc, -6, dy, '#cfd0cb', { top: false });
  windows(b, [.6, 15.4], [-13.9, 14.4], { y0: .2, floors: 1, fh: 5.8, bay: 2.1, style: 'curtain', glass: '#64808a', frame: steel, lit: .7 });
  // service wing on the far side, white roof terrace
  const wing = [[-65.4, -21.7], [-48.7, -53.1], [-36.1, -46.2], [-22, -23.6], [-25.8, -12.6], [-46.1, -11.7]]; prism(b, wing, -6, dy, '#cfd0cb', { roofHex: white }); windowsAll(b, wing, { y0: .4, fh: 5.6, floors: 1, bay: 3, style: 'curtain', glass: '#4b626b', frame: steel, minEdge: 9 }); parapet(b, wing, dy, .8, '#d6d5ce');
  for (const [x, z] of [[-46, -30], [-38, -36], [-34, -22]]) box(b, x - .9, x + .9, z - .8, z + .8, dy, dy + 1.3, '#bfc1bd');
  // entrance between two petals, facing +z
  prism(b, [[-15.5, 13], [2.5, 13], [4, 21.5], [-18, 21.5]], 5.4, 6.1, '#f0f0ec', { bottom: true }); for (const x of [-15.4, 1.2]) tube(b, [[x, -4, 20.6], [x, 5.5, 20.6]], .2, steel, { sides: 8 });
  letters(b, '사계절전시온실', { x: -7, y: 6.15, z: 21.1, h: 1.2, hex: '#4d6a4a', depth: .18 }); doors(b, -6.6, 15.4, 5, 2.8);
  const bed = [[-20.6, 38.1], [-13, 33.9], [-10.6, 34], [-1.6, 41.6], [-3, 43]]; prism(b, bed, -5, .55, '#a9a69c', { roofHex: '#4f7440' }); prism(b, [[-20, 13], [6, 13], [10, 30], [-24, 30]], -5, .12, '#b8b4a8');
  const foot = [[-70.6, 14.2], [-64.4, 33.5], [-58.5, 49], [-46, 50.6], [-34, 47.5], [-22, 31], [-1, 31], [28, 45.4], [35, 47.8], [47.6, 44.6], [59.8, 27.4], [66.4, 7.7], [59.8, -8], [20, -17], [33, -41], [38.5, -52], [36, -61.4], [13.8, -71.2], [-4.5, -72.8], [-27, -66.6], [-30.4, -58.8], [-25, -40], [-36, -47], [-48.7, -54], [-66.4, -21.7], [-47, -8], [-68.6, 1.2]];
  await finishSite(b, { id: 'arboretum-sejong', lines: true, name: '국립세종수목원 사계절온실', en: 'Sejong National Arboretum Four Seasons Conservatory', gu, enGu, lat: 36.49754, lon: 127.287951, ry, town: false, maxTris: 18000,
    footprint: foot, coll: colls.concat([{ pts: ellipse(cx, cz, ring, ring, 14).flat().map(v => +v.toFixed(1)), h: dy }, { pts: wing.flat(), h: dy }]),
    notes: 'Position and the three petals from the mapped outline; their outline, the square roof grid, the round court with its open ring, the glazed strips beside it and the wing with a white roof were compared with satellite imagery. Documented: shaped like an iris with Mediterranean, tropical and special exhibition greenhouses, about 9,815 m2, up to 32 m high with a 32 m observation deck (https://www.telltrip.com/domestic-travel/national-sejong-arboretum-winter-greenhouse-garden/). Heights and slope of each roof, wall pattern, the court roof level, the entrance and its side, and all colours are estimates; the observation deck inside is not modelled. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// City hall: long floors stacked like roof tiles, each a little out of line with the next.
sites['civic-sejong-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 24, emissive: [.74, .64, .42], waterOpts: { rough: .14, metal: .35 } });
  const white = '#e4e3dd', under = '#b7b6af', glass = '#4a6573', grey = '#a9aca9';
  const out = [[-55.3, -22.8], [62.5, -22.4], [66.1, 5.5], [-21.7, 22.2], [-66.9, 6.1]], inn = [[-49.2, -17.6], [58, -16.4], [61.2, 2.6], [-21.2, 16], [-60.6, 2.4]];
  const fh = 4.5, y0 = .3, shift = [0, .5, 1.3, .3, 1.1, .2];
  prism(b, out, -6, y0, '#a5a39b');
  // six floors, each white band a little out of line with the next like layers of roof tiles
  shift.forEach((d, k) => { const y = y0 + k * fh, P = inset(out, -1.9 + d * .5);
    prism(b, P, y, y + fh, '#6c7f88', { top: false }); windowsAll(b, P, { y0: y, floors: 1, fh: fh - .6, bay: 2.9, style: 'curtain', glass, frame: '#c4c8c7', fin: .12, finDepth: .3, lit: k ? .32 : .6, minEdge: 2 });
    prism(b, inset(out, -.9 + d * .7), y + fh - 1.05, y + fh + .1, white, { bottom: true, top: k < 5, roofHex: '#c3c2ba' }); });
  // sloping white rim around a sunken roof garden
  const top = y0 + 6 * fh, rim = top + 3, gy = top + .2, I = inn;
  prism(b, out, top - .4, top + 1.3, white, { top: false });
  out.forEach((p, i) => { const q = out[(i + 1) % 5], u = I[i], v = I[(i + 1) % 5]; b.pushQuad(WALL, [u[0], rim, u[1]], [v[0], rim, v[1]], [q[0], top + 1.3, q[1]], [p[0], top + 1.3, p[1]], '#eceae4'); b.pushQuad(WALL, [u[0], gy, u[1]], [v[0], gy, v[1]], [v[0], rim, v[1]], [u[0], rim, u[1]], '#c9c8c1'); });
  flat(b, inset(I, .1), gy, '#9b978a');
  const block = (P, h, roofHex, edge = white) => { prism(b, P, gy, h, '#bfc0bb', { roofHex }); parapet(b, P, h, .45, edge, { t: .7 }); };
  const atrium = [[-13.9, -8.4], [24, -8.6], [24, 2.8], [-14.6, 9.7]]; block(atrium, top + 1.2, '#57b4b5', '#f0efea'); flat(b, inset(atrium, -.8), top + 1.35, '#4fb3b6', { bucket: GLASS });
  for (let i = 1; i < 16; i++) { const t = i / 16, x = lerp(-14, 24, t), z = lerp(9.7, 2.8, t) - .7; box(b, x - .07, x + .07, -7.8, z, top + 1.35, top + 1.5, '#d5e6e4'); } for (let i = 1; i < 6; i++) box(b, -13.4, 23.4, -8.5 + i * 2 - .06, -8.5 + i * 2 + .06, top + 1.35, top + 1.48, '#d5e6e4');
  block([[-28.9, -8.2], [-15.2, -8.6], [-15.2, 10.2], [-29.1, 6.8]], top + 1.9, grey); block([[26.8, -16], [41.5, -15.8], [38.8, -1], [41, 5], [27.3, 7.4]], top + 1.9, grey);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) box(b, 29 + k * 4.8, 32.6 + k * 4.8, -13.4 + i * 4.4, -11.2 + i * 4.4, top + 1.95, top + 2.5, '#66797f');
  // solar panels on frames
  const pv = (x0, x1, z0, z1) => { const n = round((x1 - x0) / 2.3), w = (x1 - x0) / n, y = top + .9; for (let i = 0; i < n; i++) b.pushQuad(GLASS, [x0 + i * w + .12, y, z1], [x0 + i * w + w - .12, y, z1], [x0 + i * w + w - .12, y + .9, z0], [x0 + i * w + .12, y + .9, z0], '#34444f'); b.pushQuad(WALL, [x1, gy, z0], [x0, gy, z0], [x0, y + .9, z0], [x1, y + .9, z0], '#6f7676'); };
  pv(-49, -26.5, -16.6, -13); pv(-49, -26.5, -12.6, -9.2); pv(-5, 24.5, -16.4, -13.4); pv(-5, 24.5, -13, -10); pv(-54, -34, -4.4, -.6); pv(-54, -34, 0, 3.6);
  prism(b, [[43.7, -15.6], [57, -15.4], [58, -8], [44, -4]], gy, gy + .5, '#66793f'); prism(b, [[44, -2.6], [58.4, -6.6], [59.6, 1.2], [44.4, 3.8]], gy, gy + .5, '#66793f'); box(b, 45, 50, -7.4, -4.4, gy, gy + 2.4, '#b7bab7');
  prism(b, [[-14, 11], [24, 4.4], [26, 6], [-20, 14.4]], gy, gy + .4, '#707f4c'); box(b, 14, 19, 4.8, 6.4, gy + .4, gy + .6, '#4f8a3f');
  // lower layer in front: two glazed floors under a wide white louvred roof
  const pod = [[-20.6, 21], [65.4, 4.8], [69.4, 18.8], [-18.4, 29]], pt = 9.3, pi = [[-19, 21], [64.6, 5], [67.6, 16.4], [-16.8, 26.2]];
  prism(b, pi, -6, pt - .8, '#6c7f88', { top: false }); for (const [p, q] of [[pi[2], pi[3]], [pi[1], pi[2]], [pi[3], pi[0]]]) windows(b, p, q, { y0: .4, floors: 2, fh: 4, bay: 2.6, style: 'curtain', glass: '#58747f', frame: '#dcdedc', finDepth: .35, lit: .55 });
  prism(b, pod, pt - 1, pt, white, { bottom: true }); for (let i = 1; i < 26; i++) { const t = i / 26, a = [lerp(pod[0][0], pod[1][0], t), lerp(pod[0][1], pod[1][1], t)], c = [lerp(pod[3][0], pod[2][0], t), lerp(pod[3][1], pod[2][1], t)]; b.pushQuad(WALL, [a[0], pt + .06, a[1] + 1.4], [c[0], pt + .06, c[1] - 1.2], [c[0] + .5, pt + .06, c[1] - 1.2], [a[0] + .5, pt + .06, a[1] + 1.4], '#c4c1b8'); }
  // entrance
  { const p = [-6, 24.95], q = [10, 23.1]; box(b, -7, 11, 22, 30.4, 4.3, 4.9, white, { bottom: true }); for (const x of [-6.2, 10.2]) box(b, x - .25, x + .25, 29.4, 29.9, -4, 4.3, under, { top: false }); box(b, -5, 9, 21, 27.2, .3, 4.3, '#718b96', { bucket: GLASS, top: false }); doors(b, 2, 27.25, 7, 3); box(b, -9, 13, 24, 31, -4, .3, '#b2afa5'); stairs(b, -9, 13, 31, 0, .3, '#bab6ac'); letters(b, '세종특별자치시청', { x: 2, y: 5, z: 30.1, h: 1.4, hex: '#36434b', depth: .2 }); }
  for (let i = 0; i < 4; i++) flagpole(b, 17 + i * 2.6, 30, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#dcebdf'][i]);
  await finishSite(b, { id: 'civic-sejong-city-hall', name: '세종특별자치시청', en: 'Sejong City Hall', gu, enGu, lat: 36.480022, lon: 127.288894, ry: .4951,
    footprint: [[-56, -23.8], [63.4, -23.4], [67.2, 5], [70, 19.4], [27, 24.6], [27, 31.6], [-9.4, 31.6], [-19, 29.8], [-23, 22.8], [-68, 6.6]], coll: [{ pts: inset(out, -1).flat().map(v => +v.toFixed(1)), h: 28 }, { pts: pi.flat(), h: 9 }],
    notes: 'Outline, heading and position from the mapped building. The five sided plan, the white rim around the sunken roof garden, the glazed atrium roof, roof blocks, solar panels, planting and the lower layer in front were compared with satellite imagery. Documented: six floors above ground and one below, 32,870 m2, a design that stacks the form of traditional roof tiles, with solar power among its energy sources (https://www.ajunews.com/view/20150430150459375). Floor height, the level of the lower layer, how far each floor shifts, glazing, entrance, sign and colours are estimates. The council building beside it is not part of this model. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arts centre: a sheet of ground cut loose, two opposite corners lifted, glass fronts under them.
sites['arts-sejong-center'] = async () => {
  const b = createHeritageBuilder({ seed: 25, emissive: [.82, .68, .44], waterOpts: { rough: .1, metal: .35 } });
  const conc = '#dbd9d2', dark = '#a5a39b', seam = '#b9b7ae', C = [[-40.7, -38.8], [50, -38.3], [50.5, 49.6], [-46.4, 6]];
  // an irregular fan: the ground rises from the west plaza to a long high edge in the east
  const xz = (u, v) => [0, 1].map(i => lerp(lerp(C[0][i], C[1][i], u), lerp(C[3][i], C[2][i], u), v)), roof = (u, v) => .5 + (23.5 + 1.5 * v) * u ** 1.06 + 2.2 * v * (1 - u), T = 1.7;
  sheet(b, (u, v) => { const [x, z] = xz(u, v); return [x, roof(u, v), z]; }, 16, 10, (u, v) => ((round(u * 16) * 3 + round(v * 10)) % 5 ? conc : '#d6d4cd'), { thick: T, underHex: '#c9b58f' });
  for (const u of [.1, .29, .47, .64, .82]) { const n = 8; for (let k = 0; k < n; k++) { const p = (t, v) => { const [x, z] = xz(t, v); return [x, roof(t, v) + .08, z]; }, v0 = lerp(.03, .97, k / n), v1 = lerp(.03, .97, (k + 1) / n); b.pushQuad(WALL, p(u - .002, v1), p(u + .002, v1), p(u + .002, v0), p(u - .002, v0), seam); } }
  { const e = [[.02, .97], [.02, .98]]; for (const v of [.035, .965]) for (let k = 0; k < 12; k++) { const p = (t, w) => { const [x, z] = xz(t, w); return [x, roof(t, w) + .08, z]; }, a = lerp(e[0][0], e[0][1], k / 12), c = lerp(e[0][0], e[0][1], (k + 1) / 12); b.pushQuad(WALL, p(a, v + .003), p(c, v + .003), p(c, v - .003), p(a, v - .003), seam); } }
  // walls under the slab: set back below the lifted east edge, flush where it is low
  const W = [[.06, .95], [.93, .95], [.93, .05], [.06, .05]].map(uv => ({ uv, p: xz(...uv) }));
  prism(b, W.map(r => r.p), -6, .15, dark);
  W.slice(0, 3).forEach((to, i) => {
    const from = W[(i + 1) % 4], f = wallFrame(from.p, to.p), at = u => [lerp(from.uv[0], to.uv[0], u / f.L), lerp(from.uv[1], to.uv[1], u / f.L)], topY = u => roof(...at(u)) - T + .3, n = 24;
    curvedWall(b, from.p, to.p, { top: topY, y0: .1, fh: 4.7, bay: i === 1 ? 2.2 : 3, fin: i === 1 ? .7 : .3, band: .35, glass: i === 1 ? '#5b7884' : '#506a76', frame: '#e0dfd9', lit: .55 });
    if (i !== 1) for (let k = 0; k < n; k++) { const u0 = k * f.L / n, u1 = (k + 1) * f.L / n, w = (at(u0)[0] + at(u1)[0]) / 2, foot = w < .62 ? .1 : 9.6; if (topY(u0) < .3 || topY(u1) < .3) continue; if (w > .62 && w < .9 ? topY(u0) > foot + 1 : true) b.pushQuad(WALL, f.at(u1, foot, .5), f.at(u0, foot, .5), f.at(u0, topY(u0), .5), f.at(u1, topY(u1), .5), k % 2 ? conc : '#cfcdc5'); }
  });
  prism(b, [[-40.7, -38.6], [-39.6, -20], [-45, 8], [-49.7, 7], [-49.8, -8.7]], -6, .55, '#bdbbb3', { roofHex: conc }); // the west edge runs level into the plaza
  // stage house at the south-west, standing over the slab and past its edge, louvred roof
  const S = [[-13.2, -13.3], [8.4, -5.5], [-6.1, 34.4], [-24.9, 27]], hs = 30.5; prism(b, S, -6, hs, '#cbc9c1', { roofHex: '#cfcabd' }); parapet(b, S, hs, 1, conc, { t: .5 });
  { const Q = outward(S); Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % 4]), n = round(f.L / 3); for (let k = 1; k < n; k++) rib(b, f, k * f.L / n - .1, k * f.L / n + .1, 2, hs, 0, .2, '#b3b1a8', { under: false }); });
    const s = (u, v) => [0, 1].map(i => lerp(lerp(S[0][i], S[1][i], u), lerp(S[3][i], S[2][i], u), v)); for (let k = 0; k < 7; k++) { const v0 = .1 + k * .127, v1 = v0 + .085, q = [s(.12, v0), s(.88, v0), s(.88, v1), s(.12, v1)]; prism(b, q, hs - .2, hs + .7, '#4d5254', { roofHex: '#6d7070' }); for (let i = 0; i < 9; i++) { const u = .14 + i * .082; prism(b, [s(u, v0), s(u + .04, v0), s(u + .04, v1), s(u, v1)], hs + .7, hs + .78, '#a5a69f'); } } }
  // small hall beside it
  const low = [[-25.3, -24], [-12.6, -22], [-19.4, 5], [-32.7, -1.8]]; prism(b, low, 0, 12.6, '#cfcdc5', { roofHex: conc }); parapet(b, low, 12.6, .7, conc); flat(b, inset(low, -2.4), 12.66, '#d2d0c8');
  // lower yard roof with louvres at the south-west corner
  const yard = [[-46.2, 6.6], [-49.6, 25], [-24, 26.5], [-22, 14]]; prism(b, yard, -6, 3, '#bdbbb3', { roofHex: '#d3cfc3' }); parapet(b, yard, 3, .5, conc); for (let i = 0; i < 12; i++) { const x = -48 + i * 2; box(b, x, x + 1.1, 21.4, 24.6, 3, 3.5, '#85888a'); }
  // forecourt in the east: canopies and entrance below the high edge
  const fx = xz(.93, .5)[0]; box(b, fx - 2, 63, -36, 41, -5, .15, '#c4c0b5');
  for (const z of [-37, -8]) { box(b, 51.5, 58.6, z - 4.4, z + 4.4, 4.1, 4.7, '#55626a', { bottom: true }); for (const w of [-4, 4]) box(b, 57.8, 58.2, z + w - .2, z + w + .2, -3, 4.1, dark, { top: false }); }
  { const f = wallFrame([fx + .9, -14], [fx + .9, -2]); for (let i = 0; i < 6; i++) pane(b, f, i * 2 + .1, i * 2 + 1.8, .15, 3, .06, '#7f97a0', LIT); box(b, fx - 1, fx + .9, -14.6, -1.4, .1, 4.3, '#718a95', { bucket: GLASS }); }
  letters(b, '세종예술의전당', { x: 58.65, y: 4.9, z: -8, h: 1.05, dir: [0, -1], hex: '#3b4146', depth: .2 });
  // drop-off entrance on the parking side, facing +z
  { const [ex, ez] = [30, 39.4]; box(b, ex - 8, ex + 8, ez - 4, ez + 2, .1, 4.4, '#718a95', { bucket: GLASS, top: false }); box(b, ex - 9.5, ex + 9.5, ez - 5, ez + 6, 4.4, 5, '#e6e4dd', { bottom: true }); doors(b, ex, ez + 2.05, 8, 2.9); for (const x of [-9, 9]) box(b, ex + x - .2, ex + x + .2, ez + 5.2, ez + 5.6, -4, 4.4, dark, { top: false });
    letters(b, '세종예술의전당', { x: ex, y: 5.2, z: ez + 5.7, h: 1.35, hex: '#3b4146', depth: .2 }); prism(b, [[ex - 14, ez - 8], [ex + 14, ez - 4], [ex + 14, ez + 7], [ex - 14, ez + 7]], -5, .15, '#b5b1a7'); }
  await finishSite(b, { id: 'arts-sejong-center', name: '세종예술의전당', en: 'Sejong Arts Center', gu, enGu, lat: 36.486579, lon: 127.267259, ry: .5018,
    footprint: [[-41.4, -39.8], [51, -42.4], [63, -42.4], [63, 41], [51.6, 50.8], [44.6, 47.4], [15.6, 47.4], [8, 35], [-6, 35.4], [-24, 28.4], [-50.4, 26.2], [-50.6, -9]], coll: [{ pts: [xz(.3, .06), xz(.92, .06), xz(.92, .94), xz(.3, .94)].flat().map(v => +v.toFixed(1)), h: 7 }, { pts: S.flat(), h: 30 }, { pts: yard.flat(), h: 3 }],
    notes: 'Position, heading and size from the mapped outline at its address (https://www.ktriptips.com/kor/culture/3028068, five floors above ground and one below). The irregular fan of the roof, the stage house with its louvres, the lower hall, joints, canopies and which edges are high were compared with satellite imagery. Documented: the architects describe a piece of the ground cut loose with its ends lifted, which opens the fronts to the city and to the park, in concrete (https://www.archdaily.com/976688/sejong-art-center-designcamp-moonpark-dmp). Heights, slab thickness, glazing, the entrances, sign and colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Lake stage: a river pebble hollowed out over a stage, with curved rows for 672 people on its own island.
sites['lake-sejong-park'] = async () => {
  const b = createHeritageBuilder({ seed: 26, emissive: [.85, .74, .52], waterOpts: { rough: .22, metal: .45 } }), ry = 2.214, L = ([x, z]) => toLocal(x, z, ry);
  const deck = '#8f8a87', edge = '#c9c7c0', railC = '#7b8184', y = .9;
  // resample a polyline to n + 1 even steps, corners rounded
  const even = (P, n) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: n + 1 }, (_, k) => { const s = S.at(-1) * k / n; let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), g = j => P[max(0, min(P.length - 1, j))], [a, c, d, e] = [g(i - 2), g(i - 1), g(i), g(i + 1)]; return [0, 1].map(m => .5 * (2 * c[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * c[m] + 4 * d[m] - e[m]) * t * t + (3 * c[m] - a[m] - 3 * d[m] + e[m]) * t ** 3)); }); };
  const off = (P, d) => P.map((p, i) => { const a = P[max(0, i - 1)], c = P[min(P.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / l * d, p[1] + (c[0] - a[0]) / l * d]; });
  const rail = P => { for (const h of [.6, 1.1]) tube(b, P.map(([x, z]) => [x, y + h, z]), h > 1 ? .06 : .035, railC, { sides: 3 }); for (let i = 0; i < P.length; i++) box(b, P[i][0] - .05, P[i][0] + .05, P[i][1] - .05, P[i][1] + .05, y, y + 1.1, railC); };
  const strip = (P, w) => { const A = off(P, w / 2), B = off(P, -w / 2); for (let i = 0; i + 1 < P.length; i++) prism(b, [A[i], A[i + 1], B[i + 1], B[i]], y - .8, y, edge, { bottom: true, roofHex: i % 2 ? deck : '#96918d' }); return [A, B]; };
  // curved footbridge across the lake, widened to a square in the middle
  const north = even([[-118.3, -86.4], [-90.7, -70.8], [-63, -55.3], [-38.8, -41.5], [-26.2, -31.5]], 16).map(L), south = even([[23.2, 27.2], [32, 51.8], [40.6, 76], [44.8, 101.9]], 11).map(L);
  for (const P of [north, south]) { for (const Q of strip(P, 6)) rail(Q); for (let i = 1; i < P.length - 1; i += 3) prism(b, ellipse(...P[i], .9, .9, 8), -7, y - .8, '#aaa8a1', { top: false }); }
  for (const [p, r] of [[L([-64.6, -58.6]), 5], [L([39.4, 60.6]), 5]]) prism(b, ellipse(...p, r, r, 16), y - .7, y - .01, edge, { bottom: true, roofHex: deck });
  const sq = [...even([[-24.2, -34.6], [-7.6, -21], [3.8, -12.1], [8.3, -5.1], [14, 5.1], [21.6, 19.1], [26.1, 26.1]], 16), ...even([[20.4, 28.6], [15.5, 25.7], [6.4, 23.5], [-10.8, 21.9], [-21, 17.2], [-26.7, 9.5], [-28.6, .6], [-26.9, -14], [-26.1, -27.4], [-28.6, -31.8]], 22)].map(L);
  prism(b, sq, -7, y, '#b3b1aa', { roofHex: deck }); rail(sq.slice(1, 16)); rail(sq.slice(19, 38));
  // the shell: a pebble of blue scales, low at the back, one long curved mouth towards the square
  const F = even([[-20.4, -14.2], [-14.4, -12.1], [-12.1, -6.4], [-6.4, 1.3], [1.3, 6.4], [6.4, 11.5], [7.6, 17.6]], 30).map(L), B = even([[-20.4, -14.2], [-24.8, -7.6], [-27, .6], [-25.4, 8.9], [-19.7, 16.3], [-12.7, 20.2], [-2.5, 21.4], [7.6, 17.6]], 30).map(L);
  const H = 11, shell = (u, v) => { const i = min(29, Math.floor(u * 30)), t = u * 30 - i, g = P => [0, 1].map(m => lerp(P[i][m], P[i + 1][m], t)), f = g(F), k = g(B), e = max(0, sin(PI * u)) ** .62; return [lerp(f[0], k[0], v), y + .1 + H * e * cos(v * PI / 2) ** .62 * (1 + .1 * sin(PI * v)), lerp(f[1], k[1], v)]; };
  const blue = ['#4d606c', '#586c78', '#435662', '#647985', '#50646f'];
  sheet(b, (u, v) => shell(1 - u, 1 - v), 30, 11, (u, v) => blue[(round(u * 30) * 7 + round(v * 11) * 3) % 5], { thick: .55, underHex: '#cdb58c' });
  for (let i = 0; i < 30; i++) for (let j = 1; j < 10; j++) { const u = (i + (j % 2) * .5) / 30, d = .5 / 30, e = .5 / 11, v = j / 11; if (u + d > .97 || u - d < .03) continue; const q = [shell(u - d, v), shell(u, v - e), shell(u + d, v), shell(u, v + e)].map(([a, h, c]) => [a, h + .16, c]); b.pushQuad(GLASS, ...q.reverse(), blue[(i * 3 + j * 2) % 5]); } // scales
  tube(b, Array.from({ length: 31 }, (_, i) => shell(i / 30, 0)), .32, '#dfe3e4', { sides: 6 });
  for (const v of [.2, .42, .64]) tube(b, Array.from({ length: 23 }, (_, i) => { const p = shell(.08 + .84 * i / 22, v); return [p[0], p[1] - .8, p[2]]; }), .1, '#ffe2ad', { sides: 4, bucket: LIT });
  // stage floor under the shell and loose rows of benches on the square
  const stage = [...F.slice(3, 28), ...B.slice(4, 27).reverse()]; prism(b, stage, y - .4, y + .9, '#6f6a64', { roofHex: '#a08057' });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const o = off(F, -4.6 - r * 1.9), a = o[8 + i * 2], c = o[9 + i * 2], dx = c[0] - a[0], dz = c[1] - a[1], l = hypot(dx, dz), n = [-dz / l * .25, dx / l * .25]; prism(b, [[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], y, y + .45, '#a4835a'); }
  for (const p of [[-5, -20.6], [9.6, -4.4], [19.4, 13]].map(L)) { tube(b, [[p[0], y, p[1]], [p[0], y + 6, p[1]]], .09, '#5b6063', { sides: 6 }); box(b, p[0] - .35, p[0] + .35, p[1] - .35, p[1] + .35, y + 6, y + 6.25, '#fff0cf', { bucket: LIT, bottom: true }); }
  const nA = off(north, 4), nB = off(north, -4), sA = off(south, 4), sB = off(south, -4);
  await finishSite(b, { id: 'lake-sejong-park', lines: true, name: '세종호수공원 수상무대 광장', en: 'Sejong Lake Park Floating Stage Plaza', gu, enGu, lat: 36.49735, lon: 127.2725, ry, town: false,
    footprint: [...nA.filter((_, i) => i % 4 === 0), ...sq.slice(18, 39).reverse().filter((_, i) => i % 3 === 0), ...sA.filter((_, i) => i % 3 === 0 || i === 11), ...sB.filter((_, i) => i % 3 === 0 || i === 11).reverse(), ...sq.slice(0, 17).reverse().filter((_, i) => i % 3 === 0), ...nB.filter((_, i) => i % 4 === 0).reverse()],
    coll: [{ pts: stage.filter((_, i) => i % 4 === 0).flat().map(v => +v.toFixed(1)), h: 5 }],
    notes: 'Moved to the mapped outline of the stage island in the middle of the curved footbridge across the lake (it stood 170 m to the north in open water). The plan of the bridge, the square, the crescent shell and its blue scales was compared with satellite imagery. Documented: a stage island on the lake shaped after a pebble of the Geum river, with 672 seats (https://www.telltrip.com/domestic-travel/sejong-lake-park-spring-flower-trail/). No fixed seating is visible from above, so only a few benches are shown. Shell height, how the mouth opens, deck level, lining, railings, benches and exact colours are estimates. No imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Ieung Bridge: a ring of two decks on a white steel tube truss over the Geum river. Radius and centre fitted to the mapped path.
sites['sejong-ieung-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 27, emissive: [.75, .74, .7], waterOpts: { rough: .1, metal: .4 } });
  const R = 230, N = 96, up = 17, low = 10.8, white = '#dfe2e2', deck = '#a99c86', cyc = '#8d5f4f', edge = '#c9cdcd';
  const at = (i, r, y) => { const a = i / N * 2 * PI; return [r * cos(a), y, r * sin(a)]; };
  const band = (r0, r1, y0, y1, top, side) => { for (let i = 0; i < N; i++) {
    b.pushQuad(WALL, at(i, r0, y1), at(i + 1, r0, y1), at(i + 1, r1, y1), at(i, r1, y1), top); b.pushQuad(WALL, at(i, r1, y0), at(i + 1, r1, y0), at(i + 1, r0, y0), at(i, r0, y0), side);
    b.pushQuad(WALL, at(i + 1, r1, y0), at(i, r1, y0), at(i, r1, y1), at(i + 1, r1, y1), side); b.pushQuad(WALL, at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r0, y1), at(i, r0, y1), side); } };
  band(R - 6, R + 6, up - .7, up, deck, edge); band(R - 3.5, R + 3.5, low - .5, low, cyc, edge);
  for (let i = 0; i < N; i++) for (const [r0, r1, h] of [[R - 3.6 + 1.7 * sin(i * .8), R - .6 + 2.6 * sin(i * .55 + 1), i % 4 ? '#d9cbb0' : '#cfc0a4'], [R + 3.4, R + 5.4, '#77736d']]) b.pushQuad(WALL, at(i, r0, up + .02), at(i + 1, r0, up + .02), at(i + 1, r1, up + .02), at(i, r1, up + .02), h);
  // truss: bottom chords, one zigzag each side, cross beams
  for (const s of [-1, 1]) {
    tube(b, Array.from({ length: N + 1 }, (_, i) => at(i, R + s * 3.9, low - .5)), .42, white, { sides: 4 }); tube(b, Array.from({ length: N + 1 }, (_, i) => at(i, R + s * 5.2, up - .9)), .34, white, { sides: 4 });
    for (let i = 0; i < N; i++) { tube(b, [at(i, R + s * 3.9, low - .5), at(i + .5, R + s * 5.2, up - .9)], .2, white, { sides: 3 }); tube(b, [at(i + .5, R + s * 5.2, up - .9), at(i + 1, R + s * 3.9, low - .5)], .2, white, { sides: 3 }); }
    for (const [r, y, st] of [[R + s * 5.8, up, 1]]) { for (const h of [1.25]) tube(b, Array.from({ length: N + 1 }, (_, i) => at(i, r, y + h)), .05, '#8a9092', { sides: 3 });
      for (let i = 0; i < N; i += st) { const [x, , z] = at(i, r, 0); b.pushQuad(WALL, [x - .06, y, z], [x + .06, y, z], [x + .06, y + 1.25, z], [x - .06, y + 1.25, z], '#8a9092'); } }
    tube(b, Array.from({ length: N + 1 }, (_, i) => at(i, R + s * 6.05, up - .3)), .26, '#f3ead2', { sides: 3, bucket: LIT });
  }
  // piers every 15 degrees: a pair of columns astride the mapped path, a cross beam under the lower deck
  const piers = [];
  for (let i = 0; i < 24; i++) { const k = i * N / 24;
    for (const s of [-1, 1]) { const p = at(k, R + s * 5.5, 0); piers.push(p); prism(b, ellipse(p[0], p[2], .85, .85, 8), -9, low - 1.5, '#c0c0ba', { top: false }); prism(b, ellipse(p[0], p[2], 1.7, 1.7, 8), -9, -.6, '#a3a29b'); }
    tube(b, [at(k, R - 6.3, low - 1.5), at(k, R + 6.3, low - 1.5)], .75, white, { sides: 6 }); }
  // approaches in the north-west and the south-east: two wide ramps with a terrace between them, all falling from the upper deck to the bank
  const N1 = [-.503, -.864], S1 = [.537, .843], way = (d, r, t) => [d[0] * r - d[1] * t, d[1] * r + d[0] * t];
  const ramp = (d, r0, r1, t0, t1, w0, w1, y0, y1, hex, n = 8) => { for (let i = 0; i < n; i++) {
    const c = k => { const e = k / n, r = lerp(r0, r1, e), t = lerp(t0, t1, e), w = lerp(w0, w1, e) / 2, y = lerp(y0, y1, e); return [t - w, t + w].map(q => { const [x, z] = way(d, r, q); return [x, y, z]; }); }, [A, B] = c(i), [D, C] = c(i + 1), u = v => [v[0], v[1] - .8, v[2]];
    b.pushQuad(WALL, A, B, C, D, hex); b.pushQuad(WALL, u(D), u(C), u(B), u(A), edge); b.pushQuad(WALL, u(B), u(C), C, B, edge); b.pushQuad(WALL, u(D), u(A), A, D, edge); }
    for (const s of [-1, 1]) { const P = k => { const [x, z] = way(d, lerp(r0, r1, k), lerp(t0, t1, k) + s * (lerp(w0, w1, k) / 2 - .15)); return [x, lerp(y0, y1, k) + 1.2, z]; }; tube(b, [P(0), P(1)], .06, '#8a9092', { sides: 3 }); for (let i = 0; i <= 14; i++) { const [x, y, z] = P(i / 14); b.pushQuad(WALL, [x - .06, y - 1.2, z], [x + .06, y - 1.2, z], [x + .06, y, z], [x - .06, y, z], '#8a9092'); } }
    for (const k of [.12, .36, .6]) { const [x, z] = way(d, lerp(r0, r1, k), lerp(t0, t1, k)); prism(b, ellipse(x, z, .9, .9, 8), -9, lerp(y0, y1, k) - .8, '#c0c0ba', { top: false }); } };
  const yN = 14.4, yS = 7.7, tarmac = '#6f6e6b', plank = '#d9cbb0';
  for (const s of [-1, 1]) { ramp(N1, R + 5.4, 341, s * 14, s * 11.6, 9.4, 7.4, up, yN, tarmac); ramp(S1, R + 5.4, 334, s * 14, s * 11.8, 9.4, 7.2, up, yS, tarmac); }
  ramp(S1, R + 5.4, 334, 0, 0, 18.4, 15.6, up, yS, plank); ramp(N1, R + 5.4, 276, 0, 0, 17, 5, up, lerp(up, yN, .38), plank, 4); ramp(N1, 296, 341, 0, 0, 5, 7, lerp(up, yN, .57), yN, plank, 4);
  for (const [r, t, w, l] of [[246, -5, 1.4, 5], [262, 5, 1.4, 7], [284, -5, 1.4, 6], [306, 0, 4.6, 8]]) { const h = lerp(up, yS, (r - R - 5.4) / (334 - R - 5.4)); prism(b, [[r - l, t - w], [r + l, t - w], [r + l, t + w], [r - l, t + w]].map(([q, e]) => way(S1, q, e)), h - 1.5, h + .75, '#8c8b85', { roofHex: '#6f8060' }); }
  // observation tower between the north-western ramps: ring shaped platforms around an open core
  const [tx, tz] = way(N1, 286, 0), Y = 44, ringDeck = (r0, r1, y0, y1, top) => { const n = 28, o = ellipse(tx, tz, r1, r1, n), i = ellipse(tx, tz, r0, r0, n); prism(b, o, y0, y1, white, { top: false }); flat(b, o, y1, top, { holes: [i] }); flat(b, o, y0, edge, { holes: [i], up: false }); i.forEach((p, k) => { const q = i[(k + 1) % n]; b.pushQuad(WALL, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], white); }); };
  ringDeck(4.4, 9.7, Y - 6.5, Y - 5.7, '#a87f64'); ringDeck(5.4, 8.4, up + 3.2, up + 3.8, '#a87f64');
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, c = (i + 2) / 8 * 2 * PI; tube(b, [[tx + 5 * cos(a), -9, tz + 5 * sin(a)], [tx + 8.6 * cos(c), Y - 6.4, tz + 8.6 * sin(c)]], .3, white, { sides: 5 }); }
  tube(b, Array.from({ length: 61 }, (_, i) => { const a = i / 60 * 5 * PI, h = i / 60; return [tx + 3.6 * cos(a), lerp(yN + 2, Y - 6.2, h), tz + 3.6 * sin(a)]; }), .5, white, { sides: 4 }); prism(b, ellipse(tx, tz, 1.3, 1.3, 12), -9, Y - 3, '#cfd3d3');
  for (const r of [9.5, 4.5]) { tube(b, Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 2 * PI; return [tx + r * cos(a), Y - 4.5, tz + r * sin(a)]; }), .07, '#8a9092', { sides: 3 }); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; tube(b, [[tx + r * cos(a), Y - 5.7, tz + r * sin(a)], [tx + r * cos(a), Y - 4.5, tz + r * sin(a)]], .04, '#8a9092', { sides: 3 }); } }
  tube(b, [[tx, Y - 3, tz], [tx, Y, tz]], .12, white, { sides: 6 });
  // columns that stand on the mapped path do not stop a walker
  const M = 24, r1 = v => v.map(q => +q.toFixed(1)), aN = Math.atan2(...[...N1].reverse()) + 2 * PI, aS = Math.atan2(...[...S1].reverse()); // outline of the ring with its two approaches
  const outer = []; for (let i = 0; i <= M * 2; i++) { const a = i / M / 2 * 2 * PI * .998; for (const [A, d, e] of [[aS, S1, 336], [aN, N1, 343]]) if (a > A && a - 2 * PI / M / 2 <= A) outer.push(...[[R + 6, -20], [e, -17], [e, 17], [R + 6, 20]].map(([r, t]) => way(d, r, t))); if (abs(a - aS) > .1 && abs(a - aN) > .1) outer.push([(R + 8) * cos(a), (R + 8) * sin(a)]); }
  const inner = Array.from({ length: M + 1 }, (_, i) => { const a = i / M * 2 * PI * .998; return [(R - 8) * cos(a), (R - 8) * sin(a)]; });
  await finishSite(b, { id: 'sejong-ieung-bridge', lines: true, name: '금강보행교 (이응다리)', en: 'Geumgang Pedestrian Bridge (Ieung Bridge)', gu, enGu, lat: 36.483588, lon: 127.28575, ry: 0, town: false, near: 2600, h: 44, clear: 0,
    footprint: [...outer, ...inner.reverse()].map(r1), coll: [...piers.filter(([x, , z], i) => i % 2 === 0 && !(x < -90 && z > 40)).map(([x, , z]) => [x - .7, x + .7, z - .7, z + .7, 6.5].map(v => +v.toFixed(1))), { pts: ellipse(tx, tz, 1.4, 1.4, 8).flat().map(v => +v.toFixed(1)), h: 28 }],
    notes: 'Radius from the documented length (1,446 m on the centre line, 230 m), centre, the two approaches with their paired ramps and the round observation tower between the north-western ones compared with satellite imagery. Documented: a ring bridge of 1,446 m over the Geum river, about 460 m across, walking on the upper deck and bicycles below, on a steel tube truss (https://www.asiae.co.kr/en/article/2021011210291282585, https://www.news-wa.com/article/travel/tour-korea/2026/11/28/20261128500011). Deck heights and widths, truss panels, pier count and form, the slopes, form and height of the observation tower, the pattern of the paving and colours are estimates. No imagery or logos.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
