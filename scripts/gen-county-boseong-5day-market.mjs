// Boseong Hyangto Market ("Nokchagol"), Boseong-eup: the long arcade hall of the county's fair ground.
// Published: 123 shops and 70 pitches in many low blocks, fair on days 2 and 7, rebuilt with an arcade in 2011.
// Mapped: this hall is 68.5 by 30 m. Section, bays, portal and colours are estimates. Terrain is y = 1.5 at the pivot.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(275, [.74, .6, .4]), id = 'county-boseong-5day-market';
const L = 34, XI = 3.6, XO = 11.6, XC = 14.9, HE = 6.4, HI = 8.1, N = 11, W = 2 * L / N;
const steel = 0x8d9594, cream = 0xf1e9d4, roofHex = 0x4c5a55, wallHex = 0xbdb29b, brick = 0x8a5f49;
// Surveyed ground under the hall (metres above the pivot), so floors follow the real slope.
const gz = [-40, -34, -20, -10, 0, 10, 20, 34, 40], gx = [-15, 0, 15], gh = [[.8, .7, -.7], [.8, .6, -.9], [.8, .4, -.5], [.8, .3, -.3], [.8, 0, -.3], [.9, .3, -.2], [.7, .7, .5], [1.2, 1.1, 1.1], [1.6, 1.5, 1.4]];
const lerp = (a, c, t) => a + (c - a) * t, at = (v, x) => x < 0 ? lerp(v[0], v[1], (x + 15) / 15) : lerp(v[1], v[2], Math.min(1, x / 15));
const G = (x, z) => { let i = 0; while (i < gz.length - 2 && z > gz[i + 1]) i++; return 1.5 + lerp(at(gh[i], x), at(gh[i + 1], x), Math.max(0, Math.min(1, (z - gz[i]) / (gz[i + 1] - gz[i])))); };
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const both = (q, hex, under = hex, k = 0) => { addQuad(b, ...q, hex, k); addQuad(b, ...q.slice().reverse().map(v => [v[0], v[1] - .03, v[2]]), under, k); };
const text = (g, s, u, y, size, o) => signText(b, g, s, u, y, size, { gap: .22, hex: cream, ...o });

// Floor of the arcade and of the covered walks, laid on the slope.
for (const [x0, x1, n, hex] of [[-XI, XI, 5, 0x9b9285], [XO, XC, 2, 0x8b857b], [-XC, -XO, 2, 0x8b857b]]) for (let j = 0; j < 14; j++) for (let i = 0; i < n; i++) {
  const p = lerp(x0, x1, i / n), q = lerp(x0, x1, (i + 1) / n), z0 = -L + j * 2 * L / 14, z1 = z0 + 2 * L / 14, y = (x, z) => G(x, z) + .07;
  addQuad(b, [p, y(p, z1), z1], [q, y(q, z1), z1], [q, y(q, z0), z0], [p, y(p, z0), z0], jitter(b, n === 5 && (i === 0 || i === 4) ? 0x6f6a62 : n === 5 && i === 2 ? 0xa9977c : hex, .07));
}

// Shop blocks: walls down into the ground, a shallow metal roof with seams, gutter and end gables.
for (const s of BOTH) {
  const [a, c] = s > 0 ? [XI, XO] : [-XO, -XI]; addBox(b, a + .12, c - .12, 0, HE - .1, -L, L, 0x8d8471);
  const y = x => lerp(HI, HE - .75, (Math.abs(x) - XI) / (XC + .3 - XI)), e = XC + .3;
  for (let i = 0; i < 22; i++) { const z0 = -L - .4 + i * (2 * L + .8) / 22, z1 = z0 + (2 * L + .8) / 22, q = [[s * XI, y(XI), z1], [s * e, y(e), z1], [s * e, y(e), z0], [s * XI, y(XI), z0]]; both(s > 0 ? q : [q[1], q[0], q[3], q[2]], jitter(b, i % 7 === 3 ? 0x9fb0ab : roofHex, .06), 0xb8b2a2); addStrut(b, [s * XI, y(XI) + .03, z0], [s * e, y(e) + .03, z0], .045, 0x5a6963); }
  addStrut(b, [s * e, y(e) - .06, -L - .4], [s * e, y(e) - .06, L + .4], .11, steel);
  for (const side of ['front', 'back']) { const k = side === 'front' ? 1 : -1, g = wallFrame(side, L), u0 = k * s > 0 ? XI + .12 : -XO + .12, u1 = k * s > 0 ? XO - .12 : -XI - .12, yy = u => y(u) - .06;
    addQuad(b, g(u0, HE - .15, .01), g(u1, HE - .15, .01), g(u1, yy(u1), .01), g(u0, yy(u0), .01), wallHex); panel(b, g, u0, u1, 0, HE - .15, .01, wallHex); box(g, (u0 + u1) / 2, 0, u1 - u0, G(s * 7.6, k * L) + 1.05, 0, .06, brick); box(g, (u0 + u1) / 2, HE - .22, u1 - u0, .12, 0, .1, 0x7d776a);
    const f0 = G(s * 7.6, k * L), m = (u0 + u1) / 2; box(g, m, f0 + 1.35, 5.2, 1.35, .01, .05, 0x5d5a50); for (let i = 0; i < 4; i++) panel(b, g, m - 2.52 + i * 1.28, m - 1.32 + i * 1.28, f0 + 1.42, f0 + 2.62, .065, i === 1 ? 0xa8936a : jitter(b, 0x47606a, .14), i === 1 ? GLOW : 0); }
  // Canopy posts of the outer walk.
  for (let i = 0; i <= N; i += 1) { const z = -L + .15 + i * (2 * L - .3) / N, x = s * (XC - .15), g0 = G(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: g0 - .3, y1: g0 + .35, r0: .2, r1: .18, sides: 5, hex: 0x857f74, capTop: false }); addStrut(b, [x, g0 + .3, z], [x, y(XC) - .05, z], .08, steel); if (i % 3 === 0) addStrut(b, [x, y(XC) - .9, z], [s * (XC - 1.3), y(XC - 1.3) - .08, z], .05, steel); addStrut(b, [x, y(XC) - .12, z], [s * XO, y(XO) - .12, z], .06, steel); }
}

// Shop fronts. Outer rows face the fair yards, inner rows face the arcade.
const trades = [['녹차', '꼬막', '쌀', '녹돈', '건어물', '떡', '국밥', '채소', '키위', '참기름', '쪽파'], ['생선', '반찬', '과일', '옷', '그릇', '녹돈', '팥죽', '꽃', '약초', '신발', '국수']];
const hues = [0x4f6b45, 0x7b4336, 0x6c5a3a, 0x3d6169, 0x86632f, 0x5b4a66], goods = [0x6f8450, 0x8e3f2c, 0xb8752e, 0xc6bda0, 0x8a6b45, 0x54645f, 0xa98f4d];
function shop(g, u, y, w, name, i, inner) {
  const top = HE - 1.45, h = top - y, open = (i * 7 + (inner ? 2 : 0)) % 4;
  panel(b, g, u - w / 2, u + w / 2, y - .4, HE - .1, .005, 0x5f5a50); box(g, u - w / 2, y - .4, .5, HE - y + .3, 0, .16, inner ? wallHex : brick);
  const hue = hues[(i * 5 + (inner ? 1 : 0)) % 6]; if (inner) panel(b, g, u - w / 2 + .25, u + w / 2 - .25, top + .1, top + .86, .2, hue); else box(g, u, top + .12, w - .5, .74, .05, .2, hue); if (!inner || open !== 3) text(g, name, u, top + .25, .48, { d: .215, bucket: GLOW, gap: .5 });
  if (open === 3) { box(g, u, y, w - .4, h, .02, .08, 0x8b9391); for (let k = 1; k < 5; k++) panel(b, g, u - w / 2 + .2, u + w / 2 - .2, y + k * h / 5, y + k * h / 5 + .05, .09, 0x6e7674); return; }
  if (open === 1) { for (let k = 0; k < 4; k++) { const p = u - w / 2 + .3 + (k + .5) * (w - .6) / 4, on = k === i % 4; panel(b, g, p - (w - .6) / 8, p + (w - .6) / 8, y, top, .02, on ? 0xb39a68 : jitter(b, 0x4e6468, .14), on ? GLOW : 0); panel(b, g, p - .04, p + .04, y, top, .04, 0x574839); } box(g, u, y, w - .4, .45, .02, .1, 0x6a5743); }
  else { panel(b, g, u - w / 2 + .2, u + w / 2 - .2, y + .9, top, .02, 0x9d865d, GLOW); for (let k = 0; k < 2; k++) if (inner) panel(b, g, u - w / 2 + .25, u + w / 2 - .25, y + 1.35 + k * .5, y + 1.41 + k * .5, .26, 0x73604a); else box(g, u, y + 1.35 + k * .5, w - .5, .06, .02, .3, 0x73604a); for (let k = 0; k < 7; k++) for (let e = 0; e < 2; e++) panel(b, g, u - w / 2 + .35 + k * (w - 1.2) / 6, u - w / 2 + .85 + k * (w - 1.2) / 6, y + 1.41 + e * .5, y + 1.67 + (k * 3 % 4) * .03 + e * .5, .24, jitter(b, goods[(k + i + e) % 7], .16)); }
  // Sloping display of crates in front.
  const m = u + (open === 1 ? w * .22 : 0), c = open === 1 ? 2 : 3; for (let k = 0; k < c; k++) { const p = m + (k - (c - 1) / 2) * 1.12, col = goods[(k * 2 + i) % 7]; box(g, p, y - .1, 1.04, .62, .22, 1.02, 0x7a6650); addQuad(b, g(p - .5, y + .56, 1), g(p + .5, y + .56, 1), g(p + .5, y + .84, .24), g(p - .5, y + .84, .24), shade(col, .8)); if (!inner) for (let e = 0; e < 4; e++) { const v = g(p - .25 + (e % 2) * .5, 0, .44 + (e > 1 ? .36 : 0)); addPolyFrustum(b, { cx: v[0], cz: v[2], y0: y + .6 + (e > 1 ? -.08 : .06), y1: y + .82 + (e > 1 ? -.08 : .06), r0: .27, r1: 0, sides: 4, hex: jitter(b, col, .16) }); } }
}
for (const s of BOTH) for (let i = 0; i < N; i++) { const z = -L + (i + .5) * W;
  shop(wallFrame(s > 0 ? 'right' : 'left', XO - .1), s > 0 ? -z : z, G(s * 12.4, z) + .07, W, trades[s > 0 ? 0 : 1][i], i, false);
  shop(wallFrame(s > 0 ? 'left' : 'right', -XI - .1), s > 0 ? z : -z, G(s * 3, z) + .07, W, trades[s > 0 ? 1 : 0][(i + 5) % N], i + 1, true); }

// Arcade vault: steel ribs and translucent sheets, raised on a louvred curb.
const K = 6, R = XI + .55, AX = t => -Math.cos(t * Math.PI) * R, AY = t => HI + .55 + Math.sin(t * Math.PI) * 2.7;
for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', XI); panel(b, g, -L, L, HI - .1, HI + .6, .02, 0x6c7674); for (let i = 0; i < 11; i++) panel(b, g, -L + .4 + i * 6.18, -L + 5.8 + i * 6.18, HI + .1, HI + .4, .04, 0x4d5755); panel(b, wallFrame(s > 0 ? 'left' : 'right', -XI), -L, L, HE - .1, HI + .6, .02, 0xc9c1ad); }
for (let j = 0; j < 11; j++) for (let i = 0; i < K; i++) { const z0 = -L - .7 + j * (2 * L + 1.4) / 11, z1 = z0 + (2 * L + 1.4) / 11, a = i / K, c = (i + 1) / K; both([[AX(a), AY(a), z1], [AX(c), AY(c), z1], [AX(c), AY(c), z0], [AX(a), AY(a), z0]], jitter(b, j % 2 ? 0x93a9a4 : 0xa2b3ab, .04), 0xb4c0b8); }
for (let j = 0; j <= 11; j++) { const z = -L - .7 + j * (2 * L + 1.4) / 11; for (let i = 0; i < K; i++) addStrut(b, [AX(i / K), AY(i / K), z], [AX((i + 1) / K), AY((i + 1) / K), z], .075, 0x5d6a66); if (j % 2 && j < 11) { addStrut(b, [-XI, HI + .3, z], [XI, HI + .3, z], .05, steel); addPolyFrustum(b, { cx: 0, cz: z, y0: HI - .5, y1: HI - .15, r0: .42, r1: .1, sides: 8, hex: 0x4b5a4a }); addPolyFrustum(b, { cx: 0, cz: z, y0: HI - .56, y1: HI - .5, r0: .3, r1: .3, sides: 8, hex: 0xffe6b0, bucket: GLOW, capBot: true }); } }

// Portals at both ends: granite and brick piers, a fan of glazing bars and the name of the market.
for (const s of BOTH) { const g = wallFrame(s > 0 ? 'front' : 'back', L + .75), y0 = G(0, s * L), P = 10;
  for (const k of BOTH) { box(g, k * 4.35, y0 - .8, 1.5, 1.9, -.75, .55, 0x958e82); box(g, k * 4.35, y0 + 1.1, 1.24, 6.2, -.75, .42, brick); for (let i = 0; i < 6; i++) panel(b, g, k * 4.35 - .62, k * 4.35 + .62, y0 + 1.6 + i * .95, y0 + 1.65 + i * .95, .435, 0xa98a72); box(g, k * 4.35, y0 + 7.3, 1.6, .25, -.8, .6, 0xa39c90); box(g, k * 4.35, y0 + 3.4, .3, .9, .43, .62, 0xf0d79e, GLOW); }
  const bx = t => -5.1 + 10.2 * t, by = t => 8.65 + Math.sin(t * Math.PI) * 1.5, base = 7.45; for (let i = 0; i < P; i++) { const t = i / P, q = (i + 1) / P; for (const [d, k] of [[.6, 1], [-.25, -1]]) { const v = [g(bx(t), base, d), g(bx(q), base, d), g(bx(q), by(q), d), g(bx(t), by(t), d)]; addQuad(b, ...(k > 0 ? v : v.reverse()), 0x35523c); } both([g(bx(t), by(t), .8), g(bx(q), by(q), .8), g(bx(q), by(q), -.45), g(bx(t), by(t), -.45)], 0x8f7a4e); addStrut(b, g(bx(t), by(t), .78), g(bx(q), by(q), .78), .07, 0xb39a62); }
  box(g, 0, base - .14, 10.4, .16, -.4, .75, 0x8f7a4e); for (const k of BOTH) box(g, k * 5.1, base, .12, 1.25, -.3, .65, 0x8f7a4e);
  text(g, '보성향토시장', 0, 7.92, 1.08, { d: .64, bucket: GLOW, w: .125, gap: .2 }); text(g, '녹차골', 0, 9.32, .46, { d: .64, bucket: GLOW, w: .13, hex: 0xd9e0a8, gap: .4 });
  // Tea leaves either side of the name.
  for (const k of BOTH) for (const [dx, dy, a] of [[0, 0, 1.2], [-.16, .02, 2.1], [.16, -.04, .4]]) { const c = [k * 4.45 + dx, 8 + dy], l = .5, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]]; addQuad(b, g(c[0], c[1], .66), g(c[0] + u[0] * l * .5 - n[0] * .13, c[1] + u[1] * l * .5 - n[1] * .13, .66), g(c[0] + u[0] * l, c[1] + u[1] * l, .66), g(c[0] + u[0] * l * .5 + n[0] * .13, c[1] + u[1] * l * .5 + n[1] * .13, .66), 0x8fa65c); }
  for (let i = 1; i < 6; i++) { const t = i / 6; addStrut(b, [s * AX(t) * .3, HI + .75, s * (L + .6)], [s * AX(t), AY(t), s * (L + .6)], .045, 0x5d6a66); } }
await finishModel(b, id, { indoors: 3.4, fine: 1, quantum: .002 });
