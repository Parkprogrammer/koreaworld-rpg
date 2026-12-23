// Daejeon Expo park, its convention centres, science museum, bridge, observatory and World Cup stadium.
// Outlines and headings come from the mapped buildings, heights and spans from published figures where notes give a source.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-expo.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { createHeritageBuilder, addBox } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, letters, stairs, flagpole, toWorld, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, gu = '대전 유성구', enGu = 'Yuseong-gu, Daejeon';
const { PI, cos, sin, min, max, abs, round, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const r2 = v => +v.toFixed(3);
// Floors people can stand on (meta.plat): local outlines at a height, or a slope [y at x0 z0, x0, z0, dy/dx, dy/dz] in the local frame.
function walkable(id, ry, list) {
  const file = path.resolve(import.meta.dirname, '../bespoke', id + '.json'), e = JSON.parse(fs.readFileSync(file, 'utf8'));
  e.meta.plat = list.map(({ pts, h, slope }) => {
    const P = pts.map(([x, z]) => toWorld(x, z, ry).map(r2)); if (!slope) return { pts: P, h };
    const [y, x0, z0, sx, sz] = slope, [X, Z] = toWorld(x0, z0, ry), [a, c] = toWorld(sx, sz, ry); return { pts: P, slope: [r2(y), +c.toFixed(5), r2(-Z), +a.toFixed(5), r2(-X)] };
  });
  fs.writeFileSync(file, JSON.stringify(e, null, 1) + '\n');
}
const ring = (r, a, y) => [r * cos(a), y, r * sin(a)];

// Hanbit Tower: a slender shaft of granite blocks after an old stone observatory, a wide ring and a spire that leans to one side.
sites['daejeon-hanbit-tower'] = async () => {
  const b = createHeritageBuilder({ seed: 93, emissive: [.55, .66, .8], waterOpts: { rough: .14, metal: .45 } });
  const stone = ['#b9b3a7', '#aea89c', '#c2bcb1', '#b3ada3', '#a69f94'], silver = '#b9c2c8', pale = '#dfe3e5', grey = '#878f96', PX = 5, PZ = -4.6;
  // round plaza laid out as a sundial for the shadow of the tower: a dark ring, hour marks, light paving inside. The foot stands off its centre
  lathe(b, PX, PZ, [[23.4, -5], [23.4, .1], [22.8, .1], [18.2, .1], [0, .1]], ['#a19c92', '#a8a298', '#5f6062', '#b9ac9b'], { sides: 64, smooth: false });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI, u = [cos(a), sin(a)], P = (r, w) => [PX + r * u[0] - w * u[1], .13, PZ + r * u[1] + w * u[0]]; b.pushQuad(WALL, P(14.6, -.9), P(14.6, .9), P(16.4, .9), P(16.4, -.9), '#7f766b', [0, 1, 0]); }
  // slender shaft of granite courses, laid in bond, with shadow joints, flaring a little to the ground and into the ring above
  const N = 28, shaft = y => 3.3 + 1.6 * Math.pow(max(0, 1 - y / 26), 1.7) + 1.2 * Math.pow(max(0, (y - 28) / 6), 2), C = 26, H = 1.3;
  for (let k = 0; k < C; k++) {
    const y0 = .1 + k * H, tone = Array.from({ length: N / 2 }, () => stone[b.rng() * stone.length | 0]);
    lathe(b, 0, 0, [[shaft(y0), y0], [shaft(y0 + H - .1), y0 + H - .1], [shaft(y0 + H) - .06, y0 + H]], (j, i) => (j ? '#807a70' : tone[((i + k % 2) >> 1) % (N / 2)]), { sides: N, smooth: false });
  }
  lathe(b, 0, 0, [[4.95, -5], [4.95, .1]], '#a19c92', { sides: N });
  // glazed slit with a steel frame up the south face, doors at its foot
  for (let k = 0; k < 9; k++) {
    const y0 = 5.4 + k * 2.7, y1 = y0 + 2.5, w = .6, P = (y, u, d) => [u, y, shaft(y) + d];
    b.pushQuad(LIT, P(y0, -w, .12), P(y0, w, .12), P(y1, w, .12), P(y1, -w, .12), '#5a7686');
    for (const s of [-1, 1]) b.pushQuad(WALL, P(y0, s * w - .1, .18), P(y0, s * w + .1, .18), P(y1 + .2, s * w + .1, .18), P(y1 + .2, s * w - .1, .18), silver);
    b.pushQuad(WALL, P(y1, -w, .18), P(y1, w, .18), P(y1 + .2, w, .18), P(y1 + .2, -w, .18), silver);
  }
  prism(b, rect(-1.9, 1.9, 3.6, 5.5), -1, 3.2, grey, { roofHex: silver }); for (const s of [-1, 1]) b.pushQuad(LIT, [s * .85 - .8, .15, 5.54], [s * .85 + .8, .15, 5.54], [s * .85 + .8, 2.6, 5.54], [s * .85 - .8, 2.6, 5.54], '#6f8894');
  letters(b, '한빛탑', { y: 3.35, z: 5.3, h: .8, hex: '#4c535a', depth: .15 });
  // the ring: a tube of dark blue metal and glass, 32 m across, carried by a dish on brackets
  const R = 13.6, q = 2.55, Y = 39.6, T = 14;
  lathe(b, 0, 0, Array.from({ length: T + 1 }, (_, i) => { const a = -PI / 2 + i / T * 2 * PI; return [R + q * cos(a), Y + q * sin(a)]; }), (k, i) => (k === 3 || k === 4 ? '#3f5866' : k < 7 ? (i % 6 ? '#637783' : '#566975') : i % 6 ? '#8097a1' : '#6f858f'), { sides: 54, bucket: (k, i) => (k === 3 || k === 4 ? (i % 6 === 5 ? GLASS : LIT) : WALL) });
  for (const y of [Y - .62, Y + 1.18]) tube(b, Array.from({ length: 55 }, (_, i) => ring(R + Math.sqrt(q * q - (y - Y) ** 2) + .02, i / 27 * PI, y)), .09, silver, { sides: 3 });
  lathe(b, 0, 0, [[shaft(33.9), 33.8], [6.4, 35.4], [11.6, 38.2]], ['#8b9299', '#767d84'], { sides: 40 });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 6 * PI; tube(b, [ring(4.1, a, 32.2), ring(8.2, a, 35.6), ring(12.6, a, 37.5)], .2, silver, { sides: 5 }); }
  // roof inside the ring, dark between eight beams
  lathe(b, 0, 0, [[11.5, 40.2], [5.2, 41.4]], (k, i) => (i % 5 === 0 ? '#8d857c' : i % 10 === 3 ? '#3f3a3c' : '#776d66'), { sides: 40, smooth: false });
  lathe(b, 0, 0, [[5.3, 41.2], [5.3, 45.6], [5.6, 45.6], [5.6, 46.1], [4.7, 46.1]], ['#6f5f59', pale, pale, grey], { sides: 32, smooth: false });
  lathe(b, 0, 0, [[5.36, 42], [5.36, 45]], '#50626c', { sides: 32, smooth: false, bucket: (k, i) => (i % 4 ? LIT : GLASS) });
  // the spire: a cone drawn over to one side, so its west flank stands upright and the east flank leans, in bronze glass panels
  const M = 18, S = 24, top = 91.5, pt = (s, a, o = 0) => { const r = mix(4.9, .3, s) + o; return [-5.6 * s + r * cos(a), mix(46.1, top, s), r * sin(a)]; };
  for (let k = 0; k < M; k++) for (let i = 0; i < S; i++) {
    const s = k / M, t = (k + 1) / M, a = i / S * 2 * PI, c = (i + 1) / S * 2 * PI, west = i > 5 && i < 15;
    b.pushQuad((k + i) % 7 === 0 ? LIT : (k * 3 + i) % 4 ? WALL : GLASS, pt(s, c), pt(s, a), pt(t, a), pt(t, c), west ? ['#84594e', '#7a5248', '#8d6256'][(k + i) % 3] : ['#5f5752', '#6a605a', '#565250'][(k * 2 + i) % 3]);
  }
  for (const a of [PI * .5, PI, PI * 1.5, 0]) tube(b, [pt(0, a, .05), pt(.995, a, .02)], .1, '#c9b8a8', { sides: 4 });
  for (let k = 1; k < 9; k++) tube(b, Array.from({ length: S + 1 }, (_, i) => pt(k / 9, i / S * 2 * PI, .03)), .06, '#94867c', { sides: 3 });
  lathe(b, -5.6, 0, [[.32, top - .1], [.12, 93], [0, 93]], silver, { sides: 8, smooth: false });
  await finishSite(b, { id: 'daejeon-hanbit-tower', name: '대전 한빛탑', en: 'Daejeon Hanbit Tower', gu, enGu, lat: 36.376582, lon: 127.38801, ry: 0, night: 1.25,
    footprint: ellipse(PX, PZ, 23.6, 23.6, 16), coll: [{ pts: ellipse(0, 0, 4.8, 4.8, 10).flat(), h: 34 }, [-1.9, 1.9, 3.6, 5.5, 3.2]],
    notes: 'Documented: 93 m high, shaped after a Silla stone observatory, base of 1,993 granite blocks, middle observation platform reached by lift (https://aroundus.com/p/8338306-hanbit-tower, https://coord.info/WM531N, https://en.wikipedia.org/wiki/Expo_%2793). Position of the foot (off the centre of the plaza), round plaza with its dark ring, the 32 m ring, the brown spire and its lean to the west were compared with satellite imagery. Estimated: shaft profile, level and section of the ring, brackets, spire panels, block count shown, doors, colours and night lighting. No imagery or logos.' });
  walkable('daejeon-hanbit-tower', 0, [{ pts: ellipse(PX, PZ, 23.4, 23.4, 20), h: .1 }]);
};

// Expo Bridge: a pedestrian bridge of about 330 m over the Gapcheon, hung from one red and one blue steel arch. Local x runs south.
sites['daejeon-expo-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.8, .68, .45] });
  const E = 165, S = 50, conc = '#a9a7a0', dark = '#8b8983', steel = '#c9cdd0', red = '#b5372f', blue = '#4a5fb4';
  const deck = x => mix(3.6, 5, (x + E) / (2 * E)) + 3 * (1 - (x / E) ** 2), n = 44, X = i => -E + 2 * E * i / n;
  const strip = (z0, y0, z1, y1, hex) => { // long face from (z0, y0) to (z1, y1), heights over the deck line, seen from the left of z0 to z1
    for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1); b.pushQuad(WALL, [a, deck(a) + y0, z0], [c, deck(c) + y0, z0], [c, deck(c) + y1, z1], [a, deck(a) + y1, z1], hex); }
  };
  // cross section: paved carriageway between two walks, edge beams and a steel box below
  strip(9, .18, 5.3, .18, '#8b7168'); strip(-5.3, .18, -9, .18, '#8b7168');
  // the former carriageway, painted in blocks of grey and sand
  { const tone = ['#8f8e92', '#c79a5e', '#6b6d74', '#a3a2a4', '#c9a36b', '#7f8086', '#8f8e92', '#c08f52', '#a3a2a4']; for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1); b.pushQuad(WALL, [a, deck(a), 4.1], [c, deck(c), 4.1], [c, deck(c), -4.1], [a, deck(a), -4.1], tone[(i * 5 + (i >> 2)) % 9]); } }
  for (const [z0, z1] of [[5.3, 4.1], [-4.1, -5.3]]) strip(z0, .4, z1, .4, conc);
  strip(4.1, .4, 4.1, 0, conc); strip(-4.1, 0, -4.1, .4, conc); strip(5.3, .18, 5.3, .4, conc); strip(-5.3, .4, -5.3, .18, conc);
  strip(9, -.7, 9, .18, steel); strip(-9, .18, -9, -.7, steel);
  strip(5.5, -.9, 9, -.7, dark); strip(-9, -.7, -5.5, -.9, dark); strip(5, -2.2, 5.5, -.9, steel); strip(-5.5, -.9, -5, -2.2, steel); strip(-5, -2.2, 5, -2.2, dark);
  // railings and lamps
  for (const z of [-8.85, 8.85]) {
    for (const h of [.75, 1.3]) tube(b, Array.from({ length: n + 1 }, (_, i) => [X(i), deck(X(i)) + h, z]), h > 1 ? .06 : .035, steel, { sides: 3 });
    for (let i = 0; i <= 100; i++) { const x = -E + 3.3 * i, y = deck(x); addBox(b, x - .05, x + .05, y + .18, y + 1.3, z - .05, z + .05, '#9aa0a5', 0, { top: false }); }
    for (let i = 0; i <= 10; i++) { const x = -E + 6 + 31.8 * i, y = deck(x), s = -Math.sign(z); tube(b, [[x, y, z], [x, y + 4.6, z], [x, y + 5, z + s * .9]], .07, '#7d8489', { sides: 5 }); addBox(b, x - .16, x + .16, y + 4.9, y + 5.05, z + (s > 0 ? .7 : -1.6), z + (s > 0 ? 1.6 : -.7), '#efe9d8', LIT, { bottom: true }); }
  }
  // Two arches on slanting lines. Each springs from a pad in the river outside the deck, crosses over it and lands on the other
  // side: red over the north half, blue over the south half, both leaning on pads that stand close together in the west.
  const H = 36.8, y0 = 2.5, arches = [{ p: [-49.8, -17.3], q: [17.3, 17.1], hex: red, shade: '#96302a' }, { p: [56.5, -17], q: [-9, 16.5], hex: blue, shade: '#35478f' }];
  const at = ({ p, q }, t) => [mix(p[0], q[0], t), y0 + 4 * H * t * (1 - t), mix(p[1], q[1], t)];
  arches.forEach((a, k) => {
    tube(b, Array.from({ length: 33 }, (_, i) => at(a, i / 32)), .95, a.hex, { sides: 8 });
    const dir = Math.atan2(a.q[1] - a.p[1], a.q[0] - a.p[0]);
    for (const [e, s] of [[a.p, -1], [a.q, 1]]) { // rounded pad, longer away from the arch, with a steel shoe
      const c = [e[0] + s * .6 * cos(dir), e[1] + s * .6 * sin(dir)], O = [...ellipse(2.4, 0, 2.7, 2.7, 7, -PI / 2, PI / 2), ...ellipse(-2.4, 0, 2.7, 2.7, 7, PI / 2, PI * 1.5)].map(([u, v]) => [c[0] + u * cos(dir) - v * sin(dir), c[1] + u * sin(dir) + v * cos(dir)]);
      prism(b, O, -7, 1.9, '#c9c6bf', { roofHex: '#dcdad4' });
      const B = [[-1.5, -1.3], [1.5, -1.3], [1.5, 1.3], [-1.5, 1.3]].map(([u, v]) => [e[0] + u * cos(dir) - v * sin(dir), e[1] + u * sin(dir) + v * cos(dir)]); prism(b, B, 1.9, 3.4, '#dcdad4');
    }
    // hangers fan out from the arch to both edges of the deck, 25 anchors an edge shared by the two arches
    for (let i = 0; i < 25; i++) { const x = -39.6 + 3.3 * i; if ((x > 0) !== (k === 1) && i !== 12) continue; const T = k ? mix(.2, .72, 1 - x / 39.6) : mix(.2, .72, (x + 39.6) / 39.6), o = at(a, T); for (const s of [-1, 1]) tube(b, [[x, deck(x) + .2, s * 9.9], [o[0], o[1] - .6, o[2]]], .055, '#dfe1e1', { sides: 3 }); }
  });
  for (let i = 0; i < 25; i++) { const x = -39.6 + 3.3 * i, y = deck(x); for (const s of [-1, 1]) addBox(b, x - .3, x + .3, y - .55, y + .25, min(s * 8.9, s * 10.2), max(s * 8.9, s * 10.2), steel, 0, { bottom: true }); }
  // river piers with rounded cutwaters under the springings, plain piers under the approaches, abutments at both ends
  for (const s of [-1, 1]) {
    prism(b, [...ellipse(s * S, 7, 2.2, 2.2, 7, 0, PI), ...ellipse(s * S, -7, 2.2, 2.2, 7, PI, 2 * PI)], -7, 2.7, conc);
    prism(b, rect(s * S - 3.2, s * S + 3.2, -10, 10), -7, -.2, dark);
    for (const x of [88, 127]) { for (const z of [-3.6, 3.6]) lathe(b, s * x, z, [[.9, -7], [.9, deck(s * x) - 3.2]], conc, { sides: 12 }); prism(b, rect(s * x - 1.1, s * x + 1.1, -5.4, 5.4), deck(s * x) - 3.2, deck(s * x) - 2.2, conc, { bottom: true }); }
    const y = deck(s * E); prism(b, rect(min(s * E, s * E - s * 3), max(s * E, s * E - s * 3), -9.2, 9.2), -7, y - .72, conc);
    prism(b, rect(min(s * E, s * E + s * 7), max(s * E, s * E + s * 7), -9.2, 9.2), -7, y, '#a59c8f');
    for (const z of [-9.2, 9.2]) addBox(b, s * E - .9, s * E + .9, -5, y + 2.6, z - .7, z + .7, '#b4afa5');
  }
  const pier = x => [x - 2.2, x + 2.2, -9.2, 9.2, 2.7], cols = [-127, -88, 88, 127].flatMap(x => [-3.6, 3.6].map(z => [x - .9, x + .9, z - .9, z + .9, 5]));
  await finishSite(b, { id: 'daejeon-expo-bridge', lines: true, name: '대전 엑스포다리', en: 'Daejeon Expo Bridge', gu, enGu, lat: 36.37261, lon: 127.388033, ry: -PI / 2, night: 1.1, near: 2200,
    footprint: rect(-172, 172, -10, 10), coll: [pier(-50), pier(50), ...cols, ...[[-51, -17.9], [18.6, 17.8], [57.8, -17.7], [-10.4, 17.2]].map(([x, z]) => [x - 3.4, x + 3.4, z - 3.4, z + 3.4, 3.2])],
    notes: 'Documented: total length about 330 m, twin steel arches with a 100 m main span and 32 m rise, deck 18 m wide with 4.5 m walks, 100 suspender ropes (https://structurae.net/en/literature/journal-article/design-of-the-expo-bridge-daejon-korea), one red and one blue arch, footbridge (https://www.reportera.co.kr/travel/daejeon-expo-bridge-night-view-2/), position (https://aroundus.com/p/177487013-expo-bridge). Position, heading, the two arches on slanting lines with red in the north and blue in the south, their four pads, the painted deck and the row of anchors were compared with satellite imagery. Estimated: height above water (the 32 m rise is taken from the deck), arch section, hanger layout, pier positions, deck level over the river plain, railings and lamps. The deck is walkable.' });
  walkable('daejeon-expo-bridge', -PI / 2, [{ pts: rect(-172, -E, -9, 9), h: r2(deck(-E)) }, { pts: rect(E, 172, -9, 9), h: r2(deck(E)) },
    ...Array.from({ length: 11 }, (_, i) => { const a = -E + 30 * i, c = a + 30; return { pts: rect(a, c, -9, 9), slope: [deck(a), a, 0, (deck(c) - deck(a)) / 30, 0] }; })]);
};

// World Cup stadium: stands on all four sides of a rectangular pitch, rounded at the corners. Roofs of tile shaped aluminium vaults
// cover the two long sides and turn round the corners, the two ends stay open. Front +z faces west, the pitch runs along local x.
sites['daejeon-worldcup-stadium'] = async () => {
  const b = createHeritageBuilder({ seed: 2002, emissive: [.85, .82, .7], waterOpts: { rough: .2, metal: .3 } });
  const conc = '#bab7b0', dark = '#94928d', alu = '#b9c1c5', alu2 = '#c9d0d3', white = '#dcdfe1';
  // Rounded rectangle, half sizes a (x) and c (z), corner radius r, always the same number of points: a corner of 6 steps, then a straight.
  const NC = 6, STR = [10, 9, 10, 9], CS = [[1, 1], [-1, 1], [-1, -1], [1, -1]], N = 62;
  const rr = (a, c, r) => { const K = CS.map(([sx, sz], k) => Array.from({ length: NC + 1 }, (_, i) => { const t = (k + i / NC) * PI / 2; return [sx * (a - r) + r * cos(t), sz * (c - r) + r * sin(t)]; })), P = [];
    K.forEach((q, k) => { P.push(...q); const s = q[NC], e = K[(k + 1) % 4][0]; for (let i = 1; i < STR[k]; i++) P.push([mix(s[0], e[0], i / STR[k]), mix(s[1], e[1], i / STR[k])]); }); return P; };
  const A = 107, B = 87, RO = 44, cache = new Map(), ringOf = (a, c, r) => { const k = [a, c, r].map(r2).join(); if (!cache.has(k)) cache.set(k, rr(a, c, r)); return cache.get(k); };
  const inner = f => ringOf(mix(61.5, A, f), mix(43.5, B, f), mix(4, RO, f)), outer = o => ringOf(A + o, B + o, RO + o);
  const V3 = (P, y) => i => [P[i % N][0], typeof y === 'function' ? y(i % N) : y, P[i % N][1]], end = ringOf(A, B, RO).map(p => min(1, max(0, (abs(p[1]) - 40) / 30))), top = i => mix(25, 28.5, end[i]);
  const band = (P, Q, hex, { flip = false, bucket = WALL, keep = () => true } = {}) => { for (let i = 0; i < N; i++) { if (!keep(i)) continue; const q = [P(i + 1), P(i), Q(i), Q(i + 1)]; b.pushQuad(typeof bucket === 'function' ? bucket(i) : bucket, ...(flip ? q.reverse() : q), typeof hex === 'function' ? hex(i) : hex); } };
  // the middle steps of both short sides hold the tunnels to the pitch
  const mid = i => abs((inner(0)[i][1] + inner(0)[(i + 1) % N][1]) / 2) < 2 && abs(inner(0)[i][0]) > 50, gate = i => mid(i % N);
  const O = ringOf(117, 102, 50); prism(b, O, -9, .12, '#a5a29b', { roofHex: '#b3aea5' });
  // pitch with running strip, stripes, lines and goals
  flat(b, inner(0), .16, '#6d7470'); flat(b, rect(-60.5, 60.5, -42, 42.5), .18, '#4c7040');
  for (let i = 0; i < 14; i++) flat(b, rect(-56 + 8 * i, -48 + 8 * i, -37, 37), .2, i % 2 ? '#517a43' : '#4a713d');
  const line = (x0, x1, z0, z1) => flat(b, rect(x0, x1, z0, z1), .24, '#e8ebe6');
  for (const k of [-1, 1]) {
    line(-52.5, 52.5, k * 34 - .1, k * 34 + .1); line(k * 52.5 - .1, k * 52.5 + .1, -34, 34); line(k * 36 - .1, k * 36 + .1, -20.2, 20.2);
    for (const q of [-1, 1]) line(min(k * 36, k * 52.5), max(k * 36, k * 52.5), q * 20.2 - .1, q * 20.2 + .1);
    for (const q of [-1, 1]) tube(b, [[k * 52.6, .2, q * 3.66], [k * 52.6, 2.6, q * 3.66]], .08, '#f0f1f0', { sides: 4 });
    tube(b, [[k * 52.6, 2.6, -3.7], [k * 52.6, 2.6, 3.7]], .08, '#f0f1f0', { sides: 4 });
  }
  line(-.1, .1, -34, 34);
  for (let i = 0; i < 24; i++) { const p = r => [r * cos(i * PI / 12), .24, r * sin(i * PI / 12)], q = r => [r * cos((i + 1) * PI / 12), .24, r * sin((i + 1) * PI / 12)]; b.pushQuad(WALL, p(9.05), p(9.25), q(9.25), q(9.05), '#e8ebe6', [0, 1, 0]); }
  // two tiers of blue seats with a dark gallery between them
  const blue = ['#2b478a', '#33529a', '#3b5ba0', '#2f4c90', '#4a689f'];
  const tier = (f0, f1, y0, y1, n) => { for (let k = 0; k < n; k++) {
    const a = inner(f0 + (f1 - f0) * k / n), c = inner(f0 + (f1 - f0) * (k + 1) / n), h = j => i => mix(y0(i), y1(i), j / n), keep = i => !gate(i) || h(k + 1)(i) > 6.4;
    band(V3(a, h(k)), V3(a, h(k + 1)), '#8b9097', { flip: true, keep }); band(V3(a, h(k + 1)), V3(c, h(k + 1)), i => (i % 5 === 3 ? '#a4a6a8' : blue[(b.rng() * 5) | 0]), { flip: true, keep });
  } };
  tier(0, .42, () => 1.6, () => 9.4, 6); tier(.5, 1, () => 12.6, top, 8);
  band(V3(inner(.42), 9.4), V3(inner(.42), 10.4), '#c9cdd0', { flip: true }); band(V3(inner(.42), 10.4), V3(inner(.44), 10.4), '#c9cdd0', { flip: true }); band(V3(inner(.44), 10.4), V3(inner(.44), 9.5), '#c9cdd0', { flip: true });
  band(V3(inner(.44), 9.5), V3(inner(.56), 9.5), '#77797b', { flip: true }); band(V3(inner(.56), 9.5), V3(inner(.56), 13), '#3f4a55', { flip: true, bucket: () => (b.rng() < .5 ? LIT : GLASS) });
  band(V3(inner(.5), 12), V3(inner(.5), 13.6), '#c9cdd0', { flip: true }); band(V3(inner(.56), 12), V3(inner(.5), 12), dark);
  for (let i = 0; i < N; i++) if (gate(i)) { // tunnels to the pitch at both ends
    const p = inner(0), q = outer(0), j = (i + 1) % N, P = (r, k, y) => [r[k][0], y, r[k][1]];
    b.pushQuad(WALL, P(q, i, .13), P(p, i, .13), P(p, i, 6.4), P(q, i, 6.4), dark); b.pushQuad(WALL, P(p, j, .13), P(q, j, .13), P(q, j, 6.4), P(p, j, 6.4), dark); b.pushQuad(WALL, P(p, i, 6.4), P(p, j, 6.4), P(q, j, 6.4), P(q, i, 6.4), dark);
  }
  // rim, raking underside, concourse, glazed wall behind, raking ribs
  band(V3(outer(0), top), V3(outer(0), i => top(i) + 1.4), conc, { flip: true }); band(V3(outer(.5), i => top(i) - 1.2), V3(outer(.5), i => top(i) + 1.4), conc); band(V3(outer(.5), i => top(i) + 1.4), V3(outer(0), i => top(i) + 1.4), conc);
  band(V3(outer(-15), 12.5), V3(outer(.5), i => top(i) - 1.2), dark);
  band(V3(outer(-15), 6.6), V3(outer(-15), 12.5), i => (i % 2 ? '#48606e' : '#c3c0b8'), { bucket: i => (i % 2 ? (b.rng() < .6 ? LIT : GLASS) : WALL) });
  const open = { keep: i => !gate(i) };
  band(V3(outer(-8), -5), V3(outer(-8), 5.4), i => (i % 3 === 1 ? '#7e858a' : conc), open); band(V3(outer(-7.94), .4), V3(outer(-7.94), 3.6), '#4f6876', { bucket: LIT, keep: i => !gate(i) && i % 3 === 1 });
  band(V3(outer(-3), 5.4), V3(outer(-3), 6.6), white); band(V3(outer(-3), 6.6), V3(outer(-15), 6.6), '#a7a39a'); band(V3(outer(-3), 5.4), V3(outer(-8), 5.4), dark, { flip: true });
  band(V3(outer(-3.05), 6.6), V3(outer(-3.05), 7.7), '#9fb0b8', { bucket: GLASS });
  for (let i = 0; i < N; i++) {
    const p = outer(0)[i], q = outer(1)[i]; let nx = q[0] - p[0], nz = q[1] - p[1]; const l = hypot(nx, nz) || 1; nx /= l; nz /= l; const w = .45;
    const L = [[-4.2, -5], [-2, -5], [1.6, top(i) - .2], [.4, top(i) - .2], [-13.6, 13.2], [-13.6, 11.2], [-4.2, 11.6]].map(([o, y]) => [p[0] + nx * o, y, p[1] + nz * o]), V = (k, d) => [L[k][0] - nz * w * d, L[k][1], L[k][2] + nx * w * d];
    for (const d of [-1, 1]) for (const f of [[0, 1, 2, 3], [0, 3, 4, 6], [6, 4, 5]]) { const c = f.map(k => V(k, d)); if (d > 0) c.reverse(); if (c.length > 3) b.pushQuad(WALL, ...c, white); else b.pushTri(WALL, ...c, white); }
    b.pushQuad(WALL, V(1, -1), V(2, -1), V(2, 1), V(1, 1), white);
  }
  // roofs over the long sides: twelve bays, a fixed vault at the back and a sliding one over it, white trusses between the bays that reach on to the pitch
  const HX = 55, n = 12, PW = 2 * HX / n, surf = z => mix(40.5, 33, (z - 45) / 47), bay = (w, p, q, r = .22, hex = white) => tube(b, [p, q], r, hex, { sides: w });
  for (const s of [1, -1]) {
    const vault = (x0, za, zb, up, hex) => { sheet(b, (u, v) => { const U = s > 0 ? 1 - u : u, z = mix(za, zb, v); return [x0 + .35 + (PW - .7) * U, surf(z) + up + 1.5 * sin(U * PI), s * z]; }, 6, 1, hex, { thick: .3, underHex: '#a3aaae' }); };
    for (let i = 0; i < n; i++) { const x0 = -HX + PW * i; vault(x0, 91.5, 66, 0, i % 2 ? alu : '#b2babf'); vault(x0, 80, 58.5, 1.1, i % 2 ? alu2 : '#c2cacd'); }
    for (let i = 0; i <= n; i++) { const x = -HX + PW * i, Z = [92, 80, 68, 56.5, 45.5], hi = z => surf(z) + 1 + 2.4 * sin((92 - z) / 46.5 * PI * .8);
      tube(b, Z.map(z => [x, hi(z) + .6, s * z]), .26, white, { sides: 5 }); tube(b, [[x, surf(92) - .9, s * 92], [x, surf(45.5) - .9, s * 45.5]], .3, white, { sides: 5 });
      for (let k = 0; k < 4; k++) bay(3, [x, k % 2 ? surf(Z[k]) - .9 : hi(Z[k]) + .6, s * Z[k]], [x, k % 2 ? hi(Z[k + 1]) + .6 : surf(Z[k + 1]) - .9, s * Z[k + 1]], .16);
      tube(b, [[x, -4, s * 97], [x, surf(92) - .6, s * 92.4]], .5, white, { sides: 7 }); }
    for (const [z, d] of [[45.5, .6], [51, .4], [45.5, -.9]]) tube(b, [[-HX, surf(z) + d, s * z], [HX, surf(z) + d, s * z]], .24, white, { sides: 5 });
    for (let i = 0; i < 2 * n; i++) bay(3, [-HX + PW * i / 2, surf(i % 2 ? 51 : 45.5) + .4, s * (i % 2 ? 51 : 45.5)], [-HX + PW * (i + 1) / 2, surf(i % 2 ? 45.5 : 51) + .4, s * (i % 2 ? 45.5 : 51)], .15);
    for (let i = 0; i < n; i++) { const x = -HX + PW * (i + .5); addBox(b, x - 1.8, x + 1.8, 37.9, 38.8, s * 45.5 - .35, s * 45.5 + .35, '#dfe6ea', LIT, { bottom: true }); }
    // corners: a smooth quarter fan of sheet metal inside, an open lattice of white tubes outside it, cut off straight at the open ends
    for (const e of [1, -1]) {
      const CX = e * (HX + 1), CZ = s * 45, Q = (rx, rz, t, y) => [CX + e * rx * cos(t), y, CZ + s * rz * sin(t)], T = k => k / 8 * PI / 2;
      sheet(b, (u, v) => { const t = (e * s > 0 ? 1 - u : u) * PI / 2; return Q(mix(33, 4, v), mix(33, 4, v), t, mix(35.5, 38, v)); }, 10, 1, u => (round(u * 10) % 2 ? '#bcc6cb' : '#c4cdd1'), { thick: .5, underHex: '#a3aaae' });
      const rg = [[34, 34, 36.4], [44, 40.5, 37.6], [55, 47, 31.5]];
      rg.forEach(([x, z, y], j) => tube(b, Array.from({ length: 9 }, (_, k) => Q(x, z, T(k), y)), j === 2 ? .42 : .3, white, { sides: 5 }));
      for (let k = 0; k <= 8; k++) { const p = rg.map(([x, z, y]) => Q(x, z, T(k), y)); bay(4, p[0], p[1]); bay(4, p[1], p[2]);
        if (k < 8) for (let j = 0; j < 2; j++) bay(3, k % 2 ? Q(...rg[j].slice(0, 2), T(k), rg[j][2]) : p[j + 1], k % 2 ? Q(...rg[j + 1].slice(0, 2), T(k + 1), rg[j + 1][2]) : Q(...rg[j].slice(0, 2), T(k + 1), rg[j][2]), .18);
        if (k) { const f = Q(59, 51, T(k), -4); tube(b, [f, p[2]], .45, white, { sides: 6 }); } }
    }
  }
  // scoreboards over the open ends with low green roofed stands beside them
  for (const e of [-1, 1]) { const x = e * 104.5, f = e > 0 ? [[x - 1.05, 6], [x - 1.05, -6]] : [[x + 1.05, -6], [x + 1.05, 6]]; addBox(b, x - 1, x + 1, 26.5, 34, -6.4, 6.4, '#dfe2e3', 0, { bottom: true }); for (const z of [-5, 5]) addBox(b, x - .5, x + .5, 20, 26.5, z - .5, z + .5, '#6b7176'); pane(b, wallFrame(f[1], f[0]), 0, 12, 27.2, 33.3, .05, '#27333c', LIT);
    for (const s of [-1, 1]) addBox(b, x - 1.6, x + 1.4, 27.6, 28, s * 10, s * 31, '#7fae9f', 0, { bottom: true }); }
  stairs(b, 20, 51, 102, -3.6, .12, '#b5b1a8', { n: 23 });
  const face = B + .9; addBox(b, -25, 25, 14.2, 19.6, face - .8, face + 1.2, '#59636b', 0, { bottom: true });
  letters(b, '대전월드컵경기장', { y: 15.2, z: face + 1.2, h: 3.4, bucket: LIT, hex: '#eef0f0', depth: .3 });
  // collision: the stands in pieces between the points of the outline, both tunnels stay open
  const coll = [], I = inner(0), J = outer(-7.9), run = []; for (let i = 0; i <= N; i++) { if (i < N && !gate(i)) { run.push(i); if (run.length < 5) continue; } if (run.length) { const k = [...run, run.at(-1) + 1].map(v => v % N); coll.push({ pts: [...k.map(v => I[v]), ...k.map(v => J[v]).reverse()].flat().map(v => +v.toFixed(2)), h: 24 }); run.length = 0; } }
  await finishSite(b, { id: 'daejeon-worldcup-stadium', name: '대전 월드컵경기장', en: 'Daejeon World Cup Stadium', gu, enGu, lat: 36.365222, lon: 127.325076, ry: -PI / 2, night: 1.3, near: 2400, yOff: 2.9,
    footprint: O, coll,
    notes: 'Documented: roofs over the two long sides only, made of dozens of tile shaped aluminium panels about 8.4 m wide and 40 m long of which a row slides 15 m, ends uncovered, seats dark blue (https://www.khan.co.kr/article/200109111927221, https://www.seoul.co.kr/news/2001/09/06/20010906018001). Position, heading, rectangular pitch, stands on four sides with rounded corners, the extent of the roofs with twelve bays a side, their curved corners and open lattice, and the scoreboards were compared with satellite imagery. Estimated: height, section of the stands, ribs, truss depth, masts, lettering, colours, tunnels, terrace above the sloping ground and night lighting. No imagery or logos.' });
  walkable('daejeon-worldcup-stadium', -PI / 2, [{ pts: O.filter((_, i) => i % 2 === 0), h: .12 }, { pts: rect(20, 51, 102, 109.4), slope: [.12, 0, 102, 0, -.5] }]);
};

// Outline with extra points along its edges, for walls that follow a curved roof.
const fine = (P, step = 5) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
// Glazed double doors in a dark frame on the wall z, facing +z.
function doors(b, x, z, y, n = 3, w = 2) {
  const W = n * w; addBox(b, x - W / 2 - .15, x + W / 2 + .15, y, y + 2.95, z, z + .12, '#5d656b');
  for (let i = 0; i < n * 2; i++) { const u = x - W / 2 + i * w / 2; b.pushQuad(LIT, [u + .06, y + .05, z + .15], [u + w / 2 - .06, y + .05, z + .15], [u + w / 2 - .06, y + 2.75, z + .15], [u + .06, y + 2.75, z + .15], '#6f8894'); }
}
const posts = (b, z, xs, y = 0) => { for (const x of xs) lathe(b, x, z, [[.13, y - 1], [.13, y + .9], [0, y + .9]], '#8d9296', { sides: 8, smooth: false }); };

// Convention centre, first hall: an exhibition wing in the west and a taller convention wing in the east under flat white roofs with
// raised ribs, a rear strip along both, a glass lobby under a deck between them and an oval drum at the north-east corner.
sites['civic-daejeon-convention'] = async () => {
  const b = createHeritageBuilder({ seed: 107, emissive: [.8, .7, .48], waterOpts: { rough: .13, metal: .4 } });
  const metal = '#b9bfc3', light = '#ccd0d1', stone = '#b7b2a8', glass = '#46626f', frame = '#d5d9da', F = -8;
  const rear = [[-82, -2.2], [-88.9, -32.7], [44, -19.4], [44, -13], [36, -13], [36, -2.5], [1, -2.5], [-18.9, -2.6]];
  const west = [[-77.6, -2.4], [-19, -2.6], [-24.6, 55.7], [-77.7, 55.4]], east = [[1, -2.5], [36, -15.5], [62.1, -13.2], [58.8, 40.2], [.6, 40.4]];
  prism(b, [[-90, -34], [34, -24.5], [42, -41], [63, -41], [64, 58], [-80, 62]], F, .1, '#a9a59d', { roofHex: '#b3afa7' });
  prism(b, rear, -1, 11.5, stone, { roofHex: '#d9dad5' }); parapet(b, rear, 11.5, .9, light);
  windows(b, [-88.9, -32.7], [34.6, -20.3], { y0: 5.4, floors: 1, fh: 4.6, bay: 4.2, style: 'ribbon', sill: 1, head: .9, glass, frame });
  for (let i = 0; i < 6; i++) { const f = wallFrame([-88.9, -32.7], [34.6, -20.3]), u = 30 + i * 13; pane(b, f, u, u + 5.4, .2, 4.6, .07, '#8b9196'); rib(b, f, u - .4, u + 5.8, 4.8, 5.05, 0, 2.2, '#6f767b'); }
  // flat white roofs with an overhanging edge and raised ribs, the exhibition wing steps down along the courtyard
  const top = '#dfe0db', rim = '#c9cccb', slab = (P, y) => { prism(b, inset(outward(P), .9), y, y + .7, rim, { bottom: true, roofHex: top }); };
  const Wm = [[-77.7, -10.4], [-34, -10.4], [-34, 55.6], [-77.7, 55.4]], Ws = [[-34, -8], [-18.5, -8], [-24.6, 55.7], [-34, 55.6]], Em = [[1, -11], [62.1, -13.2], [58.8, 40.2], [.6, 40.4]];
  prism(b, Wm, -1, 17, light, { top: false }); prism(b, Ws, -1, 15.2, light, { top: false }); prism(b, Em, -1, 20.9, light, { top: false });
  slab(Ws, 15.2); slab(Wm, 17); slab(Em, 20.9);
  for (const z of [-6.7, -2.7, 15, 28.7, 37.3, 44.2]) addBox(b, -70, -36.5, 17.7, 18.35, z - .5, z + .5, '#eceeeb');
  for (const x of [12.7, 20, 31.8, 37.6, 47.8]) addBox(b, x - .45, x + .45, 21.6, 22.2, -2.2, 30.5, '#cfd2d0');
  { const f = wallFrame([58.8, 40.2], [.6, 40.4]), nq = 20; for (let i = 0; i < nq; i++) { const u = f.L * i / nq, w = f.L * (i + 1) / nq; b.pushQuad(i % 3 ? GLASS : LIT, f.at(w, 18.4, 4.3), f.at(u, 18.4, 4.3), f.at(u, 20.8, .4), f.at(w, 20.8, .4), '#8aa0a9'); tube(b, [f.at(u, 18.44, 4.3), f.at(u, 20.84, .4)], .08, frame, { sides: 3 }); } b.pushQuad(WALL, f.at(0, 18.3, 4.3), f.at(f.L, 18.3, 4.3), f.at(f.L, 20.7, .4), f.at(0, 20.7, .4), '#aeb5b9'); rib(b, f, 0, f.L, 18.2, 18.5, 4.1, 4.4, frame); }
  // exhibition wing: tall glazing to the street behind raking struts, panels at the side
  const Fw = [[-24.6, 55.7], [-77.7, 55.4]], fw = wallFrame(...Fw);
  windows(b, ...Fw, { y0: .4, floors: 3, fh: 4.4, bay: 2.95, style: 'curtain', glass, frame, lit: .5, fin: .14, finDepth: .3 });
  windows(b, [-19, -2.6], [-24.6, 55.7], { y0: .4, floors: 3, fh: 3.9, bay: 3.2, style: 'curtain', glass, frame, lit: .5, margin: 2 });
  { const f = wallFrame([-77.7, 55.4], [-77.6, -2.4]); for (let i = 0; i < 10; i++) rib(b, f, 3 + i * 5.7, 3.35 + i * 5.7, 0, 12.6, 0, .4, metal); for (let i = 0; i < 9; i++) pane(b, f, 4 + i * 5.7, 7.7 + i * 5.7, 8.6, 11, .06, glass, i % 3 ? GLASS : LIT); }
  for (let i = 0; i < 9; i++) { const x = -76 + i * 6.3; tube(b, [[x, -1, 57.6], [x, 17, 56.2]], .2, light, { sides: 6 }); }
  // convention wing: glass to street and forecourt, a stone frame at the corners, ballroom floor behind louvres
  windows(b, [58.8, 40.2], [.6, 40.4], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4, fin: .14, finDepth: .3 });
  windows(b, [.6, 40.4], [1, -2.5], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4 });
  windows(b, [62.1, -13.2], [58.8, 40.2], { y0: .4, floors: 4, fh: 4.6, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  windows(b, [36, -15.5], [62.1, -13.2], { y0: 9.5, floors: 2, fh: 4.4, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  { const f = wallFrame([58.8, 40.2], [.6, 40.4]); for (let k = 0; k < 7; k++) rib(b, f, 2, 56, 12.9 + k * .5, 13.05 + k * .5, .32, .62, '#aeb5b9', { ends: false }); }
  for (let i = 0; i < 9; i++) { const x = 1.5 + i * 7.1; tube(b, [[x, -1, 44.2], [x, 18.2, 44.4]], .22, light, { sides: 6 }); }
  // glass lobby and its flat canopy on round columns
  const lob = wallFrame([1, -2.5], [-18.9, -2.6]); windows(b, [1, -2.5], [-18.9, -2.6], { y0: .4, floors: 2, fh: 5, bay: 2.5, style: 'curtain', glass, frame, lit: .7, margin: .4 });
  addBox(b, -18.4, .2, 7.2, 7.9, -2.3, 26, light, 0, { bottom: true }); for (const z of [8, 24]) for (const x of [-16.6, -1.4]) lathe(b, x, z, [[.42, -1], [.42, 7.2]], '#dadddd', { sides: 12 });
  flat(b, rect(-18.2, 0, -2.2, 25.7), 7.93, '#8f6c5d'); addBox(b, -18.2, -13.8, 7.9, 10.6, 0, 5.6, '#e6e7e4'); { const g = wallFrame([0, 25.8], [-18.2, 25.8]); pane(b, g, 0, g.L, 7.9, 9.2, 0, '#8fa6b0', GLASS); pane(b, wallFrame([-18.2, 25.7], [0, 25.7]), 0, g.L, 7.9, 9.2, 0, '#8fa6b0', GLASS); }
  for (let i = 0; i < 4; i++) addBox(b, -16 + i * 4, -13.6 + i * 4, 7.12, 7.2, 0, 24, '#e6e2d4', LIT, { bottom: true });
  doors(b, -9, -2.35, .12, 4, 2.2); doors(b, -51, 55.85, .12, 5, 2.2); doors(b, 30, 40.5, .12, 4, 2.2);
  for (const [x, z] of [[-51, 55.8], [30, 40.4]]) addBox(b, x - 8, x + 8, 3.5, 3.85, z, z + 3.4, '#8b9398', 0, { bottom: true });
  letters(b, '대전컨벤션센터', { x: 30, y: 14.3, z: 41.1, h: 2.4, bucket: LIT, hex: '#f0f1ef', depth: .3 }); addBox(b, 16.6, 43.4, 13.8, 17.1, 40.4, 41.1, '#69747b', 0, { bottom: true });
  // oval drum at the north-east corner: pale wall with a glazed band, a dark rim and a white ribbed roof inside it
  const oval = (d, n = 36) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, u = (15.8 + d) * cos(t), v = (8.7 + d) * sin(t), q = -47 * PI / 180; return [48.7 + u * cos(q) - v * sin(q), -26.6 + u * sin(q) + v * cos(q)]; });
  const D = oval(0); prism(b, D, -8, 19.6, light, { top: false }); prism(b, oval(.35), 18.4, 20.2, '#565d62', { top: false, bottom: true });
  for (let i = 0; i < 36; i++) { const j = (i + 1) % 36, p = D[j], q = D[i]; if (q[1] > -17 && q[0] < 50) continue; const f = wallFrame(q, p); for (const [y, h] of [[1, 3.2], [6.4, 2.6], [11, 2.6]]) pane(b, f, .1, f.L - .1, y, y + h, .06, glass, i % 4 === 1 ? LIT : GLASS); }
  { const o = oval(.35), m = oval(-1.7); for (let i = 0; i < 36; i++) { const j = (i + 1) % 36, P = (r, k, y) => [r[k][0], y, r[k][1]]; b.pushQuad(WALL, P(o, j, 20.2), P(o, i, 20.2), P(m, i, 20.2), P(m, j, 20.2), '#4c5358'); b.pushQuad(WALL, P(m, i, 19.5), P(m, j, 19.5), P(m, j, 20.2), P(m, i, 20.2), '#4c5358'); } flat(b, m, 19.5, '#dcddd8'); for (let k = -4; k <= 4; k++) { const u = k * 3, v = 6.6 * Math.sqrt(1 - (u / 14.1) ** 2), q = -47 * PI / 180, W = w => [48.7 + u * cos(q) - w * sin(q), 19.6, -26.6 + u * sin(q) + w * cos(q)]; tube(b, [W(-v), W(v)], .1, '#a9adab', { sides: 3 }); } }
  for (const [x, z, w] of [[-60, -20, 6], [-10, -13, 5]]) addBox(b, x - w, x + w, 11.5, 13.2, z - 2, z + 2, '#c6c9c6');
  for (let i = 0; i < 6; i++) flagpole(b, -17 + i * 3.2, 46, 11, ['#f4f4f2', '#d7e2f1', '#f3e6c8', '#cfe3d3', '#f4f4f2', '#e6d3d3'][i]);
  posts(b, 56, [4, 8, 12, 16, 20, 24]); stairs(b, -14, 26, 59, -2.9, .1, '#bdb9b0', { n: 19 });
  await finishSite(b, { id: 'civic-daejeon-convention', name: '대전컨벤션센터', en: 'Daejeon Convention Center', gu, enGu, lat: 36.375104, lon: 127.39187, ry: 0, yOff: 2, night: 1.2,
    footprint: [[-90, -34], [34, -24.5], [42, -41], [63, -41], [64, 46], [30, 64], [-80, 63]], coll: [{ pts: rear.flat(), h: 12.4 }, { pts: west.flat(), h: 17 }, { pts: east.flat(), h: 21 }, { pts: oval(0, 12).flat(), h: 20 }],
    notes: 'Two wings, rear strip and lobby gap follow the mapped outline (9,336 m2) at the published position. Documented: designed by Tomoon, exhibition halls on the first floor, two ballrooms on the second, first hall about 2,500 m2 (https://en.wikipedia.org/wiki/Daejeon_Convention_Center, https://kpinews.kr/newsView/179548367153235&dt=m). Flat white roofs with raised ribs, the step along the courtyard, the brown deck, the sloping glass edge and the oval drum were compared with satellite imagery. Estimated because no measured drawing was found: height, floor heights, facade division, canopy, columns, colours, sign and night lighting. No imagery or logos.' });
  walkable('civic-daejeon-convention', 0, [{ pts: [[-90, -34], [34, -24.5], [42, -41], [63, -41], [64, 58], [-80, 62]], h: .1 }, { pts: rect(-14, 26, 59, 65), slope: [.1, 0, 59, 0, -.5] }]);
};

// Convention centre, second hall: one large clear span box with solar panels on the north half of its roof, a sunken plant court in
// the south half and a glazed lobby towards the street, opened in 2022.
sites['daejeon-convention-center-2'] = async () => {
  const b = createHeritageBuilder({ seed: 222, emissive: [.8, .72, .52], waterOpts: { rough: .12, metal: .4 } });
  const panel = '#cdd0d0', shade = '#aeb3b5', dark = '#6b7378', glass = '#425d6b', frame = '#dfe2e2';
  const hall = [[-64.9, -66.2], [30.5, -66.1], [30.9, -50.2], [43.5, -49.6], [42.6, 6.9], [47.4, 56], [-65.2, 56]], lobby = [[-65.2, 56], [47.4, 56], [49.2, 76.5], [-67.1, 76]];
  prism(b, [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], -7, .1, '#a7a49d', { roofHex: '#b5b2ab' });
  prism(b, hall, -1, 21.5, panel, { top: false });
  const north = [[-64.9, -66.2], [30.5, -66.1], [30.9, -50.2], [43.5, -49.6], [42.6, 6.9], [43.1, 12], [-65, 12]]; flat(b, outward(north), 21.5, '#dfe1df'); parapet(b, north, 21.5, 1.1, shade);
  // solar field in five blocks of tilted rows, plant screen in the west, a duct line south of the field
  for (let i = 0; i < 5; i++) { const x0 = -50.2 + i * 17, x1 = x0 + 15.9; for (let k = 0; k < 15; k++) { const z = -42.4 + k * 2.7; b.pushQuad(GLASS, [x0, 21.75, z + 2.35], [x1, 21.75, z + 2.35], [x1, 22.4, z], [x0, 22.4, z], k % 2 ? '#2c3647' : '#323d50'); b.pushQuad(WALL, [x1, 21.5, z], [x0, 21.5, z], [x0, 22.4, z], [x1, 22.4, z], '#4a525c'); } }
  addBox(b, -61, -53.6, 21.5, 23.4, -62, -21, '#b3b8b8'); for (let k = 0; k < 9; k++) addBox(b, -61.2, -53.4, 23.4, 23.7, -61 + k * 4.6, -59 + k * 4.6, '#d2d5d4');
  addBox(b, -52, 34, 21.5, 22, 2.6, 3.6, '#8c9294'); addBox(b, -52, 42, 21.5, 22.7, 11.4, 12.2, '#e6e8e6');
  // vertical folds of the metal cladding over a stone base
  const H = outward(hall);
  H.forEach((p, i) => { const q = H[(i + 1) % H.length], f = wallFrame(p, q); if (p[1] > 55 && q[1] > 55) return;
    for (let u = 1.2, k = 0; u < f.L - 1.4; u += 2.4, k++) rib(b, f, u, u + 1.2, 6.2 + (k % 4 === 1 ? 1.4 : 0), 21.4 - (k % 5 === 2 ? 1.8 : 0), 0, .38, k % 3 ? '#d9dbda' : '#bfc4c5', { under: true });
    rib(b, f, 0, f.L, 0, 5.6, 0, .16, '#8f8d87', { ends: false, under: false }); });
  // loading docks on the west side, meeting room windows on the east side
  { const f = wallFrame([-65.2, 56], [-64.9, -66.2]); for (let i = 0; i < 8; i++) { pane(b, f, 14 + i * 13, 19.4 + i * 13, .2, 5, .22, '#7c8387'); rib(b, f, 13.4 + i * 13, 20 + i * 13, 5.2, 5.5, .1, 2.4, dark); } }
  { for (const [p, q] of [[[43.5, -49.6], [42.6, 6.9]], [[42.6, 6.9], [47.4, 56]]]) { const g = wallFrame(p, q); for (let u = 2.4; u + 4.4 < g.L; u += 4.8) { pane(b, g, u, u + 4.2, 15.6, 18.6, .43, glass, b.rng() < .4 ? LIT : GLASS); pane(b, g, u, u + 4.2, .6, 4.6, .2, glass, b.rng() < .5 ? LIT : GLASS); } rib(b, g, 2, g.L - 2, 15.1, 15.5, 0, .7, frame); rib(b, g, 2, g.L - 2, 18.7, 19.1, 0, .7, frame); } }
  // lobby: three storeys of glass inside a deep white frame that leans over the forecourt
  prism(b, lobby, -1, 19, '#51666f', { top: false }); flat(b, [[-65.2, 68], [48.4, 68], [49.2, 76.5], [-67.1, 76]], 19, '#9ea3a3');
  windows(b, [49.2, 76.5], [-67.1, 76], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .55, margin: .6, fin: .16, finDepth: .35 });
  windows(b, [47.4, 56], [49.2, 76.5], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .5, margin: .6 });
  windows(b, [-67.1, 76], [-65.2, 56], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .5, margin: .6 });
  const Y = () => 21.3, fins = [[[-68, 54], [-66.7, 54], [-67.9, 83], [-69.2, 83]], [[47, 57], [48.2, 57], [53.5, 83], [52.1, 83]]];
  { // roof of the south half: a blue grey plane over hall and lobby with a white framed court sunk into it
    const R = [[-66.2, 12], [43.4, 12], [48, 56], [54.2, 86], [-69.4, 86]], hole = rect(-52.5, 21.5, 14.6, 68); flat(b, R, 22.8, '#aebbc2', { holes: [hole] }); prism(b, R, 21.3, 22.8, '#eceded', { top: false });
    flat(b, [[-68.8, 71], [51, 71], [54.2, 86], [-69.4, 86]], 21.3, '#e3e4e2', { up: false });
    const [h0, h1, h2, h3] = hole, inn = (p, q) => b.pushQuad(WALL, [p[0], 18.6, p[1]], [q[0], 18.6, q[1]], [q[0], 23.5, q[1]], [p[0], 23.5, p[1]], '#d4d8d8'); inn(h0, h1); inn(h1, h2); inn(h2, h3); inn(h3, h0);
    for (const [x0, x1, z0, z1] of [[-53.4, 22.4, 13.7, 14.6], [-53.4, 22.4, 68, 68.9], [-53.4, -52.5, 14.6, 68], [21.5, 22.4, 14.6, 68]]) { addBox(b, x0, x1, 22.8, 23.5, z0, z1, '#f0f1ef'); }
    flat(b, hole, 18.6, '#75635a'); for (const [x0, x1, z0, z1, h] of [[-38, -8, 20, 21.4, 1], [-42, 21.4, 25.5, 28, 1.4], [-34, -2, 32, 38.5, 1.8], [-26, -4, 40, 46, 1.6], [-22, 14, 48, 50, 1.2], [-52, 21, 53.5, 55, 1.4], [-20, 8, 57, 62.5, 1.7], [-14, 20, 64, 66, 1.2]]) addBox(b, x0, x1, 18.6, 18.6 + h, z0, z1, '#b9bcbc');
    flat(b, rect(-2, 9, 35, 41), 18.66, '#a5643f'); flat(b, rect(-36, -26, 40, 45), 18.66, '#8d7b43'); flat(b, rect(2, 11, 57.5, 62), 18.66, '#a5643f'); addBox(b, 14, 18.4, 18.6, 21.2, 17, 21, '#d9dad2'); for (let k = 0; k < 12; k++) addBox(b, -52.3, -48.4, 18.6, 20.4, 16 + k * 4.4, 19 + k * 4.4, '#aeb3b3');
  }
  for (const q of fins) { prism(b, q, -5, x => Y(x), '#e6e7e6', { top: false }); }
  for (const [x0, x1] of [[-67.6, -52.6], [21.6, 50.4]]) addBox(b, x0, x1, 19, 21.3, 55.5, 56.5, panel);
  for (let i = 0; i < 9; i++) { const x = -58 + i * 12.5; lathe(b, x, 80.6, [[.5, -5], [.5, Y(x) + .1]], '#dfe1e0', { sides: 14 }); }
  for (let i = 0; i < 16; i++) { const x = -62 + i * 7.2; b.pushQuad(LIT, [x, Y(x) - .06, 77.4], [x + 3.4, Y(x + 3.4) - .06, 77.4], [x + 3.4, Y(x + 3.4) - .06, 77.9], [x, Y(x) - .06, 77.9], '#efe9da'); }
  addBox(b, -22, 14, 5.5, 6, 76, 81.5, '#e4e5e4', 0, { bottom: true }); for (const x of [-14, -4, 6]) doors(b, x, 76.5, .12, 3, 2.1);
  { // the kit has no digits, so the 2 is drawn here between two lines of letters
    const h = 1.9, O = { y: 6.25, z: 81.1, h, bucket: LIT, hex: '#f3f3f0', depth: .3 }, W = 14.15 * h, x0 = -4 - W / 2, left = 9.73 * h, two = left + .16 * h, right = 3.32 * h;
    letters(b, '대전컨벤션센터 제', { ...O, x: x0 + left / 2 }); letters(b, '전시장', { ...O, x: x0 + two + .78 * h + .16 * h + right / 2 });
    const S = [[.05, .8], [.25, 1], [.65, 1], [.85, .78], [.8, .55], [.05, .06], [.9, .06]].map(([u, v]) => [x0 + two + u * .7 * h, 6.25 + .11 + v * (h - .22), 81.25]); tube(b, S, .11, '#f3f3f0', { bucket: LIT, sides: 4 });
  } tube(b, [[-18, 6.2, 81.05], [10, 6.2, 81.05]], .1, dark, { sides: 4 });
  // stairs over the full entrance width
  stairs(b, -30, 22, 84, -3.6, .1, '#b7b3aa', { n: 23 });
  for (let i = 0; i < 5; i++) flagpole(b, 28 + i * 3.6, 82.6, 12, ['#f4f4f2', '#d9e2f0', '#f1e4c6', '#cfe3d3', '#f4f4f2'][i]);
  await finishSite(b, { id: 'daejeon-convention-center-2', name: '대전컨벤션센터 제2전시장', en: 'Daejeon Convention Center Exhibition Hall 2', gu, enGu, lat: 36.375329, lon: 127.389482, ry: 0, yOff: .6, night: 1.2,
    footprint: [[-70, -69], [33, -69], [33, -53], [46, -53], [45, 7], [51, 60], [53, 85], [-70, 85]], coll: [{ pts: hall.flat(), h: 22 }, { pts: lobby.flat(), h: 19 }, ...fins.map(q => ({ pts: q.flat(), h: 20 }))],
    notes: 'On the mapped outline (16,239 m2) west of the first hall. Documented: opened 2022 on the former trade exhibition hall site, 2 basement and 3 upper floors, 49,754 m2 floor area, 10,151 m2 exhibition hall on the first floor for 8,000 people, meeting rooms on the third floor (https://kpinews.kr/newsView/179548367153235&dt=m, https://en.wikipedia.org/wiki/Daejeon_Convention_Center). Roof edges, the five solar blocks, the blue grey south roof and its sunken court were compared with satellite imagery. Estimated because no drawing or facade description was found: height, cladding, lobby glazing and frame, what stands in the court, docks, stairs, colours, sign and night lighting. No imagery or logos.' });
  walkable('daejeon-convention-center-2', 0, [{ pts: [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], h: .1 }, { pts: rect(-30, 22, 84, 91.4), slope: [.1, 0, 84, 0, -.5] }]);
};

// National Science Museum: the square exhibition hall with a garden roof, sixteen round turrets and a broad pale skylight vault, the
// white planetarium dome in the north and long barrel vaulted halls on both sides. The front faces the central square in the east.
sites['daejeon-national-science-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 1990, emissive: [.8, .68, .44], waterOpts: { rough: .15, metal: .35 } });
  const stone = '#c4b9a7', stone2 = '#b3a795', trim = '#ddd8cc', glass = '#47606c', frame = '#cfd1ce', roofC = '#8f938f';
  const hall = rect(-36.5, 36.5, -33.5, 33.5), CX = 68.5, CZ = 3.2;
  prism(b, rect(-37.5, 37.5, -34.5, 43), -7, .1, '#a8a196', { roofHex: '#b9b2a6' });
  prism(b, hall, -1, 13.6, stone, { roofHex: roofC }); parapet(b, hall, 13.6, 1.4, trim, { t: .6 });
  // stone panels: pilasters, plinth and string courses, tall windows below, a band above
  outward(hall).forEach((p, i, Q) => {
    const q = Q[(i + 1) % 4], f = wallFrame(p, q), n = round(f.L / 6.1), w = f.L / n;
    rib(b, f, 0, f.L, 0, 1.1, 0, .3, stone2, { ends: false, under: false }); rib(b, f, 0, f.L, 6.7, 7.3, 0, .3, trim, { ends: false });
    for (let k = 0; k <= n; k++) { const u = min(f.L, max(0, k * w)); rib(b, f, max(0, u - .55), min(f.L, u + .55), 1.1, 13.6, 0, .5, stone2, { under: false }); }
    const front = p[1] > 0 && q[1] > 0;
    for (let k = 0; k < n; k++) { const mid = front && abs((k + .5) * w - f.L / 2) < 11; if (mid) continue;
      pane(b, f, k * w + 1.2, k * w + w - 1.2, 2, 5.9, .06, glass, b.rng() < .4 ? LIT : GLASS); rib(b, f, k * w + w / 2 - .06, k * w + w / 2 + .06, 2, 5.9, .06, .16, frame, { under: false }); rib(b, f, k * w + 1, k * w + w - 1, 1.75, 2, 0, .22, trim, { under: false });
      pane(b, f, k * w + 1.2, k * w + w - 1.2, 8.6, 11.6, .06, glass, b.rng() < .3 ? LIT : GLASS); for (const t of [1 / 3, 2 / 3]) rib(b, f, mix(k * w + 1.2, k * w + w - 1.2, t) - .06, mix(k * w + 1.2, k * w + w - 1.2, t) + .06, 8.6, 11.6, .06, .16, frame, { under: false }); }
  });
  // round turrets: four round every corner court of the roof, the outermost stand on the building corners down to the ground
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [x, z, y] of [[35, 32, -2], [18.4, 32, 1], [35, 16.4, 1], [18.4, 16.4, 13.6]]) {
    lathe(b, sx * x, sz * z, [[2.5, y], [2.5, 16.4], [2.75, 16.9], [0, 17.5]], [stone, trim, '#d6d6d2'], { sides: 12, smooth: false });
  }
  // garden roof: lawns, a pool court and paved decks between the turrets
  const bed = (x0, x1, z0, z1, hex, y = 13.7) => flat(b, rect(x0, x1, z0, z1), y, hex);
  bed(19, 35.8, -32.8, -16.8, '#5f9a63'); bed(19, 35.8, 16.8, 32.8, '#24616a'); bed(-35.8, -19, -32.8, -16.8, '#4a8c72'); bed(-35.8, -19, 16.8, 32.8, '#98a05e');
  bed(19, 35.8, -16, 16, '#c6c4be'); bed(-35.8, -19, -16, 16, '#5a9a57'); bed(-18.6, 18.6, 18.4, 32.8, '#b3b4b2'); bed(-18.6, 18.6, -32.8, -18.4, '#737b5c');
  for (const [x, z, r] of [[-26, -8, 2], [-25, 8, 2.4], [-30, 2, 1.4], [-6, -27, 2.1], [7, -26, 1.7]]) lathe(b, x, z, [[r * .7, 13.7], [r, 13.8 + r * .5], [r * .7, 13.8 + r * 1.1], [0, 13.8 + r * 1.35]], ['#4b5f38', '#566b40', '#5f7547'], { sides: 9 });
  // skylight: a broad low vault with its ridge along x and a smaller hipped bay at each end, white panels in a fine grid
  const sky = ['#cddde7', '#c2d5e1', '#d6e3ea'], P2 = (x, t) => [x, 14.7 + 4.6 * (1 - t * t), t * 18];
  prism(b, rect(-15.6, 15.6, -18.2, 18.2), 13.6, 14.7, trim, { top: false });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const x = -15.6 + 3.9 * i, t = -1 + j / 6, T = t + 1 / 6; b.pushQuad(LIT, P2(x, T), P2(x + 3.9, T), P2(x + 3.9, t), P2(x, t), sky[(i * 2 + j) % 3]); }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) { const t = -1 + j / 6, T = t + 1 / 6, x = s * 15.6, q = [[x, 14.7, t * 18], [x, 14.7, T * 18], P2(x, T), P2(x, t)]; b.pushQuad(WALL, ...(s < 0 ? q : q.reverse()), '#aebfca'); }
    const f = (u, v) => { const t = mix(-1, 1, s > 0 ? 1 - u : u), w = mix(13.6, 9.5, v); return [s * mix(20.4, 14.4, v), 14.4 + 3 * v * (1 - .55 * t * t), t * w]; }; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) b.pushQuad(LIT, f(i / 9, j / 2), f((i + 1) / 9, j / 2), f((i + 1) / 9, (j + 1) / 2), f(i / 9, (j + 1) / 2), sky[(i + j) % 3]);
    for (const q of [-1, 1]) { const T = [[s * 20.4, 14.4, q * 13.6], [s * 14.4, 14.4, q * 13.6], [s * 14.4, 15.75, q * 9.5]]; b.pushTri(WALL, ...(s * q > 0 ? [T[0], T[2], T[1]].reverse() : [T[0], T[2], T[1]]), '#aebfca'); }
    prism(b, rect(min(s * 15.6, s * 20.5), max(s * 15.6, s * 20.5), -13.7, 13.7), 13.6, 14.4, trim, { top: false });
  }
  tube(b, [[-15.6, 19.36, 0], [15.6, 19.36, 0]], .16, '#8d9ba5', { sides: 4 }); for (let i = 0; i <= 8; i += 2) tube(b, Array.from({ length: 9 }, (_, k) => { const p = P2(-15.6 + 3.9 * i, -1 + k / 4); return [p[0], p[1] + .04, p[2]]; }), .07, '#e3e9ec', { sides: 3 });
  // entrance portal: four square piers, a deep beam with the name, glass behind, broad steps
  for (const x of [-11, -4.2, 4.2, 11]) addBox(b, x - .7, x + .7, -2, 10.2, 36.6, 38, stone2);
  addBox(b, -13, 13, 10.2, 13.2, 33.4, 38.4, trim, 0, { bottom: true }); addBox(b, -13.3, 13.3, 13.2, 13.55, 33.2, 38.7, stone2, 0, { bottom: true });
  windows(b, [10.4, 34], [-10.4, 34], { y0: .3, floors: 2, fh: 4.9, bay: 2.6, style: 'curtain', glass, frame, lit: .7, margin: .3 }); doors(b, 0, 34.1, .12, 5, 2.1);
  letters(b, '국립중앙과학관', { y: 10.8, z: 38.4, h: 1.9, bucket: LIT, hex: '#5f6a70', depth: .22 });
  stairs(b, -20, 20, 43, -2.6, .1, '#b9b3a8', { n: 17 }); for (const x of [-21.4, 20]) addBox(b, x, x + 1.4, -5, .9, 43, 47.6, stone2);
  // planetarium: stone drum with a glazed ring, white panelled dome of 23 m, low link to the hall
  lathe(b, CX, CZ, [[14.6, -7], [14.6, .1], [14, .1], [14, 6.2], [14.5, 6.2], [14.5, 7], [12.6, 7], [12.6, 8.6], [11.9, 8.6]], ['#a8a196', '#a8a196', stone, trim, trim, roofC, stone2, trim], { sides: 40, smooth: false });
  lathe(b, CX, CZ, [[14.06, 1.4], [14.06, 5]], glass, { sides: 40, smooth: false, bucket: (k, i) => (i % 3 ? GLASS : LIT) });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, u = [cos(a), sin(a)]; tube(b, [[CX + 14.25 * u[0], .1, CZ + 14.25 * u[1]], [CX + 14.25 * u[0], 6.2, CZ + 14.25 * u[1]]], .3, trim, { sides: 6 }); }
  lathe(b, CX, CZ, dome(14.9, 12.6, 5.6, 7), (k, i) => ((i + k) % 2 ? '#dfe2e2' : '#e8eae9'), { sides: 30 });
  for (let i = 0; i < 10; i++) tube(b, dome(14.96, 12.66, 5.6, 7).map(([r, y]) => [CX + r * cos(i / 5 * PI), y, CZ + r * sin(i / 5 * PI)]), .07, '#b7bcbd', { sides: 3 });
  // long halls under barrel vaults of beige sheet metal: a small one in the north, a large one in the south
  for (const [x0, x1, z0, z1, h, rise, rail] of [[41.2, 50, -31.6, 7.5, 3.4, 3.3, false], [-59.4, -40.8, -36, 31.4, 4.2, 7, true]]) {
    const V = rect(x0, x1, z0, z1), W = x1 - x0, X = u => mix(x0, x1, .5 - .5 * cos(u * PI)), Y = u => h + rise * sin(u * PI), L = round((z1 - z0) / 4), tan = rail ? ['#aca596', '#a39c8e'] : ['#e2dccd', '#d8d2c3'];
    prism(b, V, -7, h, stone2, { top: false });
    for (let k = 0; k < L; k++) sheet(b, (u, v) => [X(u), Y(u), mix(z0, z1, (k + v) / L)], rail ? 10 : 8, 1, rail && k === 4 ? '#d9d4c6' : tan[k % 2]);
    for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 10; i++) { const u = i / 10, t = u + .1, q = [[X(u), h, z], [X(t), h, z], [X(t), Y(t), z], [X(u), Y(u), z]]; b.pushQuad(rail && i > 1 && i < 8 ? (i % 2 ? LIT : GLASS) : WALL, ...(s > 0 ? q : q.reverse()), rail && i > 1 && i < 8 ? glass : stone); }
    const o = { y0: 0, floors: 1, fh: h, bay: 3.4, sill: 1.1, head: .7, glass, frame, lit: .4 }; windows(b, [x1, z1], [x1, z0], o); windows(b, [x0, z0], [x0, z1], o); windows(b, [x1, z0], [x0, z0], o);
    if (rail) windows(b, [x0, z1], [x1, z1], { ...o, style: 'curtain', bay: 2.6, lit: .6 }); else windows(b, [x0, z1], [x1, z1], o);
    for (const x of [x0, x1]) addBox(b, x - .25, x + .25, h - .25, h + .15, z0, z1, trim, 0, { bottom: true });
  }
  prism(b, rect(36, 41.4, -23.8, -18.6), -7, 5, stone, { roofHex: '#d8d2c3' }); prism(b, rect(-41, -36, -6, 6), -7, 4.4, stone, { roofHex: roofC });
  // white glass pavilion before the south corner of the front
  for (const P of [rect(-33, -24.4, 36.6, 48.6), rect(-40, -33, 34.5, 42.5)]) { prism(b, P, -5, 4.2, '#5b7480', { top: false }); windowsAll(b, P, { y0: .1, floors: 1, fh: 4.1, bay: 2.2, style: 'curtain', glass, frame, lit: .6, margin: .2 }); prism(b, P.map(([x, z]) => [x + (x === -33 ? 0 : x < -33 ? -.4 : .4), z]), 4.2, 4.7, '#eceeec', { bottom: true }); }
  prism(b, rect(36, 56.5, -1.5, 7.5), -7, 4.8, stone, { roofHex: roofC }); parapet(b, rect(36, 56, -1.5, 7.5), 4.8, .5, trim); windows(b, [55.5, 7.5], [36.6, 7.5], { y0: 0, floors: 1, fh: 4.6, bay: 2.6, style: 'curtain', glass, frame, lit: .5 });
  letters(b, '천체관', { x: CX, y: 7.3, z: CZ + 13.2, h: 1.2, bucket: LIT, hex: '#5f6a70', depth: .2 });
  addBox(b, CX - 3.6, CX + 3.6, 3.5, 3.9, CZ + 13, CZ + 18, trim, 0, { bottom: true }); for (const x of [-3, 3]) lathe(b, CX + x, CZ + 17.2, [[.22, -6], [.22, 3.5]], frame, { sides: 8 }); doors(b, CX, CZ + 14.1, .12, 2, 2); prism(b, rect(CX - 4, CX + 4, CZ + 10, CZ + 18), -7, .1, '#a8a196'); stairs(b, CX - 4, CX + 4, CZ + 18, -3.2, .1, '#b9b3a8', { n: 20 });
  for (let i = 0; i < 3; i++) flagpole(b, -32 + i * 3, 40, 11, ['#f4f4f2', '#dbe4ef', '#d2e3d5'][i]);
  await finishSite(b, { id: 'daejeon-national-science-museum', name: '국립중앙과학관', en: 'National Science Museum, Daejeon', gu, enGu, lat: 36.376271, lon: 127.375281, ry: 1.3994, yOff: 1.8, night: 1.2,
    footprint: [[-61, -38], [51, -36], [52, -9], [66, -13], [77, -12], [85.5, -4], [86, 7], [80, 17], [74, 24], [62, 24], [55, 15], [39, 15], [39, 44], [-23, 50], [-41, 50], [-42, 33], [-61, 33]],
    coll: [[-36.5, 36.5, -33.5, 33.5, 14.8], { pts: ellipse(CX, CZ, 14.2, 14.2, 12).flat(), h: 18 }, [36, 56, -1.5, 7.5, 5], [41.2, 50, -31.6, 7.5, 6], [-59.4, -40.8, -36, 31.4, 10], [36, 41.4, -23.8, -18.6, 5], [-41, -36, -6, 6, 4.4], [-33, -24.4, 36.6, 48.6, 4.7], [-40, -33, 34.5, 42.5, 4.7], ...[-11, -4.2, 4.2, 11].map(x => [x - .7, x + .7, 36.6, 38, 10])],
    notes: 'Hall (73 x 67 m), narrow link wing and round planetarium stand on three mapped outlines of the campus. Documented: moved here in 1990, permanent exhibition of 8,550 m2, planetarium with a 23 m dome (https://encykorea.aks.ac.kr/Article/E0006246). The garden roof with its round turrets, the white skylight vault, the outer width of the white dome (about 30 m), the barrel vaulted halls north and south and the pavilion were compared with satellite imagery. Estimated because no facade description was found: heights, two storey division, stone cladding, windows, portal, links, colours, signs and night lighting. The other campus buildings stay as mapped. No imagery or logos.' });
  walkable('daejeon-national-science-museum', 1.3994, [{ pts: rect(-37.5, 37.5, -34.5, 43), h: .1 }, { pts: rect(-20, 20, 43, 48.4), slope: [.1, 0, 43, 0, -.5] }, { pts: rect(CX - 4, CX + 4, CZ + 10, CZ + 18), h: .1 }, { pts: rect(CX - 4, CX + 4, CZ + 18, CZ + 24.4), slope: [.1, 0, CZ + 18, 0, -.5] }]);
};

// Daejeon Citizen Observatory: a small building on a wooded ridge with two round domes on one line, the bright planetarium in the
// north and the dark telescope dome in the south, a green roof deck between them and a paved court on the east side.
sites['astro-daejeon-citizen'] = async () => {
  const b = createHeritageBuilder({ seed: 51, emissive: [.8, .66, .42], waterOpts: { rough: .15, metal: .35 } });
  const wall = '#d6d4cd', band2 = '#a9aeb0', brick = '#9a6f5c', glass = '#45606e', frame = '#d9dcdc', green = '#4f7f68', F = -12;
  const court = [[-22.5, -10.5], [-7, -10.5], [-7.5, -19], [-3, -23.4], [4, -23.4], [8.5, -18.5], [15.4, -5], [23.3, 3.8], [24.8, 12.6], [8.5, 16.2], [-5, 16.2], [-9.6, 8], [-22.5, 1]];
  prism(b, court, F, .1, '#99958b', { roofHex: '#c3baab' });
  // two storey body: a metal roofed observing room in the north half, the green roof deck in the south half
  const N1 = rect(-9, 3.2, -7.4, -1), S1 = rect(-8.6, 3.8, -1, 6), all = rect(-9, 3.8, -7.4, 6);
  prism(b, all, -1, 7, wall, { roofHex: green }); parapet(b, S1, 7, .9, frame, { t: .25 });
  prism(b, N1, 7, 9.1, wall, { top: false }); sheet(b, (u, v) => [mix(-9.4, 3.6, u), 9.1 + 1.1 * sin(v * PI), mix(-7.8, -.6, v)], 1, 8, '#aeb6ba', { thick: .15, underHex: band2 });
  for (const [x, s] of [[-9, -1], [3.2, 1]]) for (let i = 0; i < 6; i++) { const z = v => mix(-7.4, -1, v), q = [[x, 9.1, z(i / 6)], [x, 9.1, z((i + 1) / 6)], [x, 9.05 + 1.05 * sin((i + 1) / 6 * PI), z((i + 1) / 6)], [x, 9.05 + 1.05 * sin(i / 6 * PI), z(i / 6)]]; b.pushQuad(WALL, ...(s < 0 ? q : q.reverse()), band2); }
  for (let i = 1; i < 13; i++) tube(b, Array.from({ length: 7 }, (_, k) => [-9.4 + i, 9.14 + 1.1 * sin(k / 6 * PI), mix(-7.8, -.6, k / 6)]), .05, '#8f989d', { sides: 3 });
  outward(all).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % 4]); rib(b, f, 0, f.L, 0, .9, 0, .12, brick, { ends: false, under: false }); rib(b, f, 0, f.L, 3.3, 3.6, 0, .14, band2, { ends: false }); });
  windowsAll(b, all, { y0: 0, floors: 2, fh: 3.5, bay: 2.5, style: 'punched', sill: 1.1, head: .7, gap: .9, glass, frame, lit: .4 }); windows(b, [3.2, -1], [3.2, -7.4], { y0: 6.6, floors: 1, fh: 2.2, bay: 2, sill: .8, head: .5, glass, frame });
  // planetarium: a low drum with a gutter ring and a bright metal dome, joined by a narrow green roofed link
  const Z1 = -16, Z2 = 9.9; prism(b, rect(-3, 3, -12.5, -7.4), -1, 4.4, wall, { roofHex: green }); windows(b, [3, -7.4], [3, -11.2], { y0: 0, floors: 1, fh: 4, bay: 1.9, sill: .9, glass, frame, lit: .5 });
  lathe(b, 0, Z1, [[5.7, -1], [5.7, .9], [5.65, .9], [5.65, 4.7], [6.1, 4.7], [6.1, 5.1], [5.4, 5.1]], [brick, brick, wall, frame, frame, band2], { sides: 40, smooth: false });
  lathe(b, 0, Z1, dome(5.4, 5.1, 5, 9), (k, i) => (k % 3 === 2 ? '#c6cbcd' : (i >> 1) % 2 ? '#d5dadb' : '#dde1e1'), { sides: 40 });
  for (let i = 0; i < 6; i++) { const a = -.9 + i * .36; lathe(b, 0, Z1, [[5.7, 1.6], [5.7, 3.4]], glass, { sides: 2, smooth: false, a0: a, a1: a + .2, bucket: i % 2 ? LIT : GLASS }); }
  // telescope tower with the dark dome, its slit closed, a light cap on top and a gallery round it
  lathe(b, 0, Z2, [[5.2, -1], [5.2, .9], [5.1, .9], [5.1, 8.6], [5.7, 8.6], [5.7, 9.1], [4.7, 9.1], [4.7, 10.3], [4.95, 10.3], [4.95, 10.6]], [brick, brick, wall, band2, frame, band2, wall, frame, frame], { sides: 36, smooth: false });
  lathe(b, 0, Z2, dome(4.8, 4.6, 10.6, 9), (k, i) => (k > 7 ? '#dcdfe2' : i % 4 ? ['#6b6876', '#74717e', '#625f6d'][k % 3] : '#878391'), { sides: 36 });
  { const w = .7, P = (e, u, r) => [r * cos(e), 10.6 + (r - .2) * sin(e), Z2 + u * w]; for (let i = 0; i < 8; i++) { const e = .06 + i * .175, f = e + .175; b.pushQuad(WALL, P(e, 1, 4.88), P(e, -1, 4.88), P(f, -1, 4.88), P(f, 1, 4.88), '#8d8996'); for (const s of [-1, 1]) tube(b, [P(e, s, 4.9), P(f, s, 4.9)], .08, '#b9b7c0', { sides: 4 }); } }
  for (let i = 0; i < 7; i++) { const a = -.7 + i * .42; for (const y of [1.4, 5]) lathe(b, 0, Z2, [[5.15, y], [5.15, y + 1.9]], glass, { sides: 2, smooth: false, a0: a, a1: a + .22, bucket: (i + y | 0) % 3 ? GLASS : LIT }); }
  tube(b, Array.from({ length: 33 }, (_, i) => { const p = ring(5.6, i / 16 * PI, 10.1); return [p[0], p[1], p[2] + Z2]; }), .05, frame, { sides: 4 }); for (let i = 0; i < 16; i++) { const p = ring(5.6, i / 8 * PI, 9.1); tube(b, [[p[0], 9.1, p[2] + Z2], [p[0], 10.1, p[2] + Z2]], .04, frame, { sides: 3 }); }
  // round stair drum with a red brown top beside the entrance, white canopy, steps to the court
  lathe(b, 6.9, -6.9, [[3.1, -1], [3.1, 7.4], [3.3, 7.4], [3.3, 7.9], [2.9, 7.9], [2.9, 7.6]], [wall, frame, frame, frame, wall], { sides: 28, smooth: false }); flat(b, ellipse(6.9, -6.9, 2.9, 2.9, 28), 7.62, '#a2705a');
  for (const y of [1.6, 4.4]) lathe(b, 6.9, -6.9, [[3.14, y], [3.14, y + 1.5]], glass, { sides: 12, smooth: false, a0: -.9, a1: 1.3, bucket: (k, i) => (i % 3 ? GLASS : LIT) });
  prism(b, rect(3.8, 7.6, -4.6, -.8), -1, 3.6, wall, { roofHex: '#e6e8e6' }); addBox(b, 3.7, 9.6, 3.6, 3.95, -4.9, -.4, '#eceeec', 0, { bottom: true }); for (const z of [-4.5, -.8]) lathe(b, 9.2, z, [[.14, -1], [.14, 3.6]], frame, { sides: 8 });
  for (const z of [-3.5, -1.9]) b.pushQuad(LIT, [7.64, .15, z + .75], [7.64, .15, z - .75], [7.64, 2.7, z - .75], [7.64, 2.7, z + .75], '#6f8894');
  addBox(b, 3.8, 11, -1, 1.1, .4, .8, '#b9b4aa'); for (let i = 0; i < 6; i++) addBox(b, 4.2 + i * .45, 7.4, i * .17, .1 + (i + 1) * .17, 1, 4, '#cfcabf');
  addBox(b, 6, 6.5, -1, 1.7, 6.6, 15.4, brick);
  addBox(b, 5.3, 5.55, 4.9, 6.5, -1, 5.6, '#4b565d', 0, { bottom: true }); for (const z of [0, 4.6]) addBox(b, 3.8, 5.3, 5.5, 5.8, z - .1, z + .1, band2, 0, { bottom: true });
  letters(b, '대전시민천문대', { x: 5.55, y: 5.28, z: 2.3, h: .72, bucket: LIT, hex: '#eceeed', depth: .08, dir: [0, -1] });
  // walled terrace on the west side, open to the sky
  for (const [x0, x1, z0, z1, h] of [[-21.8, -9, -9.4, -9, 1.6], [-21.8, -9, -.2, .2, 1.6], [-21.8, -21.3, -9.4, .2, 2.6], [-13.4, -13, -9, -.2, 1.3]]) addBox(b, x0, x1, -1, h, z0, z1, '#cbc5b7');
  flat(b, rect(-21.3, -13.4, -9, -.2), .16, '#6d7a58'); flat(b, rect(-13, -9, -9, -.2), .16, '#94766a');
  for (const [p, q] of [[[24.2, 12.3], [23, 4.2]], [[23, 4.2], [15.4, -4.4]], [[15.4, -4.4], [8.4, -18]]]) { for (const y of [.65, 1.15]) tube(b, [[p[0], y, p[1]], [q[0], y, q[1]]], .05, frame, { sides: 4 }); const m = round(hypot(q[0] - p[0], q[1] - p[1]) / 2); for (let i = 0; i <= m; i++) tube(b, [[mix(p[0], q[0], i / m), .1, mix(p[1], q[1], i / m)], [mix(p[0], q[0], i / m), 1.15, mix(p[1], q[1], i / m)]], .04, frame, { sides: 3 }); }
  await finishSite(b, { id: 'astro-daejeon-citizen', name: '대전시민천문대', en: 'Daejeon Citizen Observatory', gu, enGu, lat: 36.381598, lon: 127.353684, ry: -.314, yOff: 2.3, night: 1.1, town: false,
    footprint: court, coll: [[-9, 3.8, -7.4, 6, 8], [-3, 3, -12.5, -7.4, 4.4], { pts: ellipse(0, Z1, 5.7, 5.7, 10).flat(), h: 9 }, { pts: ellipse(0, Z2, 5.2, 5.2, 10).flat(), h: 13 }, { pts: ellipse(6.9, -6.9, 3.1, 3.1, 8).flat(), h: 7.5 }, [3.8, 7.6, -4.6, -.8, 3.6], [6, 6.5, 6.6, 15.4, 1.7], [-21.8, -9, -9.4, -9, 1.6], [-21.8, -9, -.2, .2, 1.6], [-21.8, -21.3, -9.4, .2, 2.6]],
    notes: 'No mapped outline here. Position, heading, both domes on one line, the building with metal roof and green deck between them, the round stair drum, the walled terrace and the court were compared with satellite imagery. Documented: planetarium on the first floor, observing rooms on the third floor and an auxiliary observing room (https://www.ktriptips.com/kor/tourspot/128344). Estimated: all heights, wall colours, windows, entrance side, sign, dome slit and night lighting. No imagery or logos.' });
  walkable('astro-daejeon-citizen', -.314, [{ pts: court, h: .1 }]);
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
