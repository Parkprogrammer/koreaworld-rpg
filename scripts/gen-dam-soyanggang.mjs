// Soyanggang Dam: rock-fill crest, downstream shell, gated spillway with its chute, and the octagonal pavilion.
// +X runs along the crest from the right abutment to the left, +Z looks downstream. y 0 is the mapped ground at mid crest.
// 530 m of crest and a crest at EL 203 are published. The slopes follow the mapped terrain; gates, chute and pavilion are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { latLonToXZ, sampleDemPoints } from './lib/heritage-park-kit.mjs';

const K = createKit({ seed: 1973, emissive: [.82, .72, .5], rough: .86, metal: .02 });
const RY = -1.1406, EL0 = 193.4, D = 203 - EL0, [X0, Z0] = latLonToXZ(37.945569, 127.81478);
const c = Math.cos(RY), s = Math.sin(RY), ground = pts => sampleDemPoints(pts.map(([x, z]) => [X0 + x * c + z * s, Z0 - x * s + z * c])).map(h => h - EL0);
const ROCK = ['#7b7a73', '#807d76', '#86837a', '#777670', '#7b7c71'], CON = '#b9b5aa', CON_D = '#8f8b82', STEEL = '#4d6f86', RAIL = '#c9cdcc', ROAD = '#65676a', PAVE = '#a89f92';
// The file sits LIFT higher than the ground (contribution files keep their base near 0); yOff brings it back down.
const LIFT = 88;
K.in(0, LIFT, 0, 0, () => {
const pick = a => a[Math.floor(K.rng() * a.length)];
const blend = (a, e, t) => '#' + [1, 3, 5].map(n => Math.round(lerp(parseInt(a.slice(n, n + 2), 16), parseInt(e.slice(n, n + 2), 16), t)).toString(16).padStart(2, '0')).join('');
const XR = 262, SW0 = -230, SW1 = -172, DZ = 6, face = z => D - .6 - (z - DZ) / 2.02;

// spillway chute: centre line and half width, floor kept above the mapped gully
const LINE = [[12, -201, 28], [45, -198, 27], [85, -190, 25], [125, -180, 23], [160, -165, 21], [195, -141, 20], [228, -113, 19], [256, -88, 18]];
const lineAt = z => { let i = 1; while (i < LINE.length - 1 && LINE[i][0] < z) i++; const [a, p] = [LINE[i - 1], LINE[i]], t = Math.min(1, Math.max(0, (z - a[0]) / (p[0] - a[0]))); return [lerp(a[1], p[1], t), lerp(a[2], p[2], t)]; };

// downstream shell in courses of placed rock, with three berms
{
  const NZ = 23, NX = 34, zs = Array.from({ length: NZ + 1 }, (_, j) => DZ + 218 * j / NZ), pts = [], P = [];
  for (const z of zs) { const [cx, w] = lineAt(Math.max(12, z)), a = cx + w + 1.6; for (let i = 0; i <= NX; i++) pts.push([lerp(a, XR + 4, i / NX), z]); }
  const g = ground(pts);
  // ride just above the mapped ground, and sink under it at the abutments and along the toe
  pts.forEach(([x, z], n) => {
    const i = n % (NX + 1), j = Math.floor(n / (NX + 1)), y = face(z), h = g[n], over = h - y, edge = j === NZ || (j > 1 && (i === 0 || i === NX));
    const v = edge ? h - 2.5 : over < 3.5 ? Math.max(y, h + 1.3) + (j ? (K.rng() - .5) * .6 : 0) : lerp(h + 1.3, h - 2.5, Math.min(1, (over - 3.5) / 2.5));
    P.push([x, j ? v : y, z, over]);
  });
  K.jitter = .06;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const q = [P[(j + 1) * (NX + 1) + i], P[(j + 1) * (NX + 1) + i + 1], P[j * (NX + 1) + i + 1], P[j * (NX + 1) + i]];
    if (q.every(p => p[3] > 6.2)) continue;
    const berm = j % 6 === 5, m = q.map(p => p.slice(0, 3)), low = j / NZ;
    const grow = Math.min(1, Math.max(0, low * 1.1 - .25 + .28 * Math.sin(i * .55 + j * .3) + .2 * Math.sin(i * .21 - j * .8) + (K.rng() - .5) * .16)), hex = berm ? '#8f8b81' : blend('#807d75', '#6c7459', grow);
    K.t(m[0], m[1], m[2], hex); K.t(m[0], m[2], m[3], hex);
  }
  // the service track climbing across the face
  const T = [[20, 206], [90, 172], [160, 146], [215, 118], [150, 92], [30, 66], [-40, 42], [60, 13]], n = 12;
  const surf = (x, z) => { const v = Math.min(NZ - 1e-6, (z - DZ) / 218 * NZ), j = Math.floor(v), at = r => { const o = r * (NX + 1), u = Math.min(NX - 1e-6, Math.max(0, (x - P[o][0]) / (P[o + NX][0] - P[o][0]) * NX)), i = Math.floor(u); return Math.max(P[o + i][1], P[o + i + 1][1]); }; return Math.max(at(j), at(j + 1)); };
  K.jitter = .05;
  for (let i = 1; i < T.length; i++) for (let k = 0; k < n; k++) {
    const p = t => { const x = lerp(T[i - 1][0], T[i][0], t), z = lerp(T[i - 1][1], T[i][1], t); return [x, z]; }, a = p(k / n), e = p((k + 1) / n), y = q => (surf(q[0], q[1] - 2) + surf(q[0], q[1] + 2)) / 2 + .5;
    K.q([a[0], y(a) - 1.4, a[1] + 2.6], [e[0], y(e) - 1.4, e[1] + 2.6], [e[0], y(e), e[1] + 2.4], [a[0], y(a), a[1] + 2.4], '#7d7a71');
    K.q([a[0], y(a), a[1] + 2.4], [e[0], y(e), e[1] + 2.4], [e[0], y(e), e[1] - 2], [a[0], y(a), a[1] - 2], '#a9a294');
  }
}
// upstream riprap down to below the water
K.jitter = .06;
for (let j = 0; j < 7; j++) for (let i = 0; i < 40; i++) {
  const p = (u, v) => { const z = -DZ - v * 7.2; return [lerp(SW1 + 1, XR, u), D - .6 - v * 3.35 + Math.sin(u * 311 + v * 7) * .28, z]; };
  K.q(p(i / 40, j), p((i + 1) / 40, j), p((i + 1) / 40, j + 1), p(i / 40, j + 1), ROCK[(i * 3 + j * 2) % 5], j > 3 ? .72 : 1.02);
}
// loose placed blocks along both shoulders
const stone = (x, y, z, r, hex) => {
  const a = K.rng() * 6, p = Array.from({ length: 5 }, (_, i) => { const t = a + i * 1.257, w = r * (.75 + K.rng() * .5); return [x + Math.cos(t) * w, y - r * .35, z + Math.sin(t) * w]; }), top = [x + (K.rng() - .5) * r * .5, y + r * (.35 + K.rng() * .35), z + (K.rng() - .5) * r * .5];
  for (let i = 0; i < 5; i++) K.t(p[(i + 1) % 5], p[i], top, hex);
};
for (let i = 0; i < 210; i++) { const x = lerp(SW1 + 4, XR - 6, K.rng()), v = K.rng() ** 1.7, up = i % 3 === 0; const z = up ? -DZ - 1 - v * 16 : DZ + 1 + v * 46; stone(x, up ? D - .6 - (-DZ - z) * .465 : face(z), z, .6 + K.rng() * 1.05, pick(ROCK)); }

// crest road, footway on the lake side, parapets, rails and lamps
K.jitter = .05;
const N = 27, XP = 230;
for (let i = 0; i < N; i++) {
  const a = lerp(SW0 - 3, XP, i / N), e = lerp(SW0 - 3, XP, (i + 1) / N);
  K.box(a, e, D - .1, D, -2.4, DZ - .4, ROAD, 't'); K.box(a, e, D - .1, D + .16, -DZ + .4, -2.4, PAVE, 'st');
  for (const z of [-DZ, DZ]) { K.box(a, e, D - 1.1, D + .55, z - .22, z + .22, CON, 'nst'); K.box(a, e, D + .55, D + .63, z - .3, z + .3, '#cbc7bd', 'nst'); }
}
for (let i = 0; i < 40; i++) { const x = lerp(SW0, XP, (i + .3) / 40); K.box(x, x + 4.6, D, D + .012, 1.55, 1.7, '#d8d5c8', 't'); }
for (const z of [-DZ, DZ]) {
  const n = 76; for (let i = 0; i <= n; i++) { const x = lerp(SW0 - 2.6, XP - .2, i / n); K.box(x - .06, x + .06, D + .63, D + 1.28, z - .06, z + .06, RAIL, 'ns'); }
  for (const y of [.92, 1.28]) K.box(SW0 - 2.6, XP, D + y - .04, D + y + .04, z - .05, z + .05, RAIL, 'nst');
}
for (let i = 0; i < 16; i++) {
  const x = lerp(SW0 + 8, XP - 6, i / 15), z = DZ - .75; K.cyl(x, z, D, D + 6.6, .11, .07, 6, '#8e9698', { cap: false }); K.box(x - .22, x + .22, D, D + .5, z - .22, z + .22, CON_D, 'nsewt');
  K.beam([x, D + 6.55, z], [x, D + 6.8, z - 2.1], .09, .09, '#8e9698'); K.box(x - .16, x + .16, D + 6.76, D + 6.9, z - 2.7, z - 1.9, '#8e9698', 'nsewt'); K.glow([x - .13, D + 6.75, z - 2.65], [x + .13, D + 6.75, z - 2.65], [x + .13, D + 6.75, z - 1.95], [x - .13, D + 6.75, z - 1.95], '#fff0cc');
}
// instrument huts and benches along the walk
for (const x of [-120, 20, 150]) { K.box(x - 1.4, x + 1.4, D, D + 2.5, -DZ + .5, -DZ + 2.6, '#d3cfc3', 'nsew'); K.box(x - 1.7, x + 1.7, D + 2.5, D + 2.72, -DZ + .3, -DZ + 2.9, '#6b7478', 'nsewtb'); K.box(x - .45, x + .45, D + .16, D + 2.2, -DZ + 2.6, -DZ + 2.64, '#566a74', 's'); for (let i = 0; i < 3; i++) K.box(x + 6 + i * 9, x + 7.8 + i * 9, D + .56, D + .64, -DZ + 1, -DZ + 1.5, '#8a6547', 'nsewtb'); for (let i = 0; i < 3; i++) for (const e of [.15, 1.5]) K.box(x + 6 + i * 9 + e, x + 6.15 + i * 9 + e, D + .16, D + .56, -DZ + 1.05, -DZ + 1.45, '#5d6163', 'ew'); }

// gated crest: six piers, five radial gates, service bridge and hoist houses
const bay = (SW1 - SW0) / 5, SILL = .9;
for (let i = 0; i <= 5; i++) {
  const x = SW0 + i * bay, w = i % 5 ? 1.05 : 1.5;
  K.prism([[x - w, 17], [x + w, 17], [x + w, -11.5], [x + w * .5, -13.6], [x - w * .5, -13.6], [x - w, -11.5]].reverse(), -14, D - 1.1, CON, { top: CON });
  K.box(x - w - .05, x + w + .05, D - 2, D - 1.7, 6.4, 17.1, CON_D, 'sew'); K.box(x - w, x + w, D - 1.1, D + 3.1, 8, 13.5, CON, 'nsewt'); K.box(x - w - .4, x + w + .4, D + 3.1, D + 3.4, 7.5, 14, '#6b7478', 'nsewtb');
  K.box(x - .4, x + .4, D + .2, D + 2.2, 13.5, 13.54, STEEL, 's');
}
for (let i = 0; i < 5; i++) {
  const a = SW0 + i * bay + 1.05, e = a + bay - 2.1, R = 9.5, py = SILL + 4.6, pz = 11, arc = t => { const f = lerp(-2.62, -3.55, t); return [Math.sin(f) * -R + py - 4.7, pz + Math.cos(f) * R]; };
  for (let k = 0; k < 6; k++) { const [y0, z0] = arc(k / 6), [y1, z1] = arc((k + 1) / 6); K.q([a, y0, z0], [e, y0, z0], [e, y1, z1], [a, y1, z1], STEEL, 1.05); K.box(a, e, y0 - .14, y0 + .14, z0, z0 + .55, STEEL, 'stb', .8); }
  for (let k = 0; k < 5; k++) { const x = lerp(a + .4, e - .4, k / 4); for (let m = 0; m < 6; m++) { const [y0, z0] = arc(m / 6), [y1, z1] = arc((m + 1) / 6); K.beam([x, y0, z0 + .2], [x, y1, z1 + .2], .16, .4, STEEL, .85); } }
  for (const x of [a + 1.1, e - 1.1]) for (const t of [.22, .75]) { const [y, z] = arc(t); K.beam([x, y, z + .3], [x + (x < (a + e) / 2 ? -.7 : .7), py - 1, pz + 1], .34, .4, STEEL, .9); }
  // ogee, bridge girders
  const og = [[SILL - 1.6, -12], [SILL, -3], [SILL - .3, 3], [SILL - 1.5, 9], [SILL - 3.4, 16]]; for (let k = 1; k < og.length; k++) K.q([a, og[k][0], og[k][1]], [e, og[k][0], og[k][1]], [e, og[k - 1][0], og[k - 1][1]], [a, og[k - 1][0], og[k - 1][1]], '#a7a398', 1 - k * .05);
  for (const z of [-5.4, -1.8, 1.8, 5.4]) K.box(a - .1, e + .1, D - 1.1, D - .1, z - .25, z + .25, CON_D, 'nsb'); K.box(a, e, D - .12, D - .1, -DZ, DZ, CON_D, 'b');
  K.box(a, e, D - .4, D - .1, 9.4, 12.2, '#8d9899', 'nsewtb'); for (const z of [9.4, 12.2]) K.box(a, e, D + .85, D + .92, z - .03, z + .03, RAIL, 'nst'); K.box((a + e) / 2 - 1.1, (a + e) / 2 + 1.1, D - .1, D + .9, 9.9, 11.7, '#7f8b8f', 'nsewt'); for (const x of [a + 1.2, e - 1.2]) K.cyl(x, 10.8, D - .1, D + .5, .45, .45, 8, '#6a7478');
  K.glow([(a + e) / 2 - .5, D - .42, 11.6], [(a + e) / 2 + .5, D - .42, 11.6], [(a + e) / 2 + .5, D - .42, 12], [(a + e) / 2 - .5, D - .42, 12], '#ffeab8');
}
// approach walls to the reservoir and the right abutment block
for (const [x, w] of [[SW0 - 1.5, -2.4], [SW1 + 1.5, 2.4]]) { const a = Math.min(x, x + w), e = Math.max(x, x + w); K.box(a, e, -14, D - .6, -30, 17, CON, 'nsewt'); }
K.box(SW0 - 5, SW0 - 1.5, -6, D, -DZ, DZ, CON_D, 'nsewt');
// chute with stepped side walls, joint lines and the flip lip
{
  const st = 17, zs = Array.from({ length: st + 1 }, (_, i) => lerp(15.8, 256, i / st)), pts = []; for (const z of zs) { const [x, w] = lineAt(z); for (const u of [-1, -.5, 0, .5, 1]) pts.push([x + u * w, z]); }
  const g = ground(pts), y = zs.map((_, i) => Math.max(...g.slice(i * 5, i * 5 + 5)) + .7); y[0] = SILL - 3.3; for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] - .5);
  for (let i = y.length - 2; i > 0; i--) y[i] = Math.max(y[i], y[i + 1] + .4);
  const row = i => { const [x, w] = lineAt(zs[i]); return { a: x - w, e: x + w, y: y[i], z: zs[i] }; };
  for (let i = 0; i < st; i++) {
    const p = row(i), q = row(i + 1), n = 5;
    for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; K.q([lerp(q.a, q.e, u), q.y, q.z], [lerp(q.a, q.e, v), q.y, q.z], [lerp(p.a, p.e, v), p.y, p.z], [lerp(p.a, p.e, u), p.y, p.z], k === 2 ? '#9c988c' : '#aaa69a', .92 + ((i + k) % 2) * .1); }
    for (const [a, e, o] of [['a', 'a', -1.3], ['e', 'e', 1.3]]) {
      const P = [p[a], p.y, p.z], Q = [q[e], q.y, q.z], h = 5.2; K.q([P[0], P[1], P[2]], [Q[0], Q[1], Q[2]], [Q[0], Q[1] + h, Q[2]], [P[0], P[1] + h, P[2]], CON, .82); K.q([P[0], P[1] + h, P[2]], [Q[0], Q[1] + h, Q[2]], [Q[0] + o, Q[1] + h, Q[2]], [P[0] + o, P[1] + h, P[2]], CON, 1.1); K.q([P[0] + o, P[1] - 16, P[2]], [Q[0] + o, Q[1] - 16, Q[2]], [Q[0] + o, Q[1] + h, Q[2]], [P[0] + o, P[1] + h, P[2]], CON, .92);
    }
  }
  const e = row(st); K.q([e.a, e.y, e.z], [e.e, e.y, e.z], [e.e, e.y + 2.6, e.z + 7], [e.a, e.y + 2.6, e.z + 7], CON); K.box(e.a - 1.3, e.e + 1.3, e.y - 16, e.y + 2.6, e.z + 6.9, e.z + 7.6, CON_D, 'nsewt');
  for (const [x, o] of [[e.a, -1.3], [e.e, 1.3]]) K.box(Math.min(x, x + o), Math.max(x, x + o), e.y - 16, e.y + 5.2, e.z, e.z + 7.6, CON, 'nsewt');
}
// power station at the right toe, square to the mapped footprints
K.in(-101.7, -101.4, 339.5, -RY, () => {
  const hall = (x0, x1, z0, z1, h, n) => { for (const [a, e, m] of [[[x0, z1], [x1, z1], Math.round(n * (x1 - x0) / (z1 - z0))], [[x1, z1], [x1, z0], n], [[x1, z0], [x0, z0], 0], [[x0, z0], [x0, z1], n]]) K.face(a, e, 0, w => {
    K.q([0, -6, 0], [w, -6, 0], [w, h, 0], [0, h, 0], '#bfbcb2'); K.box(-.2, w + .2, h, h + .9, -.4, .3, CON_D, 'nstew');
    for (let i = 0; i < m; i++) { const c = w * (i + .5) / m, q = w / m * .3; K.q([c - q, h * .28, .04], [c + q, h * .28, .04], [c + q, h * .86, .04], [c - q, h * .86, .04], '#3a4d58'); K.box(c - w / m * .5 - .3, c - w / m * .5 + .3, 0, h, 0, .35, '#d0cdc3', 'sew'); }
  }); K.box(x0, x1, h, h + .1, z0, z1, '#85877f', 't'); };
  hall(-13.8, 13.8, -22, 22, 17, 7); hall(17, 51, 13, 21.6, 8, 2); hall(56, 78, -12, 15, 10, 4);
  for (const z of [-12, 0, 12]) K.box(-4, 4, 17, 19, z - 2, z + 2, '#9aa3a3', 'nsewt');
});
// octagonal pavilion at the left abutment, on a stone terrace
K.in(247, D, 0, 0, () => {
  const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const ring = (r0, y0, r1, y1, hex, k) => { const p = oct(r0, y0), q = oct(r1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; K.q(p[j], p[i], q[i], q[j], hex, k); } };
  K.box(-17, 15, -14, .1, -17, 17, '#968f83', 'nsew'); K.box(-17, 15, 0, .1, -17, -DZ, PAVE, 't'); K.box(-17, 15, 0, .1, DZ, 17, PAVE, 't'); K.box(-17, 15, 0, .1, -DZ, DZ, '#b1a899', 't');
  for (const [a, e] of [[[-16.7, 0, 16.7], [14.7, 0, 16.7]], [[14.7, 0, 16.7], [14.7, 0, -16.7]], [[14.7, 0, -16.7], [-16.7, 0, -16.7]]]) K.rail([a, e].map(p => [p[0], .1, p[2]]), 1.15, '#a9acab', { step: 2.4, bars: 3 });
  for (const [r, y] of [[7.6, .45], [7, .8]]) { ring(r, -.2, r, y, '#a8a195'); ring(r, y, r - .7, y, '#bbb4a7', 1.05); } ring(6.3, .8, .01, .8, '#9a6f4e');
  for (const p of oct(5.5, 0)) { K.cyl(p[0], p[2], .8, 1.15, .42, .34, 8, '#b7b0a4'); K.cyl(p[0], p[2], 1.1, 5.1, .25, .22, 8, '#9a3527', { cap: false }); K.box(p[0] - .34, p[0] + .34, 4.85, 5.15, p[2] - .34, p[2] + .34, '#2f6d5a', 'nsewb'); }
  const o = oct(5.5, 0); for (let i = 0; i < 8; i++) {
    const a = o[i], e = o[(i + 1) % 8], y = v => [[a[0], v, a[2]], [e[0], v, e[2]]]; K.beam(...y(4.95), .26, .4, '#2f6d5a'); K.beam(...y(4.5), .12, .16, '#9a3527'); K.beam(...y(5.3), .34, .22, '#c89a48');
    if (i !== 3 && i !== 7) { K.beam(...y(1.75), .1, .1, '#9a3527'); K.beam(...y(1.05), .1, .1, '#9a3527'); for (let k = 1; k < 7; k++) { const x = lerp(a[0], e[0], k / 7), z = lerp(a[2], e[2], k / 7); K.beam([x, 1.05, z], [x, 1.75, z], .06, .06, '#2f6d5a'); } }
    for (let k = 1; k < 4; k++) { const x = lerp(a[0], e[0], k / 4), z = lerp(a[2], e[2], k / 4), q = Math.hypot(x, z); K.box(x - .16, x + .16, 5.4, 5.72, z - .16, z + .16, '#3c7d68', 'nsewb'); K.beam([x, 5.6, z], [x * (1 + 1 / q), 5.78, z * (1 + 1 / q)], .13, .16, '#c89a48'); }
  }
  // eight curved tile slopes with hip ridges
  const prof = [[7.9, 5.72], [6.1, 6.32], [4.1, 7.25], [2.1, 8.55], [.5, 10.1]], pt = (i, u, r, y) => { const a = Math.PI / 8 + i * Math.PI / 4, d = a + Math.PI / 4, lift = .55 * Math.abs(2 * u - 1) ** 3 * Math.max(0, (r - 4) / 3.9); return [lerp(Math.cos(a), Math.cos(d), u) * r, y + lift, lerp(Math.sin(a), Math.sin(d), u) * r]; };
  for (let i = 0; i < 8; i++) {
    for (let k = 0; k < 4; k++) { const n = [12, 10, 6, 3][k], [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; for (let m = 0; m < n; m++) { const u = m / n, v = (m + .5) / n, w = (m + 1) / n, up = p => [p[0], p[1] + .1, p[2]]; K.q(pt(i, v, r0, y0 + .1), pt(i, u, r0, y0), pt(i, u, r1, y1), pt(i, v, r1, y1 + .1), '#4a5058', .84); K.q(pt(i, w, r0, y0), pt(i, v, r0, y0 + .1), pt(i, v, r1, y1 + .1), pt(i, w, r1, y1), '#4a5058', 1.16); } }
    for (let m = 0; m < 6; m++) { K.q(pt(i, m / 6, 7.9, 5.5), pt(i, (m + 1) / 6, 7.9, 5.5), pt(i, (m + 1) / 6, 7.9, 5.76), pt(i, m / 6, 7.9, 5.76), '#7b7d7c'); K.q(pt(i, (m + 1) / 6, 7.9, 5.5), pt(i, m / 6, 7.9, 5.5), pt(i, m / 6, 5.2, 5.8), pt(i, (m + 1) / 6, 5.2, 5.8), '#6d4a35', .5); }
    for (let k = 0; k < 4; k++) { const p = pt(i, 0, ...prof[k]), q = pt(i, 0, ...prof[k + 1]); K.beam([p[0], p[1] + .16, p[2]], [q[0], q[1] + .16, q[2]], .26, .28, '#33383e'); }
  }
  ring(5.6, 5.45, .01, 5.5, '#3c6d5c', .5); K.cyl(0, 0, 10, 10.6, .5, .62, 8, '#33383e'); K.cyl(0, 0, 10.6, 11.7, .4, .06, 8, '#6d7374');
  for (const [x, z] of [[-2.4, 0], [2.4, 0], [0, 2.4], [0, -2.4]]) { K.beam([x, 5.4, z], [x, 4.7, z], .04, .04, '#33383e'); K.cyl(x, z, 4.3, 4.7, .2, .28, 6, '#5a4638'); K.glow([x - .2, 4.28, z - .2], [x + .2, 4.28, z - .2], [x + .2, 4.28, z + .2], [x - .2, 4.28, z + .2], '#ffdf9e'); }
  K.steps(-1.5, 1.5, .1, .8, 6.6, 8.4, '#aaa397', { n: 3, cheek: .3 }); K.in(0, 0, 0, -Math.PI / 2, () => K.steps(-1.5, 1.5, .1, .8, 6.6, 8.4, '#aaa397', { n: 3, cheek: .3 }));
  for (const [x, z, h] of [[11, 13, 5], [11.5, -12, 5.6], [-12, 14, 4.6]]) K.tree(x, .1, z, h, h * .3, { pine: true, hex: '#456844' });
});
});
await K.save('dam-soyanggang');
