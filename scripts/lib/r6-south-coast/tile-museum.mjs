// Jeon Hyuck Lim Art Museum in Bongpyeong-dong, Tongyeong, opened on 11 May 2003 on the site of the painter's house.
// Facts: walls of more than 7,500 ceramic tiles on white, a form between a lighthouse and a temple pagoda, three floors, a tile mural about
//   10 m by 3 m on the front of the third floor, a blue front door, an outdoor stair from the second to the third floor with a roof terrace,
//   an ivy covered art shop beside it: http://www.cultura.co.kr/news/articleView.html?idxno=3512 , https://www.ktriptips.com/kor/culture/130692
// Plan, height class and position: OpenStreetMap footprint (ODbL) at the coordinate of the second page.
// Estimated: which side is the front (east, away from the hill), floor heights, setbacks, tower, windows, which neighbour is the shop.
// The colour patterns are new abstract compositions, not copies of the artist's works.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, rail, bench } from './parts.mjs';

const WHITE = 0xd4d3cc, BLUE = 0x2f5f9e, SKY = 0x7fa9c9, RED = 0xb5503f, YEL = 0xd3aa4e, GRN = 0x4f8a74, INK = 0x2c3a4a, FRAME = 0x3f4a52;
const ART = [BLUE, BLUE, 0x3f78b5, SKY, RED, YEL, GRN, INK, 0xdbd8cd];

/** Tiled wall: joints up close, some painted tiles in both versions. skip(s, y) leaves openings free. */
function tiles(L, e, y0, y1, rng, { size = .6, art = .05, skip = null, s0 = 0, s1 = e.len, plain = false } = {}) {
  if (!skip) e.quad(L.b, s0, s1, y0, y1, 0, WHITE);
  const n = Math.max(1, Math.round((s1 - s0) / size)), m = Math.max(1, Math.round((y1 - y0) / size)), w = (s1 - s0) / n, h = (y1 - y0) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = s0 + i * w, y = y0 + j * h; if (skip?.(a + w / 2, y + h / 2)) continue; const r = rng(), painted = r < art;
    if (painted) motif(L, e, a + .02, a + w - .02, y + .02, y + h - .02, rng);
    else if (!plain) e.quad(L.d, a + .015, a + w - .015, y + .015, y + h - .015, .012, tone(WHITE, .93 + rng() * .1));
  }
}
/** One painted tile: a field and one or two shapes on it. */
function motif(L, e, a, c, y0, y1, rng, B = L.b) {
  const pick = () => ART[Math.floor(rng() * ART.length)], bg = pick(), w = c - a, h = y1 - y0, m = (a + c) / 2, y = (y0 + y1) / 2, k = Math.floor(rng() * 4); let fg = pick(); if (fg === bg) fg = WHITE;
  e.quad(B, a, c, y0, y1, .016, bg);
  if (k === 0) { L.d.pushTri(0, e.p(a + w * .1, y0 + h * .12, .024), e.p(c - w * .1, y0 + h * .12, .024), e.p(m, y1 - h * .1, .024), fg, [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]]); }
  else if (k === 1) { const q = [0, 1, 2, 3, 4, 5].map(i => i / 6 * 6.283); q.forEach((t, i) => { const u = q[(i + 1) % 6]; L.d.pushTri(0, e.p(m, y, .024), e.p(m + Math.cos(t) * w * .34, y + Math.sin(t) * h * .34, .024), e.p(m + Math.cos(u) * w * .34, y + Math.sin(u) * h * .34, .024), fg); }); }
  else if (k === 2) { e.quad(L.d, a, a + w * .5, y0, y0 + h * .5, .024, fg); e.quad(L.d, m, c, y, y1, .024, fg); }
  else { for (const t of [.2, .5, .8]) e.quad(L.d, a, c, y0 + h * (t - .07), y0 + h * (t + .07), .024, fg); }
}
/** Window with a deep dark frame. */
function win(L, e, a, c, y0, y1, n = 2, lit = false) {
  e.bar(L.b, a - .1, c + .1, y0 - .1, y1 + .1, 0, .1, FRAME); e.quad(L.b, a, c, y0, y1, .105, lit ? 0xf0dcb4 : 0x5c7482, lit ? GLOW : 1);
  for (let i = 1; i < n; i++) e.bar(L.d, a + (c - a) * i / n - .03, a + (c - a) * i / n + .03, y0, y1, .105, .15, FRAME); e.bar(L.d, a, c, y0 + (y1 - y0) * .72 - .025, y0 + (y1 - y0) * .72 + .025, .105, .14, FRAME);
}

export function tileMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .5 }, emissive: [1, .84, .58], seed: 75 }), { b, d } = L, rng = mulberry32(2003);
  // Local frame: front looks to +z, which is set to east by the turn.
  place(L, { ry: Math.PI / 2 - .162 }, () => {
    const box = (x0, x1, z0, z1, y0, y1, o = {}) => { const f = faces(x0, x1, z0, z1); f.forEach((e, k) => { const s = o[k] ?? {}; if (s !== null) tiles(L, e, y0, y1, rng, s); }); b.pushQuad(0, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0xa9a59b, [0, 1, 0]); return f; };
    const coping = (x0, x1, z0, z1, y, h = .5, t = .22, hex = WHITE) => { for (const [a, c, u, v] of [[x0, x1, z1 - t, z1], [x0, x1, z0, z0 + t], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) addBox(b, a, c, y, y + h, u, v, hex); };
    const X = 6, F1 = 3.9, F2 = 7.6, F3 = 11.3;
    addBox(b, -X - .05, X + .05, -4.5, .02, -6.55, 6.55, 0x8d8a82);
    // Ground floor over the whole plan, then two setbacks like the tiers of a pagoda.
    const f1 = box(-X, X, -6.5, 6.5, 0, F1, { 0: { art: .07 }, 1: { art: .05 }, 2: { art: .02 }, 3: { art: .05 } });
    const f2 = box(-X, X, -6.5, 4.1, F1, F2, { 0: { art: .1 }, 1: { art: .05 }, 2: { art: .02 }, 3: { art: .05 } });
    const f3 = box(-5.15, 5.6, -6.2, 1.7, F2, F3, { 0: { art: 0 }, 1: { art: .06 }, 2: { art: .03 }, 3: { art: .06 } });
    // Thin eaves between the floors in blue glaze.
    for (const [x0, x1, z0, z1, y] of [[-X, X, -6.5, 6.5, F1], [-X, X, -6.5, 4.1, F2], [-5.15, 5.6, -6.2, 1.7, F3]]) { addBox(b, x0 - .2, x1 + .2, y - .2, y - .03, z0 - .2, z1 + .2, tone(BLUE, .92), 0, { bottom: true }); }
    coping(-X, X, 4.1, 6.5, F1, .85); coping(-X, X, 1.7, 4.1, F2, .85); coping(-5.15, 5.6, -6.2, 1.7, F3, .45);
    // The 10 m by 3 m mural: an own window like composition of eleven kinds of fields.
    const e = f3[0], ms = .38, W = 10, y0 = F2 + .35, cell = W / 20; e.bar(b, ms - .08, ms + W + .08, y0 - .08, y0 + 3.08, 0, .05, INK);
    const plan = ['BBSSWWRRBBBBWWYYSSBB', 'BBSSWKKRBBGGWWYYSKKB', 'BWWSWKKRRBGGBBYWSKKB', 'BWWSSWWYRBBBBWWWSSRR', 'BBBRRWWYYSSBKKWGGSRR', 'SSBRRBBYYSSBKKWGGBBB'], C = { B: BLUE, S: SKY, W: 0xdbd8cd, R: RED, Y: YEL, G: GRN, K: INK };
    plan.forEach((row, j) => { for (let i = 0; i < 20;) { let q = i; while (q < 20 && row[q] === row[i]) q++; e.quad(b, ms + i * cell, ms + q * cell, y0 + (5 - j) * .5, y0 + (6 - j) * .5, .055, C[row[i]]); for (let t = i; t < q; t++) { e.quad(d, ms + t * cell + .02, ms + (t + 1) * cell - .02, y0 + (5 - j) * .5 + .02, y0 + (6 - j) * .5 - .02, .066, tone(C[row[i]], .92 + rng() * .18)); } i = q; } });
    for (const [s, y, r, c] of [[1.6, 2.1, .62, RED], [4.7, 1.3, .8, SKY], [7.5, 1.9, .7, YEL], [9.1, .8, .5, 0xdbd8cd]]) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, g = (k + 1) / 14 * 6.283, p = (t, u) => e.p(ms + s + Math.cos(t) * r * u, y0 + y + Math.sin(t) * r * u, .078); b.pushQuad(0, p(a, .72), p(g, .72), p(g, 1), p(a, 1), c); if (k % 2 === 0) d.pushTri(0, p(a, 0), p(a, .55), p(g, .55), tone(c, .8)); }
    // Corner tower with stepped cornices and a glazed lantern, the lighthouse half of the design.
    const tx = -6.5, tw = 2.5, tz = 1.4, T = faces(tx, tx + tw, tz, tz + tw); addBox(b, tx, tx + tw, -4.5, 0, tz, tz + tw, 0x8d8a82);
    for (const [k, t] of T.entries()) { tiles(L, t, 0, 12.2, rng, { art: k === 0 || k === 3 ? .16 : .06, size: .62 }); }
    for (const [y, o] of [[F1, .22], [F2, .22], [F3 - .1, .24], [12.2, .34]]) { addBox(b, tx - o, tx + tw + o, y - .14, y + .02, tz - o, tz + tw + o, tone(BLUE, .92), 0, { bottom: true }); addBox(d, tx - o * .55, tx + tw + o * .55, y - .26, y - .14, tz - o * .55, tz + tw + o * .55, WHITE, 0, { bottom: true }); }
    const cx = tx + tw / 2, cz = tz + tw / 2; addPolyFrustum(b, { cx, cz, y0: 12.2, y1: 12.55, r0: 1.05, r1: .95, sides: 8, hex: WHITE }); addPolyFrustum(b, { cx, cz, y0: 12.55, y1: 13.45, r0: .72, r1: .72, sides: 8, hex: 0xf3e2b8, bucket: GLOW, capTop: false }); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.283; addStrut(b, [cx + Math.cos(a) * .76, 12.5, cz + Math.sin(a) * .76], [cx + Math.cos(a) * .76, 13.5, cz + Math.sin(a) * .76], .035, FRAME); }
    addPolyFrustum(b, { cx, cz, y0: 13.45, y1: 14.1, r0: 1, r1: .08, sides: 8, hex: BLUE }); addStrut(b, [cx, 14, cz], [cx, 14.7, cz], .035, FRAME);
    T[0].bar(b, .85, 1.65, 4.6, 7, 0, .1, FRAME); T[0].quad(b, .93, 1.57, 4.68, 6.92, .105, 0x5c7482, 1); T[3].bar(b, .85, 1.65, 8.2, 10.6, 0, .1, FRAME); T[3].quad(b, .93, 1.57, 8.28, 10.52, .105, 0xf0dcb4, GLOW);
    // Blue door under a small canopy, ground floor windows.
    const g = f1[0]; g.bar(b, 5, 7.3, .02, 2.75, 0, .12, WHITE); for (const [a, c] of [[5.12, 6.13], [6.17, 7.18]]) { g.quad(b, a, c, .1, 2.62, .125, BLUE); g.bar(d, a + .12, c - .12, .25, 1.05, .125, .15, tone(BLUE, .8)); g.bar(d, a + .12, c - .12, 1.2, 2.45, .125, .15, tone(BLUE, .8)); } for (const s of [6.02, 6.22]) g.bar(d, s, s + .06, 1, 1.5, .15, .2, 0xc9b27a);
    g.bar(b, 4.6, 7.7, 2.95, 3.08, 0, 1.5, tone(BLUE, .92)); for (const s of [4.8, 7.5]) addStrut(d, g.p(s, 3.6, .05), g.p(s, 3.05, 1.4), .025, FRAME); g.quad(d, 5.2, 7.1, 3.2, 3.6, .03, 0x3a4650);
    win(L, g, 1.2, 3.8, .8, 2.7, 3, true); win(L, g, 8.6, 11.2, .8, 2.7, 3, true);
    win(L, f2[0], 1, 2.2, F1 + .15, F1 + 2.4, 1, true); win(L, f1[1], 2, 5.5, 1.9, 2.7, 4); win(L, f1[1], 8, 11, 1.9, 2.7, 3); win(L, f2[1], 1.5, 3.2, 5, 6.7, 2, true); win(L, f2[1], 5, 8.8, 6.1, 6.8, 4); win(L, f3[1], 3, 6, 9.9, 10.6, 3); win(L, f1[3], 2.5, 6.2, 1.9, 2.7, 4); win(L, f2[3], 2.2, 5.6, 5.9, 6.7, 4); win(L, f3[3], 2, 5, 9.6, 10.5, 3); win(L, f1[2], 3, 9, 2, 2.8, 5); win(L, f2[2], 3, 9, 6, 6.8, 5);
    // Outdoor stair along the second floor wall up to the roof terrace.
    const n = 20, sx = 4.9, run = .33, rise = (F2 - F1) / n; for (let i = 0; i < n; i++) { const x = sx - i * run, y = F1 + (i + 1) * rise; b.pushQuad(0, [x, y, 4.25], [x - run, y, 4.25], [x - run, y, 5.45], [x, y, 5.45], 0xb4b0a6, [0, 1, 0]); b.pushQuad(0, [x, y - rise, 4.25], [x, y, 4.25], [x, y, 5.45], [x, y - rise, 5.45], 0x969289, [1, 0, 0]); }
    const xe = sx - n * run; b.pushQuad(0, [sx, F1, 5.45], [sx, F1 + rise, 5.45], [xe, F2, 5.45], [xe, F2 - .35, 5.45], WHITE, [0, 0, 1]); b.pushQuad(0, [sx, F1 - .1, 4.25], [xe, F2 - .35, 4.25], [xe, F2 - .35, 5.45], [sx, F1 - .1, 5.45], 0x9a968c, [0, -1, 0]); addBox(b, xe - 1.3, xe, F2 - .3, F2 + .02, 4.1, 5.45, 0xb4b0a6, 0, { bottom: true });
    rail(b, [[sx, F1 + .1, 5.42], [xe, F2, 5.42], [xe - 1.27, F2, 5.42], [xe - 1.27, F2, 4.2]], { h: 1, gap: 1.6, hex: FRAME, bars: [.33, .66, 1] });
    // Roof terrace with chairs and flower boxes, forecourt with a low tiled wall.
    for (const [x, z, y] of [[3.6, 2.9, F2], [1.6, 2.9, F2], [-2.8, 5.9, F1]]) { addBox(d, x - .25, x + .25, y + .42, y + .48, z - .25, z + .25, BLUE, 0, { bottom: true }); addBox(d, x - .25, x + .25, y + .48, y + .95, z - .27, z - .22, BLUE, 0, { bottom: true }); for (const s of [-.2, .2]) for (const t of [-.2, .2]) ribbon(d, [[x + s, y, z + t], [x + s, y + .43, z + t]], .05, FRAME, { across: [1, 0, 0] }); }
    addBox(b, 4.6, 5.6, F2, F2 + .4, 3.3, 3.8, 0x8a5b45); addPolyFrustum(b, { cx: 5.1, cz: 3.55, y0: F2 + .38, y1: F2 + .8, r0: .5, r1: .25, sides: 6, hex: 0x6f7c4d });
    addBox(b, -5.4, 6, -4.5, -.06, 6.55, 11.4, 0xb3ada0); for (let i = 1; i < 12; i++) ribbon(d, [[-5.4 + i * .95, -.05, 6.6], [-5.4 + i * .95, -.05, 11.4]], .025, 0x89847a, { across: [1, 0, 0] }); for (let i = 1; i < 5; i++) ribbon(d, [[-5.4, -.05, 6.6 + i * .95], [6, -.05, 6.6 + i * .95]], .025, 0x89847a, { across: [0, 0, 1] });
    addBox(b, 2.6, 6, -.1, .75, 11.1, 11.4, WHITE); addBox(b, -5.4, -.6, -.1, .75, 11.1, 11.4, WHITE); for (const [x0, x1] of [[2.6, 6], [-5.4, -.6]]) { const w = faces(x0, x1, 11.1, 11.4)[0]; tiles(L, w, -.05, .7, rng, { art: .35, size: .68 }); tiles(L, faces(x0, x1, 11.1, 11.4)[2], -.05, .7, rng, { art: .2, size: .68 }); }
    bench(L, 4.4, 10, -.06, 1.8, BLUE);
  });
  // Art shop next door, wrapped in ivy.
  place(L, { x: 6.75, y: 0, z: 14.9, ry: -.19 }, () => {
    const X = 3.95, Z = 5, H = 5.6, r2 = mulberry32(9); addBox(b, -X, X, -4.5, 0, -Z, Z, 0x8d8a82); addBox(b, -X, X, H - .02, H + .35, -Z, Z, 0x9a968c);
    for (const [k, e] of faces(-X, X, -Z, Z).entries()) { e.quad(b, 0, e.len, 0, H, 0, 0x6b7450); const n = Math.round(e.len / 1.25), m = 4;
      const pt = Array.from({ length: (n + 1) * (m + 1) }, () => .04 + r2() * .2), at = (i, j) => e.p(Math.min(e.len + .1, Math.max(-.1, e.len * i / n)), H * j / m * 1.05, pt[j * (n + 1) + i]);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = [0x6a7050, 0x73795a, 0x626a4b, 0x7a7b5b][Math.floor(r2() * 4)]; b.pushTri(0, at(i, j), at(i + 1, j), at(i + 1, j + 1), c); b.pushTri(0, at(i, j), at(i + 1, j + 1), at(i, j + 1), tone(c, 1.08)); for (let q = 0; q < 7; q++) { const s = e.len * (i + r2()) / n, y = H * (j + r2()) / m, w = .16 + r2() * .14; const t = r2() * 6.283, v = k => e.p(s + Math.cos(t + k) * w * 1.05, y + Math.sin(t + k) * w * 1.05, .2 + r2() * .1); d.pushTri(0, v(0), v(1.9), v(4), [0x7d8a5a, 0x69764b, 0x8a835c][Math.floor(r2() * 3)]); } }
      if (k === 2 || k === 1) { for (const [a, c, y0, y1] of k === 2 ? [[1, 2.2, .05, 2.4], [3.4, 6.6, .7, 2.5]] : [[2, 5, .8, 2.4], [6.5, 8.4, 3.4, 4.7]]) { e.bar(b, a - .08, c + .08, y0 - .06, y1 + .08, 0, .3, FRAME); e.quad(b, a, c, y0, y1, .31, y0 < .1 ? 0x6d4a38 : 0xf0dcb4, y0 < .1 ? 0 : GLOW); e.bar(d, (a + c) / 2 - .03, (a + c) / 2 + .03, y0, y1, .31, .35, FRAME); } } }
  });
  return L;
}
