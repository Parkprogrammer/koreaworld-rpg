// The gate of Chungnam National University, the tropical glasshouse, the dam and three toll gates in and around Daejeon.
// Positions, headings and outlines were compared with satellite imagery, see the note of each place.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-more.mjs [id ...]
import { createHeritageBuilder, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, outward, inset, dome, flat, prism, parapet, wallFrame, pane, rib, windows, tube, sheet, lathe, letters, ellipse, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, round, hypot } = Math;
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.8, .74, .58], waterOpts: { rough: .14, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
const front = (x0, x1, z) => wallFrame([x1, z], [x0, z]), back = (x0, x1, z) => wallFrame([x0, z], [x1, z]);

// ---- toll gates -----------------------------------------------------------------------------------------------------
// Ground between samples at three x and z = -13, 0, 13.
const slope = (G, X) => (x, z) => { const u = max(0, min(1.999, x / X + 1)), v = max(-.2, min(2.2, z / 13 + 1)), i = Math.floor(u), j = min(1, max(0, Math.floor(v))), t = u - i, w = v - j, g = (a, c) => G[a * 3 + c]; return (g(i, j) * (1 - w) + g(i, j + 1) * w) * (1 - t) + (g(i + 1, j) * (1 - w) + g(i + 1, j + 1) * w) * t; };
const grid = X => [-X, 0, X].flatMap(x => [-13, 0, 13].map(z => [x, z]));
// One island between two lanes: kerb with striped noses, booth, barrier arm, bollards. Lanes stay free on both sides.
const island = (b, x, { w = 1.5, z0 = -13, z1 = 13, booth = true, arm = 1, at = () => 0 } = {}) => {
  const h = w / 2, Yt = z => at(x, z) + .22, n = 4, kerb = '#b9b6ac';
  for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, c = z0 + (z1 - z0) * (k + 1) / n, ya = Yt(a), yc = Yt(c); // follows the ground
    b.pushQuad(WALL, [x - h, yc, c], [x + h, yc, c], [x + h, ya, a], [x - h, ya, a], kerb);
    b.pushQuad(WALL, [x - h, -4, a], [x - h, -4, c], [x - h, yc, c], [x - h, ya, a], kerb); b.pushQuad(WALL, [x + h, -4, c], [x + h, -4, a], [x + h, ya, a], [x + h, yc, c], kerb); }
  pane(b, front(x - h, x + h, z1), 0, w, -4, Yt(z1), 0, kerb); pane(b, back(x - h, x + h, z0), 0, w, -4, Yt(z0), 0, kerb);
  for (const [z, s] of [[z0, -1], [z1, 1]]) { // crash cushion with yellow and black chevrons
    const f = s > 0 ? front(x - h, x + h, z + .02) : back(x - h, x + h, z - .02), top = min(Yt(z), Yt(z - s * 1.6));
    box(b, x - h * .8, x + h * .8, top, top + .95, min(z, z - s * 1.6), max(z, z - s * 1.6), '#d9b32e');
    for (let k = 0; k < 3; k++) pane(b, f, w * .1 + k * w * .28, w * .1 + k * w * .28 + w * .14, top, top + .95, .02, '#2c2d2e');
  }
  if (booth) {
    const c = h * .82, y = Yt(0);
    box(b, x - c, x + c, y, y + 1, -1.6, 1.6, '#d5d7d6'); box(b, x - c, x + c, y + 1, y + 2.25, -1.6, 1.6, '#51646e', { bucket: GLASS, top: false });
    for (const s of [-1, 1]) for (const z of [-1.55, 0, 1.55]) box(b, x + s * c - .05, x + s * c + .05, y + 1, y + 2.25, z - .05, z + .05, '#c3c7c7');
    box(b, x - c - .12, x + c + .12, y + 2.25, y + 2.5, -1.8, 1.8, '#e2e3e0', { bottom: true });
    pane(b, wallFrame([x + arm * (c + .01), arm > 0 ? -1.2 : 1.2], [x + arm * (c + .01), arm > 0 ? 1.2 : -1.2]), 0, 2.4, y + 1.1, y + 2.15, .02, '#d8d2b8', LIT);
  }
  // Raised barrier on a yellow post.
  const top = Yt(4.4) - .05;
  box(b, x - .16, x + .16, top, top + 1.05, 4.2, 4.6, '#d7a92b'); tube(b, [[x, top + .95, 4.4], [x + arm * .5, top + 3.2, 4.4]], .05, '#e8e4da', { sides: 4 });
};
// Lane signal: a dark box under the fascia with a green arrow or red cross in light.
const signal = (b, x, y, z, s, open) => {
  const f = s > 0 ? front(x - .55, x + .55, z) : back(x - .55, x + .55, z), c = open ? '#58c27a' : '#d8574a';
  box(b, x - .55, x + .55, y, y + 1.05, min(z, z - s * .25), max(z, z - s * .25), '#25282a', { bottom: true });
  if (open) { pane(b, f, .47, .63, y + .3, y + .9, .03, c, LIT); const p = (u, v) => f.at(u, y + v, .03); b.pushTri(LIT, p(.8, .42), p(.3, .42), p(.55, .12), c); }
  else for (const k of [1, -1]) { const p = (u, v) => f.at(.55 + k * u, y + .52 + v, .03), q = [p(.33, .25), p(.25, .33), p(-.33, -.25), p(-.25, -.33)]; b.pushQuad(LIT, ...(k > 0 ? [q[0], q[3], q[2], q[1]] : q), c); }
};
const column = (b, x, z, y, r, hex) => lathe(b, x, z, [[r * 1.25, -4], [r * 1.25, .55], [r, .6], [r, y]], ['#8f8f8b', '#8f8f8b', hex], { sides: 8 });

// Daejeon: a long flat canopy of grey sheet over fourteen lanes, low upstand all round, plant on the roof.
sites['toll-daejeon-ic'] = async () => {
  const b = builder(301), lat = 36.361081, lon = 127.448868, ry = -.6627, X = 38, Z = 6.2, Y = 6.1, T = 7.7;
  const at = slope(ground(lat, lon, ry, grid(32), true), 32);
  const roof = '#9d9c95', seam = '#83827c', pale = '#d9dad5', dark = '#4a4c4d', blue = '#2f5f93';
  box(b, -X, X, Y, T, -Z, Z, pale, { bottom: true, top: false }); flat(b, rect(-X, X, -Z, Z), T - .25, roof); parapet(b, rect(-X, X, -Z, Z), T - .25, .3, '#c9cac5', { t: .35 });
  for (const s of [-1, 1]) { const f = s > 0 ? front(-X, X, Z) : back(-X, X, -Z); // fascia: panel joints, dark shadow line, blue band
    pane(b, f, 0, 2 * X, Y, Y + .22, .03, dark); pane(b, f, 0, 2 * X, Y + .22, Y + .42, .03, blue); for (let u = 4; u < 2 * X; u += 4) pane(b, f, u - .03, u + .03, Y + .42, T, .03, '#b4b6b2'); }
  // Roof seen from above: long gutters, seams, the dark plant deck in the middle with a white tank.
  for (const z of [-4.2, 0, 3.9]) box(b, -X + .6, X - .6, T - .25, T - .1, z - .12, z + .12, seam);
  box(b, -9.5, 10, T - .25, T + .35, -.9, .9, '#5d5f5e'); for (let i = 0; i < 5; i++) box(b, -8.5 + i * 3.6, -6.4 + i * 3.6, T + .35, T + 1.05, -.7, .7, i % 2 ? '#8a8c8a' : '#a9aba8');
  box(b, 12.4, 16.6, T - .25, T + .1, -4.4, 4.2, '#6b6b66'); lathe(b, 14.4, -.4, [[1.15, T], [1.15, T + 1.2], [.02, T + 1.5]], '#e3e4e0', { sides: 10 });
  // Underside lights and beams.
  for (let i = 0; i < 14; i++) { const x = -33.8 + i * 5.2; for (const z of [-3, 3]) pane2(b, x - .7, x + .7, z - .16, z + .16, Y - .02, '#f1ecd8'); }
  const I = [-30.2, -25.4, -20.7, -15.7, -10.6, -5.1, 4.9, 9.9, 26.9, 32.9];
  I.forEach((x, k) => { island(b, x, { at, arm: x < 0 ? 1 : -1, w: 1.4, z0: -14, z1: 14 }); for (const z of [-4.6, 4.6]) if (k % 2 === 0 || k > 5) box(b, x - .22, x + .22, -4, Y, z - .22, z + .22, '#c2c4c1'); });
  // Four lanes end at each lane signal; the two mapped carriageways are the open express lanes.
  [-33, -27.8, -23, -18.2, -13.1, -7.9, -.7, 7.4, 13, 18.2, 23.2, 29.9, 35.5].forEach((x, k) => { signal(b, x, Y - .75, Z + .3, 1, k > 5); signal(b, x, Y - .75, -Z - .3, -1, k <= 6); });
  for (const s of [-1, 1]) { const z = s * (Z + .1), o = { x: s * 10, y: T + .1, z, h: 2.1, dir: [s, 0], bucket: LIT, hex: '#e9ecef', weight: .13, depth: .22 }; letters(b, '대전', o); for (const x of [-1.6, -.6, .6, 1.7].map(v => v + s * 10)) box(b, x - .05, x + .05, T - .2, T + 1.6, z - s * .5 - .05, z - s * .5 + .05, dark); }
  await finishSite(b, { id: 'toll-daejeon-ic', name: '대전영업소', en: 'Daejeon Toll Gate', gu: '대전 대덕구', enGu: 'Daedeok-gu, Daejeon', lat, lon, ry, maxTris: 6000,
    footprint: rect(-X, X, -15, 15), coll: I.map(x => [x - .6, x + .6, -1.7, 1.7, 2.6]),
    notes: 'Main toll gate of the Daejeon interchange of the Gyeongbu Expressway. Position and outline compared with satellite imagery: moved about 465 m onto the mapped 76 x 11.5 m canopy that spans the toll lanes; heading, roof size, the grey flat roof with long gutters, a dark plant strip and one white tank, and the spacing of most islands follow the imagery. In 2021 the city planned a new canopy with mountain silhouettes (https://www.newspim.com/news/view/20210820000129); in August 2026 the gate was still described as a plain traffic facility (https://www.newsfreezone.co.kr/news/articleView.html?idxno=705096), so the plain canopy is modelled. Three islands are left out or moved where the mapped carriageways of the game pass. Heights, fascia and column design, colours below the roof, lettering, booths, barriers and signals are estimates. No photo was found. No logos.' });
};
// Horizontal pane facing down.
function pane2(b, x0, x1, z0, z1, y, hex) { flat(b, rect(x0, x1, z0, z1), y, hex, { bucket: LIT, up: false }); }

// Cheongju: a short pale slab, lower dark ribbed roofs beside it and over the closed middle lanes.
sites['toll-cheongju-ic'] = async () => {
  const b = builder(302), lat = 36.624823, lon = 127.379974, ry = -1.1324, Y = 6, T = 7.4, X0 = -13.4, X1 = 17.5, Z0 = -5.9, Z1 = 6.9;
  const at = slope(ground(lat, lon, ry, grid(16), false), 16);
  const roof = '#c9c4b6', dark = '#3f4a52', rib2 = '#5c6a73', pale = '#dcdad2';
  box(b, X0, X1, Y, T, Z0, Z1, pale, { bottom: true, top: false }); flat(b, rect(X0, X1, Z0, Z1), T - .2, roof); parapet(b, rect(X0, X1, Z0, Z1), T - .2, .25, '#d3cfc3', { t: .3 });
  for (const s of [-1, 1]) { const f = s > 0 ? front(X0, X1, Z1) : back(X0, X1, Z0); pane(b, f, 0, f.L, Y, Y + .2, .03, dark); pane(b, f, 0, f.L, Y + .2, Y + .38, .03, '#4c7f5c'); for (let u = 3.86; u < f.L - 1; u += 3.86) pane(b, f, u - .03, u + .03, Y + .38, T, .03, '#b9b7ae'); }
  box(b, -4.7, 6.9, T - .2, T + .25, -.4, .3, '#8b887d'); for (const x of [-3.4, -.4, 2.6, 5.4]) box(b, x - 1, x + 1, T + .25, T + 1, -1.2, .1, '#d9d6cb'); box(b, 12, 16.4, T - .2, T - .1, 3.3, 4.2, '#8f8a7c'); box(b, 12, 16.6, T - .2, T - .1, -5, -3.2, '#a19b8b');
  // Lower roofs of dark ribbed sheet on slim posts.
  for (const [x0, x1, z0, z1, y] of [[-18.8, X0, Z0 + .3, Z1, 5.1], [-7.6, 4.2, Z1, 15.4, 5.3]]) {
    box(b, x0, x1, y, y + .22, z0, z1, '#56626a', { bottom: true, roofHex: dark }); const along = x1 - x0 < z1 - z0;
    for (let z = z0 + .6; z < z1; z += along ? 1.35 : 1.2) box(b, x0, x1, y + .22, y + .36, z - .08, z + .08, rib2);
  }
  for (const z of [Z0 + .8, .5, Z1 - .5]) box(b, -18.4, -18.1, -3, 5.1, z - .15, z + .15, '#a9adac'); for (const x of [-7.3, 3.6]) box(b, x - .15, x + .15, -3, 5.3, 14.7, 15, '#a9adac');
  const I = [[-11.3, 1.7], [-7.3, 1.5], [3.6, 1.6], [7.5, 1.4], [17.3, 1.3]];
  I.forEach(([x, w], k) => { island(b, x, { w, at, arm: k < 2 ? -1 : 1, booth: k !== 4 }); for (const z of [-4.4, 5]) box(b, x - .24, x + .24, -4, Y, z - .24, z + .24, '#bfc1bd'); });
  for (const x of [-9.3, -2.5, 5.6, 9.8, 13.6]) { signal(b, x, Y - .75, Z0 - .3, -1, x < 0); if (x > 4.5 || x < -8) signal(b, x, Y - .75, Z1 + .3, 1, x > 0); for (const z of [-2.5, 3.5]) pane2(b, x - .7, x + .7, z - .16, z + .16, Y - .02, '#f1ecd8'); }
  for (const s of [-1, 1]) { const z = s > 0 ? Z1 + .06 : Z0 - .06; letters(b, '청주', { x: 2 + s * 6, y: T + .1, z, h: 1.9, dir: [s, 0], bucket: LIT, hex: '#e9ecef', weight: .13, depth: .22 }); for (const x of [.6, 1.5, 2.5, 3.4].map(v => v + s * 6)) box(b, x - .05, x + .05, T - .2, T + 1.5, z - s * .5 - .05, z - s * .5 + .05, dark); }
  await finishSite(b, { id: 'toll-cheongju-ic', name: '청주영업소', en: 'Cheongju Toll Gate', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-19, -13], [18.2, -13], [18.2, 15.6], [-19, 15.6]], coll: I.map(([x, w]) => [x - w * .42, x + w * .42, -1.7, 1.7, 2.6]),
    notes: 'Toll gate of the Cheongju interchange of the Gyeongbu Expressway. Position and outline compared with satellite imagery: moved about 2.5 km south onto the mapped canopy across the toll lanes, then 5 m along it so that the roof meets both road edges as in the imagery. Heading, the 31 x 13 m pale flat roof with a plant row, the dark ribbed lower roofs on the north side and over the closed middle lanes follow the imagery. Islands are moved up to 4 m where the mapped carriageways of the game pass. Heights, fascia, columns, lettering, booths, barriers and signals are estimates. No photo was found. No logos.' });
};

// Gongju: a white vault between two white edge beams, cut by two dark gaps near the middle.
sites['toll-gongju-ic'] = async () => {
  const b = builder(303), lat = 36.48554, lon = 127.128478, ry = .2332, X0 = -32.4, X1 = 32.9, Y = 6.2;
  const at = slope(ground(lat, lon, ry, grid(30), false), 30);
  const white = '#e6e5df', grey = '#b7b8b4', dark = '#50575b', steel = '#c9cccb', R = 6.3, y = v => Y + 1.05 + 2.3 * sin(v * PI);
  const spans = [[X0 + .5, 2.2], [3.6, 7.8], [9.2, X1 - .4]];
  // Edge beams: rounded white box girders along both long sides, joined at the ends.
  for (const s of [-1, 1]) { const zc = s * 8.55, P = Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 2 * PI; return [zc + .85 * cos(a), Y + .75 + .8 * sin(a)]; });
    for (let i = 0; i < 10; i++) { const [p, q] = [P[i], P[i + 1]]; b.pushQuad(WALL, [X0, p[1], p[0]], [X1, p[1], p[0]], [X1, q[1], q[0]], [X0, q[1], q[0]], white); b.pushQuad(WALL, [X1, p[1], p[0]], [X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], white); }
    for (const x of [X0, X1]) { const f = x < 0 ? wallFrame([x, zc + .85], [x, zc - .85]) : wallFrame([x, zc - .85], [x, zc + .85]); const c = f.at(.85, Y + .75, .02); for (let i = 0; i < 10; i++) { const p = [x, P[i][1], P[i][0]], q = [x, P[i + 1][1], P[i + 1][0]]; b.pushTri(WALL, ...(x < 0 ? [c, p, q] : [c, q, p]), white); } } }
  // Gutter plates between beam and vault, soffit.
  for (const s of [-1, 1]) box(b, X0 + .1, X1 - .1, Y + .55, Y + .75, min(s * 6.1, s * 7.8), max(s * 6.1, s * 7.8), grey, { bottom: true });
  flat(b, rect(X0 + .2, X1 - .2, -6.2, 6.2), Y + .7, '#cfd1cd', { up: false }); flat(b, rect(2.2, 9.2, -6.2, 6.2), Y + .74, dark);
  for (const [x0, x1] of spans) {
    sheet(b, (u, v) => [x0 + (x1 - x0) * u, y(v), -R + 2 * R * v], 1, 12, white);
    for (const [x, s] of [[x0, -1], [x1, 1]]) for (let i = 0; i < 12; i++) { const v0 = i / 12, v1 = (i + 1) / 12, z = v => -R + 2 * R * v, q = [[x, Y + .7, z(v0)], [x, Y + .7, z(v1)], [x, y(v1), z(v1)], [x, y(v0), z(v0)]]; b.pushQuad(WALL, ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), s * x > 0 ? white : '#d5d6d1'); }
    const n = max(1, round((x1 - x0) / 5.4)); for (let k = 0; k <= n; k++) { const x = x0 + .12 + (x1 - x0 - .24) * k / n; for (let i = 0; i < 12; i++) { const v0 = i / 12, v1 = (i + 1) / 12; b.pushQuad(WALL, [x - .07, y(v1) + .04, -R + 2 * R * v1], [x + .07, y(v1) + .04, -R + 2 * R * v1], [x + .07, y(v0) + .04, -R + 2 * R * v0], [x - .07, y(v0) + .04, -R + 2 * R * v0], '#c4c6c2'); } }
  }
  const I = [[-23.6, 1.5], [-19.2, 1.5], [-15.6, 1.3], [-5.4, 1.5], [.3, 2], [11.2, 1.5], [14.9, 1.4], [25.1, 1.5], [29.6, 1.5]];
  I.forEach(([x, w], k) => { island(b, x, { w, at, arm: k < 4 ? -1 : 1, booth: k !== 4, z0: -14, z1: 14 });
    if (k !== 2 && k !== 6) for (const s of [-1, 1]) { column(b, x, s * 5.6, Y - .9, .26, steel); for (const d of [-1, 1]) tube(b, [[x, Y - 1.1, s * 5.6], [x + d * 1.7, Y + .6, s * 7.6]], .11, steel, { sides: 5 }); tube(b, [[x, Y - 1.1, s * 5.6], [x, Y + .7, s * 2.6]], .11, steel, { sides: 5 }); } });
  for (const x of [-28.7, -21.4, -17.4, -10.5, -2.5, 5.8, 13, 20, 27.3]) { signal(b, x, Y - 1, 8.9, 1, x > 2); signal(b, x, Y - 1, -8.9, -1, x < 2); for (const z of [-3, 3]) pane2(b, x - .7, x + .7, z - .16, z + .16, Y + .66, '#f1ecd8'); }
  for (const s of [-1, 1]) { letters(b, '공주', { x: s * 14, y: Y + 1.7, z: s * 8.6, h: 2, dir: [s, 0], bucket: LIT, hex: '#e4e9ec', weight: .13, depth: .22 }); for (const x of [-1.5, -.5, .5, 1.5].map(v => v + s * 14)) box(b, x - .05, x + .05, Y + 1.4, Y + 3.2, s * 8.3 - .05, s * 8.3 + .05, dark); }
  await finishSite(b, { id: 'toll-gongju-ic', name: '공주영업소', en: 'Gongju Toll Gate', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat, lon, ry, town: false,
    footprint: rect(X0 - .2, X1 + .2, -14.4, 14.4), coll: I.map(([x, w]) => [x - w * .42, x + w * .42, -1.7, 1.7, 2.6]),
    notes: 'Toll gate of the Gongju interchange of the Dangjin-Yeongdeok (Seosan-Yeongdeok) Expressway in Wolmi-dong, open since about 2008 (traffic table in https://ko.wikipedia.org/wiki/%EA%B3%B5%EC%A3%BC_%EB%82%98%EB%93%A4%EB%AA%A9). Position and outline compared with satellite imagery: moved about 2.5 km from a housing area onto the mapped 64 x 18.5 m canopy across the toll lanes. Heading, size, the white vaulted roof between two white edge beams and the two dark gaps near the middle follow the imagery. Islands are moved up to 4 m where the mapped carriageways of the game pass. Heights, the rise of the vault, columns, lettering, booths, barriers and signals are estimates. No photo was found. No logos.' });
};

// ---- Hanbat Arboretum: tropical glasshouse --------------------------------------------------------------------------
// Glass hall on a free outline: walls of panes between white mullions, a cambered glass roof in strips.
const span = (P, x) => { const z = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[0] - x) * (q[0] - x) <= 0 && p[0] !== q[0]) z.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }); return [min(...z), max(...z)]; };
// Even points along a closed smooth curve through the given points.
const smooth = (P, step) => {
  const n = P.length, D = []; for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) { const t = k / 12, [a, p, q, c] = [-1, 0, 1, 2].map(d => P[(i + d + n) % n]); D.push([0, 1].map(j => .5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - c[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + c[j]) * t ** 3))); }
  const L = D.map((p, i) => hypot(D[(i + 1) % D.length][0] - p[0], D[(i + 1) % D.length][1] - p[1])), T = L.reduce((a, v) => a + v), m = round(T / step), out = [];
  let i = 0, s = 0; for (let k = 0; k < m; k++) { const d = k * T / m; while (s + L[i] < d) s += L[i++]; const t = (d - s) / L[i], q = D[(i + 1) % D.length]; out.push([D[i][0] + (q[0] - D[i][0]) * t, D[i][1] + (q[1] - D[i][1]) * t]); }
  return out;
};
const glassHall = (b, P0, y0, H, rise, { bands = [2.7, 5.4], skip = () => false, stripes = 2.6, base = .8 } = {}) => {
  const P = outward(P0), xs = P.map(p => p[0]), x0 = min(...xs), x1 = max(...xs), white = '#d4d9da', tones = ['#5f7a80', '#6a868b', '#587277', '#688378'];
  prism(b, P, y0, base, '#a9a79e', { top: false });
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) return; const f = wallFrame(p, q), Y = [base, ...bands, H];
    for (let k = 0; k + 1 < Y.length; k++) pane(b, f, 0, f.L, Y[k], Y[k + 1], 0, k ? tones[(i * 5 + k * 3) % 3] : '#4f6b58', !k && b.rng() < .3 ? LIT : GLASS);
    rib(b, f, -.05, .05, base, H, 0, .12, white, { under: false, ends: false }); for (const y of bands) pane(b, f, 0, f.L, y - .05, y + .05, .05, white); rib(b, f, 0, f.L, H - .12, H + .16, 0, .2, white, { ends: false }); });
  const n = round((x1 - x0) / stripes), m = 6, X = i => x0 + .02 + (x1 - x0 - .04) * i / n, y = v => H + rise * (1 - (2 * v - 1) ** 2);
  for (let i = 0; i < n; i++) { const [a, c] = [span(P, X(i)), span(P, X(i + 1))], at = (e, x, v, d = 0) => [x, y(v) * 1 + d - (1 - min(1, (e[1] - e[0]) / 14)) * (y(v) - H), e[0] + (e[1] - e[0]) * v];
    for (let k = 0; k < m; k++) { const v0 = k / m, v1 = (k + 1) / m; b.pushQuad(GLASS, at(a, X(i), v1), at(c, X(i + 1), v1), at(c, X(i + 1), v0), at(a, X(i), v0), tones[(i * 2 + k) % 3]);
      if (i) b.pushQuad(WALL, at(a, X(i) - .06, v1, .05), at(a, X(i) + .06, v1, .05), at(a, X(i) + .06, v0, .05), at(a, X(i) - .06, v0, .05), white); }
    for (let k = 1; k < m; k++) { const v = k / m, w = .05 / max(1, a[1] - a[0]); b.pushQuad(WALL, at(a, X(i), v + w, .04), at(c, X(i + 1), v + w, .04), at(c, X(i + 1), v - w, .04), at(a, X(i), v - w, .04), white); } }
};
sites['arboretum-hanbat'] = async () => {
  const b = builder(304), lat = 36.36683, lon = 127.3910, ry = 0, S = 140 / 1100, px = (x, y, dx = 1.6, dz = 2.2) => [(x - 550) * S + dx, (y - 550) * S + dz];
  const pale = '#c9c1b0', white = '#dedcd4', roofD = '#4a4a4b', glass = '#5a7078', frame = '#d0d2cf';
  // Main hall: the high roof, and the lower crescent wrapped round its north west side.
  const A = smooth([[267, 700], [272, 630], [330, 582], [420, 566], [510, 556], [572, 580], [600, 640], [590, 705], [562, 775], [520, 822], [470, 846], [400, 843], [325, 818], [276, 780]].map(p => px(...p)), 2.9);
  const B = [[224, 684], [217, 640], [232, 594], [268, 557], [320, 536], [400, 534], [500, 546], [540, 560], [440, 580], [330, 600], [286, 640], [276, 690]].map(p => px(...p));
  glassHall(b, B, -4, 6.4, .5, { bands: [3.4], stripes: 3, skip: (x, z) => z > px(0, 585)[1] && x > px(262, 0)[0] });
  glassHall(b, A, -4, 11.6, 1.7, { bands: [3.4, 7.4], stripes: 2.8 });
  for (const [x0, y0, x1, y1] of [[376, 620, 360, 800], [482, 600, 462, 828]]) { const p = px(x0, y0), q = px(x1, y1), f = wallFrame(p, q); for (const d of [-.5, .5]) sheet(b, (u, v) => { const t = u * f.L, o = f.at(t, 0, d - .5 * (d > 0 ? v : -v) * 1 + 0); return [o[0], 13 + .55 * v - 1.1 * (2 * u - 1) ** 2, o[2]]; }, 4, 1, '#aab3b4', { thick: .04 }); }
  // Leaf shaped second glasshouse and the glazed passage behind it.
  const C = [[680, 438], [704, 454], [724, 476], [739, 502], [748, 532], [749, 560], [741, 590], [725, 616], [702, 634], [676, 648], [650, 636], [628, 616], [613, 590], [607, 562], [608, 532], [617, 502], [632, 474], [654, 452]].map(p => px(...p, 1.4, 1.8));
  glassHall(b, C, -4, 8.6, 1.3, { bands: [3.4, 6], stripes: 2.9 });
  { const p = px(676, 650), q = px(620, 768), f = wallFrame(p, q), c = [f.at(0, 0, -1.6), f.at(0, 0, 1.6), f.at(f.L, 0, 1.6), f.at(f.L, 0, -1.6)].map(v => [v[0], v[2]]); prism(b, c, -4, 3.4, glass, { bucket: GLASS, top: false }); prism(b, inset(c, .2), 3.4, 3.65, '#cfd8d8', { bottom: true });
    const Q = outward(c); Q.forEach((u, i) => { const w = wallFrame(u, Q[(i + 1) % 4]); for (let t = 0; t <= w.L + .01; t += w.L / max(1, round(w.L / 2.1))) rib(b, w, t - .05, t + .05, 0, 3.4, 0, .1, frame, { under: false }); }); }
  // North range: exhibition hall with a long white roof slab, planted court, dark roofed rooms, and the workshop to the east.
  const R = (x0, x1, y0, y1) => { const p = px(x0, y0, .8, 1), q = px(x1, y1, .8, 1); return [p[0], q[0], p[1], q[1]]; };
  const block = ([x0, x1, z0, z1], h, wall, roofHex, o = {}) => { box(b, x0, x1, -4, h, z0, z1, wall, { roofHex }); if (o.para !== false) parapet(b, rect(x0, x1, z0, z1), h, .4, o.edge || white, { t: .3 }); for (const [p, q] of o.win || []) windows(b, p, q, { y0: .1, floors: 1, fh: h - .2, bay: 2.2, style: 'ribbon', sill: .7, head: .7, glass, frame, lit: .4 }); };
  const N = R(172, 440, 226, 304), E = R(570, 770, 236, 420), M = R(287, 405, 314, 420), K = R(216, 285, 316, 412), W = R(166, 266, 692, 788);
  block(N, 5.2, pale, '#bdb6a6', { para: false, win: [[[N[1], N[3]], [N[0], N[3]]], [[N[0], N[2]], [N[1], N[2]]]] });
  { const O = R(158, 456, 216, 314), H = R(280, 396, 232, 300); prism(b, rect(...O), 5.2, 5.75, white, { bottom: true, top: false }); flat(b, rect(...O), 5.75, '#cfcdc4', { holes: [rect(...H)] }); flat(b, rect(...H), 5.5, '#4d6a45'); parapet(b, rect(...H), 5.5, .55, white, { t: .25 }); }
  block(M, 4.6, pale, roofD, { win: [[[M[1], M[3]], [M[0], M[3]]]] }); block(K, 4.1, pale, '#b9b1a1', { win: [[[K[1], K[3]], [K[0], K[3]]]] });
  block(E, 5, '#b7afa0', roofD, { win: [[[E[1], E[3]], [E[0], E[3]]], [[E[1], E[2]], [E[1], E[3]]], [[E[0], E[3]], [E[0], E[2]]]] });
  { const s = R(578, 698, 240, 312); for (let k = 0; k < 4; k++) { const z = s[2] + 1 + k * 2.1; b.pushQuad(GLASS, [s[0], 5.5, z + 1.7], [s[1], 5.5, z + 1.7], [s[1], 6.3, z], [s[0], 6.3, z], '#2c3947'); } }
  // Entrance pavilion on the walk and the long covered way with posts beside it.
  block(W, 4.6, pale, '#c3baa8', { win: [[[W[1], W[3]], [W[0], W[3]]]] });
  { const f = wallFrame([W[0], W[2]], [W[0], W[3]]); pane(b, f, 1.2, f.L - 1.2, .15, 3.1, .06, '#d2c79f', LIT); for (let u = 1.2; u <= f.L - 1.1; u += (f.L - 2.4) / 6) rib(b, f, u - .06, u + .06, .1, 3.2, 0, .16, frame); box(b, W[0] - 3.4, W[0], 3.5, 3.85, W[2] + .6, W[3] - .6, white, { bottom: true }); for (const z of [W[2] + 1.2, W[3] - 1.2]) box(b, W[0] - 3.1, W[0] - 2.8, -4, 3.5, z - .15, z + .15, white);
    letters(b, '열대식물원', { x: W[0] - 3.45, y: 3.95, z: (W[2] + W[3]) / 2, h: 1, dir: [0, 1], bucket: LIT, hex: '#e8ebe4', depth: .12 }); }
  { const V = R(172, 218, 316, 690); box(b, V[0], V[1], 3.6, 3.95, V[2], V[3], '#5a5a59', { bottom: true, roofHex: roofD }); for (let z = V[2] + .6; z < V[3]; z += 3.9) for (const x of [V[0] + .3, V[1] - .3]) box(b, x - .14, x + .14, -4, 3.6, z - .14, z + .14, '#8d7a62'); }
  const T = [[362, 948], [413, 950], [476, 945], [538, 930], [585, 904], [482, 470], [543, 470]].map(p => px(...p, 0, 0)), Y = ground(lat, lon, ry, T, false);
  T.slice(0, 5).forEach(([x, z], k) => { lathe(b, x, z, [[.16, Y[k] - .4], [.12, Y[k] + 1.6]], '#6d5a48', { sides: 5 }); lathe(b, x, z, [[.5, Y[k] + 1.2], [1.9, Y[k] + 2.3], [1.7, Y[k] + 3.9], [.05, Y[k] + 5]], ['#4d6b3a', '#5b7b44', '#688a4d'], { sides: 7 }); });
  const cc = P => { const o = []; for (let i = 0; i < P.length; i += 2) o.push(P[i]); return o; };
  await finishSite(b, { id: 'arboretum-hanbat', name: '대전 한밭수목원 열대식물원', en: 'Tropical Glasshouse, Hanbat Arboretum', gu: '대전 서구', enGu: 'Seo-gu, Daejeon', lat, lon, ry, town: false, maxTris: 6000,
    footprint: [[-52, -42.5], [30, -42.5], [30, 14], [18, 32], [8, 45], [-30, 45], [-52, 34]],
    coll: [{ h: 12, pts: cc(A) }, { h: 9, pts: cc(C) }, [...N, 5.7], [...M, 5], [...K, 4.5], [...E, 5.4], [...W, 5], { h: 6.4, pts: B }],
    notes: 'Tropical glasshouse of the Hanbat Arboretum. Position and outline compared with satellite imagery: moved about 380 m from the woods of the east garden onto the mapped 3,755 m2 complex. The rounded main glass hall with a lower crescent on its north west side, two ridge vents, the leaf shaped second hall, the glazed passage, the white roofed north range with a planted court, dark roofed rooms, the entrance pavilion and the covered way follow the imagery. Glass hall heights, roof camber, pane size, wall colours, windows, posts and lettering are estimates. No ground photo was found.' });
};

// ---- Daecheong Dam --------------------------------------------------------------------------------------------------
// Local x runs along the crest from the north abutment to the south, +z looks downstream. Heights are real elevations (EL, metres).
sites['dam-daecheong'] = async () => {
  let museum; const b = builder(305), lat = 36.476767, lon = 127.481218, ry = -1.2545;
  const [PX, PZ] = latLonToXZ(lat, lon), el = pts => groundAt(pts.map(p => { const [a, c] = toWorld(...p, ry); return [PX + a, PZ + c]; }), false), E0 = el([[0, 0]])[0], y = e => e - E0;
  const gx = -292, gz = -12, sx = 8, sz = 4, nx = 62, nz = 31, Q = el(Array.from({ length: nx * nz }, (_, k) => [gx + (k % nx) * sx, gz + Math.floor(k / nx) * sz]));
  const dem = (x, z) => { const u = max(0, min(nx - 1.001, (x - gx) / sx)), v = max(0, min(nz - 1.001, (z - gz) / sz)), i = Math.floor(u), j = Math.floor(v), t = u - i, w = v - j, g = (a, c) => Q[c * nx + a]; return (g(i, j) * (1 - t) + g(i + 1, j) * t) * (1 - w) + (g(i, j + 1) * (1 - t) + g(i + 1, j + 1) * t) * w; };
  const conc = '#a39a89', conc2 = '#91887a', stain = '#756c62', road = '#a89c8c', mint = '#b3c9c4', mint2 = '#8fa9a4', white = '#dcddd8', dark = '#3d4346', EL = 83, N = -268, S = 8;
  const quad = (p, q, r, s, hex, k = WALL) => b.pushQuad(k, p, q, r, s, hex);
  // Downstream face at 1 : 0.75. Where the terrain of the game is higher the concrete lies on it.
  const face = (x0, x1, z0, z1, top, paved = 99) => {
    const n = max(1, round((x1 - x0) / 8)), Z = [z0]; while (Z.at(-1) < z1 - .1) Z.push(min(z1, Z.at(-1) + 4));
    const h = (x, z) => y(max(top - (z - z0) / .75, dem(x, z) + .4));
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n;
      for (let j = 0; j + 1 < Z.length; j++) quad([a, h(a, Z[j + 1]), Z[j + 1]], [c, h(c, Z[j + 1]), Z[j + 1]], [c, h(c, Z[j]), Z[j]], [a, h(a, Z[j]), Z[j]], Z[j] >= paved ? '#a08a73' : j < 2 ? conc : ['#978e80', '#8f8678', '#9a9183', '#8c8375', '#958b7d'][(i * 3) % 5]);
      quad([a, h(a, z1) - 9, z1], [c, h(c, z1) - 9, z1], [c, h(c, z1), z1], [a, h(a, z1), z1], conc2); }
    for (const [x, s] of [[x0, -1], [x1, 1]]) for (let j = 0; j + 1 < Z.length; j++) { const [p, q] = s < 0 ? [Z[j], Z[j + 1]] : [Z[j + 1], Z[j]]; quad([x, h(x, p) - 12, p], [x, h(x, q) - 12, q], [x, h(x, q), q], [x, h(x, p), p], conc2); }
  };
  face(N, -222, 3.8, 14, EL - 1); face(-222, -153.9, 3.8, 32, EL - 1); face(-218, -153.9, 32, 58, 40, 30); face(-52, -26, 3.8, 34, EL - 1); face(-26, S, 3.8, 18, EL - 1);
  // Body under the crest road and the upstream face.
  box(b, N, S, y(52), y(EL - .9), -4, 4, conc, { top: false }); { const f = back(N, S, -4); for (let u = 16; u < f.L; u += 16.3) pane(b, f, u - .08, u + .08, y(60), y(EL - 1), .03, conc2); pane(b, f, 0, f.L, y(60), y(76.5), .05, stain); }
  // Crest road: level on the concrete part, on the rockfill part it follows the ground.
  const X = []; for (let x = N; x < S; x += 16.3) X.push(x); for (let x = S; x <= 173; x += 11) X.push(x);
  const cr = x => { const g = max(dem(x, -3.5), dem(x, 0), dem(x, 3.5)) + .2, t = max(0, min(1, (x - S) / 34)); return y(x <= S ? EL : EL * (1 - t) + g * t); };
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i], c = X[i + 1], ya = cr(a), yc = cr(c), fill = a >= S - .1, st = (z0, z1, d, hex) => quad([a, ya + d, z1], [c, yc + d, z1], [c, yc + d, z0], [a, ya + d, z0], hex);
    st(-3.9, 3.9, 0, road); if (fill) { st(-3.5, -2.1, .03, '#544c4e'); st(2.1, 3.5, .03, '#544c4e'); } else if (a > N + 1) quad([a - .15, ya + .03, 3.6], [a + .15, ya + .03, 3.6], [a + .15, ya + .03, -3.6], [a - .15, ya + .03, -3.6], '#c9c0b0');
    for (const s of [-1, 1]) { const z0 = s * 3.7, z1 = s * 4.05, w = (z, o) => { const p = [[a, ya - (fill ? 5 : 1), z], [c, yc - (fill ? 5 : 1), z], [c, yc + 1, z], [a, ya + 1, z]]; quad(...(o > 0 ? p : [p[1], p[0], p[3], p[2]]), '#bdb5a6'); }; w(z1, s); w(z0, -s); quad([a, ya + 1, max(z0, z1)], [c, yc + 1, max(z0, z1)], [c, yc + 1, min(z0, z1)], [a, ya + 1, min(z0, z1)], '#cbc4b6'); }
    if (i % 3 === 1) for (const s of [1]) { tube(b, [[a, ya, s * 3.5], [a, ya + 7, s * 3.5], [a, ya + 7.4, s * 2]], .09, '#b9bdbb', { sides: 4 }); box(b, a - .16, a + .16, ya + 7.3, ya + 7.45, 1.3, 2.2, '#f0e8cc', { bucket: LIT, bottom: true }); } }
  // Spillway: six bays of 13 m between seven piers, sill, radial gates with arms, chute.
  const P = Array.from({ length: 7 }, (_, i) => -149.9 + i * 16.3), pw = 1.6;
  face(P[0] - 4, P[6] + 3, 8, 48, 72.5);
  for (const x of P) {
    // Upstream nose, wedge shaped in plan as in the imagery.
    prism(b, [[x - 2.4, -4], [x - 1.2, -8.4], [x + 3.6, -7.4], [x + 5.6, -4]], y(56), y(80.5), conc, { roofHex: '#b3a896' });
    // Pier wall: full height to z 12, then stepping down to the trunnion block.
    const L = [[3.8, EL + .6], [11.5, EL + .6], [20.5, 78.6]], g = z => y(min(60, dem(x, z) - 3));
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const [z0, a] = L[k], [z1, c] = L[k + 1], X1 = x + s * pw, p = [[X1, g(z1), z1], [X1, g(z0), z0], [X1, y(a), z0], [X1, y(c), z1]]; quad(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), k ? conc : '#aca393'); }
    for (let k = 0; k < 2; k++) { const [z0, a] = L[k], [z1, c] = L[k + 1]; quad([x - pw, y(c), z1], [x + pw, y(c), z1], [x + pw, y(a), z0], [x - pw, y(a), z0], mint); for (const s of [-1, 1]) for (const h of [.55, 1.1]) tube(b, [[x + s * 1.45, y(a) + h, z0 + .2], [x + s * 1.45, y(c) + h, z1]], .04, mint2, { sides: 3 }); }
    { const f = front(x - pw, x + pw, 20.5); pane(b, f, 0, 2 * pw, y(60), y(78.6), 0, conc2); }
    box(b, x - 3, x + 3, y(75.6), y(78.9), 19.4, 21.6, white, { bottom: true });
    // Hoist house with mint steel frame.
    box(b, x - 1.9, x + 1.9, y(EL + .6), y(EL + 4.4), 4.6, 8.8, mint, { roofHex: '#a4bab5' }); for (const [p, q] of [[[x + 1.9, 8.8], [x - 1.9, 8.8]], [[x + 1.9, 4.6], [x + 1.9, 8.8]], [[x - 1.9, 8.8], [x - 1.9, 4.6]]]) { const f = wallFrame(p, q); pane(b, f, .6, f.L - .6, y(EL + 2), y(EL + 3.4), .04, '#4e6268', GLASS); }
    box(b, x - 2.3, x + 2.3, y(EL + 4.4), y(EL + 4.75), 4.2, 9.2, '#cfdcd8', { bottom: true });
  }
  for (let i = 0; i < 6; i++) { const x0 = P[i] + pw, x1 = P[i + 1] - pw, zT = 19.6, eT = 77, R = 13.4;
    const A = Array.from({ length: 6 }, (_, k) => { const a = -.5 + k * .16; return [zT - R * cos(a), y(eT + R * sin(a))]; });
    for (let k = 0; k < 5; k++) { quad([x0, A[k][1], A[k][0]], [x1, A[k][1], A[k][0]], [x1, A[k + 1][1], A[k + 1][0]], [x0, A[k + 1][1], A[k + 1][0]], k % 2 ? '#9fb7b2' : mint); quad([x1, A[k][1], A[k][0] - .3], [x0, A[k][1], A[k][0] - .3], [x0, A[k + 1][1], A[k + 1][0] - .3], [x1, A[k + 1][1], A[k + 1][0] - .3], mint2); }
    for (const u of [.12, .37, .63, .88]) { const x = x0 + (x1 - x0) * u; for (let k = 0; k < 5; k++) tube(b, [[x, A[k][1], A[k][0] + .2], [x, A[k + 1][1], A[k + 1][0] + .2]], .16, mint2, { sides: 3 }); }
    for (const [x, xt] of [[x0 + 2, x0 + .5], [x1 - 2, x1 - .5]]) for (const k of [1, 3, 5]) tube(b, [[x, A[k][1], A[k][0] + .2], [xt, y(eT), zT]], .24, mint, { sides: 4 });
    // Hoist bridge between the piers with machinery, open to the gate below.
    box(b, x0, x1, y(EL + .1), y(EL + .6), 4.6, 7.8, mint2, { bottom: true, roofHex: mint }); for (const h of [1.1, 1.65]) tube(b, [[x0, y(EL + h), 7.7], [x1, y(EL + h), 7.7]], .05, white, { sides: 3 });
    for (const u of [.25, .55, .75]) { const x = x0 + (x1 - x0) * u; box(b, x - 1, x + 1, y(EL + .6), y(EL + 1.9), 5, 6.7, u === .55 ? '#c4a24c' : '#93aaa5'); } }
  // Two white intake gate houses on the crest north of the spillway.
  for (const x of [-193.5, -173]) { box(b, x - 6, x + 6, y(EL - 6), y(EL + .3), 3.9, 9.6, conc); box(b, x - 5.4, x + 5.4, y(EL + .3), y(EL + 6.5), 4.2, 9.2, white, { roofHex: '#cfd4d0' }); const f = front(x - 5.4, x + 5.4, 9.2); for (let k = 0; k < 4; k++) pane(b, f, .8 + k * 2.5, 2.5 + k * 2.5, y(EL + 2), y(EL + 5.2), .04, '#5a6d74', GLASS); box(b, x - 5.8, x + 5.8, y(EL + 6.5), y(EL + 6.9), 3.9, 9.6, mint, { bottom: true }); }
  // Power house: pale roof in six panels, tall windows to the tailrace, blue strip on the hill side.
  { const x0 = -211, x1 = -154, z0 = 56.5, z1 = 90, t = y(61); box(b, x0, x1, y(34), t, z0, z1, '#b9b4a8', { roofHex: '#b5b6b4' }); parapet(b, rect(x0, x1, z0, z1), t, .8, '#c9c7bf', { t: .5 });
    for (const x of [-192, -173]) box(b, x - .2, x + .2, t, t + .25, z0 + .6, z1 - .6, '#8d8e8b'); box(b, x0 + .6, x1 - .6, t, t + .2, 73, 73.4, '#8d8e8b'); box(b, x0 - 6.5, x0, y(36), y(54), z0 + 3, z1 - 3, '#b9b4a8', { roofHex: '#4d5788' });
    for (const f of [front(x0, x1, z1), wallFrame([x1, z0], [x1, z1])]) { const n = round(f.L / 5.2); for (let i = 0; i < n; i++) { const u = (i + .5) * f.L / n; pane(b, f, u - 1.3, u + 1.3, y(50.5), y(58.5), .05, '#52666e', i % 3 ? GLASS : LIT); rib(b, f, u - f.L / n / 2 - .3, u - f.L / n / 2 + .3, y(38), t, 0, .5, '#a5a094', { under: false }); } }
    // Yard with transformers and the mint gantry crane.
    for (let i = 0; i < 4; i++) { const x = -202 + i * 11, g = y(dem(x, 50) + .4); box(b, x - 2, x + 2, g - 1, g + 3, 48.4, 51.6, '#8f9a98'); for (const d of [-1.2, 0, 1.2]) tube(b, [[x + d, g + 3, 50], [x + d, g + 4.6, 50]], .14, '#7a5b46', { sides: 4 }); } }
  // Training wall between power house and spillway basin.
  for (let k = 0; k < 4; k++) { const A = [[-133, 49], [-136, 62], [-139, 75], [-142, 88], [-145, 101]], [p, q] = [A[k], A[k + 1]], f = wallFrame(p, q), t = v => y(max(dem(...v), 38) + 2.2), hw = 1.8, V = (u, d, h) => { const o = f.at(u, h, d); return o; }, ta = t(p), tc = t(q);
    quad(V(0, hw, ta), V(0, -hw, ta), V(f.L, -hw, tc), V(f.L, hw, tc), conc); quad(V(f.L, hw, tc - 9), V(0, hw, ta - 9), V(0, hw, ta), V(f.L, hw, tc), conc2); quad(V(0, -hw, ta - 9), V(f.L, -hw, tc - 9), V(f.L, -hw, tc), V(0, -hw, ta), conc2);
    if (!k) quad(V(0, hw, ta - 9), V(0, -hw, ta - 9), V(0, -hw, ta), V(0, hw, ta), conc2); if (k === 3) quad(V(f.L, -hw, tc - 9), V(f.L, hw, tc - 9), V(f.L, hw, tc), V(f.L, -hw, tc), conc2); }
  // Water culture hall on the south hill: dark hipped roof on a bent plan, blue glass drum, terrace wing.
  { const M = (px, py) => { const e = 84.1 + (px - 550) / 11, s = 385 + (py - 550) / 11; return [.311 * e + .95 * s - 134, -.95 * e + .311 * s + 5]; }, m0 = M(560, 560), ge = el([m0, M(400, 520), M(600, 400), M(700, 700), M(800, 780)]), g = y(max(...ge.slice(0, 3)) + .2), low = y(min(...ge) - 3), slate = '#4a454c', wall = '#cfc9bb', gl = '#5d7f8a';
    const C = [M(318, 510), M(474, 524), M(590, 392)], hw = 5.4, dir = (p, q) => { const l = hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, d0 = dir(C[0], C[1]), d1 = dir(C[1], C[2]), nn = d => [-d[1], d[0]], n0 = nn(d0), n1 = nn(d1), k = 1 + n0[0] * n1[0] + n0[1] * n1[1], mm = [(n0[0] + n1[0]) / k, (n0[1] + n1[1]) / k];
    const side = (s, w, e) => [[C[0][0] - d0[0] * e + n0[0] * w * s, C[0][1] - d0[1] * e + n0[1] * w * s], [C[1][0] + mm[0] * w * s, C[1][1] + mm[1] * w * s], [C[2][0] + d1[0] * e + n1[0] * w * s, C[2][1] + d1[1] * e + n1[1] * w * s]];
    const wl = [...side(1, hw, 0), ...side(-1, hw, 0).reverse()], H = g + 6.6; prism(b, wl, low, H, wall, { top: false }); { const O = outward(wl); O.forEach((p, i) => windows(b, p, O[(i + 1) % O.length], { y0: g, floors: 2, fh: 3.2, bay: 2.8, style: 'ribbon', sill: .6, head: .6, glass: gl, frame: white, lit: .35 })); }
    const ea = side(1, hw + .9, .9), eb = side(-1, hw + .9, .9), r = [[C[0][0] + d0[0] * 4, C[0][1] + d0[1] * 4], C[1], [C[2][0] - d1[0] * 4, C[2][1] - d1[1] * 4]], V = (p, h) => [p[0], h, p[1]], T = H + 3.1, tri = (p, q, w, hex) => { const nY = (q[2] - p[2]) * (w[0] - p[0]) - (q[0] - p[0]) * (w[2] - p[2]); b.pushTri(WALL, ...(nY > 0 ? [p, q, w] : [p, w, q]), hex); };
    for (const e of [ea, eb]) for (let i = 0; i < 2; i++) { const s = i ? slate : '#54505a'; tri(V(e[i], H), V(e[i + 1], H), V(r[i], T), s); tri(V(e[i + 1], H), V(r[i + 1], T), V(r[i], T), s); }
    tri(V(ea[0], H), V(eb[0], H), V(r[0], T), slate); tri(V(ea[2], H), V(eb[2], H), V(r[2], T), slate); flat(b, [...ea, ...[...eb].reverse()], H - .05, white, { up: false });
    const D = M(640, 510); lathe(b, D[0], D[1], [[5.6, low], [5.6, g + 1], [5.6, g + 6.4], [5.9, g + 6.4], [5.9, g + 7]], [wall, gl, white, white], { sides: 20, bucket: (q, i) => (q === 1 ? (i % 4 ? GLASS : LIT) : WALL), smooth: false }); lathe(b, D[0], D[1], dome(5.7, 1.9, g + 7), ['#3f7182', '#4a7f8f'], { sides: 20, bucket: GLASS }); for (let i = 0; i < 20; i += 2) { const a = i / 20 * 2 * PI; tube(b, [[D[0] + 5.6 * cos(a), g + 7.02, D[1] + 5.6 * sin(a)], [D[0] + 3.6 * cos(a), g + 8.5, D[1] + 3.6 * sin(a)], [D[0], g + 8.95, D[1]]], .07, white, { sides: 3 }); }
    const Tq = [M(556, 640), M(640, 585), M(820, 742), M(762, 805)], th = g + 3.6; prism(b, Tq, low, th, wall, { roofHex: '#cbbdab' }); parapet(b, Tq, th, .8, white, { t: .25 }); { const O = outward(Tq); O.forEach((p, i) => windows(b, p, O[(i + 1) % 4], { y0: g, floors: 1, fh: 3.5, bay: 2.8, style: 'ribbon', sill: .6, head: .6, glass: gl, frame: white, lit: .4 })); }
    const K = [M(668, 612), M(702, 582), M(826, 690), M(790, 728)]; prism(b, K, th, th + 2.6, wall, { top: false }); prism(b, inset(K, .5), th + 2.6, th + 3, slate, { bottom: true });
    const Lq = [M(296, 432), M(340, 398), M(478, 428), M(452, 476), M(345, 462)]; prism(b, Lq, low, g + 4.4, '#7fa59f', { bucket: GLASS, roofHex: '#8fb5ae' });
    letters(b, '물문화관', { x: D[0], y: g + 7.1, z: D[1] - 5.95, h: 1.1, dir: [-1, 0], bucket: LIT, hex: '#e6eae8', depth: .12 });
    museum = [{ h: g + 9, pts: wl }, { h: th + 2, pts: Tq }, { h: g + 8, pts: ellipse(D[0], D[1], 5.6, 5.6, 10) }];
  }
  const f0 = [[N - 2, -10], [175, -10], [278, 20], [280, 75], [222, 80], [175, 12], [12, 24], [-46, 50], [-126, 70], [-138, 103], [-150, 103], [-222, 92], [N - 2, 36]];
  await finishSite(b, { id: 'dam-daecheong', name: '대청댐 물문화관', en: 'Daecheong Dam and Water Culture Hall', gu: '대전 대덕구', enGu: 'Daedeok-gu, Daejeon', lat, lon, ry, town: false, maxTris: 9000, clear: -190, near: 2600,
    footprint: f0, coll: [[N, -156, -4, 6, y(EL)], [-156, -46, -8, 21, y(EL)], [-46, S, -4, 6, y(EL)], [-211, -154, 56.5, 90, y(61)], ...museum],
    notes: 'Daecheong Dam with the Water Culture Hall on the south hill. Composite of a concrete gravity dam and a rockfill dam, 72 m high, 495 m long, crest at EL 83 m, spillway with six gates of 13 x 15.9 m, 90 MW power house just downstream (https://encykorea.aks.ac.kr/Article/E0014838). Position and outline compared with satellite imagery: the anchor moved about 120 m onto the crest so that dam and hall stand where they are; heading, seven piers at 16.3 m, their upstream noses, pale green hoist decks and white trunnion blocks, two intake gate houses, the power house roof, the dark strips on the rockfill crest and the plan of the hall follow the imagery. The terrain data of the game already contains the dam as a gentle slope and hides the lower part, so the concrete face lies on that ground instead of reaching the river and the rockfill crest follows it. Gate and pier heights, hoist houses, power house height and windows, crest lamps and all heights and walls of the hall are estimates. No ground photo was found. No logos.' });
};

// ---- Chungnam National University main gate -------------------------------------------------------------------------
// Three tall gable frames one behind the other, tied along the ridge, with two lower half frames on each side: a pen nib.
sites['daejeon-cnu-main-gate'] = async () => {
  const b = builder(306), lat = 36.362671, lon = 127.344867, ry = -.108, W = 6.7, H = 13, E = 7.2, D = 2.85, w = .42, t = .95;
  const stone = '#d3cdc0', shade = '#b8b1a3', cap = '#e0dbd0', dark = '#51565a', base = '#8f8a80';
  // Beam in the plane z = zc from p to q (x, y), depth t below the line.
  const beam = (p, q, zc, hw = w, d = t, hex = stone) => { const [[x0, y0], [x1, y1]] = p[0] < q[0] ? [p, q] : [q, p], z0 = zc - hw, z1 = zc + hw;
    b.pushQuad(WALL, [x0, y0 - d, z1], [x1, y1 - d, z1], [x1, y1, z1], [x0, y0, z1], hex); b.pushQuad(WALL, [x1, y1 - d, z0], [x0, y0 - d, z0], [x0, y0, z0], [x1, y1, z0], hex);
    b.pushQuad(WALL, [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0], cap); b.pushQuad(WALL, [x0, y0 - d, z0], [x1, y1 - d, z0], [x1, y1 - d, z1], [x0, y0 - d, z1], shade);
    for (const [x, y, s] of [[x0, y0, -1], [x1, y1, 1]]) { const c = [[x, y - d, z1], [x, y - d, z0], [x, y, z0], [x, y, z1]]; b.pushQuad(WALL, ...(s > 0 ? c : [c[1], c[0], c[3], c[2]]), hex); } };
  const post = (x, zc, y, hw = .5) => { box(b, x - hw, x + hw, -3, y, zc - w, zc + w, stone); box(b, x - hw - .14, x + hw + .14, -3, .7, zc - w - .14, zc + w + .14, base); for (let k = 1.9; k < y - 1; k += 1.2) for (const f of [front(x - hw, x + hw, zc + w), back(x - hw, x + hw, zc - w)]) pane(b, f, 0, 2 * hw, k, k + .035, .012, shade); };
  for (const zc of [-D, 0, D]) {
    for (const s of [-1, 1]) { beam([s * (W + .5), E], [0, H], zc); post(s * W, zc, E - .3);
      // Joints of the cladding along the rafters.
      for (let k = 1; k < 7; k++) { const x = s * W * k / 7, y = H - (H - E) * abs(x) / (W + .5); for (const [z, o] of [[zc + w + .012, 1], [zc - w - .012, -1]]) { const p = [[x - .02, y - t, z], [x + .02, y - t, z], [x + .02, y, z], [x - .02, y, z]]; b.pushQuad(WALL, ...(o > 0 ? p : [p[1], p[0], p[3], p[2]]), shade); } } }
  }
  // Ties: ridge, eaves.
  box(b, -.3, .3, H - .75, H - .1, -D, D, cap, { bottom: true }); for (const s of [-1, 1]) box(b, s * W - .3, s * W + .3, E - .95, E - .35, -D, D, stone, { bottom: true });
  // Lower half frames over the walks, between the planes of the tall ones.
  const X1 = W + 8, y0 = 7, y1 = 3.1;
  for (const zc of [-D / 2, D / 2]) for (const s of [-1, 1]) { beam([s * (W - .5), y0], [s * X1, y1], zc, .36, .75); post(s * (X1 - .45), zc, y1 - .1, .42); }
  for (const s of [-1, 1]) { box(b, s * (X1 - .45) - .22, s * (X1 - .45) + .22, y1 - .62, y1 - .12, -D / 2, D / 2, stone, { bottom: true });
    const x = s * (W + 3.7), y = y0 + (y1 - y0) * (abs(x) - W + .5) / 8.5; box(b, x - .2, x + .2, y - .65, y - .1, -D / 2, D / 2, shade, { bottom: true }); }
  // Name plate on the right hand walk and floor lamps at the posts.
  box(b, W + 1.5, W + 6.3, -3, 1.7, D + 1.2, D + 1.75, '#6c675f', { roofHex: '#837d73' }); letters(b, '충남대학교', { x: W + 3.9, y: .68, z: D + 1.76, h: .68, hex: '#e6e2d6', depth: .06 });
  for (const s of [-1, 1]) for (const zc of [-D, 0, D]) { box(b, s * (W - 1) - .16, s * (W - 1) + .16, -3, .22, zc - .16, zc + .16, dark); flat(b, rect(s * (W - 1) - .12, s * (W - 1) + .12, zc - .12, zc + .12), .23, '#f2ead0', { bucket: LIT }); }
  await finishSite(b, { id: 'daejeon-cnu-main-gate', name: '충남대학교 정문 광장', en: 'Chungnam National University Main Gate', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon', lat, lon, ry, maxTris: 6000,
    footprint: rect(-X1 - .4, X1 + .4, -D - 1, D + 2), coll: [...[-1, 1].flatMap(s => [[s * W - .55, s * W + .55, -D - .5, D + .5, E], [s * (X1 - .45) - .45, s * (X1 - .45) + .45, -D / 2 - .4, D / 2 + .4, 3]]), [W + 1.5, W + 6.3, D + 1.2, D + 1.75, 1.7]],
    notes: 'Main gate of Chungnam National University. The gate stands for a pen nib and the Korean letter chieut of the university name (https://namu.wiki/w/%EC%B6%A9%EB%82%A8%EB%8C%80%ED%95%99%EA%B5%90/%EB%B6%80%EC%86%8D%EC%8B%9C%EC%84%A4). Position and outline compared with satellite imagery: moved about 30 m north from the crossing onto the gate. The imagery shows three parallel pale folded beams about 2.8 m apart with a tie along the ridge and two lower beams on each side; the shadow points the other way than the beams, so they rise to a ridge like a gable. Span, spacing and heading follow the imagery; the heights (13 m ridge, 7 m eaves) are only inferred from the shadow, and because the tilt of the view is not known the place may be off by about 2 m. Posts, cladding joints, colours, the name plate and lamps are estimates. The message board and the shop beside the gate are not modelled. No ground photo could be opened. No emblem.' });
};

for (const [id, make] of Object.entries(sites)) if (!only.length || only.includes(id)) await make();
