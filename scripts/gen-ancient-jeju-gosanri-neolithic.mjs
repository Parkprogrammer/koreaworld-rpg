// Gosan-ri Neolithic site, Jeju: the information centre opened in 2016 beside
// the coast road, with rebuilt round pit huts on the grass behind the wall.
// Published: the address and coordinates, the year, and the finds (arrowheads
// and pottery of one of the oldest Neolithic sites in Korea). Everything about
// the look is estimated: a low flat-roofed hall of exposed concrete and basalt,
// the size, number and place of the huts, and the outlined pits.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, lavaFace, lavaWall } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(3628), id = 'ancient-jeju-gosanri-neolithic', G = 2, mix = (a, c, t) => a + (c - a) * t;
const straw = 0x94835c, concrete = 0xa7a39a, larch = 0x7d6248, soil = 0x6a4f3c;
const F = G + .35, cx = -7, cz = -3.5, X = 12.5, Z = 5.4, H = 3.7;
const ground = (x, z) => G + (x > 6 ? Math.min(1.1, (x - 6) * .035) : 0) + (z < -8 ? -.05 : 0);
// Hall: basalt walls at the ends, glass to the road, a deep flat roof of board-marked concrete.
addBox(b, cx - X - .5, cx + X + .5, 0, F, cz - Z - .5, cz + Z + 2.6, 0x86827a); paving(b, cx - X - .4, cx + X + .4, cz + Z, cz + Z + 2.5, F + .012, { size: 1.3, hex: 0x8d8981 });
for (const [s, U, D] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
  const f = wallFrame(s, D, cx, cz);
  if (s === 'front') {
    lavaFace(b, f, -X, -6.4, F, F + H, .1, { course: .34, size: .62 }); panel(b, (u, v, d) => f(-6.4, v, .1 + d - u), 0, .7, F, F + H, 0, shade(LAVA, .8));
    panel(b, f, 7.6, X, F, F + H, .02, concrete); for (let i = 1; i < 4; i++) panel(b, f, 7.6, X, F + i * H / 4, F + i * H / 4 + .025, .03, 0x7e7a72); for (const u of [8.8, 10.05, 11.3]) for (const v of [.45, 1.38, 2.3, 3.2]) panel(b, f, u - .03, u + .03, F + v, F + v + .06, .03, 0x5f5c56);
    curtainWall(b, f, -6.4, 7.6, F + .06, F + H, { cols: 10, rows: 2, d: -.6, lit: .3, frame: 0x4e4a44, bar: .07, depth: .1 });
    bar(b, f, -1.55, 1.25, F, F + 2.5, -.52, -.38, 0x3f3b36); for (const k of [0, 1]) { panel(b, f, -1.4 + k * 1.28, -.2 + k * 1.28, F + .08, F + 2.38, -.37, 0x6d8b99, GLOW); bar(b, f, k ? -.02 : -.32, k ? .06 : -.24, F + .9, F + 1.6, -.37, -.3, 0x9a9b98); }
  } else { const wood = s === 'back';
    if (s !== 'back') lavaFace(b, f, -U, U, F - .3, F + H, .1, { course: .36, size: .7 }); else panel(b, f, -U, U, F, F + H, 0, concrete);
    if (wood) { for (const u of [-8, -3, 2, 7]) { bar(b, f, u - 1.3, u + 1.3, F + 1.2, F + 2.7, 0, .08, 0x4e4a44); panel(b, f, u - 1.2, u + 1.2, F + 1.3, F + 2.6, .09, 0x4c626d, GLOW); panel(b, f, u - .03, u + .03, F + 1.3, F + 2.6, .1, 0x4e4a44); } for (const v of [.95, 1.9, 2.85]) panel(b, f, -U, U, F + v, F + v + .025, .01, 0x7e7a72); }
    else { bar(b, f, -1.6, 1.6, F + 1.3, F + 2.5, .05, .2, 0x4e4a44); panel(b, f, -1.5, 1.5, F + 1.4, F + 2.4, .21, 0x4c626d, GLOW); }
  }
}
addBox(b, cx - X - .9, cx + X + .9, F + H, F + H + .62, cz - Z - .9, cz + Z + 2.4, concrete); addBox(b, cx - X - 1, cx + X + 1, F + H + .62, F + H + .72, cz - Z - 1, cz + Z + 2.5, 0x77736c);
{ const f = wallFrame('front', Z + 2.4, cx, cz); for (let i = 0; i < 52; i++) { const w = (2 * X + 1.7) / 52, u = -X - .85 + i * w; panel(b, f, u + .01, u + w - .02, F + H + .04, F + H + .6, .012, jitter(b, concrete, .07)); }
  for (let i = 0; i < 26; i++) { const u = -X + i * 1; addQuad(b, [cx + u + .02, F + H - .01, cz + Z - .5], [cx + u + .98, F + H - .01, cz + Z - .5], [cx + u + .98, F + H - .01, cz + Z + 2.3], [cx + u + .02, F + H - .01, cz + Z + 2.3], jitter(b, larch, .1)); } // boarded soffit
  for (const u of [-6.4, -1.75, 2.9, 7.6]) addBox(b, cx + u - .11, cx + u + .11, F, F + H, cz + Z + 1.9, cz + Z + 2.12, 0x57524b);
  signText(b, f, '제주고산리유적안내센터', -1.2, F + H + .1, .42, { d: .05, hex: 0x35322e, w: .11, gap: .16 }); for (let i = 0; i < 5; i++) { const u = -5 + i * 2.6; panel(b, (a, v, d) => [cx + u + a, F + H - .02, cz + Z + 1 + v], -.12, .12, .12, -.12, 0, 0xe2d6b0, GLOW); } }
addBox(b, cx + 2.5, cx + 6.6, F + H + .7, F + H + 1.55, cz - 3.2, cz + .3, 0x8f8b83); addBox(b, cx - 8, cx - 4.6, F + H + .7, F + H + 1.2, cz - 2.6, cz - .8, 0x9a9c9c); // roof light and plant
// Ramp and step to the terrace.
addBox(b, cx - 3.2, cx + 3.2, 0, F - .17, cz + Z + 2.6, cz + Z + 3.05, 0x95918a);
{ const x0 = cx + 4.2, x1 = cx + 9.4, z0 = cz + Z + 2.6, z1 = z0 + 1.4; addQuad(b, [x0, F, z1], [x1, G + .02, z1], [x1, G + .02, z0], [x0, F, z0], 0x9a968e); addTri(b, [x0, G - .1, z1], [x1, G - .1, z1], [x0, F, z1], 0x807c75); for (const x of [x0, (x0 + x1) / 2, x1]) addStrut(b, [x, G, z1 - .06], [x, mix(F, G, (x - x0) / (x1 - x0)) + .9, z1 - .06], .03, 0x57524b); addStrut(b, [x0, F + .9, z1 - .06], [x1, G + .9, z1 - .06], .035, 0x57524b); }
// Round pit huts: reed thatch in shaggy tiers on a ring of poles, earth heaped round the foot.
function hut(x, z, R, h, turn) {
  const y = ground(x, z), n = 18, tiers = 6, P = (r, v, a) => [x + Math.cos(a) * r, y + v, z + Math.sin(a) * r];
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .4, y1: y + .24, r0: R * 1.2, r1: R * 1.0, sides: n, hex: 0x6f5d45 });
  const door = Math.PI / 2 + turn, off = a => Math.abs(Math.atan2(Math.sin(a - door), Math.cos(a - door)));
  for (let t = 0; t < tiers; t++) { const s0 = t / tiers, s1 = (t + 1) / tiers, r0 = R * 1.1 * (1 - s0) ** .92 + .1, r1 = R * 1.1 * (1 - s1) ** .92 + .02, v0 = .12 + h * s0, v1 = .12 + h * s1 + .1;
    for (let i = 0; i < n * 2; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, m = (a0 + a1) / 2; if (off(m) < .3 && t < 2) continue; const j = () => (b.rng() - .5) * .14, c = jitter(b, b.rng() < .2 ? 0x776a4c : straw, .14);
      addQuad(b, P(r0 + .07, v0 - .1 + j(), a1), P(r0 + .07, v0 - .1 + j(), a0), P(r1, v1, a0), P(r1, v1, a1), c); } }
  for (const t of [.3, .52, .74]) for (let i = 0; i < 12; i++) { const r = R * 1.1 * (1 - t) ** .92 + .17, a0 = i / 12 * 6.283, a1 = (i + 1) / 12 * 6.283; if (t < .4 && off((a0 + a1) / 2) < .45) continue; addStrut(b, P(r, .14 + h * t, a0), P(r, .14 + h * t, a1), .028, 0x57472f); } // ropes that hold the thatch
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; addStrut(b, P(.12, h - .15, a), P(-.28, h + .62 + b.rng() * .2, a), .045, 0x5d4836); } addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .1, y1: y + h + .2, r0: .3, r1: .24, sides: 8, hex: 0x6b5a3f });
  // Low gabled way in.
  const c = Math.cos(door), s = Math.sin(door), f = (u, v, d) => [x + c * d - s * u * -1, y + v, z + s * d + c * u * -1], d0 = R * .55, d1 = R * 1.28;
  for (const k of BOTH) { const q = [f(k * .98, .15, d1), f(k * .98, .15, d0), f(0, 1.75, d0), f(0, 1.65, d1)]; for (let i = 0; i < 4; i++) { const a = i / 4, e = (i + 1) / 4, L = (p, r, t) => p.map((v, m) => mix(v, r[m], t)), w = [L(q[0], q[3], a), L(q[1], q[2], a), L(q[1], q[2], e), L(q[0], q[3], e)]; const col = jitter(b, straw, .15); addQuad(b, ...w, col); addQuad(b, ...w.reverse(), shade(straw, .55)); }
    addStrut(b, f(k * .86, 0, d1 - .1), f(0, 1.72, d1 - .1), .055, 0x5d4836); }
  addTri(b, f(-.75, .02, d0 + .1), f(.75, .02, d0 + .1), f(0, 1.6, d0 + .1), 0x2e2720); addTri(b, f(.75, .02, d0 + .1), f(-.75, .02, d0 + .1), f(0, 1.6, d0 + .1), 0x2e2720);
}
hut(15.2, -1.5, 2.5, 3.3, .1); hut(22.6, -7.6, 2.8, 3.7, .35); hut(12.8, -11, 2.2, 2.9, -.2);
// Two excavated pits shown in the grass: a ring of stones, a dug floor, a hearth and post holes.
for (const [x, z, r] of [[21.6, 2.6, 1.9], [27.6, 0, 1.6]]) { const y = ground(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - .3, y1: y + .06, r0: r, r1: r, sides: 14, hex: soil }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, s = .14 + b.rng() * .08; addPolyFrustum(b, { cx: x + Math.cos(a) * r, cz: z + Math.sin(a) * r, y0: y - .1, y1: y + .16 + b.rng() * .06, r0: s * 1.3, r1: s * .8, sides: 5, hex: jitter(b, LAVA, .15) }); } for (let i = 0; i < 5; i++) { const a = i * 1.257; addPolyFrustum(b, { cx: x + Math.cos(a) * r * .62, cz: z + Math.sin(a) * r * .62, y0: y, y1: y + .075, r0: .1, r1: .1, sides: 6, hex: 0x2f2620 }); } addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + .08, r0: .4, r1: .34, sides: 8, hex: 0x3a322c }); }
// Winter grass round the huts, a gravel path to them, dry stone wall along the road.
{ const n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const x = q => 6.4 + q * 2.46, z = q => -14.6 + q * 3.6, V = (p, q) => { const X0 = x(p) + (q % 6 ? Math.sin(q * 3 + p) * .3 : 0), Z0 = z(q); return [X0, ground(X0, Z0) + .035, Z0]; }; addQuad(b, V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j), jitter(b, (i * 3 + j) % 4 ? 0x8a7d55 : 0x7a7350, .07)); } }
{ const k = [[5.6, 4.6], [10, 4.8], [15, 3.6], [18.6, 1], [18.8, -3.5], [17.4, -8]]; for (let i = 0; i < 5; i++) { const p = k[i], q = k[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), o = [(q[1] - p[1]) / l * -.7, (q[0] - p[0]) / l * .7], V = (v, s) => [v[0] + o[0] * s, ground(v[0], v[1]) + .07 + i * .002, v[1] + o[1] * s]; addQuad(b, V(p, 1), V(q, 1), V(q, -1), V(p, -1), jitter(b, 0x9a9080, .05)); } }
lavaWall(b, [[-22, 9.9], [-12.5, 9.9]], G - .1, .85, { t: .5, size: .6, course: .33 }); lavaWall(b, [[-1.5, 9.9], [12, 9.9], [31, 9.6]], G - .1, .85, { t: .5, size: .62, course: .33 });
// Forecourt, name stone and a board with the finds.
paving(b, -12, -2, cz + Z + 3.05, 11, G + .03, { size: 1.7, hex: 0x85817a }); 
{ const x = 4.6, z = 8, y = G; addBox(b, x - 1.9, x + 1.9, y - .5, y + .18, z - .42, z + .42, 0x55524e); const e = [[-1.7, .18], [1.72, .18], [1.82, .8], [1.3, 1.28], [.1, 1.42], [-1.2, 1.24], [-1.8, .7]]; for (const s of BOTH) for (let k = 1; k < 6; k++) { const v = [e[0], e[k], e[k + 1]].map(([u, h]) => [x + u, y + h, z + s * .24]); if (s < 0) v.reverse(); addTri(b, ...v, 0x605d59); } e.forEach((p, k) => { const q = e[(k + 1) % 7]; addQuad(b, [x + q[0], y + q[1], z + .24], [x + p[0], y + p[1], z + .24], [x + p[0], y + p[1], z - .24], [x + q[0], y + q[1], z - .24], jitter(b, 0x514f4c, .1)); }); signText(b, (u, v, d) => [x + u, v, z + .24 + d], '고산리 선사유적', 0, y + .55, .37, { d: .015, hex: 0xd3cab4, w: .11 }); }
{ const x = 10.4, z = 6.6, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const k of BOTH) addBox(b, x + k * .95 - .05, x + k * .95 + .05, y - .4, y + 1.95, z - .05, z + .05, 0x4d4034); addBox(b, x - .9, x + .9, y + .75, y + 1.85, z - .03, z + .03, 0x5d5145); panel(b, f, -.85, .85, y + .8, y + 1.8, .036, 0xcdc6b4); panel(b, f, -.85, .85, y + 1.52, y + 1.8, .042, 0x54443a); signText(b, f, '화살촉과 토기', 0, y + 1.59, .14, { d: .048, hex: 0xe2dac6, w: .11 });
  const prof = [[.1, .1], [.2, .24], [.28, .42], [.3, .6]]; for (let i = 0; i < 3; i++) { const [p, q] = [prof[i], prof[i + 1]], v = r => y + .82 + r; addQuad(b, f(-.42 - p[0], v(p[1] - .06), .044), f(-.42 + p[0], v(p[1] - .06), .044), f(-.42 + q[0], v(q[1] - .06), .044), f(-.42 - q[0], v(q[1] - .06), .044), jitter(b, 0x8a5f42, .08)); } // pot
  for (let i = 0; i < 6; i++) { const u = .14 + (i % 3) * .24, v = y + .9 + (i / 3 | 0) * .29; addTri(b, f(u - .055, v, .044), f(u + .055, v, .044), f(u, v + .21, .044), jitter(b, 0x5a5b5c, .12)); addTri(b, f(u - .03, v - .05, .044), f(u + .03, v - .05, .044), f(u, v + .02, .044), 0x5a5b5c); } }
for (const [x, z] of [[-13.6, 8.6], [-.8, 8.6], [14, 4.6], [19.8, -3]]) { const y = ground(x, z); addBox(b, x - .08, x + .08, y - .3, y + .62, z - .08, z + .08, 0x4c463f); addBox(b, x - .07, x + .07, y + .62, y + .76, z - .07, z + .07, 0xd8c79c, GLOW); addBox(b, x - .11, x + .11, y + .76, y + .8, z - .11, z + .11, 0x4c463f); }
await finishModel(b, id, { fine: .8 });
