// The square of the German Village (Dogil Maeul) in Mulgeon-ri, Namhae, with the houses round it.
// Facts: homes of returned miners and nurses on a hillside, German style with red roofs and bright walls; the exhibition hall about 30 m from the
//   listed coordinate: https://www.ktriptips.com/kor/tourspot/129489
// Plan: OpenStreetMap footprints (ODbL) set right after the aerial view (looked at only), which also gives ridge directions, orange tiles,
//   the round turret, stalls and white tents; ground from the terrain model.
// Estimated: heights, timber framing, wall colours, windows and doors.
// Origin: ground in the open space between the houses. x east, z south.
import { createLeveled, addBox, addStrut, addPolyFrustum, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, lamp, bench, steps } from './parts.mjs';

const TILE = 0xae6343, BEAM = 0x6d4a35, WHITE = 0xd8d2c4, STONE = 0xa39a8b, SASH = 0xdcd8cd;

/** Steep tiled gable roof, ridge along x, with rolls up close. */
function roof(L, X, Z, y, h, o = {}) {
  const { b, d } = L, ov = o.over ?? .55, ox = X + (o.ends ?? .45), k = h / Z, oz = Z + ov, y0 = y - ov * k, t = .2, hex = o.hex ?? TILE, x0 = o.x0 ?? -ox, x1 = o.x1 ?? ox;
  for (const s of [1, -1]) { const N = [0, 1, s * k];
    const m = 3; for (let i = 0; i < m; i++) { const f = i / m, g = (i + 1) / m, P = (x, q) => [x, y0 + t + (h + ov * k) * q, s * oz * (1 - q)]; b.pushQuad(0, P(x0, f), P(x1, f), P(x1, g), P(x0, g), tone(hex, [.95, 1, 1.05][i]), N);
      if (i) d.pushQuad(0, P(x0, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f + .02).map((v, a) => a === 1 ? v + .03 : v), P(x0, f + .02).map((v, a) => a === 1 ? v + .03 : v), tone(hex, .7), N); }
    const n = Math.round((x1 - x0) / 1.1); for (let i = 0; i <= n; i++) { const x = x0 + .06 + (x1 - x0 - .12) * i / n, P = (dx, dy, q) => [x + dx, y0 + t + dy + (h + ov * k) * q, s * oz * (1 - q)]; d.pushQuad(0, P(-.09, .02, 0), P(-.09, .02, 1), P(.07, .1, 1), P(.07, .1, 0), tone(hex, i % 2 ? 1.13 : 1.06), [-.4, 1, s * k]); }
    b.pushQuad(0, [x0, y0, s * oz], [x1, y0, s * oz], [x1, y0 + t, s * oz], [x0, y0 + t, s * oz], tone(hex, .75), [0, 0, s]);
    b.pushQuad(0, [x0, y0, s * oz], [x1, y0, s * oz], [x1, y + .02, s * Z], [x0, y + .02, s * Z], 0xa98f70, [0, -1, 0]);
    for (const x of [x0, x1]) { b.pushQuad(0, [x, y0 - .06, s * oz], [x, y0 + t, s * oz], [x, y + h + t, 0], [x, y + h - .06, 0], BEAM, [Math.sign(x), 0, 0]); }
    ribbon(d, [[x0, y0 + .1, s * (oz + .07)], [x1, y0 + .1, s * (oz + .07)]], .13, 0x7c6a5a); for (const x of [x0 + .6, x1 - .6]) ribbon(d, [[x, y0 + .1, s * (oz + .04)], [x, y0 - .3, s * (Z + .1)], [x, .2, s * (Z + .1)]], .09, 0x7c6a5a, { across: [1, 0, 0] }); }
  addBox(b, x0, x1, y + h + t - .08, y + h + t + .12, -.14, .14, tone(hex, .82));
}
/** Casement with frame, shutters and a flower box. */
function win(L, e, m, y0, w, h, { shut = 0x5b7a62, lit = false, box = false } = {}) {
  e.bar(L.b, m - w / 2 - .09, m + w / 2 + .09, y0 - .09, y0 + h + .09, 0, .08, SASH); e.quad(L.b, m - w / 2, m + w / 2, y0, y0 + h, .085, lit ? 0xf0dab0 : 0x52666f, lit ? GLOW : 1);
  e.quad(L.d, m - .03, m + .03, y0, y0 + h, .1, SASH); e.quad(L.d, m - w / 2, m + w / 2, y0 + h * .64, y0 + h * .64 + .05, .1, SASH);
  if (shut) for (const s of [-1, 1]) { const a = m + s * (w / 2 + .1), c = a + s * w * .48; e.quad(L.b, Math.min(a, c), Math.max(a, c), y0 - .05, y0 + h + .05, .06, shut); for (let i = 1; i < 4; i++) e.quad(L.d, Math.min(a, c) + .05, Math.max(a, c) - .05, y0 + h * i / 4 - .04, y0 + h * i / 4 + .04, .072, tone(shut, .7)); }
  if (box) { e.bar(L.b, m - w / 2 - .05, m + w / 2 + .05, y0 - .35, y0 - .12, .02, .32, 0x7d5638); for (let i = 0; i < 5; i++) { const s = m - w / 2 + w * (i + .5) / 5; L.d.pushTri(0, e.p(s - .13, y0 - .14, .3), e.p(s + .13, y0 - .14, .3), e.p(s, y0 + .1, .2), [0xb7504a, 0xc98a93, 0x6f8052][i % 3]); } }
}
/** House with its ridge along x. H = eave height, h = roof rise, frame = timbered upper walls. */
function house(L, { X, Z, H, h, wall = WHITE, base = .9, frame = 0, shut, cols = 3, ends = 2, door = 1, skirt = 4, chimney = .5, floors = 2, bare = [], lit = () => false }) {
  const { b, d } = L, f = faces(-X, X, -Z, Z), fh = (H - .3) / floors;
  f.forEach((e, k) => { e.quad(b, 0, e.len, base, H, 0, wall); e.bar(b, 0, e.len, -skirt, base, 0, .07, STONE); for (let r = 0; r < 2; r++) for (let s = (r % 2) * .35 + .02; s < e.len - .3; s += 1.6) e.quad(d, s, Math.min(e.len, s + 1.5), base - .32 - r * .32, base - .04 - r * .32, .082, tone(STONE, .85 + ((r * 3 + Math.round(s * 5)) % 5) * .07)); });
  for (const s of [-1, 1]) { b.pushTri(0, [s * X, H, -Z], [s * X, H, Z], [s * X, H + h, 0], wall, [s, 0, 0]); }
  roof(L, X, Z, H, h);
  f.forEach((e, k) => { if (bare.includes(k)) return; const gable = k % 2 === 1, n = gable ? ends : cols, w = e.len / n;
    for (let r = 0; r < floors; r++) { const y = base + .1 + r * fh; for (let i = 0; i < n; i++) { const m = (i + .5) * w; if (r === 0 && k === 0 && i === door) { // door with a small tiled hood
          e.bar(b, m - .75, m + .75, .1, 2.75, 0, .1, BEAM); e.quad(b, m - .58, m + .58, .15, 2.6, .105, 0x4c6b58); for (const q of [-.3, .3]) for (const [y0, y1] of [[.4, 1.2], [1.4, 2.4]]) e.quad(d, m + q - .2, m + q + .2, y0, y1, .115, tone(0x4c6b58, .78)); e.bar(b, m - 1.1, m + 1.1, 2.85, 2.98, 0, 1, TILE); e.bar(b, m - 1.1, m + 1.1, -skirt, .12, .07, 1.2, STONE); continue; }
        win(L, e, m, y + .55, Math.min(1.15, w * .36), 1.3, { shut, lit: lit(k, r, i), box: r === 1 && !gable }); } }
    if (gable) win(L, e, Z, H + h * .22, .85, 1.05, { shut: 0, lit: lit(k, 9, 0) });
    if (frame) { const y = H - fh, B = (s0, s1, y0, y1) => e.bar(b, s0, s1, y0, y1, 0, .05, BEAM); // half timbering on the upper floor
      B(0, e.len, y - .1, y + .1); B(0, e.len, H - .2, H); for (let i = 0; i <= n; i++) B(Math.max(0, i * w - .09), Math.min(e.len, i * w + .09), y, H);
      const X2 = (a, ya, c, yc) => { const p = e.p(a, ya, .045), q = e.p(c, yc, .045); ribbon(b, [p, q], .17, BEAM); }; X2(.1, y + .1, w * .22, H - .2); X2(e.len - .1, y + .1, e.len - w * .22, H - .2);
      if (gable) { for (const q of [.5, .28, .72]) { const s = e.len * q, top = H + h * (1 - Math.abs(q - .5) * 2) - .12; if (q === .5) { B(s - .08, s + .08, H + h * .22 + 1.2, top); B(s - .08, s + .08, H, H + h * .22 - .1); } else B(s - .08, s + .08, H, top); } B(e.len * .22, e.len * .78, H + h * .42, H + h * .42 + .16); } } });
  if (chimney != null) { const x = X * chimney, z = -Z * .4, y = H + h * .5; addBox(b, x - .35, x + .35, y, H + h + 1, z - .3, z + .3, 0xa5583f); addBox(b, x - .43, x + .43, H + h + .95, H + h + 1.1, z - .38, z + .38, 0x8b8276); }
}
/** Small dormer on the front slope. */
function dormer(L, x, Z, H, h, lit) {
  const { b } = L, k = h / Z, z1 = Z * .78, y0 = H + (Z - z1) * k + .1, zb = Z * .12, w = .85, t = y0 + 1.25;
  b.pushQuad(0, [x - w, y0, z1], [x + w, y0, z1], [x + w, t, z1], [x - w, t, z1], WHITE, [0, 0, 1]); b.pushTri(0, [x - w, t, z1], [x + w, t, z1], [x, t + .75, z1], WHITE, [0, 0, 1]); win(L, faces(x - w, x + w, z1 - 1, z1)[0], w, y0 + .2, .8, .9, { shut: 0, lit });
  for (const s of [-1, 1]) { b.pushTri(0, [x + s * w, y0, z1], [x + s * w, t, z1], [x + s * w, t, z1 - 1.25 / k], WHITE, [s, 0, 0]); b.pushQuad(0, [x + s * (w + .2), t - .17, z1 + .25], [x, t + .8, z1 + .25], [x, t + .8, zb], [x + s * (w + .2), t - .17, zb + .4], tone(TILE, 1.02), [s * .8, 1, 0]); }
}

/** Square event tent: four posts, valance and a low pyramid of cloth. */
function tent(L, x, z, y, w, l, ry, hex = 0xd2d3cd, top = 0xaebbb0, H = 2.6) {
  place(L, { x, y, z, ry }, () => { const { b, d } = L, X = w / 2, Z = l / 2, c = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    c.forEach(([p, q], i) => { const [u, v] = c[(i + 1) % 4], N = [(p + u) / 2, 1.5, (q + v) / 2], k = .72; addBox(b, p - .06, p + .06, -.9, H, q - .06, q + .06, 0x9ea19f);
      b.pushQuad(0, [p, H, q], [u, H, v], [u * k, H + .32, v * k], [p * k, H + .32, q * k], hex, N); b.pushTri(0, [p * k, H + .32, q * k], [u * k, H + .32, v * k], [0, H + 1.15, 0], top, N); b.pushQuad(0, [p, H - .3, q], [u, H - .3, v], [u, H, v], [p, H, q], tone(hex, .93), [p + u, 0, q + v]);
      ribbon(d, [[p, H + .02, q], [0, H + 1.17, 0]], .05, tone(hex, .75)); });
    addBox(d, -X * .55, X * .55, .7, .78, -.4, .4, 0x8c7253, 0, { bottom: true }); for (const s of [-1, 1]) addBox(d, s * X * .4 - .05, s * X * .4 + .05, -.6, .7, -.3, .3, 0x6a5a48); });
}

export function germanVillage() {
  const L = createLeveled({ flat: true, matte: { rough: .82 }, emissive: [1, .82, .52], seed: 2001 }), { b, d } = L, O = [6, 8];
  const at = (x, z, y, ry, fn) => place(L, { x: x - O[0], y, z: z - O[1], ry }, fn), lit = q => (k, r, i) => (k * 3 + r * 5 + i * 7 + q) % 5 === 0;
  // Exhibition hall on the east side: a long range between two cross gables, front to the square.
  at(17, -5.3, -1.6, -1.209, () => { house(L, { X: 8.6, Z: 4.7, H: 6.2, h: 4.2, cols: 5, ends: 2, door: 2, wall: 0xd9d3c4, shut: 0, frame: 1, chimney: null, bare: [1, 3], lit: lit(1) }); dormer(L, 0, 4.7, 6.2, 4.2, true);
    addBox(b, -4.2, 4.2, 3.05, 3.2, 4.7, 7.6, 0x59605c, 0, { bottom: true }); for (const x of [-4, 0, 4]) addBox(b, x - .07, x + .07, -1, 3.05, 7.3, 7.44, 0x59605c); });
  at(12.7, -16.6, -1.6, .367, () => house(L, { X: 5.9, Z: 4.5, H: 6.4, h: 4.7, cols: 3, ends: 2, door: 9, wall: 0xd8d2c4, frame: 1, shut: 0, chimney: null, skirt: 5, bare: [0], lit: lit(2) }));
  at(21.6, 7, -1.6, .278, () => house(L, { X: 6.1, Z: 4.3, H: 6.4, h: 4.5, cols: 3, ends: 2, door: 9, wall: 0xd2c6a9, shut: 0x7d4a3c, chimney: null, bare: [2], lit: lit(3) }));
  // Round stair turret with a blue green pointed roof, between the hall and the house by the lane.
  at(6.4, -20, -2.6, 0, () => { addPolyFrustum(b, { cx: 0, cz: 0, y0: -3, y1: 1, r0: 2.3, r1: 2.3, sides: 16, hex: STONE }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 1, y1: 8.6, r0: 2.15, r1: 2.15, sides: 16, hex: 0xd6cfbf }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 8.45, y1: 8.75, r0: 2.4, r1: 2.75, sides: 16, hex: 0x8d7f6c }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 8.75, y1: 13.2, r0: 2.75, r1: .05, sides: 16, hex: 0x4d6d6a, altHex: 0x557672 }); addStrut(b, [0, 13, 0], [0, 14, 0], .04, 0x4a4a46);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .2, y = 2.2 + i % 4 * 1.55, c = Math.cos(a), n = Math.sin(a), q = (u, v, r) => [c * r - n * u, y + v, n * r + c * u]; b.pushQuad(0, q(-.42, -.1, 2.16), q(-.42, 1.3, 2.16), q(.42, 1.3, 2.16), q(.42, -.1, 2.16), SASH, [c, 0, n]); b.pushQuad(i % 3 ? 1 : GLOW, q(-.3, 0, 2.19), q(-.3, 1.2, 2.19), q(.3, 1.2, 2.19), q(.3, 0, 2.19), i % 3 ? 0x52666f : 0xf0dab0, [c, 0, n]); } });
  at(2.9, -25, -3.4, -1.918, () => house(L, { X: 4.3, Z: 4.1, H: 5.8, h: 4.2, cols: 2, ends: 2, door: 0, wall: 0xdcd6c6, shut: 0x5f6f58, chimney: -.5, skirt: 5, lit: lit(1) }));
  // Two gabled houses at the south east end, joined by a flat link.
  at(28.2, 21.3, -.9, .24, () => { house(L, { X: 5.4, Z: 4.2, H: 5.6, h: 4, cols: 3, ends: 2, door: 9, wall: 0xd8d2c4, frame: 1, shut: 0, chimney: null, bare: [0], lit: lit(0) }); addBox(b, -4.6, 4.6, -3, 3.3, 4, 8, 0xc7bfae); addBox(b, -4.8, 4.8, 3.3, 3.5, 4.3, 7.9, 0x8b8c88); });
  at(30.6, 32.4, -.9, .24, () => house(L, { X: 5.4, Z: 3.9, H: 5.6, h: 3.8, cols: 3, ends: 2, door: 1, wall: 0xcfb79a, shut: 0x5f6f86, chimney: .5, bare: [2], lit: lit(2) }));
  // Glazed canopy walk between the hall and those houses.
  at(27.1, 12.2, -1.1, .19, () => { addBox(b, -10, 10, 2.95, 3.1, -1.9, 1.9, 0x8a9a94, 0, { bottom: true }); for (let i = 0; i <= 8; i++) { const x = -9.8 + i * 2.45; ribbon(d, [[x, 3.12, -1.9], [x, 3.12, 1.9]], .08, 0xb9bfba, { across: [1, 0, 0] }); if (i % 2 === 0) for (const z of [-1.7, 1.7]) addBox(b, x - .06, x + .06, -1.5, 2.95, z - .06, z + .06, 0x6e7471); } });
  // Tan gabled house at the west end.
  at(-33.5, 5.4, -.9, -.405, () => house(L, { X: 6.2, Z: 2.9, H: 3.3, h: 2.1, floors: 1, cols: 4, ends: 1, door: 1, wall: 0xd5cbb4, shut: 0x6b5a48, chimney: null, lit: lit(1) }));
  // Food stalls with white roofs along the south west edge.
  at(-18.6, 11.3, .75, -.643, () => { const e = faces(-9.2, 9.2, -2.5, 2.5); e.forEach((f, k) => { f.quad(b, 0, f.len, -2.5, 2.7, 0, 0xcfccc0); if (k === 2) for (let i = 0; i < 5; i++) { const s = 1 + i * 3.45; f.quad(b, s, s + 2.6, 1, 2.3, .03, i % 2 ? 0x4b5256 : 0xe5cfa0, i % 2 ? 1 : GLOW); f.bar(b, s - .1, s + 2.7, .86, 1, .02, .4, 0x8c7253); f.quad(d, s + 1.27, s + 1.33, 1, 2.3, .05, SASH); } });
    for (const [x0, x1] of [[-9.5, -.1], [.1, 9.5]]) for (const s of [-1, 1]) { b.pushQuad(0, [x0, 2.75, s * 2.9], [x1, 2.75, s * 2.9], [x1, 3.6, 0], [x0, 3.6, 0], 0xd3d3ce, [0, 3, s]); b.pushQuad(0, [x0, 2.6, s * 2.9], [x1, 2.6, s * 2.9], [x1, 2.75, s * 2.9], [x0, 2.75, s * 2.9], 0xaeb0ac, [0, 0, s]); for (const x of [x0, x1]) b.pushTri(0, [x, 2.7, -2.9], [x, 2.7, 2.9], [x, 3.6, 0], 0xc3c3bd, [x < (x0 + x1) / 2 ? -1 : 1, 0, 0]); } });
  // Event tents where the aerial view shows them.
  const T = (x, z, y, w, l, ry, ...c) => tent(L, x - O[0], z - O[1], y, w, l, ry, ...c);
  for (const [x, z, y, w, r] of [[-17.6, -23, -3.2, 4.6, -.2], [-1.9, -19.8, -2.6, 4.6, -.4], [7, -32, -4.4, 4.2, .75], [11.2, -27, -4.4, 4, .35], [12.4, -22.6, -4.3, 4, .3], [6.2, -7, -1.6, 3, .25], [7.4, -3.6, -1.4, 3, .25], [-9.4, 20.8, 1.35, 4.6, -.65], [-5.6, 23.6, 1.6, 4.6, -.65], [-1.6, 26.6, 1.6, 4.6, -.65]]) T(x, z, y, w, w, r);
  T(-16.4, 7.2, .3, 5.4, 4.6, -.64, 0x6f777c, 0x7d868b); T(-9.4, 12.6, .3, 8, 4.8, -.64, 0xcfcfd2, 0xb4afc0);
  for (const [x, z, y] of [[-14, -8, -.9], [3, -12, -1.6], [-2, 6, .1], [12, 18, 0]]) lamp(L, x - O[0], z - O[1], y, 3.2, 0x39423e);
  bench(L, -9, -6, -.1, 1.8); bench(L, 1, 8, .3, 1.8);
  return L;
}
