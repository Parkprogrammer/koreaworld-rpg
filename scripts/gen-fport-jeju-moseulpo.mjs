// Moseulpo Port, Seogwipo: a landing and auction hall for live fish by the inner
// harbour. The port is known for winter yellowtail, and holds a yellowtail
// festival. The plan follows the largest mapped building on the harbour, 73 by
// 36 m with its right side stepped back. Vaults, ice tower, heights, materials,
// tanks and the fish on its plinth are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2510, [.62, .55, .42]), id = 'fport-jeju-moseulpo';
const F = 5.5, X0 = -36.5, X1 = 7.4, V = 17.8, W = (X1 - X0) / 3, D = 7, SP = F + 5.6, RISE = 3.4, AP = 22.4;
const white = 0xbcb9ae, basalt = 0x54555a, light = 0x74747a, grey = 0x7d8688, dark = 0x373f43, frame = 0x55606a, glass = 0x446170, roofC = 0x3f6a86, rust = 0x9a5534, conc = 0x8c8a83;
const f = wallFrame('front', V), n = wallFrame('front', V - D), r = wallFrame('back', V), L = wallFrame('left', -X0);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Uneven basalt courses with pale joints.
function rubble(g, u0, u1, y0, y1, d, h = .62, w = 1.35) { panel(b, g, u0, u1, y0, y1, d, 0x8b897f); const ny = Math.max(1, Math.round((y1 - y0) / h)), c = (y1 - y0) / ny; for (let j = 0; j < ny; j++) { let u = u0 - (j % 2) * .5; while (u < u1 - .1) { const e = u + w * (.7 + b.rng() * .7), p = Math.max(u0, u) + .03, q = Math.min(u1, e) - .03; if (q - p > .1) panel(b, g, p, q, y0 + j * c + .03, y0 + (j + 1) * c - .03, d + .03, jitter(b, b.rng() < .3 ? light : basalt, .16)); u = e; } } }
function round(x, y, z, q, h, hex, water = true) { const S = 14, P = (k, t, R = q) => [x + Math.cos(k * 2 * Math.PI / S) * R, y + t, z - Math.sin(k * 2 * Math.PI / S) * R]; for (let k = 0; k < S; k++) { addQuad(b, P(k, 0), P(k + 1, 0), P(k + 1, h), P(k, h), k % 2 ? hex : shade(hex, .93)); addQuad(b, P(k, h), P(k + 1, h), P(k + 1, h, q * .92), P(k, h, q * .92), shade(hex, 1.2)); if (water) addTri(b, [x, y + h - .12, z], P(k, h - .12, q * .92), P(k + 1, h - .12, q * .92), k % 3 ? 0x416f7d : 0x4d7f8c); } }

// Plinth and landing dock; the ground falls away on the left.
addBox(b, X0, X1, 0, F, -V, V - D, basalt); addBox(b, X0, X1, 0, F, V - D, AP, conc); addBox(b, X1, 27, 0, F, .1, 12.8, basalt); addBox(b, X1, 36.7, 0, F, 12.8, AP, conc);
for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) { const a = X0 + i * 4.88, z = V - D + j * 3.87; if (a > X1 - 1 && j === 0) continue; addQuad(b, [a + .02, F + .014, z + 3.85], [a + 4.86, F + .014, z + 3.85], [a + 4.86, F + .014, z + .02], [a + .02, F + .014, z + .02], jitter(b, 0x86867f, .08)); }
rubble(wallFrame('front', AP), X0, 36.7, 1, F - .3, .0); bar(b, wallFrame('front', AP), X0, 36.7, F - .3, F + .05, 0, .12, 0x97948b); rubble(L, -V, AP, 1, F, .01); bar(b, L, -V, AP, F - .3, F + .05, .01, .1, 0x97948b);
handrail(b, [[X0 + .2, F + .05, V], [X0 + .2, F + .05, AP - .2], [-13, F + .05, AP - .2]], { h: 1.05, step: 2.4, rails: 3 });
steps(b, { u: 7.4, w: 6, edge: AP + .1, y0: 3.4, y1: F, n: 11, tread: .33, hex: 0x8f8c84 });
{ const x0 = 22, x1 = 28, z1 = AP + 9; addQuad(b, [x0, F, AP], [x0, 3.4, z1], [x1, 3.4, z1], [x1, F, AP], 0x9a978d); for (const x of [x0, x1]) { const q = [[x, 1.5, AP], [x, 1.5, z1], [x, 3.4, z1], [x, F, AP]]; addQuad(b, ...(x === x0 ? q : q.reverse()), basalt); handrail(b, [[x, F, AP], [x, 3.4, z1]], { h: .95, step: 3, rails: 2 }); } }
// Store doors on the low side.
for (const u of [-32, -25.5]) { const g = wallFrame('front', AP, u); bar(b, g, -1.5, 1.5, 1.2, 4.3, .03, .16, frame); panel(b, g, -1.3, 1.3, 1.2, 4.1, .17, 0x6d7f88); bar(b, g, -.03, .03, 1.2, 4.1, .17, .2, dark); bar(b, g, -1.9, 1.9, 4.35, 4.5, .03, .9, 0x97948b); }

// Three vaults over the sale floor.
const S = 10, arc = (c, k, up = 0, half = W / 2) => { const t = k / S * 2 - 1; return [c + t * half, SP + RISE * (1 - t * t) + up]; };
for (let i = 0; i < 3; i++) {
  const c = X0 + (i + .5) * W, x0 = c - W / 2, x1 = c + W / 2;
  rubble(n, x0, x1, F, F + 1.2, .0, .6, 1.6); panel(b, n, x0, x1, F + 1.2, SP, 0, white); for (const u of [-3.6, 3.6]) { bar(b, n, c + u - 1.5, c + u + 1.5, F, F + 3, .04, .18, frame); panel(b, n, c + u - 1.3, c + u + 1.3, F + .04, F + 2.85, .19, i === 1 ? 0x7f9ba4 : 0x7c8b90, i === 1 ? GLOW : 0); bar(b, n, c + u - .03, c + u + .03, F, F + 2.85, .19, .22, dark); }
  slab(x0, x1, SP - .1, SP, V - D, V, 0x858c8a); for (const z of [V - 1.8, V - 5]) slab(c - 4.6, c + 4.6, SP - .42, SP - .3, z - .12, z + .12, 0xfff0d2, GLOW);
  // Front: basalt piers, beam with lane names, glazed lunette.
  for (const x of i ? [x0] : [x0 + .4]) { addBox(b, x - .4, x + .4, F, SP, V - .7, V + .12, white); rubble(wallFrame('front', V + .13, x), -.44, .44, F, F + 2, 0, .5, .9); }
  addPolyFrustum(b, { cx: c, cz: V - .35, y0: F, y1: SP, r0: .2, r1: .2, sides: 10, hex: white }); addPolyFrustum(b, { cx: c, cz: V - .35, y0: F, y1: F + 1, r0: .27, r1: .27, sides: 10, hex: 0xa08438 });
  bar(b, f, x0, x1, SP - .75, SP + .35, 0, .22, rust); const names = [['자리돔', '뿔소라'], ['방어', '부시리'], ['참돔', '갈치']][i]; for (const s of BOTH) signText(b, f, names[s > 0 ? 1 : 0], c + s * 3.6, SP - .56, .72, { d: .24, bucket: GLOW, gap: .34, hex: 0xebe4d2 });
  for (let k = 0; k < S; k++) { const [a, ya] = arc(c, k), [e, ye] = arc(c, k + 1), [ia, ja] = arc(c, k, -.62, W / 2 - .6), [ie, je] = arc(c, k + 1, -.62, W / 2 - .6), y0 = SP + .35, m = (k + k + 1) / 2;
    if (ye > y0 || ya > y0) { addQuad(b, f(ia, Math.max(ja, y0), .02), f(ie, Math.max(je, y0), .02), f(e, Math.max(ye, y0), .02), f(a, Math.max(ya, y0), .02), white); if (Math.max(ja, je) > y0) addQuad(b, f(ia, y0, -.12), f(ie, y0, -.12), f(ie, Math.max(je, y0), -.12), f(ia, Math.max(ja, y0), -.12), m < 5 === (i % 2 > 0) ? jitter(b, 0x86a2a8, .1) : jitter(b, glass, .15), m < 5 === (i % 2 > 0) ? GLOW : 0); if (k && ja > y0) bar(b, f, ia - .05, ia + .05, y0, ja + .05, -.12, .04, frame); }
    // Sheet roof, 1.1 m eaves front and back.
    const Z = V + 1.2, [ua, va] = arc(c, k, .16), [ue, ve] = arc(c, k + 1, .16); for (let j = 0; j < 4; j++) { const z0 = Z - j * Z / 2, z1 = z0 - Z / 2; addQuad(b, [ua, va, z0], [ue, ve, z0], [ue, ve, z1], [ua, va, z1], jitter(b, roofC, .06)); }
    for (const s of BOTH) { const q = [[ua, va - .42, s * Z], [ue, ve - .42, s * Z], [ue, ve + .05, s * Z], [ua, va + .05, s * Z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); const t = [[ua, va - .3, s * V], [ue, ve - .3, s * V], [ue, ve - .3, s * Z], [ua, va - .3, s * Z]]; addQuad(b, ...(s > 0 ? t : t.reverse()), 0x868b88); }
    { const y1 = SP - .2; addQuad(b, r(-e, y1, .02), r(-a, y1, .02), r(-a, ya, .02), r(-e, ye, .02), white); } }
  bar(b, f, c - 5.7, c + 5.7, SP + 1.45, SP + 1.53, -.12, .03, frame);
  for (const z of [-9, 3]) { addPolyFrustum(b, { cx: c, cz: z, y0: SP + RISE, y1: SP + RISE + .75, r0: .55, r1: .55, sides: 10, hex: grey }); addPolyFrustum(b, { cx: c, cz: z, y0: SP + RISE + .75, y1: SP + RISE + 1.1, r0: .9, r1: .2, sides: 10, hex: light }); }
  // Live tanks: round tubs with sea water, and a feed pipe overhead.
  for (const [x, z, q, h] of [[c - 4.2, V - 3.4, 1.35, .95], [c + 4.2, V - 3.4, 1.35, .95], ...(i ? [[c + 1.4, V + 2.6, .95, .8]] : [])]) round(x, F, z, q, h, i === 1 ? 0x2f6078 : 0x3a5f6e);
  addStrut(b, [x0 + .5, F + 3.6, V - 3.4], [x1 - .1, F + 3.6, V - 3.4], .07, 0x9aa19f); for (const s of BOTH) addStrut(b, [c + s * 4.2, F + 3.6, V - 3.4], [c + s * 4.2, F + 1.2, V - 3.4], .05, 0x9aa19f);
  // Back and valley gutters.
  rubble(r, -x1, -x0, F - 1.5, F + 1.6, 0, .75, 2); for (const u of [-3.4, 3.4]) curtainWall(b, r, -c + u - 2, -c + u + 2, F + 2.6, F + 4.4, { cols: 3, rows: 1, glass, frame, lit: .3, d: .05, bar: .07, depth: .1 }); panel(b, r, -x1, -x0, F + 1.6, SP - .1, .02, white);
}
slab(X1 - .5, X1 + .1, F, SP + .3, V - D, V + .12, white);
{ rubble(L, -V, V - D, F, F + 1.6, .02, .55, 1.4); panel(b, L, -V, V - D, F + 1.6, SP + .1, .02, white); bar(b, L, -V, V + .1, SP - .1, SP + .22, .02, .3, 0x868b88); for (const u of [-13.5, -7, -.5, 6]) curtainWall(b, L, u - 1.7, u + 1.7, F + 2.6, F + 4.4, { cols: 2, rows: 1, glass, frame, lit: .35, d: .05, bar: .07, depth: .12 }); }

// Ice tower on the stepped side, with a covered chute to the dock.
{ const T = F + 12.2, x1 = 27, z0 = -7.6, z1 = 12.8, c = (X1 + x1) / 2, h = (x1 - X1) / 2, M = F + 7.6; addBox(b, X1, x1, F, M, .1, z1, white); addBox(b, X1, 19.8, 0, M, z0, .1, white); addBox(b, X1 - .1, x1 + .15, M, M + .3, .1, z1 + .15, 0x868b88); addBox(b, X1 - .1, 19.8, M, M + .3, z0 - .15, .1, 0x868b88);
  addQuad(b, [27, 0, .1], [19.8, 0, z0], [19.8, M, z0], [27, M, .1], white); addTri(b, [19.8, M + .3, .1], [27.1, M + .3, .1], [19.8, M + .3, z0 - .15], 0x868b88); addQuad(b, [27.15, M, .1], [19.8, M, z0 - .15], [19.8, M + .3, z0 - .15], [27.15, M + .3, .1], 0x868b88); { const w = Math.hypot(7.2, 7.7), d = (u, y, o) => [27 - 7.2 * u / w + .73 * o, y, .1 - 7.7 * u / w - .68 * o]; rubble(d, 0, w, F - 2.6, F + 1.6, .02, .7, 1.8); curtainWall(b, d, 3, 7.5, F + 2.4, F + 3.9, { cols: 3, rows: 1, glass, frame, lit: .3, d: .03, bar: .07, depth: .1 }); } addBox(b, 9, 19, M, T, -6, 6, white); addBox(b, 8.8, 19.2, T, T + .35, -6.2, 6.2, roofC);
  const g = wallFrame('front', 6, 14), q = wallFrame('right', 19), e = wallFrame('front', z1, c), k = wallFrame('right', x1); for (const [w, a] of [[g, 5], [q, 6]]) for (let i = 0; i < 6; i++) panel(b, w, -a + i * a / 3 + .04, -a + (i + 1) * a / 3 - .04, M + .3, T - .05, .03, jitter(b, 0xa5aaa6, .05));
  signText(b, g, '얼음', 0, T - 2.9, 2.1, { d: .06, hex: 0x35617a, w: .15, gap: .2 }); signText(b, q, '모슬포항', 0, T - 2.6, 1.6, { d: .06, hex: 0x35617a, w: .13, gap: .25 });
  // Chute: a boxed screw conveyor on legs.
  const A = [21.5, M + .2, 11.5], B = [31.5, F + 6.2, 20]; addStrut(b, A, B, .42, 0x9a7d3b); addStrut(b, B, [B[0], F + 3.2, B[2]], .3, 0x9a7d3b); for (const s of BOTH) addStrut(b, [28 + s * .7, F, 17], [28, F + 6.4, 17], .09, grey); addBox(b, 20.6, 22.4, M + .3, M + 1.6, 10.6, 12.4, 0xa5aaa6);
  rubble(e, -h, h, F, F + 1.2, .02, .6, 1.5); for (const u of [-6, .4]) { bar(b, e, u - 1.6, u + 1.6, F, F + 3.1, .05, .2, frame); panel(b, e, u - 1.4, u + 1.4, F + .05, F + 2.95, .21, 0x7f8f95); } curtainWall(b, e, -h + 1, h - 1, F + 4.4, F + 6.4, { cols: 7, rows: 1, glass, frame, lit: .45, d: .03, bar: .07, depth: .12 }); bar(b, e, -h, h, F + 3.7, F + 3.9, 0, .5, rust);
  rubble(k, -12.8, -.1, F - 1.2, F + 1.6, .02, .7, 1.8); for (const u of [-9.6, -3.6]) { curtainWall(b, k, u - 1.8, u + 1.8, F + 2.4, F + 3.9, { cols: 2, rows: 1, glass, frame, lit: .3, d: .03, bar: .07, depth: .1 }); curtainWall(b, k, u - 1.8, u + 1.8, F + 5, F + 6.4, { cols: 2, rows: 1, glass, frame, lit: .3, d: .03, bar: .07, depth: .1 }); }
  // Loading canopy over the front strip.
  slab(X1 + .1, 36.7, F + 5, F + 5.3, 12.9, 18.6, 0x868b88); bar(b, wallFrame('front', 18.6), X1 + .1, 36.7, F + 4.85, F + 5.45, 0, .08, rust); for (const x of [15, 23.4, 36.2]) addPolyFrustum(b, { cx: x, cz: 18, y0: F, y1: F + 5, r0: .17, r1: .17, sides: 10, hex: white }); addPolyFrustum(b, { cx: 36.2, cz: 13.3, y0: F, y1: F + 5, r0: .17, r1: .17, sides: 10, hex: white }); for (const x of [11, 19, 32]) slab(x - 1.8, x + 1.8, F + 4.86, F + 5, 15.6, 15.9, 0xfff0d2, GLOW); }
// Name in letters standing on the beam of the middle vault.
{ const g = wallFrame('front', V + 1.3, X0 + 1.5 * W); signText(b, g, '모슬포항 위판장', 0, SP + 3.85, 1.7, { d: 0, bucket: GLOW, gap: .22, hex: 0xe9e3d3, w: .16 }); bar(b, g, -7.4, 7.4, SP + 3.55, SP + 5.8, -.18, -.02, 0x2f5269); panel(b, wallFrame('back', -(V + 1.1), X0 + 1.5 * W), -7.4, 7.4, SP + 3.55, SP + 5.8, 0, 0x4a5a63); for (const u of [-6.5, -3.2, 3.2, 6.5]) addStrut(b, g(u, SP + 2.2, -.3), g(u, SP + 5.4, -.12), .05, dark); }

// Yellowtail on a basalt plinth beside the steps.
{ const cx = 14.8, cz = AP + 4.2, y0 = 3; addPolyFrustum(b, { cx, cz, y0: y0 - 1.6, y1: y0 + 1.9, r0: 1.7, r1: 1.35, sides: 9, hex: basalt }); addPolyFrustum(b, { cx, cz, y0: y0 + 1.9, y1: y0 + 2.1, r0: 1.5, r1: 1.4, sides: 9, hex: light }); signText(b, wallFrame('front', 1.5, cx, cz), '방어', 0, y0 + 1, .6, { d: .06, hex: 0xc9c5b6, gap: .2 });
  const N = 14, S2 = 10, y = y0 + 4.1, len = 6.2, R = t => 1.02 * Math.sin(Math.PI * Math.min(1, t * 1.02 + .02)) ** .72 * (1 - .34 * t) + .07, P = (i, k) => { const t = i / N, a = k / S2 * 2 * Math.PI, q = R(t); return [cx - len / 2 + t * len, y + .5 * Math.sin(t * 2.6) - .35 + Math.sin(a) * q, cz + Math.cos(a) * q * .5 + .25 * Math.sin(t * 5)]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < S2; k++) { const v = Math.sin((k + .5) / S2 * 2 * Math.PI); addQuad(b, P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), v > .5 ? 0x36586b : v > .1 ? 0x52798a : v > -.4 ? (v > -.2 ? 0xa88f43 : 0x9fa7a4) : 0xb4b5ab); }
  const T = q => { const p = q.map(([t, h, w = 0]) => [cx - len / 2 + t * len, y + .5 * Math.sin(t * 2.6) - .35 + h, cz + .25 * Math.sin(Math.min(t, 1) * 5) + w]); for (let i = 1; i < p.length - 1; i++) { addTri(b, p[0], p[i], p[i + 1], 0xa08639); addTri(b, p[0], p[i + 1], p[i], 0xa08639); } }; T([[.97, 0], [1.2, -1.25], [1.09, 0], [1.2, 1.25]]); T([[.38, .95], [.62, .75], [.9, .2], [.92, .5], [.6, 1.05], [.44, 1.4]]); T([[.6, -.6], [.9, -.15], [.88, -.4], [.64, -1]]); T([[.26, -.2, .5], [.44, -.45, .75], [.3, -.42, .52]]);
  for (const s of BOTH) { const x = cx - len / 2 + .75, g = wallFrame(s > 0 ? 'front' : 'back', 0, x, cz + s * .39 + .1); for (let k = 0; k < 8; k++) addTri(b, g(0, y + .1, .06), g(.13 * Math.cos(k * Math.PI / 4), y + .1 + .13 * Math.sin(k * Math.PI / 4), .05), g(.13 * Math.cos((k + 1) * Math.PI / 4), y + .1 + .13 * Math.sin((k + 1) * Math.PI / 4), .05), 0x2c3336); } addPolyFrustum(b, { cx, cz, y0: y0 + 2.1, y1: y0 + 3.6, r0: .22, r1: .16, sides: 8, hex: grey }); }
// Crates, net piles, lamps.
for (const [x, z, k, hex] of [[-17.5, 20.8, 5, 0x3c667f], [-16.4, 20.9, 3, 0x3c667f], [-3, 21, 4, 0x9d957f], [1.4, 21, 5, 0x3c667f], [17.5, 15, 5, 0x9d957f], [18.6, 15.1, 3, 0x3c667f], [34, 14.5, 4, 0x3c667f]]) for (let j = 0; j < k; j++) addBox(b, x - .44, x + .44, F + .02 + j * .3, F + .29 + j * .3, z - .31, z + .31, jitter(b, hex, .12));
for (const [x, hex] of [[-32, 0x3b6158], [-25, 0x35566c]]) for (let k = 0; k < 3; k++) addPolyFrustum(b, { cx: x + k * .7 - .7, cz: AP - 1.7 + (k % 2) * .25, y0: F, y1: F + .6 + (k % 2) * .25, r0: 1, r1: .35, sides: 8, hex: jitter(b, hex, .1) });
for (const x of [-20, 1, 34.5]) { addPolyFrustum(b, { cx: x, cz: AP - .5, y0: F, y1: F + 5.4, r0: .09, r1: .06, sides: 7, hex: grey }); addStrut(b, [x, F + 5.3, AP - .5], [x, F + 5.5, AP + .7], .045, grey); slab(x - .14, x + .14, F + 5.42, F + 5.53, AP + .5, AP + 1.1, 0xffeccb, GLOW); }
await finishModel(b, id, { fine: 1, quantum: .002 });
