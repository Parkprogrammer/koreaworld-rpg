// Public observatories of Chungcheong and the visitor building of Gosu Cave. Outlines and headings come from the mapped buildings, storeys and rooms from the public
// sources in each note, form and colour of the roofs from a comparison with satellite imagery. Facades are estimates.
// Run: node scripts/regional-landmarks/chungcheong/observatories.mjs [id ...]
import { createHeritageBuilder, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { GLASS, LIT, rect, flat, prism, parapet, wallFrame, pane, rib, windows, tube, lathe, dome, letters, stairs, ellipse, sheet, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { cos, sin, PI, round, hypot, max, abs } = Math;
const builder = seed => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 } });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });

// Handrail through [x, z] points: posts, a top rail and two thin ones.
function railing(b, pts, y, hex = '#8f979b') {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(L / 1.5));
    for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; tube(b, [[x, y, z], [x, y + 1.15, z]], .035, hex, { sides: 4 }); }
    for (const [h, r] of [[1.15, .045], [.78, .02], [.42, .02]]) tube(b, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], r, hex, { sides: 4 });
  }
}
// Telescope dome: drum, turning ring, half sphere in gores, and the shutter that opens from the rim to past the top, facing angle a.
function telescopeDome(b, x, z, r, y0, y1, a, { skin = '#d3d8da', drum = '#c3c6c4', seam = '#aab2b6' } = {}) {
  lathe(b, x, z, [[r * .96, y0], [r * .96, y1]], drum, { sides: 32 });
  for (let k = 1; k < 3; k++) lathe(b, x, z, [[r * .965, y0 + (y1 - y0) * k / 3], [r * .965, y0 + (y1 - y0) * k / 3 + .05]], '#9da3a4', { sides: 32 });
  lathe(b, x, z, [[r * .96, y1], [r * 1.05, y1], [r * 1.05, y1 + .32], [r, y1 + .32]], '#8b9397', { sides: 32, smooth: false });
  const Y = y1 + .32, P = (t, s, d) => { // t from the rim (0) over the top, s metres sideways
    const e = r + d, u = e * cos(t); return [x + cos(a) * u - sin(a) * s, Y + e * sin(t), z + sin(a) * u + cos(a) * s]; };
  lathe(b, x, z, dome(r, r, Y, 9), skin, { sides: 32 });
  for (let i = 0; i < 16; i++) { const g = (i + .5) / 16 * 2 * PI; if (cos(g - a) > .93) continue;
    tube(b, Array.from({ length: 6 }, (_, k) => { const t = k / 5 * 1.4; return [x + cos(g) * (r + .01) * cos(t), Y + (r + .01) * sin(t), z + sin(g) * (r + .01) * cos(t)]; }), .035, seam, { sides: 3 }); }
  const w = r * .27, N = 12, T = 1.95, quad = (q, hex) => { // turned so that it faces away from the centre
    const [A, B, C] = q, u = B.map((v, i) => v - A[i]), v = C.map((c, i) => c - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    return [n, () => b.pushQuad(0, ...q, hex), () => b.pushQuad(0, ...[...q].reverse(), hex)]; };
  const put = (q, dir, hex) => { const [n, f, g] = quad(q, hex); (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] > 0 ? f : g)(); };
  for (let k = 0; k < N; k++) {
    const t0 = T * k / N, t1 = T * (k + 1) / N, m = P((t0 + t1) / 2, 0, 0), out = [m[0] - x, m[1] - Y, m[2] - z], side = [-sin(a), 0, cos(a)];
    put([P(t0, -w, .14), P(t0, w, .14), P(t1, w, .14), P(t1, -w, .14)], out, '#e4e7e7');
    for (const s of [-1, 1]) {
      put([P(t0, s * w, -.3), P(t1, s * w, -.3), P(t1, s * w, .14), P(t0, s * w, .14)], side.map(v => v * s), seam);
      put([P(t0, s * w * .97, .16), P(t1, s * w * .97, .16), P(t1, s * w * .8, .16), P(t0, s * w * .8, .16)], out, '#7d868b');
    }
    put([P(t0, -.04, .155), P(t0, .04, .155), P(t1, .04, .155), P(t1, -.04, .155)], out, '#7d868b');
  }
  put([P(T, -w, -.3), P(T, w, -.3), P(T, w, .14), P(T, -w, .14)], [-cos(a), .3, -sin(a)], seam);
}
// Joints of metal or stone panels on the outer walls of a rectangle.
function joints(b, r, y0, y1, dy, dx, hex, sides = [0, 1, 2, 3]) {
  const [x0, x1, z0, z1] = r, W = [[[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]]];
  for (const i of sides) { const f = wallFrame(...W[i]);
    for (let y = y0 + dy; y < y1 - .1; y += dy) pane(b, f, 0, f.L, y - .018, y + .018, .015, hex);
    const n = round(f.L / dx); for (let k = 1; k < n; k++) pane(b, f, f.L * k / n - .018, f.L * k / n + .018, y0, y1, .015, hex); }
}
// Glazed doors in a steel frame on a wall frame.
function doors(b, f, u0, u1, y, h) {
  pane(b, f, u0, u1, y, y + h, .06, '#4a5b62', LIT);
  const n = round((u1 - u0) / 1.1); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; rib(b, f, u - .05, u + .05, y, y + h, 0, .13, '#3e4549', { under: false }); }
  rib(b, f, u0, u1, y + 2.25, y + 2.35, 0, .13, '#3e4549', { ends: false }); rib(b, f, u0 - .05, u1 + .05, y + h, y + h + .12, 0, .16, '#3e4549');
}

// Chilgapsan Observatory Star Park: a round building with a green roof deck, a white crescent roof that winds round the silver
// telescope dome in its middle, and the planetarium as a free standing metal ball at its south-east side.
sites['astro-cheongyang-chilgapsan'] = async () => {
  const b = builder(71), ry = -.75, white = '#dfe0db', wall = '#d3d1c8', stone = '#a49c90', dark = '#4d565b', green = '#5f8463', jo = '#b4b2a8', glass = '#3e5664', R = 10.1, f1 = 4.1, f2 = 7.8, f3 = 11.2;
  const w2l = (e, s) => [e * cos(ry) - s * sin(ry), e * sin(ry) + s * cos(ry)], A = a => a + ry; // from east, south to the local frame
  // Drum: stone foot, two storeys of pale panels, ribbon windows, green deck with a white parapet
  lathe(b, 0, 0, [[R + .35, -9], [R + .35, .25], [R, .25], [R, .9]], [stone, stone, stone], { sides: 48, smooth: false }); lathe(b, 0, 0, [[R, .9], [R, f2 + .1]], wall, { sides: 48 });
  for (const y of [2.1, f1, 5.9, f2 - .5]) lathe(b, 0, 0, [[R + .02, y], [R + .02, y + .05]], jo, { sides: 48 }); lathe(b, 0, 0, [[R, f1 - .15], [R + .12, f1 - .15], [R + .12, f1 + .2], [R, f1 + .2]], white, { sides: 48, smooth: false });
  flat(b, ellipse(0, 0, R - .1, R - .1, 48), f2, green); lathe(b, 0, 0, [[R, f2 - .1], [R + .14, f2 - .1], [R + .14, f2 + .95], [R - .2, f2 + .95], [R - .2, f2]], white, { sides: 48, smooth: false });
  const N = 24, F = i => { const a = i / N * 2 * PI, c = (i + 1) / N * 2 * PI; return wallFrame([R * cos(a), R * sin(a)], [R * cos(c), R * sin(c)]); };
  for (let i = 0; i < N; i++) { const f = F(i), m = (i + .5) / N * 2 * PI, front = abs(((m - PI / 2 + PI) % (2 * PI)) - PI) < .5;
    if (!front) { rib(b, f, .38, f.L - .38, 1.3, 1.42, 0, .14, white); pane(b, f, .45, f.L - .45, 1.42, 3.3, .1, glass, b.rng() < .3 ? LIT : GLASS); pane(b, f, f.L / 2 - .035, f.L / 2 + .035, 1.42, 3.3, .13, dark); }
    pane(b, f, .12, f.L - .12, 5.1, 6.9, .1, glass, b.rng() < .4 ? LIT : GLASS); for (const u of [.1, f.L / 2 - .04, f.L - .18]) pane(b, f, u, u + .08, 5.05, 6.95, .13, dark); rib(b, f, 0, f.L, 4.93, 5.05, .02, .16, white, { ends: false }); }
  // low white partitions on the deck, read as straight lines on the green
  for (const [p, q] of [[[-3.4, -8.6], [-2.8, -5]], [[-2.8, -5], [-6.6, -2.6]]]) { const f = wallFrame(w2l(...p), w2l(...q)); rib(b, f, 0, f.L, f2, f2 + .9, -.09, .09, white); const o = [f.at(f.L, f2, -.09), f.at(0, f2, -.09), f.at(0, f2 + .9, -.09), f.at(f.L, f2 + .9, -.09)]; b.pushQuad(0, o[1], o[0], o[3], o[2], white); }
  // third floor: round observing room under the dome, a glazed gallery wrapped round its south side below the crescent roof
  const [dx, dz] = w2l(1.2, 1.1), r3 = 5.3; lathe(b, dx, dz, [[r3, f2], [r3, f3]], white, { sides: 40 }); lathe(b, dx, dz, [[r3 - .5, f3], [r3 + .1, f3], [r3 + .1, f3 + .25], [r3 - .4, f3 + .25]], dark, { sides: 40, smooth: false });
  flat(b, ellipse(dx, dz, r3, r3, 40), f3, '#9aa1a2'); telescopeDome(b, dx, dz, 4.8, f3, f3 + .7, 1.35, { drum: '#c6c9ca', skin: '#b9bfc3' });
  for (let i = 0; i < 6; i++) { const a = A(-2.4 + i * .36), f = wallFrame([dx + r3 * cos(a - .11), dz + r3 * sin(a - .11)], [dx + r3 * cos(a + .11), dz + r3 * sin(a + .11)]); pane(b, f, .1, f.L - .1, f2 + (i === 2 ? .05 : 1), f2 + 2.5, .12, i === 2 ? '#6f7a7d' : glass, i === 2 ? 0 : GLASS); }
  { const a0 = A(-.24), a1 = A(3.28), up = t => 1 - t, yi = t => f3 - 1 + 1.9 * up(t), yo = t => f3 - 1.7 + 1.5 * up(t), n = 26; // winds up from the west to the east
    for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, c = a0 + (a1 - a0) * (k + 1) / n, f = wallFrame([8.35 * cos(a), 8.35 * sin(a)], [8.35 * cos(c), 8.35 * sin(c)]), y = yo((k + 1) / n) - .1; pane(b, f, 0, f.L, f2, y, 0, wall); pane(b, f, .06, f.L - .06, f2 + .55, y - .15, .05, glass, b.rng() < .6 ? LIT : GLASS); rib(b, f, 0, .09, f2, y, 0, .12, '#8d979b', { under: false }); }
    const P = (r, a, y) => [r * cos(a), y, r * sin(a)]; for (const [a, k] of [[a0, 1], [a1, -1]]) { const y = yo(k > 0 ? 0 : 1) - .1, q = [P(8.35, a, f2), P(5.4, a, f2), P(5.4, a, y), P(8.35, a, y)]; b.pushQuad(0, ...(k > 0 ? q : q.reverse()), white); }
    const m = 44, inner = t => 5.6 + .7 * sin(t * PI) + .5 * t, outer = t => 9.15 - .55 * (1 - t) ** 3 - .9 * max(0, (t - .9) / .1) ** 2; // rounded tip in the west
    for (let k = 0; k < m; k++) { const t = k / m, u = (k + 1) / m, a = a0 + (a1 - a0) * t, c = a0 + (a1 - a0) * u, hi = [P(inner(t), a, yi(t)), P(inner(u), c, yi(u))], lo = [P(outer(t), a, yo(t)), P(outer(u), c, yo(u))], dn = q => [q[0], q[1] - .35, q[2]];
      b.pushQuad(0, lo[1], lo[0], hi[0], hi[1], '#eceee9'); b.pushQuad(0, dn(lo[1]), dn(lo[0]), lo[0], lo[1], white); b.pushQuad(0, dn(hi[0]), dn(hi[1]), hi[1], hi[0], white); b.pushQuad(0, dn(lo[0]), dn(lo[1]), dn(hi[1]), dn(hi[0]), '#c9c7bd'); if (k % 2) b.pushQuad(0, [lo[0][0], lo[0][1] + .015, lo[0][2]], P(outer(t), a - .008, yo(t) + .015), P(inner(t), a - .008, yi(t) + .015), [hi[0][0], hi[0][1] + .015, hi[0][2]], '#c3c7c5'); }
    for (const [t, k] of [[0, 1], [1, -1]]) { const a = t ? a1 : a0, q = [P(outer(t), a, yo(t) - .35), P(inner(t), a, yi(t) - .35), P(inner(t), a, yi(t)), P(outer(t), a, yo(t))]; b.pushQuad(0, ...(k > 0 ? q : q.reverse()), white); } }
  // deck rail on the open north side, small telescopes on piers
  for (let i = 0; i < 20; i++) { const a = A(PI * 1.06 + i / 20 * PI * .84), c = A(PI * 1.06 + (i + 1) / 20 * PI * .84); tube(b, [[9.95 * cos(a), f2 + 1.25, 9.95 * sin(a)], [9.95 * cos(c), f2 + 1.25, 9.95 * sin(c)]], .035, '#8f979b', { sides: 4 }); tube(b, [[9.95 * cos(a), f2 + .9, 9.95 * sin(a)], [9.95 * cos(a), f2 + 1.25, 9.95 * sin(a)]], .03, '#8f979b', { sides: 3 }); }
  for (const p of [[1.5, -7.4], [5, -6.2], [-6.6, -5]]) { const [x, z] = w2l(...p); lathe(b, x, z, [[.2, f2], [.16, f2 + 1.1]], dark, { sides: 8 }); tube(b, [[x - .45, f2 + 1.05, z - .15], [x + .55, f2 + 1.75, z + .2]], .13, '#e6e8e6', { sides: 8 }); }
  // Planetarium ball in metal panels on a low stone ring, passage to the drum
  const [px, pz] = w2l(13.1, 8.6), pr = 5.75, py = 5.1, ball = t => [pr * cos(t), py + pr * sin(t)];
  lathe(b, px, pz, [[5.2, -9], [5.2, .7], [4.6, .7]], stone, { sides: 40, smooth: false }); sheet(b, (u, v) => { const [r, y] = ball(-.92 + v * (PI / 2 + .87)), a = -u * 2 * PI; return [px + r * cos(a), y, pz + r * sin(a)]; }, 40, 14, (u, v) => (round(u * 40) % 5 === 0 || round(v * 14) % 3 === 0 ? '#9fb0a8' : '#a9b9b1'));
  for (let i = 0; i < 16; i++) { const a = i / 8 * PI; tube(b, Array.from({ length: 9 }, (_, k) => { const [r, y] = ball(-.9 + k / 8 * 2.35); return [px + (r + .01) * cos(a), y, pz + (r + .01) * sin(a)]; }), .03, '#7f908a', { sides: 3 }); }
  for (const t of [-.45, 0, .45, .9]) { const [r, y] = ball(t); lathe(b, px, pz, [[r + .015, y - .03], [r + .015, y + .03]], '#7f908a', { sides: 40 }); }
  lathe(b, px, pz, [[.42, py + pr - .02], [.36, py + pr + .12], [0, py + pr + .14]], '#a9b9b1', { sides: 12 });
  { const l = hypot(px, pz), n = [-pz / l, px / l], Q = (d, k) => [px / l * d + n[0] * k, pz / l * d + n[1] * k]; prism(b, [Q(R - .5, -1.9), Q(R - .5, 1.9), Q(l - 4.4, 1.9), Q(l - 4.4, -1.9)], -8, 3.5, white, { roofHex: '#8f9694' }); }
  // Entrance towards the paved yard in the south-west
  box(b, -3.7, 3.7, -8, 3.95, 8.4, 11.4, wall, { roofHex: '#a5a69f' }); const e = wallFrame([3.7, 11.4], [-3.7, 11.4]); doors(b, e, 1.2, 6.2, .1, 2.6); box(b, -4.1, 4.1, 3.1, 3.5, 11.4, 13.4, white); box(b, -3.7, 3.7, 3.05, 3.1, 11.6, 13.2, '#e2d9c0', { bucket: LIT }); for (const x of [-3.8, 3.8]) lathe(b, x, 13.1, [[.11, -6], [.11, 3.1]], '#7c868a', { sides: 8 });
  box(b, -4, 4, -7, .08, 11.4, 13.7, '#a8a39a'); letters(b, '칠갑산천문대', { y: 3.62, z: 11.42, h: .72, hex: '#35424c', depth: .1 });
  await finishSite(b, { id: 'astro-cheongyang-chilgapsan', clear: 14, name: '청양 칠갑산천문대', en: 'Chilgapsan Observatory, Cheongyang', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', lat: 36.433747, lon: 126.889907, ry, town: false, yOff: 2.5,
    footprint: [[-10.8, 4], [-9.5, -6], [-3, -10.6], [4, -10.4], [9, -6], [10.8, 0], [20, -10], [22.5, -4], [20, 4], [11, 5], [6, 14], [-6, 14]], coll: [{ pts: ellipse(0, 0, R, R, 16), h: f2 }, { pts: ellipse(dx, dz, r3, r3, 12), h: f3 + 4 }, { pts: ellipse(px, pz, 5.2, 5.2, 12), h: py + 5 }, [-3.7, 3.7, 9, 11.4, 3.9]],
    notes: 'Three floors with 1,006 m2 on a 1,990 m2 plot: planetarium, audiovisual room and exhibition hall on the first floor, open-air observing deck on the second, main and auxiliary observing rooms and another deck on the third (https://ontrip.kr/en/travel-guides/details/1766781). Planetarium screen 10 m across, 304 mm refractor in the main room, hemispherical sliding dome over the auxiliary room (https://www.ktriptips.com/kor/tourspot/778975). Position, the round plan of 20 m, the green deck with its white rim, the white crescent roof on the south side, the silver dome in the middle and the separate ball of 11.5 m in the south-east compared with satellite imagery; reading the ball as the planetarium follows from the screen size. Estimates: storey heights, wall colours, windows, the way the crescent rises, entrance side, passage to the ball and lettering.' });
};

// Chungju Goguryeo Astronomy Museum: a long block with a dark metal roof on the west side, violet metal roofs, a white terrace and a
// dome behind it, a white gallery along the east side and a steel frame with a flat roof at the south end.
sites['astro-chungju-goguryeo'] = async () => {
  const b = builder(72), ry = -1.2692, white = '#dedcd4', wall = '#cfcabd', stone = '#b9ad98', jo = '#a89d8a', dark = '#57534f', violet = '#8e8ea8', deck = '#d3d1c8', glass = '#3e525c', f1 = 4.2, f2 = 7.8;
  const W = [-14.9, 8, 3.9, 9.6], M = [-14.9, 13.4, -5, 3.9];
  prism(b, rect(-15.2, 15.8, -8.4, 9.9), -10, .3, '#8b857b');
  // West range: two storeys, stone below, plaster above, single slope of dark standing seams that rises to the east
  box(b, ...W.slice(0, 2), .3, f1, ...W.slice(2), stone, { top: false }); joints(b, W, .3, f1, .65, 1.6, jo, [0, 1, 3]); const roofY = z => f2 + .5 + (9.6 - z) * .27; prism(b, rect(...W), f1, (x, z) => roofY(z), wall);
  windows(b, [8, 9.6], [-14.9, 9.6], { y0: f1, floors: 1, fh: 3.7, bay: 2.55, style: 'ribbon', sill: .9, head: .8, margin: .5, glass, frame: dark, lit: .4 }); windows(b, [4.6, 9.6], [-14.9, 9.6], { y0: .3, floors: 1, fh: 3.9, bay: 2.75, sill: 1, head: .9, gap: .9, glass, lit: .4, sillHex: white });
  windows(b, [-14.9, 9.6], [-14.9, 3.9], { y0: .3, floors: 2, fh: 3.8, bay: 2.6, sill: 1.1, head: 1, gap: 1.2, glass, lit: .3, sillHex: white });
  { const x0 = -15.5, x1 = 8.6, z0 = 3.5, z1 = 10.4, q = (y, up) => { const p = [[x0, roofY(z1) + y, z1], [x1, roofY(z1) + y, z1], [x1, roofY(z0) + y, z0], [x0, roofY(z0) + y, z0]]; b.pushQuad(0, ...(up ? p : p.reverse()), up ? '#625d59' : '#b9b3a6'); }; q(.42, true); q(.05, false);
    b.pushQuad(0, [x0, roofY(z1), z1], [x1, roofY(z1), z1], [x1, roofY(z1) + .42, z1], [x0, roofY(z1) + .42, z1], dark); b.pushQuad(0, [x1, roofY(z0), z0], [x0, roofY(z0), z0], [x0, roofY(z0) + .42, z0], [x1, roofY(z0) + .42, z0], dark);
    for (const [x, s] of [[x0, -1], [x1, 1]]) { const v = [[x, roofY(z1), z1], [x, roofY(z0), z0], [x, roofY(z0) + .6, z0], [x, roofY(z1) + .6, z1]]; b.pushQuad(0, ...(s > 0 ? v : v.reverse()), white); const o = x - s * .22, t = [[x, roofY(z1) + .6, z1], [x, roofY(z0) + .6, z0], [o, roofY(z0) + .6, z0], [o, roofY(z1) + .6, z1]]; b.pushQuad(0, ...(s > 0 ? t : t.reverse()), white); }
    for (let x = x0 + .7; x < x1 - .3; x += .62) b.pushQuad(0, [x - .035, roofY(z1) + .46, z1], [x + .035, roofY(z1) + .46, z1], [x + .035, roofY(z0) + .46, z0], [x - .035, roofY(z0) + .46, z0], '#4b4744'); }
  // Middle range: lower storey throughout, second storey with the violet roofs at both ends and the terrace between
  box(b, ...M.slice(0, 2), .3, f1, ...M.slice(2), wall, { roofHex: deck }); windows(b, [13.4, 3.9], [8, 3.9], { y0: .3, floors: 1, fh: 3.9, bay: 1.7, style: 'curtain', glass, frame: '#83898a', lit: .7 });
  const S = [4.4, 13.4, -4.9, 3.5]; box(b, ...S.slice(0, 2), f1, f2 - .6, ...S.slice(2), wall, { top: false }); windows(b, [13.4, 3.5], [8.2, 3.5], { y0: f1, floors: 1, fh: 3.1, bay: 1.5, style: 'curtain', glass, frame: '#83898a', lit: .5 }); windows(b, [13.4, -4.9], [13.4, 3.5], { y0: f1, floors: 1, fh: 3.1, bay: 1.6, style: 'curtain', glass, frame: '#83898a', lit: .5 }); windows(b, [4.4, -4.9], [13.4, -4.9], { y0: f1, floors: 1, fh: 3.1, bay: 2.2, sill: .9, head: .6, gap: .7, glass, frame: dark, lit: .3 });
  { const [x0, x1, z0, z1] = [4.1, 13.9, -5.3, 3.8], cz = (z0 + z1) / 2, h = (z1 - z0) / 2, Y = z => f2 - .6 + 1.7 * (1 - ((z - cz) / h) ** 2), n = 12; // low barrel of violet metal
    for (let i = 0; i < n; i++) { const p = z1 - (z1 - z0) * i / n, q = z1 - (z1 - z0) * (i + 1) / n; b.pushQuad(0, [x0, Y(p) + .1, p], [x1, Y(p) + .1, p], [x1, Y(q) + .1, q], [x0, Y(q) + .1, q], violet); for (const [x, s] of [[x0, -1], [x1, 1]]) { const v = [[x, f2 - .75, p], [x, f2 - .75, q], [x, Y(q) + .12, q], [x, Y(p) + .12, p]]; b.pushQuad(0, ...(s > 0 ? v : v.reverse()), white); } }
    for (let x = x0 + .6; x < x1; x += .75) tube(b, Array.from({ length: 9 }, (_, i) => { const z = z1 - (z1 - z0) * i / 8; return [x, Y(z) + .12, z]; }), .035, '#77778f', { sides: 3 });
    for (const [z, s] of [[z1, 1], [z0, -1]]) { const v = [[x0, f2 - .75, z], [x1, f2 - .75, z], [x1, f2 - .45, z], [x0, f2 - .45, z]]; b.pushQuad(0, ...(s > 0 ? v : v.reverse()), white); } }
  box(b, -.8, 4.1, f1, f2 + 1.6, -1, 2.6, '#6a6884', { roofHex: '#565470' }); joints(b, [-.8, 4.1, -1, 2.6], f1, f2 + 1.6, 1.1, 1.2, '#565470'); // stair and lift head
  box(b, -14.9, -5.9, f1, f2 - .1, -4.9, 3.9, wall, { roofHex: violet }); parapet(b, rect(-14.9, -5.9, -4.9, 3.9), f2 - .1, .45, white); windows(b, [-14.9, 3.9], [-14.9, -4.9], { y0: f1, floors: 1, fh: 3.4, bay: 2.2, sill: 1, head: .8, gap: .8, glass, lit: .3 });
  telescopeDome(b, -10.4, -.5, 4.05, f2 - .1, f2 + 1, 2.5, { drum: white, skin: '#a3a4ba', seam: '#85869f' });
  for (const p of [[-3.8, -2.6], [-3.4, 1.6]]) { lathe(b, p[0], p[1], [[.2, f1], [.16, f1 + 1.1]], dark, { sides: 8 }); tube(b, [[p[0] - .45, f1 + 1.05, p[1] - .15], [p[0] + .55, f1 + 1.75, p[1] + .2]], .13, '#e6e8e6', { sides: 8 }); }
  // White gallery along the east side on round posts, stairs down at the south end
  box(b, -13.4, 15.6, f1 - .35, f1, -8.2, -5, white, { roofHex: '#e3e1da' }); for (let x = -13; x < 16; x += 4.1) lathe(b, x, -7.9, [[.14, -9], [.14, f1 - .35]], '#c2c0b8', { sides: 8 }); windows(b, [-14.9, -5], [13.4, -5], { y0: .3, floors: 1, fh: 3.8, bay: 3.1, sill: 1.1, head: 1, gap: 1.2, glass, lit: .3, sillHex: white });
  railing(b, [[4, -8.1], [-13.3, -8.1], [-13.3, -5]], f1, '#6f6a66'); railing(b, [[4, -8.1], [15.5, -8.1], [15.5, -5.2]], f1, '#6f6a66'); box(b, 13.4, 15.6, f1 - .35, f1, -5, 3.9, white, { roofHex: '#e3e1da' }); railing(b, [[15.5, -1.6], [15.5, 3.8], [13.5, 3.8]], f1, '#6f6a66');
  // Steel frame in the south: open rails and a flat white roof parked at its end, the shape of a roll-off observing roof
  { const y = f1 - .1, z0 = -5.2, z1 = 4.4, hex = '#e8e8e3'; box(b, 16.4, 27, -9, .5, z0, z1, '#a9a89b', { roofHex: '#b9b9a9' }); for (const z of [z0, -3.9, -2.6, -1.3, z1]) box(b, 15.6, 27.2, y - .3, y, z - .1, z + .1, hex); for (const x of [16.6, 20, 23.6]) box(b, x - .09, x + .09, y - .3, y - .02, z0, z1, hex);
    for (const x of [16.6, 20, 23.6, 27]) for (const z of [z0, z1]) box(b, x - .13, x + .13, -8, y - .3, z - .13, z + .13, hex); box(b, 24.3, 27.7, y + .02, y + 1.3, z0 - .4, z1 + .4, '#f0f0eb'); for (let z = z0; z < z1; z += 1.1) box(b, 24.25, 27.75, y + .02, y + 1.33, z - .03, z + .03, '#cfd0cb'); }
  // Entrance terrace in the south-west corner under a white wavy canopy, name on the wall, paved yard down the slope
  box(b, 4.6, 13, -9, .28, 3.9, 11, '#b9b5aa'); { const f = wallFrame([8, 9.62], [4.6, 9.62]); doors(b, f, .4, 3, .3, 2.7); }
  sheet(b, (u, v) => [4.4 + 8.4 * u, 3.6 + .35 * sin(u * 2 * PI), 11.6 - 5.2 * v + .5 * sin(u * 2 * PI)], 16, 2, '#efefea', { thick: .22, underHex: '#dcdad2' }); for (const [x, z] of [[5, 11.2], [8.6, 11.2], [12.3, 11.2], [12.3, 7]]) lathe(b, x, z, [[.1, -8], [.1, 3.5]], '#c9cbc8', { sides: 8 });
  stairs(b, 5, 12.6, 11, -1.6, .28, '#b9b5aa'); letters(b, '고구려천문과학관', { x: -4.6, y: f1 - .35, z: 9.63, h: .85, hex: '#4a4038', depth: .12 });
  await finishSite(b, { id: 'astro-chungju-goguryeo', clear: 12, name: '충주 고구려천문과학관', en: 'Chungju Goguryeo Astronomy Museum', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 37.04032, lon: 127.84837, ry, town: false,
    footprint: [[-15.8, -8.6], [27.9, -8.6], [27.9, 5.2], [14, 12], [13, 15], [4, 15], [-15.8, 11]], coll: [[...W, f2 + 1], [...M, f1], [...S, f2], [-14.9, -5.9, -4.9, 3.9, f2 + 3], [-.8, 4.1, -1, 2.6, f2 + 1.6], [24.3, 27.7, -5.6, 4.8, f1 + 1.2]],
    notes: 'Opened in 2008, two floors: exhibition hall, audiovisual room and planetarium below, main observing room with a 600 mm telescope under a dome that opens sideways and an auxiliary observing room above (https://www.ktriptips.com/kor/culture/1689699 and https://info.koreacharts.com/tour/1689699/contents.html). Position, heading, the outline of 30 x 18 m, the dark roof strip on the west side, the violet roof parts, the white terrace, the white gallery on the east side and the white steel frame with a flat roof at the south end compared with satellite imagery. Readings of that imagery: the round violet shape in the north as the dome, the frame in the south as a roof that rolls off an observing place, the corner with the wavy canopy as the entrance. Estimates: all heights, walls, windows, wall colours, canopy and lettering.' });
};

// Gosu Cave visitor building: a long brown block with a green flat roof cut into the slope, a narrow wing that climbs behind it, and wide
// stone stairs to the cave at its far right.
sites['cave-danyang-gosu'] = async () => {
  const b = builder(73), lat = 36.98846, lon = 128.381726, ry = 1.386, brown = '#7b5f4a', pale = '#8d7059', jo = '#5f4838', dark = '#403831', stone = '#a59c8d', glass = '#3a4a51', green = '#5f8a4e', green2 = '#6d8474';
  const [X, Z] = latLonToXZ(lat, lon), G = P => { const h = groundAt([[0, 0], ...P].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), false); return h.slice(1).map(v => v - h[0]); };
  const F = .4, f1 = 5, f2 = 9.4, top = 13.6, X0 = -15.2, X1 = 19.3, ZB = -14.8, x2 = 45, Y1 = G([[46, 4]])[0] + .3;
  // main block, back strip a little lower, green roof coat, white line of the kerb between them
  box(b, X0, X1, -9, top, -11.8, 0, brown, { roofHex: green }); box(b, X0, X1 - 2, -9, top - .9, ZB, -11.8, brown, { roofHex: green2 }); parapet(b, rect(X0, X1, -11.8, 0), top, .5, brown, { copeHex: '#8d938a' }); box(b, X0, X1, top, top + .56, -12, -11.7, '#dfe2da');
  const g = wallFrame([X1, 0], [X0, 0]), side = wallFrame([X0, 0], [X0, ZB]), u = x => X1 - x; joints(b, [X0, X1, ZB, 0], F, top, .98, 1.8, jo, [0, 1]);
  for (const f of [g, side]) { const n = round(f.L / 1.8), w = f.L / n; for (let k = 0; k < 13; k++) for (let i = 0; i < n; i++) if (b.rng() < .18) pane(b, f, i * w + .02, (i + 1) * w - .02, F + k * .98 + .02, F + (k + 1) * .98 - .02, .012, pale); }
  // Ground floor on the square: glass doors beside the ticket windows under a small white canopy
  doors(b, g, u(9.4), u(4.6), F, 3); rib(b, g, u(3.6), u(-3.6), F, F + 1, 0, .3, stone); rib(b, g, u(3.8), u(-3.8), F + 1, F + 1.12, 0, .55, dark); pane(b, g, u(3.6), u(-3.6), F + 1.12, F + 2.7, .06, '#d8cba6', LIT); for (let k = 0; k <= 5; k++) rib(b, g, u(3.6) + k * 1.44 - .05, u(3.6) + k * 1.44 + .05, F + 1.12, F + 2.7, 0, .12, dark);
  box(b, -4.4, 10, f1 - 1, f1 - .6, 0, 2.6, '#dcdcd5'); box(b, -4, 9.6, f1 - 1.05, f1 - 1, .4, 2.3, '#e2d6b6', { bucket: LIT }); for (const x of [-4.1, 2.8, 9.7]) lathe(b, x, 2.35, [[.12, -7], [.12, f1 - 1]], dark, { sides: 8 });
  // Museum floors: one long window in a frame, narrow slots, name in raised letters
  { const a = u(10), c = u(-12); rib(b, g, a, c, f1 + .55, f1 + .75, 0, .5, dark); rib(b, g, a, c, f1 + 3.1, f1 + 3.3, 0, .5, dark); for (const k of [a, c - .2]) rib(b, g, k, k + .2, f1 + .55, f1 + 3.3, 0, .5, dark); pane(b, g, a + .2, c - .2, f1 + .75, f1 + 3.1, .05, glass, GLASS); for (let k = a + 1.65; k < c - .5; k += 1.43) pane(b, g, k - .035, k + .035, f1 + .75, f1 + 3.1, .08, dark); }
  for (const x of [13, 16]) { pane(b, g, u(x), u(x) + 1, f2 + .9, f2 + 3, .05, glass, LIT); rib(b, g, u(x) - .1, u(x) + 1.1, f2 + .78, f2 + .9, 0, .16, dark); }
  for (const y of [f1, f2]) for (let k = 1.6; k < 12; k += 3.6) { pane(b, side, k, k + .8, y + .7, y + 3, .05, glass, b.rng() < .4 ? LIT : GLASS); rib(b, side, k - .1, k, y + .6, y + 3.1, 0, .16, dark); rib(b, side, k + .8, k + .9, y + .6, y + 3.1, 0, .16, dark); }
  letters(b, '고수동굴', { x: -2.4, y: f2 + 1.1, z: .02, h: 2.05, hex: '#efe8d8', depth: .22 });
  // Two pale rock shaped pieces on the roof, seen from above only: plain mounds
  for (const [x, z, r] of [[10.3, -10.4, 1.3], [-12.4, -4.8, 1.6]]) for (const [dx, dz, k, h] of [[0, 0, .62, 2], [.7, .3, .42, 1.3], [-.55, .4, .4, 1], [.1, -.6, .36, .8]]) lathe(b, x + dx * r, z + dz * r, [[k * r, top], [k * r * .75, top + h * .45], [k * r * .35, top + h * .8], [.02, top + h]], '#d9c9bd', { sides: 7 });
  // Terrace in front with steps to the square
  box(b, X0, 11, -9, F, 0, 3.6, stone); stairs(b, 1.4, 10.6, 3.6, F - 2.2, F, stone); railing(b, [[X0 + .1, .2], [X0 + .1, 3.5], [1.2, 3.5]], F, '#5b5f60');
  // Stone stairs, 7.6 m wide in three flights with landings, handrails in the middle and at the sides
  const S = [[11, 20], [22, 31], [33, 43.6]], dyAll = Y1 - F, run = S.reduce((v, [a, c]) => v + c - a, 0), hw = [.5, 8.1]; let y = F; const lv = []; const zr = x => hw.map(z => z - (x - 11) * .05);
  const slab = (xa, xb, ya, yb) => { const [a0, a1] = zr(xa), [c0, c1] = zr(xb); b.pushQuad(0, [xa, ya - 9, a1], [xb, yb - 9, c1], [xb, yb + .9, c1], [xa, ya + .9, a1], '#978c7b'); b.pushQuad(0, [xb, yb + .9, c1 - .35], [xa, ya + .9, a1 - .35], [xa, ya, a1 - .35], [xb, yb, c1 - .35], '#978c7b'); b.pushQuad(0, [xa, ya + .9, a1], [xb, yb + .9, c1], [xb, yb + .9, c1 - .35], [xa, ya + .9, a1 - .35], '#b4ab9b'); };
  S.forEach(([a, c], k) => { const n = round((c - a) / .33), h = dyAll * (c - a) / run / n, d = (c - a) / n, ya = y;
    for (let i = 0; i < n; i++) { const x = a + d * i, [z0, z1] = zr(x), t = i % 2 ? stone : '#9d9484'; b.pushQuad(0, [x, y, z0], [x, y, z1], [x, y + h, z1], [x, y + h, z0], '#857b6c'); y += h; b.pushQuad(0, [x, y, z1], [x + d, y, z1], [x + d, y, z0], [x, y, z0], t); }
    slab(a, c, ya, y); lv.push([a, c, ya, y]); const e = S[k + 1]?.[0] ?? 47, [z0, z1] = zr(c); b.pushQuad(0, [c, y, z1], [e, y, z1], [e, y, z0], [c, y, z0], '#aaa293'); slab(c, e, y, y);
    for (const m of [0, .5]) { const Q = x => { const [p, q] = zr(x); return p + .15 + (q - p) * m; }; tube(b, [[a, ya + .95, Q(a)], [c, y + .95, Q(c)], [e, y + .95, Q(e)]], .045, '#5b5f60', { sides: 5 }); for (let i = 0; i <= 4; i++) { const x = a + (c - a) * i / 4, v = ya + (y - ya) * i / 4; tube(b, [[x, v, Q(x)], [x, v + .95, Q(x)]], .035, '#5b5f60', { sides: 4 }); } } });
  // Narrow wing beside the stairs, its green roof climbs with them
  { const z0 = -5.6, z1 = .1, r = x => top - 1.3 + (Y1 + 3.2 - top + 1.3) * (x - X1) / (x2 - X1); prism(b, rect(X1, x2, z0, z1), -4, x => r(x), brown);
    b.pushQuad(0, [X1, r(X1) + .02, z1 - .3], [x2, r(x2) + .02, z1 - .3], [x2, r(x2) + .02, z0 + .3], [X1, r(X1) + .02, z0 + .3], green2); for (const [p, q, hex] of [[z1 - .3, z1 + .12, '#8d938a'], [z0 - .12, z0 + .3, '#dfe2da']]) { b.pushQuad(0, [X1, r(X1) + .4, q], [x2, r(x2) + .4, q], [x2, r(x2) + .4, p], [X1, r(X1) + .4, p], hex); b.pushQuad(0, [X1, r(X1) - .1, q], [x2, r(x2) - .1, q], [x2, r(x2) + .4, q], [X1, r(X1) + .4, q], hex); b.pushQuad(0, [x2, r(x2) - .1, p], [X1, r(X1) - .1, p], [X1, r(X1) + .4, p], [x2, r(x2) + .4, p], hex); }
    b.pushQuad(0, [x2, r(x2) - .1, z1], [x2, r(x2) - .1, z0], [x2, r(x2) + .4, z0], [x2, r(x2) + .4, z1], dark);
    const f = wallFrame([x2, z1], [X1, z1]); for (let k = 0; k < 7; k++) { const x = X1 + 1.6 + k * 3.4, h = r(x) - 2.6; pane(b, f, x2 - x - 1.7, x2 - x, h, h + 1.5, .05, glass, k % 2 ? GLASS : LIT); rib(b, f, x2 - x - 1.8, x2 - x + .1, h - .12, h, 0, .16, dark); }
    const d = wallFrame([33, z1], [31, z1]), v = lv[1][3]; pane(b, d, .3, 1.7, v, v + 2.2, .06, '#d8cba6', LIT); rib(b, d, .1, 1.9, v + 2.2, v + 2.35, 0, .6, dark); } // door half way up, where visitors leave the museum
  await finishSite(b, { id: 'cave-danyang-gosu', name: '단양 고수동굴', en: 'Gosu Cave, Danyang', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-16, -15.4], [1, -15.4], [2, -17], [5, -17], [6, -15.4], [18, -15.4], [19.5, -7], [47.5, -7], [47.5, 7], [11, 9], [11, 8], [-16, 8]],
    coll: [[X0, X1, ZB, 0, top], [X1, 32, -5.6, .1, top - 1], [32, x2, -5.6, .1, Y1 + 2.5]],
    notes: 'Visitor building below the cave. A visitor account describes a large brown building at the head of a lane of shops, a ticket office with glass doors beside it, a digital museum on two floors, and stone stairs to the cave at its far right that museum visitors join half way up (https://www.jeffersodyssey.com/danyang-south-korea-gosu-cave-the-underground-palace/). Position, heading, the long green flat roof of 35 m, the narrow green roofed wing up the slope and the wide pale stairs on its east side compared with satellite imagery; the mapped outline of 673 m2 has the same shape but lies about 8 m further west. The square with the visitors is on the east side, so the front faces it. Estimates: storey heights, windows, canopy, shade of brown, lettering, number of flights, the pale pieces on the roof, which are only visible from above.' });
};

for (const id of only.length ? only : Object.keys(sites)) await sites[id]();
