// Suncheon Bus Terminal, Jangcheon 3-gil 13. The plan is the mapped slab at
// 34.94759 N, 127.49137 E: 80 x 19.5 m, 12.5 m high in the building record,
// with the bus yard on its south-east side. Express and intercity buses share
// it since 2008. Facade, shop order and platform canopy are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2008, [.62, .52, .36]), id = 'terminal-suncheon', G = 2.5;   // floor 1 m above the pivot terrain, yOff -1.5: the ground rises to the yard
const tile = 0xb5aa97, tileD = 0x93897a, white = 0xc7c7c0, frame = 0x5c6468, glass = 0x4a5f68, base = 0x746c62, green = 0x37634f, blue = 0x2f557a, red = 0x86402f, brown = 0x6b5140, amber = 0x9b7436;
const X = 40, Z = 9.75, F2 = G + 4.6, F3 = F2 + 3.5, T = F3 + 3.5, TOP = T + .9;
const front = wallFrame('front', Z), back = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);

// Tiled wall with ribbon windows on the two upper floors.
function upper(f, U, n, { from = F2, fins = true, lit = .22 } = {}) {
  const w = 2 * U / n;
  panel(b, f, -U, U, from, T + .1, 0, tile);
  for (let y = from + .5; y < T; y += .5) panel(b, f, -U, U, y, y + .018, .004, tileD);
  for (let k = 0; k < n; k++) for (const y of [F2, F3]) { if (y < from - .1) continue;
    const a = -U + k * w + .5, c = a + w - 1;
    panel(b, f, a, c, y + 1, y + 2.75, .01, 0x363e42);
    for (let m = 0; m < 4; m++) { const g = (c - a) / 4, on = b.rng() < lit; panel(b, f, a + m * g + .04, a + (m + 1) * g - .04, y + 1.06, y + 2.69, .02, jitter(b, glass, .22), on ? GLOW : 0); }
    bar(b, f, a, c, y + 2.18, y + 2.23, .02, .06, frame); bar(b, f, a - .08, c + .08, y + .9, y + 1, 0, .15, white); bar(b, f, a - .08, c + .08, y + 2.75, y + 2.84, 0, .12, tileD);
    if ((k * 7 + (y > F2 ? 3 : 0)) % 5 === 1) { bar(b, f, a + .3, a + 1.2, y + .08, y + .72, .1, .45, 0xa3a6a2); panel(b, f, a + .36, a + .86, y + .14, y + .66, .46, 0x5f6566); } }
  if (fins) for (let k = 0; k <= n; k++) { const u = -U + k * w; bar(b, f, Math.max(-U, u - .24), Math.min(U, u + .24), from, T, 0, .28, tileD); }
  bar(b, f, -U - .3, U + .3, T, TOP - .1, -.3, .34, white); bar(b, f, -U - .36, U + .36, TOP - .1, TOP, -.35, .42, tileD);
  panel(b, f, -U, U, T + .26, T + .5, .35, green);
}
upper(front, X, 16); upper(back, X, 16); upper(left, Z, 4, { from: G + .5, fins: false }); upper(right, Z, 4, { from: G + .5, fins: false });
for (const f of [left, right]) { bar(b, f, -Z, Z, 0, G + .7, 0, .08, base); for (const u of [-6.6, -2.2, 2.2]) curtainWall(b, f, u - 1.4, u + 1.4, G + 1.4, G + 3.4, { cols: 2, rows: 1, glass, frame, lit: .3, d: .02, bar: .06, depth: .08 });
  bar(b, f, 5.6, 7, G, G + 2.3, 0, .1, 0x6d6a5e); bar(b, f, 5.3, 7.3, G + 2.5, G + 2.62, 0, .8, white); }
addQuad(b, [-X, T + .1, Z], [X, T + .1, Z], [X, T + .1, -Z], [-X, T + .1, -Z], 0x7d7f78);

// Street side: waiting-hall doors in the middle, small shops either side.
const N = 16, W = 2 * X / N;
const shops = [['분식', red], ['약국', green], ['식당', brown], ['과일', green], ['매점', blue], null, null, null, null, null, null, ['빵', brown], ['국밥', red], ['꽃', green], ['식당', amber], ['여행사', blue]];
panel(b, front, -X, X, 0, F2, 0, tileD); bar(b, front, -X, X, 0, G + .02, 0, .2, base);
for (let k = 0; k < N; k++) {
  const a = -X + k * W + .22, c = a + W - .44, m = (a + c) / 2, s = shops[k];
  if (s) {
    curtainWall(b, front, a, c, G + .5, G + 2.7, { cols: 3, rows: 1, glass, frame, lit: .6, d: .03, bar: .06, depth: .08 }); bar(b, front, a, c, G + .02, G + .5, 0, .07, base);
    bar(b, front, m - .02, m + 1.5, G + .02, G + 2.62, .05, .1, frame); panel(b, front, m + .1, m + 1.38, G + .14, G + 2.5, .11, 0x86989b, GLOW); bar(b, front, m + .2, m + .26, G + 1, G + 1.6, .11, .18, 0xb3b5b0);
    bar(b, front, a, c, G + 2.95, G + 3.95, 0, .22, s[1]); signText(b, front, s[0], m, G + 3.14, .62, { d: .24, bucket: GLOW, gap: .4, hex: 0xe6e1d2 });
    // Striped awning above the shop window.
    for (let i = 0; i < 8; i++) { const p = a + i * (c - a) / 8, q = a + (i + 1) * (c - a) / 8, h = i % 2 ? white : s[1];
      addQuad(b, front(p, G + 2.55, 1.35), front(q, G + 2.55, 1.35), front(q, G + 2.92, .12), front(p, G + 2.92, .12), h); addQuad(b, front(q, G + 2.55, 1.35), front(p, G + 2.55, 1.35), front(p, G + 2.92, .12), front(q, G + 2.92, .12), shade(h, .6)); panel(b, front, p, q, G + 2.36, G + 2.55, 1.35, h); }
    // Goods on low stands.
    if (k === 3 || k === 13) for (let i = 0; i < 4; i++) { const x = a + .25 + i * .5; if (x > m - .2) break; bar(b, front, x, x + .45, G, G + .5, .25, .85, brown); for (let j = 0; j < 2; j++) addBlob(b, { x: x + .22, y: G + .56, z: Z + .4 + j * .3, rx: .2, ry: .12, rz: .16, midHex: [0xa8622c, 0xa83c2c, 0x5d7a3c, 0xb08a3c][(i + j) % 4], jit: .2, seed: 9 * k + i + j * 3 }); }
  } else {
    curtainWall(b, front, a, c, G + .02, G + 3.4, { cols: 4, rows: 1, glass, frame, lit: .75, d: .03, bar: .06, depth: .1 });
    if (k % 2) { bar(b, front, m - 1.6, m + 1.6, G, G + 2.7, .05, .5, frame); for (const [p, q] of [[-1.45, -.04], [.04, 1.45]]) { panel(b, front, m + p, m + q, G + .1, G + 2.35, .52, 0x8ea1a3, GLOW); } for (const p of [-.18, .18]) bar(b, front, m + p - .025, m + p + .025, G + .8, G + 1.5, .52, .62, 0xb9bbb6); }
  }
  bar(b, front, a - .3, a + .06, G, F2 - .35, 0, .3, white);
}
bar(b, front, X - .28, X, G, F2 - .35, 0, .3, white); bar(b, front, -X, X, F2 - .4, F2, 0, .36, white);
// Entrance canopy and the terminal name above it.
const ex0 = -X + 5 * W - .3, ex1 = -X + 11 * W + .3, eu = (ex0 + ex1) / 2;
addBox(b, ex0, ex1, G + 3.55, G + 4.35, Z + .1, Z + 5.2, white, 0, { bottom: true }); { const g = wallFrame('front', Z + 5.2); bar(b, g, ex0 + .1, ex1 - .1, G + 3.68, G + 4.22, 0, .06, green); signText(b, g, '순천종합버스터미널', eu, G + 3.74, .42, { d: .09, bucket: GLOW, gap: .5 }); }
for (let k = 0; k < 7; k++) { const x = ex0 + .8 + k * (ex1 - ex0 - 1.6) / 6; addPolyFrustum(b, { cx: x, cz: Z + 4.6, y0: 0, y1: G + 3.55, r0: .17, r1: .17, sides: 10, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: Z + 4.6, y0: G, y1: G + .5, r0: .24, r1: .24, sides: 10, hex: base });
  if (k < 6) for (const z of [1.7, 3.4]) addBox(b, x + 1.4, x + 3.5, G + 3.5, G + 3.55, Z + z - .07, Z + z + .07, 0xe9dcc0, GLOW, { bottom: true, top: false }); }
// Roof letters on a frame.
{ const g = wallFrame('front', Z - .6), y = TOP + .5; signText(b, g, '순천종합버스터미널', eu, y, 2.1, { d: 0, hex: 0x4f8a6c, bucket: GLOW, gap: .28, w: .12 });
  for (const v of [.35, 1.6]) bar(b, g, eu - 11.6, eu + 11.6, y + v, y + v + .07, -.14, -.06, frame);
  for (let k = 0; k <= 10; k++) { const u = eu - 11.4 + k * 2.28; addStrut(b, g(u, T, -.12), g(u, y + 1.9, -.12), .04, frame); if (k % 2) addStrut(b, g(u, T, -1.7), g(u, y + 1.6, -.12), .04, frame); } }
// Blade sign at the street corner.
{ const x = -X + .1; addBox(b, x - .1, x + .35, F2 + .2, T - .3, Z + .3, Z + 1.7, blue, 0, { bottom: true });
  for (const s of BOTH) { const g = s < 0 ? wallFrame('left', .1, x, Z + 1) : wallFrame('right', .35, x, Z + 1); [...'터미널'].forEach((c, i) => signText(b, g, c, 0, T - 1.9 - i * 1.55, 1.05, { d: .02, bucket: GLOW })); } }

// Front pavement with steps and a ramp down to the lower street.
const PZ = Z + 6.4;
addBox(b, -X, X, 0, G - .04, Z, PZ, 0x76716a); paving(b, -X + .1, X - .1, Z + .22, PZ - .32, G - .005, { size: 2, hex: 0x979187, bed: false }); addBox(b, -X, X, G - .04, G + .02, PZ - .3, PZ, 0xa7a499);
for (let i = 0; i < 8; i++) addBox(b, -X, X, 0, G - .28 * (i + 1), PZ + i * .34, PZ + (i + 1) * .34, i % 2 ? 0x8b867c : 0x959086);
for (const x of [-32, -16, -5, 5, 16, 32]) handrail(b, [[x, G, PZ - .1], [x, G - 2, PZ + 2.45]], { h: .9, step: 1.3, rails: 2 });
addBox(b, -X + 1, X - 1, G, G + .02, PZ - 1.1, PZ - .8, 0xa38843);
let seed = 21;
for (const x of [-36, -20, 20, 36]) { addBox(b, x - 1.5, x + 1.5, G, G + .5, PZ - 2.7, PZ - 1.5, 0x8a867c); for (let k = 0; k < 3; k++) addBlob(b, { x: x - .9 + k * .9, y: G + .72, z: PZ - 2.1, rx: .55, ry: .36, rz: .45, midHex: k % 2 ? 0x45573d : 0x526244, jit: .3, seed: seed += 9 }); }
for (const x of [-28, 28]) { for (let k = 0; k < 4; k++) addBox(b, x - 1, x + 1, G + .42, G + .46, PZ - 2.4 + k * .13, PZ - 2.29 + k * .13, 0x7c6047, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .04, x + s * .8 + .04, G, G + .42, PZ - 2.38, PZ - 1.9, frame); }
{ const x = 12.5, g = wallFrame('front', PZ - .4, x); addBox(b, x - .05, x + .05, G, G + 2.7, PZ - .5, PZ - .4, frame); bar(b, g, -.55, .55, G + 2.15, G + 2.7, -.1, .03, amber); signText(b, g, '택시', 0, G + 2.27, .32, { d: .045 }); }

// Yard side: glazed waiting hall, platforms under a long canopy, gate boards.
panel(b, back, -X, X, 0, F2, 0, tileD); bar(b, back, -X, X, 0, G + .15, 0, .12, base);
for (let k = 0; k < N; k++) { const a = -X + k * W + .25, c = a + W - .5; bar(b, back, a - .25, a + .02, G, F2 - .3, 0, .22, white);
  if (k > 1 && k < 14) curtainWall(b, back, a, c, G + .2, G + 3, { cols: 4, rows: 1, glass, frame, lit: .7, d: .02, bar: .06, depth: .08 });
  else { panel(b, back, a, c, G + .2, G + 3, .02, 0x7d8483); for (let y = G + .5; y < G + 3; y += .34) panel(b, back, a, c, y, y + .04, .03, 0x646b6b); } }
const PB = 17.2, cy = G + 4.2;   // distance of the canopy edge behind the pivot
addBox(b, -34.4, 34.4, 0, G + .15, -16, -Z, 0x827d74); paving(b, -34.3, 34.3, -15.6, -Z - .15, G + .17, { size: 2.2, hex: 0x938e85, bed: false }); addBox(b, -34.4, 34.4, G + .1, G + .18, -16, -15.6, 0xa38843);
addQuad(b, [-35, cy - .1, -Z], [35, cy - .1, -Z], [35, cy + .55, -PB], [-35, cy + .55, -PB], 0x7f8d8c); addQuad(b, [-35, cy + .4, -PB], [35, cy + .4, -PB], [35, cy - .25, -Z], [-35, cy - .25, -Z], 0xa9aba5);
for (let k = 0; k <= 36; k++) { const x = -35 + k * 70 / 36; addStrut(b, [x, cy - .07, -Z], [x, cy + .58, -PB], .04, 0x6d7a7a); }
for (const s of BOTH) { const x = s * 35, q = [[x, cy - .25, -Z], [x, cy + .4, -PB], [x, cy + .56, -PB], [x, cy - .09, -Z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); }
{ const g = wallFrame('back', PB); bar(b, g, -35, 35, cy + .1, cy + .75, -.1, .08, white); bar(b, g, -35, 35, cy + .1, cy + .2, .08, .11, green);
  const gates = ['서울', '부산', '광주', '여수', '목포', '대전', '인천', '대구', '진주', '전주', '벌교', '구례'];
  gates.forEach((t, k) => { const u = -33 + k * 6; bar(b, g, u - 1.15, u + 1.15, cy - .62, cy + .06, -.12, .06, k % 3 ? green : blue); signText(b, g, t, u, cy - .5, .44, { d: .08, bucket: GLOW, gap: .3 });
    for (const v of [-1, 1]) addStrut(b, g(u + v, cy + .05, -.03), g(u + v, cy + .3, -.03), .03, frame);
    if (k < 11) { const x = -(u + 3); addBox(b, x - .13, x + .13, G + .1, cy + .3, -15.2, -14.94, white); addBox(b, x - .17, x + .17, G + .15, G + 1.1, -15.24, -14.9, 0xa38843); addStrut(b, [x, cy - .6, -15.07], [x, cy + .4, -16.9], .06, white); addStrut(b, [x, cy - .6, -15.07], [x, cy + .05, -12.6], .06, white);
      addBox(b, x + .5, x + 2.3, cy - .08, cy - .03, -12.6, -12.45, 0xe9dcc0, GLOW, { bottom: true, top: false });
      for (let j = 0; j < 4; j++) { const p = x - 2.6 + j * .56; addBox(b, p, p + .46, G + .55, G + .6, -11.2, -10.75, 0x4f6d7c, 0, { bottom: true }); addBox(b, p, p + .46, G + .6, G + 1, -10.8, -10.75, 0x4f6d7c); } addBox(b, x - 2.6, x - .5, G + .48, G + .55, -11.02, -10.94, frame, 0, { bottom: true }); for (const p of [x - 2.4, x - .7]) addBox(b, p - .03, p + .03, G + .15, G + .48, -11.15, -10.8, frame); } }); }

// Three coaches waiting nose-in at the platforms. The yard is .35 m above the floor.
function coach(x, hex, stripe) {
  const y = G + .35, z1 = -17.6, z0 = z1 - 11.6, w = 1.24, box = (...a) => addBox(b, x + a[0], x + a[1], y + a[2], y + a[3], a[4], a[5], a[6], a[7] || 0, a[8] || {});
  box(-w, w, .38, 1.55, z0, z1, hex, 0, { bottom: true }); box(-w + .04, w - .04, 1.55, 2.75, z0 + .05, z1 - .1, 0x2f3b42); box(-w, w, 2.72, 3.22, z0, z1 - .16, hex, 0, { bottom: true }); box(-.8, .8, 3.22, 3.4, z0 + 3, z0 + 6, 0xb2b5b1);
  for (const s of BOTH) { const g = wallFrame(s < 0 ? 'left' : 'right', w, x, (z0 + z1) / 2); for (let k = 0; k < 8; k++) bar(b, g, -5.75 + k * 1.63, -5.67 + k * 1.63, y + 1.55, y + 2.72, -.05, 0, 0x20282c);
    panel(b, g, -5.8, 5.8, y + 1.05, y + 1.35, .006, stripe); panel(b, g, -5.8, 5.8, y + .86, y + .94, .006, stripe); for (let k = 0; k < 4; k++) panel(b, g, -2.6 + k * 1.3, -2.58 + k * 1.3, y + .42, y + 1.03, .008, 0x55595a);
    for (const v of [-3.6, 3.4]) { const p = i => { const a = i / 14 * 6.2832; return g(s * v + Math.cos(a) * .5, y + .5 + Math.sin(a) * .5, .015); }; for (let i = 0; i < 14; i++) { const o = g(s * v, y + .5, .015); b.pushTri(0, o, p(i), p(i + 1), [.025, .025, .027]); } const h = i => { const a = i / 8 * 6.2832; return g(s * v + Math.cos(a) * .26, y + .5 + Math.sin(a) * .26, .03); }; for (let i = 0; i < 8; i++) b.pushTri(0, g(s * v, y + .5, .03), h(i), h(i + 1), [.3, .3, .3]); }
    addBox(b, x + s * (w + .1), x + s * (w + .32), y + 1.7, y + 2.3, z1 + .05, z1 + .2, 0x2b3033, 0, { bottom: true }); addStrut(b, [x + s * (w - .1), y + 2.7, z1 - .1], [x + s * (w + .2), y + 2.3, z1 + .12], .03, 0x2b3033); }
  const n = wallFrame('front', 0, x, z1), r = wallFrame('back', 0, x, z0);
  panel(b, n, -w + .06, w - .06, y + 1.35, y + 2.8, .01, 0x2f4048); bar(b, n, -.02, .02, y + 1.35, y + 2.8, .01, .03, 0x23292c); bar(b, n, -w, w, y + .4, y + .72, 0, .1, 0x4c5153); for (const s of BOTH) panel(b, n, s * .92 - .22, s * .92 + .22, y + .82, y + 1.05, .012, 0xd8d3c0, GLOW);
  panel(b, r, -.95, .95, y + 1.7, y + 2.6, .01, 0x2f3b42); for (const s of BOTH) panel(b, r, s * 1.05 - .1, s * 1.05 + .1, y + .8, y + 1.4, .012, 0x7c2820); panel(b, r, -.8, .8, y + .6, y + 1.4, .01, shade(hex, .75));
}
coach(-15, 0xb9bab4, green); coach(-3, 0xb5b8b8, red); coach(15, 0xaeb4b8, blue);

// Roof plant, water tank, stair heads.
for (const [x, z, w, d, h] of [[-30, -3, 2.8, 2.6, 2.7], [22, -3, 2.8, 2.6, 2.7]]) { addBox(b, x - w, x + w, T, T + h, z - d, z + d, tile); addBox(b, x - w - .2, x + w + .2, T + h, T + h + .18, z - d - .2, z + d + .2, white); bar(b, wallFrame('front', d, x, z), -.45, .45, T + .1, T + 2.1, 0, .05, 0x676b66); }
addPolyFrustum(b, { cx: 30, cz: -4, y0: T, y1: T + 2.2, r0: 1.3, r1: 1.25, sides: 14, hex: 0x6f8797 }); addPolyFrustum(b, { cx: 30, cz: -4, y0: T + 2.2, y1: T + 2.6, r0: 1.25, r1: .4, sides: 14, hex: 0x6f8797 });
for (const x of [-22, -18.5, 8, 11.5, 15]) { addBox(b, x - 1.2, x + 1.2, T, T + 1.4, -5.6, -4, 0x9a9f9e); for (let y = T + .25; y < T + 1.2; y += .3) addBox(b, x - 1.23, x + 1.23, y, y + .1, -5.63, -3.97, 0x757c7c); }
await finishModel(b, id, { quantum: .002, fine: 1 });
