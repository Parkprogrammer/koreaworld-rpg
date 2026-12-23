// Sejong: library, presidential archives, arboretum greenhouse, city hall, arts centre, lake stage and the ring footbridge.
// Outlines and headings come from the map, forms from published descriptions, heights and facade details are estimates.
// Run: node scripts/regional-landmarks/chungcheong/sejong.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, sheet, letters, stairs, flagpole, toLocal, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, { sin, cos, PI, hypot, min, max, abs, round, sqrt } = Math;
const group = 'sejong', gu = '세종특별자치시', enGu = 'Sejong Special Self-Governing City';
const lerp = (a, c, t) => a + (c - a) * t;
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
  const white = '#e6e7e4', shade = '#b9bcba', X = 41.2, Zf = 29.2, base = 31, H = 26.5;
  const roof = x => 17.5 + (H - 17.5) * (abs(x) / X) ** 2.1;                 // top of the page
  const side = x => (abs(x) <= base ? 0 : (H - 1.4) * ((abs(x) - base) / (X - .9 - base)) ** .62); // the curl at the ends
  const zf = 26.4;
  box(b, -base - 1, base + 1, -zf, zf, -9, .05, '#a9aaa6');
  sheet(b, (u, v) => { const x = lerp(-X, X, u); return [x, roof(x), lerp(-Zf, Zf, v)]; }, 36, 1, (u) => white, { thick: 1.3, underHex: shade });
  for (const s of [-1, 1]) sheet(b, (u, v) => { const t = u, y = (H - .7) * t, x = s * (base + (X - .7 - base) * t ** (1 / .62)); return [x, y, lerp(-Zf, Zf, s > 0 ? 1 - v : v)]; }, 14, 1, white, { thick: 1.1, underHex: shade });
  // seams of the metal roof
  for (let i = 1; i < 16; i++) { const x = lerp(-X, X, i / 16), y = roof(x) + .06; b.pushQuad(WALL, [x - .1, y, Zf], [x + .1, y, Zf], [x + .1, y, -Zf], [x - .1, y, -Zf], shade); }
  for (const s of [-1, 1]) {
    const p = s > 0 ? [-X + 1, zf] : [X - 1, -zf], q = [-p[0], p[1]];
    const [a, c] = s > 0 ? [q, p] : [q, p], f = wallFrame(a, c), at = u => f.at(u, 0)[0];
    curvedWall(b, a, c, { top: u => roof(at(u)) - 1.25, bot: u => side(at(u)) + (abs(at(u)) > base ? .9 : 0), fh: 4.6, bay: 2.23, fin: .55, band: .45, glass: '#587581', frame: '#dfe2e2', lit: .5 });
  }
  // roof plant and light slots, laid on the curve
  for (const x of [-13, 0, 13]) box(b, x - 4, x + 4, -7, 1, roof(0) - .5, roof(x) + .7, '#7d929c', { bucket: GLASS });
  box(b, -9, 9, -17, -10, 17, 20.3, shade);
  // entrance on the plaza
  box(b, -9, 9, zf, zf + 7.5, 4.3, 4.9, white, { bottom: true });
  for (const x of [-8.3, 8.3]) box(b, x - .25, x + .25, zf + 6.4, zf + 6.9, -4, 4.3, shade, { top: false });
  box(b, -7, 7, zf - .1, zf + 2.6, -4, 4.3, '#6f8791', { bucket: GLASS, top: false });
  doors(b, 0, zf + 2.6, 6, 2.8);
  letters(b, '국립세종도서관', { y: 5.1, z: zf + 7.1, h: 1.25, hex: '#3d474c', depth: .2 });
  letters(b, 'NATIONAL LIBRARY OF KOREA', { x: 0, y: 4.42, z: zf + 7.5, h: .36, hex: '#59646a', depth: .02 });
  box(b, -24, 24, zf, zf + 9, -9, .12, '#b4b1a8');
  for (const s of [-1, 1]) { box(b, s * 18 - 4, s * 18 + 4, zf + 3, zf + 6, -3, .65, '#9a988f'); box(b, s * 18 - 3.7, s * 18 + 3.7, zf + 3.3, zf + 5.7, .6, .85, '#5c7048'); }
  for (let i = 0; i < 9; i++) if (abs(i - 4) > 0) box(b, (i - 4) * 5 - .12, (i - 4) * 5 + .12, zf + 8.4, zf + 8.65, -1, .85, '#6c7072');
  await finishSite(b, { group, id: 'lib-national-sejong', name: '국립세종도서관', en: 'National Library of Korea, Sejong', gu, enGu, lat: 36.498856, lon: 127.268358, ry: -1.939, clear: 3,
    footprint: rect(-X - .3, X + .3, -Zf - .3, Zf + 7.5), coll: [[-base - 1.5, base + 1.5, -zf, zf, 18]],
    notes: 'Outline, heading and position from the mapped building (82 x 58 m). Documented: a curved form like a page being turned, a glazed curtain wall front with a pedestrian plaza, four storeys above ground (https://www.arch2o.com/?p=62505, https://www.re-thinkingthefuture.com/2023/03/13/a9564-national-library-of-sejong-city-by-samoo-architects-engineers/). The height, how far the roof sags and the ends curl, mullion widths, canopy, roof plant, colours and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Presidential Archives: a clear glass box holding a stone box, after the royal seal casket.
sites['sejong-presidential-archives'] = async () => {
  const b = createHeritageBuilder({ seed: 22, emissive: [.78, .66, .44], waterOpts: { rough: .08, metal: .4 } });
  const stone = '#b9ad98', steel = '#cfd4d5', X = 36.2, Z = 23.8, H = 26;
  box(b, -X, X, -Z, Z, -6, .4, '#a8a59d');
  // Glazed on all sides. The panes in front of the inner stone box take its colour, the rest that of the halls beside it.
  const Q = [[X, -Z], [X, Z], [-X, Z], [-X, -Z]], rows = 8, dy = (H - .9) / rows;
  const wall = (p, q, n, in0, in1) => {
    const f = wallFrame(p, q), w = f.L / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) {
      const u = (i + .5) * w, y = .5 + k * dy, box = u > in0 && u < in1 && k > 0 && k < rows - 1, r = b.rng();
      const slot = box && k > 1 && k < rows - 2 && (i % 7 === 3), hex = slot ? '#d8c493' : box ? ['#b3a58c', '#ab9d85', '#bbae96'][(k * 2 + (i >> 2)) % 3] : ['#8fabb4', '#87a3ad', '#98b2ba'][(r * 3) | 0];
      pane(b, f, i * w, (i + 1) * w, y, y + dy, -.22, hex, slot || (!box && r < .4) ? LIT : GLASS);
    }
    for (let k = 1; k < rows; k++) { const y = .5 + k * dy, floor = k % 2 === 0; rib(b, f, 0, f.L, y - (floor ? .22 : .06), y + (floor ? .22 : .06), -.22, floor ? .02 : -.08, floor ? '#dfe2e1' : steel, { ends: false }); }
    for (let i = 0; i <= n; i++) rib(b, f, max(0, i * w - .08), min(f.L, i * w + .08), .4, H, -.22, .12, steel, { under: false });
    // steel edge of the stone box where it stands behind the glass
    for (const u of [in0, in1]) pane(b, f, u - .3, u + .3, .5 + dy, .5 + dy * (rows - 1), -.18, '#857b69');
    for (const k of [1, rows - 1]) pane(b, f, in0, in1, .5 + dy * k - .3, .5 + dy * k + .3, -.05, '#857b69');
  };
  for (let i = 0; i < 4; i++) { const p = Q[(i + 1) % 4], q = Q[i]; if (i % 2) wall(q, p, 28, 13, X * 2 - 13); else wall(q, p, 18, 9.3, Z * 2 - 9.3); }
  // roof: frame grid with a glazed field and the terrace garden over the stone box
  box(b, -X, X, -Z, Z, H - .5, H + .3, steel, { roofHex: '#a3adb0', bottom: true });
  box(b, -22, 22, -12.5, 12.5, H + .2, H + .5, '#73855a');
  box(b, -3, 3, -4, 4, H + .3, H + 3, '#b7bdbd');
  parapet(b, rect(-X, X, -Z, Z), H + .3, .8, steel, { t: .4 });
  for (let i = 0; i < 12; i++) { const x = -33 + i * 6; for (const s of [-1, 1]) box(b, x - 2.6, x + 2.6, s * 18 - 4, s * 18 + 4, H + .3, H + .4, '#6f8c98', { bucket: GLASS }); }
  // entrance
  box(b, -7.5, 7.5, Z - 2, Z + 6, 4.6, 5.1, '#e1e2df', { bottom: true });
  for (const x of [-7, 7]) box(b, x - .2, x + .2, Z + 5.2, Z + 5.6, -4, 4.6, '#8f9596', { top: false });
  box(b, -6, 6, Z - 6, Z + .6, .4, 4.6, '#7894a0', { bucket: GLASS, top: false }); doors(b, 0, Z + .62, 6, 3);
  box(b, -12, 12, Z, Z + 7, -4, .4, '#b1ada3'); stairs(b, -12, 12, Z + 7, 0, .4, '#b8b4aa');
  box(b, -20, -13.5, Z + 4.4, Z + 5.4, -3, 1.9, '#8c8473'); letters(b, '대통령기록관', { x: -16.75, y: .75, z: Z + 5.4, h: .78, hex: '#f0eee6', depth: .08 });
  for (let i = 0; i < 3; i++) flagpole(b, 15 + i * 2.6, Z + 5, 11, ['#f4f4f2', '#e4ebf3', '#f4f4f2'][i]);
  await finishSite(b, { group, id: 'sejong-presidential-archives', name: '대통령기록관', en: 'Presidential Archives', gu, enGu, lat: 36.500284, lon: 127.271184, ry: .589, town: false,
    footprint: rect(-X - .4, X + .4, -Z - .4, Z + 8.5), coll: [[-X, -7.6, -Z, Z, H], [7.6, X, -Z, Z, H], [-7.6, 7.6, -Z, Z - 1, H], [-20, -13.5, Z + 4.4, Z + 5.4, 1.9]],
    notes: 'Position, size and heading from the mapped outline of 73 x 48 m beside Sejong Lake Park; which of the outlines there is the exhibition cube is a judgement from its shape. Documented: a cube-like box of stone and glass after a royal seal casket, across from the Prime Minister\'s office and beside the lake park, four floors above ground and two below, a rooftop garden (https://m.go.seoul.co.kr/news/2015/05/13/20150513012014, https://www.designboom.com/?p=279847). Height, panel grid, inner box size, entrance side and colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arboretum greenhouse: three glass petals of an iris around a low hall.
sites['arboretum-sejong'] = async () => {
  const b = createHeritageBuilder({ seed: 23, emissive: [.62, .62, .48], waterOpts: { rough: .08, metal: .3 } }), ry = -1.0926, L = (x, z) => toLocal(x, z, ry);
  const steel = '#eceeed', tone = ['#8fb0b4', '#8aacb0', '#95b5b8', '#86a8ab'];
  const map = [[-28.7, 48.9], [-14.9, 65.6], [23.9, 63.8], [31.9, 50.3], [28.1, 13.8], [70.3, 2.2], [64, -30.6], [45.4, -51.7], [9.1, -28.2], [23.5, -65.6], [-16.6, -43.4], [-28.7, -56.1], [-44.4, -55.7], [-70.3, -27.8], [-58.2, -7.9]].map(p => L(...p));
  // petals: root near the centre, tip outwards, height. Mapped lobes: south, east, north-west.
  const petals = [{ r: [1, 6], t: [4, 65.5], w: 29, h: 31.5 }, { r: [5, -8], t: [66.5, -21], w: 26, h: 27 }, { r: [-4, -6], t: [-61, -45], w: 27, h: 24 }];
  const N = 36, M = 7;
  for (const { r, t, w, h } of petals) {
    const [rx, rz] = L(...r), [tx, tz] = L(...t), D = hypot(tx - rx, tz - rz), ux = (tx - rx) / D, uz = (tz - rz) / D;
    const half = D / 2, cx = (rx + tx) / 2, cz = (rz + tz) / 2;
    const at = (a, k, lift = 0) => { // a round the rim, k 0 rim to 1 crown. The crown leans to the root like an opening petal.
      const R = cos(k * PI / 2) ** .8, sq = v => Math.sign(v) * abs(v) ** .78, c = sq(cos(a)), s = sq(sin(a)), l = half * R * c + half * .2 * sin(k * PI / 2) ** 2, m = w * R * s * (1 + .1 * c);
      const y = h * sin(k * PI / 2) ** .92 * (1 - .1 * abs(s) * cos(k * PI / 2)) + lift; return [cx + ux * l - uz * m, y, cz + uz * l + ux * m];
    };
    const rim = Array.from({ length: N }, (_, i) => { const [x, , z] = at(i / N * 2 * PI, 0); return [x, z]; });
    prism(b, inset(rim, .25), -6, 1.1, '#b5b3aa', { roofHex: '#6d7f58' });
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
      const a0 = i / N * 2 * PI, a1 = (i + 1) / N * 2 * PI, k0 = max(.025, k / M), k1 = (k + 1) / M;
      b.pushQuad(k < 1 ? LIT : GLASS, at(a1, k0), at(a0, k0), at(a0, k1), at(a1, k1), tone[(i * 7 + k * 3) % 4]);
    }
    // white steel shell: diagonals both ways and three rings
    for (let i = 0; i < N; i += 2) for (const s of [-1, 1]) tube(b, Array.from({ length: M }, (_, k) => at((i + s * k) / N * 2 * PI, max(.025, k / M), .1)), .17, steel, { sides: 3 });
    for (const k of [1, 3, 5]) tube(b, Array.from({ length: N + 1 }, (_, i) => at(i / N * 2 * PI, k / M, .08)), .14, steel, { sides: 3 });
    tube(b, Array.from({ length: N + 1 }, (_, i) => at(i / N * 2 * PI, .025, 0)), .42, steel, { sides: 5 });
    // midrib from root to tip and two side ribs, as on a petal
    for (const [g, th] of [[0, .75], [.42, .4], [-.42, .4]]) tube(b, [...Array.from({ length: M + 1 }, (_, k) => at(PI - g, max(.02, k / M), .25)), ...Array.from({ length: M }, (_, k) => at(g, max(.02, (M - 1 - k) / M), .25))], th, '#f4f5f2', { sides: 6 });
  }
  // low hall in the middle and entrance hall between two petals, facing +z
  const hall = [[-21, 6], [21, 6], [19, 33.5], [-19, 33.5]].map(([x, z]) => [x - 2, z]);
  prism(b, hall, -6, 7.4, '#d8d9d5', { roofHex: '#a8aca9' });
  windows(b, [17, 33.5], [-21, 33.5], { y0: .2, floors: 1, fh: 6.8, bay: 2.4, style: 'curtain', glass: '#64808a', frame: steel, lit: .7 });
  parapet(b, hall, 7.4, .7, '#e4e5e1');
  const cp = ellipse(-2, 36, 17, 5.5, 28); prism(b, cp, 5.2, 5.9, '#f0f0ec', { bottom: true });
  for (const x of [-14, -7, 3, 10]) tube(b, [[x, -4, 38.4], [x, 5.3, 38.4]], .2, steel, { sides: 8 });
  letters(b, '사계절전시온실', { x: -2, y: 6, z: 40.4, h: 1.2, hex: '#4d6a4a', depth: .18 }); doors(b, -2, 33.8, 6, 2.8);
  // mapped tip on the far side: service wing
  const wing = [[9.1, -28.2], [23.5, -62], [12, -58], [-14, -43.4], [-6, -20]].map(p => L(...p)); prism(b, wing, -6, 5.2, '#cfd0cb', { roofHex: '#97a08d' }); windowsAll(b, wing, { y0: .4, fh: 4.4, bay: 3, style: 'ribbon', glass: '#58727c', minEdge: 9 });
  box(b, -19, 15, 33.5, 43, -5, .15, '#b8b4a8');
  for (const x of [-17, 13]) { box(b, x - 1.6, x + 1.6, 38, 41.4, -3, .7, '#9d9a90'); box(b, x - 1.4, x + 1.4, 38.2, 41.2, .6, 1, '#5e7a48'); }
  await finishSite(b, { group, id: 'arboretum-sejong', lines: true, name: '국립세종수목원 사계절온실', en: 'Sejong National Arboretum Four Seasons Conservatory', gu, enGu, lat: 36.49754, lon: 127.287951, ry, town: false, maxTris: 18000,
    footprint: inset(map, 1.5), coll: petals.map(({ r, t, w }) => { const [rx, rz] = L(...r), [tx, tz] = L(...t), D = hypot(tx - rx, tz - rz), ux = (tx - rx) / D, uz = (tz - rz) / D, cx = (rx + tx) / 2, cz = (rz + tz) / 2;
      return { pts: Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI, l = D / 2 * cos(a), m = w * sin(a); return [cx + ux * l - uz * m, cz + uz * l + ux * m].map(v => +v.toFixed(1)); }).flat(), h: 20 }; }).concat([{ pts: hall.flat(), h: 8 }]),
    notes: 'Position and the three lobes from the mapped outline (about 10,700 m2 of roof). Documented: shaped like an iris with Mediterranean, tropical and special exhibition greenhouses, about 9,815 m2, up to 32 m high with a 32 m observation deck (https://www.telltrip.com/domestic-travel/national-sejong-arboretum-winter-greenhouse-garden/). The height of each petal, the steel pattern, the entrance hall and its side, and all colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// City hall: long floors stacked like roof tiles, each a little out of line with the next.
sites['civic-sejong-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 24, emissive: [.74, .64, .42], waterOpts: { rough: .14, metal: .35 } });
  const white = '#e2e1db', under = '#b7b6af', glass = '#4a6573';
  const map = [[62.8, -22.7], [-55.1, -22.7], [-66.5, 6.5], [-20.9, 22.6], [66.5, 5.4]];
  // front edge as one sweeping curve inside the mapped outline
  const floor = (d, s, e) => { const P = [], n = 18; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(-65 + s, 66 - e, t); P.push([x, lerp(5.8, 4.6, t) + 15.6 * sin(PI * t ** .72) - d]); } return [...P, [62.6 - e, -22.4 + d * .4], [-55 + s, -22.4 + d * .4]]; };
  const fh = 4.6, specs = [[3, 5, 4], [1.2, 0, 7], [2.6, 7, 0], [.8, 2, 5], [2.2, 9, 1], [.6, 4, 9]];
  prism(b, inset(floor(4, 3, 3), 0), -6, .3, '#a5a39b');
  specs.forEach(([d, s, e], k) => {
    const y = .3 + k * fh, P = floor(d + 1.9, s + 2, e + 2), S = floor(d, s, e);
    prism(b, P, y, y + fh, '#6c7f88', { top: false });
    windowsAll(b, P, { y0: y, floors: 1, fh: fh - .5, bay: 2.7, style: 'curtain', glass, frame: '#c4c8c7', fin: .1, finDepth: .3, lit: k ? .32 : .6, minEdge: 2 });
    prism(b, S, y + fh - .95, y + fh + .1, white, { bottom: true, roofHex: k === 5 ? '#9da29d' : '#c3c2ba' });
  });
  const top = .3 + 6 * fh; prism(b, inset(floor(5, 14, 20), 0), top + .1, top + 3.4, '#b9bab4', { roofHex: '#8f9490' }); 
  const eave = floor(-.2, 2, 6); prism(b, eave, top + 3.4, top + 4.2, white, { bottom: true, roofHex: '#aeb2ad' });
  for (let i = 0; i < 9; i++) { const x = -34 + i * 7.6; b.pushQuad(GLASS, [x, top + 4.35, 6], [x + 6.6, top + 4.35, 6], [x + 6.6, top + 6, -3], [x, top + 6, -3], '#2f4356'); b.pushQuad(WALL, [x + 6.6, top + 4.2, -3], [x, top + 4.2, -3], [x, top + 6, -3], [x + 6.6, top + 6, -3], '#8b9092'); }
  // entrance hall, three floors of glass at the widest point
  const zf = 18.6; box(b, -30, -8, 8, zf + 2.4, .3, 13.6, '#718b96', { bucket: GLASS, roofHex: white });
  windows(b, [-8, zf + 2.4], [-30, zf + 2.4], { y0: .3, floors: 3, fh: 4.4, bay: 2.2, style: 'curtain', glass: '#5f7c89', frame: '#dcdedc', finDepth: .4, lit: .65, margin: .1 });
  box(b, -32, -6, zf + 1.5, zf + 9, 4.7, 5.4, white, { bottom: true });
  for (const x of [-30.8, -19, -7.2]) box(b, x - .3, x + .3, zf + 7.8, zf + 8.4, -4, 4.7, under, { top: false });
  doors(b, -19, zf + 2.5, 8, 3); box(b, -34, -4, zf, zf + 10, -4, .3, '#b2afa5'); stairs(b, -34, -4, zf + 10, 0, .3, '#bab6ac');
  letters(b, '세종특별자치시청', { x: -19, y: 5.6, z: zf + 8.7, h: 1.5, hex: '#36434b', depth: .2 });
  for (let i = 0; i < 4; i++) flagpole(b, 4 + i * 2.6, zf + 9, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#dcebdf'][i]);
  await finishSite(b, { group, id: 'civic-sejong-city-hall', name: '세종특별자치시청', en: 'Sejong City Hall', gu, enGu, lat: 36.480022, lon: 127.288894, ry: .4951,
    footprint: [[64, -23.6], [-56, -23.6], [-67.6, 6.8], [-36, 19], [-36, 30], [16, 30], [16, 21.5], [67.6, 6.2]], coll: [{ pts: map.map(([x, z]) => [x * .97, z * .97]).flat().map(v => +v.toFixed(1)), h: 28 }, [-30, -8, 8, zf + 2.4, 13.6]],
    notes: 'Outline, heading and position from the mapped building. Documented: six floors above ground and one below, 32,870 m2, a design that stacks the form of traditional roof tiles, with solar power among its energy sources (https://www.ajunews.com/view/20150430150459375). Floor height, how far each floor shifts, glazing, entrance hall, roof panels, sign and colours are estimates. The council building beside it is not part of this model. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Arts centre: a sheet of ground cut loose, two opposite corners lifted, glass fronts under them.
sites['arts-sejong-center'] = async () => {
  const b = createHeritageBuilder({ seed: 25, emissive: [.82, .68, .44], waterOpts: { rough: .1, metal: .35 } });
  const conc = '#d6d4cc', dark = '#a5a39b', C = [[-41.5, -38.8], [49.8, -38.8], [48.8, 38.8], [-49.8, 20.6]];
  const xz = (u, v) => [0, 1].map(i => lerp(lerp(C[0][i], C[1][i], u), lerp(C[3][i], C[2][i], u), v));
  const roof = (u, v) => { const s = 2 * u - 1, t = 2 * v - 1; return 14.5 + 10.5 * s * t + 1.6 * (s * s + t * t) - 1.6; };
  sheet(b, (u, v) => { const [x, z] = xz(u, v); return [x, roof(u, v), z]; }, 20, 14, (u, v) => (round(v * 14) % 7 === 3 ? '#cbc9c1' : conc), { thick: 1.5, underHex: '#c9b58f' });
  // walls under the sheet, set back from its edge
  const e = .07, ring = [[e, 1 - e], [1 - e, 1 - e], [1 - e, e], [e, e]].map(uv => ({ uv, p: xz(...uv) }));
  prism(b, ring.map(r => r.p), -6, .15, dark);
  ring.forEach((r, i) => {
    const q = ring[(i + 1) % 4], from = q, to = r, f = wallFrame(from.p, to.p), at = u => [lerp(from.uv[0], to.uv[0], u / f.L), lerp(from.uv[1], to.uv[1], u / f.L)], top = u => roof(...at(u)) - 1.1;
    const n = 26; // solid concrete where the sheet comes low, glass where it lifts
    curvedWall(b, from.p, to.p, { top, y0: .1, fh: 4.7, bay: 2.5, fin: .5, band: .35, glass: '#56707c', frame: '#e0dfd9', lit: .55 });
    for (let k = 0; k < n; k++) { const u0 = k * f.L / n, u1 = (k + 1) * f.L / n; if (top((u0 + u1) / 2) > 11.5) continue; b.pushQuad(WALL, f.at(u1, .1, .62), f.at(u0, .1, .62), f.at(u0, top(u0) + .4, .62), f.at(u1, top(u1) + .4, .62), k % 2 ? conc : '#cdcbc3'); }
  });
  // stage tower and hall roof through the sheet
  box(b, -4, 24, -22, 0, 10, 30.5, '#c8c6be', { roofHex: '#90938f' }); parapet(b, rect(-4, 24, -22, 0), 30.5, .9, conc);
  for (let i = 1; i < 10; i++) for (const z of [0, -22]) box(b, -4 + i * 2.8 - .12, -4 + i * 2.8 + .12, z ? z - .22 : 0, z ? z : .22, 12, 30.5, '#aeaca4');
  box(b, -26, -4, -19, -3, 8, 19.5, '#cfcdc5', { roofHex: '#989b96' });
  // front entrance beneath the lifted corner
  const A = xz(.55, .93), B = xz(.8, .93), ex = (A[0] + B[0]) / 2, ez = max(A[1], B[1]);
  box(b, ex - 8, ex + 8, ez - 5, ez + 2, .1, 4.4, '#718a95', { bucket: GLASS, top: false }); box(b, ex - 9.5, ex + 9.5, ez - 5, ez + 5, 4.4, 5, '#e6e4dd', { bottom: true });
  doors(b, ex, ez + 2.05, 8, 2.9); for (const x of [-9, 9]) box(b, ex + x - .2, ex + x + .2, ez + 4.2, ez + 4.6, -4, 4.4, dark, { top: false });
  letters(b, '세종예술의전당', { x: ex, y: 5.2, z: ez + 4.7, h: 1.35, hex: '#3b4146', depth: .2 });
  box(b, ex - 14, ex + 12, ez - 6, ez + 7, -5, .15, '#b5b1a7');
  for (let i = 0; i < 5; i++) box(b, ex - 13 + i * 5.6, ex - 12.7 + i * 5.6, ez + 6.4, ez + 6.7, -1, .9, '#6d7173');
  await finishSite(b, { group, id: 'arts-sejong-center', name: '세종예술의전당', en: 'Sejong Arts Center', gu, enGu, lat: 36.486579, lon: 127.267259, ry: .5018,
    footprint: [[-43, -40], [51, -40], [50.5, 40], [24, 40.5], [-26, 27], [-51, 22], [-51, -9]], coll: [{ pts: ring.map(r => r.p.map(v => +v.toFixed(1))).flat(), h: 14 }],
    notes: 'Position, heading and size from the mapped outline at its address (https://www.ktriptips.com/kor/culture/3028068, five floors above ground and one below). Documented: the architects describe a piece of the ground cut loose with its two ends lifted in opposite directions, which opens both fronts to the city and to the park, in concrete (https://www.archdaily.com/976688/sejong-art-center-designcamp-moonpark-dmp). Which corners rise and by how much, the stage tower, glazing, entrance, sign and colours are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Lake stage: a river pebble hollowed out over a stage, with curved rows for 672 people on its own island.
sites['lake-sejong-park'] = async () => {
  const b = createHeritageBuilder({ seed: 26, emissive: [.85, .74, .52], waterOpts: { rough: .1, metal: .3 } });
  const isle = ellipse(0, 4, 31, 35, 44); prism(b, isle, -7, .5, '#a9a59b', { roofHex: '#b9b6ac' }); prism(b, ellipse(0, 4, 31.6, 35.6, 44), .1, .55, '#d2cfc6', { bottom: true, top: false }); parapet(b, ellipse(0, 4, 31.6, 35.6, 44), .1, .55, '#d2cfc6', { t: 1.2 });
  const s = v => sqrt(max(0, 1 - v ** 2.3));
  const pebble = (u, v) => { const a = PI * u, q = s(v); return [-17 * cos(a) * q * (1 + .07 * sin(a) * sin(2 * a)), .2 + 11.4 * sin(a) ** .86 * q, -2 - 17.5 * v + 5.2 * sin(a) ** 1.4 * (1 - v) + 1.2 * cos(a) * (1 - v)]; };
  sheet(b, (u, v) => pebble(1 - u, min(v, .995)), 30, 14, (u, v) => (v < .04 ? '#f2f1ec' : '#e3e2dc'), { thick: .7, underHex: '#c9ad82' });
  // timber battens on the inside
  for (let k = 1; k < 7; k++) tube(b, Array.from({ length: 21 }, (_, i) => { const [x, y, z] = pebble(.04 + .92 * i / 20, k / 8); return [x * .945, .2 + (y - .2) * .925, z + .5]; }), .11, k % 2 ? '#a98454' : '#ffe2ad', { sides: 4, bucket: k % 2 ? WALL : LIT });
  const stage = Array.from({ length: 21 }, (_, i) => { const a = PI * i / 20; return [15.4 * cos(a), -4 + 9.5 * sin(a)]; }); prism(b, [...stage, [-14.5, -9], [-8, -16.5], [8, -16.5], [14.5, -9]], -2, 1.5, '#8c8a84', { roofHex: '#9a7c55' });
  for (const x of [-15.6, 15.6]) box(b, x - 1, x + 1, -1, 1.6, -2, 3.8, '#3c4144');
  // rows of seats, two aisles
  const rows = 12; for (let k = 0; k < rows; k++) {
    const r = 15.5 + k * 1.45, y = .55 + k * .2, blocks = [[.16, .35], [.37, .63], [.65, .84]];
    for (const [a0, a1] of blocks) { const n = 7, arc = R => Array.from({ length: n }, (_, i) => { const a = PI * lerp(a0, a1, i / (n - 1)); return [R * cos(a), -4 + R * sin(a)]; });
      const P = [...arc(r + 1.45), ...arc(r).reverse()]; prism(b, P, .3, y, '#aeaba1'); const S = [...arc(r + .95), ...arc(r + .45).reverse()]; prism(b, S, y, y + .42, '#8b6b48', { roofHex: '#a4835a' }); }
  }
  // footbridge to the lakeside plaza
  box(b, -4, 4, 38, 62, -.1, .5, '#b9b6ac', { bottom: true }); for (const z of [44, 53]) for (const x of [-3, 3]) box(b, x - .4, x + .4, z - .4, z + .4, -7, -.1, '#8f8d86', { top: false });
  for (const x of [-3.8, 3.8]) { tube(b, [[x, 1.55, 38], [x, 1.55, 62]], .05, '#6d7274', { sides: 4 }); tube(b, [[x, 1, 38], [x, 1, 62]], .03, '#6d7274', { sides: 3 }); for (let z = 38; z <= 62; z += 2) box(b, x - .04, x + .04, z - .04, z + .04, .5, 1.55, '#6d7274'); }
  const rail = ellipse(0, 4, 30.6, 34.6, 48).filter(([x, z]) => z < 37 || abs(x) > 6); const i0 = rail.findIndex(([x, z], i) => { const p = rail[(i + rail.length - 1) % rail.length]; return hypot(x - p[0], z - p[1]) > 8; }), R = [...rail.slice(i0), ...rail.slice(0, i0)];
  for (const y of [1.15, 1.65]) tube(b, R.map(([x, z]) => [x, y, z]), .04, '#6d7274', { sides: 3 }); for (const [x, z] of R) box(b, x - .05, x + .05, z - .05, z + .05, .5, 1.65, '#6d7274');
  for (const [x, z] of [[-24, 17], [24, 17], [-27, 0], [27, 0]]) { tube(b, [[x, .4, z], [x, 6.4, z]], .09, '#5b6063', { sides: 6 }); box(b, x - .35, x + .35, z - .35, z + .35, 6.4, 6.65, '#fff0cf', { bucket: LIT, bottom: true }); }
  await finishSite(b, { group, id: 'lake-sejong-park', name: '세종호수공원 수상무대 광장', en: 'Sejong Lake Park Floating Stage Plaza', gu, enGu, lat: 36.4989, lon: 127.27315, ry: -PI / 2, town: false,
    footprint: [...ellipse(0, 4, 32, 36, 30, -PI * 1.42, PI * .42), [5, 62], [-5, 62]], coll: [{ pts: [[-15.5, -4], [-14.5, -9], [-8, -18.5], [8, -18.5], [14.5, -9], [15.5, -4]].flat(), h: 9 }, { pts: stage.filter((_, i) => i % 4 === 0).flat().map(v => +v.toFixed(1)), h: 1.5 }],
    notes: 'Documented: a stage island on the lake shaped after a pebble of the Geum river, with 672 seats (https://www.telltrip.com/domestic-travel/sejong-lake-park-spring-flower-trail/). The map used here has no outline of the island, so its position off the west shore, its size, the shell height and opening, seating plan, footbridge and colours are estimates. No imagery or logos.' });
};

// ---------------------------------------------------------------------------------------------------------------------
// Ieung Bridge: a ring of two decks on a white steel tube truss over the Geum river. Radius and centre fitted to the mapped path.
sites['sejong-ieung-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 27, emissive: [.75, .74, .7], waterOpts: { rough: .1, metal: .4 } });
  const R = 235, N = 96, up = 14.2, low = 8.4, white = '#dfe2e2', deck = '#a99c86', cyc = '#8d5f4f', edge = '#c9cdcd';
  const at = (i, r, y) => { const a = i / N * 2 * PI; return [r * cos(a), y, r * sin(a)]; };
  const band = (r0, r1, y0, y1, top, side) => { for (let i = 0; i < N; i++) {
    b.pushQuad(WALL, at(i, r0, y1), at(i + 1, r0, y1), at(i + 1, r1, y1), at(i, r1, y1), top); b.pushQuad(WALL, at(i, r1, y0), at(i + 1, r1, y0), at(i + 1, r0, y0), at(i, r0, y0), side);
    b.pushQuad(WALL, at(i + 1, r1, y0), at(i, r1, y0), at(i, r1, y1), at(i + 1, r1, y1), side); b.pushQuad(WALL, at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r0, y1), at(i, r0, y1), side); } };
  band(R - 6, R + 6, up - .7, up, deck, edge); band(R - 3.5, R + 3.5, low - .5, low, cyc, edge);
  for (let i = 0; i < N; i++) for (const [r0, r1, h] of [[R - .15, R + .15, '#e8e4d8']]) b.pushQuad(WALL, at(i, r0, up + .02), at(i + 1, r0, up + .02), at(i + 1, r1, up + .02), at(i, r1, up + .02), h);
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
  // observation tower on the outside of the ring, north side
  const tx = 0, tz = -(R + 13), Y = 34;
  prism(b, rect(tx - 4, tx + 4, tz + 2, tz + 8.5), up - .7, up, deck, { bottom: true }); prism(b, ellipse(tx, tz, 3, 3, 16), -9, up + 14, '#cfd3d3', { top: false });
  prism(b, ellipse(tx, tz, 6.2, 6.2, 24), up + 12.6, up + 13.3, white, { bottom: true, roofHex: deck }); prism(b, ellipse(tx, tz, 5.6, 5.6, 24), up + 13.3, up + 16.4, '#6f8c98', { bucket: GLASS, top: false });
  prism(b, ellipse(tx, tz, 6.6, 6.6, 24), up + 16.4, up + 17, white, { bottom: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; tube(b, [[tx + 5.7 * cos(a), up + 13.2, tz + 5.7 * sin(a)], [tx + 5.7 * cos(a), up + 16.5, tz + 5.7 * sin(a)]], .1, white, { sides: 4 }); }
  tube(b, Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 6 * PI + PI / 2, h = i / 72; return [tx + 4.4 * cos(a), up + .4 + 12.4 * h, tz + 4.4 * sin(a)]; }), .45, white, { sides: 4 });
  tube(b, [[tx, up + 17, tz], [tx, Y, tz]], .16, white, { sides: 6 });
  // way down to the south bank (mapped path from the ring at local 133, 198)
  { const p = [R * cos(.98) + 2, R * sin(.98) + 5], q = [172, 276], f = wallFrame(p, q), h = u => lerp(up, 1.5, u / f.L), n = 10;
    for (let i = 0; i < n; i++) { const u0 = i * f.L / n, u1 = u0 + f.L / n, A = f.at(u0, h(u0), 3), B = f.at(u1, h(u1), 3), C = f.at(u1, h(u1), -3), D = f.at(u0, h(u0), -3), d = v => [v[0], v[1] - .8, v[2]];
      b.pushQuad(WALL, A, B, C, D, deck); b.pushQuad(WALL, d(D), d(C), d(B), d(A), edge); b.pushQuad(WALL, d(A), d(B), B, A, edge); b.pushQuad(WALL, d(C), d(D), D, C, edge); }
    for (const s of [-2.9, 2.9]) { tube(b, [f.at(0, up + 1.2, s), f.at(f.L, 2.7, s)], .05, '#8a9092', { sides: 4 }); for (let i = 0; i <= 20; i++) tube(b, [f.at(i * f.L / 20, h(i * f.L / 20), s), f.at(i * f.L / 20, h(i * f.L / 20) + 1.2, s)], .04, '#8a9092', { sides: 3 }); }
    for (const u of [18, 40, 62]) { const v = f.at(u, 0, 0); prism(b, ellipse(v[0], v[2], .9, .9, 10), -9, h(u) - .7, '#c0c0ba', { top: false }); } const v = f.at(f.L, 0, 0); prism(b, ellipse(v[0], v[2], 3.2, 3.2, 12), -9, 1.4, '#b3b1a8'); }
  const M = 24, ringPts = r => Array.from({ length: M + 1 }, (_, i) => { const a = i / M * 2 * PI * .998; const q = r > R && i === 18 ? r + 11 : r; return [q * cos(a), q * sin(a)].map(v => +v.toFixed(1)); }); // 18: room for the tower
  await finishSite(b, { group, id: 'sejong-ieung-bridge', lines: true, name: '금강보행교 (이응다리)', en: 'Geumgang Pedestrian Bridge (Ieung Bridge)', gu, enGu, lat: 36.483648, lon: 127.28581, ry: 0, town: false, near: 2600, h: 34, clear: 0,
    footprint: [...ringPts(R + 8), ...ringPts(R - 8).reverse()], coll: [...piers.map(([x, , z]) => [x - .7, x + .7, z - .7, z + .7, 6.5].map(v => +v.toFixed(1))), [-3, 3, -R - 16, -R - 10, 28]],
    notes: 'Centre and radius (235 m) fitted to the mapped ring path. Documented: a ring bridge of 1,446 m over the Geum river, about 460 m across, walking on the upper deck and bicycles below, on a steel tube truss (https://www.asiae.co.kr/en/article/2021011210291282585, https://www.news-wa.com/article/travel/tour-korea/2026/11/28/20261128500011). Deck heights and widths, truss panels, pier count and form, the observation tower and its place, the ramp and colours are estimates. No imagery or logos.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
