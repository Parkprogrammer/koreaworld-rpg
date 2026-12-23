// Mungyeong ceramic museum: a two floor hall with an eight sided wing, and
// behind it a Mungyeong climbing kiln of clay lumps under a timber shelter.
// Local frame: x along the front (south east), z toward the road (south west).
import { createLeveled, addBox, addPolyFrustum, addStrut, slab, walls, edge, lathe, ribbon, surface, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, giwaRoof, tone, C } from './hanok.mjs';

export const F = { ry: -.713 }, FLOOR = .6;
export const MAIN = [[-15.3, 8.6], [14.9, 8.6], [14.9, -7.4], [-7, -7.4], [-7, -5.9], [-15.3, -5.9]];
export const OCT = [[-15.4, 5.4], [-21.8, 8], [-28.6, 5.7], [-33.3, -5.6], [-30.4, -12.6], [-22.9, -15.3], [-16.1, -13.2], [-12.8, -6.1]];
export const KILN = { x: 3, z: -21.5, y: -.6 };
const BRICK = 0xa27d62, BRICK2 = 0x8c6a53, LIME = 0xcfc8b9, STONE = 0x9c968b, WOOD = 0x6f5742, PANE = 0x4b6474, FRAME = 0x5e5a55, TOP = 7.9;

export function ceramic() {
  const L = createLeveled({ seed: 61, flat: true, emissive: [1, .82, .52], matte: { rough: .82, metal: .02 } });
  place(L, F, () => { main(L); octagon(L); place(L, KILN, () => kiln(L)); yard(L); });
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

function main(L) {
  const { b, d } = L;
  walls(MAIN, (e, i) => {
    if (i === 5 || i === 3) { shell(L, e); return; }
    shell(L, e);
    if (i === 0) { // Front: bays between lime piers, glass entrance hall in the middle.
      const n = 8, w = e.len / n, flip = e.p(1, 0)[0] < e.p(0, 0)[0];
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); e.bar(b, s - .3, s + .3, FLOOR, TOP - .55, 0, .22, LIME); }
      for (let k = 0; k < n; k++) { const j = flip ? n - 1 - k : k; if (j === 4 || j === 5) continue; for (const [a, c] of [[1.6, 3.5], [5, 6.9]]) opening(L, e, (k + .5) * w, a, c, 2.1, (j * 3 + (a > 4)) % 5 === 0); }
      const [a, c] = flip ? [2 * w, 4 * w] : [4 * w, 6 * w];
      e.quad(b, a + .3, c - .3, FLOOR, TOP - .55, .1, PANE, GLASS); for (let k = 0; k < 8; k++) { const s = a + .3 + (c - a - .6) * k / 7; e.bar(b, s - .05, s + .05, FLOOR, TOP - .55, .1, .2, FRAME); }
      for (const y of [3.1, 4.7, 6.2]) e.bar(y === 4.7 ? b : d, a + .3, c - .3, y - .06, y + .06, .1, .18, FRAME);
      e.quad(b, a + 1.2, c - 1.2, 4.95, 5.35, .22, 0xf2dcae, GLOW);
      // Porch: two round columns under a flat canopy.
      e.bar(b, a - .4, c + .4, 3.55, 3.95, 0, 3.4, LIME); for (const s of [a + .1, c - .1]) { const p = e.p(s, 0, 3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: -1, y1: 3.55, r0: .26, r1: .23, sides: 10, hex: LIME, capTop: false }); }
      e.bar(b, a + 1.6, c - 1.6, 4, 4.7, 3.1, 3.3, 0x59483a); e.quad(d, a + 1.75, c - 1.75, 4.1, 4.6, 3.31, 0xcfc4aa);
      for (let k = 0; k < 4; k++) e.bar(b, a - .4 - k * .3, c + .4 + k * .3, -1.6, FLOOR - .02 - k * .16, 0, 3.7 + k * .34, k % 2 ? 0xaaa498 : 0xb4aea2);
      for (const s of [(a + c) / 2 - .16, (a + c) / 2 + .16]) e.bar(d, s - .03, s + .03, 1.5, 2.3, .2, .27, 0xc9c3b6);
    } else if (i === 2) { for (let k = 0; k < 6; k++) opening(L, e, 2.2 + k * 3.5, 5, 6.7, 1.8, k === 3); e.bar(b, 14.2, 16.4, FLOOR, 3, 0, .1, LIME); e.quad(b, 14.35, 16.25, FLOOR, 2.9, .11, 0x5a5148); for (const k of [3, 8]) opening(L, e, k, 1.6, 3.3, 1.8, false); }
    else for (let k = 0; k < 4; k++) for (const [a, c] of [[1.6, 3.4], [5, 6.8]]) opening(L, e, 2.2 + k * 3.85, a, c, 1.7, k === 1 && a > 4);
  });
  // Grey tile hip roof.
  place(L, { x: -.2, z: .6 }, () => giwaRoof(L, { X: 16.9, Z: 9.7, y: TOP + .15, h: 3.3, kind: 'hip', wx: 15, wz: 8, lift: .45, ridgeLift: .1, nu: 6, flat: true, ribs: true, gap: .85, ribW: .13, rafters: 0, soffit: LIME, rafter: 0x6f6a62, ornament: .25, ridgeH: .4 }));
}

function octagon(L) {
  const { b, d } = L, out = 1.25, cx = OCT.reduce((s, p) => s + p[0], 0) / 8, cz = OCT.reduce((s, p) => s + p[1], 0) / 8, H = 4.1, Y = TOP + .5;
  walls(OCT, (e, i) => {
    shell(L, e); if (i === 7) return;
    e.bar(b, 0, .35, FLOOR, TOP - .55, 0, .14, LIME); e.bar(b, e.len - .35, e.len, FLOOR, TOP - .55, 0, .14, LIME);
    // Tall narrow light slots like stoke holes, a round one above each.
    const n = Math.max(1, Math.round((e.len - 1) / 2.6));
    for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; opening(L, e, s, 1.5, 3.55, .9, (i + k) % 5 === 1);
      for (let q = 0; q < 10; q++) { const P = (r, t, o) => e.p(s + Math.cos(t / 10 * 6.2832) * r, 5.9 + Math.sin(t / 10 * 6.2832) * r, o); b.pushTri(0, P(0, 0, .09), P(.62, q, .09), P(.62, q + 1, .09), (i + k) % 4 ? PANE : 0xecd6a4, [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]]); b.pushQuad(0, P(.62, q, .1), P(.8, q, .1), P(.8, q + 1, .1), P(.62, q + 1, .1), LIME, [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]]); } }
  });
  // Eight sloping tile faces to a vented top, ridge bars between them.
  const grow = OCT.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [cx + (x - cx) * (1 + out / l), cz + (z - cz) * (1 + out / l)]; }), f = t => .55 * t + .45 * t * t;
  const at = (p, t, u = 0) => [p[0] + (cx - p[0]) * t, Y + H * f(t) + .32 * (1 - t) ** 2 * u, p[1] + (cz - p[1]) * t];
  for (let i = 0; i < 8; i++) {
    const p = grow[i], q = grow[(i + 1) % 8];
    for (let j = 0; j < 4; j++) { const [t, v] = [j, j + 1].map(k => k / 4 * .86); b.pushQuad(0, at(p, t, 1), at(q, t, 1), at(q, v, 1), at(p, v, 1), C.tile); }
    const w = OCT[i], z = OCT[(i + 1) % 8], y = Y + .32; b.pushQuad(0, [p[0], y - .3, p[1]], [q[0], y - .3, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], 0x6f6a62); b.pushQuad(0, [p[0], y - .3, p[1]], [q[0], y - .3, q[1]], [z[0], TOP, z[1]], [w[0], TOP, w[1]], LIME, [0, -1, 0]);
    const lift = r => r.map(k => [k[0], k[1] + .16, k[2]]); for (let j = 0; j < 3; j++) { const [t, v] = [j, j + 1].map(k => k / 3 * .86); addStrut(b, ...lift([at(p, t, 1), at(p, v, 1)]), .17, C.tileDark); }
    const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .95); for (let k = 1; k < n; k++) { const s = k / n, m = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], top = .8 * Math.min(1, 1.6 * Math.min(s, 1 - s) + .25), ax = [(q[0] - p[0]), 0, (q[1] - p[1])].map(v => v / Math.hypot(q[0] - p[0], q[1] - p[1])); ribbon(d, [0, .5, 1].map(v => { const c = at(m, v * top, 1); c[1] += .1; return c; }), .24, C.rib, { across: ax }); }
  }
  const y = Y + H * f(.86); addPolyFrustum(b, { cx, cz, y0: y - .4, y1: y + .9, r0: 1.5, r1: 1.4, sides: 8, hex: LIME }); addPolyFrustum(b, { cx, cz, y0: y + .9, y1: y + 1.9, r0: 2.1, r1: .1, sides: 8, hex: C.tileDark, capBot: true });
}

/** Climbing kiln: fire box and six clay domes growing uphill, chimney holes at the end. */
export const DOMES = Array.from({ length: 6 }, (_, i) => ({ x: -5.2 + i * 2.05 + i * i * .06, y: .25 + i * .36, r: 1.05 + i * .09, w: 1.35 + i * .1 }));
function kiln(L) {
  const { b, d } = L, CLAY = 0xa9794f, DARK = 0x3a2a20, rng = mulberry32(9);
  // Sloping earth bed.
  const e0 = [-8.2, .05], e1 = [8.6, 2.6]; for (const s of [-1, 1]) b.pushQuad(0, [e0[0], -1.6, s * 2.2], [e1[0], -1.6, s * 2.2], [e1[0], e1[1], s * 1.9], [e0[0], e0[1], s * 1.9], 0x8d7756, [0, .1, s]);
  b.pushQuad(0, [e0[0], e0[1], -1.9], [e1[0], e1[1], -1.9], [e1[0], e1[1], 1.9], [e0[0], e0[1], 1.9], 0x9a8360, [0, 1, 0]); b.pushQuad(0, [e1[0], -1.6, -2.2], [e1[0], -1.6, 2.2], [e1[0], e1[1], 1.9], [e1[0], e1[1], -1.9], 0x8d7756, [1, 0, 0]);
  const dome = (x, y, r, w, h, hex) => {
    const n = 14, m = 5, P = (u, v) => { const a = u * 6.2832, c = Math.max(0, Math.cos(v * 1.5708)) ** .8; return [x + Math.cos(a) * r * c, y + h * Math.sin(v * 1.5708), Math.sin(a) * w * c]; };
    surface(b, (u, v) => P(-u, v), n, m, (u, v) => tone(hex, .9 + .16 * Math.abs(Math.sin(u * 40 + v * 17))));
    // Ends of the clay lumps show as rows of ovals.
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const u = (i + (j % 2) / 2) / 16, v = .1 + j * .2, p = P(u, v), c = [p[0] - x, (p[1] - y) * .6, p[2]], l = Math.hypot(...c), N = c.map(k => k / l), t = [-Math.sin(u * 6.2832), 0, Math.cos(u * 6.2832)], q = .11, o = p.map((k, n) => k + N[n] * .02), up = [0, .085, 0]; if (Math.abs(p[2]) < w * .35) continue; d.pushQuad(0, o.map((k, n) => k - t[n] * q), o.map((k, n) => k - up[n]), o.map((k, n) => k + t[n] * q), o.map((k, n) => k + up[n]), tone(0xbc8a5c, .85 + rng() * .3), N); }
  };
  // Fire box with its stoke mouth.
  dome(-7.1, .1, 1.15, 1.05, 1.15, 0x98694a); addBox(b, -8.42, -7.7, 0, .95, -.55, .55, 0x7c5a43); addBox(b, -8.46, -8.4, .08, .7, -.32, .32, DARK); addBox(d, -8.48, -8.4, .7, .84, -.45, .45, 0x8d8478);
  DOMES.forEach((c, i) => { dome(c.x, c.y, c.r, c.w, 1.35 + i * .07, i % 2 ? CLAY : 0xa27248);
    // Side door of each chamber, half bricked.
    const z = c.w * .97; for (const [w, h, o, hex] of [[.42, .95, .03, 0x7c5a43], [.3, .8, .06, i % 2 ? DARK : 0x86664c]]) { const pts = [[-w, 0], [w, 0], [w, h * .65], [w * .5, h], [-w * .5, h], [-w, h * .65]].map(([x, y]) => [c.x + x, c.y + .05 + y, z + o - y * .16]); for (let k = 1; k < 5; k++) b.pushTri(0, pts[0], pts[k], pts[k + 1], hex, [0, .2, 1]); } });
  const l = DOMES.at(-1); addBox(b, l.x + 1.25, l.x + 1.75, l.y - .3, l.y + 1.9, -1.2, 1.2, 0x8c6648); for (let i = 0; i < 4; i++) addBox(d, l.x + 1.35, l.x + 1.65, l.y + 1.9, l.y + 2, -.95 + i * .52, -.65 + i * .52, DARK);
  // Shelter: log posts, tie beams, tiled gable roof stepping up in two parts.
  for (const [x0, x1, y] of [[-9.3, -.9, 3.5], [-.9, 9.2, 4.65]]) {
    for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .4]) { for (const s of [-1, 1]) { addPolyFrustum(b, { cx: x, cz: s * 3, y0: -1.2, y1: y, r0: .15, r1: .12, sides: 6, hex: WOOD, capTop: false }); addPolyFrustum(d, { cx: x, cz: s * 3, y0: -.3, y1: .15, r0: .3, r1: .25, sides: 6, hex: STONE }); addStrut(d, [x, y - .9, s * 3], [x, y - .1, s * 2.2], .06, WOOD); } addStrut(b, [x, y - .05, -3], [x, y - .05, 3], .11, WOOD); addStrut(b, [x, y, 0], [x, y + 1.3, 0], .09, WOOD); }
    for (const s of [-1, 1]) addStrut(b, [x0, y, s * 3], [x1, y, s * 3], .12, WOOD);
    place(L, { x: (x0 + x1) / 2 }, () => giwaRoof(L, { X: (x1 - x0) / 2 + .25, Z: 4, y: y + .05, h: 1.55, kind: 'matbae', wx: (x1 - x0) / 2 - .4, wz: 3, lift: .12, ridgeLift: .06, nu: 2, flat: true, gap: .75, ribW: .12, rafters: 1.2, ornament: 0, ridgeH: .3, gable: 0x9a7a55 }));
  }
}

function yard(L) {
  const { b, d } = L;
  // Stacked firewood and storage jars between hall and kiln.
  const rng = mulberry32(4), X = -10.5, Z = -21;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const z = Z - 2 + i * .5 + (j % 2) * .12, y = -.8 + j * .27, r = .13 + rng() * .03; const P = k => Array.from({ length: 5 }, (_, q) => [k, y + r * Math.sin(q * 1.2566 + .3), z + r * 1.6 * Math.cos(q * 1.2566 + .3)]), c = P(X + .75 + rng() * .1), hex = tone(0xc0a077, .85 + rng() * .25); for (let q = 1; q < 4; q++) d.pushTri(0, c[0], c[q], c[q + 1], hex, [1, 0, 0]); const a = P(X - .7); for (let q = 1; q < 4; q++) d.pushTri(0, a[0], a[q], a[q + 1], tone(0xb0936e, .9), [-1, 0, 0]); }
  addBox(b, X - .69, X + .74, -2, .5, Z - 2.15, Z + 2.2, 0x7b6249);
  for (let i = 0; i < 9; i++) { const x = 9 + (i % 5) * 1.05 + (i > 4 ? .5 : 0), z = -10.2 - (i > 4 ? .95 : 0), s = .85 + (i * 5 % 4) * .12; lathe(i < 5 ? b : d, x, z, [[.24 * s, -.5], [.24 * s, 0], [.44 * s, .42 * s], [.42 * s, .72 * s], [.27 * s, .95 * s], [.31 * s, 1 * s], [.1 * s, 1.12 * s]], i % 3 ? 0x5b4032 : 0x6a4b39, { sides: 9 }); }
  // Blank name stone by the front steps.
  addBox(b, -8.5, -4.5, -1, .3, 12.1, 13.1, STONE); addBox(b, -8.1, -4.9, .3, 1.5, 12.35, 12.85, 0x77716a); addBox(d, -7.8, -5.2, .55, 1.25, 12.85, 12.87, 0xcfc8b9);
}
