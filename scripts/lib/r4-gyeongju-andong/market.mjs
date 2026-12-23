// Andong Gu-sijang (old market), Seobu-dong: the covered braised chicken alley. Published
// (kyongbuk.co.kr 2003588): roofed lanes crossing each other with a gate on every side;
// trvlogue.com: about 100 m of chicken restaurants at Seobu-dong 185; news.gknu.ac.kr 1350: the
// gate shows a chicken. Lane line, width and ends: OpenStreetMap roads (ODbL). Estimated: roof
// shape, height, post spacing, gate and chicken figure, shop rows and sign colours. Signs are blank.
// Local frame: x along the lane to its east mouth, z across it, y = 0 at the low middle.
import { createLeveled, addBlob, addBox, addPolyFrustum, ribbon, surface, tube, GLOW } from '../leveled-kit.mjs';
import { place, rewind, tone } from './hanok.mjs';

export const RY = -.3396, F = { ry: RY }, X0 = -33, X1 = 30.4, H = 3.05, EAVE = 5.3, RISE = 2.1;
const YS = [[-36, 1], [-30, .7], [-24, .4], [-12, 0], [0, 0], [12, .2], [24, .8], [36, 1.6]]; // ground along the lane
export const ground = x => { let i = 0; while (i < YS.length - 2 && x > YS[i + 1][0]) i++; const [a, b] = [YS[i], YS[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); };
const STEEL = 0x8b9294, DARK = 0x4a5054, SHEET = 0xb9c6ca, RED = 0xa2392c, CREAM = 0xdad3c2;
const SIGN = [0xa8493a, 0xc59a4a, 0x4d6e62, 0xb8b2a4, 0x3f5874, 0x9c5a35, 0x6d3a34, 0xc4bda9];

// Side lanes joining here (no posts or signs).
export const MOUTH = (i, s) => s < 0 ? i >= 7 && i <= 9 : i <= 1;
/** Depth and height of the shop in a bay: two storeys at the west end and near the side lane. */
export const SHOP = (i, s) => { const two = s < 0 ? i <= 2 || i === 10 : i >= 5 && i <= 6; return { depth: s > 0 && (i === 4 || i === 5) ? 3 : s < 0 && i >= 10 && i <= 12 ? 4.2 : i % 4 === 3 ? 4.6 : 5.4, two, top: two ? 6.9 : 3.6 + (i % 3) * .25 }; };

// Strokes in a unit box: [x0, y0, x1, y1] lines, [cx, cy, r] rings.
const LETTERS = {
  an: [[.3, .7, .19], [.7, 1, .7, .4], [.7, .7, .92, .7], [.22, .34, .22, .08], [.22, .08, .85, .08]],
  dong: [[.2, .95, .8, .95], [.2, .95, .2, .68], [.2, .68, .8, .68], [.5, .66, .5, .48], [.08, .47, .92, .47], [.5, .18, .17]],
  gu: [[.18, .9, .8, .9], [.8, .9, .74, .56], [.06, .45, .94, .45], [.5, .45, .5, .04]],
  si: [[.36, .9, .1, .3], [.34, .66, .6, .3], [.8, 1, .8, .04]],
  jang: [[.08, .92, .58, .92], [.34, .9, .08, .52], [.33, .74, .58, .52], [.74, 1, .74, .44], [.74, .72, .94, .72], [.46, .2, .18]],
};
function letters(b, words, x, y, z, s, hex, face) {
  const bar = (p, q, w) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w, (q[0] - p[0]) / l * w], e = [(q[0] - p[0]) / l * w * .9, (q[1] - p[1]) / l * w * .9], c = [[p[0] - e[0] + n[0], p[1] - e[1] + n[1]], [p[0] - e[0] - n[0], p[1] - e[1] - n[1]], [q[0] + e[0] - n[0], q[1] + e[1] - n[1]], [q[0] + e[0] + n[0], q[1] + e[1] + n[1]]]; b.pushQuad(GLOW, ...c.map(v => [z, v[1], v[0]]), hex, [face, 0, 0]); };
  words.forEach((k, i) => { const ox = x - face * (i * s * 1.16), P = (u, v) => [ox - face * u * s, y + v * s]; // reading direction seen from the face side
    for (const t of LETTERS[k]) if (t.length === 4) bar(P(t[0], t[1]), P(t[2], t[3]), s * .055); else for (let j = 0; j < 9; j++) { const [a, e] = [j, j + 1].map(v => v / 9 * Math.PI * 2); bar(P(t[0] + Math.cos(a) * t[2], t[1] + Math.sin(a) * t[2] * .9), P(t[0] + Math.cos(e) * t[2], t[1] + Math.sin(e) * t[2] * .9), s * .05); } });
}

/** Standing rooster figure, painted, facing +x. */
function rooster({ b, d }, s) {
  const o = v => v.map(k => k * s), B = 0xc58a3e, W = 0xd9d0bd, K = 0x3c4a45, R = 0xb0362a;
  addBlob(b, { x: 0, y: 1.05 * s, z: 0, rx: .62 * s, ry: .5 * s, rz: .42 * s, hex: B, shadeHex: 0x9a6229, sunHex: 0xd29a4c, jit: 0, sub: 1, flattenBottom: .9, skyBias: .1 });
  tube(b, [o([.3, 1.2, 0]), o([.52, 1.6, 0]), o([.58, 1.98, 0])], t => (.32 - .17 * t) * s, W, { sides: 7 });
  addBlob(b, { x: .62 * s, y: 2.08 * s, z: 0, rx: .2 * s, ry: .19 * s, rz: .16 * s, hex: W, shadeHex: W, sunHex: W, jit: 0, sub: 0, flattenBottom: 1, skyBias: .1 });
  b.pushTri(0, o([.78, 2.13, -.06]), o([.78, 2.13, .06]), o([1, 2.05, 0]), 0xd0a040); b.pushTri(0, o([.78, 2.01, -.06]), o([.78, 2.01, .06]), o([1, 2.05, 0]), 0xc09038);
  for (let i = 0; i < 4; i++) for (const z of [-.03, .03]) b.pushTri(0, o([.4 + i * .1, 2.2, z]), o([.54 + i * .1, 2.22, z]), o([.44 + i * .1, 2.48 - Math.abs(i - 1.4) * .05, z]), R, [0, 0, z]);
  addBox(d, .68 * s, .78 * s, 1.72 * s, 1.95 * s, -.05 * s, .05 * s, R, 0, { bottom: true }); for (const z of [-1, 1]) addBox(d, .66 * s, .73 * s, 2.1 * s, 2.17 * s, (z * .15 - .02) * s, (z * .15 + .02) * s, 0x22201e, 0, { bottom: true });
  for (let i = 0; i < 6; i++) { const a = .35 + i * .28, z = (i % 2 ? .07 : -.07); tube(b, [o([-.4, 1.15, z * .5]), o([-.62 - .3 * Math.cos(a * .5), 1.35 + .42 * Math.sin(a), z]), o([-.72 - .62 * Math.cos(a * .8), 1.2 + .78 * Math.sin(a), z * 1.8])], t => (.12 - .07 * t) * s, i % 2 ? K : 0x54645a, { sides: 4 }); }
  for (const z of [-1, 1]) { addBlob(b, { x: -.08 * s, y: 1.12 * s, z: z * .36 * s, rx: .4 * s, ry: .24 * s, rz: .12 * s, hex: 0x8c4f2a, shadeHex: 0x6e3c20, sunHex: 0x9c5c33, jit: 0, sub: 0, flattenBottom: 1, skyBias: .1 }); tube(b, [o([.05, .65, z * .16]), o([.08, 0, z * .18])], .05 * s, 0xc09038, { sides: 4 }); addBox(d, -.05 * s, .32 * s, 0, .06 * s, (z * .18 - .1) * s, (z * .18 + .1) * s, 0xc09038); }
}

/** One storey shop behind the posts: glass doors, display case, plain walls and a flat roof. */
function shop({ b, d }, x, x1, s, i) {
  const { depth, two, top } = SHOP(i, s), y = Math.min(ground(x), ground(x1)), g = Math.max(ground(x), ground(x1)), z = s * (H + .2), back = s * (H + .2 + depth), T = g + top, w = x1 - x, wall = [0xb5ada0, 0xa89a86, 0xbdb7ab, 0x9f8f80][(i + (s > 0 ? 2 : 0)) % 4];
  const box = (k, a, e, u, v, p, q, hex) => addBox(k, a, e, u, v, Math.min(p, q), Math.max(p, q), hex);
  box(b, x, x1, y - 1, T, z + s * (two ? .6 : 0), back, wall); if (two) box(b, x, x1, y - 1, g + 3.5, z, z + s * .6, wall);
  box(b, x - .02, x1 + .02, T, T + .28, z + s * (two ? .5 : -.05), back + s * .08, tone(wall, .8)); // parapet
  // Back wall: door, window, awning and the air conditioner.
  const r = (k, a, e, u, v, o, hex, q = 0) => k.pushQuad(q, [a, u, back + s * o], [e, u, back + s * o], [e, v, back + s * o], [a, v, back + s * o], hex, [0, 0, s]);
  r(b, x + .5, x + 1.45, y - .1, y + 2.1, .02, 0x6d7479); r(b, x + 2, x1 - .5, y + 1.1, y + 2.2, .02, 0x53666d, 1); for (const v of [y + 1.04, y + 2.2]) r(d, x + 1.94, x1 - .44, v, v + .06, .04, 0xb9bcba); r(d, (x + 1.5 + x1) / 2 - .03, (x + 1.5 + x1) / 2 + .03, y + 1.1, y + 2.2, .04, 0xb9bcba);
  box(d, x + 1.65, x + 2.4, y + 2.5, y + 3.05, back, back + s * .32, 0xc2c4c0); r(b, x + .04, x + .1, y - .5, T, .03, 0x7e8385);
  if (two) { r(b, x + .7, x1 - .7, g + 4.5, g + 5.8, .02, 0x53666d, 1); r(d, x + w / 2 - .03, x + w / 2 + .03, g + 4.5, g + 5.8, .04, 0xb9bcba); }
  // End walls that show at the lane mouths get a window too.
  for (const [q, nb] of [[x, i - 1], [x1, i + 1]]) if (nb < 0 || nb > 14 || MOUTH(nb, s)) { const o = q === x ? -.02 : .02, m = z + s * 1.4, n = z + s * 3.4; b.pushQuad(1, [q + o, g + 1.1, m], [q + o, g + 1.1, n], [q + o, g + 2.3, n], [q + o, g + 2.3, m], 0x53666d, [Math.sign(o), 0, 0]); for (const v of [1.04, 2.3]) d.pushQuad(0, [q + o * 2, g + v, m], [q + o * 2, g + v, n], [q + o * 2, g + v + .06, n], [q + o * 2, g + v + .06, m], 0xb9bcba, [Math.sign(o), 0, 0]); }
  const f = (k, a, e, u, v, o, hex, q = 0) => k.pushQuad(q, [a, u, z - s * o], [e, u, z - s * o], [e, v, z - s * o], [a, v, z - s * o], hex, [0, 0, -s]);
  f(b, x + .25, x1 - .25, g + .12, g + 2.75, .02, i % 4 === 1 ? 0xb3a783 : 0x5d6f74, i % 4 === 1 ? GLOW : 1);
  for (let k = 0; k <= 4; k++) f(k % 2 ? d : b, x + .25 + (w - .5) * k / 4 - .04, x + .25 + (w - .5) * k / 4 + .04, g + .12, g + 2.75, .05, 0xa9adac);
  f(b, x + .25, x1 - .25, g + 2.1, g + 2.18, .05, 0xa9adac); f(d, x + .25, x + w * .5 - .1, g + .12, g + .75, .04, [0x8d4a38, 0x4f6759, 0x86704a][(i + (s > 0 ? 1 : 0)) % 3]);
  if (i % 2) { const a = x + .5, e = x + w * .48; addBox(b, a, e, g - .3, g + .85, Math.min(z - s * .75, z - s * .1), Math.max(z - s * .75, z - s * .1), 0xb9b5aa); for (let k = 0; k < 4; k++) addPolyFrustum(d, { cx: a + (e - a) * (k + .5) / 4, cz: z - s * .42, y0: g + .85, y1: g + 1, r0: .13, r1: .2, sides: 7, hex: k % 2 ? 0x9a6a3c : 0x7a3a2a }); }
}

const Yr = v => EAVE + RISE * Math.sin(Math.PI * v), Zr = v => -Math.cos(Math.PI * v) * (H + .25); // roof arch, v 0..1

function gate(L, x, dir, big) {
  const g = ground(x), top = big ? 9.1 : 7.9;
  place(L, { x, y: g, ry: dir > 0 ? 0 : Math.PI }, L => {
    const { b, d } = L;
    for (const s of [-1, 1]) {
      addBox(b, -.45, .45, -.8, 6, s * 3.35 - .42, s * 3.35 + .42, 0xa39b8c); addBox(b, -.52, .52, -.8, .7, s * 3.35 - .5, s * 3.35 + .5, 0x7f786c); addBox(b, -.5, .5, 5.9, 6.12, s * 3.35 - .5, s * 3.35 + .5, 0x6b4a36);
      for (let y = 1.5; y < 5.8; y += .8) for (const k of [-1, 1]) d.pushQuad(0, [k * .456, y, s * 3.35 - .42], [k * .456, y, s * 3.35 + .42], [k * .456, y + .03, s * 3.35 + .42], [k * .456, y + .03, s * 3.35 - .42], 0x777064, [k, 0, 0]);
      addBox(b, .47, .52, 1.1, 2.6, s * 3.35 - .3, s * 3.35 + .3, RED); addBox(d, .53, .55, 1.2, 2.5, s * 3.35 - .24, s * 3.35 + .24, CREAM);
      addPolyFrustum(b, { cx: .75, cz: s * 3.35, y0: 4.55, y1: 5.1, r0: .16, r1: .22, sides: 6, hex: 0xe6d3a4, bucket: GLOW, capBot: true }); addBox(d, .4, .78, 5.1, 5.16, s * 3.35 - .03, s * 3.35 + .03, DARK);
    }
    // Sign board: painted timber frame, dark field, name in lit letters.
    addBox(b, -.32, .32, 5.75, top, -4, 4, 0x6d4a35, 0, { bottom: true });
    for (const k of [-1, 1]) { b.pushQuad(0, [k * .33, 6, -3.75], [k * .33, 6, 3.75], [k * .33, top - .25, 3.75], [k * .33, top - .25, -3.75], 0x2f3a3a, [k, 0, 0]); for (const y of [5.94, top - .27]) d.pushQuad(0, [k * .345, y, -3.8], [k * .345, y, 3.8], [k * .345, y + .06, 3.8], [k * .345, y + .06, -3.8], 0xb79553, [k, 0, 0]); }
    const s = big ? 1.3 : 1, w = ['an', 'dong', 'gu', 'si', 'jang'], len = (5 * 1.16 - .16) * s; for (const k of [-1, 1]) letters(b, w, k * len / 2, (6 + top - .25) / 2 - s * .52, k * .35, s, 0xf0dcae, k);
    // Small tiled cap over the board.
    for (const k of [-1, 1]) b.pushQuad(0, [k * .95, top - .02, -4.4], [k * .95, top - .02, 4.4], [0, top + .6, 4.4], [0, top + .6, -4.4], 0x4a4e53, [k, 1.2, 0]);
    b.pushQuad(0, [-.95, top - .03, -4.4], [-.95, top - .03, 4.4], [.95, top - .03, 4.4], [.95, top - .03, -4.4], 0x7a5a43, [0, -1, 0]); addBox(b, -.14, .14, top + .54, top + .82, -4.45, 4.45, 0x383c41);
    for (const k of [-1, 1]) b.pushTri(0, [-.95, top - .03, k * 4.4], [.95, top - .03, k * 4.4], [0, top + .6, k * 4.4], 0x8d6b50, [0, 0, k]);
    for (let z = -4.2; z < 4.3; z += .42) for (const k of [-1, 1]) d.pushQuad(0, [k * .95, top + .03, z - .06], [k * .95, top + .03, z + .06], [k * .08, top + .62, z + .06], [k * .08, top + .62, z - .06], 0x5f646a, [k, 1.2, 0]);
    if (big) place(L, { y: top + .78 }, L => { addBox(L.b, -.7, .75, -.3, .14, -.6, .6, 0x6d4a35); place(L, { y: .12 }, L => rooster(L, 1.15)); });
  });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .8, .48], seed: 13 });
  place(L, F, L => {
    const { b, d } = L, N = 15, dx = (X1 - X0) / N, V = [0, .17, .34, .5, .66, .83, 1];
    for (let i = 0; i <= N; i++) {
      const x = X0 + i * dx, g = ground(x);
      for (const s of [-1, 1]) if (i % N === 0 || !(MOUTH(i, s) && MOUTH(i - 1, s))) { addBox(b, x - .09, x + .09, g - .8, g + EAVE, s * H - .09, s * H + .09, DARK); addBox(d, x - .16, x + .16, g - .1, g + .35, s * H - .16, s * H + .16, 0x8e8a80); }
      // Arched rib and tie rod.
      for (let k = 0; k < 6; k++) { const [u, v] = [V[k], V[k + 1]], q = (t, o) => [g + Yr(t) - .08 - o, Zr(t) * (1 - o * .06)]; for (const o of [-.05, .05]) { const [p, r, m, n] = [q(u, 0), q(v, 0), q(v, .16), q(u, .16)]; (o < 0 ? b : d).pushQuad(0, [x + o, ...p], [x + o, ...r], [x + o, ...m], [x + o, ...n], STEEL, [Math.sign(o), 0, 0]); } }
      tube(d, [[x, g + EAVE + .1, -H], [x, g + EAVE + .1, H]], .03, STEEL, { sides: 4 });
      if (i < N && i % 2 === 0) { const c = x + dx / 2, y = ground(c) + EAVE + .55; addBox(b, c - .5, c + .5, y, y + .12, -.12, .12, 0xf0e0b8, GLOW, { bottom: true }); for (const o of [-.4, .4]) d.pushQuad(0, [c + o - .012, y + .1, 0], [c + o + .012, y + .1, 0], [c + o + .012, y + 1.45, 0], [c + o - .012, y + 1.45, 0], DARK, [0, 0, 1]); }
      if (i === N) continue;
      const x1 = x + dx, g1 = ground(x1);
      // Sheet roof: pale panels, a clear strip at the crown, raised vent every third bay.
      for (let k = 0; k < 6; k++) { const [u, v] = [V[k], V[k + 1]], clear = k === 2 || k === 3, nn = [0, Math.sin(Math.PI * (u + v) / 2), -Math.cos(Math.PI * (u + v) / 2)]; b.pushQuad(0, [x, g + Yr(u), Zr(u)], [x1, g1 + Yr(u), Zr(u)], [x1, g1 + Yr(v), Zr(v)], [x, g + Yr(v), Zr(v)], clear ? 0xc9d6d8 : (i + k) % 2 ? SHEET : 0xafbdc2, nn);
        for (const t of [.33, .67]) { const a = x + dx * t, h = g + (g1 - g) * t; d.pushQuad(0, [a - .025, h + Yr(u) + .02, Zr(u) * 1.004], [a + .025, h + Yr(u) + .02, Zr(u) * 1.004], [a + .025, h + Yr(v) + .02, Zr(v) * 1.004], [a - .025, h + Yr(v) + .02, Zr(v) * 1.004], 0x8fa0a6, nn); } }
      if (i % 3 === 1) { const y = Math.max(g, g1) + EAVE + RISE; addBox(b, x + .5, x1 - .5, y - .3, y + .5, -.75, .75, 0x98a2a5); addBox(b, x + .3, x1 - .3, y + .5, y + .6, -1, 1, 0xb8c0c2, 0, { bottom: true }); for (const s of [-1, 1]) for (const q of [.12, .26]) d.pushQuad(0, [x + .55, y + q, s * .756], [x1 - .55, y + q, s * .756], [x1 - .55, y + q + .06, s * .756], [x + .55, y + q + .06, s * .756], DARK, [0, 0, s]); }
      for (const s of [-1, 1]) {
        // Gutter beam, then a row of blank shop signs with awnings below.
        const z = s * H, q = (a, h, y) => [a, h + y, z]; for (const o of [-.1, .1]) b.pushQuad(0, [x, g + EAVE - .22, z + o], [x1, g1 + EAVE - .22, z + o], [x1, g1 + EAVE + .1, z + o], [x, g + EAVE + .1, z + o], 0x7d8688, [0, 0, o]);
        b.pushQuad(0, [x, g + EAVE + .1, z - .1], [x1, g1 + EAVE + .1, z - .1], [x1, g1 + EAVE + .1, z + s * .3], [x, g + EAVE + .1, z + s * .3], 0x7d8688, [0, 1, 0]);
        if (MOUTH(i, s)) continue;
        shop(L, x, x1, s, i);
        const m = (i * 5 + (s > 0 ? 3 : 0)) % 8, y = ground((x + x1) / 2) + 3.15, a = x + .22, e = x1 - .22, zi = z - s * .16; addBox(b, a, e, y, y + 1.05, z - .1, z + .1, SIGN[m], 0, { bottom: true }); d.pushQuad(0, [a + .1, y + .12, z - s * .106], [e - .1, y + .12, z - s * .106], [e - .1, y + .93, z - s * .106], [a + .1, y + .93, z - s * .106], tone(SIGN[m], .82), [0, 0, -s]);
        if (m % 3 !== 1) { const p = [z - s * .1, z - s * .85], cl = [0xa5473a, 0x54705f, 0xb48b45][m % 3], cw = (e - a) / 4; for (let k = 0; k < 4; k++) b.pushQuad(0, [a + cw * k, y - .05, p[0]], [a + cw * (k + 1), y - .05, p[0]], [a + cw * (k + 1), y - .5, p[1]], [a + cw * k, y - .5, p[1]], k % 2 ? 0xd2cbbb : cl, [0, 1, -s * .6]); b.pushQuad(0, [a, y - .5, p[1]], [e, y - .5, p[1]], [e, y - .68, p[1]], [a, y - .68, p[1]], cl, [0, 0, -s]); }
        // Small projecting box signs and hanging lanterns.
        if (i % 2 === (s > 0 ? 0 : 1)) { addBox(b, x + .15, x + .3, y + 1.15, y + 1.85, zi - s * .85, zi, SIGN[(m + 3) % 8], 0, { bottom: true }); }
        else addPolyFrustum(b, { cx: x + dx / 2, cz: z - s * .5, y0: y + 1.2, y1: y + 1.55, r0: .15, r1: .15, sides: 6, hex: 0xe7b27a, bucket: GLOW, capBot: true });
      }
    }
    gate(L, X1 + .5, 1, true); gate(L, X0 - .5, -1, false);
  });
  return rewind(L);
}
