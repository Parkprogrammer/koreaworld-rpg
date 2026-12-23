// Daejeon old town and its landmarks: station towers, the 1932 provincial office, the bus terminal, the market arcade, the LED
// canopy, the bridge sculpture, the national cemetery gate and the zoo gate. Outlines and headings come from the mapped buildings
// and roads. What is documented and what is estimated is written in the notes of each place.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-oldtown.mjs [id ...]
import { createHeritageBuilder, addPaljakRoof, addDancheongBand, addKoreanPine } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, inset, outward, prism, flat, parapet, pane, rib, wallFrame, windows, windowsAll, lathe, tube, sheet, stairs, flagpole, letters, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'daejeon-oldtown';
const { sin, cos, PI, abs, min, max } = Math;
const mk = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .3, ...o });
const curtain = (b, P, y0, floors, fh, o = {}) => windowsAll(b, P, { y0, floors, fh, bay: 2.6, style: 'curtain', margin: .1, minEdge: 1.5, glass: '#4a7388', frame: '#c3cacd', lit: .25, ...o });

// Railway headquarters: two 28 storey towers, their curved glass faces turned to the station square, blade walls rising past the roof.
sites['daejeon-korail-towers'] = async () => {
  const b = mk(21), steel = '#c5cdd2', glass = '#54717f', slate = '#4c5f6b', stone = '#a9adac';
  const FH = 136 / 28;
  // Leaf shaped plan: convex to the square (-x), pointed to the east.
  const plan = cz => [[-19, -20], [-21.4, -15], [-22.8, -9], [-23.3, -3], [-23.3, 3], [-22.8, 9], [-21.4, 15], [-19, 20], [5, 20], [12.6, 13], [15, 0], [12.6, -13], [5, -20]].map(([x, z]) => [x, z + cz]);
  const podN = [[-29.4, -45.7], [-28, -89], [10.2, -89], [6.8, -43]], podS = [[18.5, 84.2], [14.6, 87.3], [-10, 95], [-14.5, 91.5], [-14.6, 79.3], [-23.7, 74.1], [-24, 41], [20.6, 42.9]];
  const mid = [[9.4, -43], [9.4, -40.9], [20.4, -51.2], [23.3, -9.4], [15.6, -1.5], [23.4, 13], [21.2, 42], [-29, 41], [-20.8, 30.3], [-20.5, 17.8], [-30.7, 17.2], [-33.7, 14.6], [-30.1, -43.6]];
  for (const [P, h] of [[podN, 14], [podS, 14], [mid.slice(1), 10]]) {
    prism(b, P, -5, h, stone, { roofHex: '#7f8783' });
    curtain(b, P, 0, h > 10 ? 3 : 2, h > 10 ? 4.4 : 4.7, { bay: 3.4, glass: '#3e6276', frame: steel, lit: .45, fin: .2 });
    parapet(b, P, h, .9, steel);
  }
  for (const s of [-1, 1]) {
    const cz = s * 67, P = plan(cz);
    prism(b, P, 0, 136, slate, { roofHex: '#737c80' });
    curtain(b, P, 0, 28, FH, { bay: 2.9, glass, frame: steel, fin: 0, lit: .24, margin: .06 });
    prism(b, inset(P, .12), 134.6, 137.2, steel, { roofHex: '#737c80' });
    // Bright vertical lines between the bays of the curved face.
    outward(P).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % Q.length]); rib(b, f, -.14, .14, 0, 135, 0, .5, steel, { under: false }); });
    // Blade walls at both ends of the slab, up to 150 m.
    for (const t of [-1, 1]) {
      const z = cz + t * 20.6;
      box(b, -15.4, -7.4, 0, 150, z - .75, z + .75, '#d5dadc');
      const f = wallFrame(t > 0 ? [-15.4, z + .75] : [-7.4, z - .75], t > 0 ? [-7.4, z + .75] : [-15.4, z - .75]);
      const g = t > 0 ? wallFrame([-7.4, z + .75], [-15.4, z + .75]) : f;
      for (const h of [t > 0 ? g : f]) { pane(b, h, 3.7, 4.3, 14, 149, .06, '#eaf3f8', LIT); }
      box(b, 4.2, 8.2, 0, 143, cz + t * 19.2 - .9, cz + t * 19.2 + .9, steel);
    }
    // Plant floors behind a curved screen between the blades.
    box(b, -6, 11, 136, 142.5, cz - 13, cz + 13, slate);
    for (let j = -4; j <= 4; j++) box(b, -6.5, 11.5, 142.5, 143.3, cz + j * 2.9 - .5, cz + j * 2.9 + .5, steel);
    sheet(b, (u, v) => { const a = PI * u; return [-13 - 3.4 * sin(a), 137 + v * (5 + 5.5 * sin(a)), cz - 17 + 34 * u]; }, 14, 1, '#b4c0c7', { thick: .4 });
    // Glass entrance hall of each tower, facing the square.
    box(b, -31, -22, 5.6, 6.3, cz - 9, cz + 9, steel);
    for (const z of [-8, -2.7, 2.7, 8]) tube(b, [[-30.2, -4, cz + z], [-30.2, 5.6, cz + z]], .3, '#d9dcdc', { sides: 8 });
    pane(b, wallFrame([-22.4, cz - 8.5], [-22.4, cz + 8.5]), 0, 17, 5.45, 5.6, 8, '#fff0cf', LIT);
  }
  // Shared entrance in the low middle part.
  box(b, -41, -33, 4.7, 5.5, -12, 6, steel);
  for (const z of [-11, -3, 5]) tube(b, [[-40.2, -4, z], [-40.2, 4.7, z]], .3, '#d9dcdc', { sides: 8 });
  for (let z = -40; z <= 38; z += 6) tube(b, [[-43, -3.5, z], [-43, .8, z]], .13, '#8d9294', { sides: 6 });
  for (let i = 0; i < 3; i++) flagpole(b, -42, 18 + i * 2.6, 11, ['#f4f4f2', '#dfe8f4', '#e6efe4'][i]);
  await finishSite(b, { group, id: 'daejeon-korail-towers', name: '대전역 철도기관사옥', en: 'Daejeon Station Twin Towers (Korail HQ)', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.331469, lon: 127.4363089, ry: PI / 8, h: 150, near: 2200, night: 1, clear: -40,
    footprint: [[-34, -46], [-30, -90], [10.4, -90], [10, -52], [20.6, -52], [23.6, -9], [16, -1.5], [23.8, 13], [21, 43], [18.8, 84.6], [14.6, 87.6], [-10, 95.6], [-15, 92], [-24.2, 75], [-30.6, 68], [-29.4, 41], [-34, 15]],
    coll: [[-23.3, 15, -87, -47, 150], [-23.3, 15, 47, 87, 150], [-28, 10, -89, -44, 14], [-23.8, 20, 41, 84, 14], [-30, 20, -43.6, 41, 10]],
    notes: 'Railway institutions building, two towers of 28 storeys, 150 m high (https://wiki.onul.works/w/철도기관_공동사옥, whose page also gives other floor counts). The roof at 136 m is taken over from the earlier model of this place, which cites https://ko.wikipedia.org/wiki/철도기관_공동사옥. Tower places from OSM ways 470130745 and 470130746. The convex blue glass front to the station square, the blade walls and the plant core follow the visual study made for the earlier model of this place. Bay widths, podium windows, canopies, plant screen, colours and night lighting are estimates. No logo. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Former South Chungcheong provincial office, 1932: a long flat front in brown scratch tile, a heavy porch, a U plan, third floor of 1960.
sites['daejeon-old-chungnam-office'] = async () => {
  const b = mk(22), tile = '#8f7152', tileD = '#79603f', third = '#b7a488', stone = '#aaa495', trim = '#c9bda4', glass = '#3a4a50', frame = '#e4e0d4';
  const P = [[-46.4, 19.1], [-47.3, -38.9], [-35.2, -38.8], [-35.2, -17.4], [-27.6, -17.2], [-34, 5], [-14, 5.3], [-14, -4.6], [13.6, -4.6], [13.6, 7], [31.8, 7.1], [25.7, -42.2], [45.7, -42], [46.4, 19.1]];
  const F = 4.15, B = .9, T = B + 3 * F;
  prism(b, inset(P, .15), -5, B, stone);
  prism(b, P, B, B + 2 * F, tile, { top: false });
  prism(b, P, B + 2 * F, T, third, { roofHex: '#7d7a72' });
  parapet(b, P, T, .8, third, { copeHex: trim });
  const Q = outward(P), front = Q.findIndex((p, i) => abs(p[1] - 19.1) < .1 && abs(Q[(i + 1) % Q.length][1] - 19.1) < .1);
  // Plain sides and wings: tall separate windows.
  Q.forEach((p, i) => { if (i === front) return; windows(b, p, Q[(i + 1) % Q.length], { y0: B, floors: 3, fh: F, bay: 3.1, sill: .95, head: .75, gap: 1.5, glass, frame, sillHex: trim, lit: .2 }); });
  const at = (x0, x1, z = 19.1) => wallFrame([x1, z], [x0, z]);
  // One tall sash window with a cross frame on the front.
  const sash = (x, w, y0, y1, z, lit = .3) => {
    const f = at(x - w / 2, x + w / 2, z);
    pane(b, f, 0, w, y0, y1, .04, glass, b.rng() < lit ? LIT : GLASS);
    pane(b, f, w / 2 - .05, w / 2 + .05, y0, y1, .08, frame); pane(b, f, 0, w, y0 + (y1 - y0) * .66 - .05, y0 + (y1 - y0) * .66 + .05, .08, frame);
  };
  for (const s of [-1, 1]) {
    // Ten bays each side of the centre, with the patterned blocks under the first floor sills.
    for (let i = 0; i < 10; i++) {
      const x = s * (13.1 + i * 2.92);
      for (let k = 0; k < 3; k++) { const y = B + k * F; sash(x, 1.5, y + 1, y + 3.35, 19.1); rib(b, at(x - .95, x + .95), 0, 1.9, y + .82, y + 1, 0, .2, trim); }
      const f = at(x - .75, x + .75); rib(b, f, 0, 1.5, B + F + .1, B + F + .66, 0, .1, trim);
      for (let m = 0; m < 3; m++) pane(b, f, .12 + m * .46, .46 + m * .46, B + F + .2, B + F + .56, .13, tileD);
    }
    // Stair bays at the ends of the front step forward.
    const x0 = s < 0 ? -46.4 : 41.4, x1 = x0 + 5;
    box(b, x0, x1, B, T + 1.7, 18.9, 19.9, tile, { bottom: true }); box(b, x0 - .1, x1 + .1, -5, B, 18.9, 20.05, stone);
    for (const d of [-1.15, 0, 1.15]) { sash((x0 + x1) / 2 + d, .8, B + 1.2, B + F - .5, 19.9); sash((x0 + x1) / 2 + d, .8, B + F + .9, T - .9, 19.9, .8); }
    rib(b, at(x0, x1, 19.9), .7, 4.3, B + F + .55, B + F + .8, 0, .8, trim);
  }
  // String courses run along the whole front and round the wings.
  for (const [y, h, d] of [[B + 2 * F - .12, .28, .16], [T - .3, .3, .3]]) Q.forEach((p, i) => { const f = wallFrame(p, Q[(i + 1) % Q.length]); rib(b, f, 0, f.L, y, y + h, 0, d, trim, { ends: false }); });
  // Centre block: a little forward and higher, narrow piers between tall windows.
  box(b, -9.6, 9.6, B, T + 2, 18.9, 20.7, tile); box(b, -9.7, 9.7, -5, B, 18.9, 20.85, stone); box(b, -9.8, 9.8, T + 2, T + 2.3, 18.7, 20.9, trim);
  for (let i = 0; i < 6; i++) { const x = -7.25 + i * 2.9; if (abs(x) > 6.4) sash(x, 1.6, B + 1, B + 3.3, 20.7); sash(x, 1.7, B + F + 1, B + F + 3.5, 20.7, .5); sash(x, 1.7, B + 2 * F + .8, B + 2 * F + 3.2, 20.7, .5); }
  for (let i = 0; i <= 6; i++) { const x = -8.7 + i * 2.9; rib(b, at(x - .35, x + .35, 20.7), 0, .7, B + F, T + .35, 0, .32, tileD); }
  letters(b, '대전근현대사전시관', { y: T + .7, z: 20.7, h: 1, hex: '#efe8d8', depth: .1 });
  // Carriage porch with square piers, open on three sides, and its balcony.
  for (const x of [-6.3, -2.1, 2.1, 6.3]) for (const z of [27.6]) { box(b, x - .6, x + .6, -5, .95, z - .6, z + .6, stone); box(b, x - .5, x + .5, .95, 4.5, z - .5, z + .5, tile, { bottom: false }); }
  for (const x of [-6.3, 6.3]) box(b, x - .45, x + .45, -5, 4.5, 20.8, 21.8, tile);
  box(b, -7.1, 7.1, 4.5, 5.5, 20.8, 28.4, tile); box(b, -7.3, 7.3, 5.5, 5.8, 20.8, 28.6, trim);
  parapet(b, rect(-7.1, 7.1, 20.8, 28.4), 5.8, .75, tileD, { copeHex: trim });
  pane(b, wallFrame([-1.2, 24], [1.2, 24]), 0, 2.4, 4.35, 4.42, 0, '#ffe9bd', LIT);
  box(b, -5.6, 5.6, -4, .35, 20.8, 28.9, '#bab5a8'); stairs(b, -4.4, 4.4, 22.2, .35, B, stone, { n: 4, tread: .32 });
  box(b, -4.4, 4.4, .3, B, 20.8, 22.2, stone);
  const d = at(-4.2, 4.2, 20.86); for (const u of [.2, 3, 5.8]) { pane(b, d, u, u + 2.4, B, B + 2.9, .04, '#4b3626'); pane(b, d, u + .2, u + 2.2, B + .9, B + 2.7, .07, '#d8c48f', LIT); }
  // Drive and lawn in front of the porch.
  for (const s of [-1, 1]) {
    const L = [[s * 12, 24.5], [s * 40, 24.5], [s * 40, 37], [s * 12, 37]]; prism(b, L, -4, .35, '#8d8a80', { roofHex: '#5f7442' });
    for (const [x, z, k] of [[18, 31, .95], [29, 30, 1.15], [36.5, 32, .85]]) addKoreanPine(b, { x: s * x, z, y: .3, scale: k, seed: x + s, detail: 'low' });
  }
  await finishSite(b, { group, id: 'daejeon-old-chungnam-office', name: '대전 근현대사전시관 구 충남도청', en: 'Daejeon Modern History Exhibition Hall (Former Chungnam Provincial Office)', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.326781, lon: 127.420794, ry: 1.9933, near: 1600, clear: -14,
    footprint: [[-47.6, 20], [-47.6, -39.4], [-34.8, -39.4], [-34.8, -17.8], [-27, -17.8], [-13, -12], [13, -12], [25.2, -12], [25.2, -42.6], [46.2, -42.6], [47, 20], [10, 21], [8, 29], [-8, 29], [-10, 21]],
    coll: [[-46.4, 46.4, 6, 19.9, 13.4], [-47.3, -35, -38.9, 6, 13.4], [30, 46, -42, 6, 13.4], [-14, 13.6, -4.6, 6, 13.4], [-9.6, 9.6, 19.9, 20.8, 13.4], ...[-6.3, -2.1, 2.1, 6.3].map(x => [x - .6, x + .6, 27, 28.2, 5.8])],
    notes: 'U plan and heading from the mapped outline. Built in 1932, two storeys at first, third floor added in 1960, flat roof, long horizontal front, patterned blocks under the sills of the first floor windows, raised entrance and stair bays, three tall windows on the stairs (https://www.jjan.kr/article/20240219580248). Now the Daejeon modern history exhibition hall. Storey heights, number of bays, tile and paint colours, the exact porch, the size of the letters, lawn and pines are estimates. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Bus terminal complex: two glass fronted halls on both sides of a lane, joined by a glazed bridge.
sites['terminal-daejeon'] = async () => {
  const b = mk(23), wall = '#cfd0cc', shade = '#9ea4a6', glass = '#436776', dark = '#3c4a52', red = '#8c5a4b';
  const W = [[-116.2, -25.5], [-115.7, 106.8], [-89.1, 106.7], [-80.3, 95.1], [-24.1, 94.4], [-18.1, 101.1], [-17.9, 108], [-11.4, 108], [-11.4, -26.9], [-22.3, -26.3], [-22.8, -42.4], [-27.1, -50.3], [-61.9, -52.2], [-68.5, -44.5], [-69.3, -26.9]];
  const E = [[19.5, 25], [91.8, 25.8], [92, 8.4], [56.5, 8.2], [57.5, -78.9], [62.1, -78.6], [62.5, -97.1], [58.8, -97.2], [65.5, -106.6], [64.4, -117.6], [59.8, -121.6], [41.4, -121.1], [36, -114], [37, -103.2], [21.8, -98.2]];
  const hW = 23, hE = 21;
  // West hall. Bus bays on the ground floor at the west and north, shops and halls above.
  prism(b, W, -9, hW, wall, { roofHex: '#8a8f8c' }); parapet(b, W, hW, 1.3, shade);
  prism(b, E, -8, hE, wall, { roofHex: '#8a8f8c' }); parapet(b, E, hE, 1.3, shade);
  const edges = (P, f) => { const Q = outward(P); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; f(p, q, wallFrame(p, q)); }); };
  const bays = (f, u0, u1, y, h, n) => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + i * w; pane(b, f, u + .5, u + w - .5, y, y + h, .05, '#2b3236'); pane(b, f, u + .9, u + w - .9, y + h - .75, y + h - .5, .09, '#ffeec6', LIT); rib(b, f, u - .4, u + .4, y - 3, y + h + .3, 0, .7, shade); } rib(b, f, u0 - 1, u1 + 1, y + h + .3, y + h + 1.1, 0, 3.4, '#dfe2e1'); };
  edges(W, (p, q, f) => {
    const south = p[1] > 90 && q[1] > 90, L = f.L;
    if (south) { windows(b, p, q, { y0: -1.5, floors: 4, fh: 5.8, bay: 2.8, style: 'curtain', glass, frame: '#dfe2e1', margin: .3, lit: .5, fin: .18, finDepth: .4 }); return; }
    if (L > 100) { // long sides: metal cladding, a glass strip, bays below
      if (p[0] < -100) bays(f, 6, L - 30, -2, 4.6, 14); else windows(b, p, q, { y0: 0, floors: 1, fh: 5, bay: 5.6, style: 'ribbon', sill: .4, head: .9, glass: dark, frame: shade, margin: 4, lit: .7 });
      windows(b, p, q, { y0: 6.6, floors: 3, fh: 5.2, bay: 6, style: 'ribbon', sill: 1.7, head: 1.5, glass, frame: shade, margin: 5, lit: .35 });
    } else if (L > 8) { if (p[1] < 0 && L > 30) bays(f, 2, L - 2, 0, 4.6, max(3, Math.round(L / 6))); windows(b, p, q, { y0: 6.6, floors: 3, fh: 5.2, bay: 5, style: 'ribbon', sill: 1.7, head: 1.5, glass, frame: shade, margin: 1.5, lit: .3 }); }
    for (let u = 12; u < L - 4; u += 12) pane(b, f, u - .05, u + .05, 6, hW, .03, shade);
  });
  edges(E, (p, q, f) => {
    const L = f.L;
    if (p[1] > 20 && q[1] > 20) { windows(b, p, q, { y0: 1.2, floors: 4, fh: 4.8, bay: 2.8, style: 'curtain', glass, frame: '#dfe2e1', margin: .3, lit: .5, finDepth: .4 }); return; }
    if (L > 60) { if (p[0] > 50) bays(f, 4, L - 4, 2, 4.4, 14); else windows(b, p, q, { y0: 1, floors: 1, fh: 4.8, bay: 5.6, style: 'ribbon', sill: .4, head: .9, glass: dark, frame: shade, margin: 4, lit: .7 }); }
    if (L > 8) windows(b, p, q, { y0: 7, floors: 3, fh: 4.5, bay: 5.5, style: 'ribbon', sill: 1.4, head: 1.2, glass, frame: shade, margin: 1.5, lit: .3 });
  });
  // Red clad stair towers and roof signs mark both entrances.
  box(b, -119, -108, -9, 29, 99, 108.4, red); box(b, 84, 93.6, -8, 26.5, 15, 26.6, red);
  for (const [x0, x1, z, y0, y1] of [[-119, -108, 108.4, 0, 27], [84, 93.6, 26.6, 3, 24.5]]) windows(b, [x1, z], [x0, z], { y0, floors: 5, fh: (y1 - y0) / 5, bay: 2.6, style: 'curtain', margin: 3.2, glass, frame: '#dfe2e1', lit: .8 });
  for (const [x0, x1, z, y] of [[-108, -89, 107, hW], [-80, -24, 95.2, hW], [22, 82, 25.6, hE]]) box(b, x0, x1, y + 1.3, y + 1.7, z - 1.2, z + .6, '#dfe2e1');
  letters(b, '대전복합터미널', { x: -52, y: hW + 1.9, z: 94.6, h: 4.2, hex: '#f1f1ea', bucket: LIT, depth: .5 });
  for (let x = -66; x <= -37; x += 4.8) tube(b, [[x, hW, 91.5], [x, hW + 5.6, 94.4]], .12, shade, { sides: 4 });
  letters(b, '대전복합터미널', { x: 52, y: hE + 1.9, z: 25, h: 3.6, hex: '#f1f1ea', bucket: LIT, depth: .5 });
  for (let x = 40; x <= 64; x += 4.8) tube(b, [[x, hE, 22], [x, hE + 5, 24.8]], .12, shade, { sides: 4 });
  // Entrance canopies.
  box(b, -76, -30, 4.2, 5, 95, 103, '#dfe2e1'); pane(b, wallFrame([-30, 95.2], [-76, 95.2]), 1, 45, 4.05, 4.18, 7, '#fff0cf', LIT);
  for (let x = -74; x <= -32; x += 8.4) tube(b, [[x, -7, 102], [x, 4.2, 102]], .28, '#d6d9da', { sides: 8 });
  box(b, 28, 78, 6, 6.8, 25.5, 31, '#dfe2e1'); for (let x = 30; x <= 76; x += 9.2) tube(b, [[x, -7, 30.2], [x, 6, 30.2]], .26, '#d6d9da', { sides: 8 });
  // The bridge over the lane.
  box(b, -12, 20.2, 8.6, 9.4, 4, 12, '#dfe2e1'); box(b, -12, 20.2, 13.4, 14.2, 4, 12, '#dfe2e1'); box(b, -12, 20.2, 9.4, 13.4, 4.4, 11.6, dark, { top: false, bottom: false });
  for (const [p, q] of [[[20.2, 4.4], [-12, 4.4]], [[-12, 11.6], [20.2, 11.6]]].map(([p, q]) => (p[1] < 8 ? [q, p] : [q, p]))) windows(b, p, q, { y0: 9.4, floors: 1, fh: 4, bay: 2.3, style: 'curtain', glass: '#5c8292', frame: '#dfe2e1', margin: .1, lit: .8 });
  for (const x of [-9, 17]) box(b, x - .6, x + .6, -8, 8.6, 7, 9, shade);
  // Roof plant, skylight and parking ramp house.
  for (const [x0, x1, z0, z1, y, h] of [[-100, -76, 10, 30, hW, 4], [-60, -40, -8, 16, hW, 3.2], [-34, -20, 40, 62, hW, 4.4], [30, 48, -50, -30, hE, 3.6], [28, 40, -14, -2, hE, 4.2]]) { box(b, x0, x1, y, y + h, z0, z1, '#a7abaa'); for (let x = x0 + 2; x < x1 - 2; x += 4) box(b, x, x + 2.4, y + h, y + h + 1, z0 + 2, z1 - 2, shade); }
  for (let i = 0; i < 9; i++) { const z = 44 + i * 4.5; b.pushQuad(GLASS, [-86, hW + .1, z + 4.2], [-66, hW + .1, z + 4.2], [-66, hW + 2.4, z + 1.6], [-86, hW + 2.4, z + 1.6], '#7fa3b0'); b.pushQuad(WALL, [-66, hW + .1, z], [-86, hW + .1, z], [-86, hW + 2.4, z + 1.6], [-66, hW + 2.4, z + 1.6], shade); for (const [x, s] of [[-86, 1], [-66, -1]]) { const t = [[x, hW, z], [x, hW, z + 4.2], [x, hW + 2.4, z + 1.6]]; b.pushTri(WALL, ...(s > 0 ? t : t.reverse()), shade); } }
  await finishSite(b, { group, id: 'terminal-daejeon', name: '대전 복합터미널', en: 'Daejeon Complex Bus Terminal', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.3509, lon: 127.4372, ry: .4076, near: 1800, clear: -60,
    footprint: [[-119, -28], [-119, 108.8], [-88, 108.8], [-79, 97], [-24, 97], [-18, 108.4], [-10.8, 108.4], [-10.8, 12], [19, 12], [19, 26.4], [93.8, 26.8], [93.8, 8], [57.4, 7.6], [58.4, -78], [63, -78], [63.2, -98], [66, -106], [65, -118], [60, -122.4], [41, -122], [35, -114], [36, -103.8], [21.2, -98.8], [19, 4], [-10.8, 4], [-10.8, -27.4], [-21.8, -27], [-22.2, -43], [-27, -51], [-62, -53], [-69.4, -44.8], [-70, -28]],
    coll: [[-116, -80, -26, 107, hW], [-80, -11.4, -26, 95, hW], [-68, -23, -51, -26, hW], [-18, -11.4, 95, 108, hW], [20.6, 56.5, -98, 25, hE], [56.5, 92, 8.4, 25.6, hE], [37, 64, -121, -98, hE], [56, 62, -97, -79, hE], [-9.6, -8.4, 7, 9, 8.6], [16.4, 17.6, 7, 9, 8.6]],
    notes: 'Two terminal buildings with their mapped outlines, west and east of a lane, completed in December 2011 (headline of https://m.go.seoul.co.kr/news/2011/12/17/20111217011001, article text not read). Page titles of a building register mirror name a west and an east building (https://safehomes.kr/risk-map/대전광역시/동구/용전동/기타/building/대전복합터미널(서관)/10711100197654). Number and height of storeys, the place and look of the bridge between them, cladding, bay doors, the red stair towers, roof parts and lettering are estimates. No operator or shop logos. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Market arcade: a sign portal and a vaulted translucent roof on steel frames over the shopping lane.
sites['daejeon-jungang-market'] = async () => {
  const b = mk(24), steel = '#5b7f86', light = '#d7dcd9', sign = '#8d3a2e';
  const z0 = -19, z1 = 18, hw = 4.9, H = 6.4, R = 2.7;
  const arc = (u, z, r = 0) => { const a = PI * (1 - u); return [cos(a) * (hw + r), H + sin(a) * (R + r), z]; };
  for (let k = 0; k <= 8; k++) {
    const z = z0 + (z1 - z0) * k / 8;
    for (const s of [-1, 1]) { box(b, s * hw - .16, s * hw + .16, -4, H, z - .16, z + .16, steel); box(b, s * hw - .3, s * hw + .3, -4, .45, z - .3, z + .3, '#8b8c88'); tube(b, [[s * hw, H - 1.5, z], [s * (hw - 1.7), H, z]], .07, steel, { sides: 4 }); }
    tube(b, Array.from({ length: 11 }, (_, i) => arc(i / 10, z)), .1, steel, { sides: 5 });
    tube(b, [[-hw, H, z], [hw, H, z]], .06, steel, { sides: 4 });
    if (k < 8) for (const x of [-2.2, 2.2]) { const z2 = z + 2.3; box(b, x - .16, x + .16, H - .32, H - .2, z2 - 1, z2 + 1, '#fff3d4', { bucket: LIT }); }
    // Hanging shop signs in plain colours, no names.
    if (k < 8) for (const s of [-1, 1]) { const z2 = z + 2.3; box(b, s * 4.55 - .06, s * 4.55 + .06, 3.3, 4.6, z2 - 1.7, z2 + 1.7, ['#7d4a3c', '#44606d', '#5c6b48', '#7a6a42'][(k + (s > 0 ? 2 : 0)) % 4]); pane(b, s > 0 ? wallFrame([4.46, z2 + 1.5], [4.46, z2 - 1.5]) : wallFrame([-4.46, z2 - 1.5], [-4.46, z2 + 1.5]), 0, 3, 3.45, 4.45, 0, '#efe6cf', LIT); }
  }
  for (const s of [-1, 1]) for (const y of [H, 3.2]) tube(b, [[s * hw, y, z0], [s * hw, y, z1]], .1, steel, { sides: 4 });
  // Roof sheets with an open vent ridge.
  for (const [a, c] of [[0, .43], [.57, 1]]) for (let k = 0; k < 8; k++) { const zz = z0 + (z1 - z0) * k / 8, L = (z1 - z0) / 8; sheet(b, (u, v) => arc(a + (c - a) * u, zz + .06 + (L - .12) * v, .12), 6, 1, k % 2 ? '#cfdcda' : '#c3d3d2', { thick: .05, underHex: '#dfe8e4', bucket: GLASS }); }
  sheet(b, (u, v) => { const p = arc(.4 + .2 * u, z0 + (z1 - z0) * v, .75); return p; }, 4, 1, '#a9b6b6', { thick: .06 });
  for (let k = 0; k <= 8; k++) for (const u of [.42, .58]) tube(b, [arc(u, z0 + .1 + (z1 - z0 - .2) * k / 8, .1), arc(u, z0 + .1 + (z1 - z0 - .2) * k / 8, .75)], .05, steel, { sides: 4 });
  // Portal: two clad piers, a deep arched sign beam, lit letters.
  for (const s of [-1, 1]) { const x = s * 5.35; box(b, x - .65, x + .65, -4, 8.6, 18.1, 19.4, light); box(b, x - .75, x + .75, -4, .7, 18, 19.5, '#77756f'); box(b, x - .45, x + .45, 1.4, 7.8, 19.4, 19.47, sign); for (let y = 1.8; y < 7.4; y += 1.1) box(b, x - .28, x + .28, y, y + .7, 19.47, 19.52, '#ffe2a6', { bucket: LIT }); }
  const N = 14, top = u => 8.7 + 2.5 * sin(PI * u), bot = u => 6 + .6 * sin(PI * u);
  for (let i = 0; i < N; i++) {
    const X = u => -6.4 + 12.8 * u, u = i / N, v = (i + 1) / N, [a, c] = [18.2, 19.6];
    b.pushQuad(WALL, [X(u), bot(u), c], [X(v), bot(v), c], [X(v), top(v), c], [X(u), top(u), c], sign);
    b.pushQuad(WALL, [X(v), bot(v), a], [X(u), bot(u), a], [X(u), top(u), a], [X(v), top(v), a], sign);
    b.pushQuad(WALL, [X(u), top(u), c + .15], [X(v), top(v), c + .15], [X(v), top(v), a - .15], [X(u), top(u), a - .15], light);
    b.pushQuad(LIT, [X(u), top(u) - .3, c + .15], [X(v), top(v) - .3, c + .15], [X(v), top(v), c + .15], [X(u), top(u), c + .15], '#ffe6b0');
    b.pushQuad(WALL, [X(u), bot(u), a], [X(v), bot(v), a], [X(v), bot(v), c], [X(u), bot(u), c], light);
  }
  for (const s of [-1, 1]) b.pushQuad(WALL, ...(s > 0 ? [[6.4, 6, 19.6], [6.4, 6, 18.2], [6.4, 8.7, 18.2], [6.4, 8.7, 19.6]] : [[-6.4, 6, 18.2], [-6.4, 6, 19.6], [-6.4, 8.7, 19.6], [-6.4, 8.7, 18.2]]), sign);
  letters(b, '중앙시장', { y: 7.35, z: 19.6, h: 1.9, hex: '#fff4da', bucket: LIT, depth: .22 });
  for (const x of [-2.2, 2.2]) tube(b, [[x, -3.6, 21], [x, .8, 21]], .11, '#9da1a0', { sides: 6 });
  await finishSite(b, { group, id: 'daejeon-jungang-market', name: '대전 중앙시장', en: 'Daejeon Jungang Market', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.329272, lon: 127.433277, ry: 1.979, near: 1100, clear: 0,
    footprint: rect(-4.6, 4.6, -19, 20), coll: [-1, 1].flatMap(s => [[s * 5.35 - .7, s * 5.35 + .7, 18, 19.5, 8.6], ...Array.from({ length: 8 }, (_, k) => { const z = z0 + (z1 - z0) * k / 8; return [s * hw - .3, s * hw + .3, z - .3, z + .3, H]; })]),
    notes: 'Central market of Daejeon, covered shopping lanes between the stream and Daejeon-ro. No source on the look of a gate was found. The portal stands at the Daejeon-ro end of a mapped market lane and follows its heading and the gap between the mapped shops. Which lane carries which gate, and the shape, size, colours and lettering of the portal and roof are estimates, not a survey of one gate. The shop signs are blank. Outlines from OpenStreetMap contributors (ODbL).' });
};

// Skyroad: a 214 m LED ceiling, 13.3 m wide, about 20 m over the shopping street, on white steel columns that branch at the top.
sites['daejeon-skyroad'] = async () => {
  const b = mk(25, { emissive: [.2, .3, .72] }), white = '#d9dddf', grey = '#8f999f';
  const xc = -.9, W = 6.65, z0 = -136, z1 = 78, under = 16.6;
  const yAt = x => under + 1.5 * (1 - ((x - xc) / W) ** 2);
  const X = i => xc - W + .35 + (2 * W - .7) * i / 8;
  // Screen: panels that follow a shallow vault, in quiet blues by day.
  const hue = (i, z) => { const t = .5 + .5 * sin(z * .055 + i * .5), u = .5 + .5 * sin(z * .021 - i * .8 + 2); const c = (a, d) => Math.round(a + d).toString(16).padStart(2, '0'); return '#' + c(48 + 62 * u, 0) + c(74 + 58 * t, 0) + c(124 + 48 * t, 0); };
  const NZ = 72, dz = (z1 - z0) / NZ;
  for (let k = 0; k < NZ; k++) for (let i = 0; i < 8; i++) {
    const a = z0 + k * dz, c = a + dz, xa = X(i), xb = X(i + 1);
    b.pushQuad(LIT, [xa, yAt(xa), a], [xb, yAt(xb), a], [xb, yAt(xb), c], [xa, yAt(xa), c], hue(i, a));
  }
  // Closed roof shell over the screen, edge beams, end plates.
  const roof = x => yAt(x) + 1.5;
  for (let k = 0; k < 24; k++) for (let i = 0; i < 8; i++) {
    const a = z0 + k * dz * 3, c = a + dz * 3, xa = X(i), xb = X(i + 1);
    b.pushQuad(WALL, [xa, roof(xa), c], [xb, roof(xb), c], [xb, roof(xb), a], [xa, roof(xa), a], (k + i) % 2 ? '#aab2b5' : '#b2babd');
  }
  for (const s of [-1, 1]) { const x = xc + s * (W - .17); box(b, x - .2, x + .2, under - .25, roof(x) + .25, z0, z1, white); }
  for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 8; i++) { const xa = X(i), xb = X(i + 1), q = [[xa, yAt(xa), z], [xb, yAt(xb), z], [xb, roof(xb), z], [xa, roof(xa), z]]; b.pushQuad(WALL, ...(s > 0 ? q : q.reverse()), white); }
  // Arched ribs over the roof: the outline seen from the streets around.
  for (let z = z0 + 4; z < z1; z += 11.4) tube(b, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [xc - W + 2 * W * u, under + .5 + 3.1 * sin(PI * u) ** .8, z]; }), .15, white, { sides: 5 });
  tube(b, [[xc, under + 3.6, z0 + 4], [xc, under + 3.6, z1 - 4]], .13, white, { sides: 5 });
  const cols = [74, 60, 47, 32, 19, 5, -14, -22.5, -44, -57, -69, -81, -96, -108, -122, -133], coll = [];
  for (const z of cols) for (const s of [-1, 1]) {
    const x = s > 0 ? 5.95 : -6.95;
    if (s > 0 && z < -110 && z > -113) continue;
    lathe(b, x, z, [[.34, -4], [.34, .5], [.27, .55], [.24, 11.5]], [grey, grey, white], { sides: 10 });
    for (const d of [-3.4, 0, 3.4]) tube(b, [[x, 11.2, z], [x - s * (d ? .1 : .9), 14.4, z + d * .55], [x - s * (d ? .5 : 2.6), min(yAt(x - s * (d ? .5 : 2.6)) - .02, 17.6), z + d]], .13, white, { sides: 5 });
    coll.push([x - .34, x + .34, z - .34, z + .34, 11.5]);
  }
  letters(b, 'SKY ROAD', { x: xc, y: under + 1.78, z: z1 + .02, h: 1, hex: '#e9f2ff', bucket: LIT, depth: .12 });
  await finishSite(b, { group, id: 'daejeon-skyroad', name: '대전 으능정이 스카이로드', en: 'Daejeon Skyroad (Eunhaeng-dong LED Arcade)', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.328407, lon: 127.428216, ry: 3.5716, near: 1800, night: .9, clear: -118,
    footprint: rect(-6.4, 4.6, -128, 77), coll,
    notes: 'LED screen 214 m long and 13.3 m wide over the Eunhaeng-dong shopping street, built May 2012 to August 2013 (https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=5825). The street line and the free width between the mapped shops come from the map; the canopy starts near Jungang-ro. The height of about 20 m, the vault, the number, places and branching of the columns, the ribs, the lettering and the colours on the screen are estimates. The street below stays open, only the columns collide. Streets and outlines from OpenStreetMap contributors (ODbL).' });
};

// Mokcheok bridge: silver steel shells of cell shapes, one on each side of the road over Daejeoncheon.
sites['daejeon-mokcheok-bridge'] = async () => {
  const b = mk(26, { matteOpts: { rough: .42, metal: .35 }, emissive: [.5, .62, .85] }), steel = '#c9d0d3', pale = '#dfe4e5', deck = '#a9a79f';
  const L = 35, coll = [];
  for (const s of [-1, 1]) {
    // Three swelling arches make one long skyline. The shell leans out over the water.
    const H = u => 3.2 + 8.6 * sin(PI * u) ** .7 * (.86 + .14 * cos(4 * PI * u));
    const S = (u, v) => { const h = H(u), y = -1.2 + (h + 1.2) * v, out = 15.2 + 2.6 * sin(PI * v * .85) * (.45 + .55 * sin(PI * u)) - 2.2 * v * v * sin(PI * u); return [-L + 2 * L * u, y, s * out]; };
    // Hexagon net, moved a little at every knot, as in plant tissue under a lens.
    const nu = 25, nv = 5, knots = new Map(), key = (i, j) => i + ',' + j;
    const knot = (i, j) => { const k = key(i, j); if (!knots.has(k)) { const edge = j <= 0 || j >= nv * 2, u = min(1, max(0, (i + (edge ? 0 : (b.rng() - .5) * .42)) / nu)), v = min(1, max(0, (j + (edge ? 0 : (b.rng() - .5) * .5)) / (nv * 2))); knots.set(k, S(u, v)); } return knots.get(k); };
    const seg = (p, q, r) => tube(b, [p, q], r, b.rng() < .5 ? steel : pale, { sides: 5 });
    for (let r = 0; r <= nv; r++) for (let i = 0; i < nu; i++) {
      // Zigzag rows of a honeycomb: points alternate between two heights.
      const up = (i + r) % 2, j = r * 2, a = knot(i, min(nv * 2, max(0, j + (up ? .7 : -.3)))), c = knot(i + 1, min(nv * 2, max(0, j + (up ? -.3 : .7))));
      seg(a, c, .13 + .05 * (r === 0 || r === nv));
      if (!up && r > 0) seg(knot(i, max(0, j - .3)), knot(i, max(0, j - 2 + .7)), .13);
    }
    const rim = v => Array.from({ length: 37 }, (_, i) => S(i / 36, v));
    tube(b, rim(1), .34, pale, { sides: 7 }); tube(b, rim(0), .3, steel, { sides: 6 });
    tube(b, rim(1).map(([x, y, z]) => [x, y - .42, z - s * .12]), .09, '#d8ecff', { sides: 4, bucket: LIT });
    for (const u of [0, 1]) tube(b, Array.from({ length: 5 }, (_, i) => S(u, i / 4)), .3, pale, { sides: 6 });
    // Ribs down to the piers in the stream.
    for (const u of [.02, .2, .4, .6, .8, .98]) { const p = S(u, .05), z = s * 13.6; tube(b, [[p[0], -7, s * 13], [p[0], -2.6, s * 14.4], p], .3, steel, { sides: 6 }); }
    // Sidewalk beside the carriageway, kerb, railing and the edge beam.
    const zi = 11.7, zo = 14.4, z = v => (s > 0 ? v : -v), q = (a, c) => [min(z(a), z(c)), max(z(a), z(c))];
    box(b, -L, L, -1.4, .16, ...q(zi, zo), deck, { roofHex: '#b4aea2' }); box(b, -L, L, -2.4, .3, ...q(zo, zo + .4), '#c2c4c0');
    for (let x = -L; x < L; x += 1.4) box(b, x, x + .7, .165, .175, ...q(zi + .9, zi + 1.3), '#a7763f', { bottom: false });
    for (const y of [.75, 1.2]) tube(b, [[-L, y, z(zo + .2)], [L, y, z(zo + .2)]], .05, '#cfd4d5', { sides: 5 });
    for (let x = -L; x <= L + .1; x += 2.5) tube(b, [[x, .28, z(zo + .2)], [x, 1.2, z(zo + .2)]], .045, '#cfd4d5', { sides: 4 });
    coll.push([-L, L, ...q(zo, zo + .4), 1.3]);
    // Name stones at both ends.
    for (const e of [-1, 1]) { const x = e * (L - .5); box(b, x - .55, x + .55, -3.5, 1.7, ...q(zo - .35, zo + .75), '#b9b6ab'); }
  }
  for (const [x, dir, z] of [[L + .06, [0, -1], -14.6], [-L - .06, [0, 1], 14.6]]) letters(b, '목척교', { x, y: .95, z, h: .3, hex: '#3d3b36', dir, depth: .02 });
  for (const x of [-17, 0, 17]) for (const s of [-1, 1]) box(b, x - .8, x + .8, -8, -1.4, s * 13 - 1.6, s * 13 + 1.6, '#a3a199');
  await finishSite(b, { group, id: 'daejeon-mokcheok-bridge', name: '대전 목척교', en: 'Mokcheokgyo Bridge, Daejeon', gu: '대전 동구', enGu: 'Dong-gu, Daejeon',
    lat: 36.329904, lon: 127.429177, ry: .436, near: 1500, night: 1.3, clear: -26,
    footprint: rect(-35, 35, -17, 17), coll,
    notes: 'Bridge of 73 m over Daejeoncheon, rebuilt with a sculpture in the 2010 stream restoration (https://www.daejeon.go.kr/drh/DrhContentsHtmlView.do?menuSeq=2236). Six lanes, form taken from the cells of a tree trunk (https://www.seoul.co.kr/news/2010/05/03/20100503026003). Line and width of the road from the map. Height, curve and number of cells of the steel shells, railings, name stones, piers and night lighting are estimates. The game road itself crosses between the shells and is not changed. Streets from OpenStreetMap contributors (ODbL).' });
};

// National cemetery: the tiled gate hall on its terrace and the memorial tower on the axis behind it.
sites['memorial-daejeon-national-cemetery'] = async () => {
  const b = mk(27), stone = '#b9b4a8', pale = '#d3cfc4', red = '#8a3b2e', dark = '#33383e', bronze = '#5d5a44';
  // Terrace and gate hall, five bays, the three middle ones open.
  box(b, -18.5, 18.5, -6, .5, -12.5, 12.5, stone); box(b, -15, 15, .4, 1.2, -9, 9, pale);
  for (const s of [-1, 1]) for (const [z, a, c] of [[9, .5, 1.2], [12.5, -1.6, .5]]) {
    if (s > 0) stairs(b, -8, 8, z, a, c, '#c6c1b5', { tread: .36 });
    else { const n = Math.round((c - a) / .16); for (let i = 0; i < n; i++) box(b, -8, 8, -4, c - (c - a) * (i + 1) / n, -z - .36 * (i + 1), -z - .36 * i, '#c6c1b5', { bottom: false }); }
  }
  const cx = [-12.5, -7.9, -2.7, 2.7, 7.9, 12.5], cz = [-6.6, 0, 6.6];
  for (const x of cx) for (const z of cz) { if (z === 0 && abs(x) < 7) continue; lathe(b, x, z, [[.72, 1.2], [.66, 1.5], [.43, 1.55], [.45, 3.5], [.37, 6.6]], [pale, pale, red, red], { sides: 12 }); }
  for (const s of [-1, 1]) {
    // End bays closed with plaster walls and lattice windows.
    const x0 = s < 0 ? -12.5 : 7.9, x1 = x0 + 4.6; box(b, x0 + .1, x1 - .1, 1.2, 6.6, -6.3, 6.3, '#d9d3c3');
    for (const [p, q] of [[[x1 - .1, 6.3], [x0 + .1, 6.3]], [[x0 + .1, -6.3], [x1 - .1, -6.3]]]) { const f = wallFrame(p, q); pane(b, f, .5, 3.9, 1.2, 2.6, .05, '#a98f73'); pane(b, f, .8, 3.6, 3, 5.7, .05, '#c9b98f', LIT); for (let i = 0; i <= 6; i++) pane(b, f, .8 + i * .467 - .03, .8 + i * .467 + .03, 3, 5.7, .09, '#4f6a55'); for (const y of [3, 3.9, 4.8, 5.7]) pane(b, f, .8, 3.6, y - .04, y + .04, .1, '#4f6a55'); }
  }
  // Open leaves of the great doors.
  for (const x of [-7.6, -2.9, 2.9, 7.6]) { box(b, x - .08, x + .08, 1.25, 5.9, -2.6, -.2, red); for (const y of [2, 3.4, 4.8]) box(b, x - .12, x + .12, y, y + .14, -2.5, -.3, '#b08a43'); }
  flat(b, rect(-13, 13, -7, 7), 6.55, '#4d6b58', { up: false });
  addDancheongBand(b, { halfX: 12.9, halfZ: 7, y0: 6.5, height: 1.5, dapoCountX: 21, dapoCountZ: 11 });
  flat(b, rect(-15.9, 15.9, -9.9, 9.9), 8.1, '#6d5a43', { up: false });
  for (const s of [-1, 1]) for (let i = 0; i <= 52; i++) { const x = -15.6 + i * .6; box(b, x - .09, x + .09, 8.05, 8.28, s > 0 ? 7 : -9.95, s > 0 ? 9.95 : -7, '#7f4a33', { top: false }); }
  addPaljakRoof(b, { eaveX: 16.3, eaveZ: 10.3, ridgeX: 11.4, eaveH: 8.45, ridgeH: 14.6, topH: 15.7, eaveLift: .9, ridgeLift: .3, xSegs: 12, zSegs: 6, addGlow: false, tileHexA: '#3a4047', tileHexB: '#41474f' });
  // Tile rolls.
  for (let i = 0; i <= 44; i++) for (const s of [-1, 1]) { const x = -15.8 + i * 31.6 / 44, k = min(1, abs(x) / 16.3), t0 = abs(x) < 11.4 ? 0 : .44 + .56 * (abs(x) - 11.4) / 4.9, y = t => { const eh = 8.45 + .9 * k * k, rh = 14.6 + .3 * min(1, abs(x) / 11.4) ** 2; return eh + (rh - eh) * (1 - t) ** 1.44 + .05; }; tube(b, [0, .33, .66, 1].map(q => { const t = t0 + (1 - t0) * q; return [x, y(t), s * 10.3 * t]; }), .1, '#30353b', { sides: 4 }); }
  box(b, -2.1, 2.1, 6.35, 7.9, 7.45, 7.6, '#26241f'); letters(b, '현충문', { y: 6.7, z: 7.6, h: .95, hex: '#e8d9a6', depth: .06 });
  // Low wing walls beside the terrace, on their mapped outlines.
  for (const s of [-1, 1]) { const P = [[s * 20.1, -4], [s * 24.4, -7.2], [s * 24.4, 7], [s * 20.1, 4]]; prism(b, P, -6, 3.2, '#c4beb0'); prism(b, inset(P, .35), 3.2, 3.6, dark); prism(b, inset(P, -.4), 3.6, 4.1, dark); }
  // Memorial court and tower: paired tapering slabs of pale granite joined near the top, a curved wall and a bronze group.
  const Z = -62, Y = 1.4;
  prism(b, ellipse(0, Z, 24, 15, 40), -7, Y - .5, stone); prism(b, ellipse(0, Z - 1, 18, 11, 36), -4, Y, pale); prism(b, ellipse(0, Z - 2, 10, 7.4, 28), Y, Y + .8, stone);
  stairs(b, -9, 9, Z + 14.2, -3, Y - .5, '#c6c1b5', { tread: .36 });
  const slab = (x0, x1, t0, t1, z0, z1, h, hex) => { // four sided taper
    const B = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], zz = (z0 + z1) / 2, d = (z1 - z0) * .32, T = [[t0, zz + d], [t1, zz + d], [t1, zz - d], [t0, zz - d]];
    B.forEach((p, i) => { const j = (i + 1) % 4; b.pushQuad(WALL, [p[0], Y + .8, p[1]], [B[j][0], Y + .8, B[j][1]], [T[j][0], h, T[j][1]], [T[i][0], h, T[i][1]], hex); });
    b.pushQuad(WALL, ...T.map(([x, z]) => [x, h, z]), hex);
  };
  const c0 = Z - 2;
  slab(-4.6, -1.2, -2.5, -.7, c0 - 2.2, c0 + 2.2, 31, '#dcd9d0'); slab(1.2, 4.6, .7, 2.5, c0 - 2.2, c0 + 2.2, 31, '#dcd9d0');
  slab(-1.25, 1.25, -.75, .75, c0 - 1.3, c0 + 1.3, 28.5, '#b9b5aa');
  for (const s of [-1, 1]) slab(s > 0 ? 4.4 : -6.6, s > 0 ? 6.6 : -4.4, s > 0 ? 3 : -3.9, s > 0 ? 3.9 : -3, c0 - 1.4, c0 + 1.4, 17, '#c9c5ba');
  // Wreath and name on the face, the figures and the altar in front.
  { const n = 20, r = 1.35, y = 14.5; tube(b, Array.from({ length: n + 1 }, (_, i) => [r * cos(i / n * 2 * PI), y + r * sin(i / n * 2 * PI), c0 + 1.5]), .22, '#8c7a44', { sides: 5 }); }
  '현충탑'.split('').forEach((c, i) => letters(b, c, { y: 10.4 - i * 1.75, z: c0 + 1.32 - .02 * i, h: 1.35, hex: '#4b4638', depth: .3 }));
  const man = (x, y, z, h, lean, arm) => { lathe(b, x, z, [[.42 * h, y], [.3 * h, y + .8 * h], [.36 * h, y + 1.35 * h], [.12 * h, y + 1.55 * h]], bronze, { sides: 8 }); lathe(b, x + lean, z, [[.02, y + 1.5 * h], [.17 * h, y + 1.65 * h], [.17 * h, y + 1.8 * h], [.02, y + 1.95 * h]], bronze, { sides: 8 }); if (arm) tube(b, [[x + .25 * h * arm, y + 1.4 * h, z], [x + .5 * h * arm, y + 1.8 * h, z + .15], [x + .45 * h * arm, y + 2.4 * h, z + .2]], .09 * h, bronze, { sides: 5 }); else tube(b, [[x - .32 * h, y + 1.35 * h, z], [x - .4 * h, y + .9 * h, z + .25], [x, y + .95 * h, z + .4], [x + .4 * h, y + .9 * h, z + .25], [x + .32 * h, y + 1.35 * h, z]], .08 * h, bronze, { sides: 5 }); };
  box(b, -5.2, 5.2, Y, Y + 1.9, c0 + 3, c0 + 5.6, '#a5a196');
  man(0, Y + 1.9, c0 + 4.3, 1.7, 0, 1); man(-1.7, Y + 1.9, c0 + 4.5, 1.45, 0, 0); man(1.7, Y + 1.9, c0 + 4.5, 1.45, 0, 0); man(-3.4, Y + 1.9, c0 + 4.2, 1.35, 0, -1); man(3.4, Y + 1.9, c0 + 4.2, 1.35, 0, 0);
  box(b, -2.4, 2.4, Y, Y + 1.1, Z + 6.6, Z + 7.8, '#8e8b82'); lathe(b, 0, Z + 9.2, [[.3, Y], [.3, Y + .6], [.62, Y + .9], [.62, Y + 1.25]], '#6d6a5c', { sides: 12 });
  // Curved memorial wall behind the tower.
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const g = j => { const a = -PI / 2 + s * (.36 + j * .125); return [[19 * cos(a), Z + 1 + 12.4 * sin(a)], [18.2 * cos(a), Z + 1 + 11.6 * sin(a)]]; }, [p, q] = [g(i), g(i + 1)], h = Y + 5.2 - i * .28; prism(b, [p[0], q[0], q[1], p[1]], -6, h, '#cbc7bb', { roofHex: '#a9a498' }); }
  for (const s of [-1, 1]) for (const z of [18, 27]) { const x = s * 11; box(b, x - .55, x + .55, -5, .4, z - .55, z + .55, stone); lathe(b, x, z, [[.3, .4], [.22, 1.7], [.5, 1.9], [.5, 2]], pale, { sides: 6, smooth: false }); lathe(b, x, z, [[.34, 2], [.34, 2.6]], '#ffe4ad', { sides: 6, bucket: LIT, smooth: false }); lathe(b, x, z, [[.75, 2.6], [.2, 3], [.02, 3.3]], stone, { sides: 6, smooth: false }); }
  await finishSite(b, { group, id: 'memorial-daejeon-national-cemetery', name: '국립대전현충원', en: 'Daejeon National Cemetery', gu: '대전 유성구', enGu: 'Yuseong-gu, Daejeon',
    lat: 36.369072, lon: 127.295695, ry: 1.058, near: 1800, town: false,
    footprint: [[-25, 14], [-25, -14], [-24, -64], [-12, -77], [12, -77], [24, -64], [25, -14], [25, 14], [8.4, 17.6], [-8.4, 17.6]],
    coll: [[-12.9, -7.9, -6.6, 6.6, 8], [7.9, 12.9, -6.6, 6.6, 8], ...[-2.7, 2.7].flatMap(x => [-6.6, 6.6].map(z => [x - .45, x + .45, z - .45, z + .45, 6.5])), [-24.4, -20, -7, 7, 4], [20, 24.4, -7, 7, 4], [-6.6, 6.6, c0 - 2.2, c0 + 2.2, 31], [-5.2, 5.2, c0 + 3, c0 + 5.6, 3.3], [-2.4, 2.4, Z + 6.6, Z + 7.8, 2.5], ...[-1, 1].flatMap(s => [[s * 13 - 4.5, s * 13 + 4.5, Z - 10, Z - 6.6, 6]])],
    notes: 'Daejeon National Cemetery. No written source with sizes could be read, so only the plan of the gate is taken from data. The gate stands on the mapped outline of 32.5 by 20.5 m with its two small side parts, taken to be Hyeonchungmun from its size, its symmetry and its axis up the hill; the map does not name it. The memorial tower stands on the same axis, but it is not mapped: its place, height of 31 m, slab shape, figures and curved wall are estimates. Bays, brackets, colours and lettering of the gate are estimates. Outlines from OpenStreetMap contributors (ODbL).' });
};

// O-World: the long entrance canopy across the forecourt with gate lanes and two ticket houses.
sites['zoo-daejeon-bomunsan'] = async () => {
  const b = mk(28), white = '#dcdcd4', teal = '#4f8683', wood = '#9a7450', green = '#6f8a52', orange = '#c07a3e', stone = '#a8a298', dark = '#34454b';
  // Wave canopy on tree like masts, 40.5 m long as mapped.
  const y = x => 6.4 + .9 * sin((x + 20.3) / 40.6 * 3 * PI) + (abs(x) < 7 ? 1.7 * cos(x / 7 * PI / 2) : 0);
  for (const a of [-20.3, 6.9]) sheet(b, (u, v) => { const x = a + 13.4 * u; return [x, y(x) + .5 * (v - .5) ** 2 * 4, -2.6 + 5.2 * v]; }, 16, 4, u => (Math.floor(u * 8) % 2 ? '#d5dcd6' : '#c4d2cc'), { thick: .22, underHex: '#b98f63' });
  const masts = [-19, -13.4, -7.4, 7.4, 13.4, 19];
  for (const x of masts) { tube(b, [[x, -5, 0], [x, 3.6, 0]], .24, '#8a6c4f', { sides: 8 }); for (const [dx, dz] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) tube(b, [[x, 3.4, 0], [x + dx * .5, 4.7, dz * .4], [max(-20, min(20, x + dx)), y(max(-20, min(20, x + dx))) - .1, dz]], .11, '#8a6c4f', { sides: 5 }); }
  // Centre: two tall rock and timber piers with the sign ring.
  for (const s of [-1, 1]) {
    const P = [[s * 4.6, -1.7], [s * 7, -1.7], [s * 7, 1.7], [s * 4.6, 1.7]]; prism(b, P, -5, 9.6, wood); prism(b, inset(P, .25), -5, 2.4, stone); prism(b, inset(P, .2), 9.6, 10, dark);
    for (let k = 0; k < 6; k++) prism(b, inset(P, .07), 3.1 + k * 1.05, 3.25 + k * 1.05, '#7f5d3d', { bottom: true });
  }
  const ring = r => Array.from({ length: 33 }, (_, i) => [r * cos(i / 32 * 2 * PI), 11.6 + r * sin(i / 32 * 2 * PI), 0]);
  tube(b, ring(3.1), .42, teal, { sides: 8 }); tube(b, ring(2.55).map(([x, q]) => [x, q, .25]), .1, '#ffe3a3', { sides: 5, bucket: LIT });
  lathe(b, 0, 0, [[.05, 9.9], [1.1, 10.5], [1.65, 11.5], [1.2, 12.6], [.05, 13.3]], (k, i) => ((i * 5 + k * 3) % 7 < 3 ? green : '#55808f'), { sides: 14 });
  box(b, -7.6, 7.6, 6.1, 8.5, 1.8, 2.3, teal); box(b, -7.8, 7.8, 8.5, 8.75, 1.65, 2.45, white); box(b, -7.8, 7.8, 5.9, 6.1, 1.65, 2.45, white);
  letters(b, '대전오월드', { y: 6.45, z: 2.3, h: 1.7, hex: '#fff3d2', bucket: LIT, depth: .25 });
  // Gate lanes: posts, rails and turnstile arms, wide way in the middle.
  const coll = [[-7, -4.6, -1.7, 1.7, 9.6], [4.6, 7, -1.7, 1.7, 9.6]];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = s * (8.9 + i * 1.95); box(b, x - .2, x + .2, -4, 1.05, -1, 1, '#8d9698'); box(b, x - .23, x + .23, 1.05, 1.12, -1.03, 1.03, '#c9cecd'); pane(b, wallFrame([x + .12, 1], [x - .12, 1]), 0, .24, .75, .95, .02, '#9fe0b0', LIT); if (i < 5) for (const a of [0, 2.1, 4.2]) tube(b, [[x + s * .2, .85, 0], [x + s * .75, .85 + .28 * sin(a), .28 * cos(a)]], .03, '#d4d8d9', { sides: 4 }); coll.push([x - .22, x + .22, -1, 1, 1.12]); }
  // Ticket houses on the two mapped outlines in front.
  const A = [[-33.8, 24.2], [-34.1, 4], [-27.9, 3.7], [-27.7, 10.4], [-25.3, 12.9], [-25.3, 16.2], [-27.8, 18.9], [-27.6, 24.1]], C = [[29.8, 9.2], [33.1, 10.3], [35.6, 13.2], [36.8, 16.2], [36.2, 19.6], [35.4, 20.6], [33.3, 21.2], [33.7, 25.2], [30.2, 25.4]];
  for (const [P, k] of [[A, 1.4], [C, 0]]) {
    prism(b, P, -5, 4.1 + k, '#d0c9b8'); prism(b, inset(P, .08), -5, .6 + k, stone, { top: true });
    windowsAll(b, P, { y0: .7 + k, floors: 1, fh: 3.3, bay: 1.7, style: 'ribbon', sill: .5, head: .7, margin: .3, minEdge: 1.6, glass: '#466a72', frame: white, lit: .8 });
    prism(b, inset(P, 1), 4.1 + k, 4.5 + k, teal, { bottom: true }); prism(b, inset(P, .2), 4.5 + k, 5 + k, '#8c9088');
  }
  letters(b, '매표소', { x: -27.2, y: 4.62 + 1.4, z: 22, h: .9, hex: '#fff3d2', bucket: LIT, dir: [0, -1], depth: .12 });
  letters(b, '안내소', { x: 30.6, y: 4.62, z: 18, h: .9, hex: '#fff3d2', bucket: LIT, dir: [0, 1], depth: .12 });
  // Forecourt: animal silhouettes on plinths, planters, flags.
  for (const s of [-1, 1]) {
    const x = s * 14, z = 9, q = s < 0 ? .6 : 0; prism(b, ellipse(x, z, 2.7, 1.7, 18), -4, .9 + q, stone, { roofHex: '#61783f' });
    if (s < 0) { // giraffe
      const g = '#b98e52', Y = .9 + q; for (const [a, c] of [[-.7, -.3], [-.7, .3], [.6, -.3], [.6, .3]]) tube(b, [[x + a, Y, z + c], [x + a * .95, Y + 1.8, z + c * .8]], .1, g, { sides: 5 }); tube(b, [[x - .95, Y + 1.95, z], [x, Y + 2.1, z], [x + .8, Y + 2.35, z]], .42, g, { sides: 8 }); tube(b, [[x + .6, Y + 2.3, z], [x + 1.15, Y + 3.7, z], [x + 1.35, Y + 4.7, z]], .19, g, { sides: 6 }); tube(b, [[x + 1.25, Y + 4.75, z], [x + 1.95, Y + 4.55, z]], .17, g, { sides: 6 }); for (const c of [-.09, .09]) tube(b, [[x + 1.3, Y + 4.8, z + c], [x + 1.27, Y + 5.1, z + c]], .03, '#5c4326', { sides: 4 });
    } else { // elephant
      const g = '#80827f', Y = .9; for (const [a, c] of [[-.8, -.45], [-.8, .45], [.7, -.45], [.7, .45]]) lathe(b, x + a, z + c, [[.26, Y], [.24, Y + 1.2]], g, { sides: 7 }); tube(b, [[x - 1.35, Y + 1.45, z], [x - 1, Y + 1.7, z], [x, Y + 1.8, z], [x + .8, Y + 1.7, z]], .8, g, { sides: 10 }); tube(b, [[x - 1.2, Y + 2.2, z], [x - 1.9, Y + 2.1, z]], .52, g, { sides: 8 }); tube(b, [[x - 1.9, Y + 2, z], [x - 2.35, Y + 1.4, z], [x - 2.3, Y + .5, z], [x - 2.55, Y + .3, z]], .16, g, { sides: 6 }); for (const c of [-1, 1]) b.pushQuad(WALL, ...(q => (c > 0 ? q : q.reverse()))([[x - 1.6, Y + 1.5, z + c * .55], [x - .75, Y + 1.4, z + c * .95], [x - .7, Y + 2.5, z + c * .95], [x - 1.5, Y + 2.6, z + c * .5]]), '#747673'); prism(b, ellipse(x + .8, z, .5, .5, 8), Y + 1.4, Y + 1.9, g);
    }
    coll.push([x - 2.5, x + 2.5, z - 1.6, z + 1.6, 3]);
  }
  for (let i = 0; i < 4; i++) flagpole(b, 21 + i * 2, 8 + i * .9, 8, [orange, teal, green, '#d9c06a'][i]);
  coll.push([-34, -27.8, 4, 24, 6], [30, 36, 10.5, 21, 5], [30, 33.5, 21, 25.3, 5]);
  await finishSite(b, { group, id: 'zoo-daejeon-bomunsan', name: '대전 보문산 동물원 광장', en: 'Daejeon Bomunsan Zoo Plaza', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
    lat: 36.288654, lon: 127.39697, ry: -2.244, near: 1300, town: false,
    footprint: [[-34.6, 24.8], [-34.8, 3.2], [-20.8, -3], [20.8, -3], [29.6, 8.4], [36, 13], [37.2, 16.2], [36, 21], [34, 25.8], [29.8, 25.8], [20.8, 3], [-20.8, 3], [-24.8, 14], [-27.2, 24.6]], coll,
    notes: 'Main entrance of Daejeon O-World, the zoo and theme park on Bomunsan. No source on the look of the gate was found. The 40.5 m long and 3 m wide entrance canopy and the two small houses in front stand on their mapped outlines, and the park lies behind them. What each of the mapped parts is was inferred from their layout. The wave of the canopy, masts, centre piers, ring and globe, sign text, animal figures, colours and heights are estimates and not the park logo. Outlines from OpenStreetMap contributors (ODbL).' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
