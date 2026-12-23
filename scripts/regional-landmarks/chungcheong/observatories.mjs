// Public observatories of Chungcheong and the visitor building of Gosu Cave. Outlines and headings come from the mapped buildings, storeys and rooms from the public
// sources in each note. Facades are estimates.
// Run: node scripts/regional-landmarks/chungcheong/observatories.mjs [id ...]
import { createHeritageBuilder } from '../../lib/heritage-park-kit.mjs';
import { GLASS, LIT, rect, flat, prism, parapet, wallFrame, pane, rib, windows, tube, lathe, dome, letters, stairs, ellipse, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { cos, sin, PI, round, hypot, max } = Math;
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

// Chilgapsan Observatory Star Park: three floors on a nearly square plan, planetarium, telescope dome on the third floor,
// a second observing room under its own dome and open decks on the second and third floors.
sites['astro-cheongyang-chilgapsan'] = async () => {
  const b = builder(71), white = '#d9dbd8', stone = '#a49c90', dark = '#4d565b', deck = '#9c8468', jo = '#b3b7b5', glass = '#3e5664';
  const X = 10, Z = 9.7, f1 = 4.4, f2 = 8.2, f3 = 11.8;
  prism(b, rect(-X - .35, X + .35, -Z - .35, Z + .35), -7, .35, '#8f8a82');
  // Ground floor in stone, upper floors in pale metal panels. The deck of floor two lies over the front right quarter.
  box(b, -X, X, .35, f1, -Z, Z, stone, { roofHex: deck }); joints(b, [-X, X, -Z, Z], .35, f1, .8, 1.6, '#8c857a');
  const T = [-1.2, X, -Z, 2]; box(b, ...T.slice(0, 2), f1, f3, ...T.slice(2), white, { roofHex: '#a9aba7' }); joints(b, T, f1, f3, 1.22, 2.4, jo);
  const L = [-X, -1.2, -Z, -1.6]; box(b, ...L.slice(0, 2), f1, f2, ...L.slice(2), white, { roofHex: deck }); joints(b, L, f1, f2, 1.22, 2.4, jo, [1, 2]);
  prism(b, rect(-X - .12, X + .12, -Z - .12, Z + .12), f1 - .22, f1 + .03, white, { bottom: true, roofHex: deck });
  parapet(b, rect(...T), f3, .75, white, { copeHex: dark });
  // Planetarium: a drum through two floors with a smooth white half sphere for the 10 m screen.
  const px = -4.2, pz = 3.9, R = 5.6;
  lathe(b, px, pz, [[R, -7], [R, 6.6]], (k, i) => (i % 2 ? '#c9ccca' : '#cfd2cf'), { sides: 40 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, x = px + cos(a) * (R + .01), z = pz + sin(a) * (R + .01); tube(b, [[x, .4, z], [x, 6.6, z]], .035, '#a5aaa8', { sides: 3 }); }
  for (const y of [.35, 3.5, 5.05]) lathe(b, px, pz, [[R + .015, y], [R + .015, y + .05]], '#a5aaa8', { sides: 40 });
  lathe(b, px, pz, [[R, 6.6], [R + .22, 6.6], [R + .22, 6.95], [5.35, 6.95]], dark, { sides: 40, smooth: false });
  lathe(b, px, pz, dome(5.35, 4.9, 6.95, 9), '#e2e4e1', { sides: 40 });
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 2 * PI; tube(b, Array.from({ length: 7 }, (_, k) => { const t = k / 6 * 1.42; return [px + cos(a) * 5.35 * cos(t), 6.95 + 4.9 * sin(t), pz + sin(a) * 5.35 * cos(t)]; }), .025, '#b9bdbb', { sides: 3 }); }
  for (const t of [.42, .85]) lathe(b, px, pz, [[5.36 * cos(t), 6.95 + 4.91 * sin(t)], [5.36 * cos(t + .012), 6.95 + 4.91 * sin(t + .012)]], '#b9bdbb', { sides: 40 });
  // Windows: a two-storey glass front towards the deck, punched ones at the back and sides.
  windows(b, [X, 2], [1.6, 2], { y0: f1 + .05, floors: 2, fh: 3.65, bay: 1.4, style: 'curtain', glass, frame: '#8d979b', fin: .1, finDepth: .14, lit: .5, margin: .5 });
  windows(b, [X, -Z], [X, 2], { y0: f1, floors: 2, fh: 3.7, bay: 2.8, sill: 1, head: .9, gap: .9, margin: .9, glass, lit: .35 });
  windows(b, [X, -Z], [X, 2], { y0: .35, floors: 1, fh: 4, bay: 2.8, sill: 1.1, head: 1, gap: .9, margin: .9, glass, lit: .35 });
  windows(b, [-X, -Z], [-1.2, -Z], { y0: .35, floors: 2, fh: 4, bay: 2.6, sill: 1.1, head: 1.1, gap: 1.1, glass, lit: .3 });
  windows(b, [-1.2, -Z], [X, -Z], { y0: .35, floors: 3, fh: 3.8, bay: 2.8, sill: 1.1, head: .9, gap: 1.1, glass, lit: .3 });
  windows(b, [-X, -1.6], [-X, -Z], { y0: f1, floors: 1, fh: 3.7, bay: 2.6, sill: 1, head: .9, gap: .9, glass, lit: .3 });
  // Entrance under a canopy on the right of the drum.
  const e = wallFrame([X, Z], [1.6, Z]); doors(b, e, 3.1, 7.5, .4, 2.9);
  windows(b, [X, Z], [7.4, Z], { y0: .35, floors: 1, fh: 4, bay: 1.4, style: 'ribbon', sill: .8, head: 1.1, margin: .4, glass, lit: .9 });
  box(b, 1.7, 7.8, 3.45, 3.8, Z, Z + 2.6, white); box(b, 2, 7.5, 3.4, 3.45, Z + .3, Z + 2.3, '#e2d9c0', { bucket: LIT }); for (const x of [2, 7.5]) lathe(b, x, Z + 2.3, [[.11, -6], [.11, 3.45]], '#7c868a', { sides: 8 });
  box(b, 1.4, 8.1, -7, .38, Z + .3, Z + 3, '#a8a39a'); stairs(b, 1.4, 8.1, Z + 3, -1.3, .38, '#a8a39a');
  letters(b, '칠갑산천문대', { x: 5.55, y: 3.98, z: Z + 2.62, h: .85, hex: '#35424c', depth: .1 });
  letters(b, '스타파크', { x: 5.4, y: f3 - .62, z: 2.05, h: 1.05, hex: '#35424c', depth: .1 });
  // Decks. A stair climbs from floor two to three along the right side.
  railing(b, [[1.9, Z - .1], [X - .1, Z - .1], [X - .1, 2.1]], f1 + .03);
  railing(b, [[-1.3, -1.7], [-X + .1, -1.7], [-X + .1, -Z + .1], [-1.3, -Z + .1]], f2);
  for (const [x, z] of [[4.2, 5.6], [7.4, 5.2]]) { // small telescopes on piers for the open-air sessions
    lathe(b, x, z, [[.2, f1], [.16, f1 + 1.1]], dark, { sides: 8 }); tube(b, [[x - .45, f1 + 1.05, z - .15], [x + .55, f1 + 1.75, z + .2]], .13, '#e6e8e6', { sides: 8 }); }
  // Main telescope dome above floor three, the smaller one on the lower roof.
  telescopeDome(b, 5.1, -4.4, 3.7, f3, f3 + 2.1, 1.15, { drum: white });
  telescopeDome(b, -5.9, -5.7, 2.6, f2, f2 + 1.3, 1.9, { drum: white });
  box(b, 7.6, 9.6, f3, f3 + 1.3, -.4, 1.5, '#8d9497');
  // Forecourt lamps.
  for (const x of [-9, 11.5]) { tube(b, [[x, -5, 13.8], [x, 3.6, 13.8]], .06, dark, { sides: 6 }); lathe(b, x, 13.8, [[.17, 3.4], [.17, 3.85], [.01, 3.95]], '#e6dfc9', { sides: 8, bucket: LIT }); }
  await finishSite(b, { id: 'astro-cheongyang-chilgapsan', clear: 18, name: '청양 칠갑산천문대', en: 'Chilgapsan Observatory, Cheongyang', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', lat: 36.433776, lon: 126.889873, ry: -.1718, town: false, yOff: .5,
    footprint: rect(-10.8, 10.8, -10.4, 15), coll: [[-X, X, -Z, Z, f1], [-1.2, X, -Z, 2, f3], [-X, -1.2, -Z, -1.6, f2], { pts: ellipse(px, pz, R, R, 12), h: 9 }],
    notes: 'Three floors with 1,006 m2 on a 1,990 m2 plot: planetarium, audiovisual room and exhibition hall on the first floor, open-air observing deck on the second, main and auxiliary observing rooms and another deck on the third (https://ontrip.kr/en/travel-guides/details/1766781). Planetarium screen 10 m across, 304 mm refractor in the main room, hemispherical sliding dome over the auxiliary room (https://www.ktriptips.com/kor/tourspot/778975). Position from the published coordinates 36.43374, 126.88987 (https://info.koreacharts.com/tour/778975/contents.html), extent and heading from the mapped outline of 390 m2 there. No picture of the outside could be consulted: the arrangement of the parts on the plan, heights, materials, colours, windows, entrance side, dome sizes and lettering are estimates. No imagery or logos.' });
};

// Chungju Goguryeo Astronomy Museum: a long two storey block, planetarium and exhibition below, telescope dome above.
sites['astro-chungju-goguryeo'] = async () => {
  const b = builder(72), stone = '#b9ad98', jo = '#9e937f', dark = '#5a5047', deck = '#9c8468', glass = '#3e525c', white = '#d8d6ce';
  const X = 15, Z = 6.5, f1 = 4.6, f2 = 8.4;
  prism(b, rect(-X - .3, X + .3, -Z - .3, Z + .3), -9, .4, '#8b857b');
  box(b, -X, X, .4, f1, -Z, Z, stone, { roofHex: deck }); joints(b, [-X, X, -Z, Z], .4, f1, .7, 1.5, jo);
  prism(b, rect(-X - .15, X + .15, -Z - .15, Z + .15), f1 - .25, f1 + .04, white, { bottom: true, roofHex: deck });
  // Upper floor over the middle and the right end, open deck round it.
  const U = [-4.4, X, -Z, 3]; box(b, U[0], U[1], f1, f2, U[2], U[3], white, { roofHex: '#a5a49d' }); joints(b, U, f1, f2, 1.25, 2.4, '#b4b1a7');
  parapet(b, rect(...U), f2, .6, white, { copeHex: dark });
  windows(b, [-4.4, -Z], [X, -Z], { y0: .4, floors: 2, fh: 4.1, bay: 3, sill: 1.1, head: 1.2, gap: 1.2, glass, lit: .3, sillHex: white });
  windows(b, [5, 3], [-4.4, 3], { y0: f1, floors: 1, fh: 3.7, bay: 1.55, style: 'curtain', glass, frame: '#83898a', fin: .1, finDepth: .14, lit: .5, margin: .4 });
  windows(b, [X, -Z], [X, Z], { y0: .4, floors: 1, fh: 4.1, bay: 3, sill: 1.1, head: 1.2, gap: 1.2, glass, lit: .3, sillHex: white });
  windows(b, [X, Z], [5.6, Z], { y0: .4, floors: 1, fh: 4.1, bay: 2.9, sill: .8, head: 1, gap: 1, glass, lit: .4, sillHex: white });
  // Planetarium at the left end: the half sphere rises from the deck.
  const px = -9.6; lathe(b, px, 0, [[5, f1], [5, f1 + .7], [4.8, f1 + .7]], dark, { sides: 40, smooth: false }); lathe(b, px, 0, dome(4.8, 4.1, f1 + .7, 9), '#dfe0db', { sides: 40 });
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 2 * PI; tube(b, Array.from({ length: 7 }, (_, k) => { const t = k / 6 * 1.42; return [px + cos(a) * 4.8 * cos(t), f1 + .7 + 4.1 * sin(t), sin(a) * 4.8 * cos(t)]; }), .025, '#b5b7b1', { sides: 3 }); }
  // Main telescope dome over the right end, and an auxiliary room whose roof rolls away on rails.
  telescopeDome(b, 10.4, -1.8, 3.8, f2, f2 + 1.7, 1.2, { drum: white, skin: '#ccd2d5' });
  box(b, -3.6, 3.4, f2, f2 + 1.5, -5.6, .6, white, { roofHex: '#8d9497' }); joints(b, [-3.6, 3.4, -5.6, .6], f2 + .05, f2 + 1.5, .7, 1.7, '#b4b1a7');
  { const y = f2 + 1.5, zs = [-6, 1], m = -2.5; for (const s of [0, 1]) { const z = zs[s]; const q = [[-4, y, z], [3.8, y, z], [3.8, y + .85, m], [-4, y + .85, m]]; b.pushQuad(0, ...(s ? q : q.reverse()), '#7f8a90'); for (let i = 1; i < 10; i++) tube(b, [[-4 + i * .78, y + .03, z], [-4 + i * .78, y + .88, m]], .035, '#98a2a7', { sides: 3 }); }
    for (const x of [-4, 3.8]) b.pushTri(0, ...(x > 0 ? [[x, y, 1], [x, y, -6], [x, y + .85, m]] : [[x, y, -6], [x, y, 1], [x, y + .85, m]]), '#98a2a7'); flat(b, rect(-4, 3.8, -6, 1), y, '#8d9497', { up: false });
    for (const z of [-5.7, .7]) tube(b, [[-4, y - .06, z], [6.4, y - .06, z]], .07, '#6d767a', { sides: 4 }); for (const z of [-5.7, .7]) tube(b, [[6.3, f2, z], [6.3, y, z]], .07, '#6d767a', { sides: 4 }); }
  // Entrance bay of dark stone with a canopy, steps and the name.
  const e = wallFrame([4.6, Z], [-4.6, Z]); box(b, -4.6, 4.6, -9, 5.9, Z - .3, Z + .5, '#6b6157', { top: true }); const ef = wallFrame([4.6, Z + .5], [-4.6, Z + .5]); doors(b, ef, 1.6, e.L - 1.6, .45, 2.9);
  box(b, -4, 4, 3.55, 3.85, Z + .5, Z + 3, dark); box(b, -3.6, 3.6, 3.5, 3.55, Z + .8, Z + 2.7, '#e2d9c0', { bucket: LIT }); for (const x of [-3.7, 3.7]) lathe(b, x, Z + 2.7, [[.12, -8], [.12, 3.55]], dark, { sides: 8 });
  letters(b, '고구려천문과학관', { x: 0, y: 4.55, z: Z + .52, h: .88, hex: '#e9e3d3', depth: .1 });
  box(b, -4.4, 4.4, -9, .42, Z + .4, Z + 3.3, '#a39d92'); stairs(b, -4.4, 4.4, Z + 3.3, -1.2, .42, '#a39d92');
  windows(b, [-4.6, Z], [-X, Z], { y0: .4, floors: 1, fh: 4.1, bay: 3.4, sill: 1.1, head: 1.2, gap: 1.5, glass, lit: .4, sillHex: white });
  railing(b, [[5, Z - .1], [X - .1, Z - .1], [X - .1, 3.1]], f1 + .04); railing(b, [[-4.8, Z - .1], [-X + .1, Z - .1], [-X + .1, -Z + .1], [-4.5, -Z + .1]], f1 + .04);
  for (const x of [-7.5, 8]) { tube(b, [[x, -8, 10.6], [x, 3.6, 10.6]], .06, dark, { sides: 6 }); lathe(b, x, 10.6, [[.17, 3.4], [.17, 3.85], [.01, 3.95]], '#e6dfc9', { sides: 8, bucket: LIT }); }
  await finishSite(b, { id: 'astro-chungju-goguryeo', clear: 18, name: '충주 고구려천문과학관', en: 'Chungju Goguryeo Astronomy Museum', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 37.040306, lon: 127.848417, ry: 1.8776, town: false,
    footprint: rect(-15.6, 15.6, -7.1, 12), coll: [[-X, X, -Z, Z, f1], [...U, f2], [-4.6, 4.6, Z - .3, Z + .5, 5.9], { pts: ellipse(px, 0, 4.8, 4.8, 12), h: 8 }],
    notes: 'Opened in 2008, two floors: exhibition hall, audiovisual room and planetarium below, main observing room with a 600 mm telescope under a dome that opens sideways and an auxiliary observing room above (https://www.ktriptips.com/kor/culture/1689699 and https://info.koreacharts.com/tour/1689699/contents.html). Position from the published coordinates 37.04027, 127.84839, extent and heading from the mapped outline of 390 m2 there. No picture of the outside could be consulted: which long side is the front, the arrangement of the parts, the rolling roof of the auxiliary room, heights, materials, colours, windows, dome sizes and lettering are estimates. No imagery or logos.' });
};

// Gosu Cave visitor building: a large brown block against the hillside. Tickets and glass doors below, two museum floors above,
// stone stairs at the far right that climb to the cave.
sites['cave-danyang-gosu'] = async () => {
  const b = builder(73), brown = '#7b5f4a', pale = '#8d7059', jo = '#5f4838', dark = '#403831', stone = '#a59c8d', glass = '#3a4a51';
  const F = -1.2, f1 = 3.4, f2 = 8.4, top = 13.4, Y = 9.2; // Y: landing where the two flights meet
  const A = [-12.8, 5.3, -18.8, 0], B = [5.3, 15.7, -18.8, -2.1], C = [15.7, 18, -15.8, -7.6];
  for (const [r, h] of [[A, top], [B, top], [C, top + .9]]) box(b, r[0], r[1], -9, h, r[2], r[3], brown, { roofHex: '#8b867d' });
  parapet(b, [[-12.8, -18.8], [15.7, -18.8], [15.7, -2.1], [5.3, -2.1], [5.3, 0], [-12.8, 0]], top, .9, brown, { copeHex: dark });
  joints(b, A, F, top, .98, 1.8, jo, [0, 1]); joints(b, [5.3, 15.7, -18.8, -2.1], f1, top, .98, 1.8, jo, [0, 3]);
  // A few panels in a lighter tone keep the long walls from reading as one sheet.
  for (const [f, L] of [[wallFrame([5.3, 0], [-12.8, 0]), 18.1], [wallFrame([-12.8, 0], [-12.8, -18.8]), 18.8], [wallFrame([15.7, -2.1], [5.3, -2.1]), 10.4]]) {
    const n = round(L / 1.8), w = L / n; for (let k = 0; k < 12; k++) for (let i = 0; i < n; i++) if (b.rng() < .2 && F + (k + 1) * .98 < top) pane(b, f, i * w + .02, (i + 1) * w - .02, F + k * .98 + .02, F + (k + 1) * .98 - .02, .012, pale); }
  // Ground floor: ticket windows on the left, glass doors beside them, a deep dark canopy.
  const g = wallFrame([5.3, 0], [-12.8, 0]);
  doors(b, g, 6.4, 11, F, 3);
  rib(b, g, 11.8, 17.4, F, F + 1, 0, .3, stone); rib(b, g, 11.6, 17.6, F + 1, F + 1.12, 0, .55, dark);
  pane(b, g, 11.8, 17.4, F + 1.12, F + 2.7, .06, '#d8cba6', LIT); for (let k = 0; k <= 4; k++) rib(b, g, 11.8 + k * 1.4 - .05, 11.8 + k * 1.4 + .05, F + 1.12, F + 2.7, 0, .12, dark);
  box(b, -12.8, -.6, f1 - .75, f1 - .3, 0, 2.6, dark); box(b, -12.2, -1.2, f1 - .8, f1 - .75, .5, 2.2, '#e2d6b6', { bucket: LIT });
  for (const x of [-12.4, -6.7, -1]) lathe(b, x, 2.3, [[.13, -7], [.13, f1 - .75]], dark, { sides: 8 });
  // Museum floors: one long window in a frame that stands out, narrow slots on the side towards the valley.
  rib(b, g, 6.4, 16.8, f1 + .55, f1 + .75, 0, .5, dark); rib(b, g, 6.4, 16.8, f1 + 3.2, f1 + 3.4, 0, .5, dark); for (const u of [6.4, 16.6]) rib(b, g, u, u + .2, f1 + .55, f1 + 3.4, 0, .5, dark);
  pane(b, g, 6.6, 16.6, f1 + .75, f1 + 3.2, .05, glass, GLASS); for (let u = 8.05; u < 16; u += 1.43) pane(b, g, u - .035, u + .035, f1 + .75, f1 + 3.2, .08, dark);
  const s = wallFrame([-12.8, 0], [-12.8, -18.8]);
  for (const y of [f1, f2]) for (let u = 2.6; u < (y === f1 ? 9 : 17); u += 3.6) { pane(b, s, u, u + .8, y + .7, y + 3, .05, glass, b.rng() < .4 ? LIT : GLASS); rib(b, s, u - .1, u, y + .6, y + 3.1, 0, .16, dark); rib(b, s, u + .8, u + .9, y + .6, y + 3.1, 0, .16, dark); }
  { const r = wallFrame([15.7, -2.1], [5.3, -2.1]); for (let k = 0; k < 3; k++) { const u = 2 + k * 2.9; pane(b, r, u, u + 1, f2 + 1.5, f2 + 3.5, .05, glass, k === 1 ? LIT : GLASS); rib(b, r, u - .1, u + 1.1, f2 + 1.38, f2 + 1.5, 0, .16, dark); } }
  letters(b, '고수동굴', { x: -6.2, y: f2 + 1.3, z: .02, h: 2.05, hex: '#efe8d8', depth: .22 });
  // Terrace and steps down to the lane.
  box(b, -13.4, 0, -9, F, 0, 4.4, stone); stairs(b, -11.4, -1.4, 4.4, F - 3.2, F, stone);
  // Stairs that climb to the right. Solid flights with stone sides and a rail, z0 to z1 wide.
  const flight = (x0, x1, y0, y1, z0, z1, deep) => {
    const n = round((y1 - y0) / .17), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const x = x0 + dx * i, y = y0 + dy * (i + 1); b.pushQuad(0, [x, y - dy, z0], [x, y - dy, z1], [x, y, z1], [x, y, z0], '#8f8677'); b.pushQuad(0, [x, y, z1], [x + dx, y, z1], [x + dx, y, z0], [x, y, z0], stone); }
    for (const [z, k] of [[z1, 1], [z0, -1]]) for (const d of [0, .3]) { const Z = z + k * d, q = [[x0, y0 - deep, Z], [x1, y1 - deep, Z], [x1, y1 + 1, Z], [x0, y0 + 1, Z]]; b.pushQuad(0, ...((k > 0) === (d > 0) ? q : q.reverse()), d ? '#857a6a' : '#978c7b'); }
    for (const [z, k] of [[z1, 1], [z0, -1]]) { const q = [[x0, y0 + 1, z + k * .3], [x1, y1 + 1, z + k * .3], [x1, y1 + 1, z], [x0, y0 + 1, z]]; b.pushQuad(0, ...(k > 0 ? q : q.reverse()), '#b4ab9b'); const e = [[x0, y0 - deep, z], [x0, y0 - deep, z + k * .3], [x0, y0 + 1, z + k * .3], [x0, y0 + 1, z]]; b.pushQuad(0, ...(k > 0 ? e : e.reverse()), '#978c7b');
      tube(b, [[x0, y0 + 1.35, z + k * .15], [x1, y1 + 1.35, z + k * .15]], .04, '#5b5f60', { sides: 5 }); const m = round((x1 - x0) / 2); for (let i = 0; i <= m; i++) { const t = i / m, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; tube(b, [[x, y + 1, z + k * .15], [x, y + 1.35, z + k * .15]], .03, '#5b5f60', { sides: 4 }); } }
  };
  flight(0, 15.7, F, Y, .3, 2.5, 7);
  // Landing beside the way out of the museum, then the long flight up the slope to the cave.
  box(b, 15.7, 18, -9, Y, -7.6, 2.8, '#857a6a', { roofHex: stone }); box(b, 15.7, 18, Y, Y + 1, 2.5, 2.8, '#978c7b'); box(b, 17.7, 18, Y, Y + 1, -2.2, 2.5, '#978c7b');
  { const d = wallFrame([18, -7.6], [15.7, -7.6]); pane(b, d, .45, 1.85, Y, Y + 2.3, .05, '#d8cba6', LIT); rib(b, d, .3, 2, Y + 2.3, Y + 2.45, 0, .5, dark); }
  const y1 = 22; flight(18, 39.6, Y, y1, -7.1, -2.5, 9);
  // Light roof over the long flight on steel posts.
  const roof = x => Y + (y1 - Y) * (x - 18) / 21.6 + 3.3;
  for (const [y, k] of [[.14, 1], [0, 0]]) { const q = [[17.6, roof(17.6) + y, -2], [40, roof(40) + y, -2], [40, roof(40) + y, -7.6], [17.6, roof(17.6) + y, -7.6]]; b.pushQuad(0, ...(k ? q : q.reverse()), k ? '#6a5a4d' : '#a08c78'); }
  for (const z of [-2, -7.6]) { const q = [[17.6, roof(17.6) - .06, z], [40, roof(40) - .06, z], [40, roof(40) + .2, z], [17.6, roof(17.6) + .2, z]]; b.pushQuad(0, ...(z > -3 ? q : q.reverse()), dark); }
  b.pushQuad(0, [17.6, roof(17.6) - .06, -7.6], [17.6, roof(17.6) - .06, -2], [17.6, roof(17.6) + .2, -2], [17.6, roof(17.6) + .2, -7.6], dark);
  for (let i = 0; i <= 6; i++) { const x = 18.3 + i * 3.5; for (const z of [-2.35, -7.25]) tube(b, [[x, roof(x) - 2.4, z], [x, roof(x), z]], .07, dark, { sides: 6 }); }
  // Cave mouth: a stone portal at the head of the stairs, set in the slope.
  box(b, 39.6, 42.4, 6, 26.4, -8.2, -1.4, stone, { roofHex: '#7f8566' }); joints(b, [39.6, 42.4, -8.2, -1.4], 16, 26.4, .8, 1.4, '#8c8374', [0, 1]);
  { const w = wallFrame([39.6, -1.4], [39.6, -8.2]); pane(b, w, 1.8, 5, y1, y1 + 2.7, .04, '#23211f'); for (const u of [1.5, 5]) rib(b, w, u, u + .3, y1, y1 + 3, 0, .25, '#8a8070'); rib(b, w, 1.5, 5.3, y1 + 2.7, y1 + 3, 0, .25, '#8a8070'); }
  await finishSite(b, { id: 'cave-danyang-gosu', name: '단양 고수동굴', en: 'Gosu Cave, Danyang', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat: 36.988424, lon: 128.381655, ry: 1.5211, town: false,
    footprint: [[-13.6, -19.3], [16.2, -19.3], [16.2, -16.3], [18.6, -16.3], [18.6, -8.6], [43, -8.6], [43, -1], [18.7, -1], [18.7, 3.2], [5.6, 3.2], [5.6, 9], [-13.6, 9]],
    coll: [[...A, top], [...B, top], [...C, top], [4, 10, 0, 2.8, 2.5], [10, 15.7, 0, 2.8, 6.5], [15.7, 18, -7.6, 2.8, Y], [18, 25, -7.4, -2.2, 11], [25, 32, -7.4, -2.2, 15], [32, 39.6, -7.4, -2.2, 19], [39.6, 42.4, -8.2, -1.4, 26]],
    notes: 'Visitor building below the cave. A visitor account describes a large brown building at the head of a lane of shops, a ticket office with glass doors beside it, a digital museum on two floors, and stone stairs to the cave at its far right that museum visitors join half way up (https://www.jeffersodyssey.com/danyang-south-korea-gosu-cave-the-underground-palace/). Two published positions, 36.98840, 128.38151 (https://info.koreacharts.com/tour/en/264275/contents.html) and 36.98852, 128.38162 (https://mom-mom.net/en/travel/places/67c813a4d9230c3ea87e9f6a), fall on the mapped 673 m2 building, whose outline gives extent, heading and the narrow wing up the slope. No picture of the outside could be consulted: reading the narrow wing as the covered flight of stairs, the stone portal at its head, storey heights, windows, facing, canopies, shade of brown and lettering are estimates. No imagery or logos.' });
};

for (const id of only.length ? only : Object.keys(sites)) await sites[id]();
