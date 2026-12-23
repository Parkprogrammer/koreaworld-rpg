// Jeju Dream Tower: 38 floors and 169 m, two hotel towers on a podium with an
// outdoor pool deck at 62 m. The podium screen is built of hexagonal cells, each
// with a hole through its centre, folded like the island's columnar basalt.
// Plot, tower positions, window rhythm, lobby and deck layout are estimated.
// Local +X is east, -Z north. The junction and the main doors are on the north.
import { ShapeUtils, Vector2 } from 'three';
import { signText } from './lib/hangul-mesh.mjs';
import { runFrame } from './lib/jeju-kit.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(169, [.66, .47, .26]), id = 'jeju-dream-tower';
b.matteOpts.rough = .46; b.matteOpts.metal = .1;
const DECK = 62, ROOF = 169, SKIRT = -3.3, BASE = 13.6;
const ivory = 0xcfc9bb, pale = 0xb4bcc0, dark = 0x343a40, basalt = 0x4a4a4c, glass = 0x3f6478, warm = 0x9a8a72, gold = 0xb08d4c;

// The plot, walked so that the outside is on the right-hand side of the map.
const plan = [[11, -79], [0, -56], [-47, -56], [-55, -53], [-63, -46], [-68, -36], [-70, -24], [-47, 43], [-32, 46], [-36, 60], [3, 65], [4, 56], [43, 39], [35, 26], [52, -4], [52, -78]];
const edges = pts => pts.map((p, i) => runFrame(p, pts[(i + 1) % pts.length]));
const cap = (pts, y, hex, bucket) => { for (const t of ShapeUtils.triangulateShape(pts.map(p => new Vector2(p[0], p[1])), [])) { const q = t.map(i => [pts[i][0], y, pts[i][1]]); const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); addTri(b, ...(up > 0 ? q : q.reverse()), hex, bucket); } };
// Horizontal fin: front, top and underside.
const fin = (f, u0, u1, y0, y1, d, hex, back = 0) => { panel(b, f, u0, u1, y0, y1, d, hex); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, back), f(u0, y1, back), hex); addQuad(b, f(u0, y0, back), f(u1, y0, back), f(u1, y0, d), f(u0, y0, d), shade(hex, .7)); };

// ---- podium shell
const sides = edges(plan), front = [15, 0, 1, 2, 3, 4, 5, 6];
cap(plan, DECK - .02, 0x8c877e);
sides.forEach(({ f, l }, i) => {
  const show = front.includes(i);
  panel(b, f, 0, l, SKIRT, show ? 0 : BASE, 0, basalt);
  panel(b, f, 0, l, BASE, 56.4, 0, show ? 0x6f7174 : 0x9c9b95);
  // Top storey: a set-back glass band under a deep parapet.
  panel(b, f, 0, l, 56.4, 60.4, -.02, 0x2f4552);
  for (let n = Math.max(1, Math.round(l / 5)), k = 0; k < n; k++) { if (b.rng() < .4) panel(b, f, (k + .08) * l / n, (k + .92) * l / n, 56.9, 60, .03, 0x8d9a98, GLOW); panel(b, f, k * l / n - .14, k * l / n + .14, 56.4, 60.4, .12, pale); }
  fin(f, -.2, l + .2, 60.4, 63.1, .7, ivory, -.35); panel(b, (u, y, d) => f(l - u, y, -d), -.2, l + .2, DECK - .1, 63.1, .35, ivory);
  fin(f, -.2, l + .2, 55.7, 56.4, .7, ivory);
  if (show) fin(f, -.2, l + .2, BASE - .7, BASE + .5, .9, ivory);
  else {
    // Rear side: car ramps and service floors behind louvres and window bands.
    for (let h = 0; h < 5; h++) {
      const y = 15 + h * 8.1; panel(b, f, .8, l - .8, y, y + 4.4, .02, h % 2 ? 0x46525a : 0x3a474f);
      if (l > 12) for (let k = 1; k <= 2; k++) panel(b, f, .8, l - .8, y + k * 1.45 - .14, y + k * 1.45 + .14, .16, pale);
      fin(f, 0, l, y + 4.4, y + 5.1, .55, ivory); fin(f, 0, l, y - .5, y, .55, ivory);
      if (l > 12) for (let n = Math.round(l / 8), k = 1; k < n; k++) panel(b, f, k * l / n - .35, k * l / n + .35, y, y + 4.4, .3, 0xa9a69c);
    }
    for (const h of [2.6, 6.2, 9.8]) panel(b, f, 0, l, h, h + .18, .02, 0x65645f);
  }
});

// ---- hexagon screen. The cells follow the bends of the street side.
{
  const runs = front.map(i => sides[i]), total = runs.reduce((a, r) => a + r.l, 0), near = 1.6;
  const at = (s, y, d) => {
    let q = Math.max(.02, Math.min(total - .02, s)), k = 0; while (q > runs[k].l) q -= runs[k++].l;
    const r = runs[k], p = r.f(q, y, 0), e = r.f(q, y, 1), o = q < near ? runs[k - 1] : r.l - q < near ? runs[k + 1] : null;
    let n = [e[0] - p[0], e[2] - p[2]];
    if (o) { const a = o.f(0, 0, 0), c = o.f(0, 0, 1), w = .5 * (1 - Math.min(q, r.l - q) / near); n = [n[0] * (1 - w) + (c[0] - a[0]) * w, n[1] * (1 - w) + (c[2] - a[2]) * w]; const m = Math.hypot(...n); n = n.map(v => v / m); }
    return [p[0] + n[0] * d, y, p[2] + n[1] * d];
  };
  const cols = 31, w = total / cols, rows = 6, R = 4.15, pitch = 6.35, y0 = BASE + .5 + R + .3;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols - j % 2; i++) {
    const s = (i + .5 + .5 * (j % 2)) * w, y = y0 + j * pitch, fold = Math.sin(s / 17 + j * .55), on = (j + 7 - Math.round(2.2 * Math.sin(s / 21))) % 5 === 0;
    const hex = [[0, -1], [.5, -.5], [.5, .5], [0, 1], [-.5, .5], [-.5, -.5]];
    // Outer collar rising to the rim, then the funnel back to the hole.
    const out = hex.map(([u, v]) => at(s + u * w * .985, y + v * R * .985, .06)), rim = hex.map(([u, v]) => at(s + u * w * .68 + fold * .35, y + v * R * .68 + .2, 1.05 + fold * .25)), eye = at(s - fold * .8, y - .55, .1), base = jitter(b, 0xc4bfb3, .06);
    for (let k = 0; k < 6; k++) { const m = (k + 1) % 6; addQuad(b, out[k], out[m], rim[m], rim[k], base); addTri(b, rim[k], rim[m], eye, on ? 0xa3937a : shade([0x6f8791, 0x8ba0a6, 0x7b8f99][(i + j) % 3], .85 + .25 * (k % 3) / 2), on ? GLOW : 0); }
  }
}

// ---- lobby floors: tall glazing between stone piers, two entrances
for (const i of front) {
  const { f, l } = sides[i], n = Math.max(1, Math.round(l / 6)), w = l / n, door = i === 1 || i === 6 ? n >> 1 : -9;
  panel(b, f, 0, l, 0, BASE - .7, -.02, 0x2c404b);
  panel(b, f, 0, l, 0, .5, .12, basalt);
  for (let k = 0; k <= n; k++) if (k < n || i === 6) bar(b, f, k * w - .42, k * w + .42, 0, BASE - .7, 0, .62, k % 2 ? warm : 0xa39680);
  for (let k = 0; k < n; k++) {
    const a = k * w + .42, c = (k + 1) * w - .42, near = Math.abs(k - door) < 2;
    if (!near) panel(b, f, a, c, .5, 5, .03, k % 3 ? 0x7f7a6a : 0x54646b, k % 3 ? GLOW : 0);
    panel(b, f, (a + c) / 2 - .07, (a + c) / 2 + .07, near ? 5 : .5, BASE - .7, .1, pale);
    for (const y of near ? [5.2, 9.2] : [2.8, 5.2, 9.2]) panel(b, f, a, c, y - .09, y + .09, .12, y === 5.2 ? warm : pale);
  }
  if (door > 0) {
    const c = (door + .5) * w;
    for (let k = -3; k <= 3; k++) { // glass doors with pull bars
      const u = c + k * 2.05; panel(b, f, u - .95, u + .95, .06, 3.1, .1, k % 2 ? 0x8b8672 : 0xa09677, GLOW); bar(b, f, u - 1.06, u - .95, 0, 3.2, .05, .3, dark); bar(b, f, u + .95, u + 1.06, 0, 3.2, .05, .3, dark);
      for (const s of BOTH) panel(b, f, u + s * .14 - .04, u + s * .14 + .04, .9, 2.1, .16, gold);
    }
    panel(b, f, c - 7.6, c + 7.6, 3.2, 4.9, .1, 0x3a5562);
    // Canopy with a lit soffit on four round posts, and the name above it.
    bar(b, f, c - 10.5, c + 10.5, 5, 5.9, 0, 6.2, 0x5d5148); addQuad(b, f(c - 10, 4.98, .3), f(c + 10, 4.98, .3), f(c + 10, 4.98, 5.9), f(c - 10, 4.98, 5.9), 0xc8ae84, GLOW); panel(b, f, c - 10.5, c + 10.5, 5.3, 5.45, 6.24, gold);
    for (const u of [-9.4, -3.6, 3.6, 9.4]) { const p = f(c + u, 0, 5.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: -.6, y1: 5, r0: .32, r1: .28, sides: 8, hex: warm, capTop: false }); }
    signText(b, f, '제주 드림타워', c, 6.35, 1.8, { d: 5.92, hex: 0xe2d3b2, bucket: GLOW, gap: .18 }); bar(b, f, c - 6.6, c + 6.6, 5.9, 8.6, 5.6, 5.86, dark); panel(b, (u, y, d) => f(2 * c - u, y, d), c - 6.6, c + 6.6, 5.9, 8.6, 5.6, dark);
    // Low steps fanning out to the pavement.
    for (let k = 0; k < 3; k++) fin(f, c - 11 - k * .4, c + 11 + k * .4, k === 2 ? SKIRT : -.17 * k - .4, .1 - .17 * k, 6.8 + k * .45, k % 2 ? 0x77756f : 0x85827a);
  }
}

// ---- towers: glass floors between projecting slab edges
function tower(x, z, W, D) {
  const c = 4, a = W / 2, e = D / 2, pts = [[-a + c, e], [a - c, e], [a, e - c], [a, -e + c], [a - c, -e], [-a + c, -e], [-a, -e + c], [-a, e - c]].map(([u, v]) => [x + u, z + v]), H = 3.3, floors = 31;
  cap(pts, 166.6, 0x5b6063);
  edges(pts).forEach(({ f, l }, i) => {
    const n = Math.max(1, Math.round(l / 5.8)), w = l / n, dusk = [1, .92, .86, .92, 1.02, 1.08, 1.12, 1.08][i];
    for (let k = 0; k < floors; k++) {
      const y = DECK + 1.6 + k * H, sky = .8 + .5 * k / floors, top = k === floors - 1;
      if (k % 2 === 0) panel(b, f, 0, l, y, y + (top ? 1 : 2) * H, 0, shade(glass, sky * dusk * (.94 + b.rng() * .12)));
      if (n > 1) for (let m = 0; m < n; m++) {
        const r = b.rng(); if (top ? m % 3 : r < .1) panel(b, f, m * w + .3, (m + 1) * w - .3, y + .55, y + H - .3, .05, 0x86999c, GLOW);
        else if (!top && r < .2) panel(b, f, m * w + .2, (m + 1) * w - .2, y + .42, y + H, .04, shade(glass, sky * dusk * (r < .15 ? 1.38 : .7)));
      }
      if (k % 10 === 0) fin(f, -.12, l + .12, y - .16, y + .36, .75, ivory);
      else panel(b, f, -.1, l + .1, y - .18, y + .32, .26, pale);
    }
    for (let m = 0; m <= n; m++) panel(b, f, Math.max(0, m * w - .13), Math.min(l, m * w + .13), DECK + 1.6, 164, .24, m % 2 ? 0x8b979d : pale);
    // Crown: the lounge floor under a screen of fins.
    const y = DECK + 1.6 + floors * H; panel(b, f, 0, l, DECK, DECK + 1.6, 0, 0x3a464d);
    fin(f, -.25, l + .25, y - .2, y + .45, .95, ivory); panel(b, f, 0, l, y, ROOF - .5, .12, 0x46565f);
    for (let m = 0, q = Math.round(l / 3); m <= q; m++) panel(b, f, m * l / q - .2, m * l / q + .2, y + .45, ROOF - .5, .5, 0x9da7ab);
    panel(b, f, 0, l, y + .5, y + .72, .62, 0xc2a070, GLOW);
    fin(f, -.25, l + .25, ROOF - .5, ROOF, .8, ivory, -.6); panel(b, (u, h, d) => f(l - u, h, -d), 0, l, 166.6, ROOF, .5, 0x6a7174);
  });
  // Roof plant: cooling towers, a lift house and a gondola track.
  for (const k of [-1, 0, 1]) {
    const [u, v] = W > D ? [x + k * 19, z] : [x, z + k * 19]; addBox(b, u - 6, u + 6, 166.6, k ? 168 : 168.6, v - 6, v + 6, k ? 0x8b9194 : 0xa5a299);
    if (k) for (const s of BOTH) for (const t of BOTH) { addPolyFrustum(b, { cx: u + s * 2.9, cz: v + t * 2.9, y0: 168, y1: 168.55, r0: 2.1, r1: 2.3, sides: 8, hex: 0x4d5356 }); }
  }
}
tower(30, -34, 40, 74); tower(-8, 27, 74, 32);

// ---- pool deck on level 8 (62 m)
{
  const slab = (x, z, w, d, y0, y1, hex, bucket = 0) => addBox(b, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, hex, bucket);
  slab(-26, -23, 58, 52, DECK - .1, DECK + .2, 0x94785a);
  for (let i = 0; i < 9; i++) slab(-26, -46.5 + i * 5.8, 57.8, .1, DECK + .1, DECK + .215, 0x7b634a);
  slab(-31, -31, 31, 20, DECK + .2, DECK + .55, gold); slab(-31, -31, 28.4, 17.4, DECK + .3, DECK + .59, 0x3c8289);
  for (let i = 1; i < 6; i++) slab(-31, -39.7 + i * 2.9, 28.4, .16, DECK + .4, DECK + .6, 0x5b9da0);
  for (const [x, z, r] of [[-8, -40, 4.4], [-7, -28, 3.2], [-43, -8, 3.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: DECK, y1: DECK + .8, r0: r, r1: r, sides: 16, hex: gold }); addPolyFrustum(b, { cx: x, cz: z, y0: DECK + .5, y1: DECK + .84, r0: r - .5, r1: r - .5, sides: 16, hex: 0x5b9da0 }); }
  for (let i = 0; i < 8; i++) { slab(-46 + i * 4, -44.5, 1.1, 2.1, DECK + .3, DECK + .55, 0xc9c1ae); if (i % 2) { addPolyFrustum(b, { cx: -44 + i * 4, cz: -45, y0: DECK + 2.3, y1: DECK + 3, r0: 1.7, r1: .1, sides: 6, hex: 0xbdb39c }); slab(-44 + i * 4, -45, .1, .1, DECK, DECK + 2.4, 0x7f7467); } }
  for (let i = 0; i < 5; i++) { // cabanas
    const x = -36 + 7 * i; slab(x, -13, 5.6, 5, DECK + 2.9, DECK + 3.15, 0xc7bda6); slab(x, -11.6, 4.4, 1.6, DECK + .2, DECK + .7, 0x8d8272);
    for (const s of BOTH) slab(x + s * 2.6, -13, .22, 4.6, DECK + .2, DECK + 2.9, 0x82684f);
  }
  for (const [x, z, w, d] of [[-50, -40, 3, 10], [-54, -20, 3, 16], [-28, -51.5, 34, 2]]) { slab(x, z, w, d, DECK, DECK + .8, 0x7f796d); slab(x, z, w - .4, d - .4, DECK + .7, DECK + 1.5, 0x47573d); }
}
await finishModel(b, id, { quantum: .006, fine: 1 });
