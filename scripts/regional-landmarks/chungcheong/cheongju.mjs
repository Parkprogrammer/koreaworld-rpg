// Cheongju landmarks. Outlines and headings come from the mapped buildings, storeys and dates from the public sources in each note.
// Run: node scripts/regional-landmarks/chungcheong/cheongju.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addPaljakRoof, addMatbaeRoof, addStonePodium, addDancheongBand, addStoneWall, addKoreanPine, addHongsalmun } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, sheet, lathe, letters, stairs, flagpole, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'cheongju';
const { min, max, abs, sin, cos, PI, floor, ceil, round, sqrt, hypot } = Math;
const gu = '충북 청주시', enGu = 'Cheongju, Chungbuk';
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
// Ground heights at local points, relative to the anchor.
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
// A quad facing the side of n.
const facing = (b, bucket, q, n, hex) => {
  const [a, c, d] = q, u = c.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
  const k = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
  b.pushQuad(bucket, ...(k < 0 ? [...q].reverse() : q), hex);
};
// Four roof slopes between an outer and an inner rectangle [x0, x1, z0, z1] with raised tile ribs. The inner one can be a ridge line.
function slopes(b, o, i, y0, y1, { hex = '#5a5751', ribHex = '#6b675f', step = 1.5, fascia = .45, fasciaHex = '#a39d92', soffit = '#8d887e' } = {}) {
  const sides = [
    [[o[0], o[3]], [o[1], o[3]], [i[0], i[3]], [i[1], i[3]], [0, 1]], [[o[1], o[2]], [o[0], o[2]], [i[1], i[2]], [i[0], i[2]], [0, -1]],
    [[o[1], o[3]], [o[1], o[2]], [i[1], i[3]], [i[1], i[2]], [1, 0]], [[o[0], o[2]], [o[0], o[3]], [i[0], i[2]], [i[0], i[3]], [-1, 0]]];
  for (const [a, c, A, C, n] of sides) {
    const L = hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], along = p => (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1];
    const run = (a[0] - A[0]) * n[0] + (a[1] - A[1]) * n[1], ua = along(A), uc = along(C);
    const at = (u, t, y = 0) => [a[0] + d[0] * u - n[0] * run * t, y0 + (y1 - y0) * t + y, a[1] + d[1] * u - n[1] * run * t];
    facing(b, WALL, [at(0, 0), at(L, 0), at(uc, 1), at(ua, 1)], [0, 1, 0], hex);
    facing(b, WALL, [at(0, 0, -fascia), at(L, 0, -fascia), at(L, 0), at(0, 0)], [n[0], 0, n[1]], fasciaHex);
    const k = max(2, round(L / step));
    for (let j = 1; j < k; j++) {
      const u = L * j / k, t = min(1, ua > .01 ? u / ua : 1, uc < L - .01 ? (L - u) / (L - uc) : 1), w = .13, h = .14;
      facing(b, WALL, [at(u - w, 0, h), at(u + w, 0, h), at(u + w, t, h), at(u - w, t, h)], [0, 1, 0], ribHex);
      facing(b, WALL, [at(u - w, 0), at(u - w, 0, h), at(u - w, t, h), at(u - w, t)], [-d[0], 0, -d[1]], ribHex);
      facing(b, WALL, [at(u + w, 0), at(u + w, 0, h), at(u + w, t, h), at(u + w, t)], [d[0], 0, d[1]], ribHex);
    }
    tube(b, [at(0, 0, .12), at(ua, 1, .12)], .2, ribHex, { sides: 5 });
  }
  if (i[1] - i[0] < .1 || i[3] - i[2] < .1) tube(b, [[i[0], y1 + .15, i[2]], [i[1], y1 + .15, i[3]]], .28, ribHex, { sides: 5 });
  flat(b, rect(o[0], o[1], o[2], o[3]), y0 - fascia, soffit, { up: false });
}
const grow = ([x0, x1, z0, z1], d) => [x0 - d, x1 + d, z0 - d, z1 + d];
const ridge = ([x0, x1, z0, z1]) => { const h = min(x1 - x0, z1 - z0) / 2; return [x0 + h, x1 - h, z0 + h, z1 - h]; };

// Chungbuk Provincial Office main building, 1937: a long three storey block in brown scratch tile, symmetrical about its porch.
sites['civic-chungbuk-office'] = async () => {
  const b = builder(21), tile = '#7c654f', band = '#bdb29d', shade = '#665240', glass = '#3d4c55', frame = '#dcd8cd';
  const out = [[-42, 10.4], [-42, -6.4], [-26.7, -6.4], [-26.7, 1.4], [-9.1, 1.4], [-9.1, -6.7], [4.7, -6.7], [4.7, -.2], [29, -.2], [29, -3.2], [39.6, -3.2], [39.6, 10.4]];
  prism(b, out, -4, .9, '#a59d90', { top: false });
  prism(b, inset(out, -.08), .9, 11.6, tile, { roofHex: '#8d8b85' });
  windowsAll(b, inset(out, -.08), { y0: .9, floors: 3, fh: 3.55, bay: 2.7, sill: .85, head: .7, gap: .9, margin: .6, glass, frame, sillHex: band, lit: .3 });
  parapet(b, inset(out, .1), 11.6, .8, tile, { copeHex: band });
  // Plaster courses that tie the windows into long horizontal lines.
  for (const s of [-1, 1]) { const f = wallFrame(s < 0 ? [-9.6, 10.35] : [39.6, 10.35], s < 0 ? [-42, 10.35] : [6.6, 10.35]);
    for (let k = 0; k < 3; k++) for (const y of [1.55, 3.9]) rib(b, f, 0, f.L, .9 + k * 3.55 + y - .75, .9 + k * 3.55 + y - .6, 0, .12, band, { ends: false }); }
  // Centre bay: taller, stepping forward, tall staircase windows between piers.
  const c = [-9.6, 6.6, -2, 11.6];
  box(b, ...c.slice(0, 2), -3, 13.6, c[2], c[3], tile, { roofHex: '#8d8b85' });
  parapet(b, rect(...c), 13.6, .7, tile, { copeHex: band });
  const f = wallFrame([6.6, 11.6], [-9.6, 11.6]);
  for (let i = 0; i < 5; i++) {
    const u = 1.7 + i * 2.75;
    pane(b, f, u, u + 1.85, 5.2, 11.6, .05, glass, i % 2 ? LIT : GLASS);
    for (const y of [6.7, 8.2, 9.7]) pane(b, f, u, u + 1.85, y, y + .1, .08, frame);
    pane(b, f, u + .88, u + .97, 5.2, 11.6, .08, frame);
  }
  for (let i = 0; i < 6; i++) rib(b, f, .75 + i * 2.75, 1.55 + i * 2.75, 4.9, 12.2, 0, .28, i % 5 ? shade : tile);
  rib(b, f, 0, f.L, 12.2, 12.5, 0, .35, band);
  letters(b, '충청북도청', { x: -1.5, y: 12.72, z: 11.62, h: .95, hex: '#efe9da', depth: .12 });
  // Porch for cars, the way in.
  box(b, -7.2, 4.2, 4, 4.8, 11.6, 17.2, band); parapet(b, rect(-7.2, 4.2, 11.7, 17.2), 4.8, .45, tile, { copeHex: band });
  for (const x of [-6.6, -2.6, -.4, 3.6]) for (const z of [16.5]) { box(b, x - .45, x + .45, -3, 4, z - .45, z + .45, tile, { top: false }); box(b, x - .55, x + .55, -3, .8, z - .55, z + .55, '#a59d90'); }
  box(b, -7.2, 4.2, -3, .5, 11.6, 17.2, '#b3ab9d'); stairs(b, -5, 2, 17.2, -.2, .5, '#b3ab9d');
  pane(b, f, 5.3, 10.9, .5, 3.7, .06, '#5a4a38', LIT); for (const u of [5.3, 6.65, 8.05, 9.45, 10.8]) rib(b, f, u - .06, u + .06, .5, 3.7, 0, .14, '#4a3a2c');
  box(b, -5.5, 1.5, 13.6, 15.9, 0, 6, shade);
  for (const x of [-22, 18]) { box(b, x - .7, x + .7, 12.4, 14, 1.8, 3.4, shade); }
  for (let i = 0; i < 3; i++) flagpole(b, -4 + i * 2.5, 21.5, 11, ['#dfe8f4', '#f4f4f2', '#cfe5d4'][i]);
  await finishSite(b, { group, id: 'civic-chungbuk-office', name: '충청북도청', en: 'Chungbuk Provincial Government', gu, enGu, lat: 36.635484, lon: 127.491482, ry: .0745,
    footprint: [[-42.6, 11.2], [-42.6, -7], [-26.2, -7], [-26.2, .8], [-9.7, .8], [-9.7, -7.3], [5.3, -7.3], [5.3, -.8], [28.4, -.8], [28.4, -3.8], [39.5, -3.8], [39.5, 11.2]],
    coll: [[-42, -26.7, -6.4, 10.4, 12.4], [-26.7, 39.6, -.2, 10.4, 12.4], [-9.6, 6.6, -6.7, 11.6, 14.3], [28.9, 39.6, -3.2, 0, 12.4]],
    notes: 'Main building of 1937, registered heritage no. 55, long rectangular plan in brick with tile facing (https://hangyo.com/mobile/article.html?no=56106 and https://theme.archives.go.kr/next/place/govLoaclAdmin.do?flag=3). Outline and heading from the mapped building. Three storeys, heights, window rhythm, porch, colours, lettering and flagpoles are estimates. No imagery or logos.' });
};

// Cheongju National Museum, Kim Swoo-geun: separate halls climbing the slope, each under two overlapping hipped roofs with tile ribs.
sites['cheongju-national-museum'] = async () => {
  const b = builder(22), lat = 36.649684, lon = 127.512057, ry = 1.33, wall = '#aaa397', groove = '#8a8479', pave = '#aca598';
  // [x0, x1, z0, z1, wall height, light at the clerestory]
  const halls = [[-66, -48, -30, -15, 5.2], [-46, -27, -31, -13, 6], [-25, -5, -35, -17, 6.6], [6, 26, -25, -7, 6], [30, 51, -25.5, -14.5, 4.6],
    [-33, -14, 4, 21, 5.4], [10, 29, 5, 23, 5.6], [-10, 10, 22, 38, 6]];
  const H = ground(lat, lon, ry, halls.map(h => [(h[0] + h[1]) / 2, (h[2] + h[3]) / 2 + 2]), false);
  const coll = [];
  halls.forEach((h, k) => {
    const g = round(H[k] * 2) / 2 + .6, r = h.slice(0, 4), top = g + h[4], P = rect(...r);
    prism(b, P, g - 9, top, wall, { top: false });
    // Horizontal joints all round, as in the retaining walls.
    P.forEach((p, i) => { const f = wallFrame(...[P[(i + 1) % 4], p]); for (let y = g - .9; y < top - 1.5; y += .95) pane(b, f, 0, f.L, y, y + .07, .02, groove); });
    // Tall slots of glass near the corners and a band of light under the roof.
    for (const [p, q] of [[[r[1], r[3]], [r[0], r[3]]], [[r[0], r[2]], [r[1], r[2]]]]) {
      const f = wallFrame(p, q);
      for (const u of [2, f.L - 3.2]) { pane(b, f, u, u + 1.2, g + .5, top - 1.1, .06, '#3c4a50', GLASS); rib(b, f, u - .16, u, g + .3, top - .9, 0, .25, wall); rib(b, f, u + 1.2, u + 1.36, g + .3, top - .9, 0, .25, wall); }
      pane(b, f, 0, f.L, top - .95, top - .35, .05, '#6e6a5e', LIT);
    }
    const o = grow(r, 1.9), w = min(r[1] - r[0], r[3] - r[2]), i = grow(r, -w * .2), up = grow(i, 1), rise = w * .21;
    slopes(b, o, i, top + .35, top + .35 + rise * .75);
    prism(b, rect(...grow(i, -.1)), top + rise * .6, top + rise * .75 + 1.35, wall, { top: false });
    slopes(b, up, ridge(up), top + rise * .75 + 1.35, top + rise * .75 + 1.35 + (min(up[1] - up[0], up[3] - up[2]) / 2) * .48);
    coll.push([...r, top + rise * 2]);
  });
  // Glazed lobby and links between the halls, flat roofs below the eaves, round a planted court.
  const link = (x0, x1, z0, z1, g, h) => { const P = rect(x0, x1, z0, z1); prism(b, P, g - 8, g, wall, { top: false }); prism(b, P, g, g + h, '#43555c', { bucket: GLASS, top: false }); windowsAll(b, P, { y0: g, floors: 1, fh: h, bay: 2, style: 'curtain', glass: '#4a5d63', frame: '#6a665d', lit: .4, margin: .1, minEdge: 3 });
    prism(b, rect(x0 - .7, x1 + .7, z0 - .7, z1 + .7), g + h, g + h + .6, '#9a9488', { bottom: true }); coll.push([x0, x1, z0, z1, g + h]); };
  const G = ground(lat, lon, ry, [[-15, -14], [0, -10], [-5, 12], [-48, -22], [28, -18], [-20, 0], [18, 0], [-26, -22]], false).map(v => v + .6);
  link(-23, 6, -17, -8, G[1], 3.6); link(-14, 8, 6, 22, G[2], 3.6); link(-48, -46, -27, -18, G[3], 3.4); link(26, 30, -23, -16, G[4], 3.4); link(-27, -25, -28, -18, G[7], 3.6); link(-22, -17, -8, 4, G[5], 3.4); link(14, 19, -7, 5, G[6], 3.4);
  // Way up: a stair with a slight bend between stepped retaining walls.
  const e = ground(lat, lon, ry, [[0, 40], [2, 50]], false), g0 = round(H[7] * 2) / 2 + .6;
  box(b, -5, 5, e[1] - 4, g0 + .05, 38, 41, pave); stairs(b, -4, 4, 41, e[1] - .4, g0 + .05, pave, { n: max(6, round((g0 - e[1] + .45) / .17)) });
  const F = wallFrame([10, 38], [-10, 38]); pane(b, F, 7, 13, g0, g0 + 3.2, .1, '#4b4336', LIT); for (const u of [7, 8.5, 10, 11.5, 13]) rib(b, F, u - .07, u + .07, g0, g0 + 3.2, 0, .2, '#4a453b');
  for (const [x0, x1, z, d] of [[-24, -6, 42, 2.6], [6, 23, 42, 2.6], [-27, -12, 46, 1.4]]) { const y = ground(lat, lon, ry, [[(x0 + x1) / 2, z]], false)[0]; box(b, x0, x1, y - 5, y + d, z - .5, z + .5, wall); const f = wallFrame([x1, z + .5], [x0, z + .5]); for (let j = 0; j < 3; j++) pane(b, f, 0, f.L, y + d - .6 - j * .8, y + d - .53 - j * .8, .02, groove); }
  letters(b, '국립청주박물관', { x: 14.5, y: ground(lat, lon, ry, [[14.5, 42]], false)[0] + 1.1, z: 42.5, h: .95, hex: '#4d483f', depth: .08 });
  const T = [[-20, 27], [-39, -8], [3, -1], [22, 28], [-38, 12], [34, 6]], Y = ground(lat, lon, ry, T, false);
  T.forEach(([x, z], k) => addKoreanPine(b, { x, z, y: Y[k], scale: .9 + k % 3 * .15, seed: k + 3, detail: 'low' }));
  await finishSite(b, { group, id: 'cheongju-national-museum', name: '국립청주박물관', en: 'Cheongju National Museum', gu, enGu, lat, lon, ry, town: false,
    footprint: [[-71, -26], [-42, -35], [-2, -38], [4, -28], [55, -28], [55, -12], [40, 24], [22, 50], [-11, 42], [-36, 22], [-40, 2]], coll,
    notes: 'Kim Swoo-geun building on the foot of Uamsan: separate halls that follow the slope and are linked by passages and a lobby, higher roofs overlapping lower ones, roof ribs instead of real tiles, horizontal joints in the long walls and retaining walls, glass towards the court, entrance at the lowest point up a slightly bent stair (https://www.segye.com/newsView/20231120512746). Position, extent and heading from the mapped outline. The mapped outline is one simplified hull, so the number, size, height and exact place of the halls, colours, glazing and trees are estimates. No imagery or logos.' });
};

// Cheongju airport terminal: a glazed hall under one long shallow arch. It fills the 128 m between the side wings that the
// airport layer draws (public/airports/render.js: 37 m deep, 11 m high), so the anchor and heading stay as they were.
sites['cheongju-airport-terminal'] = async () => {
  const b = builder(23), white = '#dfe3e4', steel = '#aeb8bd', glass = '#41687c', stone = '#c3c4c0', X = 63.8;
  const roof = x => 14.6 + 5.2 * cos(x / 67 * PI / 2);
  box(b, -X, X, -4, .35, -18.6, 20.5, stone);
  const N = 32, xs = Array.from({ length: N + 1 }, (_, i) => -X + 2 * X * i / N);
  // Glass walls that follow the arch, three floors of panes, a solid spandrel at the departure level.
  for (const [z, s] of [[20, 1], [-18.4, -1]]) for (let i = 0; i < N; i++) {
    const [p, q] = s > 0 ? [[xs[i + 1], z], [xs[i], z]] : [[xs[i], z], [xs[i + 1], z]], f = wallFrame(p, q), h = min(roof(p[0]), roof(q[0]));
    b.pushQuad(GLASS, f.at(f.L, .3), f.at(0, .3), f.at(0, roof(p[0])), f.at(f.L, roof(q[0])), '#37586a');
    for (const [a, c] of [[.7, 4.4], [5.9, 9.4], [9.8, h - .6]]) pane(b, f, .16, f.L - .16, a, c, .06, glass, b.rng() < .5 ? LIT : GLASS);
    rib(b, f, 0, f.L, 4.7, 5.6, 0, .22, white, { ends: false }); pane(b, f, 0, f.L, 9.45, 9.7, .1, steel);
    if (i % 2 === 0) rib(b, f, -.14, .14, .3, h - .1, 0, .5, white, { under: false }); else pane(b, f, -.05, .05, .3, h - .3, .12, steel);
  }
  for (const x of [-X, X]) { const f = x < 0 ? wallFrame([x, 20], [x, -18.4]) : wallFrame([x, -18.4], [x, 20]); pane(b, f, 0, f.L, -3, roof(X) + .1, 0, '#cdd1d1'); }
  // Arched roof plate with deep eaves on both sides, standing seams and a raised light strip along the crown.
  sheet(b, (u, v) => { const x = -66 + 132 * u; return [x, roof(x) + .9 + .5 * sin(v * PI), -24 + 52 * v]; }, 24, 4, white, { thick: .8, underHex: '#c9cecf' });
  for (let i = 1; i < 22; i++) { const x = -66 + 6 * i; tube(b, [[x, roof(x) + .95, -24], [x, roof(x) + 1.45, 2], [x, roof(x) + .95, 28]], .1, steel, { sides: 3 }); }
  for (let i = -3; i <= 3; i++) { const x = i * 9; box(b, x - 3.4, x + 3.4, roof(x) + .8, roof(28) + 5.2, -3.4, 7.4, '#5b7683', { roofHex: '#7f959f', bucket: GLASS }); }
  // Front eave on raking columns, kerb canopy, revolving doors.
  for (let i = -4; i <= 4; i++) { const x = i * 14; for (const d of [-2.6, 2.6]) tube(b, [[x, 5.4, 25.6], [x + d, roof(x + d) + .2, 26.2]], .2, white, { sides: 6 }); lathe(b, x, 25.6, [[.36, -4], [.36, 5]], '#b9c0c3', { sides: 8 }); }
  box(b, -62, 62, 4.75, 5.35, 20, 28.2, white); box(b, -61.6, 61.6, 4.68, 4.75, 27.2, 27.8, '#e6dfc9', { bucket: LIT });
  for (const x of [-42, -14, 14, 42]) { const f = wallFrame([x + 5, 20.1], [x - 5, 20.1]); lathe(b, x, 21, [[1.7, .3], [1.7, 3.1]], '#4f7385', { sides: 12, bucket: GLASS }); lathe(b, x, 21, [[1.8, 3.1], [1.8, 3.5], [.01, 3.5]], steel, { sides: 12 }); pane(b, f, .3, 9.7, .35, 3.4, .08, '#d9cfae', LIT); }
  box(b, -16, 16, 7.6, 13.8, 20, 20.55, '#33505f');
  letters(b, '청주국제공항', { y: 10.4, z: 20.6, h: 2.9, bucket: LIT, hex: '#f1f2ee', depth: .35 });
  letters(b, 'CHEONGJU INTERNATIONAL AIRPORT', { y: 8, z: 20.6, h: 1.1, bucket: LIT, hex: '#e8ebe8', depth: .2 });
  // Gate lounge towards the apron.
  const P = rect(-52, 52, -23.6, -18.4);
  prism(b, P, -4, 9.2, '#c6cbca', { roofHex: '#a4abad' }); windowsAll(b, P, { y0: 4.6, floors: 1, fh: 4.4, bay: 3.2, style: 'curtain', glass, frame: white, lit: .5 });
  windows(b, [-52, -23.6], [52, -23.6], { y0: .3, floors: 1, fh: 4, bay: 5.2, sill: .8, glass, frame: steel, lit: .3 });
  await finishSite(b, { group, id: 'cheongju-airport-terminal', name: '청주국제공항 여객터미널', en: 'Cheongju International Airport Terminal', gu, enGu, lat: 36.72188, lon: 127.496, ry: -2.46905, near: 1600, h: 21.4,
    footprint: [[-105, -33], [106, -33], [106, -21.8], [96.5, -21.8], [96.5, -2], [90, -2], [90, 52.5], [55.8, 52.5], [55.8, 62], [-70.5, 62], [-70, -4.5], [-105, -4.5]], coll: [[-63.8, 63.8, -23.6, 20, 20]],
    notes: 'Passenger terminal completed in 1996 with 22,406 m2 of floor (https://koreascience.or.kr/article/JAKO201425560113118.pdf). The hero is the middle 128 m of the mapped 210 m outline. The side wings, kerb road and gate stands come from the airport layer, and the anchor and heading match it. Arch, facade division, heights, colours, canopy, signs and gate lounge are estimates; the real boarding bridges are not modelled. No imagery or logos.' });
};

// Express bus terminal rebuilt as a mixed-use block: two 49 storey towers on a shopping and terminal podium.
sites['terminal-cheongju'] = async () => {
  const b = builder(24), stone = '#c9c5bc', dark = '#59626a', glass = '#4a6474', white = '#dcdcd7';
  const base = [[-43.2, 41], [-43.2, -41.8], [5.8, -36.9], [5.2, -11.3], [21.2, -11.2], [20.7, 14.4], [4.7, 14], [3.8, 43]];
  prism(b, base, -9, 24, '#6d7a82', { roofHex: '#8c9088', bucket: WALL });
  windowsAll(b, base, { y0: .2, floors: 5, fh: 4.75, bay: 4.2, style: 'curtain', glass, frame: white, fin: .22, finDepth: .5, lit: .5, margin: .5 });
  parapet(b, inset(base, .3), 23.6, 1.8, stone);
  // Stone frame that wraps the shopping floors at the corner of the ring road.
  { const f = wallFrame(base[7], base[0]); for (const [u0, u1] of [[0, 1.6], [f.L - 1.6, f.L]]) rib(b, f, u0, u1, -9, 25.4, 0, 1.1, stone); rib(b, f, 0, f.L, 18.6, 20, 0, 1.1, stone);
    pane(b, f, 2, f.L - 2, -3.7, -.2, .1, '#c7b98f', LIT); for (let u = 2; u < f.L; u += 4) rib(b, f, u - .12, u + .12, -4, 0, 0, .3, dark);
    prism(b, [f.at(9, 0, 0), f.at(37, 0, 0), f.at(37, 0, 5), f.at(9, 0, 5)].map(p => [p[0], p[2]]), .2, .9, stone, { bottom: true });
    for (const u of [11, 23, 35]) { const p = f.at(u, 0, 4.2); lathe(b, p[0], p[2], [[.35, -9], [.35, .3]], '#b7b9b6', { sides: 8 }); }
    rib(b, f, 9, f.L - 9, 15, 18.4, 0, .8, '#3a444b'); const c = f.at(f.L / 2, 0, .8); letters(b, '청주고속버스터미널', { x: c[0], y: 15.6, z: c[2], h: 2.2, bucket: LIT, hex: '#f0f1ee', depth: .3, dir: [(base[7][0] - base[0][0]) / f.L, (base[7][1] - base[0][1]) / f.L] }); }
  // Coach bays under a long canopy on the back street.
  prism(b, rect(4.8, 27, 14.6, 41), 5.6, 6.4, white, { bottom: true }); prism(b, rect(20.8, 29, -11, 14.6), 5.6, 6.4, white, { bottom: true });
  for (const [x, z] of [[26, 40], [26, 28], [26, 16], [28, 4], [28, -9]]) lathe(b, x, z, [[.28, -6], [.28, 5.6]], '#aab0b1', { sides: 8 });
  { const f = wallFrame([20.7, 14.4], [21.2, -11.2]); for (let u = 1.2; u + 3.8 < f.L; u += 4.8) { pane(b, f, u, u + 3.8, .4, 4.6, .3, '#cfc39b', LIT); rib(b, f, u - .3, u, .2, 5, 0, .5, dark); } }
  // Towers: pale stone piers, long bands of glass, dark crown with a lit lounge.
  const tower = (x0, x1, z0, z1, top, n) => {
    const c = 3.2, P = [[x0 + c, z0], [x1 - c, z0], [x1 - c, z0 + c], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0 + c, z1 - c], [x0, z1 - c], [x0, z0 + c], [x0 + c, z0 + c]];
    const y0 = 30, fh = (top - 9 - y0) / n;
    prism(b, inset(P, -1.2), 24, y0, '#4b5a63', { top: false }); prism(b, P, y0, top - 9, white, { bottom: true, roofHex: '#8b8f90' });
    windowsAll(b, P, { y0, floors: n, fh, bay: 5.6, style: 'ribbon', sill: .75, head: .35, margin: 1.1, glass, frame: '#b9beBf'.toLowerCase(), lit: .3 });
    // Dark strips up the full height divide each front in three.
    const Q = [[P[7], P[6]], [P[1], P[0]], [P[4], P[3]], [P[10], P[9]]];
    for (const [p, q] of Q) { const f = wallFrame(q, p), g = f.at(5, 0, .3), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, F = (g[0] - cx) ** 2 + (g[2] - cz) ** 2 > (m[0] - cx) ** 2 + (m[1] - cz) ** 2 - 1 && ((f.at(0, 0, 1)[0] - f.at(0, 0, 0)[0]) * (m[0] - cx) + (f.at(0, 0, 1)[2] - f.at(0, 0, 0)[2]) * (m[1] - cz)) > 0 ? f : wallFrame(p, q);
      for (const t of [1 / 3, 2 / 3]) rib(b, F, F.L * t - .8, F.L * t + .8, y0, top - 7, 0, .45, dark, { under: false }); }
    const C = inset(P, -1); prism(b, C, top - 9, top - 2.5, '#56636b', { roofHex: '#7d8486' }); windowsAll(b, C, { y0: top - 8.6, floors: 1, fh: 5.6, bay: 3, style: 'curtain', glass: '#7e8f94', frame: dark, lit: .9, minEdge: 6 });
    parapet(b, P, top - 9, 1.1, white); prism(b, inset(P, -.4), top - 2.5, top - 1.4, dark, { bottom: true }); box(b, (x0 + x1) / 2 - 6, (x0 + x1) / 2 + 6, top - 1.4, top, (z0 + z1) / 2 - 5, (z0 + z1) / 2 + 5, dark);
  };
  tower(-39, -9, -36, -9, 173, 44); tower(-37, -9, 9, 35, 185, 46);
  box(b, -4, 3, 24, 28, -30, -16, '#9ea3a2'); box(b, 8, 17, 24, 27.5, -6, 8, '#9ea3a2');
  await finishSite(b, { group, id: 'terminal-cheongju', name: '청주 고속버스터미널', en: 'Cheongju Express Bus Terminal', gu, enGu, lat: 36.626097, lon: 127.431254, ry: -1.0162, near: 3000,
    footprint: [[-43.6, 41.6], [-43.6, -42.2], [6.2, -37.2], [5.6, -11.7], [21.8, -11.7], [21.2, 14.9], [5.2, 14.6], [4.3, 43.6]], coll: [[-43.2, 4.5, -39, 42, 24], [4.5, 21, -11.2, 14.2, 24]],
    notes: 'The old express terminal on the second ring road (2sunhwan-ro 1229, Gagyeong-dong) closed for a mixed-use rebuilding with a temporary terminal from 2021: two blocks of 49 storeys, 173 m and 185 m in the published listing, with the terminal in the podium (https://wiki.onul.works/w/%ED%9E%90%EC%8A%A4%ED%85%8C%EC%9D%B4%ED%8A%B8_%EC%B2%AD%EC%A3%BC_%EC%84%BC%ED%8A%B8%EB%9F%B4). Shown as the finished project. The mapped outline on the ring road north of the intercity terminal is taken as the site; which outline belongs to the complex, the tower plans and positions, podium height, facades, colours, sign and coach bays are estimates. No imagery, brands or logos.' });
};

// Cheongju main stadium, opened 1965: an oval of low open terraces round a running track, one roofed main stand, four light masts.
sites['cheongju-athletic-stadium'] = async () => {
  const b = builder(25), conc = '#b7b3a8', wall = '#c4bfb2', dark = '#7f7b72', F = 5.2, cx = -4, cz = 2.5, R = 47, S = 42.2;
  // Points on the oval: base line (outer edge of the track) and its outward normal.
  const ring = [];
  for (let i = 0; i < 10; i++) ring.push([S - 2 * S * i / 10, R, 0, 1]);
  for (let i = 0; i < 14; i++) { const a = PI / 2 + PI * i / 14; ring.push([-S + R * cos(a), R * sin(a), cos(a), sin(a)]); }
  for (let i = 0; i < 10; i++) ring.push([-S + 2 * S * i / 10, -R, 0, -1]);
  for (let i = 0; i < 14; i++) { const a = -PI / 2 + PI * i / 14; ring.push([S + R * cos(a), R * sin(a), cos(a), sin(a)]); }
  const n = ring.length, at = (i, off, y) => { const p = ring[(i + n) % n]; return [cx + p[0] + p[2] * off, y, cz + p[1] + p[3] * off]; }, xz = p => [p[0], p[2]];
  const depth = i => 16.5 + 9 * ring[(i + n) % n][3] ** 2, high = i => 7 + 3.6 * ring[(i + n) % n][3] ** 2, rows = 9;
  const step = (i, k) => [2 + (depth(i) - 4.2) * k / rows, F + 1.5 + (high(i) - 1.5) * k / rows];
  for (let i = 0; i < n; i++) {
    const j = i + 1, side = abs(ring[i][3]) > .97, nn = ring[i], inw = [-nn[2], .001, -nn[3]], sec = floor(i / 2);
    const seat = side ? ['#476a8c', '#8a9aa6'][sec % 2] : '#a9a599';
    facing(b, WALL, [at(i, 2, F - .1), at(j, 2, F - .1), at(j, 2, F + 1.5), at(i, 2, F + 1.5)], inw, '#8e8a80');
    for (let k = 0; k < rows; k++) {
      const [o0, y0] = step(i, k), [O0, Y0] = step(j, k), [o1, y1] = step(i, k + 1), [O1, Y1] = step(j, k + 1);
      facing(b, WALL, [at(i, o0, y0), at(j, O0, Y0), at(j, O1, Y0), at(i, o1, y0)], [0, 1, 0], conc);
      facing(b, WALL, [at(i, o1, y0), at(j, O1, Y0), at(j, O1, Y1), at(i, o1, y1)], inw, seat);
    }
    const [a, ya] = step(i, rows), [c, yc] = step(j, rows), da = depth(i), dc = depth(j), out = [nn[2], 0, nn[3]];
    facing(b, WALL, [at(i, a, ya), at(j, c, yc), at(j, dc, yc), at(i, da, ya)], [0, 1, 0], '#a5a197');
    facing(b, WALL, [at(i, da, -7), at(j, dc, -7), at(j, dc, yc + 1.1), at(i, da, ya + 1.1)], out, wall);
    facing(b, WALL, [at(i, da - .3, ya), at(j, dc - .3, yc), at(j, dc - .3, yc + 1.1), at(i, da - .3, ya + 1.1)], inw, wall);
    facing(b, WALL, [at(i, da - .3, ya + 1.1), at(j, dc - .3, yc + 1.1), at(j, dc, yc + 1.1), at(i, da, ya + 1.1)], [0, 1, 0], dark);
    // Frame of columns outside, a row of windows and dark gates between them.
    let f = wallFrame(xz(at(j, dc, 0)), xz(at(i, da, 0))); const m = f.at(f.L / 2, 0, 1), mid = at(i, da, 0); if ((m[0] - mid[0]) * out[0] + (m[2] - mid[2]) * out[2] < 0) f = wallFrame(xz(at(i, da, 0)), xz(at(j, dc, 0)));
    const t = min(ya, yc); rib(b, f, -.35, .35, -7, t + .6, 0, .9, conc, { under: false }); rib(b, f, 0, f.L, t - .5, t + .1, 0, .5, conc, { ends: false });
    pane(b, f, 1, f.L - 1, t - 3.6, t - 1.5, .06, '#48575f', b.rng() < .4 ? LIT : GLASS); if (i % 3 === 0) pane(b, f, 1.4, f.L - 1.4, F - 5, F + 1, .06, '#4c4a45');
  }
  // Track, lanes, grass in mown stripes, goals.
  const loop = off => ring.map((_, i) => xz(at(i, off, 0)));
  prism(b, loop(2), -6, F - .12, '#8c8778', { roofHex: '#7d8a5c' }); flat(b, loop(-1.2), F, '#9b5a48', { holes: [loop(-11)] });
  for (let k = 1; k < 8; k++) flat(b, loop(-1.2 - k * 1.22), F + .03, '#d9cfc6', { holes: [loop(-1.32 - k * 1.22)] });
  flat(b, loop(-11), F, '#5f7a45');
  for (let i = 0; i < 12; i++) flat(b, rect(cx - 52 + i * 104 / 12, cx - 52 + (i + 1) * 104 / 12, cz - 33.5, cz + 33.5), F + .04, i % 2 ? '#58753f' : '#668549');
  const line = (x0, x1, z0, z1) => flat(b, rect(cx + x0, cx + x1, cz + z0, cz + z1), F + .08, '#e4e7de');
  for (const s of [-1, 1]) { line(-52, 52, s * 33.4 - .08, s * 33.4 + .08); line(min(s * 52, s * 35.5), max(s * 52, s * 35.5), -20.2, -20); line(min(s * 52, s * 35.5), max(s * 52, s * 35.5), 20, 20.2); line(s * 35.5 - .08, s * 35.5 + .08, -20, 20); line(s * 52 - .08, s * 52 + .08, -33.4, 33.4);
    tube(b, [[cx + s * 52, F, cz - 3.66], [cx + s * 52, F + 2.44, cz - 3.66], [cx + s * 52, F + 2.44, cz + 3.66], [cx + s * 52, F, cz + 3.66]], .07, '#eef0ee', { sides: 4 }); }
  line(-.08, .08, -33.4, 33.4); flat(b, Array.from({ length: 28 }, (_, i) => [cx + 9.15 * cos(i / 14 * PI), cz + 9.15 * sin(i / 14 * PI)]), F + .08, '#e4e7de', { holes: [Array.from({ length: 28 }, (_, i) => [cx + 9 * cos(i / 14 * PI), cz + 9 * sin(i / 14 * PI)])] });
  // Main stand: roof on raking steel, press boxes, entrance block outside.
  const zB = cz + R + 25.5, zF = cz + R + 7, top = F + 10.6;
  sheet(b, (u, v) => [cx - 44 + 88 * u, top + 8.6 - 3.4 * sin(v * PI / 2) + 1.6 * v * v, zF + (zB + 3.5 - zF) * v], 12, 4, '#d5d9d8', { thick: .4, underHex: '#b5babb' });
  for (let i = 0; i <= 8; i++) { const x = cx - 42 + 10.5 * i; tube(b, [[x, top, zB - 2], [x, top + 6.4, zB - 1]], .3, '#c3c8c8', { sides: 6 }); tube(b, [[x, top + 1, zB - 2], [x, top + 6.6, zF + 9]], .2, '#c3c8c8', { sides: 5 }); tube(b, [[x, top + 7.9, zF + .5], [x, top + 5.1, zB - 2]], .16, '#c3c8c8', { sides: 5 }); }
  box(b, cx - 16, cx + 16, top, top + 3.4, zB - 5.5, zB - 2.6, wall); windows(b, [cx + 16, zB - 5.5].map((v, i) => i ? v : cx - 16), [cx + 16, zB - 5.5], { y0: top, floors: 1, fh: 3.4, bay: 4, style: 'ribbon', sill: 1, lit: .7 });
  box(b, cx - 21, cx + 21, -7, 12.5, zB - .5, zB + 4, wall, { roofHex: '#98948a' });
  windows(b, [cx + 21, zB + 4], [cx - 21, zB + 4], { y0: 6.9, floors: 2, fh: 2.7, bay: 3.5, style: 'curtain', glass: '#4b6572', frame: '#d5d3cb', lit: .5 });
  { const f = wallFrame([cx + 21, zB + 4], [cx - 21, zB + 4]); pane(b, f, 12, 30, 3.2, 6, .08, '#cdbf97', LIT); for (let u = 12; u <= 30; u += 3) rib(b, f, u - .15, u + .15, 2, 6.1, 0, .3, '#6a665d'); }
  box(b, cx - 11, cx + 11, 6.2, 6.8, zB + 4, zB + 8, '#d3d0c6'); for (const x of [-10, -3.5, 3.5, 10]) lathe(b, cx + x, zB + 7.3, [[.3, -7], [.3, 6.2]], conc, { sides: 8 });
  box(b, cx - 11, cx + 11, 12.5, 15.2, zB + 3.2, zB + 3.85, '#e3e0d6');
  letters(b, '청주종합운동장', { x: cx, y: 12.7, z: zB + 3.9, h: 2.1, hex: '#3f5f86', depth: .3 });
  // Scoreboard over the bend, light masts at the four corners.
  { const x = cx - S - R - 12.5; for (const z of [-7, 7]) box(b, x - .5, x + .5, F, F + 9, cz + z - .5, cz + z + .5, '#8d9396'); box(b, x - .8, x + .8, F + 8.6, F + 16.5, cz - 11, cz + 11, '#3c4347'); pane(b, wallFrame([x + .8, cz - 11], [x + .8, cz + 11]), .8, 21.2, F + 9.3, F + 15.8, .05, '#59676c', LIT); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * 66, z = cz + sz * 61, w = [x - sx * 1.2, z - sz * 1.2];
    lathe(b, x, z, [[.7, -7], [.38, F + 34]], '#b4babb', { sides: 8 }); const d = [sz * .74, -sx * .67]; // panel across the view to the pitch
    const A = [w[0] + d[0] * 4.2, w[1] + d[1] * 4.2], B = [w[0] - d[0] * 4.2, w[1] - d[1] * 4.2];
    facing(b, LIT, [[A[0], F + 30, A[1]], [B[0], F + 30, B[1]], [B[0] , F + 36, B[1]], [A[0], F + 36, A[1]]], [-sx, 0, -sz], '#dfe3e0'); const K = [sx * .35, sz * .35]; facing(b, WALL, [[A[0] + K[0], F + 30, A[1] + K[1]], [B[0] + K[0], F + 30, B[1] + K[1]], [B[0] + K[0], F + 36, B[1] + K[1]], [A[0] + K[0], F + 36, A[1] + K[1]]], [sx, 0, sz], '#7d8486'); }
  const coll = [{ pts: loop(2).flat().map(v => round(v * 10) / 10), h: F }];
  for (let i = 0; i < n; i += 2) coll.push({ pts: [...xz(at(i, 2, 0)), ...xz(at(i + 2, 2, 0)), ...xz(at(i + 2, depth(i + 2), 0)), ...xz(at(i, depth(i), 0))].map(v => round(v * 10) / 10), h: round(high(i) + F) });
  coll.push([cx - 21, cx + 21, zB, zB + 4, 12.5]);
  await finishSite(b, { group, id: 'cheongju-athletic-stadium', name: '청주 종합운동장', en: 'Cheongju Sports Complex Stadium', gu, enGu, lat: 36.637924, lon: 127.472399, ry: .2809,
    footprint: ring.filter((_, i) => i % 2 === 0).map((p, i) => xz(at(i * 2, depth(i * 2) + 1.6, 0))), coll,
    notes: 'Multi-use stadium opened in 1965 with 16,280 seats, home of a professional football club (https://www.wikiwand.com/en/articles/Cheongju_Stadium). Position, size (217 by 146 m) and heading from the mapped outline, the track is a standard 400 m oval. The field sits 5.2 m above the anchor because the elevation data rises towards the sides. The side and shape of the roofed stand, terrace heights, facade, seat colours, scoreboard, light masts and entrance block are estimates. No imagery or logos.' });
};

// Osong station: ten elevated high-speed tracks cross over the Chungbuk line. Halls with vaulted roofs stand on both sides
// of the viaduct, long curved canopies cover the island platforms. The viaduct and the trains are drawn by the rail layer.
sites['station-ktx-osong'] = async () => {
  const b = builder(26), lat = 36.619903, lon = 127.327866, ry = -.8603, white = '#dde1e2', steel = '#a3adb2', glass = '#48697a', stone = '#c2c1ba';
  const hall = (x0, x1, zb, zf, s, sign, door) => { // zb the side at the tracks, zf the front, s = 1 or -1 towards +z
    const len = abs(zf - zb), top = v => 12.2 + 5.4 * sin(PI * (.12 + .72 * v)), z = v => zb + (zf - zb) * v, eave = top(1);
    const P = rect(x0, x1, min(zb, zf), max(zb, zf));
    prism(b, P, -8, .3, stone);
    const front = s > 0 ? [[x1, zf], [x0, zf]] : [[x0, zf], [x1, zf]], back = s > 0 ? [[x0, zb], [x1, zb]] : [[x1, zb], [x0, zb]];
    const f = wallFrame(...front), g = wallFrame(...back);
    pane(b, f, 0, f.L, .3, eave, 0, '#3f5f70', GLASS); pane(b, g, 0, g.L, .3, top(0), 0, stone);
    // Glass front in tall bays with two transoms, solid ends.
    const n = round((f.L - 12) / 4), w = (f.L - 12) / n;
    for (const u of [0, f.L - 6]) { rib(b, f, u, u + 6, -6, eave, 0, .35, stone); }
    for (let i = 0; i < n; i++) { const u = 6 + i * w; for (const [a, c] of [[.4, 4], [4.7, 8.2], [8.5, eave - .5]]) pane(b, f, u + .15, u + w - .15, a, c, .05, glass, b.rng() < .5 ? LIT : GLASS); rib(b, f, u - .1, u + .1, .3, eave, 0, .55, white, { under: false }); }
    rib(b, f, 6, f.L - 6, 4.05, 4.65, 0, .3, white, { ends: false }); pane(b, f, 6, f.L - 6, 8.2, 8.5, .12, steel);
    for (const x of [x0, x1]) for (let i = 0; i < 10; i++) { const v = i / 10, V = (i + 1) / 10, o = [x < x1 ? -1 : 1, 0, 0];
      facing(b, WALL, [[x, -8, z(v)], [x, -8, z(V)], [x, top(V), z(V)], [x, top(v), z(v)]], o, stone);
      const X = x + o[0] * .06; if (i > 0 && i < 9) { facing(b, i % 3 ? GLASS : LIT, [[X, 4.6, z(v) + s * .25], [X, 4.6, z(V) - s * .25], [X, top(V) - 1.2, z(V) - s * .25], [X, top(v) - 1.2, z(v) + s * .25]], o, glass); } }
    sheet(b, (u, v) => { const V = -.02 + 1.16 * v; return [x0 - 1.8 + (x1 - x0 + 3.6) * (s > 0 ? u : 1 - u), top(V) + .7, z(V)]; }, 4, 14, white, { thick: .6, underHex: '#bcc3c5' });
    for (let x = x0 + 3; x < x1; x += 8) tube(b, Array.from({ length: 9 }, (_, i) => { const V = -.02 + 1.16 * i / 8; return [x, top(V) + .75, z(V)]; }), .13, steel, { sides: 4 });
    // Entrance canopy and doors, a fifth of the front at the middle.
    const m = s > 0 ? x1 - door : door - x0, q = (u, d) => { const p = f.at(u, 0, d); return [p[0], p[2]]; };
    prism(b, [q(m - 13, .3), q(m + 13, .3), q(m + 13, 6.5), q(m - 13, 6.5)], 4, 4.6, white, { bottom: true });
    for (const u of [-11.5, -4, 4, 11.5]) { const p = q(m + u, 5.7); lathe(b, ...p, [[.28, -7], [.28, 4]], steel, { sides: 8 }); }
    pane(b, f, m - 9, m + 9, .35, 3.6, .12, '#d2c69f', LIT); pane(b, g, f.L - m - 9, f.L - m + 9, .35, 3.6, .1, '#d2c69f', LIT); for (let u = -9; u <= 9; u += 2.25) rib(b, f, m + u - .06, m + u + .06, .3, 3.7, 0, .22, '#5a666c');
    const c = f.at(f.L / 2, 0, .6); letters(b, sign, { x: c[0], y: eave + 1.5, z: zf + s * (len * .1), h: 3, bucket: LIT, hex: '#3f6a92', depth: .3, dir: [s, 0] });
    for (const u of [-5.5, 0, 5.5]) { const p = f.at(f.L / 2 + u, 0, len * .1 - .3); tube(b, [[p[0], eave, p[2]], [p[0], eave + 4, p[2]]], .1, steel, { sides: 4 }); }
  };
  hall(-54, 56, 56.5, 86.5, 1, '오송역', 31); hall(-39, 32, -55, -76, -1, '오송역', -3);
  box(b, -54, 6.5, -8, 7.4, 86.6, 98, stone, { roofHex: '#9ea3a2' }); parapet(b, rect(-54, 6.5, 86.6, 98), 7.4, .9, white);
  windowsAll(b, rect(-54, 6.5, 86.6, 98), { y0: .4, floors: 2, fh: 3.5, bay: 3.8, style: 'ribbon', glass, frame: white, lit: .4 });
  // Island platforms between the tracks: the ground here falls away and the viaduct keeps 7 m above it.
  const tilt = -.0137, X = []; for (let x = -200; x <= 212; x += 20.6) X.push(x);
  for (const [zc, hw] of [[-21.3, 4.6], [-6.4, 4.6], [24.6, 4.9], [38.6, 4]]) {
    const raw = ground(lat, lon, ry, X.map(x => [x, zc + tilt * x]), true), y = raw.map((_, i) => { const w = raw.slice(max(0, i - 1), i + 2); return w.reduce((s, v) => s + v, 0) / w.length + 8.4; });
    const Z = i => zc + tilt * X[i];
    for (let i = 0; i + 1 < X.length; i++) {
      const p = X[i], q = X[i + 1], a = y[i], c = y[i + 1], za = Z(i), zc2 = Z(i + 1);
      facing(b, WALL, [[p, a, za - hw], [q, c, zc2 - hw], [q, c, zc2 + hw], [p, a, za + hw]], [0, 1, 0], '#b9b7af');
      facing(b, WALL, [[p, a - .5, za - hw], [q, c - .5, zc2 - hw], [q, c - .5, zc2 + hw], [p, a - .5, za + hw]], [0, -1, 0], '#8f8f8a');
      for (const s of [-1, 1]) { facing(b, WALL, [[p, a - .5, za + s * hw], [q, c - .5, zc2 + s * hw], [q, c, zc2 + s * hw], [p, a, za + s * hw]], [0, 0, s], '#9b9b95');
        facing(b, WALL, [[p, a + .02, za + s * (hw - .8)], [q, c + .02, zc2 + s * (hw - .8)], [q, c + .02, zc2 + s * (hw - 1.15)], [p, a + .02, za + s * (hw - 1.15)]], [0, 1, 0], '#cfae3c'); }
      tube(b, [[p, a, za], [p, a + 4.6, za]], .22, steel, { sides: 6 }); for (const s of [-1, 1]) tube(b, [[p, a + 3.4, za], [p, a + 5, za + s * hw * .8]], .12, steel, { sides: 4 });
      if (i % 4 === 1) { const m = (p + q) / 2, k = (a + c) / 2, z = (za + zc2) / 2; box(b, m - 3, m + 3, k, k + 2.7, z - 1.2, z + 1.2, '#55707d', { bucket: GLASS, roofHex: '#8e999d' }); }
      facing(b, LIT, [[p + 3, a + 4.35, za - .25], [q - 3, c + 4.35, zc2 - .25], [q - 3, c + 4.35, zc2 + .25], [p + 3, a + 4.35, za + .25]], [0, -1, 0], '#e8e6da');
    }
    const E = X.length - 1, lerp = u => { const t = min(E - 1e-6, u * E), i = floor(t), k = t - i; return [X[i] + (X[i + 1] - X[i]) * k, y[i] + (y[i + 1] - y[i]) * k]; };
    sheet(b, (u, v) => { const [x, h] = lerp(u), w = v * 2 - 1; return [x, h + 4.8 + .75 * w * w, zc + tilt * x + w * (hw + .2)]; }, 20, 4, white, { thick: .22, underHex: '#b9c1c4' });
    // Lift and stair shaft from the concourse under the tracks.
    for (const x of [-30, 24]) { const i = X.findIndex(v => v > x), z = zc + tilt * x; box(b, x - 5, x + 5, -4, y[i] + .02, z - 1.6, z + 1.6, '#aeb0ab', { top: false }); }
  }
  await finishSite(b, { group, id: 'station-ktx-osong', name: '오송역 KTX 역사', en: 'Osong KTX Station', gu, enGu, lat, lon, ry, near: 2200,
    footprint: [[-55.5, 103], [7.8, 101.2], [7.8, 89], [57.5, 88], [41, 55.2], [227.5, 55.2], [220.7, -58.7], [49.6, -52], [14.7, -76.8], [14.7, -91.5], [-62.2, -92.3], [-60.2, -77.4], [-40.7, -50.1], [-212.9, -49.4], [-207.7, 57.5]],
    coll: [[-54, 22, 56.5, 86.5, 17], [40, 56, 56.5, 86.5, 17], [-54, 6.5, 86.5, 98, 7.4], [-39, -13, -76, -55, 17], [6, 32, -76, -55, 17]],
    notes: 'Junction of the Gyeongbu and Honam high-speed lines and the Chungbuk line. No published description of the building was found. Outline and heading from the mapped station, whose 57,281 m2 include the platforms. Island platforms, canopies and shafts keep to the gaps between the ten mapped tracks, so trains pass freely. The rail layer draws the viaduct at an estimated 7 m. Hall forms, vaulted roofs, heights, platform length, colours, signs and which side is the main front are estimates. No imagery or operator marks.' });
};

// A stone face made of separate blocks. at(u, y) gives the point, bot(u) and top(u) cut the courses.
function masonry(b, u0, u1, y0, y1, at, n, { bot = () => -1e9, top = () => 1e9, w = .95, h = .55, hexes = ['#9b948a', '#8b857c', '#a59f94', '#928c80', '#7f7a72'], fine } = {}) {
  const us = [u0]; while (us.at(-1) < u1 - .01) { const u = us.at(-1); us.push(min(u1, u + (fine?.(u) ? .3 : w))); }
  for (let y = y0; y < y1 - .01; y += h) for (let i = 0; i + 1 < us.length; i++) {
    const a = us[i], c = us[i + 1], lo = u => max(y, bot(u)), hi = u => max(lo(u), min(y + h, y1, top(u)));
    if (hi(a) - lo(a) < .02 && hi(c) - lo(c) < .02) continue;
    facing(b, WALL, [at(a, lo(a)), at(c, lo(c)), at(c, hi(c)), at(a, hi(a))], n, hexes[floor(b.rng() * hexes.length)]);
  }
}

// Gongnammun, the south gate of Sangdangsanseong: an arched gateway in a high stone base under a three bay pavilion, with the wall climbing away on both sides.
sites['fort-cheongju-sangdang'] = async () => {
  const b = builder(27, { emissive: [.72, .56, .28] }), lat = 36.66002, lon = 127.54207, ry = -.7, W = 9, D = 4, T = 6, r = 1.9, spring = 1.9;
  const arch = u => (abs(u) < r ? spring + sqrt(max(0, r * r - u * u)) : -1e9), near = u => abs(u) < r + .7;
  for (const s of [1, -1]) masonry(b, -W, W, -4, T, (u, y) => [u, y, s * D], [0, 0, s], { bot: u => (abs(u) < r - .001 ? arch(u) : -4), fine: near });
  for (const s of [1, -1]) masonry(b, -D, D, -4, T, (u, y) => [s * W, y, u], [s, 0, 0]);
  // Passage: side walls, barrel vault, voussoirs, floor, plank leaves standing open.
  for (const s of [1, -1]) masonry(b, -D, D, -1, spring, (u, y) => [s * r, y, u], [-s, 0, 0], { h: .6 });
  for (let i = 0; i < 12; i++) { const p = a => [r * cos(a), spring + r * sin(a)], [x, y] = p(i * PI / 12), [X, Y] = p((i + 1) * PI / 12), m = p((i + .5) * PI / 12);
    facing(b, WALL, [[x, y, -D], [X, Y, -D], [X, Y, D], [x, y, D]], [-m[0], spring - m[1], 0], i % 2 ? '#8b857c' : '#989186');
    for (const s of [1, -1]) { const k = 1.3, q = (a, f) => [r * f * cos(a), spring + r * f * sin(a), s * (D + .07)]; facing(b, WALL, [q(i * PI / 12 + .02, 1), q((i + 1) * PI / 12 - .02, 1), q((i + 1) * PI / 12 - .02, k), q(i * PI / 12 + .02, k)], [0, 0, s], i % 2 ? '#b3aca0' : '#a59e92'); } }
  flat(b, rect(-r, r, -D, D), .06, '#8f897d');
  for (const s of [1, -1]) { box(b, s > 0 ? r - .16 : -r, s > 0 ? r : -r + .16, .1, 3.4, .4, 2.2, '#5a3a2a'); for (const y of [.8, 1.7, 2.6]) box(b, s > 0 ? r - .2 : -r - .0, s > 0 ? r : -r + .2, y, y + .14, .4, 2.2, '#2f2c2a'); }
  flat(b, rect(-W, W, -D, D), T, '#a39c8f');
  // Low parapet with a small tiled coping round the pavilion.
  for (const [x0, z0, x1, z1] of [[-W + .3, D - .3, W - .3, D - .3], [-W + .3, -D + .3, W - .3, -D + .3]]) addStoneWall(b, { x0, z0, x1, z1, y: T, height: 1.05, thick: .45, style: 'hanok' });
  // Pavilion of three bays by two: red columns, open below, painted brackets, half-hipped tiled roof.
  const X = [-4.5, -1.6, 1.6, 4.5], Z = [-2.3, 0, 2.3], fy = T + .35;
  box(b, -5.2, 5.2, T, fy, -2.95, 2.95, '#aaa397');
  for (const x of X) for (const z of Z) if (z || abs(x) > 2) { lathe(b, x, z, [[.27, fy], [.27, fy + .25]], '#b5aea2', { sides: 8 }); lathe(b, x, z, [[.19, fy + .25], [.17, fy + 2.9]], '#7f3427', { sides: 8 }); }
  for (const z of [-2.3, 2.3]) for (let i = 0; i < 3; i++) { for (const y of [.45, .95]) box(b, X[i], X[i + 1], fy + y, fy + y + .1, z - .05, z + .05, '#7f3427'); for (let x = X[i] + .5; x < X[i + 1] - .2; x += .5) box(b, x - .03, x + .03, fy + .45, fy + 1, z - .03, z + .03, '#7f3427', { top: false }); }
  for (const x of [-4.5, 4.5]) for (const y of [.45, .95]) box(b, x - .05, x + .05, fy + y, fy + y + .1, -2.3, 2.3, '#7f3427');
  addDancheongBand(b, { halfX: 4.6, halfZ: 2.4, y0: fy + 2.8, height: .8, dapoCountX: 7, dapoCountZ: 4 });
  addPaljakRoof(b, { eaveX: 6.7, eaveZ: 4.4, ridgeX: 3.7, eaveH: fy + 3.65, ridgeH: fy + 6.1, topH: fy + 6.45, eaveLift: .6, xSegs: 6, zSegs: 3 });
  { const y = fy + 2.75, z = 2.75; box(b, -1.25, 1.25, y, y + .85, z, z + .12, '#23282a'); letters(b, '공남문', { y: y + .16, z: z + .13, h: .54, hex: '#e6e0cf', depth: .03 }); }
  // Curtain walls that follow the ridge, stepped back from the gate, with an earth walk behind.
  const coll = [[-W, -r, -D, D, T], [r, W, -D, D, T]], ends = [[-1, 24], [1, 38]];
  for (const [s, len] of ends) {
    const n = round((len - W) / 3), U = Array.from({ length: n + 1 }, (_, i) => W + (len - W) * i / n), bend = u => .5 - ((u - W) / 34) ** 2 * 3;
    const g = ground(lat, lon, ry, U.map(u => [s * u, bend(u) + 1]), false), top = u => { const t = min(n - 1e-6, (u - W) / (len - W) * n), i = floor(t), k = t - i; return max(3.7, g[i] * (1 - k) + g[i + 1] * k + 4) + .9 * max(0, 1 - (u - W) / 5); };
    masonry(b, W, len, -5, 9, (u, y) => [s * u, y, bend(u) + 2 - max(0, y) * .06], [0, 0, 1], { top, w: 1.1, h: .6 });
    for (let i = 0; i < n; i++) { const p = U[i], q = U[i + 1], y = top(p), Y = top(q), z = bend(p), Zq = bend(q);
      facing(b, WALL, [[s * p, y, z + 1.75], [s * q, Y, Zq + 1.75], [s * q, Y, Zq - 1.2], [s * p, y, z - 1.2]], [0, 1, 0], '#8f8b78');
      facing(b, WALL, [[s * p, y, z - 1.2], [s * q, Y, Zq - 1.2], [s * q, -5, Zq - 7], [s * p, -5, z - 7]], [0, .6, -1], '#6f7a4c');
      coll.push([min(s * p, s * q), max(s * p, s * q), min(z, Zq) - 1.2, max(z, Zq) + 1.9, round(max(y, Y) * 10) / 10]); }
    masonry(b, -1.2, 2, -5, 9, (u, y) => [s * len, y, bend(len) + u], [s, 0, 0], { top: () => top(len) });
    facing(b, WALL, [[s * len, top(len), bend(len) - 1.2], [s * len, -5, bend(len) - 7], [s * len, -5, bend(len) - 1.2]].concat([[s * len, top(len), bend(len) - 1.2]]), [s, 0, 0], '#6f7a4c');
  }
  // Paved ramp up to the gate.
  { const y = ground(lat, lon, ry, [[0, 14]], false)[0]; facing(b, WALL, [[-2.6, .06, D], [2.6, .06, D], [3, y + .08, 14], [-3, y + .08, 14]], [0, 1, 0], '#a09a8d'); }
  await finishSite(b, { group, id: 'fort-cheongju-sangdang', name: '청주 상당산성', en: 'Cheongju Sangdangsanseong Mountain Fortress', gu, enGu, lat, lon, ry, town: false, near: 1700, night: 1.1,
    footprint: [[-24, 3], [-9, 5], [-3, 14], [3, 14], [9, 5], [38, 3], [38, -7], [9, -6], [-9, -6], [-24, -7]], coll,
    notes: 'Gongnammun, the south and main gate of the fortress: a round arch, unlike the square east and west gates, with a gate pavilion; walls 3 to 4 m high on a circuit of about 4.2 km (https://historylibrary.net/entry/Gongnammun-the-South-Gate-to-Sangdansanseong-Fortress-Cheongju). The map has no outline of the gate. It is placed on the saddle of the ridge beside the road and turned to the open valley, both read from the elevation data, so position and heading are estimates, as are the size of base and arch, the three by two bay pavilion, its paintwork and the length of wall shown. No imagery.' });
};

// Cheongju Hyanggyo: teaching hall in front, shrine hall on the terrace behind.
sites['hyanggyo-cheongju'] = async () => {
  const b = builder(28, { emissive: [.72, .56, .28] }), lat = 36.641655, lon = 127.49631, ry = -.67, red = '#7a3526', plaster = '#d9d2c3', wood = '#6b4632';
  const g = (x, z) => ground(lat, lon, ry, [[x, z]], false)[0], coll = [];
  // Timber hall; along true runs the ridge in z. front 'open' leaves the middle bays as a floor without doors.
  const hall = ({ cx, cz, w, d, bays, y, pod, col, over, rise, along, hip, open = 0, paint }) => {
    const P = (u, v) => (along ? [cx + v, cz + u] : [cx + u, cz + v]), bx = (u0, u1, y0, y1, v0, v1, hex, o) => { const p = P(u0, v0), q = P(u1, v1); box(b, min(p[0], q[0]), max(p[0], q[0]), y0, y1, min(p[1], q[1]), max(p[1], q[1]), hex, o); };
    const [hx, hz] = along ? [d / 2 + 1, w / 2 + 1] : [w / 2 + 1, d / 2 + 1], f = y + pod;
    addStonePodium(b, { cx, cz, halfX: hx, halfZ: hz, y0: y, height: pod, skirtDepth: 6, stairs: along ? [] : [{ side: 'S', offset: 0, width: 2.4, steps: max(3, round(pod / .2)), run: max(1, pod * 1.5) }] });
    const U = Array.from({ length: bays + 1 }, (_, i) => -w / 2 + w * i / bays), mid = (bays - open) / 2;
    for (const u of U) for (const v of [-d / 2, d / 2]) { const p = P(u, v); lathe(b, ...p, [[.3, f], [.24, f + .22]], '#aea79b', { sides: 8 }); lathe(b, ...p, [[.2, f + .22], [.17, f + col]], paint ? red : wood, { sides: 8 }); }
    const k = .12, iv = d / 2 - (paint ? 1.5 : .1);
    bx(-w / 2 + k, w / 2 - k, f, f + col, -d / 2 + .1, iv, plaster, { top: false });
    for (let i = 0; i < bays; i++) { const u0 = U[i] + .25, u1 = U[i + 1] - .25, isOpen = open && i >= mid && i < mid + open, V = iv + .01;
      bx(u0, u1, f + col - .5, f + col - .3, V, V + .08, paint ? '#3f6b5a' : wood);
      if (isOpen) { bx(u0, u1, f + .3, f + col - .6, V, V + .03, '#3a2f28'); bx(u0 - .2, u1 + .2, f + .15, f + .35, V, V + .9, '#8d6844'); continue; }
      for (let j = 0; j < 4; j++) { const a = u0 + (u1 - u0) * j / 4, c = a + (u1 - u0) / 4 - .06; bx(a, c, f + .35, f + col - .65, V, V + .05, paint ? '#4b6b5b' : '#c9b48c', { bucket: paint ? WALL : b.rng() < .4 ? LIT : WALL }); if (!paint) for (const t of [.33, .66]) bx(a, c, f + .35 + (col - 1) * t, f + .41 + (col - 1) * t, V + .05, V + .08, wood); bx(c, c + .06, f + .3, f + col - .6, V, V + .09, paint ? red : wood); } }
    // Timber frame on the plaster at the back and the ends.
    for (const u of U) bx(u - .09, u + .09, f, f + col, -d / 2 + .02, -d / 2 + .1, paint ? red : wood, { top: false });
    for (const s of [-1, 1]) for (const v of [-d / 6, d / 6]) bx(s * (w / 2 - k) - .06, s * (w / 2 - k) + .06, f, f + col, v - .09, v + .09, paint ? red : wood, { top: false });
    const e = f + col, [ax, az] = along ? [d / 2, w / 2] : [w / 2, d / 2];
    if (paint) addDancheongBand(b, { cx, cz, halfX: ax, halfZ: az, y0: e, height: .7, dapoCountX: bays, dapoCountZ: 3 }); else bx(-w / 2 - .1, w / 2 + .1, e, e + .35, -d / 2 - .1, d / 2 + .1, wood);
    const eh = e + (paint ? .75 : .35);
    if (hip) addPaljakRoof(b, { cx, cz, eaveX: w / 2 + over, eaveZ: d / 2 + over, ridgeX: w / 2 - .6, eaveH: eh, ridgeH: eh + rise, topH: eh + rise + .4, eaveLift: .5, xSegs: 6, zSegs: 3 });
    else addMatbaeRoof(b, { cx, cz, ridgeHalf: w / 2 + 1.1, slopeHalf: d / 2 + over, eaveH: eh, ridgeH: eh + rise, topH: eh + rise + .4, axis: along ? 'z' : 'x', rSegs: 6 });
    coll.push([cx - hx, cx + hx, cz - hz, cz + hz, round((eh + rise) * 10) / 10]);
    return f;
  };
  // Myeongnyundang (15.5 m), the side hall, Daeseongjeon on the upper terrace.
  hall({ cx: -9, cz: 27, w: 15.5, d: 7.5, bays: 5, y: g(-9, 31), pod: 1.7, col: 3, over: 1.9, rise: 2.9, hip: true, open: 3 });
  letters(b, '명륜당', { x: -9, y: g(-9, 31) + 4.15, z: 31, h: .5, hex: '#e8e2d2', depth: .04 });
  hall({ cx: -4, cz: 11.5, w: 11.5, d: 5, bays: 4, y: g(-4, 11.5) - .4, pod: .9, col: 2.5, over: 1.3, rise: 2, along: true });
  const y1 = g(9, -28) + .9;
  hall({ cx: 9, cz: -28, w: 15, d: 9.2, bays: 5, y: y1, pod: 1.5, col: 3.4, over: 1.9, rise: 3.5, paint: true });
  letters(b, '대성전', { x: 9, y: y1 + 5, z: -22.95, h: .5, hex: '#e8e2d2', depth: .04 });
  // Upper terrace: retaining wall, long stair and the inner three-door gate, tiled walls round the shrine.
  const low = g(9, -9), zt = -13;
  box(b, -5, 21, low - 6, y1, -38, zt, '#a09a8e', { roofHex: '#b7ae9c' }); masonry(b, -5, 21, low - 2, y1, (u, y) => [u, y, zt + .05], [0, 0, 1], { w: 1.1, h: .5 }); masonry(b, -38, zt, low - 2, y1, (u, y) => [-5.05, y, u], [-1, 0, 0], { w: 1.2, h: .55 });
  stairs(b, 6.4, 11.6, zt, low - .3, y1, '#aaa396', { n: max(5, round((y1 - low + .3) / .19)), tread: .34 });
  const gate = (cx, cz, y, w, h) => {
    for (const u of [-w / 2, -w / 6, w / 6, w / 2]) for (const v of [-.9, .9]) box(b, cx + u - .14, cx + u + .14, y - 3, y + h, cz + v - .14, cz + v + .14, red, { top: false });
    for (const s of [-1, 0, 1]) { const x = cx + s * w / 3, k = w / 6 - .16; if (s) box(b, x - k, x + k, y + .2, y + h - .35, cz - .06, cz + .06, '#70402e'); else for (const t of [-1, 1]) box(b, x + t * k - .06, x + t * k + .06, y + .2, y + h - .35, cz - 1, cz, '#70402e'); }
    box(b, cx - w / 2 - .2, cx + w / 2 + .2, y + h - .3, y + h, cz - 1.05, cz + 1.05, '#3f6b5a');
    addMatbaeRoof(b, { cx, cz, ridgeHalf: w / 2 + .9, slopeHalf: 2.1, eaveH: y + h, ridgeH: y + h + 1.35, topH: y + h + 1.6, rSegs: 5 });
    coll.push([cx - w / 2 - .2, cx - w / 6, cz - .9, cz + .9, y + h], [cx + w / 6, cx + w / 2 + .2, cz - .9, cz + .9, y + h]);
  };
  gate(9, zt - 1.6, y1, 7.2, 2.7);
  for (const w of [[-4.7, zt - .4, 5, zt - .4], [13, zt - .4, 20.7, zt - .4], [-4.7, zt - .4, -4.7, -37.7], [20.7, zt - .4, 20.7, -37.7], [-4.7, -37.7, 20.7, -37.7]]) addStoneWall(b, { x0: w[0], z0: w[1], x1: w[2], z1: w[3], y: y1, height: 1.7, thick: .5, style: 'hanok', skirtDepth: 5 });
  coll.push([-5, 21, -38, zt, y1]);
  // Outer gate below the teaching hall with walls to both sides.
  const yo = g(-9, 45); gate(-9, 45, yo, 7.6, 3); box(b, -14, -4, yo - 5, yo + .1, 43, 47, '#a8a194'); stairs(b, -11, -7, 47, yo - 1, yo + .1, '#aaa396');
  for (const [x0, x1] of [[-20, -13], [-5, 3]]) { const y = min(g(x0, 45), g(x1, 45)); addStoneWall(b, { x0, z0: 45, x1, z1: 45, y, height: 1.7 + max(0, yo - y), thick: .5, style: 'hanok', skirtDepth: 5 }); coll.push([x0, x1, 44.7, 45.3, y + 2]); }
  addHongsalmun(b, { x: -9, z: 56, y: g(-9, 56), width: 4.2, height: 5.6 });
  await finishSite(b, { group, id: 'hyanggyo-cheongju', name: '청주향교', en: 'Cheongju Hyanggyo Confucian School', gu, enGu, lat, lon, ry, town: false, near: 1400, night: 1.1,
    footprint: [[-21, 58], [3.5, 58], [4, 21], [4, -11], [21.5, -12], [21.5, -38.5], [-5.5, -38.5], [-5.5, -11], [-8.6, 3], [-9.6, 19.9], [-21, 19.4]], coll,
    notes: 'Teaching hall Myeongnyundang in front and shrine hall Daeseongjeon behind, with side halls (https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%B2%AD%EC%A3%BC%ED%96%A5%EA%B5%90, https://encykorea.aks.ac.kr/Article/E0056766). Placed on three mapped outlines on the slope at the end of Daeseong-ro 122beon-gil whose sizes and order fit that plan; that they are the school is inferred, not confirmed. Bay counts, roof forms, heights, terrace, gates, walls, red gate and colours are estimates. The second side hall of the shrine burned in the Korean War. No imagery.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
