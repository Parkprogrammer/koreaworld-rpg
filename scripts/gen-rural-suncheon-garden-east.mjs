// East Gate of Suncheon Bay National Garden. The plan is the gull-winged
// building record in public/korea at 34.9298 N, 127.5096 E: two wings open to
// the north, joined by a narrow bridge over the lane that enters the garden.
// Roof shape, height, facade and the position of ticket windows are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2013, [.62, .52, .36]), G = 1.5, F = G + .12, C = .85;   // C: axis of the lane
const white = 0xb9b8b0, wood = 0x7d5c40, woodDark = 0x55402f, frame = 0x4c5559, glass = 0x4d6870, stone = 0x8d887d, seam = 0x8f9693;
const mix = (p, q, t) => p + (q - p) * t;

// Smooth curve through the surveyed corners, sampled at equal arc length.
function curve(P, n) {
  const at = (i, t) => { const [p, q, r, s] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; return [0, 1].map(k => .5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3)); };
  const f = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 24; j++) f.push(at(i, j / 24)); f.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < f.length; i++) L.push(L[i - 1] + Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => { const d = L[L.length - 1] * k / n; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = (d - L[i - 1]) / (L[i] - L[i - 1]); return [mix(f[i - 1][0], f[i][0], t), mix(f[i - 1][1], f[i][1], t)]; });
}
const n = 18, wings = [
  { s: 1, inner: curve([[6.8, -11], [11.3, -1.4], [18.6, 2.6], [26.3, 4.9], [35.1, 14.9]], n), outer: curve([[6.8, -13.6], [19.5, -13], [30.5, -4], [37.6, 5], [38.2, 12.4]], n) },
  { s: -1, inner: curve([[-5.1, -11.2], [-6.9, -4.9], [-13.5, 1.4], [-22.5, 8.4], [-31.1, 14.8]], n), outer: curve([[-5.1, -13.8], [-20, -14], [-27, -10], [-27.5, -3], [-36.3, 11.4]], n) }];
const roofY = t => G + 7.3 - 2.9 * t ** .8 + .22 * Math.sin(t * 9);   // top of the roof line, falling to the tips
// Straight facade segment p to q, outside on the side chosen by k.
const seg = (p, q, k) => { const [a, c] = k > 0 ? [p, q] : [q, p], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return [l, (u, y, d = 0) => [a[0] + t[0] * u - t[1] * d, y, a[1] + t[1] * u + t[0] * d]]; };

for (const { s, inner, outer } of wings) {
  // Shell: glass and timber fins to the forecourt, white walls behind.
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, top = roofY(t) - .75;
    { const [l, f] = seg(inner[i], inner[i + 1], s), open = i >= 4 && i < 8, shop = i >= 10 && i < 15;
      bar(b, f, -.02, l + .02, 0, F + .28, 0, .06, stone);
      if (open) { // ticket windows with a counter and a canopy strip
        panel(b, f, 0, l, F + .28, F + 1.05, 0, jitter(b, wood, .08)); panel(b, f, 0, l, F + 1.05, F + 2.3, -.03, 0x8d9b98, GLOW); panel(b, f, 0, l, F + 2.3, top, 0, white);
        bar(b, f, 0, l, F + 1, F + 1.07, 0, .38, 0x9a968c); for (const u of [.04, l / 2, l - .04]) bar(b, f, u - .03, u + .03, F + 1.07, F + 2.3, -.02, .07, frame); bar(b, f, l / 2 - .22, l / 2 + .22, F + 1.12, F + 1.3, -.02, .03, frame);
        bar(b, f, -.02, l + .02, F + 2.32, F + 2.92, 0, .28, 0x3e5a4c); bar(b, f, -.02, l + .02, F + 2.24, F + 2.32, 0, .95, 0x9d9f9a);
        for (let k = 0; k < 3; k++) bar(b, f, (k + .5) * l / 3 - .03, (k + .5) * l / 3 + .03, F + 2.92, top, 0, .12, wood);
      } else { const m = 3, w = l / m; panel(b, f, 0, l, F + 2.65, top, 0, jitter(b, glass, .16)); for (let k = 0; k < m; k++) { const lit = b.rng() < (shop ? .75 : .3); panel(b, f, k * w, (k + 1) * w, F + .28, F + 2.65, 0, lit ? 0x87918b : jitter(b, glass, .2), lit ? GLOW : 0); if (!k || (i !== 9 && i !== 16)) bar(b, f, k * w - .06, k * w + .06, F + .28, top, 0, .34, jitter(b, wood, .1)); }
        bar(b, f, 0, l, F + 2.6, F + 2.72, 0, .1, frame); if (shop) { bar(b, f, 0, l, F + 2.75, F + 3.2, 0, .4, 0x6b4c38); for (const u of [l / 2 - .02]) bar(b, f, u, u + .05, F + .28, F + 2.6, 0, .08, frame); } if (i === 9 || i === 16) { bar(b, f, l / 2 - .8, l / 2 + .8, F, F + 2.45, .02, .16, frame); for (const e of BOTH) panel(b, f, l / 2 + (e < 0 ? -.7 : .04), l / 2 + (e < 0 ? -.04 : .7), F + .06, F + 2.32, .17, 0x8c9995, GLOW); } } }
    { const [l, f] = seg(outer[i], outer[i + 1], -s); bar(b, f, -.02, l + .02, 0, F + .4, 0, .06, stone); panel(b, f, 0, l, F + .4, top, 0, jitter(b, white, .03)); panel(b, f, -.01, .012, F + .4, top, .005, shade(white, .7));
      if (i % 3 === 1) { panel(b, f, .15, l - .15, F + 1.1, F + 2.4, .012, 0x39454a); for (const [p, q] of [[.2, l / 2 - .03], [l / 2 + .03, l - .2]]) panel(b, f, p, q, F + 1.15, F + 2.35, .02, jitter(b, glass, .2), b.rng() < .4 ? GLOW : 0); bar(b, f, .1, l - .1, F + 1.02, F + 1.1, 0, .14, stone); }
      else if (i % 3 === 2) for (let u = .1; u < l - .05; u += .24) bar(b, f, u, u + .1, F + .5, top - .1, 0, .09, jitter(b, wood, .1)); }
  }
  { const [l, f] = seg(inner[n], outer[n], s), top = roofY(1) - .75; bar(b, f, 0, l, 0, F + .4, 0, .06, stone); panel(b, f, 0, l, F + .4, top, 0, white); for (let u = .3; u < l - .2; u += .3) bar(b, f, u, u + .12, F + .5, top, 0, .1, jitter(b, wood, .1)); }
  { const [l, f] = seg(inner[0], outer[0], -s), top = G + 6.2; bar(b, f, 0, l, 0, F + .4, 0, .06, stone); panel(b, f, 0, l, F + .4, top, 0, jitter(b, wood, .05)); for (let u = .1; u < l; u += .24) bar(b, f, u, u + .1, F + .45, top, 0, .09, jitter(b, wood, .1)); }
}
// One sweeping roof over both wings and the bridge.
{
  const line = [];   // stations: inner edge, outer edge, height
  const over = (p, q, d) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / l * d, p[1] + (p[1] - q[1]) / l * d]; };
  const add = (w, i) => { const t = i / n, a = over(w.inner[i], w.outer[i], 1.7), c = over(w.outer[i], w.inner[i], .9); line.push([a, c, roofY(t)]); };
  for (let i = n; i >= 0; i--) add(wings[1], i);
  for (const u of [.25, .5, .75]) line.push([[mix(-5.1, 6.8, u), -9.4 + .5 * Math.sin(u * Math.PI)], [mix(-5.1, 6.8, u), -14.6], G + 7.3 + .18 * Math.sin(u * Math.PI)]);
  for (let i = 0; i <= n; i++) add(wings[0], i);
  for (const i of [0, line.length - 1]) { const [a, c] = line[i], p = line[i ? i - 1 : 1]; for (const e of [a, c]) { const q = e === a ? p[0] : p[1], l = Math.hypot(e[0] - q[0], e[1] - q[1]); e[0] += (e[0] - q[0]) / l * 1; e[1] += (e[1] - q[1]) / l * 1; } }
  const m = 4, pt = (st, v, dy) => { const [a, c, y] = st; return [mix(a[0], c[0], v), y + dy - .55 * (2 * v - 1) ** 2 * (v < .5 ? .55 : 1), mix(a[1], c[1], v)]; };
  for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i];
    for (let j = 0; j < m; j++) { const v = j / m, w = (j + 1) / m; addQuad(b, pt(p, v, 0), pt(q, v, 0), pt(q, w, 0), pt(p, w, 0), jitter(b, white, .035)); if (j % 2) addQuad(b, pt(p, w, -.42), pt(q, w, -.42), pt(q, v - 1 / m, -.42), pt(p, v - 1 / m, -.42), jitter(b, wood, .06)); }
    addQuad(b, pt(p, 0, -.42), pt(q, 0, -.42), pt(q, 0, .04), pt(p, 0, .04), 0xc4c2b8); addQuad(b, pt(q, 1, -.42), pt(p, 1, -.42), pt(p, 1, .04), pt(q, 1, .04), 0xb5b3aa);
    if (i % 2) for (let j = 0; j < m; j++) { const v = j / m, w = (j + 1) / m, d = [q[0][0] - p[0][0], q[0][1] - p[0][1]], l = Math.hypot(...d) || 1, o = [d[0] / l * .05, d[1] / l * .05], e = (r, k, y) => { const z = pt(p, r, y); return [z[0] + k * o[0], z[1], z[2] + k * o[1]]; }; addQuad(b, e(v, -1, .03), e(v, 1, .03), e(w, 1, .03), e(w, -1, .03), seam); }
    if (i % 2) { const u = pt(p, .16, -.44), r = pt(q, .16, -.44), k = pt(q, .2, -.44), h = pt(p, .2, -.44); addQuad(b, h, k, r, u, 0xffe9c6, GLOW); } }
  for (const [st, f] of [[line[0], 0], [line[line.length - 1], 1]]) for (let j = 0; j < m; j++) { const q = [pt(st, j / m, -.42), pt(st, (j + 1) / m, -.42), pt(st, (j + 1) / m, .04), pt(st, j / m, .04)]; if (!f) q.reverse(); addQuad(b, ...q, 0xbdbbb1); }
  // Slender posts under the front edge of the roof.
  for (let i = 2; i < line.length - 1; i += 3) { const [a, c, y] = line[i]; if (Math.abs(a[0] - C) < 6.6) continue; const x = mix(a[0], c[0], .06), z = mix(a[1], c[1], .06); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: F + .12, r0: .22, r1: .2, sides: 8, hex: stone }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .12, y1: y - .62, r0: .09, r1: .09, sides: 8, hex: 0xaeb0aa, capTop: false }); }
}
// Lettering beam over the lane, turnstiles and gate leaves on both sides.
for (const [side, z] of [['front', -10.05], ['back', -14.2]]) { const f = wallFrame(side, 0, C, z), y = G + 5; addBox(b, C - 5.7, C + 5.7, y, y + 1.3, z - .1, z + .1, 0x3c5749, 0, { bottom: true }); const g = (u, v, d = 0) => f(u, v, d + .1); signText(b, g, '순천만국가정원', 0, y + .27, .82, { hex: 0xeee6d0, bucket: GLOW, gap: .36 }); bar(b, g, -5.7, 5.7, y - .02, y + .06, 0, .06, wood); bar(b, g, -5.7, 5.7, y + 1.24, y + 1.32, 0, .06, wood); }
for (const x of [-4.4, 6.1]) for (const z of [-10.05, -14.2]) for (const s of BOTH) addBox(b, x + s * .5 - .09, x + s * .5 + .09, 0, G + 6.5, z - .1, z + .1, wood);
for (const c of [-3.2, 4.95]) for (const z of [-11.4, -12.9]) { addBox(b, c - .42, c - .22, F - .1, F + 1, z - .55, z + .55, 0x90958f); addBox(b, c - .44, c - .2, F + 1, F + 1.05, z - .58, z + .58, 0x3f484a, 0, { bottom: true }); for (let k = 0; k < 3; k++) { const a = k * 2.0944 + .5; addStrut(b, [c - .22, F + .72, z], [c + .3, F + .72 + Math.sin(a) * .28, z + Math.cos(a) * .32], .022, 0xa9acaa); } panel(b, wallFrame('front', z + .551), c - .38, c - .26, F + .82, F + .92, 0, 0x7fa58a, GLOW); }

// Signs hung on the fascia of the wings.
const hang = (w, i, txt, size, y, d, hex = 0xeee6d0) => { const [l, f] = seg(w.inner[i], w.inner[i + 1], w.s); signText(b, f, txt, l / 2, y, size, { d, hex, bucket: GLOW, gap: .22 }); };
for (const w of wings) { hang(w, 5, '매표소', .42, F + 2.44, .3); hang(w, 12, w.s > 0 ? '안내소' : '물품보관소', .32, F + 2.82, .42); }
// Free-standing name stone in the forecourt, and signposts.
{ const x = 13, z = 11.6; addBox(b, x - 3.6, x + 3.6, 0, G + .35, z - .7, z + .7, stone); addBox(b, x - 3.3, x + 3.3, G + .35, G + 1.75, z - .28, z + .28, 0x77736a); for (const k of ['front', 'back']) { const f = wallFrame(k, .28, x, z); signText(b, f, '순천만국가정원', 0, G + .98, .6, { hex: 0xdcd6c6, gap: .3 }); signText(b, f, '동문', 0, G + .48, .34, { hex: 0xdcd6c6, gap: .4 }); } }

// Forecourt either side of the lane: slabs, clipped evergreens, benches, lamps.
const inWing = (x, z) => wings.some(({ inner, outer }) => { const P = [...inner, ...[...outer].reverse()]; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; });
for (let j = 0; j < 11; j++) for (const k of BOTH) { const z = -10.6 + j * 2.55, w = 2.6; let c = 0;   // one course per row, cut at the wing
  while (c < 9 && !(inWing(k > 0 ? 5.5 + c * w + w : -2.3 - c * w - w, z + 1.9)) && 5 + (z + 12) * 1.12 > c * w) c++;
  if (!c) c = 1; const x0 = k > 0 ? 5.5 : -2.3 - c * w, x1 = k > 0 ? 5.5 + c * w : -2.3; addBox(b, x0, x1, G - .7, G + .15, z, z + 2.55, jitter(b, 0x958d81, .05));
  addQuad(b, [x0, G + .156, z + .02], [x1, G + .156, z + .02], [x1, G + .156, z - .02], [x0, G + .156, z - .02], 0x605b53); for (let i = 1; i < c; i++) { const x = x0 + i * w + (j % 2 ? .6 : 0); addQuad(b, [x - .015, G + .156, z + 2.53], [x + .015, G + .156, z + 2.53], [x + .015, G + .156, z + .02], [x - .015, G + .156, z + .02], 0x605b53); if ((i + j) % 4 === 0) addQuad(b, [x + .03, G + .154, z + 2.5], [Math.min(x1, x + w) - .03, G + .154, z + 2.5], [Math.min(x1, x + w) - .03, G + .154, z + .05], [x + .03, G + .154, z + .05], 0x867e72); } }
for (const x of [-2.35, 5.55]) { addBox(b, x - .1, x + .1, 0, G + .22, -10.6, 15.4, 0x9f9b91); for (let k = 0; k < 9; k++) { const z = -8.4 + k * 2.8, q = x + (x < 0 ? -.35 : .35); addPolyFrustum(b, { cx: q, cz: z, y0: G, y1: G + .85, r0: .085, r1: .075, sides: 8, hex: frame }); addPolyFrustum(b, { cx: q, cz: z, y0: G + .68, y1: G + .74, r0: .092, r1: .092, sides: 8, hex: 0xbfa468 }); } }
let seed = 3;
for (const [x, z, w, d] of [[-10.5, 6.2, 2.6, 1.3], [-16.6, 12, 2.6, 1.3], [12.6, 5.6, 2.8, 1.1], [22, 11.8, 2.6, 1.3]]) { addBox(b, x - w, x + w, 0, G + .5, z - d, z + d, stone); addBox(b, x - w + .15, x + w - .15, G + .5, G + .54, z - d + .15, z + d - .15, 0x4a3e30);
  for (let k = 0; k < 7; k++) addBlob(b, { x: x - w + .6 + k * (w * 2 - 1.2) / 6, y: G + .78, z: z + (k % 2 ? .35 : -.35), rx: .47, ry: .38, rz: .47, midHex: [0x44563a, 0x525f3e, 0x5d5a3e][k % 3], jit: .25, seed: seed += 7 });
  for (const e of BOTH) { addPolyFrustum(b, { cx: x + e * (w - .9), cz: z, y0: G + .5, y1: G + 1.4, r0: .05, r1: .05, sides: 6, hex: woodDark }); addBlob(b, { x: x + e * (w - .9), y: G + 1.85, z, rx: .48, ry: .52, rz: .48, midHex: 0x3f5437, flattenBottom: 1, jit: .08, sub: 1, seed: seed += 7 }); } }
for (const [x, z] of [[-10.5, 8.4], [12.6, 7.7], [-15, 9.6], [21, 9.4]]) { for (let k = 0; k < 4; k++) addBox(b, x - 1, x + 1, G + .43, G + .48, z + k * .14, z + .11 + k * .14, wood, 0, { bottom: true }); for (const e of BOTH) addBox(b, x + e * .8 - .04, x + e * .8 + .04, G, G + .43, z + .02, z + .5, frame); }
for (const [x, z] of [[-6.6, 3], [-12, 14.4], [9.4, 2.6], [17.6, 14], [-23, 14.6], [28, 14.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: G + .3, r0: .16, r1: .14, sides: 8, hex: stone }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .3, y1: G + 4.2, r0: .07, r1: .05, sides: 8, hex: frame }); addBox(b, x - .5, x + .5, G + 4.2, G + 4.28, z - .12, z + .12, frame, 0, { bottom: true }); addBox(b, x - .44, x + .44, G + 4.16, G + 4.2, z - .09, z + .09, 0xffe9c6, GLOW, { bottom: true }); }
await finishModel(b, 'rural-suncheon-garden-east', { quantum: .002, fine: 1 });
