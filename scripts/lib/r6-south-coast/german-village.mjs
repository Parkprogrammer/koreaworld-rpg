// The square of the German Village (Dogil Maeul) in Mulgeon-ri, Namhae, with the houses round it.
// Facts: homes of returned miners and nurses on a hillside, German style with red roofs and bright walls; the exhibition hall about 30 m from the
//   listed coordinate: https://www.ktriptips.com/kor/tourspot/129489
// Plan: six OpenStreetMap footprints (ODbL) round an open space at that coordinate; ground from the terrain model.
// Estimated: heights and roof forms, timber framing, colours, windows, the clock tower on the corner house and the ridge turret.
// Origin: ground in the open space between the houses. x east, z south.
import { createLeveled, addBox, addStrut, addPolyFrustum, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, lamp, bench, steps } from './parts.mjs';

const TILE = 0xb8633f, BEAM = 0x6d4a35, WHITE = 0xd8d2c4, STONE = 0xa39a8b, SASH = 0xdcd8cd;

/** Steep tiled gable roof, ridge along x, with rolls up close. */
function roof(L, X, Z, y, h, o = {}) {
  const { b, d } = L, ov = o.over ?? .55, ox = X + (o.ends ?? .45), k = h / Z, oz = Z + ov, y0 = y - ov * k, t = .2, hex = o.hex ?? TILE, x0 = o.x0 ?? -ox, x1 = o.x1 ?? ox;
  for (const s of [1, -1]) { const N = [0, 1, s * k];
    const m = 3; for (let i = 0; i < m; i++) { const f = i / m, g = (i + 1) / m, P = (x, q) => [x, y0 + t + (h + ov * k) * q, s * oz * (1 - q)]; b.pushQuad(0, P(x0, f), P(x1, f), P(x1, g), P(x0, g), tone(hex, [.95, 1, 1.05][i]), N);
      if (i) d.pushQuad(0, P(x0, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f).map((v, a) => a === 1 ? v + .03 : v), P(x1, f + .02).map((v, a) => a === 1 ? v + .03 : v), P(x0, f + .02).map((v, a) => a === 1 ? v + .03 : v), tone(hex, .7), N); }
    const n = Math.round((x1 - x0) / .78); for (let i = 0; i <= n; i++) { const x = x0 + .06 + (x1 - x0 - .12) * i / n, P = (dx, dy, q) => [x + dx, y0 + t + dy + (h + ov * k) * q, s * oz * (1 - q)]; d.pushQuad(0, P(-.09, .02, 0), P(-.09, .02, 1), P(.07, .1, 1), P(.07, .1, 0), tone(hex, i % 2 ? 1.13 : 1.06), [-.4, 1, s * k]); }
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
function house(L, { X, Z, H, h, wall = WHITE, base = .9, frame = 0, shut, cols = 3, ends = 2, door = 1, skirt = 4, chimney = .5, floors = 2, lit = () => false }) {
  const { b, d } = L, f = faces(-X, X, -Z, Z), fh = (H - .3) / floors;
  f.forEach((e, k) => { e.quad(b, 0, e.len, base, H, 0, wall); e.bar(b, 0, e.len, -skirt, base, 0, .07, STONE); for (let r = 0; r < 2; r++) for (let s = (r % 2) * .35 + .02; s < e.len - .3; s += 1.15) e.quad(d, s, Math.min(e.len, s + 1.05), base - .32 - r * .32, base - .04 - r * .32, .082, tone(STONE, .85 + ((r * 3 + Math.round(s * 5)) % 5) * .07)); });
  for (const s of [-1, 1]) { b.pushTri(0, [s * X, H, -Z], [s * X, H, Z], [s * X, H + h, 0], wall, [s, 0, 0]); }
  roof(L, X, Z, H, h);
  f.forEach((e, k) => { const gable = k % 2 === 1, n = gable ? ends : cols, w = e.len / n;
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

export function germanVillage() {
  const L = createLeveled({ flat: true, matte: { rough: .82 }, emissive: [1, .82, .52], seed: 2001 }), { b, d } = L, O = [14, 16];
  const at = (x, z, y, ry, fn) => place(L, { x: x - O[0], y, z: z - O[1], ry }, fn), lit = q => (k, r, i) => (k * 3 + r * 5 + i * 7 + q) % 4 === 0;
  // Long hall east of the square: footprints 23 and 41 in one range. The front looks west to the square.
  at(24.9, -1.9, -2.2, -Math.PI / 2 - .31, () => { house(L, { X: 10, Z: 4.4, H: 6.4, h: 4.6, cols: 5, ends: 2, door: 2, wall: 0xd9d1bd, frame: 1, shut: 0, chimney: null, skirt: 5, lit: lit(1) }); dormer(L, -5.2, 4.4, 6.4, 4.6, true); dormer(L, 5.2, 4.4, 6.4, 4.6, false);
    addBox(b, -.95, .95, 10.4, 12.6, -.95, .95, 0xcfc6b2); for (const e of faces(-.95, .95, -.95, .95)) { e.quad(b, .45, 1.45, 11.5, 12.45, .02, 0x4b443c); for (const y of [11.65, 11.85, 12.05, 12.25]) e.quad(d, .45, 1.45, y, y + .07, .035, 0x8d7a64); } addPolyFrustum(b, { cx: 0, cz: 0, y0: 12.6, y1: 14.9, r0: 1.75, r1: .05, sides: 4, hex: TILE }); addStrut(b, [0, 14.8, 0], [0, 15.6, 0], .04, 0x4a4a46); });
  // Corner house with the clock tower.
  at(30.6, 13.4, -1.1, -.37 + Math.PI, () => { house(L, { X: 5.3, Z: 4.6, H: 6, h: 4.4, cols: 3, ends: 2, door: 1, wall: 0xd8d2c4, shut: 0x8a4a3c, chimney: -.4, lit: lit(2) });
    const x0 = 3.1, x1 = 6.5, z0 = 2.2, z1 = 5.6, T = 11.2; addBox(b, x0, x1, -4, T, z0, z1, 0xc9bda6); for (const e of faces(x0, x1, z0, z1)) { for (const y of [3, 6, 8.2]) e.bar(b, 0, e.len, y, y + .14, 0, .06, STONE); for (let y = .2, r = 0; y < T - .3; y += .62, r++) for (const s of [0, e.len - .55]) e.quad(d, s, s + (r % 2 ? .55 : .38), y, y + .5, .03, STONE); const m = e.len / 2; e.bar(b, m - .3, m + .3, 4, 5.4, 0, .06, SASH); e.quad(b, m - .22, m + .22, 4.08, 5.32, .07, 0x52666f, 1);
      const c = (r, a, o) => e.p(m + Math.sin(a) * r, 9.7 + Math.cos(a) * r, o); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, g = (i + 1) / 16 * 6.283; b.pushTri(GLOW, c(0, 0, .05), c(.85, a, .05), c(.85, g, .05), 0xefe6cf); b.pushQuad(0, c(.85, a, .06), c(.85, g, .06), c(1, g, .06), c(1, a, .06), 0x4a4038); if (i % 4 === 0) d.pushQuad(0, c(.62, a - .06, .07), c(.8, a - .05, .07), c(.8, a + .05, .07), c(.62, a + .06, .07), 0x33302c); } ribbon(b, [c(0, 0, .075), c(.55, .9, .075)], .08, 0x33302c); ribbon(b, [c(0, 0, .075), c(.74, 5.4, .075)], .06, 0x33302c); }
    addBox(b, x0 - .22, x1 + .22, T - .02, T + .22, z0 - .22, z1 + .22, 0x8d7f6c, 0, { bottom: true }); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; addPolyFrustum(b, { cx, cz, y0: T + .22, y1: T + 1.1, r0: 2.75, r1: 1.75, sides: 4, hex: TILE }); addPolyFrustum(b, { cx, cz, y0: T + 1.1, y1: T + 4.6, r0: 1.75, r1: .06, sides: 4, hex: TILE, altHex: tone(TILE, .95) }); addStrut(b, [cx, T + 4.5, cz], [cx, T + 5.4, cz], .04, 0x4a4a46); });
  // Narrow row on the west side.
  at(-6.4, 22.2, .75, Math.PI - .608, () => house(L, { X: 8, Z: 2.75, H: 5.5, h: 3.1, cols: 5, ends: 1, door: 2, wall: 0xdccf9f, shut: 0x55745e, chimney: .6, lit: lit(3) }));
  // Two linked houses on the south side, gables to the square.
  at(39.7, 33.8, .3, Math.PI + .26, () => house(L, { X: 4.5, Z: 3.4, H: 5.4, h: 3.8, cols: 2, ends: 2, door: 0, wall: 0xd8d2c4, frame: 1, shut: 0, chimney: null, lit: lit(0) })); at(39.6, 41, .5, Math.PI / 2 + .26, () => house(L, { X: 4.4, Z: 4.9, H: 5.6, h: 5, cols: 2, ends: 3, door: 9, wall: 0xcfb79a, shut: 0x5f6f86, chimney: .5, lit: lit(2) }));
  // Square house down the lane.
  at(13.4, -18, -3.2, .36, () => { house(L, { X: 4.2, Z: 4, H: 5.4, h: 4.2, cols: 2, ends: 2, door: 0, wall: 0xdcd6c6, shut: 0x8a4a3c, chimney: -.5, skirt: 4, lit: lit(1) }); });
  for (const [x, z, y] of [[-9, 1, -.6], [6, -3, -.6], [-3, 12, .5], [12, 14, .4]]) lamp(L, x, z, y, 3.2, 0x39423e);
  bench(L, -6.5, 4, -.1, 1.8); bench(L, 2, 9, .35, 1.8);
  return L;
}
