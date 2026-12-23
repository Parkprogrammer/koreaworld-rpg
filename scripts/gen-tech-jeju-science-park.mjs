// Office building on the main block of Jeju Science Park, Ara-dong, Jeju City.
// The T-shaped plan (60 by 24 m in front, 31 by 22 m behind) is the mapped
// outline south of the lane. Its operator lists rental floors from the basement
// to the fourth floor in buildings of this park; the slope leaves that basement
// open on the downhill side here. Facade, storey heights, lobby, roof and plaza
// are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(213, [.6, .56, .42]), id = 'tech-jeju-science-park';
const G = 6, FL = G + .35, S = 4, B = FL - 4.3, TOP = FL + 4 * S;   // ground at pivot, floor, storey, basement, roof
const alu = 0xb4b6b3, white = 0xcbc9c1, conc = 0xa09c93, basalt = 0x4f4e4b, dark = 0x3a3f42, glass = 0x415864, timber = 0x86664a;
const mix = (a, c, t) => a + (c - a) * t;
const D = [[-1.4, -0.1, 0.8, 1.6, 2.6, 3.7, 4.4, 5, 5.3], [-2.4, -1.2, -0.2, 0.6, 2, 3.3, 3.8, 4.6, 5.1], [-3.6, -3, -2.1, -0.7, 1.2, 2.7, 3.3, 3.9, 4.5], [-4.5, -4.4, -3.7, -2, 0, 1.8, 2.6, 3.1, 3.2], [-4.9, -4.9, -4.4, -3.1, -1.3, 0.5, 1.7, 2, 1.8], [-4.9, -4.9, -4.6, -3.7, -2.4, -0.8, 0.5, 0.7, 0.6], [-4.7, -5, -5.1, -4.3, -3.2, -1.8, -0.8, -0.6, -0.7], [-4.9, -5.5, -5.7, -4.8, -3.6, -2.5, -1.9, -1.9, -1.9]];
const ground = (x, z) => { const u = Math.min(7.99, Math.max(0, x / 10 + 4)), v = Math.min(6.99, Math.max(0, z / 10 + 3)), i = u | 0, j = v | 0; return Math.max(.05, G + mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j)); };
const front = wallFrame('front', 24.4), back = wallFrame('back', 0), left = wallFrame('left', 28.5, 0, 12.2), right = wallFrame('right', 31, 0, 12.2);
const sLeft = wallFrame('left', 16, 0, -10.7), sRight = wallFrame('right', 15, 0, -10.7), sBack = wallFrame('back', 21.4);

// One window: pane with a darker blind or a lit room, transom, thin frame.
function win(f, u0, u1, y0, y1, lit = .3, split = 2, bare = false) {
  const w = (u1 - u0) / split;
  for (let i = 0; i < split; i++) { const on = b.rng() < lit, a = u0 + i * w; panel(b, f, a, a + w, y0, y1, -.16, on ? shade(0x8a9a94, .8 + b.rng() * .4) : jitter(b, glass, .2), on ? GLOW : 0); if (b.rng() < .25) panel(b, f, a + .03, a + w - .03, mix(y0, y1, .45 + b.rng() * .3), y1, -.15, 0xa8aaa3); if (i) panel(b, f, a - .03, a + .03, y0, y1, -.13, dark); }
  if (bare) return; trimBox(f, u0, u1, y0, y1);
}
function trimBox(f, u0, u1, y0, y1, frame = true) {
  if (frame) for (const [a, c, d, e] of [[u0, u1, y0, y0 + .07], [u0, u1, y1 - .07, y1]]) panel(b, f, a, c, d, e, -.12, dark);
  addQuad(b, f(u0, y0, -.16), f(u1, y0, -.16), f(u1, y0, 0), f(u0, y0, 0), alu); addQuad(b, f(u0, y1, 0), f(u1, y1, 0), f(u1, y1, -.16), f(u0, y1, -.16), shade(alu, .6));
  addQuad(b, f(u0, y0, -.16), f(u0, y0, 0), f(u0, y1, 0), f(u0, y1, -.16), shade(alu, .8)); addQuad(b, f(u1, y0, 0), f(u1, y0, -.16), f(u1, y1, -.16), f(u1, y1, 0), shade(alu, .8));
}
// Ribbon floors: panel joints in the spandrels, windows, slim fins.
function ribbon(f, u0, u1, n, k0, k1, { fin = .5, tone = white, hang = 0 } = {}) {
  const w = (u1 - u0) / n;
  for (let k = k0; k < k1; k++) { const y = FL + k * S;
    for (let i = 0; i < n; i++) { const a = u0 + i * w; panel(b, f, a + .012, a + w - .012, y - (k === k0 ? hang : .85), y + .85, 0, jitter(b, tone, .05)); win(f, a, a + w, y + .85, y + S - .85, .28, 2, true); panel(b, f, a - .03, a + .03, y + .85, y + S - .85, -.13, dark);
      if ((i * 7 + k * 5) % 10 < fin * 10) for (const t of (i + k) % 2 ? [0, .24] : [0]) { const q = a + t * w; bar(b, f, q - .035, q + .035, y + .7, y + S - .7, 0, .42, alu); } }
    trimBox(f, u0, u1, y + .85, y + S - .85); }
  for (let i = 0; i < n; i++) panel(b, f, u0 + i * w + .012, u0 + (i + 1) * w - .012, FL + k1 * S - .85, TOP + .8, 0, jitter(b, tone, .05));
  for (let k = k0; k < k1; k++) bar(b, f, u0, u1, FL + k * S + .79, FL + k * S + .87, 0, .1, alu);
}
// Basalt base courses down into the slope, with openings where it stands free.
function base(f, u0, u1, y1, open = []) {
  panel(b, f, u0, u1, 0, y1, -.03, shade(basalt, .5)); const n = Math.round((u1 - u0) / 2.4), w = (u1 - u0) / n;
  for (let j = 0, y = y1; y > .4; j++, y -= .62) for (let i = 0; i <= n; i++) { const o = j % 2 * w / 2, a = Math.max(u0, u0 + i * w - o), c = Math.min(u1, u0 + (i + 1) * w - o), m = (a + c) / 2, p = f(m, 0); if (c - a < .2 || y < ground(p[0], p[2]) - .7 || open.some(([p, q]) => c > p - .1 && a < q + .1 && y > B + .5 && y - .62 < B + 3.4)) continue; panel(b, f, a + .015, c - .015, Math.max(0, y - .605), y - .015, .012, jitter(b, basalt, .2)); }
  for (const [p, q] of open) { const m = Math.round((q - p) / 2.6); for (let i = 0; i < m; i++) win((u, y, d = 0) => f(u, y, d + .2), mix(p, q, i / m) + .06, mix(p, q, (i + 1) / m) - .06, B + .5, B + 3.3, .4); bar(b, f, p - .1, q + .1, B + 3.3, B + 3.5, 0, .22, conc); bar(b, f, p - .1, q + .1, B + .38, B + .5, 0, .22, conc); for (let i = 0; i <= m; i++) bar(b, f, mix(p, q, i / m) - .1, mix(p, q, i / m) + .1, B + .4, B + 3.4, -.02, .2, conc); }
}

// Front bar. Lobby bay on the uphill side; a recessed ground floor beside it.
const L0 = 13.5, L1 = 25.5;
base(front, -28.5, 31, FL, [[-26, -7.5]]); base(left, -12.2, 12.2, FL, [[-9.6, 9.6]]); base(right, -12.2, 12.2, FL); base(back, -31, -15, FL); base(back, 16, 28.5, FL);
ribbon(front, -28.5, L0, 14, 1, 4, { hang: .5 }); ribbon(front, L1, 31, 2, 1, 4, { hang: .5 }); ribbon(left, -12.2, 12.2, 8, 1, 4, { hang: .5 }); ribbon(right, -12.2, 12.2, 8, 0, 4, { hang: 0, fin: .35 });
ribbon(back, -31, -15, 5, 0, 4, { hang: 0, fin: .2 }); ribbon(back, 16, 28.5, 4, 0, 4, { hang: 0, fin: .2 });
{ // recessed ground floor behind round columns
  const f = wallFrame('front', 21.6), l = wallFrame('left', 26, 0, 12.2); const n = 12, w = (L0 + 26) / n;
  for (let i = 0; i < n; i++) win((u, y, d = 0) => f(u, y, d + .16), -26 + i * w + .05, -26 + (i + 1) * w - .05, FL + .25, FL + S - .75, .55); panel(b, f, -26, L0, FL, FL + .25, .02, dark); panel(b, f, -26, L0, FL + S - .75, FL + S - .4, .02, conc); for (let i = 0; i <= n; i++) bar(b, f, -26 + i * w - .05, -26 + i * w + .05, FL, FL + S - .5, 0, .12, dark);
  for (let i = 0; i < 7; i++) win((u, y, d = 0) => l(u, y, d + .16), -12.2 + i * 3.08 + .05, -12.2 + (i + 1) * 3.08 - .05, FL + .25, FL + S - .75, .4); panel(b, l, -12.2, 9.4, FL, FL + .25, .02, dark); panel(b, l, -12.2, 9.4, FL + S - .75, FL + S - .4, .02, conc);
  addQuad(b, [-28.5, FL + .01, 24.4], [L0, FL + .01, 24.4], [L0, FL + .01, 21.6], [-28.5, FL + .01, 21.6], 0x8d897f); addQuad(b, [-28.5, FL + .01, 21.6], [-26, FL + .01, 21.6], [-26, FL + .01, 0], [-28.5, FL + .01, 0], 0x8d897f);
  addQuad(b, [-28.5, FL + S - .5, 21.6], [L0, FL + S - .5, 21.6], [L0, FL + S - .5, 24.4], [-28.5, FL + S - .5, 24.4], timber); addQuad(b, [-28.5, FL + S - .5, 0], [-26, FL + S - .5, 0], [-26, FL + S - .5, 21.6], [-28.5, FL + S - .5, 21.6], timber);
  for (let i = 0; i < 8; i++) addPolyFrustum(b, { cx: -28.1 + i * 5.85, cz: 24, y0: FL, y1: FL + S - .5, r0: .26, r1: .26, sides: 10, hex: conc, capTop: false }); for (const z of [2, 9.5, 17]) addPolyFrustum(b, { cx: -28.1, cz: z, y0: FL, y1: FL + S - .5, r0: .26, r1: .26, sides: 10, hex: conc, capTop: false });
  handrail(b, [[8.9, FL, 24.3], [-28.4, FL, 24.3], [-28.4, FL, .2]], { h: 1.1, step: 3.4, rails: 3, hex: 0x6f7679 });
  addBox(b, -28.5, -26, FL + .02, FL + S - .5, -.02, .2, conc);
}
{ // lobby: four storeys of glass set between basalt cheeks, canopy, doors
  const f = wallFrame('front', 23.6), n = 6, w = (L1 - L0) / n;
  for (let k = 0; k < 8; k++) for (let i = 0; i < n; i++) { const on = k < 2 || b.rng() < .35, y = FL + k * 2; panel(b, f, L0 + i * w, L0 + (i + 1) * w, y, y + 2, 0, on ? shade(0x8c9b95, .85 + b.rng() * .3) : jitter(b, glass, .18), on ? GLOW : 0); }
  for (let i = 0; i <= n; i++) bar(b, f, L0 + i * w - .05, L0 + i * w + .05, FL, TOP, 0, .22, alu); for (let k = 1; k < 8; k++) bar(b, f, L0, L1, FL + k * 2 - .04, FL + k * 2 + .04, 0, .12, k % 2 ? dark : alu); bar(b, f, L0, L1, TOP - .3, TOP + .8, -.02, .78, white);
  for (const [u0, u1] of [[L0 - .7, L0], [L1, L1 + .7]]) for (let j = 0; j < 27; j++) { const y = FL + j * .62; if (y < TOP + .8) bar(b, front, u0, u1, y + .01, Math.min(TOP + .8, y + .605), -.82, .5, jitter(b, basalt, .18)); }
  for (const u of [18.1, 19.6]) { panel(b, f, u, u + 1.4, FL + .05, FL + 2.5, .06, 0x9fb1ae, GLOW); for (const k of [u, u + 1.33]) bar(b, f, k, k + .07, FL, FL + 2.55, .05, .16, dark); bar(b, f, u, u + 1.4, FL + 2.5, FL + 2.58, .05, .16, dark); }
  addBox(b, L0 + .3, L1 - .3, FL + 3.1, FL + 3.4, 23.6, 27.9, white, 0, { bottom: true }); addQuad(b, [L0 + .5, FL + 3.09, 23.7], [L1 - .5, FL + 3.09, 23.7], [L1 - .5, FL + 3.09, 27.7], [L0 + .5, FL + 3.09, 27.7], timber); for (const x of [L0 + 1, L1 - 1]) addPolyFrustum(b, { cx: x, cz: 27.3, y0: FL - 1.6, y1: FL + 3.1, r0: .12, r1: .12, sides: 8, hex: dark });
  for (const x of [15.6, 19.5, 23.4]) addBox(b, x - .5, x + .5, FL + 3.05, FL + 3.085, 25.3, 25.6, 0xf0e4c4, GLOW, { bottom: true });
}
// Rear wing: a calmer grid of punched windows in exposed concrete.
for (const [f, U0, U1, n] of [[sLeft, -10.7, 10.7, 5], [sRight, -10.7, 10.7, 5], [sBack, -15, 16, 8]]) {
  const w = (U1 - U0) / n; panel(b, f, U0, U1, 0, FL - .5, 0, shade(conc, .8));
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const a = U0 + i * w, y = FL + k * S - .5, p = f(a + w / 2, 0), hid = y + 1.4 < ground(p[0], p[2]); panel(b, f, a + .01, a + w - .01, y, y + 1.45, 0, jitter(b, conc, .06)); if (hid) { panel(b, f, a, a + w, y + 1.45, y + S, 0, conc); continue; } panel(b, f, a + .01, a + w - .01, y + 3.35, y + S, 0, jitter(b, conc, .06)); panel(b, f, a, a + .5, y + 1.45, y + 3.35, 0, conc); panel(b, f, a + w - .5, a + w, y + 1.45, y + 3.35, 0, conc); win(f, a + .5, a + w - .5, y + 1.45, y + 3.35, .28, 2, true); trimBox(f, a + .5, a + w - .5, y + 1.45, y + 3.35, false); }
  panel(b, f, U0, U1, TOP - .5, TOP + .6, 0, conc);
}
// Roofs, parapets, plant, solar rows and stair heads.
for (const [x0, x1, z0, z1, p] of [[-28.5, 31, 0, 24.4, .8], [-16, 15, -21.4, 0, .6]]) {
  addQuad(b, [x0, TOP + .1, z1], [x1, TOP + .1, z1], [x1, TOP + .1, z0], [x0, TOP + .1, z0], 0x7f8078);
  for (const [a, c, d, e] of [[x0, x1, z1 - .3, z1], [x0, x1, z0, z0 + .3], [x0, x0 + .3, z0, z1], [x1 - .3, x1, z0, z1]]) addBox(b, a, c, TOP + .1, TOP + p + .05, d, e, alu);
}
const box = (x0, x1, y0, y1, z0, z1, hex) => { addBox(b, x0, x1, y0, y1, z0, z1, hex); addBox(b, x0 - .15, x1 + .15, y1, y1 + .15, z0 - .15, z1 + .15, shade(hex, 1.1)); };
box(5, 12, TOP, TOP + 1.9, 6, 13, conc); box(-13, -7, TOP, TOP + 1.8, -16, -10, conc);
for (let i = 0; i < 4; i++) { const x = -3 + i * 3.4, z = -14; addBox(b, x, x + 2.4, TOP + .1, TOP + 1.3, z, z + 1.6, 0x9ba0a0); addPolyFrustum(b, { cx: x + 1.2, cz: z + .8, y0: TOP + 1.3, y1: TOP + 1.42, r0: .65, r1: .65, sides: 8, hex: 0x4a4f52 }); }
for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = -26 + i * 3.15, z = 4 + r * 4, q = (u, v, h = 0) => [x + u, TOP + .5 + v * .4 + h, z + 1.6 - v * 1.6]; addQuad(b, q(0, 1), q(0, 0), q(3, 0), q(3, 1), 0x8d9396); addQuad(b, q(0, 0, .02), q(3, 0, .02), q(3, 1, .02), q(0, 1, .02), 0x33404f); for (const u of [1.5]) addQuad(b, q(u - .02, 0, .03), q(u + .02, 0, .03), q(u + .02, 1, .03), q(u - .02, 1, .03), 0x9aa3a8); for (const u of i % 2 ? [.1] : [.1, 2.95]) addStrut(b, [x + u, TOP + .1, z + .3], [x + u, TOP + .85, z + .1], .03, alu); }
signText(b, front, '제주첨단과학기술단지', -14.5, TOP - .62, 1.12, { d: .06, hex: 0x2f4a5c });

// Entrance terrace on the slope: paving, steps down to the lane, sign stone.
const T0 = 9, T1 = 30.6;
addBox(b, T0, T1, 0, FL - .02, 24.4, 28.6, shade(conc, .85)); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) addQuad(b, [T0 + i * 1.8 + .02, FL, 25.78 + j * 1.4], [T0 + i * 1.8 + 1.78, FL, 25.78 + j * 1.4], [T0 + i * 1.8 + 1.78, FL, 24.42 + j * 1.4], [T0 + i * 1.8 + .02, FL, 24.42 + j * 1.4], jitter(b, i % 4 ? 0x9b968b : 0x6f6c66, .06));
for (let i = 0; i < 12; i++) addBox(b, 14.5, 24.5, 0, FL - (i + 1) * .16, 28.6 + i * .3, 28.9 + i * .3, shade(0x8b877d, i % 2 ? 1.05 : .95));
handrail(b, [[14.4, FL, 28.5], [T0 + .1, FL, 28.5], [T0 + .1, FL, 24.6]], { h: 1.1, step: 2, rails: 3, hex: 0x6f7679 }); handrail(b, [[24.6, FL, 28.5], [T1 - .1, FL, 28.5], [T1 - .1, FL, 24.6]], { h: 1.1, step: 2, rails: 3, hex: 0x6f7679 });
for (const x of [14.5, 19.5, 24.5]) { const p = [x, FL, 28.6], q = [x, FL - 1.92, 32.15]; addStrut(b, [x, p[1] + .95, p[2]], [x, q[1] + .95, q[2]], .035, 0x6f7679); for (const v of [p, q]) addStrut(b, v, [x, v[1] + .95, v[2]], .035, 0x6f7679); }
for (const [x, z] of [[10.6, 27.2], [12.6, 27.2], [26.4, 27.2], [28.8, 27.2]]) { addBox(b, x - .8, x + .8, FL, FL + .45, z - .6, z + .6, basalt); addBlob(b, { x, y: FL + .7, z, rx: .75, ry: .42, rz: .45, midHex: 0x3e5133, sunHex: 0x5f7040, seed: 40 + x, sub: 1 }); }
{ const f = wallFrame('front', 30.6), y = ground(3, 30.6), cx = 2.6; bar(b, f, cx - 4.4, cx + 4.4, Math.max(0, y - .8), y + 1.5, -.7, 0, jitter(b, 0x625f59, .1)); bar(b, f, cx - 4.5, cx + 4.5, y + 1.5, y + 1.62, -.78, .08, conc); panel(b, wallFrame('back', -29.9), -cx - 4.4, -cx + 4.4, Math.max(0, y - .8), y + 1.5, 0, 0x625f59); signText(b, f, '제주첨단과학기술단지', cx, y + .5, .66, { d: .02, hex: 0xe6e1d3 }); }
await finishModel(b, id, { fine: 1, quantum: .001 });
