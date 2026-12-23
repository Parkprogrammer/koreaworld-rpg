// Daejeon Expo park, its convention centres, science museum, bridge, observatory and World Cup stadium.
// Outlines and headings come from the mapped buildings, heights and spans from published figures where notes give a source.
// Run: node scripts/regional-landmarks/chungcheong/daejeon-expo.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { createHeritageBuilder, addBox } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, windows, windowsAll, wallFrame, pane, rib, lathe, dome, tube, sheet, letters, stairs, flagpole, toWorld, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'daejeon-expo', gu = '대전 유성구', enGu = 'Yuseong-gu, Daejeon';
const { PI, cos, sin, min, max, abs, round, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const r2 = v => +v.toFixed(3);
// Floors people can stand on (meta.plat): local outlines at a height, or a slope [y at x0 z0, x0, z0, dy/dx, dy/dz] in the local frame.
function walkable(id, ry, list) {
  const file = path.resolve(import.meta.dirname, '../bespoke', group + '.json'), doc = JSON.parse(fs.readFileSync(file, 'utf8')), e = doc.landmarks.find(o => o.hero.id === id);
  e.meta.plat = list.map(({ pts, h, slope }) => {
    const P = pts.map(([x, z]) => toWorld(x, z, ry).map(r2)); if (!slope) return { pts: P, h };
    const [y, x0, z0, sx, sz] = slope, [X, Z] = toWorld(x0, z0, ry), [a, c] = toWorld(sx, sz, ry); return { pts: P, slope: [r2(y), +c.toFixed(5), r2(-Z), +a.toFixed(5), r2(-X)] };
  });
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
}
const ring = (r, a, y) => [r * cos(a), y, r * sin(a)];

// Hanbit Tower: a flared shaft of granite blocks after an old stone observatory, a round observation deck and a tall ringed cone.
sites['daejeon-hanbit-tower'] = async () => {
  const b = createHeritageBuilder({ seed: 93, emissive: [.55, .66, .8], waterOpts: { rough: .14, metal: .45 } });
  const stone = ['#b9b3a7', '#aea89c', '#c2bcb1', '#b3ada3', '#a69f94'], silver = '#cdd3d8', pale = '#dfe3e5', grey = '#878f96';
  // round terrace with steps to the south
  lathe(b, 0, 0, [[12.4, -5], [12.4, .35], [11.6, .35], [11.6, .7], [0, .7]], ['#a19c92', '#b4afa5', '#a19c92', '#bdb8ae'], { sides: 40, smooth: false });
  // granite courses, laid in bond, with shadow joints
  const N = 32, shaft = y => 4.7 + 4 * Math.pow(max(0, 1 - y / 27), 1.9), C = 24, H = 1.3;
  for (let k = 0; k < C; k++) {
    const y0 = .7 + k * H, tone = Array.from({ length: N / 2 }, () => stone[b.rng() * stone.length | 0]);
    lathe(b, 0, 0, [[shaft(y0), y0], [shaft(y0 + H - .1), y0 + H - .1], [shaft(y0 + H) - .1, y0 + H - .1], [shaft(y0 + H) - .1, y0 + H]], (j, i) => (j ? '#807a70' : tone[((i + k % 2) >> 1) % (N / 2)]), { sides: N, smooth: false });
  }
  // tall glazed slits with dark frames, three round the shaft
  for (const a0 of [PI / 2, PI / 2 + 2 * PI / 3, PI / 2 - 2 * PI / 3]) for (let k = 0; k < 8; k++) {
    const y0 = 8 + k * 2.6, y1 = y0 + 2.45, w = .85, P = (y, u, d) => { const r = shaft(y) + d; return [r * cos(a0) - u * sin(a0), y, r * sin(a0) + u * cos(a0)]; };
    b.pushQuad(LIT, P(y0, w, .16), P(y0, -w, .16), P(y1, -w, .16), P(y1, w, .16), '#5a7686');
    for (const s of [-1, 1]) b.pushQuad(WALL, P(y0, s * w + .16, .22), P(y0, s * w - .16, .22), P(y1 + .15, s * w - .16, .22), P(y1 + .15, s * w + .16, .22), silver);
    b.pushQuad(WALL, P(y1, w, .22), P(y1, -w, .22), P(y1 + .15, -w, .22), P(y1 + .15, w, .22), silver);
  }
  // entrance: glass vestibule under a curved steel canopy
  prism(b, rect(-3, 3, 5, 10.2), -1, 4.2, '#4a606d', { bucket: GLASS, roofHex: grey });
  for (const x of [-3, -1.5, 0, 1.5, 3]) addBox(b, x - .07, x + .07, .7, 4.2, 10.2, 10.32, silver);
  addBox(b, -3.1, 3.1, 3, 3.2, 10.2, 10.35, silver);
  for (const s of [-1, 1]) pane(b, wallFrame([1.45, 10.24], [-1.45, 10.24]), s < 0 ? 0 : 1.5, s < 0 ? 1.4 : 2.9, .75, 2.95, .02, '#7e97a3', LIT);
  sheet(b, (u, v) => [mix(-4.4, 4.4, u), 4.3 + .75 * sin(u * PI), mix(7.2, 12.4, v)], 10, 1, pale, { thick: .22, underHex: grey });
  for (const x of [-3.9, 3.9]) tube(b, [[x, -1, 11.9], [x, 4.4, 11.9]], .13, silver);
  letters(b, '한빛탑', { y: 5.6, z: 9.4, h: 1.1, hex: '#4c535a', depth: .2 });
  tube(b, [[-2.2, 5.5, 9.4], [2.2, 5.5, 9.4]], .08, grey); for (const x of [-1.8, 1.8]) tube(b, [[x, 4.7, 9.4], [x, 5.5, 9.4]], .07, grey);
  stairs(b, -4, 4, 12.3, -3, .7, '#a8a399', { n: 5 });
  // observation deck
  lathe(b, 0, 0, [[4.3, 31.6], [5.4, 32.3], [6, 34], [7.4, 36], [9.6, 37.4]], [pale, silver, silver, '#b9c0c6'], { sides: 48 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; tube(b, [ring(5.5, a, 32.3), ring(6.15, a, 34), ring(7.55, a, 35.95), ring(9.6, a, 37.3)], .09, grey, { sides: 4 }); }
  lathe(b, 0, 0, [[9.6, 37.4], [9.9, 37.6], [9.9, 38.5], [9.7, 38.5]], pale, { sides: 48, smooth: false });
  lathe(b, 0, 0, [[9.7, 38.5], [9.95, 41.6]], '#38505f', { sides: 48, smooth: false, bucket: (k, i) => (i % 4 === 3 ? GLASS : LIT) });
  for (let i = 0; i < 48; i += 2) { const a = i / 48 * 2 * PI; tube(b, [ring(9.74, a, 38.5), ring(9.99, a, 41.6)], .07, pale, { sides: 4 }); }
  lathe(b, 0, 0, [[9.95, 41.6], [10.3, 41.6], [10.3, 42.2], [9.7, 42.6], [7.2, 43.7], [4.9, 44.4], [4.9, 45.6]], [grey, pale, pale, silver, silver, '#aab2b8'], { sides: 48, smooth: false });
  lathe(b, 0, 0, [[10.34, 41.75], [10.34, 41.98]], '#a9cfe6', { sides: 48, bucket: LIT });
  // the cone of light: steel rings with glass between, thinner towards the top
  const cone = y => mix(4.5, .5, (y - 45.6) / 42.4), M = 20;
  for (let k = 0; k < M; k++) {
    const y0 = 45.6 + 42.4 * k / M, h = 42.4 / M, r = cone(y0), r1 = cone(y0 + h), m = y0 + h * .52, rm = cone(m);
    lathe(b, 0, 0, [[r - .1, y0], [rm - .1, m]], '#566f7e', { sides: 24, bucket: k % 2 ? LIT : GLASS });
    lathe(b, 0, 0, [[rm - .1, m], [rm + .16, m], [r1 + .14, y0 + h], [r1 - .1, y0 + h]], [grey, k % 2 ? silver : pale, silver], { sides: 24, smooth: false });
  }
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; tube(b, [ring(cone(45.6) + .2, a, 45.6), ring(cone(88) + .2, a, 88)], .11, pale, { sides: 4 }); }
  lathe(b, 0, 0, [[.75, 88], [.75, 88.6], [.3, 88.9], [.08, 93], [0, 93]], [pale, silver, silver, silver], { sides: 12, smooth: false });
  for (const a of [.4, .8, 2.35, 2.75, 4.2, 5.2]) { const [x, , z] = ring(15.4, a, 0); addBox(b, x - .22, x + .22, -3, .8, z - .22, z + .22, '#8f8a80'); }
  await finishSite(b, { group, id: 'daejeon-hanbit-tower', name: '대전 한빛탑', en: 'Daejeon Hanbit Tower', gu, enGu, lat: 36.376638, lon: 127.388055, ry: 0, night: 1.25,
    footprint: ellipse(0, 0, 13, 13, 12), coll: [{ pts: ellipse(0, 0, 8.6, 8.6, 10).flat(), h: 31 }, [-3, 3, 5, 10.2, 4.2]],
    notes: 'Stands on the mapped outline (about 19 m across). Documented: 93 m high, shaped after a Silla stone observatory, base of 1,993 granite blocks, middle observation platform reached by lift (https://aroundus.com/p/8338306-hanbit-tower, https://coord.info/WM531N, https://en.wikipedia.org/wiki/Expo_%2793). Estimated: level and profile of the observation deck, shaft curve, block count shown, window slits, ring spacing of the cone, entrance, colours and night lighting. No imagery or logos.' });
};

// Expo Bridge: a pedestrian bridge of about 330 m over the Gapcheon, hung from one red and one blue steel arch. Local x runs south.
sites['daejeon-expo-bridge'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.8, .68, .45] });
  const E = 165, S = 50, conc = '#a9a7a0', dark = '#8b8983', steel = '#c9cdd0', red = '#b5372f', blue = '#2b5796';
  const deck = x => mix(3.6, 5, (x + E) / (2 * E)) + 3 * (1 - (x / E) ** 2), n = 44, X = i => -E + 2 * E * i / n;
  const strip = (z0, y0, z1, y1, hex) => { // long face from (z0, y0) to (z1, y1), heights over the deck line, seen from the left of z0 to z1
    for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1); b.pushQuad(WALL, [a, deck(a) + y0, z0], [c, deck(c) + y0, z0], [c, deck(c) + y1, z1], [a, deck(a) + y1, z1], hex); }
  };
  // cross section: paved carriageway between two walks, edge beams and a steel box below
  strip(4.1, 0, -4.1, 0, '#8d8b86'); strip(9, .18, 5.3, .18, '#b9a994'); strip(-5.3, .18, -9, .18, '#b9a994');
  for (const [z0, z1] of [[5.3, 4.1], [-4.1, -5.3]]) strip(z0, .4, z1, .4, conc);
  strip(4.1, .4, 4.1, 0, conc); strip(-4.1, 0, -4.1, .4, conc); strip(5.3, .18, 5.3, .4, conc); strip(-5.3, .4, -5.3, .18, conc);
  strip(9, -.7, 9, .18, steel); strip(-9, .18, -9, -.7, steel);
  strip(5.5, -.9, 9, -.7, dark); strip(-9, -.7, -5.5, -.9, dark); strip(5, -2.2, 5.5, -.9, steel); strip(-5.5, -.9, -5, -2.2, steel); strip(-5, -2.2, 5, -2.2, dark);
  // railings and lamps
  for (const z of [-8.85, 8.85]) {
    for (const h of [.55, .9, 1.3]) tube(b, Array.from({ length: n + 1 }, (_, i) => [X(i), deck(X(i)) + h, z]), h > 1 ? .06 : .035, steel, { sides: 4 });
    for (let i = 0; i <= 100; i++) { const x = -E + 3.3 * i, y = deck(x); addBox(b, x - .05, x + .05, y + .18, y + 1.3, z - .05, z + .05, '#9aa0a5', 0, { top: false }); }
    for (let i = 0; i <= 10; i++) { const x = -E + 6 + 31.8 * i, y = deck(x), s = -Math.sign(z); tube(b, [[x, y, z], [x, y + 4.6, z], [x, y + 5, z + s * .9]], .07, '#7d8489', { sides: 5 }); addBox(b, x - .16, x + .16, y + 4.9, y + 5.05, z + (s > 0 ? .7 : -1.6), z + (s > 0 ? 1.6 : -.7), '#efe9d8', LIT, { bottom: true }); }
  }
  // twin arches, 100 m apart at the springings and 32 m high, each with 25 pairs of ropes
  const y0 = 2.4, arch = x => y0 + 32 * (1 - (x / S) ** 2);
  for (const [z, hex, shade] of [[-4.7, red, '#96302a'], [4.7, blue, '#244878']]) {
    const m = 36, w = .55, sec = i => { const x = -S + 2 * S * i / m, dy = -64 * x / S / S, l = hypot(1, dy), d = mix(.75, 1.15, abs(x) / S); return [[x - dy / l * d, arch(x) + d / l], [x + dy / l * d, arch(x) - d / l]]; };
    for (let i = 0; i < m; i++) {
      const [t, u] = sec(i), [T, U] = sec(i + 1);
      b.pushQuad(WALL, [u[0], u[1], z + w], [U[0], U[1], z + w], [T[0], T[1], z + w], [t[0], t[1], z + w], hex);
      b.pushQuad(WALL, [U[0], U[1], z - w], [u[0], u[1], z - w], [t[0], t[1], z - w], [T[0], T[1], z - w], hex);
      b.pushQuad(WALL, [t[0], t[1], z + w], [T[0], T[1], z + w], [T[0], T[1], z - w], [t[0], t[1], z - w], hex);
      b.pushQuad(WALL, [u[0], u[1], z - w], [U[0], U[1], z - w], [U[0], U[1], z + w], [u[0], u[1], z + w], shade);
    }
    for (let i = 0; i < 25; i++) { const x = -43.2 + 3.6 * i; if (arch(x) - deck(x) < 1.5) continue; for (const d of [-.18, .18]) tube(b, [[x + d, deck(x) + .35, z], [x + d, arch(x) - .6, z]], .05, '#d9dbdb', { sides: 3 }); addBox(b, x - .35, x + .35, deck(x) + .4, deck(x) + .6, z - .2, z + .2, '#7d8489'); }
  }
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
  await finishSite(b, { group, id: 'daejeon-expo-bridge', name: '대전 엑스포다리', en: 'Daejeon Expo Bridge', gu, enGu, lat: 36.37261, lon: 127.38805, ry: -PI / 2, night: 1.1, near: 2200,
    footprint: rect(-172, 172, -10, 10), coll: [pier(-50), pier(50), ...cols],
    notes: 'Documented: total length about 330 m, twin steel arches with a 100 m main span and 32 m rise, deck 18 m wide with 4.5 m walks, 100 suspender ropes (https://structurae.net/en/literature/journal-article/design-of-the-expo-bridge-daejon-korea), one red and one blue arch, footbridge (https://www.reportera.co.kr/travel/daejeon-expo-bridge-night-view-2/), position (https://aroundus.com/p/177487013-expo-bridge). Estimated: heading (towards the Hanbit Tower), which side is red, vertical unshifted arches, arch section, pier positions, deck level over the river plain, railings and lamps. The deck is walkable.' });
  walkable('daejeon-expo-bridge', -PI / 2, [{ pts: rect(-172, -E, -9, 9), h: r2(deck(-E)) }, { pts: rect(E, 172, -9, 9), h: r2(deck(E)) },
    ...Array.from({ length: 11 }, (_, i) => { const a = -E + 30 * i, c = a + 30; return { pts: rect(a, c, -9, 9), slope: [deck(a), a, 0, (deck(c) - deck(a)) / 30, 0] }; })]);
};

// World Cup stadium: an oval bowl on raking concrete ribs, open at both ends, with a roof of tile shaped aluminium vaults over
// each long side. The upper row of vaults slides 15 m over the lower one. Front +z faces west, the pitch runs along local x.
sites['daejeon-worldcup-stadium'] = async () => {
  const b = createHeritageBuilder({ seed: 2002, emissive: [.85, .82, .7], waterOpts: { rough: .2, metal: .3 } });
  const N = 72, conc = '#bab7b0', dark = '#94928d', alu = '#c7ccd0', alu2 = '#d7dbde', white = '#dcdfe1', A = 104, B = 88, cx = -4, cz = -9;
  const O = [[107.7, 21.1], [115.7, 21.3], [109.3, 48.4], [76.2, 71.1], [-41.1, 95], [-41.1, 86.5], [-73.7, 86.3], [-92.7, 78.1], [-117.8, 38.3], [-123.2, -59.2], [-109.6, -92.9], [-71.4, -113.1], [58.3, -113.1], [92, -102.6], [111.3, -65.7]];
  const pw = v => Math.sign(v) * Math.pow(abs(v), .7), ang = i => i / N * 2 * PI;
  const at = (a, z, y, t) => [cx + a * pw(cos(t)), y, cz + z * pw(sin(t))], out = (o, y, t) => at(A + o, B + o, y, t), side = t => Math.pow(abs(sin(t)), 1.4), top = t => mix(21, 30, side(t));
  // surface between two rings, facing out (or in with flip); keep drops segments
  const band = (P, Q, hex, { flip = false, bucket = WALL, keep = () => true } = {}) => { for (let i = 0; i < N; i++) { if (!keep(i)) continue; const t = ang(i), u = ang(i + 1), q = [P(u), P(t), Q(t), Q(u)]; b.pushQuad(typeof bucket === 'function' ? bucket(i) : bucket, ...(flip ? q.reverse() : q), typeof hex === 'function' ? hex(i) : hex); } };
  const gate = i => { const j = i % (N / 2); return j === 0 || j === N / 2 - 1; };
  // apron on the mapped outline
  prism(b, O, -9, .12, '#a5a29b', { roofHex: '#aaa69d' });
  // pitch, stripes, lines, running apron
  flat(b, ellipse(cx, cz, 1, 1, 48).map((_, i) => { const p = at(66, 46, 0, i / 48 * 2 * PI); return [p[0], p[2]]; }), .16, '#7f8580');
  for (let i = 0; i < 14; i++) flat(b, rect(cx - 56 + 8 * i, cx - 48 + 8 * i, cz - 37, cz + 37), .2, i % 2 ? '#5f8a48' : '#567f42');
  const line = (x0, x1, z0, z1) => flat(b, rect(cx + x0, cx + x1, cz + z0, cz + z1), .24, '#e8ebe6');
  for (const k of [-1, 1]) {
    line(-52.5, 52.5, k * 34 - .1, k * 34 + .1); line(k * 52.5 - .1, k * 52.5 + .1, -34, 34); line(k * 36 - .1, k * 36 + .1, -20.2, 20.2);
    for (const q of [-1, 1]) line(min(k * 36, k * 52.5), max(k * 36, k * 52.5), q * 20.2 - .1, q * 20.2 + .1);
    for (const q of [-1, 1]) tube(b, [[cx + k * 52.6, .2, cz + q * 3.66], [cx + k * 52.6, 2.6, cz + q * 3.66]], .08, '#f0f1f0', { sides: 5 });
    tube(b, [[cx + k * 52.6, 2.6, cz - 3.7], [cx + k * 52.6, 2.6, cz + 3.7]], .08, '#f0f1f0', { sides: 5 });
  }
  line(-.1, .1, -34, 34);
  for (let i = 0; i < 24; i++) { const p = r => [cx + r * cos(i * PI / 12), .24, cz + r * sin(i * PI / 12)], q = r => [cx + r * cos((i + 1) * PI / 12), .24, cz + r * sin((i + 1) * PI / 12)]; b.pushQuad(WALL, p(9.05), p(9.25), q(9.25), q(9.05), '#e8ebe6', [0, 1, 0]); }
  // seats: dark blue at the pitch, grey higher up. f 0 at the pitch, 1 at the rim
  const seat = f => (y => t => at(mix(66, A, f), mix(46, B, f), y(t), t));
  const tier = (f0, f1, y0, y1, n, c0, c1) => { for (let k = 0; k < n; k++) {
    const a = f0 + (f1 - f0) * k / n, c = f0 + (f1 - f0) * (k + 1) / n, h = j => t => mix(y0(t), y1(t), j / n), m = mix(0, 1, k / max(1, n - 1));
    const rgb = [1, 3, 5].map(j => round(mix(parseInt(c0.slice(j, j + 2), 16), parseInt(c1.slice(j, j + 2), 16), m)).toString(16).padStart(2, '0')).join('');
    const keep = i => !gate(i) || h(k + 1)(ang(i)) > 6.2;
    band(seat(a)(h(k)), seat(a)(h(k + 1)), '#7c8088', { flip: true, keep }); band(seat(a)(h(k + 1)), seat(c)(h(k + 1)), i => (i % 6 === 5 ? '#a4a5a5' : '#' + rgb), { flip: true, keep });
  } };
  tier(0, .42, () => 1.6, () => 9.6, 6, '#2b3a63', '#4a5a80'); 
  band(seat(.42)(() => 9.6), seat(.42)(() => 13), conc, { flip: true }); band(seat(.42)(() => 10.3), seat(.42)(() => 12.2), '#54707e', { flip: true, bucket: i => (b.rng() < .5 ? LIT : GLASS) });
  tier(.42, 1, () => 13, top, 8, '#5b6c8f', '#a3a8b0');
  for (const s of [1, -1]) { // tunnels to the pitch at both ends
    const P = o => at(66, 46, 0, s > 0 ? 0 : PI)[0] + s * o, z1 = abs(at(66, 46, 0, ang(1))[2] - cz), z2 = abs(at(A, B, 0, ang(1))[2] - cz);
    for (const q of [-1, 1]) { const f = [[P(0), .1, cz + q * z1], [P(A - 66), .1, cz + q * z2], [P(A - 66), 6.6, cz + q * z2], [P(0), 6.6, cz + q * z1]]; b.pushQuad(WALL, ...(q * s > 0 ? f.reverse() : f), dark); }
    const y = [[P(0), 6.6, cz - z1], [P(A - 66), 6.6, cz - z2], [P(A - 66), 6.6, cz + z2], [P(0), 6.6, cz + z1]]; b.pushQuad(WALL, ...(s > 0 ? y : y.reverse()), dark);
  }
  // rim, raking underside, ribs, concourse and the glazed wall behind
  band(t => out(0, top(t), t), t => out(0, top(t) + 1.4, t), conc, { flip: true }); band(t => out(.5, top(t) - 1.2, t), t => out(.5, top(t) + 1.4, t), conc); band(t => out(.5, top(t) + 1.4, t), t => out(0, top(t) + 1.4, t), conc);
  band(t => out(-15, 12.5, t), t => out(.5, top(t) - 1.2, t), dark);
  band(t => out(-15, 6.6, t), t => out(-15, 12.5, t), i => (i % 2 ? '#48606e' : '#c3c0b8'), { bucket: i => (i % 2 ? (b.rng() < .6 ? LIT : GLASS) : WALL) });
  const open = { keep: i => !gate(i) };
  band(t => out(-8, -5, t), t => out(-8, 5.4, t), i => (i % 3 === 1 ? '#7e858a' : conc), open); band(t => out(-7.94, .4, t), t => out(-7.94, 3.6, t), '#4f6876', { bucket: LIT, keep: i => !gate(i) && i % 3 === 1 });
  band(t => out(-3, 5.4, t), t => out(-3, 6.6, t), white); band(t => out(-3, 6.6, t), t => out(-15, 6.6, t), '#a7a39a'); band(t => out(-3, 5.4, t), t => out(-8, 5.4, t), dark, { flip: true });
  band(t => out(-3.05, 6.6, t), t => out(-3.05, 7.7, t), '#9fb0b8', { bucket: GLASS }); band(t => out(-3.05, 6.6, t), t => out(-3.05, 7.7, t), '#9fb0b8', { bucket: GLASS, flip: true });
  for (let i = 0; i < N; i++) if (!gate(i) || i % (N / 2)) {
    const t = ang(i), p = out(0, 0, t), q = out(1, 0, t); let nx = q[0] - p[0], nz = q[2] - p[2]; const l = hypot(nx, nz) || 1; nx /= l; nz /= l;
    const w = .45, L = [[-4.2, -5], [-2, -5], [1.6, top(t) - .2], [.4, top(t) - .2], [-13.6, 13.2], [-13.6, 11.2], [-4.2, 11.6]].map(([o, y]) => [out(o, y, t)]), V = (k, d) => { const c = L[k][0]; return [c[0] - nz * w * d, c[1], c[2] + nx * w * d]; };
    for (const d of [-1, 1]) for (const f of [[0, 1, 2, 3], [0, 3, 4, 6], [6, 4, 5]]) { const c = f.map(k => V(k, d)); if (d > 0) c.reverse(); if (c.length > 3) b.pushQuad(WALL, ...c, white); else b.pushTri(WALL, ...c, white); }
    b.pushQuad(WALL, V(1, -1), V(2, -1), V(2, 1), V(1, 1), white);
  }
  // roofs over the long sides
  const PW = 8.4, n = 24, lift = x => 5 * (1 - (x / 101) ** 2);
  for (const s of [1, -1]) {
    const Z = z => cz + s * z, surf = (x, z) => 34 + lift(x) + 8.4 * sin(min(1, max(0, (97 - z) / 62)) * PI / 2);
    const vault = (x0, za, zb, up, hex) => sheet(b, (u, v) => { const U = s > 0 ? 1 - u : u, z = mix(za, zb, v), x = x0 + PW * U; return [cx + x, surf(x, z) + up + 1.05 * sin(U * PI), Z(z)]; }, 4, 4, hex);
    for (let i = 0; i < n; i++) {
      const x0 = -PW * n / 2 + PW * i;
      vault(x0, 97, 57, 0, i % 2 ? alu : '#c0c6ca'); vault(x0, 82, 42, 1.25, i % 2 ? alu2 : '#cfd4d8');
      for (const [z, up] of [[97, 0], [42, 1.25]]) for (let k = 0; k < 4; k++) { // closed ends of the vaults
        const X = j => x0 + PW * j / 4, a = X(k), c = X(k + 1), h = j => surf(X(j), z) + up + 1.05 * sin(j / 4 * PI), q = [[cx + a, surf(a, z) + up - 1, Z(z)], [cx + c, surf(c, z) + up - 1, Z(z)], [cx + c, h(k + 1), Z(z)], [cx + a, h(k), Z(z)]];
        b.pushQuad(WALL, ...((z > 50) === (s > 0) ? q : q.reverse()), '#aeb5ba');
      }
      // rafters from the rim to the front beam, every panel joint
      if (i) for (const w of [-.18, .18]) { const v = [97, 82, 66, 50, 43]; for (let k = 0; k + 1 < v.length; k++) { const q = [[cx + x0 + w, surf(x0, v[k]) - 1.7, Z(v[k])], [cx + x0 + w, surf(x0, v[k + 1]) - 1.7, Z(v[k + 1])], [cx + x0 + w, surf(x0, v[k + 1]) - .2, Z(v[k + 1])], [cx + x0 + w, surf(x0, v[k]) - .2, Z(v[k])]]; b.pushQuad(WALL, ...((w > 0) === (s > 0) ? q : q.reverse()), white); } }
    }
    const H = PW * n / 2;
    sheet(b, (u, v) => { const z = mix(97, 42, v), x = mix(-H, H, s > 0 ? u : 1 - u); return [cx + x, surf(x, z) - .25, Z(z)]; }, 12, 4, '#a9b0b5'); // soffit
    for (const e of [-1, 1]) for (const [za, zb, up] of [[97, 57, 0], [82, 42, 1.25]]) sheet(b, (u, v) => { const z = mix(za, zb, e * s > 0 ? u : 1 - u), x = e * H; return [cx + x, surf(x, z) + mix(-1, up + .05, v), Z(z)]; }, 4, 1, '#aeb5ba');
    // front truss, floodlights, back columns, end pylons
    const tr = (z, d, r) => tube(b, Array.from({ length: 25 }, (_, i) => { const x = -H + 2 * H * i / 24; return [cx + x, surf(x, 48) + d, Z(z)]; }), r, white, { sides: 6 });
    tr(46, -1.9, .42); tr(52, -1.9, .42); tr(49, -5.6, .5);
    for (let i = 0; i < 24; i++) { const X = j => -H + 2 * H * j / 24, y = x => surf(x, 48), z = i % 2 ? 46 : 52, w = i % 2 ? 52 : 46; for (const [zz, ww] of [[z, 49], [w, 49]]) tube(b, [[cx + X(i), y(X(i)) - (i % 2 ? 1.9 : 5.6), Z(i % 2 ? zz : ww)], [cx + X(i + 1), y(X(i + 1)) - (i % 2 ? 5.6 : 1.9), Z(i % 2 ? ww : zz)]], .2, white, { sides: 4 }); }
    for (let i = 0; i < 20; i++) { const x = -90 + 9.5 * i, y = surf(x, 42) - .9; addBox(b, cx + x - 1.6, cx + x + 1.6, y - .5, y + .3, Z(43.4) - .4, Z(43.4) + .4, '#dfe6ea', LIT, { bottom: true }); }
    for (let i = 0; i <= 14; i++) { const x = -77 + 11 * i, t = Math.asin(Math.pow(1 - Math.pow(abs(x / A), 1 / .7), .5)), z = B * pw(sin(t)); tube(b, [[cx + x, top(t) + .5, Z(z - .5)], [cx + x, surf(x, min(96, z + 6)) - 1.2, Z(min(96, z + 6))]], .3, white, { sides: 6 }); }
    for (const e of [-1, 1]) for (const z of [44, 82]) { const x = cx + e * 97, y = surf(97, z); prism(b, rect(x - 1.7, x + 1.7, Z(z) - 2.2, Z(z) + 2.2), -5, z < 50 ? y - 5 : y - 1, conc); }
  }
  // scoreboards at the open ends, name on the west front
  for (const e of [-1, 1]) { const x = cx + e * (A - 1), f = e > 0 ? [[x - 1.05, cz + 11], [x - 1.05, cz - 11]] : [[x + 1.05, cz - 11], [x + 1.05, cz + 11]]; addBox(b, x - 1, x + 1, 24, 32, cz - 12, cz + 12, '#3f444a', 0, { bottom: true }); for (const z of [-8, 8]) addBox(b, x - .5, x + .5, 20, 24, cz + z - .5, cz + z + .5, '#6b7176'); pane(b, wallFrame(f[1], f[0]), 0, 22, 25, 31, .05, '#27333c', LIT); }
  stairs(b, -72.5, -41.5, 86.4, -3.6, .12, '#b5b1a8', { n: 23 });
  const face = cz + B + .9; addBox(b, cx - 25, cx + 25, 14.2, 19.6, face - .8, face + 1.2, '#59636b', 0, { bottom: true });
  letters(b, '대전월드컵경기장', { x: cx, y: 15.2, z: face + 1.2, h: 3.4, bucket: LIT, hex: '#eef0f0', depth: .3 });
  for (let i = 0; i < 5; i++) flagpole(b, -34 + i * 4, 90, 13, ['#f4f4f2', '#d9e2f0', '#f4f4f2', '#cfe0d2', '#f4f4f2'][i]);
  // collision: stands in twelve wedges, the two tunnels stay open
  const coll = []; for (const h of [0, 1]) for (let k = 0; k < 6; k++) { const T = Array.from({ length: 4 }, (_, j) => ang(1) + (PI - 2 * ang(1)) * (k + j / 3) / 6 + h * PI), I = T.map(t => at(66, 46, 0, t)), J = T.map(t => out(-7.9, 0, t)).reverse(); coll.push({ pts: [...I, ...J].flatMap(p => [+p[0].toFixed(2), +p[2].toFixed(2)]), h: 24 }); }
  await finishSite(b, { group, id: 'daejeon-worldcup-stadium', name: '대전 월드컵경기장', en: 'Daejeon World Cup Stadium', gu, enGu, lat: 36.365217, lon: 127.324889, ry: -1.6259, night: 1.3, near: 2400, yOff: 2.9,
    footprint: O, coll,
    notes: 'On the mapped outline (about 234 x 210 m, 42,376 m2). Documented: roofs over the two long sides only, made of dozens of tile shaped aluminium panels about 8.4 m wide and 40 m long of which a row slides 15 m, ends uncovered, seats dark blue at the pitch and grey higher up in 2001 (https://www.khan.co.kr/article/200109111927221, https://www.seoul.co.kr/news/2001/09/06/20010906018001). Estimated: height, bowl section, ribs, truss and pylon layout, scoreboards, lettering, colours, gates, terrace above the sloping ground and night lighting. No imagery or logos.' });
  walkable('daejeon-worldcup-stadium', -1.6259, [{ pts: O, h: .12 }, { pts: rect(-72.5, -41.5, 86.4, 93.8), slope: [.12, 0, 86.4, 0, -.5] }]);
};

// Outline with extra points along its edges, for walls that follow a curved roof.
const fine = (P, step = 5) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
// Glazed double doors in a dark frame on the wall z, facing +z.
function doors(b, x, z, y, n = 3, w = 2) {
  const W = n * w; addBox(b, x - W / 2 - .15, x + W / 2 + .15, y, y + 2.95, z, z + .12, '#5d656b');
  for (let i = 0; i < n * 2; i++) { const u = x - W / 2 + i * w / 2; b.pushQuad(LIT, [u + .06, y + .05, z + .15], [u + w / 2 - .06, y + .05, z + .15], [u + w / 2 - .06, y + 2.75, z + .15], [u + .06, y + 2.75, z + .15], '#6f8894'); }
}
const posts = (b, z, xs, y = 0) => { for (const x of xs) lathe(b, x, z, [[.13, y - 1], [.13, y + .9], [0, y + .9]], '#8d9296', { sides: 8, smooth: false }); };

// Convention centre, first hall: a column free exhibition wing in the west and a taller glazed convention wing in the east,
// each under a gently arched metal roof, joined by a rear strip and a glass lobby between them.
sites['civic-daejeon-convention'] = async () => {
  const b = createHeritageBuilder({ seed: 107, emissive: [.8, .7, .48], waterOpts: { rough: .13, metal: .4 } });
  const metal = '#b9bfc3', light = '#ccd0d1', stone = '#b7b2a8', glass = '#46626f', frame = '#d5d9da', F = -8;
  const rear = [[-82, -2.2], [-88.9, -32.7], [44, -19.4], [44, -13], [36, -13], [36, -2.5], [1, -2.5], [-18.9, -2.6]];
  const west = [[-77.6, -2.4], [-19, -2.6], [-24.6, 55.7], [-77.7, 55.4]], east = [[1, -2.5], [36, -15.5], [62.1, -13.2], [58.8, 40.2], [.6, 40.4]];
  prism(b, [[-90, -34], [62, -34], [64, 58], [-80, 62]], F, .1, '#a9a59d', { roofHex: '#b3afa7' });
  prism(b, rear, -1, 11.5, stone, { roofHex: '#8e9290' }); parapet(b, rear, 11.5, .9, light);
  windows(b, [-88.9, -32.7], [34.6, -20.3], { y0: 5.4, floors: 1, fh: 4.6, bay: 4.2, style: 'ribbon', sill: 1, head: .9, glass, frame });
  for (let i = 0; i < 6; i++) { const f = wallFrame([-88.9, -32.7], [34.6, -20.3]), u = 30 + i * 13; pane(b, f, u, u + 5.4, .2, 4.6, .07, '#8b9196'); rib(b, f, u - .4, u + 5.8, 4.8, 5.05, 0, 2.2, '#6f767b'); }
  // roofs: arched across, lifted towards the street
  const yw = (x, z) => 13.2 + 3.6 * sin(min(1, max(0, (x + 81) / 66)) * PI) + 2 * max(0, (z + 5) / 65), ye = (x, z) => 20.6 + 3.2 * sin(min(1, max(0, (x + 3) / 69)) * PI) + 1.6 * max(0, (z + 18) / 60);
  prism(b, fine(west), -1, (x, z) => yw(x, z) - .5, light, { top: false }); prism(b, fine(east), -1, (x, z) => ye(x, z) - .5, light, { top: false });
  const roof = (x0, x1, z0, z1, y, n) => { const g = 9; for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), c = mix(x0, x1, (i + 1) / n); sheet(b, (u, v) => { const x = mix(a, c, u), z = mix(z0, z1, v); return [x, y(x, z), z]; }, 2, 5, i % 2 ? metal : '#c1c7ca', { thick: .5, underHex: '#dadddd' }); if (i) { const L = Array.from({ length: g }, (_, k) => { const z = mix(z0, z1, k / (g - 1)); return [a, y(a, z) + .06, z]; }); tube(b, L, .09, '#9aa1a6', { sides: 3 }); } } };
  roof(-81.5, -15.5, -4.5, 60.5, yw, 12); roof(-3, 66, -18, 45.5, ye, 13);
  // exhibition wing: tall glazing to the street behind raking struts, panels at the side
  const Fw = [[-24.6, 55.7], [-77.7, 55.4]], fw = wallFrame(...Fw);
  windows(b, ...Fw, { y0: .4, floors: 3, fh: 4.4, bay: 2.95, style: 'curtain', glass, frame, lit: .5, fin: .14, finDepth: .3 });
  windows(b, [-19, -2.6], [-24.6, 55.7], { y0: .4, floors: 3, fh: 3.9, bay: 3.2, style: 'curtain', glass, frame, lit: .5, margin: 2 });
  { const f = wallFrame([-77.7, 55.4], [-77.6, -2.4]); for (let i = 0; i < 10; i++) rib(b, f, 3 + i * 5.7, 3.35 + i * 5.7, 0, 12.6, 0, .4, metal); for (let i = 0; i < 9; i++) pane(b, f, 4 + i * 5.7, 7.7 + i * 5.7, 8.6, 11, .06, glass, i % 3 ? GLASS : LIT); }
  for (let i = 0; i < 9; i++) { const x = -76 + i * 6.3; tube(b, [[x, -1, 57.4], [x, yw(x, 59.6) - .5, 59.6]], .2, light, { sides: 8 }); }
  // convention wing: glass to street and forecourt, a stone frame at the corners, ballroom floor behind louvres
  windows(b, [58.8, 40.2], [.6, 40.4], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4, fin: .14, finDepth: .3 });
  windows(b, [.6, 40.4], [1, -2.5], { y0: .4, floors: 5, fh: 4.1, bay: 2.9, style: 'curtain', glass, frame, lit: .42, margin: 2.4 });
  windows(b, [62.1, -13.2], [58.8, 40.2], { y0: .4, floors: 4, fh: 4.6, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  windows(b, [36, -15.5], [62.1, -13.2], { y0: 9.5, floors: 2, fh: 4.4, bay: 3.4, style: 'ribbon', sill: 1.3, head: .9, glass, frame, lit: .3 });
  { const f = wallFrame([58.8, 40.2], [.6, 40.4]); for (let k = 0; k < 7; k++) rib(b, f, 2, 56, 12.9 + k * .5, 13.05 + k * .5, .32, .62, '#aeb5b9', { ends: false }); }
  for (let i = 0; i < 9; i++) { const x = 1.5 + i * 7.1; tube(b, [[x, -1, 42.6], [x, ye(x, 44.4) - .5, 44.4]], .22, light, { sides: 8 }); }
  // glass lobby and its flat canopy on round columns
  const lob = wallFrame([1, -2.5], [-18.9, -2.6]); windows(b, [1, -2.5], [-18.9, -2.6], { y0: .4, floors: 2, fh: 5, bay: 2.5, style: 'curtain', glass, frame, lit: .7, margin: .4 });
  addBox(b, -18.4, .2, 7.2, 7.9, -2.3, 26, light, 0, { bottom: true }); for (const z of [8, 24]) for (const x of [-16.6, -1.4]) lathe(b, x, z, [[.42, -1], [.42, 7.2]], '#dadddd', { sides: 14 });
  for (let i = 0; i < 4; i++) addBox(b, -16 + i * 4, -13.6 + i * 4, 7.12, 7.2, 0, 24, '#e6e2d4', LIT, { bottom: true });
  doors(b, -9, -2.35, .12, 4, 2.2); doors(b, -51, 55.85, .12, 5, 2.2); doors(b, 30, 40.5, .12, 4, 2.2);
  for (const [x, z] of [[-51, 55.8], [30, 40.4]]) addBox(b, x - 8, x + 8, 3.5, 3.85, z, z + 3.4, '#8b9398', 0, { bottom: true });
  letters(b, '대전컨벤션센터', { x: 30, y: 17.4, z: 41.1, h: 2.4, bucket: LIT, hex: '#f0f1ef', depth: .3 }); addBox(b, 16.6, 43.4, 16.9, 20.2, 40.4, 41.1, '#69747b', 0, { bottom: true });
  // stair drum at the back corner, roof plant
  lathe(b, 50, -27, [[8.6, -1], [8.6, 17], [8.2, 17], [8.2, 16.4], [0, 16.4]], [light, light, light, '#8e9290'], { sides: 20, smooth: false });
  lathe(b, 50, -27, [[8.66, 2], [8.66, 15]], glass, { sides: 20, smooth: false, bucket: (k, i) => (i % 5 === 2 ? LIT : GLASS), a0: PI * .95, a1: PI * 1.85 });
  for (let k = 1; k < 5; k++) lathe(b, 50, -27, [[8.7, 2 + k * 2.6 - .3], [8.8, 2 + k * 2.6 - .3], [8.8, 2 + k * 2.6], [8.66, 2 + k * 2.6]], light, { sides: 20, smooth: false, a0: PI * .95, a1: PI * 1.85 });
  for (const [x, z, w] of [[-60, -18, 7], [-38, -16, 5], [-10, -13, 6], [18, -11, 4]]) { addBox(b, x - w, x + w, 11.5, 14, z - 3, z + 3, '#9ba1a3'); for (let k = 0; k < 4; k++) addBox(b, x - w - .06, x + w + .06, 12 + k * .5, 12.2 + k * .5, z - 3.06, z + 3.06, '#7e8588', 0, { top: false }); }
  for (let i = 0; i < 6; i++) flagpole(b, -17 + i * 3.2, 46, 11, ['#f4f4f2', '#d7e2f1', '#f3e6c8', '#cfe3d3', '#f4f4f2', '#e6d3d3'][i]);
  posts(b, 56, [4, 8, 12, 16, 20, 24]); stairs(b, -14, 26, 59, -2.9, .1, '#bdb9b0', { n: 19 });
  await finishSite(b, { group, id: 'civic-daejeon-convention', name: '대전컨벤션센터', en: 'Daejeon Convention Center', gu, enGu, lat: 36.375104, lon: 127.39187, ry: 0, yOff: 2, night: 1.2,
    footprint: [[-90, -34], [38, -24], [42, -40], [62, -40], [64, 46], [30, 64], [-80, 63]], coll: [{ pts: rear.flat(), h: 12.4 }, { pts: west.flat(), h: 14 }, { pts: east.flat(), h: 21 }, { pts: ellipse(50, -27, 8.6, 8.6, 8).flat(), h: 17 }],
    notes: 'Two wings, rear strip and lobby gap follow the mapped outline (9,336 m2) at the published position. Documented: designed by Tomoon, exhibition halls on the first floor, two ballrooms on the second, first hall about 2,500 m2 (https://en.wikipedia.org/wiki/Daejeon_Convention_Center, https://kpinews.kr/newsView/179548367153235&dt=m). Estimated because no measured drawing was found: height, arched roofs, floor heights, facade division, canopy, columns, colours, sign and night lighting. No imagery or logos.' });
  walkable('civic-daejeon-convention', 0, [{ pts: [[-90, -34], [62, -34], [64, 58], [-80, 62]], h: .1 }, { pts: rect(-14, 26, 59, 65), slope: [.1, 0, 59, 0, -.5] }]);
};

// Convention centre, second hall: one large clear span box with a glazed lobby towards the street, opened in 2022.
sites['daejeon-convention-center-2'] = async () => {
  const b = createHeritageBuilder({ seed: 222, emissive: [.8, .72, .52], waterOpts: { rough: .12, metal: .4 } });
  const panel = '#cdd0d0', shade = '#aeb3b5', dark = '#6b7378', glass = '#425d6b', frame = '#dfe2e2';
  const hall = [[-64.9, -66.2], [30.5, -66.1], [30.9, -50.2], [43.5, -49.6], [42.6, 6.9], [47.4, 56], [-65.2, 56]], lobby = [[-65.2, 56], [47.4, 56], [49.2, 76.5], [-67.1, 76]];
  prism(b, [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], -7, .1, '#a7a49d', { roofHex: '#b5b2ab' });
  prism(b, hall, -1, 21.5, panel, { roofHex: '#a2a7a7' }); parapet(b, hall, 21.5, 1.3, shade);
  // vertical folds of the metal cladding over a stone base
  const H = outward(hall);
  H.forEach((p, i) => { const q = H[(i + 1) % H.length], f = wallFrame(p, q); if (p[1] > 55 && q[1] > 55) return;
    for (let u = 1.2, k = 0; u < f.L - 1.4; u += 2.4, k++) rib(b, f, u, u + 1.2, 6.2 + (k % 4 === 1 ? 1.4 : 0), 21.4 - (k % 5 === 2 ? 1.8 : 0), 0, .38, k % 3 ? '#d9dbda' : '#bfc4c5', { under: true });
    rib(b, f, 0, f.L, 0, 5.6, 0, .16, '#8f8d87', { ends: false, under: false }); });
  // loading docks on the west side, meeting room windows on the east side
  { const f = wallFrame([-65.2, 56], [-64.9, -66.2]); for (let i = 0; i < 8; i++) { pane(b, f, 14 + i * 13, 19.4 + i * 13, .2, 5, .22, '#7c8387'); rib(b, f, 13.4 + i * 13, 20 + i * 13, 5.2, 5.5, .1, 2.4, dark); } }
  { for (const [p, q] of [[[43.5, -49.6], [42.6, 6.9]], [[42.6, 6.9], [47.4, 56]]]) { const g = wallFrame(p, q); for (let u = 2.4; u + 4.4 < g.L; u += 4.8) { pane(b, g, u, u + 4.2, 15.6, 18.6, .43, glass, b.rng() < .4 ? LIT : GLASS); pane(b, g, u, u + 4.2, .6, 4.6, .2, glass, b.rng() < .5 ? LIT : GLASS); } rib(b, g, 2, g.L - 2, 15.1, 15.5, 0, .7, frame); rib(b, g, 2, g.L - 2, 18.7, 19.1, 0, .7, frame); } }
  // lobby: three storeys of glass inside a deep white frame that leans over the forecourt
  prism(b, lobby, -1, 19, '#51666f', { roofHex: '#9ea3a3' });
  windows(b, [49.2, 76.5], [-67.1, 76], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .55, margin: .6, fin: .16, finDepth: .35 });
  windows(b, [47.4, 56], [49.2, 76.5], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .5, margin: .6 });
  windows(b, [-67.1, 76], [-65.2, 56], { y0: .3, floors: 3, fh: 6.1, bay: 3, style: 'curtain', glass, frame: '#c9cdce', lit: .5, margin: .6 });
  const Y = x => 20.4 + 3.2 * (x + 69) / 121;
  sheet(b, (u, v) => { const x = mix(-69, 52, u); return [x, Y(x) + 1.5, mix(54, 83, v)]; }, 1, 1, '#eceded', { thick: 1.5, underHex: '#e3e4e2' });
  for (const [x, X] of [[-69, -67.6], [50.4, 52]]) { const q = [[x, 54], [X, 54], [X, 83], [x, 83]]; prism(b, q, -5, x => Y(x), '#e6e7e6', { top: false }); }
  prism(b, [[-67.6, 55.5], [50.4, 55.5], [50.4, 56.5], [-67.6, 56.5]], 19, x => Y(x), panel, { top: false });
  for (let i = 0; i < 9; i++) { const x = -58 + i * 12.5; lathe(b, x, 80.6, [[.5, -5], [.5, Y(x) + .1]], '#dfe1e0', { sides: 14 }); }
  for (let i = 0; i < 16; i++) { const x = -62 + i * 7.2; b.pushQuad(LIT, [x, Y(x) - .06, 77.4], [x + 3.4, Y(x + 3.4) - .06, 77.4], [x + 3.4, Y(x + 3.4) - .06, 77.9], [x, Y(x) - .06, 77.9], '#efe9da'); }
  addBox(b, -22, 14, 5.5, 6, 76, 81.5, '#e4e5e4', 0, { bottom: true }); for (const x of [-14, -4, 6]) doors(b, x, 76.5, .12, 3, 2.1);
  { // the kit has no digits, so the 2 is drawn here between two lines of letters
    const h = 1.9, O = { y: 6.25, z: 81.1, h, bucket: LIT, hex: '#f3f3f0', depth: .3 }, W = 14.15 * h, x0 = -4 - W / 2, left = 9.73 * h, two = left + .16 * h, right = 3.32 * h;
    letters(b, '대전컨벤션센터 제', { ...O, x: x0 + left / 2 }); letters(b, '전시장', { ...O, x: x0 + two + .78 * h + .16 * h + right / 2 });
    const S = [[.05, .8], [.25, 1], [.65, 1], [.85, .78], [.8, .55], [.05, .06], [.9, .06]].map(([u, v]) => [x0 + two + u * .7 * h, 6.25 + .11 + v * (h - .22), 81.25]); tube(b, S, .11, '#f3f3f0', { bucket: LIT, sides: 4 });
  } tube(b, [[-18, 6.2, 81.05], [10, 6.2, 81.05]], .1, dark, { sides: 4 });
  // stairs over the full entrance width, roof lights and plant
  stairs(b, -30, 22, 84, -3.6, .1, '#b7b3aa', { n: 23 });
  for (let i = 0; i < 7; i++) { const z = -56 + i * 16; for (const [s, h] of [[1, 2.2]]) { b.pushQuad(GLASS, [-55, 21.6, z + 3], [22, 21.6, z + 3], [22, 21.6 + h, z], [-55, 21.6 + h, z], '#5b7480'); b.pushQuad(WALL, [22, 21.6, z - 1], [-55, 21.6, z - 1], [-55, 21.6 + h, z], [22, 21.6 + h, z], shade); b.pushTri(WALL, [22, 21.6, z + 3], [22, 21.6, z - 1], [22, 21.6 + h, z], shade); b.pushTri(WALL, [-55, 21.6, z - 1], [-55, 21.6, z + 3], [-55, 21.6 + h, z], shade); } }
  for (const z of [-40, -22, -4, 14]) { addBox(b, 29, 38, 21.5, 24.4, z - 4, z + 4, '#9aa0a2'); for (const x of [31.4, 35.6]) lathe(b, x, z, [[1.3, 24.4], [1.3, 25], [0, 25]], '#7d8487', { sides: 12, smooth: false }); }
  for (let i = 0; i < 5; i++) flagpole(b, 28 + i * 3.6, 82.6, 12, ['#f4f4f2', '#d9e2f0', '#f1e4c6', '#cfe3d3', '#f4f4f2'][i]);
  await finishSite(b, { group, id: 'daejeon-convention-center-2', name: '대전컨벤션센터 제2전시장', en: 'Daejeon Convention Center Exhibition Hall 2', gu, enGu, lat: 36.375329, lon: 127.389482, ry: 0, yOff: .6, night: 1.2,
    footprint: [[-70, -69], [33, -69], [33, -53], [46, -53], [45, 7], [51, 60], [53, 85], [-70, 85]], coll: [{ pts: hall.flat(), h: 22 }, { pts: lobby.flat(), h: 19 }, [-69, -67.6, 54, 83, 20], [50.4, 52, 54, 83, 20]],
    notes: 'On the mapped outline (16,239 m2) west of the first hall. Documented: opened 2022 on the former trade exhibition hall site, 2 basement and 3 upper floors, 49,754 m2 floor area, 10,151 m2 exhibition hall on the first floor for 8,000 people, meeting rooms on the third floor (https://kpinews.kr/newsView/179548367153235&dt=m, https://en.wikipedia.org/wiki/Daejeon_Convention_Center). Estimated because no drawing or facade description was found: height, cladding, lobby glazing and frame, roof lights, docks, stairs, colours, sign and night lighting. No imagery or logos.' });
  walkable('daejeon-convention-center-2', 0, [{ pts: [[-66.5, -68], [32, -68], [32, -52], [45, -51.5], [44, 7], [52, 84], [-69, 84]], h: .1 }, { pts: rect(-30, 22, 84, 91.4), slope: [.1, 0, 84, 0, -.5] }]);
};

// National Science Museum: the square two storey exhibition hall with a stepped glass lantern, and the planetarium with its
// 23 m dome beside it. The front faces the central square in the east.
sites['daejeon-national-science-museum'] = async () => {
  const b = createHeritageBuilder({ seed: 1990, emissive: [.8, .68, .44], waterOpts: { rough: .15, metal: .35 } });
  const stone = '#c4b9a7', stone2 = '#b3a795', trim = '#ddd8cc', glass = '#47606c', frame = '#cfd1ce', roofC = '#8f938f';
  const hall = rect(-36.5, 36.5, -33.5, 33.5), CX = 68.5, CZ = 4;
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
  // stepped roof with a glass lantern over the central hall
  for (const [r, y0, y1] of [[21, 13.6, 16.2], [16, 16.2, 18.4]]) { prism(b, rect(-r, r, -r, r), y0, y1, stone, { roofHex: roofC }); parapet(b, rect(-r, r, -r, r), y1, .5, trim); windowsAll(b, rect(-r, r, -r, r), { y0, floors: 1, fh: y1 - y0, bay: 3.2, style: 'ribbon', sill: .7, head: .5, glass, frame, lit: .3 }); }
  prism(b, rect(-10.5, 10.5, -10.5, 10.5), 18.4, 19.4, trim, { top: false });
  for (let k = 0; k < 4; k++) { const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], R = (x, y, z) => [x * c - z * s, y, x * s + z * c];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const P = (u, v) => { const h = 10.4 * (1 - v); return R(mix(-h, h, u), 19.4 + 7.4 * v, h); }; b.pushQuad((i * 3 + j * 5 + k) % 4 ? GLASS : LIT, P(i / 7, j / 5), P((i + 1) / 7, j / 5), P((i + 1) / 7, (j + 1) / 5), P(i / 7, (j + 1) / 5), '#6f8d99'); }
    for (let i = 1; i < 7; i++) tube(b, [R(mix(-10.4, 10.4, i / 7), 19.45, 10.45), R(0, 26.85, .02)], .07, frame, { sides: 3 }); for (let j = 1; j < 5; j++) { const h = 10.4 * (1 - j / 5); tube(b, [R(-h, 19.45 + 7.4 * j / 5, h + .03), R(h, 19.45 + 7.4 * j / 5, h + .03)], .07, frame, { sides: 3 }); }
    tube(b, [R(-10.4, 19.4, 10.4), R(0, 26.85, 0)], .16, trim, { sides: 5 }); }
  // entrance portal: four square piers, a deep beam with the name, glass behind, broad steps
  for (const x of [-11, -4.2, 4.2, 11]) addBox(b, x - .9, x + .9, -2, 10.2, 39.4, 41.2, stone2);
  addBox(b, -13, 13, 10.2, 14, 33.4, 41.8, trim, 0, { bottom: true }); addBox(b, -13.3, 13.3, 14, 14.5, 33.2, 42.1, stone2, 0, { bottom: true });
  windows(b, [10.4, 34], [-10.4, 34], { y0: .3, floors: 2, fh: 4.9, bay: 2.6, style: 'curtain', glass, frame, lit: .7, margin: .3 }); doors(b, 0, 34.1, .12, 5, 2.1);
  letters(b, '국립중앙과학관', { y: 11.1, z: 41.8, h: 2, bucket: LIT, hex: '#5f6a70', depth: .22 });
  stairs(b, -20, 20, 43, -2.6, .1, '#b9b3a8', { n: 17 }); for (const x of [-21.4, 20]) addBox(b, x, x + 1.4, -5, .9, 43, 47.6, stone2);
  // planetarium: stone drum with a glazed ring, white panelled dome of 23 m, low link to the hall
  lathe(b, CX, CZ, [[14.6, -7], [14.6, .1], [14, .1], [14, 6.2], [14.5, 6.2], [14.5, 7], [12.6, 7], [12.6, 8.6], [11.9, 8.6]], ['#a8a196', '#a8a196', stone, trim, trim, roofC, stone2, trim], { sides: 40, smooth: false });
  lathe(b, CX, CZ, [[14.06, 1.4], [14.06, 5]], glass, { sides: 40, smooth: false, bucket: (k, i) => (i % 3 ? GLASS : LIT) });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, u = [cos(a), sin(a)]; tube(b, [[CX + 14.25 * u[0], .1, CZ + 14.25 * u[1]], [CX + 14.25 * u[0], 6.2, CZ + 14.25 * u[1]]], .3, trim, { sides: 6 }); }
  lathe(b, CX, CZ, dome(11.5, 11.5, 8.6, 9), (k, i) => ((i + k) % 2 ? '#d9dcdc' : '#e4e6e5'), { sides: 32 });
  for (let i = 0; i < 16; i++) tube(b, dome(11.56, 11.56, 8.6, 9).map(([r, y]) => [CX + r * cos(i / 8 * PI), y, CZ + r * sin(i / 8 * PI)]), .07, '#b7bcbd', { sides: 3 });
  const wing = rect(41.2, 49.7, -30.6, 7.5); prism(b, wing, -7, 5.6, stone2, { roofHex: roofC }); parapet(b, wing, 5.6, .5, trim); windows(b, [41.2, -30.6], [49.7, -30.6], { y0: 0, floors: 1, fh: 5, bay: 2.4, glass, frame }); windows(b, [49.7, -30.6], [49.7, -2], { y0: 0, floors: 1, fh: 5, bay: 3, sill: 1.2, glass, frame, lit: .4 }); windows(b, [41.2, -2], [41.2, -30.6], { y0: 0, floors: 1, fh: 5, bay: 3, sill: 1.2, glass, frame, lit: .4 });
  prism(b, rect(36, 56.5, -1.5, 7.5), -7, 4.8, stone, { roofHex: roofC }); parapet(b, rect(36, 56, -1.5, 7.5), 4.8, .5, trim); windows(b, [55.5, 7.5], [36.6, 7.5], { y0: 0, floors: 1, fh: 4.6, bay: 2.6, style: 'curtain', glass, frame, lit: .5 });
  letters(b, '천체관', { x: CX, y: 7.3, z: CZ + 13.2, h: 1.2, bucket: LIT, hex: '#5f6a70', depth: .2 });
  addBox(b, CX - 3.6, CX + 3.6, 3.5, 3.9, CZ + 13, CZ + 18, trim, 0, { bottom: true }); for (const x of [-3, 3]) lathe(b, CX + x, CZ + 17.2, [[.22, -6], [.22, 3.5]], frame, { sides: 8 }); doors(b, CX, CZ + 14.1, .12, 2, 2); prism(b, rect(CX - 4, CX + 4, CZ + 10, CZ + 18), -7, .1, '#a8a196'); stairs(b, CX - 4, CX + 4, CZ + 18, -3.2, .1, '#b9b3a8', { n: 20 });
  for (const [x, z] of [[-18, 10], [-6, -27], [22, -26], [29, 4]]) addBox(b, x - 2.6, x + 2.6, 13.6, 15.8, z - 1.8, z + 1.8, '#a3a7a5');
  for (let i = 0; i < 3; i++) flagpole(b, -32 + i * 3, 40, 11, ['#f4f4f2', '#dbe4ef', '#d2e3d5'][i]);
  await finishSite(b, { group, id: 'daejeon-national-science-museum', name: '국립중앙과학관', en: 'National Science Museum, Daejeon', gu, enGu, lat: 36.376271, lon: 127.375281, ry: 1.3994, yOff: 1.8, night: 1.2,
    footprint: [[-39, -36], [51, -36], [52, -9], [66, -13], [77, -12], [85.5, -4], [86, 7], [80, 17], [74, 24], [62, 24], [55, 15], [39, 15], [39, 44], [-39, 44]],
    coll: [[-36.5, 36.5, -33.5, 33.5, 14.8], { pts: ellipse(CX, CZ, 14.2, 14.2, 12).flat(), h: 18 }, [36, 56, -1.5, 7.5, 5], [41.2, 49.7, -30.6, 7.5, 5.6], ...[-11, -4.2, 4.2, 11].map(x => [x - .9, x + .9, 39.4, 41.2, 10])],
    notes: 'Hall (73 x 67 m), narrow link wing and round planetarium stand on three mapped outlines of the campus. Documented: moved here in 1990, permanent exhibition of 8,550 m2, planetarium with a 23 m dome (https://encykorea.aks.ac.kr/Article/E0006246). Taking the square outline for the exhibition hall and the round one for the planetarium is inferred from size and shape. Estimated because no facade description was found: heights, two storey division, stone cladding, stepped roof and lantern, portal, link, colours, signs and night lighting. The other campus buildings stay as mapped. No imagery or logos.' });
  walkable('daejeon-national-science-museum', 1.3994, [{ pts: rect(-37.5, 37.5, -34.5, 43), h: .1 }, { pts: rect(-20, 20, 43, 48.4), slope: [.1, 0, 43, 0, -.5] }, { pts: rect(CX - 4, CX + 4, CZ + 10, CZ + 18), h: .1 }, { pts: rect(CX - 4, CX + 4, CZ + 18, CZ + 24.4), slope: [.1, 0, CZ + 18, 0, -.5] }]);
};

// Daejeon Citizen Observatory: a small hilltop building, a round tower with the main dome, a planetarium dome on one side
// and an observing deck with a sliding roof on the other.
sites['astro-daejeon-citizen'] = async () => {
  const b = createHeritageBuilder({ seed: 51, emissive: [.8, .66, .42], waterOpts: { rough: .15, metal: .35 } });
  const wall = '#d3d1ca', band2 = '#a9aeb0', brick = '#a08f7f', glass = '#45606e', frame = '#d9dcdc', silver = '#cfd4d6', roofC = '#93978f', F = -11;
  prism(b, rect(-22, 22, -9.5, 17), F, .1, '#99958b', { roofHex: '#b1ada3' });
  const L = rect(-19, -4, -8, 8), R = rect(4, 20, -8, 6);
  prism(b, L, -1, 7.4, wall, { roofHex: roofC }); parapet(b, L, 7.4, .8, band2); prism(b, R, -1, 7.8, wall, { roofHex: '#b5aa97' });
  for (const P of [L, R]) { outward(P).forEach((p, i, Q) => { const f = wallFrame(p, Q[(i + 1) % 4]); rib(b, f, 0, f.L, 0, .9, 0, .12, brick, { ends: false, under: false }); rib(b, f, 0, f.L, 3.7, 4.05, 0, .16, band2, { ends: false }); }); windowsAll(b, P, { y0: 0, floors: 2, fh: 3.8, bay: 2.6, style: 'punched', sill: 1.2, head: .8, gap: .9, glass, frame, lit: .4 }); }
  // round stair and telescope tower, three floors, then the silver dome with its slit
  lathe(b, 0, 0, [[5.6, -1], [5.6, 11.2], [6.3, 11.2], [6.3, 11.7], [4.3, 11.7], [4.3, 13], [4.45, 13], [4.45, 13.3]], [wall, band2, band2, roofC, wall, band2, band2], { sides: 32, smooth: false });
  lathe(b, 0, 0, [[5.66, .3], [5.66, 10.4]], glass, { sides: 12, smooth: false, a0: PI * .22, a1: PI * .78, bucket: (k, i) => (i % 3 === 1 ? LIT : GLASS) });
  for (const y of [3.7, 7.4, 10.4]) lathe(b, 0, 0, [[5.6, y - .3], [5.8, y - .3], [5.8, y], [5.6, y]], frame, { sides: 32, smooth: false });
  for (let i = 0; i <= 12; i += 2) { const a = PI * (.22 + .56 * i / 12); tube(b, [ring(5.72, a, .3), ring(5.72, a, 10.4)], .07, frame, { sides: 4 }); }
  for (let i = 0; i < 5; i++) { const a = PI * (1.2 + i * .15); lathe(b, 0, 0, [[5.66, 5], [5.66, 6.6]], glass, { sides: 2, smooth: false, a0: a, a1: a + .16, bucket: GLASS }); }
  lathe(b, 0, 0, dome(4.3, 4.5, 13.3, 8), (k, i) => (i % 4 ? silver : '#bfc5c8'), { sides: 32 });
  { const w = .75, P = (e, u, r) => [u * w, 13.3 + (r + .2) * sin(e), r * cos(e)]; for (let i = 0; i < 9; i++) { const e = .12 + i * .165, f = e + .165; b.pushQuad(GLASS, P(e, -1, 4.38), P(e, 1, 4.38), P(f, 1, 4.38), P(f, -1, 4.38), '#3c464c'); for (const s of [-1, 1]) { tube(b, [P(e, s, 4.44), P(f, s, 4.44)], .1, '#e4e7e7', { sides: 4 }); } } }
  tube(b, Array.from({ length: 33 }, (_, i) => ring(6.15, i / 16 * PI, 12.7)), .05, frame, { sides: 4 }); for (let i = 0; i < 16; i++) tube(b, [ring(6.15, i / 8 * PI, 11.7), ring(6.15, i / 8 * PI, 12.7)], .04, frame, { sides: 3 });
  // planetarium dome on the left wing
  lathe(b, -11.5, 0, [[6.4, 7.4], [6.4, 8.8], [6.1, 8.8]], [band2, frame], { sides: 32, smooth: false }); lathe(b, -11.5, 0, dome(6.1, 4.6, 8.8, 7), (k, i) => (k % 2 ? '#e2e3e0' : '#d9dbd9'), { sides: 32 });
  // sliding roof observing room on the right wing, half open on its rails, deck and railing, ramp behind
  prism(b, rect(6.5, 13.5, -6.5, 3), 7.8, 9.9, wall, { roofHex: '#6d7376' }); prism(b, rect(10.8, 18.4, -6.8, 3.3), 9.95, 10.35, silver, { top: false, bottom: true });
  sheet(b, (u, v) => [mix(10.8, 18.4, v), 10.35 + 1.5 * sin(u * PI), mix(-6.8, 3.3, u)], 8, 1, silver); for (const [x, s] of [[10.8, -1], [18.4, 1]]) for (let i = 0; i < 8; i++) { const P = u => [x, 10.35 + 1.5 * sin(u * PI), mix(-6.8, 3.3, u)], B = u => [x, 10.35, mix(-6.8, 3.3, u)], q = [B(i / 8), B((i + 1) / 8), P((i + 1) / 8), P(i / 8)]; b.pushQuad(WALL, ...(s < 0 ? q : q.reverse()), band2); }
  for (const z of [-6.6, 3.1]) { addBox(b, 13.5, 18.6, 9.6, 9.95, z - .15, z + .15, '#7b8386', 0, { bottom: true }); for (const x of [16, 18.4]) addBox(b, x - .12, x + .12, 7.8, 9.6, z - .12, z + .12, '#7b8386'); }
  lathe(b, 8.6, -1.8, [[.3, 9.9], [.22, 11.1]], '#e8e9e7', { sides: 8 }); tube(b, [[8.1, 10.9, -.7], [9.1, 11.7, -2.9]], .24, '#eceded', { sides: 8 });
  for (const [p, q] of [[[4.2, 5.8], [19.8, 5.8]], [[19.8, 5.8], [19.8, -7.8]], [[19.8, -7.8], [4.2, -7.8]]]) { for (const y of [8.4, 8.9]) tube(b, [[p[0], y, p[1]], [q[0], y, q[1]]], .045, frame, { sides: 4 }); const n = round(hypot(q[0] - p[0], q[1] - p[1]) / 1.6); for (let i = 0; i <= n; i++) tube(b, [[mix(p[0], q[0], i / n), 7.8, mix(p[1], q[1], i / n)], [mix(p[0], q[0], i / n), 8.9, mix(p[1], q[1], i / n)]], .04, frame, { sides: 3 }); }
  // entrance, name, forecourt
  addBox(b, -3.8, 3.8, 3.5, 3.9, 4, 9.6, band2, 0, { bottom: true }); for (const x of [-3.3, 3.3]) lathe(b, x, 9, [[.18, -1], [.18, 3.5]], frame, { sides: 8 }); doors(b, 0, 5.75, .12, 2, 1.8);
  addBox(b, -3.5, 3.5, 3.95, 5.35, 9, 9.25, '#4b565d'); letters(b, '대전시민천문대', { y: 4.2, z: 9.25, h: .82, bucket: LIT, hex: '#eceeed', depth: .08 });
  stairs(b, -4, 4, 17, -3.6, .1, '#aca89e', { n: 23 });
  for (const [x0, x1] of [[-22, -4], [4, 22]]) { tube(b, [[x0, 1.1, 16.7], [x1, 1.1, 16.7]], .05, frame, { sides: 4 }); tube(b, [[x0, .6, 16.7], [x1, .6, 16.7]], .035, frame, { sides: 4 }); const n = round((x1 - x0) / 2); for (let i = 0; i <= n; i++) tube(b, [[mix(x0, x1, i / n), .1, 16.7], [mix(x0, x1, i / n), 1.1, 16.7]], .045, frame, { sides: 4 }); }
  // sundial on the forecourt
  lathe(b, -13, 13, [[1.4, .1], [1.4, .5], [.5, .5], [.4, 1.2], [0, 1.2]], '#b8b3a7', { sides: 16, smooth: false }); b.pushTri(WALL, [-13.5, 1.2, 13], [-12.5, 1.2, 13], [-13, 2.1, 12.6], '#8a7a4c'); b.pushTri(WALL, [-12.5, 1.2, 13], [-13.5, 1.2, 13], [-13, 2.1, 12.6], '#8a7a4c');
  await finishSite(b, { group, id: 'astro-daejeon-citizen', name: '대전시민천문대', en: 'Daejeon Citizen Observatory', gu, enGu, lat: 36.38149, lon: 127.3536, ry: 2.534, yOff: 1.4, night: 1.1, town: false,
    footprint: rect(-23, 23, -10.5, 18), coll: [[-19, -4, -8, 8, 8.2], [4, 20, -8, 6, 7.8], { pts: ellipse(0, 0, 5.6, 5.6, 10).flat(), h: 13 }],
    notes: 'No mapped outline here: placed on the hill at the coordinate of the national tourism listing (https://www.ktriptips.com/kor/tourspot/128344), which also documents a planetarium on the first floor, observing rooms on the third floor and a ramp to the auxiliary observing room. One directory lists the planetarium with 85 seats and a 20 m dome (https://go-astronomy.com/planetarium-global.php?ID=1602); that width does not suit 85 seats, so a 12 m dome is modelled as an estimate. Estimated: size, heading (facing downhill), all dimensions, tower with main dome, dome sizes, sliding roof room, terrace, colours, sign and night lighting. No imagery or logos.' });
  walkable('astro-daejeon-citizen', 2.534, [{ pts: rect(-22, 22, -9.5, 17), h: .1 }, { pts: rect(-4, 4, 17, 24.4), slope: [.1, 0, 17, 0, -.5] }]);
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
