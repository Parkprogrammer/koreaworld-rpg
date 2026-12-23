// Mungyeong ceramic museum: a round drum of galleries inside an open ring of posts and beams, a glass
// roofed link and a long flat-roofed hall; to the north a small Mungyeong climbing kiln of clay lumps
// under a shelter. The outline of every part was read from an aerial view. Estimated: heights,
// facings, openings, the ring's section, and the size and place of the kiln.
// World frame: x east, z south; MAIN is turned so that its front (local z) faces the car park.
import { createLeveled, addBox, addPolyFrustum, addStrut, slab, walls, edge, ribbon, surface, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, giwaRoof, tone } from './hanok.mjs';

export const MAIN = { x: 6.4, z: 5.4, ry: -.82, X: 11.2, Z: 7.9 }, DRUM = { x: -12.6, z: -15, r: 8.7, ring: 10.7, cap: 5.4 };
export const KILN = { x: 8.3, z: -27, y: -1.2, ry: .75 };
const FLOOR = .3, BRICK = 0xa27d62, BRICK2 = 0x8c6a53, LIME = 0xcfc8b9, STONE = 0x9c968b, WOOD = 0x6f5742, PANE = 0x4b6474, FRAME = 0x5e5a55, TOP = 8.3, TEAL = 0x6fa58e, TEALD = 0x4f8472, DARK = 0x4b4843;

export function ceramic() {
  const L = createLeveled({ seed: 61, flat: true, emissive: [1, .82, .52], matte: { rough: .82, metal: .02 } });
  place(L, MAIN, () => main(L)); place(L, DRUM, () => drum(L)); place(L, KILN, () => kiln(L));
  return L;
}

/** Brick wall between stone plinth and lime band, courses close up. */
function shell({ b, d }, e, s0 = 0, s1 = e.len) {
  e.quad(b, s0, s1, -2.5, FLOOR + .5, .08, STONE); b.pushQuad(0, e.p(s0, FLOOR + .5, .08), e.p(s1, FLOOR + .5, .08), e.p(s1, FLOOR + .5, 0), e.p(s0, FLOOR + .5, 0), STONE, [0, 1, 0]);
  e.quad(b, s0, s1, FLOOR + .5, 4, 0, BRICK); e.bar(b, s0, s1, 4, 4.45, 0, .08, LIME); e.quad(b, s0, s1, 4.45, TOP - .55, 0, BRICK); e.bar(b, s0, s1, TOP - .55, TOP + .1, 0, .14, LIME);
  for (let y = FLOOR + .75; y < TOP - .6; y += .26) if (y < 3.95 || y > 4.5) e.quad(d, s0, s1, y - .01, y + .01, .01, BRICK2);
}
function opening({ b, d }, e, s, y0, y1, w, lit) {
  e.bar(b, s - w / 2 - .1, s + w / 2 + .1, y0 - .14, y1 + .1, 0, .09, LIME); e.quad(b, s - w / 2, s + w / 2, y0, y1, .1, lit ? 0xecd6a4 : PANE, lit ? GLOW : GLASS);
  const n = w > 2 ? 3 : 2; for (let i = 1; i < n; i++) e.quad(d, s - w / 2 + w * i / n - .035, s - w / 2 + w * i / n + .035, y0, y1, .125, FRAME); e.quad(d, s - w / 2, s + w / 2, y0 + (y1 - y0) * .72 - .03, y0 + (y1 - y0) * .72 + .03, .125, FRAME);
}

/** Parapet ring: outer face, top and inner face down to the roof. */
function parapet(b, ring, y0, y1, t, hex) {
  const n = ring.length, cx = ring.reduce((s, p) => s + p[0], 0) / n, cz = ring.reduce((s, p) => s + p[1], 0) / n, inn = ring.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x - (x - cx) / l * t, z - (z - cz) / l * t]; });
  for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], u = inn[i], v = inn[(i + 1) % n], N = [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz];
    b.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, N); b.pushQuad(0, [p[0], y1, p[1]], [q[0], y1, q[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], tone(hex, 1.06), [0, 1, 0]); b.pushQuad(0, [u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], tone(hex, .9), N.map(k => -k)); }
}

function main(L) {
  const { b, d } = L, { X, Z } = MAIN, R = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]];
  walls(R, (e, i) => {
    shell(L, e); const c = e.p(e.len / 2, 0, 0), front = c[2] > 5, back = c[2] < -5, n = front || back ? 7 : 4, w = e.len / n, flip = e.p(1, 0)[0] < e.p(0, 0)[0];
    if (!back) for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); e.bar(b, s - .3, s + .3, FLOOR, TOP - .55, 0, .22, LIME); }
    for (let k = 0; k < n; k++) { const j = flip ? n - 1 - k : k; if (front && j === 2) continue; if (c[0] < -X + .1 && (j === 2 || j === 3)) continue;
      for (const [a, h] of back ? [[5.2, 6.9]] : [[1.4, 3.5], [5.1, 7.1]]) opening(L, e, (k + .5) * w, a, h, back ? 1.7 : 2.1, (j * 3 + i + (a > 4)) % 5 === 0); }
    if (front) { // Glass entrance bay near the link, under a flat canopy on two posts.
      const m = (flip ? n - 1 - 2 : 2) * w, a = m + .3, z = m + w - .3; e.quad(b, a, z, FLOOR, TOP - .55, .1, PANE, GLASS); for (let k = 0; k <= 4; k++) { const s = a + (z - a) * k / 4; e.bar(b, s - .05, s + .05, FLOOR, TOP - .55, .1, .2, FRAME); }
      for (const h of [2.9, 4.2, 6]) e.bar(h > 3 ? b : d, a, z, h - .06, h + .06, .1, .18, FRAME); e.quad(b, a + .3, z - .3, 4.4, 4.8, .22, 0xf2dcae, GLOW);
      e.bar(b, a - .6, z + .6, 3.4, 3.75, 0, 3, LIME); for (const s of [a - .2, z + .2]) { const p = e.p(s, 0, 2.7); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: -1, y1: 3.4, r0: .2, r1: .18, sides: 8, hex: LIME, capTop: false }); }
      for (let k = 0; k < 2; k++) e.bar(b, a - .8 - k * .3, z + .8 + k * .3, -1.4, FLOOR - .02 - k * .15, 0, 3.4 + k * .35, k ? 0xaaa498 : 0xb4aea2);
      for (const s of [(a + z) / 2 - .14, (a + z) / 2 + .14]) e.bar(d, s - .03, s + .03, 1.3, 2.1, .2, .27, 0xc9c3b6); }
  });
  // Flat roof: teal deck, dark membrane over the south-east part, a sunk plant yard at the north corner.
  parapet(b, R, TOP - .5, TOP + .55, .55, LIME); const flat = (x0, x1, z0, z1, y, hex) => b.pushQuad(0, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, 1, 0]), x0 = -X + .4, x1 = X - .4, z0 = -Z + .4, z1 = Z - .4;
  flat(x0, .9, -2.6, z1, TOP, TEAL); flat(-4.4, .9, z0, -2.6, TOP, TEALD); flat(.9, x1, z0, z1, TOP + .06, DARK); flat(x0, -4.4, z0, -2.6, TOP - 1.6, 0x3f4742);
  for (const [p, q] of [[[x0, -2.6], [-4.4, -2.6]], [[-4.4, -2.6], [-4.4, z0]]]) b.pushQuad(0, [p[0], TOP - 1.6, p[1]], [q[0], TOP - 1.6, q[1]], [q[0], TOP + .3, q[1]], [p[0], TOP + .3, p[1]], LIME, p[1] === q[1] ? [0, 0, -1] : [-1, 0, 0]);
  addBox(b, .7, 1, TOP, TOP + .25, z0, z1, LIME); addBox(b, -2.2, 1.2, TOP, TOP + 2.2, z0 + .3, z0 + 3.3, 0xe4e1d8); addBox(b, -8.6, -6.6, TOP - .1, TOP + .9, -2.5, -.8, 0xd8d5cb);
  for (let i = 0; i < 3; i++) { addBox(d, -1.9 + i * 1.05, -1.1 + i * 1.05, TOP + 2.2, TOP + 2.75, z0 + 1, z0 + 2, 0xb8bab6); } for (let i = 1; i < 9; i++) d.pushQuad(0, [x0, TOP + .02, -2.6 + i * 1.12], [x0, TOP + .02, -2.56 + i * 1.12], [.7, TOP + .02, -2.56 + i * 1.12], [.7, TOP + .02, -2.6 + i * 1.12], TEALD, [0, 1, 0]);
  // Link to the drum: glass walls under a low teal roof.
  const l0 = -X - 6.4, l1 = -X, g0 = -3.6, g1 = 5.2; for (const z of [g0, g1]) { const e = edge([l0, z], [l1, z], z > 0 ? -1 : 1), o = e.p(0, 0, 1)[2] > z === z > 0 ? 1 : -1, f = o > 0 ? e : edge([l0, z], [l1, z], z > 0 ? 1 : -1); f.quad(b, 0, f.len, -1.5, FLOOR, 0, STONE); f.quad(b, 0, f.len, FLOOR, 4.6, 0, PANE, GLASS); for (let k = 0; k <= 4; k++) f.bar(b, f.len * k / 4 - .07, f.len * k / 4 + .07, FLOOR, 4.6, 0, .12, FRAME); f.bar(d, 0, f.len, 2.7, 2.82, 0, .1, FRAME); f.quad(b, .3, f.len - .3, 4.05, 4.4, .02, 0xf2dcae, GLOW); }
  addBox(b, l0, l1, 4.6, 5.05, g0 - .5, g1 + .5, LIME, 0, { bottom: true }); addBox(b, l0 + .2, l1 - .1, 5.05, 5.2, g0 + .2, 0, TEAL); addBox(b, l0 + .2, l1 - .1, 5.05, 5.1, .2, g1, DARK);
}

function drum(L) {
  const { b, d } = L, n = 24, { r, ring, cap } = DRUM, C = (q, m = n) => Array.from({ length: m }, (_, i) => [q * Math.cos(i / m * 6.2832), q * Math.sin(i / m * 6.2832)]);
  walls(C(r), (e, i) => { // Brick skin with tall slots like stoke holes.
    e.quad(b, 0, e.len, -2.5, FLOOR + .5, .05, STONE); e.quad(b, 0, e.len, FLOOR + .5, TOP, 0, i % 2 ? BRICK : tone(BRICK, .97)); e.bar(b, 0, e.len, 4, 4.4, 0, .08, LIME); for (let y = 1.1; y < TOP - .4; y += .52) if (y < 3.9 || y > 4.5) e.quad(d, 0, e.len, y - .012, y + .012, .01, BRICK2);
    if (i % 2) return; const s = e.len / 2, lit = i % 6 === 2; for (const [y0, y1] of [[1.3, 3.5], [5.1, 7.3]]) { e.bar(d, s - .5, s + .5, y0 - .12, y1 + .1, 0, .07, LIME); e.quad(b, s - .38, s + .38, y0, y1, .08, lit ? 0xecd6a4 : PANE, lit ? GLOW : GLASS); }
  });
  parapet(b, C(r), TOP - .4, TOP + .6, .5, LIME); const T = C(r - .4), I = C(cap, n);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.pushQuad(0, [T[i][0], TOP - .1, T[i][1]], [T[j][0], TOP - .1, T[j][1]], [I[j][0], TOP - .1, I[j][1]], [I[i][0], TOP - .1, I[i][1]], 0x5a6d61, [0, 1, 0]); }
  addPolyFrustum(b, { cx: 0, cz: 0, y0: TOP - .1, y1: TOP + 1.2, r0: cap, r1: cap, sides: 24, hex: 0xb9b9ab, capTop: false }); addPolyFrustum(b, { cx: 0, cz: 0, y0: TOP + 1.2, y1: TOP + 1.38, r0: cap + .25, r1: cap + .15, sides: 24, hex: 0x86b39f, capTop: false, capBot: true }); addPolyFrustum(b, { cx: 0, cz: 0, y0: TOP + 1.38, y1: TOP + 2, r0: cap + .15, r1: .2, sides: 24, hex: TEAL });
  // Open ring: posts, a double beam and spokes back to the wall.
  const O = C(ring), P = C(ring - .55); for (let i = 0; i < n; i++) { const j = (i + 1) % n, [p, q, u, v] = [O[i], O[j], P[i], P[j]], N = [p[0] + q[0], 0, p[1] + q[1]];
    b.pushQuad(0, [p[0], 6.3, p[1]], [q[0], 6.3, q[1]], [q[0], 7, q[1]], [p[0], 7, p[1]], LIME, N); b.pushQuad(0, [u[0], 6.3, u[1]], [v[0], 6.3, v[1]], [v[0], 7, v[1]], [u[0], 7, u[1]], tone(LIME, .85), N.map(k => -k)); b.pushQuad(0, [p[0], 7, p[1]], [q[0], 7, q[1]], [v[0], 7, v[1]], [u[0], 7, u[1]], tone(LIME, 1.06), [0, 1, 0]); b.pushQuad(0, [p[0], 6.3, p[1]], [q[0], 6.3, q[1]], [v[0], 6.3, v[1]], [u[0], 6.3, u[1]], tone(LIME, .7), [0, -1, 0]);
    if (i % 2 === 0) { const a = i / n * 6.2832, m = ring - .28; addPolyFrustum(b, { cx: m * Math.cos(a), cz: m * Math.sin(a), y0: -2, y1: 6.3, r0: .27, r1: .24, sides: 8, hex: LIME, capTop: false }); addStrut(b, [m * Math.cos(a), 6.65, m * Math.sin(a)], [(r - .1) * Math.cos(a), 6.65, (r - .1) * Math.sin(a)], .12, LIME); } }
}

/** Climbing kiln: fire box and four clay domes growing uphill, chimney holes at the end. */
export const DOMES = Array.from({ length: 4 }, (_, i) => ({ x: -2.35 + i * 1.75 + i * i * .05, y: .25 + i * .3, r: 1.05 + i * .09, w: 1.35 + i * .1 }));
function kiln(L) {
  const { b, d } = L, CLAY = 0xa9794f, DARK = 0x3a2a20, rng = mulberry32(9);
  // Sloping earth bed.
  const e0 = [-5.6, .05], e1 = [5.2, 1.5]; for (const s of [-1, 1]) b.pushQuad(0, [e0[0], -1.6, s * 2.2], [e1[0], -1.6, s * 2.2], [e1[0], e1[1], s * 1.9], [e0[0], e0[1], s * 1.9], 0x8d7756, [0, .1, s]);
  b.pushQuad(0, [e0[0], e0[1], -1.9], [e1[0], e1[1], -1.9], [e1[0], e1[1], 1.9], [e0[0], e0[1], 1.9], 0x9a8360, [0, 1, 0]); b.pushQuad(0, [e1[0], -1.6, -2.2], [e1[0], -1.6, 2.2], [e1[0], e1[1], 1.9], [e1[0], e1[1], -1.9], 0x8d7756, [1, 0, 0]);
  const dome = (x, y, r, w, h, hex) => {
    const n = 14, m = 5, P = (u, v) => { const a = u * 6.2832, c = Math.max(0, Math.cos(v * 1.5708)) ** .8; return [x + Math.cos(a) * r * c, y + h * Math.sin(v * 1.5708), Math.sin(a) * w * c]; };
    surface(b, (u, v) => P(-u, v), n, m, (u, v) => tone(hex, .9 + .16 * Math.abs(Math.sin(u * 40 + v * 17))));
    // Ends of the clay lumps show as rows of ovals.
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const u = (i + (j % 2) / 2) / 16, v = .1 + j * .2, p = P(u, v), c = [p[0] - x, (p[1] - y) * .6, p[2]], l = Math.hypot(...c), N = c.map(k => k / l), t = [-Math.sin(u * 6.2832), 0, Math.cos(u * 6.2832)], q = .11, o = p.map((k, n) => k + N[n] * .02), up = [0, .085, 0]; if (Math.abs(p[2]) < w * .35) continue; d.pushQuad(0, o.map((k, n) => k - t[n] * q), o.map((k, n) => k - up[n]), o.map((k, n) => k + t[n] * q), o.map((k, n) => k + up[n]), tone(0xbc8a5c, .85 + rng() * .3), N); }
  };
  // Fire box with its stoke mouth.
  dome(-4.2, .1, 1.15, 1.05, 1.15, 0x98694a); addBox(b, -5.52, -4.8, 0, .95, -.55, .55, 0x7c5a43); addBox(b, -5.56, -5.5, .08, .7, -.32, .32, DARK); addBox(d, -5.58, -5.5, .7, .84, -.45, .45, 0x8d8478);
  DOMES.forEach((c, i) => { dome(c.x, c.y, c.r, c.w, 1.35 + i * .07, i % 2 ? CLAY : 0xa27248);
    // Side door of each chamber, half bricked.
    const z = c.w * .97; for (const [w, h, o, hex] of [[.42, .95, .03, 0x7c5a43], [.3, .8, .06, i % 2 ? DARK : 0x86664c]]) { const pts = [[-w, 0], [w, 0], [w, h * .65], [w * .5, h], [-w * .5, h], [-w, h * .65]].map(([x, y]) => [c.x + x, c.y + .05 + y, z + o - y * .16]); for (let k = 1; k < 5; k++) b.pushTri(0, pts[0], pts[k], pts[k + 1], hex, [0, .2, 1]); } });
  const l = DOMES.at(-1); addBox(b, l.x + 1.15, l.x + 1.6, l.y - .3, l.y + 1.9, -1.2, 1.2, 0x8c6648); for (let i = 0; i < 4; i++) addBox(d, l.x + 1.22, l.x + 1.52, l.y + 1.9, l.y + 2, -.95 + i * .52, -.65 + i * .52, DARK);
  // Shelter: log posts, tie beams, one pale gable roof.
  for (const [x0, x1, y] of [[-5.9, 5.6, 4]]) {
    for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .4]) { for (const s of [-1, 1]) { addPolyFrustum(b, { cx: x, cz: s * 3, y0: -1.2, y1: y, r0: .15, r1: .12, sides: 6, hex: WOOD, capTop: false }); addPolyFrustum(d, { cx: x, cz: s * 3, y0: -.3, y1: .15, r0: .3, r1: .25, sides: 6, hex: STONE }); addStrut(d, [x, y - .9, s * 3], [x, y - .1, s * 2.2], .06, WOOD); } addStrut(b, [x, y - .05, -3], [x, y - .05, 3], .11, WOOD); addStrut(b, [x, y, 0], [x, y + 1.3, 0], .09, WOOD); }
    for (const s of [-1, 1]) addStrut(b, [x0, y, s * 3], [x1, y, s * 3], .12, WOOD);
    place(L, { x: (x0 + x1) / 2 }, () => giwaRoof(L, { X: (x1 - x0) / 2 + .25, Z: 4, y: y + .05, h: 1.55, kind: 'matbae', wx: (x1 - x0) / 2 - .4, wz: 3, lift: .12, ridgeLift: .06, nu: 2, flat: true, gap: .75, ribW: .12, rafters: 1.2, ornament: 0, ridgeH: .3, gable: 0x9a7a55, tile: 0xa39a86 }));
  }
}
