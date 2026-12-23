// Aquarium on the Seopjikoji shore, Seongsan, Jeju. The building tiles hold one
// bent block of about 200 x 120 m, 18.5 m high, just north of the listed point;
// this model follows that outline. The south edge is taken as the entrance side
// because the ground is highest there and falls 6 m to the sea side. The wave
// roof, basalt base, wall panels, windows, entrance and terrace are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, lavaWall } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2012, [.5, .52, .46]), id = 'aqua-jeju-seongsan', G = 7.6;   // entrance floor; y = 0 is 4.3 m above sea level
const white = 0xc2c6c4, glass = 0x47616d, frame = 0x5e686d, skin = [0x9fb0b4, 0xafbbbc, 0xbcc3c1], roofs = [0x748d98, 0x90a3a9, 0x7f959d];
const front = [[-103.3, -38.5], [-80.6, 8], [-68, 13.1], [-62.7, 31], [-56.7, 25.8], [-30.6, 57.4], [33.1, 57.4], [39.4, 50.5], [98.6, 31.5], [99.9, 1.9]];
const back = [[99.9, 1.9], [89.2, 1.1], [87.8, -6.9], [-9.7, -10.6], [-46.8, -24.6], [-84.9, -64.4], [-103.3, -38.5]];
const lerp = (c, x) => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, y] = c[i - 1], [d, z] = c[i]; return y + (z - y) * (x - a) / (d - a || 1); } return c.at(-1)[1]; };
const mean = (c, x, r) => { let s = 0; for (let i = -4; i <= 4; i++) s += lerp(c, x + i * r / 4); return s / 9; };
// Eaves lines: the outline without its small notches, eased, plus an overhang.
const eF = [[-104.5, -37], [-81, 10], [-62.7, 32], [-31, 58], [33, 58], [99, 33], [101.5, 31.5]], eB = [[-104.5, -39.5], [-85, -66], [-46.8, -26], [-9.7, -12], [88, -8.2], [101.5, -2]];
const zF = x => mean(eF, x, 5) + 1.2 + 3.2 * Math.exp(-(((x - 1) / 30) ** 4)), zB = x => mean(eB, x, Math.min(5, x + 104.6)) - .8;
const w = (x, k, a) => a * Math.sin(x * .056 + k), clampT = t => Math.max(0, Math.min(1, t));
// Three overlapping swells: seaside, crest and entrance side.
const bands = [[0, .33, (x, t) => G + 8.2 + w(x, 2.6, .9) + 2.6 * Math.sin(t / .33 * 1.5)], [.33, .68, (x, t) => G + 12.9 - 1.1 * clampT((-58 - x) / 46) + w(x, 1.5, 1.05) + 1.7 * clampT((x + 112) / 40) * Math.sin((t - .33) / .35 * Math.PI)], [.68, 1, (x, t) => G + 9 + w(x, .4, 1.3) + 2.3 * Math.sin((1 - t) / .32 * 1.45)]];
const at = (x, t, j, u = 0) => [x, bands[j][2](x, t) + u, zB(x) + (zF(x) - zB(x)) * t];
const under = (x, z) => { const t = clampT((z - zB(x)) / (zF(x) - zB(x))), j = t < .33 ? 0 : t < .68 ? 1 : 2; return bands[j][2](x, t) - .55; };
const NX = 43, X = Array.from({ length: NX + 1 }, (_, i) => -104 + i * 205 / NX);
bands.forEach(([t0, t1], j) => { for (let i = 0; i < NX; i++) { const x = X[i], v = X[i + 1], K = 3;
  for (let k = 0; k < K; k++) { const s = t0 + (t1 - t0) * k / K, t = t0 + (t1 - t0) * (k + 1) / K; addQuad(b, at(x, t, j), at(v, t, j), at(v, s, j), at(x, s, j), jitter(b, roofs[j], .045));
    for (const o of [0, 1.5, 3]) { const a = x + o + .3; addQuad(b, at(a, t, j, .05), at(a + .22, t, j, .05), at(a + .22, s, j, .05), at(a, s, j, .05), shade(roofs[j], .72)); } }
  // Lips of the swells, with clerestory glass under the crest.
  if (j === 1) for (const [t, n, s] of [[t1, 2, 1], [t0, 0, -1]]) { const q = [at(x, t, n, -.1), at(v, t, n, -.1), at(v, t, 1, -.35), at(x, t, 1, -.35)]; addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, glass, .16), b.rng() < .35 ? GLOW : 0);
    const off = p => [p[0], p[1], p[2] + s * .7], a = off(at(x, t, 1, .02)), c = off(at(v, t, 1, .02)), lo = p => [p[0], p[1] - .5, p[2]], e = [lo(a), lo(c), c, a], g = [at(x, t, 1), at(v, t, 1), c, a], h = [lo(a), lo(c), at(v, t, 1, -.48), at(x, t, 1, -.48)];
    addQuad(b, ...(s > 0 ? e : e.reverse()), white); addQuad(b, ...(s > 0 ? g.reverse() : g), white); addQuad(b, ...(s > 0 ? h.reverse() : h), 0x8c9796);
    for (const f of [0, .5]) { const m = x + (v - x) * f, p = at(m, t, n), z = p[2] + s * .04, y = at(m, t, 1, -.4)[1]; addQuad(b, ...(s > 0 ? [[m - .05, p[1], z], [m + .05, p[1], z], [m + .05, y, z], [m - .05, y, z]] : [[m + .05, p[1], z], [m - .05, p[1], z], [m - .05, y, z], [m + .05, y, z]]), frame); } } } });
for (let i = 0; i < NX; i++) for (const [t, j, s] of [[1, 2, 1], [0, 0, -1]]) { // eaves: fascia and boarded soffit
  const x = X[i], v = X[i + 1], p = at(x, t, j), q = at(v, t, j), lo = a => [a[0], a[1] - .75, a[2]], c = s > 0 ? front : back.slice().reverse(), wz = a => lerp(c, Math.min(a, 98.4)) - s * .4;
  const e = [lo(p), lo(q), q, p], h = [[x, p[1] - .72, wz(x)], [v, q[1] - .72, wz(v)], lo(q), lo(p)]; addQuad(b, ...(s > 0 ? e : e.reverse()), white); addQuad(b, ...(s > 0 ? h : h.reverse()), 0x8d7a62); }
for (const [x, s] of [[101, 1]]) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const [t0, t1] = bands[j], a = at(x, t0 + (t1 - t0) * k / 3, j), c = at(x, t0 + (t1 - t0) * (k + 1) / 3, j); addQuad(b, [x, c[1] - .75, c[2]], [x, a[1] - .75, a[2]], a, c, white); addQuad(b, [98.4, a[1] - .72, a[2]], [98.4, c[1] - .72, c[2]], [x, c[1] - .75, c[2]], [x, a[1] - .75, a[2]], 0x8d7a62); }

for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const [t0, t1] = bands[j], a = at(-104, t0 + (t1 - t0) * k / 2, j), c = at(-104, t0 + (t1 - t0) * (k + 1) / 2, j); addQuad(b, [-104, G + 7.4, a[2]], [-104, G + 7.4, c[2]], c, a, white); addQuad(b, [-102, G + 7.4, a[2]], [-102, G + 7.4, c[2]], [-104, G + 7.4, c[2]], [-104, G + 7.4, a[2]], 0x8d7a62); }

// Outer walls: basalt courses below, toned metal bands and windows above.
const ring = [...front, ...back.slice(1, -1)];
ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), T = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + T[0] * u - T[1] * d, y, p[1] + T[1] * u + T[0] * d];
  const main = i === 5, sea = i >= 11 && i <= 13, east = i === 7 || i === 8, n = Math.max(1, Math.round(l / 4.3)), W = l / n, base = G - (sea || east ? .3 : -.9), low = sea || east;
  const top = u => { const v = f(u, 0); return under(Math.max(-103, Math.min(100, v[0])), v[2]); };
  for (let k = 0; k < n; k++) { const u = k * W, v = u + W, y0 = top(u), y1 = top(v), cap = Math.min(y0, y1);
    addQuad(b, f(u, 0), f(v, 0), f(v, y1), f(u, y0), 0x505759); if (main) continue;
    const pane = low && k % 2 === (n > 4 ? 1 : 0) && l > 12;
    for (let r = 0; r < 5; r++) { const a = base * r / 5, c = base * (r + 1) / 5; if (pane && r > 1 && r < 4) continue; panel(b, f, u + .02, v - .02, a + .02, c - .02, .1, jitter(b, LAVA, .2));
      const m = u + W * (r % 2 ? .3 : .64); panel(b, f, m - .02, m + .02, a, c, .108, 0x33312f); }
    if (pane) { panel(b, f, u + .2, v - .2, base * .4 + .05, base * .8 - .05, .06, jitter(b, glass, .2), b.rng() < .4 ? GLOW : 0); for (const m of [u + .2, u + W / 2 - .05, v - .3]) bar(b, f, m, m + .1, base * .4, base * .8, .06, .16, frame); }
    panel(b, f, u, v, base, base + .18, .16, white);
    const rows = 5, H = cap - base - .2, h = H / rows;
    for (let r = 0; r < rows; r++) { const a = base + .2 + r * h, last = r === rows - 1, view = sea && (r === 1 || r === 2), slit = !sea && r === 2 && k % 4;
      if (view || slit) { panel(b, f, u + .04, v - .04, a + .03, a + h - .03, .03, jitter(b, glass, .2), b.rng() < .32 ? GLOW : 0); bar(b, f, u - .06, u + .06, a, a + h, .03, .2, frame); continue; }
      addQuad(b, f(u + .02, a + .02, .12), f(v - .02, a + .02, .12), f(v - .02, last ? y1 : a + h - .02, .12), f(u + .02, last ? y0 : a + h - .02, .12), jitter(b, skin[(r + (k >> 2)) % 3], .05)); panel(b, f, u, v, a + h * .5 - .02, a + h * .5 + .02, .126, 0x7d898b); } } });

// Entrance front: tall glass between raking columns, doors and the name.
const ZF = 57.4, F = wallFrame('front', ZF, 1.25), U = 31.7;
bar(b, F, -U, U, 0, G + .35, -.1, .3, 0x5b5a58);
curtainWall(b, F, -U + .3, -7.8, G + .35, G + 7.1, { cols: 9, rows: 4, glass, frame, lit: .4, d: .05, bar: .08, depth: .18 }); curtainWall(b, F, 7.8, U - .3, G + .35, G + 7.1, { cols: 9, rows: 4, glass, frame, lit: .4, d: .05, bar: .08, depth: .18 });
curtainWall(b, F, -7.8, 7.8, G + 3.4, G + 7.1, { cols: 6, rows: 2, glass, frame, lit: .7, d: .05, bar: .08, depth: .18 });
for (const x of [-5.85, -1.95, 1.95, 5.85]) { bar(b, F, x - 1.9, x + 1.9, G, G + 3.3, .3, .5, 0x4a5357); for (const s of BOTH) { panel(b, F, x + (s < 0 ? -1.72 : .06), x + (s < 0 ? -.06 : 1.72), G + .12, G + 2.65, .515, 0x8a9fa3, GLOW); bar(b, F, x + s * .2 - .03, x + s * .2 + .03, G + .85, G + 1.85, .52, .6, 0xadb3b3); } panel(b, F, x - 1.72, x + 1.72, G + 2.8, G + 3.2, .515, 0x768c93, GLOW); }
bar(b, F, -8.6, 8.6, G + 3.4, G + 3.75, .1, 2.9, white); for (const x of [-6, -2, 2, 6]) addBox(b, 1.25 + x - .5, 1.25 + x + .5, G + 3.36, G + 3.41, ZF + 1.6, ZF + 1.8, 0xeee0bd, GLOW, { bottom: true });
bar(b, F, -12.6, 12.6, G + 4.35, G + 6.35, .3, .62, 0x36566a); signText(b, F, '제주 성산 해양아쿠아리움', 0, G + 4.65, 1.4, { d: .65, bucket: GLOW, gap: .26, w: .12 });
for (let i = 0; i < 9; i++) { const x = -28.5 + i * 7.45; if (Math.abs(x - 1.25) < 9) continue; for (const s of BOTH) { const z = 60.6, X1 = x + s * 1.3; addStrut(b, [x, G - .05, z], [X1, under(X1, z) + .1, z - .4], .15, white); } addPolyFrustum(b, { cx: x, cz: 60.6, y0: G, y1: G + .22, r0: .45, r1: .4, sides: 8, hex: 0x6a6866 }); }

// Terrace over the falling ground: slabs, two flights of steps, rails, lava walls.
const ZT = 72, XE = 34; addBox(b, -33, XE, 0, G - .03, ZF, ZT, 0x605e5b);
paving(b, -32.9, XE - .1, ZF + .3, ZT - .1, G, { size: 1.35, hex: 0x8a8781, bed: false }); addBox(b, -1.05, -.35, G, G + .02, ZF + .7, ZT, 0x9d8748);
for (let i = 0; i < 11; i++) addBox(b, 7, 27, 0, G - (i + 1) * .165, ZT + i * .34, ZT + (i + 1) * .34, shade(0x8a8781, i % 2 ? 1.06 : .93));
for (let i = 0; i < 18; i++) addBox(b, XE + i * .34, XE + (i + 1) * .34, 0, G - (i + 1) * .165, 62, 70.5, shade(0x8a8781, i % 2 ? 1.06 : .93));
for (const x of [7, 17, 27]) handrail(b, [[x, G - .1, ZT], [x, G - 1.85, ZT + 3.6]], { rails: 2 });
for (const z of [62, 70.5]) handrail(b, [[XE, G - .1, z], [XE + 6, G - 3, z]], { rails: 2, step: 2 });
handrail(b, [[27, G, ZT - .15], [XE - .15, G, ZT - .15], [XE - .15, G, 70.5]], { step: 1.8 }); handrail(b, [[XE - .15, G, 62], [XE - .15, G, ZF + .6]], { step: 1.8 }); handrail(b, [[1, G, ZT - .15], [7, G, ZT - .15]], { step: 1.8 });
let seed = 3;
for (const [x0, x1] of [[-31, -21], [-17, -7]]) { lavaWall(b, [[x0, 70.2], [x1, 70.2]], G, .5, { t: .4, size: .5 }); lavaWall(b, [[x1, 67.4], [x0, 67.4]], G, .5, { t: .4, size: .5 }); for (const x of [x0, x1]) addBox(b, x - .2, x + .2, G, G + .58, 67.4, 70.2, 0x514f4d); addBox(b, x0, x1, G, G + .45, 67.5, 70.1, 0x4c4236);
  for (let k = 0; k < 8; k++) addBlob(b, { x: x0 + .9 + k * 1.17, y: G + .75, z: 68.8 + (k % 2 ? .4 : -.4), rx: .75, ry: .5, rz: .7, midHex: k % 2 ? 0x41553a : 0x51613e, jit: .22, sub: 0, seed: seed += 7 }); }
for (const x of [-19, -3.5, 5, 30]) { addPolyFrustum(b, { cx: x, cz: 71, y0: G, y1: G + 5, r0: .09, r1: .06, sides: 8, hex: 0x4d565b }); addBox(b, x - .6, x + .6, G + 5, G + 5.1, 70.85, 71.15, 0x4d565b, 0, { bottom: true }); addBox(b, x - .5, x + .5, G + 4.96, G + 5.01, 70.9, 71.1, 0xf0dfba, GLOW, { bottom: true }); }
await finishModel(b, id, { quantum: .004, fine: 1 });
