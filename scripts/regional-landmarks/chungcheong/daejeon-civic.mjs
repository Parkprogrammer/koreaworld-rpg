// Daejeon Dunsan civic centre, Dunsan Grand Park museums and the university hospital. Outlines and headings come from the mapped
// buildings, floors from public records. What the records leave open (facade rhythm, roof plant, colours) is estimated and noted.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, tube, sheet, letters, stairs, flagpole, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const pts = P => P.flat().map(v => +v.toFixed(2));
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);
// Every edge of an outline as a wall frame.
const edges = P => { const Q = outward(P); return Q.map((p, i) => wallFrame(p, Q[(i + 1) % Q.length])); };
// Joints of stone cladding or panels: thin darker lines on the long edges.
function joints(b, P, ys, hex, minEdge = 6) { for (const f of edges(P)) if (f.L > minEdge) for (const y of ys) pane(b, f, 0, f.L, y, y + .07, .03, hex); }
// Stone piers in front of the windows of an outline, one every step metres.
function piers(b, P, y0, y1, step, w, d, hex, minEdge = 8) {
  for (const f of edges(P)) if (f.L > minEdge) { const n = Math.round((f.L - w) / step); for (let i = 0; i <= n; i++) { const u = w / 2 + (f.L - w) * i / n; rib(b, f, u - w / 2, u + w / 2, y0, y1, 0, d, hex, { under: false }); } }
}
// Roof plant: louvred boxes with a coping.
function plant(b, x0, x1, z0, z1, y, h, hex = '#9b9e9d', dark = '#6f7476') {
  const P = rect(x0, x1, z0, z1); prism(b, P, y, y + h, hex);
  for (const f of edges(P)) for (let v = y + .5; v < y + h - .5; v += .7) pane(b, f, .5, f.L - .5, v, v + .25, .04, dark);
}
// Glass doors with frames in a wall facing +z.
function doors(b, x0, x1, z, h = 2.6, hex = '#e4d3a4') {
  const f = wallFrame([x1, z], [x0, z]), n = Math.max(2, Math.round((x1 - x0) / 1.2));
  pane(b, f, 0, f.L, 0, h, .12, hex, LIT);
  for (let i = 0; i <= n; i++) pane(b, f, Math.max(0, f.L * i / n - .05), Math.min(f.L, f.L * i / n + .05), 0, h, .17, '#4d5356');
  rib(b, f, -.2, f.L + .2, h, h + .25, 0, .3, '#5b6164');
}

// City hall: two 21 storey slabs side by side, joined by a recessed glass core and a bridge at the top, on a wide podium.
sites['civic-daejeon-city-hall'] = async () => {
  const b = createHeritageBuilder({ seed: 11, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
  const wall = '#c9c4b8', shade = '#a5a198', glass = '#40596a', roof = '#8b8f8d';
  const pod = [[-75, 15.2], [-33.7, 15.2], [-33.7, 20.9], [46.1, 15.1], [46.1, 4.3], [62.9, 4.3], [62.1, -37.3], [-74.9, -37.8]];
  prism(b, pod, -5, 13.2, wall, { roofHex: roof });
  windowsAll(b, pod, { y0: .4, floors: 3, fh: 4.1, bay: 4, style: 'ribbon', sill: .7, head: .7, glass, frame: shade, lit: .45 });
  piers(b, pod, -2, 13.2, 8, 1, .4, wall);
  parapet(b, pod, 13.2, 1.1, wall, { copeHex: shade });
  for (const [x0, x1] of [[-64, -15], [3, 52]]) {
    const P = rect(x0, x1, -23, 3), m = (x0 + x1) / 2;
    prism(b, P, 13.2, 86, wall, { roofHex: roof });
    windowsAll(b, P, { y0: 14, floors: 18, fh: 3.9, bay: 4.1, style: 'ribbon', sill: 1, head: .75, glass, frame: shade, lit: .3 });
    piers(b, P, 13.2, 85.4, 8.2, 1.1, .5, wall);
    // the glazed strip in the middle of both long faces, floor to floor, from the podium to the crown
    for (const f of [wallFrame([m + 4, 3], [m - 4, 3]), wallFrame([m - 4, -23], [m + 4, -23])]) {
      rib(b, f, -.4, f.L + .4, 13.2, 87.6, 0, .9, '#5d7582', { bucket: GLASS });
      for (let k = 0; k < 19; k++) pane(b, f, -.4, f.L + .4, 13.6 + k * 3.9, 14.3 + k * 3.9, .95, '#cfd2d1');
      for (let i = 1; i < 4; i++) pane(b, f, f.L * i / 4 - .06, f.L * i / 4 + .06, 13.2, 87.6, .97, '#cfd2d1');
    }
    // crown: a dark recess under a projecting cornice
    prism(b, inset(P, -1.2), 86, 88.6, '#5f676b');
    prism(b, inset(P, .5), 88.6, 89.8, wall, { bottom: true, roofHex: roof });
    plant(b, m - 14, m + 14, -16, -4, 89.8, 3.4);
  }
  const core = rect(-15, 3, -18, -2);
  prism(b, core, 13.2, 78, '#5d7480', { bucket: GLASS });
  for (const f of [wallFrame([3, -2], [-15, -2]), wallFrame([-15, -18], [3, -18])]) {
    for (let k = 0; k < 17; k++) { pane(b, f, 0, f.L, 13.4 + k * 3.8, 14 + k * 3.8, .06, '#d5d8d8'); if (k % 2 === 0) pane(b, f, 6.2, 11.8, 14.2 + k * 3.8, 16.9 + k * 3.8, .05, '#93a6ad', LIT); }
    for (let i = 0; i <= 6; i++) rib(b, f, Math.max(0, i * 3 - .1), Math.min(f.L, i * 3 + .1), 13.2, 78, 0, .35, '#d5d8d8', { under: false });
  }
  const top = rect(-15, 3, -20, 0);
  prism(b, top, 78, 88.4, wall, { bottom: true, roofHex: roof });
  for (const f of [wallFrame([3, 0], [-15, 0]), wallFrame([-15, -20], [3, -20])]) pane(b, f, .8, f.L - .8, 78.8, 81.6, .05, '#8fa2aa', LIT);
  letters(b, '대전광역시', { x: -6, y: 83.4, z: 0, h: 2.7, bucket: LIT, hex: '#4f7d8c', depth: .3, weight: .13 });
  // south entrance: a flat canopy on round columns, wide steps, flagpoles, bollards
  box(b, -24, 14, 13, 28, 5.6, 6.7, '#d8d6cf', { bottom: true });
  for (const x of [-22, -13, 3, 12]) tube(b, [[x, -4, 26.4], [x, 5.6, 26.4]], .45, wall, { sides: 10 });
  box(b, -26, 16, 14, 29, -5, .02, '#b3afa6'); stairs(b, -26, 16, 29, -1.2, .02, '#b8b4aa');
  doors(b, -18, -8, 19.8, 2.8); doors(b, -4, 6, 18.8, 2.8);
  for (let i = 0; i < 5; i++) flagpole(b, 24 + i * 2.6, 27, 12, ['#f4f4f2', '#dfe8f4', '#f4f4f2', '#cfe5d4', '#f4f4f2'][i]);
  for (let i = 0; i < 9; i++) tube(b, [[-25 + i * 5, -2, 33], [-25 + i * 5, .7, 33]], .13, '#77797a', { sides: 6 });
  await finishSite(b, { group: 'daejeon-civic', id: 'civic-daejeon-city-hall', name: '대전광역시청', en: 'Daejeon Metropolitan City Hall', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.350415, lon: 127.385031, ry: 0, footprint: [[-76, -39], [63.5, -39], [64, 5.5], [47.5, 5.5], [47.5, 30], [-76, 30]], coll: [{ pts: pts(pod), h: 13.2 }, [-64, 52, -23, 3, 86]],
    notes: 'Podium outline and heading are the mapped building. Two basement and 21 upper floors, each split into an east and a west side with the shared part between them, and public rooms on floors 2, 3 and 20: city floor guide, https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=1848. Tower widths, height, crown, window rhythm, colours, entrance canopy and night lighting are estimates. Hand-drawn lettering, no imagery or logos.' });
};

// Government complex: four square towers of 20 floors standing on their corners around a central hall.
sites['daejeon-government-complex'] = async () => {
  const b = createHeritageBuilder({ seed: 23, emissive: [.74, .62, .4], waterOpts: { rough: .18, metal: .3 } });
  const wall = '#b9b8b3', shade = '#94948f', glass = '#3a4f5c', roof = '#85898a';
  const T = [ // mapped outlines
    [[-41.1, -73.1], [-10.7, -42.7], [-40, -13.4], [-70.4, -43.8]], [[39.3, -72], [69.6, -40.9], [39.9, -11.9], [9.5, -43.1]],
    [[-40.4, 11.2], [-10, 42.3], [-39.7, 71.3], [-70.1, 40.2]], [[40, 12.3], [70.7, 43], [41.4, 72.4], [10.6, 41.6]]];
  const hall = [[.3, -33.1], [33.1, .6], [-.2, 33], [-33, -.6]];
  T.forEach((P, k) => {
    prism(b, P, -12, 88, wall, { roofHex: roof });
    parapet(b, P, 88, 1.4, shade);
    for (const f of edges(P)) {
      const at = u => { const p = f.at(u, 0, 0); return [p[0], p[2]]; }, m = f.L / 2;
      // a stone face with ribbon windows on both sides of a recessed looking dark glass strip
      for (const [a, c] of [[2.6, m - 4.2], [m + 4.2, f.L - 2.6]]) {
        windows(b, at(a), at(c), { y0: 10, floors: 18, fh: 4.2, bay: 4.1, margin: 0, style: 'ribbon', sill: 1.05, head: .95, glass, frame: shade, lit: .28 });
        for (let i = 1; i < 3; i++) pane(b, f, a + (c - a) * i / 3 - .35, a + (c - a) * i / 3 + .35, 10, 86, .16, wall);
      }
      pane(b, f, m - 3.4, m + 3.4, 8.6, 88, .1, '#4c6472', GLASS);
      for (let i = 0; i < 19; i++) pane(b, f, m - 3.4, m + 3.4, 9.6 + i * 4.2, 10.3 + i * 4.2, .14, '#7e898d');
      for (const u of [m - 3.6, m + 3.6]) rib(b, f, u - .45, u + .45, 6, 89.4, 0, .7, wall, { under: false });
      // ground floors: tall glass behind stone piers
      pane(b, f, 2.6, f.L - 2.6, .3, 7.6, .06, '#465c68', GLASS); pane(b, f, m - 3, m + 3, .3, 3.4, .12, '#d9c99c', LIT);
      for (let i = 0; i <= 6; i++) { const u = 2.6 + (f.L - 5.2) * i / 6; rib(b, f, u - .6, u + .6, -3, 8.4, 0, .8, wall, { under: false }); }
      rib(b, f, 2, f.L - 2, 7.6, 8.8, 0, 1, shade);
    }
    // crown: set back plant floor with louvres, under a thin slab
    const S = inset(P, -6); prism(b, S, 88, 93.6, '#7c8284');
    for (const f of edges(S)) for (let y = 89.2; y < 93; y += .8) pane(b, f, .8, f.L - .8, y, y + .3, .05, '#5b6265');
    prism(b, inset(P, -5), 93.6, 94.6, wall, { bottom: true, roofHex: roof });
    if (k < 2) { const cx = (P[0][0] + P[2][0]) / 2, cz = (P[0][1] + P[2][1]) / 2; tube(b, [[cx, 94, cz], [cx, 104, cz]], .14, '#c6c9ca', { sides: 5 }); }
  });
  // central hall: stone below, stepped glass roof above
  prism(b, hall, -12, 14, wall, { roofHex: roof });
  windowsAll(b, hall, { y0: .6, floors: 3, fh: 4.4, bay: 3.2, style: 'curtain', glass: '#4a6370', frame: '#bfc2c0', lit: .5 });
  parapet(b, hall, 14, 1, shade);
  const h1 = inset(hall, -6), h2 = inset(hall, -20), Q1 = outward(h1), Q2 = outward(h2);
  prism(b, h1, 14, 19, '#5f7885', { bucket: GLASS, top: false });
  Q1.forEach((p, i) => { const j = (i + 1) % 4, q = Q1[j], r = Q2[j], s = Q2[i];
    b.pushQuad(GLASS, [q[0], 19, q[1]], [p[0], 19, p[1]], [s[0], 26, s[1]], [r[0], 26, r[1]], '#6d8793');
    for (let k = 0; k <= 5; k++) { const t = k / 5, L = (a, c) => a + (c - a) * t; tube(b, [[L(p[0], q[0]), 14, L(p[1], q[1])], [L(p[0], q[0]), 19.05, L(p[1], q[1])], [L(s[0], r[0]), 26.05, L(s[1], r[1])]], .14, '#c9cccb', { sides: 4 }); } });
  flat(b, h2, 26, '#8d9294');
  // covered links from the hall to the four towers
  for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const m = [a * 22, c * 22], u = [a * .7071, c * .7071], v = [-u[1], u[0]], g = (s, t) => [m[0] + u[0] * s + v[0] * t, m[1] + u[1] * s + v[1] * t], P = [g(-9, -5), g(9, -5), g(9, 5), g(-9, 5)];
    prism(b, P, -12, 9, wall, { roofHex: roof }); windowsAll(b, P, { y0: .5, floors: 2, fh: 4, bay: 2.6, style: 'curtain', glass: '#4a6370', frame: '#bfc2c0', lit: .5, minEdge: 12 });
  }
  // south forecourt between two towers: low walls with the name, flags
  box(b, -8, 8, 58.2, 59.4, -12, 1.7, '#8f8c85'); letters(b, '정부대전청사', { y: .35, z: 59.4, h: 1, hex: '#efece2', depth: .08 });
  for (let i = 0; i < 5; i++) flagpole(b, -7 + i * 3.4, 56, 13, ['#dfe8f4', '#f4f4f2', '#f4f4f2', '#cfe5d4', '#dfe8f4'][i]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tube(b, [[s * 4.5, -4, 36 + i * 4], [s * 4.5, .75, 36 + i * 4]], .14, '#77797a', { sides: 6 });
  await finishSite(b, { group: 'daejeon-civic', id: 'daejeon-government-complex', name: '정부대전청사', en: 'Government Complex Daejeon', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.361268, lon: 127.384903, ry: 0, footprint: [[-41, -75], [0, -45], [41, -75], [73, -42], [40, 0], [73, 43], [41, 75], [9, 60.5], [-9, 60.5], [-41, 75], [-73, 41], [-40, 0], [-73, -43]],
    coll: [...T.map(P => ({ pts: pts(P), h: 90 })), { pts: pts(hall), h: 19 }], notes: 'The four towers and the hall between them stand on their mapped outlines, turned 45 degrees to the streets. Four main buildings of 20 floors, completed in December 1997: https://en.wikipedia.org/wiki/Government_Complex,_Daejeon. Grey exterior: https://m.go.seoul.co.kr/news/2018/01/29/20180129029004. About 95 m is the height of the map data. Facade rhythm, crown, hall roof, links, colours of glass and the forecourt wall are estimates. Hand-drawn lettering, no emblems.' });
};

// Arts centre: a long glazed lobby under a swept metal roof, with the stage tower of the large hall and a second, smaller hall behind.
sites['arts-daejeon-center'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.86, .66, .4], waterOpts: { rough: .12, metal: .3 } });
  const wall = '#cbc6ba', shade = '#a29d92', metal = '#a7adb0', glass = '#4b626d', roof = '#8d9190';
  const P = [[-43, 56.4], [-41.3, 45.9], [-55.6, 45.8], [-42.4, 22.6], [-38.3, -1.9], [-38.6, -19.6], [-45.4, -26.4], [.1, -55.8], [10.2, -64.8], [32.5, -54.9], [93, -54.2], [66.1, -22.9], [66.3, 34.8], [18.5, 39.4], [18.2, 56.2]];
  prism(b, P, -14, 10.4, wall, { roofHex: roof });
  joints(b, P, [2.2, 4.4, 6.6, 8.8], shade); parapet(b, P, 10.4, .9, shade);
  // glazing on the south and east sides, narrow windows elsewhere
  const G = outward(P);
  G.forEach((p, i) => { const q = G[(i + 1) % G.length], f = wallFrame(p, q); if (f.L < 12) return;
    const n = [(q[1] - p[1]) / f.L, -(q[0] - p[0]) / f.L];
    if (n[1] > .8 || n[0] > .8) windows(b, p, q, { y0: .3, floors: 2, fh: 4.7, bay: 2.6, style: 'curtain', glass, frame: '#d2d5d4', fin: .14, finDepth: .3, lit: .65 });
    else windows(b, p, q, { y0: .4, floors: 2, fh: 4.7, bay: 5.2, gap: 3.6, sill: 1.1, head: 1, glass, frame: shade, lit: .25 }); });
  // large hall: auditorium, stage tower
  const house = rect(-33, 13, -8, 34), fly = rect(-30, 10, -36, -8);
  prism(b, house, 10.4, 21, wall, { roofHex: roof }); joints(b, house, [12.6, 14.8, 17, 19.2], shade);
  prism(b, fly, 10.4, 32, '#bdb8ad', { roofHex: roof }); joints(b, fly, [13, 16, 19, 22, 25, 28], shade); parapet(b, fly, 32, 1, shade);
  plant(b, -22, 2, -30, -16, 32, 2.6);
  // smaller hall
  const small = rect(26, 58, -40, 12); prism(b, small, 10.4, 19.5, '#bdb8ad', { roofHex: roof }); joints(b, small, [12.6, 14.8, 17], shade); parapet(b, small, 19.5, .9, shade); plant(b, 34, 50, -32, -18, 19.5, 2.4);
  // the roof: one metal shell that rises from the lobby eaves over the auditorium to the stage tower, curved along its length
  const R = (u, v) => { const x = -47 + 72 * u, z = 63 - 70.5 * v, s = Math.sin(Math.PI * u); return [x, 13 + 3.4 * s + 10.5 * Math.sin(v * Math.PI / 2) + 1.2 * s * v, z + 4 * s * (1 - v)]; };
  sheet(b, R, 24, 12, (u, v) => (Math.round(u * 24) % 3 ? metal : '#959ca0'), { thick: .7, underHex: '#d9d7d0' });
  // glazed gap between the wall below and the shell
  const g = []; for (let i = 0; i <= 12; i++) { const u = .06 + .84 * i / 12, x = -47 + 72 * u, s = Math.sin(Math.PI * u), v = .1; g.push([x, 56, 13 + 3.4 * s + 10.5 * Math.sin(v * Math.PI / 2) - .85]); }
  for (let i = 0; i < 12; i++) { const a = g[i], c = g[i + 1]; b.pushQuad(i % 3 ? GLASS : LIT, [a[0], 10.4, 56], [c[0], 10.4, 56], [c[0], c[2], 56], [a[0], a[2], 56], i % 3 ? '#5d7682' : '#cbb98d'); }
  for (let i = 0; i <= 8; i++) { const u = .05 + .9 * i / 8, p = R(u, .04); tube(b, [[p[0], -14, p[2]], [p[0], p[1] - .6, p[2]]], .42, '#dcdad3', { sides: 10 }); }
  // the terrace and its steps
  box(b, -46, 21, 56, 70, -14, .02, '#aaa69d'); stairs(b, -40, 15, 70, -4, .02, '#b5b1a7');
  for (const x of [-32, -19, -6]) doors(b, x, x + 7, 56.35, 2.9);
  letters(b, '대전예술의전당', { x: 44, y: 11.75, z: 36.6, h: 1.8, bucket: LIT, hex: '#5d6a70', depth: .25, dir: [.9954, -.0958] });
  prism(b, [[32, 37.75], [56, 35.44], [56, 34.9], [32, 37.2]], 10.4, 14, '#dedbd3');
  await finishSite(b, { group: 'daejeon-civic', id: 'arts-daejeon-center', name: '대전예술의전당', en: 'Daejeon Arts Center', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.366591, lon: 127.383584, ry: 0, town: false, yOff: 1, footprint: [[-47, 74], [-47, 47.5], [-59, 47.5], [-40, -2], [-40, -18], [-48, -27], [10, -67], [33, -56.5], [96, -56], [68, -22], [68, 37], [20, 41], [22, 74]],
    coll: [{ pts: pts(P), h: 10.4 }, [-33, 13, -36, 34, 21]], notes: 'Stands on the mapped outline. A 1,546 seat hall with a full stage and a 634 seat second hall: https://www.daejeon.go.kr/english/EngContentsHtmlView.do?menuSeq=7049. No published text describes the exterior, so the massing of the halls, the swept roof, glazing, columns, entrance side, heights and colours are estimates from that programme and the outline. Hand-drawn lettering, no imagery.' });
};

// Museum of art: pale stone galleries around a glazed lobby, with skylights on the roof.
sites['daejeon-museum-of-art'] = async () => {
  const b = createHeritageBuilder({ seed: 41, emissive: [.84, .7, .46], waterOpts: { rough: .14, metal: .25 } });
  const wall = '#d6d2c8', shade = '#aeaaa0', glass = '#4a616c', roof = '#9a9d9b';
  const P = [[39.4, 19.3], [39.5, 30.3], [15.8, 30], [16, 22.8], [5, 19.6], [-34, 19.4], [-40.9, -2.4], [-30.3, -2.3], [-19.7, -9.5], [-19.6, -16.4], [-44.5, -16.3], [-44.6, -31.5], [42, -30.9], [42, -16.1], [33.6, -16.3]];
  prism(b, P, -14, 11.5, wall, { roofHex: roof });
  joints(b, P, [1.4, 2.8, 4.2, 5.6, 7, 8.4, 9.8], shade); parapet(b, P, 11.5, 1, wall, { copeHex: shade });
  // three gallery blocks above the base
  for (const [x0, x1, z0, z1, y] of [[-29, -5, -1, 17.5, 16.5], [16.8, 32.6, -14, 28.8, 18], [-42, 12, -30, -18, 15.5]]) {
    const Q = rect(x0, x1, z0, z1); prism(b, Q, 11.5, y, '#cdc8bd', { roofHex: roof }); joints(b, Q, [12.9, 14.3, 15.7], shade); parapet(b, Q, y, .7, shade);
    const long = x1 - x0 > z1 - z0, n = Math.max(3, Math.floor((long ? x1 - x0 : z1 - z0) / 5)); // saw-tooth skylights
    for (let i = 0; i < n; i++) { const L = long ? x1 - x0 : z1 - z0, a = (long ? x0 : z0) + 1.5 + (L - 3) * i / n, c = a + (L - 3) / n * .62;
      const q = long ? rect(a, c, z0 + 2.5, z1 - 2.5) : rect(x0 + 2.5, x1 - 2.5, a, c); prism(b, q, y, y + 1.5, '#7d95a0', { bucket: GLASS, roofHex: '#8fa6b0' }); }
  }
  // lobby: a glass drum front between the two blocks, under a round slab
  const D = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [5.4 + 11 * Math.cos(a), 18 + 9.5 * Math.sin(a)]; }), drum = [...D, [-5.6, 10], [16.4, 10]];
  prism(b, drum, -14, 12.4, '#5b7480', { bucket: GLASS, roofHex: roof });
  const fr = '#d9dbd9'; for (let i = 0; i < 12; i++) { const f = wallFrame(D[i + 1], D[i]), out = f.at(f.L / 2, 0, 1), s = (out[0] - 5.4) ** 2 + (out[2] - 18) ** 2 > ((D[i][0] - 5.4) ** 2 + (D[i][1] - 18) ** 2), F = s ? f : wallFrame(D[i], D[i + 1]);
    rib(b, F, -.09, .09, 0, 12.4, 0, .22, fr); for (const y of [3.3, 6.6, 9.9]) pane(b, F, 0, F.L, y, y + .2, .08, fr); if (i % 2) pane(b, F, .1, F.L - .1, 3.6, 6.5, .05, '#cfbd90', LIT); }
  prism(b, Array.from({ length: 20 }, (_, i) => { const a = Math.PI * i / 10; return [5.4 + 13 * Math.cos(a), 17.5 + 11.6 * Math.sin(a)]; }), 12.4, 13.3, '#e2dfd6', { bottom: true, roofHex: roof });
  // windows: tall slots in the stone
  for (const [p, q] of [[[-8, 19.5], [-32, 19.4]], [[41.9, -18], [41.9, -29]], [[-40, -31.5], [38, -30.95]]]) { const f = wallFrame(p, q), n = Math.round(f.L / 5); for (let i = 0; i < n; i++) { const u = f.L * (i + .5) / n; pane(b, f, u - .7, u + .7, 1.6, 9.2, .06, glass, i % 3 ? GLASS : LIT); rib(b, f, u - .95, u - .7, 1.4, 9.4, 0, .25, shade); rib(b, f, u + .7, u + .95, 1.4, 9.4, 0, .25, shade); } }
  letters(b, '대전시립미술관', { x: 27.7, y: 8, z: 30.16, h: 1.7, hex: '#4b4f50', depth: .2 });
  windows(b, [38.3, 30.25], [17.2, 30], { y0: .2, floors: 1, fh: 5.2, bay: 2.4, style: 'curtain', glass, frame: fr, lit: .6 });
  // plaza in front of the lobby
  box(b, -12, 15.5, 19.5, 36, -14, .02, '#b4afa4'); stairs(b, -12, 15.5, 36, -2.4, .02, '#bdb8ad');
  doors(b, 1.4, 9.4, 27.62, 2.8); box(b, -1, 11.8, 25, 32, 3.7, 4.1, '#e2dfd6', { bottom: true }); for (const x of [-.4, 11.2]) tube(b, [[x, 0, 31.4], [x, 3.7, 31.4]], .16, '#8b9092', { sides: 8 });
  await finishSite(b, { group: 'daejeon-civic', id: 'daejeon-museum-of-art', name: '대전시립미술관', en: 'Daejeon Museum of Art', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.366836, lon: 127.38572, ry: 0, town: false, yOff: -1, footprint: [[-46, -33], [43.5, -33], [43.5, 32], [17, 39], [-13, 39], [-36, 22], [-46, -3]],
    coll: [{ pts: pts(P), h: 11.5 }, { pts: pts(drum), h: 12.4 }], notes: 'Stands on the mapped outline. Opened on 15 April 1998 with about 8,400 m2 of floor and five exhibition halls: https://en.wikipedia.org/wiki/Daejeon_Museum_of_Art and https://encykorea.aks.ac.kr/Article/E0069284. No published text describes the exterior, so the stone colour, gallery blocks, skylights, round lobby front, heights and entrance side are estimates. Hand-drawn lettering, no artworks or imagery.' });
};

// Lee Ungno Museum: a low glazed box between long white walls, under a floating lattice roof, with courtyards.
sites['daejeon-leeungno-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 53, emissive: [.88, .74, .5], waterOpts: { rough: .08, metal: .2 } });
  const white = '#e6e4de', shade = '#bdbab2', glass = '#516a74', wood = '#9b8162';
  box(b, -29.5, 29.5, -16.5, 16.5, -14, .02, '#b9b5ab');
  // galleries: two glazed volumes and a stone-white core, a courtyard between them
  const A = rect(-24, 2, -11, 8), B = rect(11, 25, -11, 4), C = rect(2, 11, -11, -4);
  for (const [Q, y] of [[A, 6.4], [B, 6.4], [C, 5.2]]) { prism(b, Q, 0, y, white, { roofHex: '#cfcdc6' }); windowsAll(b, Q, { y0: .15, floors: 1, fh: y, bay: 1.9, style: 'curtain', glass, frame: '#eceae5', fin: .1, finDepth: .2, lit: .55, minEdge: 6 }); }
  // upper gallery set back from the long front
  const U = rect(-20, -2, -9, 3); prism(b, U, 6.4, 8.2, white, { roofHex: '#cfcdc6' });
  // long white walls that run past the glass, the walls and courts of a Korean house
  const W = [[-29.3, -7, 11.6, 12.1, 2.7], [13, 29.3, 7.6, 8.1, 5.2], [-29.3, -28.8, -16, 11.6, 4.4], [28.8, 29.3, -16, 7.6, 4.4], [-29.3, 14, -16.3, -15.8, 5.6], [6.8, 7.3, -3, 15.8, 7.6], [18, 29.3, -16.3, -15.8, 3.6]];
  for (const [x0, x1, z0, z1, y] of W) { box(b, x0, x1, z0, z1, -14, y, white); if (x1 - x0 > 3) { const f = wallFrame([x1, z1], [x0, z1]); for (let u = 3; u < f.L; u += 3) pane(b, f, u - .02, u + .02, 0, y, .02, shade); pane(b, f, 0, f.L, y / 2, y / 2 + .03, .02, shade); } }
  // roof: thin white slabs on slender columns, and over them the lattice that filters daylight
  const slab = (x0, x1, z0, z1, y) => { box(b, x0, x1, z0, z1, y, y + .35, '#efede8', { bottom: true }); };
  slab(-27, 5.5, -13.6, 10.4, 8.2); slab(8.5, 27.4, -13.2, 6.4, 7.2);
  for (const [x0, x1, z0, z1, y] of [[-27, 5.5, -13.6, 10.4, 8.95], [8.5, 27.4, -13.2, 6.4, 7.95]]) {
    for (let z = z0; z <= z1 + .01; z += (z1 - z0) / 16) box(b, x0, x1, z - .07, z + .07, y, y + .5, '#f1efea', { bottom: true });
    for (let x = x0; x <= x1 + .01; x += (x1 - x0) / Math.round((x1 - x0) / 5.4)) box(b, x - .12, x + .12, z0, z1, y - .45, y + .45, '#dedbd4', { bottom: false });
  }
  for (const [xs, z, y] of [[[-26.5, -20, -13.5, -7, -.5, 5], 9.9, 8.2], [[9, 15, 21, 27], 5.9, 7.2], [[-26.5, -20, -13.5, -7, -.5, 5], -13.1, 8.2], [[9, 15, 21, 27], -12.7, 7.2]]) for (const x of xs) tube(b, [[x, 0, z], [x, y, z]], .13, '#e9e7e1', { sides: 8 });
  // sun louvres of the south front
  for (let y = 5.2; y < 8; y += .42) box(b, -24, 2, 9.2, 9.55, y, y + .1, wood, { bottom: true });
  // water in the forecourt, entrance beside the high wall
  box(b, -27.5, -8, 12.8, 15.8, 0, .18, '#8f8c84'); flat(b, rect(-27.2, -8.3, 13.1, 15.5), .2, '#4e6a70', { bucket: GLASS });
  doors(b, -5, 1, 8.1, 2.7);
  letters(b, '이응노미술관', { x: 22, y: 3.4, z: 8.1, h: .95, hex: '#4a4c4c', depth: .08 });
  stairs(b, -6, 6.5, 16.5, -3.2, .02, '#bdb9af');
  // pines in the court and by the wall
  const pine = (x, z, h) => { tube(b, [[x, -1, z], [x + .3, h * .45, z + .15], [x - .1, h * .8, z]], .17, '#6e4f3c', { sides: 6 });
    for (const [dx, y, dz, r] of [[0, h, 0, 1.5], [1.1, h * .82, .5, 1.25], [-1, h * .74, -.5, 1.2]]) sheet(b, (u, v) => { const a = u * 2 * Math.PI, p = (v - .5) * Math.PI; return [x + dx - r * Math.cos(p) * Math.cos(a), y + r * .5 * Math.sin(p), z + dz + r * Math.cos(p) * Math.sin(a)]; }, 9, 4, (u, v) => (v > .5 ? '#4d6a45' : '#36503a')); };
  pine(10, 1, 7); pine(9.6, 11, 5.6); pine(27.6, 13.4, 6.2); pine(15.6, 14, 5); pine(-26.6, 5, 5);
  await finishSite(b, { group: 'daejeon-civic', id: 'daejeon-leeungno-museum', name: '이응노미술관', en: 'Lee Ungno Museum', gu: '대전 서구', enGu: 'Seo-gu, Daejeon',
    lat: 36.366902, lon: 127.387023, ry: 0, yOff: 1.5, footprint: rect(-30.5, 30.5, -17.5, 23), coll: [[-24, 2, -11, 8, 8.2], [2, 11, -11, -4, 5.2], [11, 25, -11, 4, 7.2], ...W],
    notes: 'Site outline from the map. Architect Laurent Beaudouin: https://en.wikipedia.org/wiki/Lee_Ungno_Museum. One basement and two upper floors, 1,139.87 m2 building area, 1,703.20 m2 of floor, mostly glazed walls, a lattice ceiling and a roof that filters daylight, walls and courtyards of the Korean house: https://junglim.com/en/?p=2367 and https://artsandculture.google.com/story/pwXBSDJCA1gHIw. White colour, heights, positions of the walls and courts, water and pines are estimates. Hand-drawn lettering, no artworks.' });
};

// University hospital, main building: a long ward block over a deep three storey base, front to the north.
sites['hospital-cnuh-daejeon'] = async () => {
  const b = createHeritageBuilder({ seed: 61, emissive: [.8, .76, .62], waterOpts: { rough: .16, metal: .25 } });
  const wall = '#d3cfc6', shade = '#a9a69e', band = '#8a9aa0', glass = '#42596a', roof = '#8e9291';
  const P = [[-62.8, 42.6], [-63.2, -3.7], [-52.9, -4], [-53.2, -22.1], [-14.2, -22.8], [-12.8, -35.9], [11.4, -34], [11.6, -16.1], [49.2, -17.7], [50, 10.6], [62.6, 10.6], [62.7, 24.4], [5.5, 27.1], [5.9, 41.5]];
  prism(b, P, -9, 14, wall, { roofHex: roof });
  windowsAll(b, P, { y0: .4, floors: 3, fh: 4.5, bay: 3.8, style: 'ribbon', sill: 1.1, head: .9, glass, frame: shade, lit: .55 }); parapet(b, P, 14, 1, shade);
  // wards: a long slab and a wing at right angles, six beds to a window bay
  const S = rect(-51, 48, -12, 9), W = rect(-51, -27, 9, 35);
  const F = { y0: 14.6, floors: 5, fh: 4.3, bay: 3.3, gap: .9, sill: 1.1, head: 1, glass, frame: '#e2dfd7', lit: .55 };
  prism(b, S, 14, 36.6, wall, { roofHex: roof }); prism(b, W, 14, 36.6, wall, { roofHex: roof });
  windows(b, [48, 9], [-27, 9], F); windows(b, [-51, -12], [48, -12], F); windows(b, [48, -12], [48, 9], F); windows(b, [-51, 35], [-51, -12], F); windows(b, [-27, 35], [-51, 35], F); windows(b, [-27, 9], [-27, 35], F);
  const L = [[-51, -12], [48, -12], [48, 9], [-27, 9], [-27, 35], [-51, 35]]; parapet(b, L, 36.6, 1.4, wall, { copeHex: shade });
  for (const f of edges(L)) for (let k = 0; k <= 5; k++) pane(b, f, 0, f.L, 14.1 + k * 4.3, 14.45 + k * 4.3, .05, band);
  // stair and lift tower at the corner, higher than the wards
  box(b, -28, -14, 5, 13.5, 14, 41, '#bfbab0', { roofHex: roof }); { const f = wallFrame([-17.5, 13.5], [-24.5, 13.5]); pane(b, f, 0, f.L, 15, 39.4, .06, '#5d7480', GLASS); for (let y = 18; y < 39; y += 4.3) pane(b, f, 0, f.L, y, y + .5, .1, '#d5d6d2'); pane(b, f, 3.35, 3.65, 15, 39.4, .11, '#d5d6d2'); }
  plant(b, 6, 34, -8, 4, 36.6, 3.6); plant(b, -46, -33, 14, 28, 36.6, 3);
  box(b, 3.5, 36.5, 8.2, 8.7, 36.6, 41.4, shade); letters(b, '충남대학교병원', { x: 20, y: 38.3, z: 8.7, h: 2.7, bucket: LIT, hex: '#3f7f8e', depth: .3, weight: .13 });
  // entrance in the corner of the base: glass lobby, wide canopy for cars, steps and ramp
  const lob = rect(5.9, 24, 24, 35); prism(b, lob, -9, 9.4, '#5f7784', { bucket: GLASS, roofHex: roof });
  windows(b, [24, 35], [5.9, 35], { y0: .1, floors: 2, fh: 4.6, bay: 2.4, margin: .1, style: 'curtain', glass: '#5b7480', frame: '#dcdedb', lit: .7 }); windows(b, [24, 24], [24, 35], { y0: .1, floors: 2, fh: 4.6, bay: 2.4, margin: .1, style: 'curtain', glass: '#5b7480', frame: '#dcdedb', lit: .7 });
  box(b, 4, 27, 34, 46, 4.9, 5.7, '#e3e1da', { bottom: true }); for (const x of [6, 15.5, 25]) tube(b, [[x, -7, 44.4], [x, 4.9, 44.4]], .4, '#d5d2ca', { sides: 10 });
  { const f = wallFrame([27, 46], [4, 46]); pane(b, f, .3, f.L - .3, 5.1, 5.5, .04, '#5f8f9b', LIT); }
  box(b, 5.9, 27, 35, 46.5, -9, .02, '#aeaba3'); stairs(b, 6, 27, 46.5, -2.2, .02, '#b8b5ad'); doors(b, 7.5, 13.5, 35.1, 2.8); doors(b, 16, 22, 35.1, 2.8);
  await finishSite(b, { group: 'daejeon-civic', id: 'hospital-cnuh-daejeon', name: '충남대학교병원', en: 'Chungnam National University Hospital', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.316853, lon: 127.415395, ry: Math.PI, yOff: -.6, footprint: [[-64.5, 44], [-64.5, -5.5], [-54.5, -5.5], [-54.5, -24], [-16, -24.3], [-14, -37.4], [12.8, -35.6], [13, -18], [50.6, -19.2], [51.2, 9.8], [61, 9.8], [61, 25.6], [27.6, 27], [27.6, 51], [5, 51], [5, 44]],
    coll: [{ pts: pts(P), h: 14 }, [5.9, 24, 24, 35, 9.4], [-51, 48, -12, 9, 38], [-51, -27, 9, 35, 38]], notes: 'The main building on its mapped outline. Eight floors above two basements and 46,643 m2 of floor, with outpatients, wards, intensive care and operating rooms: https://plus.cnu.ac.kr/Upl/kr/70y/20.pdf. The other hospital buildings stay as mapped blocks. The shape of the ward floors, entrance side, facade, colours and roof sign are estimates. Hand-drawn lettering, no emblem.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
