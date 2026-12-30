// What always stands in Yeongdeungpo market: film roof on white ribs, posts, lattice beams, louvre walls with pictures, the grey fascia with its boards and
//   cube signs, the rooms of the shops, shutters, floors and the gates. Goods: yeongdeungpo-goods.js. Places, sources and estimates: yeongdeungpo-plan.js.
import { KIND as K, OPEN, SHUT } from './yeongdeungpo-kit.js';
import { ROOM, room } from './yeongdeungpo-house.js';
import { ROOFS, LINES, GATES, HOUSE, bays, beside, free, hash } from './yeongdeungpo-plan.js';
import { TEXT, HOUSE_NAME, HOUSE_CUBE } from './yeongdeungpo-signs.js';
import { WEST_BAYS, WEST_BAND } from './yeongdeungpo-west.js';
const { sin, cos, PI, hypot, atan2, min, max, abs, round, floor } = Math;
const WHITE = 0xe9ebe9, STEEL = 0xd4d7d6, GREY = 0x7c848a, GREY2 = 0x868d92, BAR = 0x4a3027, GOLD = 0xd2a05c, CASE = 0xb4b9bc, NAVY = 0x1f3f77;
/** the stretch of the main street without a roof of its own: there the four roofs meet under one tent */
export const CROSS = [110.6, 123.2];

export function* build(S, T, ground) {
  const y = {};          // height of the floor along each line: level across the street, so that beams and boards run straight
  for (const k in ROOFS) { const n = Math.ceil(LINES[k].length / 4), h = []; for (let i = 0; i <= n; i++) { const [x, z] = LINES[k].at(LINES[k].length * i / n); h.push(ground(x, z)); } y[k] = s => { const q = max(0, min(n - 1e-6, s / LINES[k].length * n)), i = floor(q); return h[i] + (h[i + 1] - h[i]) * (q - i); }; }
  const P = (k, s, o, h) => { const [x, z] = beside(k, s, 1, o); return [x, y[k](s) + h, z]; }, seat = (x, yy, z, yaw = 0) => S.at(x, yy, z, yaw), O = () => S.at(0, 0, 0);
  const all = bays(), inCross = (k, s) => k === 'main' && s > CROSS[0] && s < CROSS[1], bend = (r, o) => r.eave + r.rise * (1 - (o / r.half) ** 2);
  const spans = k => k === 'main' ? [[0, CROSS[0]], [CROSS[1], LINES.main.length - 1.5]] : [[0, LINES[k].length]];

  // ---- the roof. One sheet of film between two ribs hangs in a little; ribs are round pipes, three more run along
  for (const k in ROOFS) {
    const r = ROOFS[k], A = 8, film = k === 'd' ? 0xdfe6ea : 0xf1f1ec; O();
    for (const [a, b] of spans(k)) {
      const n = round((b - a) / 2.3), w = (b - a) / n;
      for (let i = 0; i <= n; i++) {
        const s = a + i * w, big = i % 2 === 0; S.tube(Array.from({ length: 7 }, (_, j) => { const o = -r.half + r.half * 2 * j / 6; return P(k, s, o, bend(r, o) - .08); }), big ? .06 : .035, big ? 4 : 3, WHITE, K.matte);
        if (big) { S.tube([P(k, s, -r.half, r.eave - .05), P(k, s, r.half, r.eave - .05)], .045, 5, STEEL, K.matte); S.tube([P(k, s, 0, r.eave - .05), P(k, s, 0, r.eave + r.rise - .08)], .025, 4, STEEL, K.matte); }
        if (i === n) break;
        const base = S.verts; for (const [q, sag] of [[s, 0], [s + w / 2, .13], [s + w, 0]]) for (let j = 0; j <= A; j++) { const o = -r.half + r.half * 2 * j / A, p = P(k, q, o, bend(r, o) - sag * (1 - (o / r.half) ** 4)), t = -2 * r.rise * o / r.half ** 2, [, , ux, uz] = LINES[k].at(q); S.v(...p, uz * t, 1, -ux * t, film, K.film, (q - a) % 27, o); }
        for (let h = 0; h < 2; h++) for (let j = 0; j < A; j++) { const a0 = base + h * (A + 1) + j, b0 = a0 + A + 1; S.tri(a0, a0 + 1, b0 + 1).tri(a0, b0 + 1, b0); }
      }
      for (const o of [-r.half * .62, 0, r.half * .62]) { const m = Math.ceil((b - a) / 16); S.tube(Array.from({ length: m + 1 }, (_, i) => P(k, a + (b - a) * i / m, o, bend(r, o) - .09)), .03, 3, WHITE, K.matte); }
      yield;
    }
  }
  // ---- both sides of each roof, in the steps of the shops and of the side streets between them
  for (const k in ROOFS) for (const side of [1, -1]) {
    const r = ROOFS[k], mine = all.filter(b => b.k === k && b.side === side), cuts = [0, ...mine.flatMap(b => [b.s0, b.s1]), LINES[k].length].sort((a, b) => a - b), turn = (a, b) => side > 0 ? [a, b] : [b, a];
    let last = -9, n = 0;
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i]; if (b - a < .05) continue; const shop = mine.find(q => q.s0 === a && q.s1 === b), L = b - a, m = max(1, round(L / 5)); O();
      for (let j = 0; j < m; j++) {
        let s0 = a + L * j / m, s1 = a + L * (j + 1) / m; if (inCross(k, (s0 + s1) / 2)) continue; if (k === 'main') { if (s0 < CROSS[0] && s1 > CROSS[0]) s1 = CROSS[0]; if (s0 < CROSS[1] && s1 > CROSS[1]) s0 = CROSS[1]; }
        const f = shop ? shop.f : free(k, side, s0) ? min(r.half, free(k, side, s0) - .42) : r.half, [q0, q1] = turn(s1, s0), at = (s, h, o = f) => P(k, s, side * o, h), len = s1 - s0, low = shop ? r.g[1] : r.g[1] + (k === 'd' ? .3 : .55);
        // louvres, with a picture on every other field (houses, hills, trees and dishes, in flat colours)
        const pic = k === 'd' ? 0 : hash(n * 7 + side + s0 | 0), wall = k === 'd' ? 0xc3c6c4 : k === 'xe' || (k === 'x' && s0 < 34) ? 0xb9aea2 : pic < .3 ? 0x587ea6 : pic < .8 ? 0x8fb2c8 : 0xa6bfcc; n++;
        S.quad(at(q0, low), at(q1, low), at(q1, r.eave), at(q0, r.eave), wall, K.louvre, [[0, low], [len, low], [len, r.eave], [0, r.eave]]);
        if (k !== 'd' && len > 3) mural(k, side, s0, s1, f, low, r.eave, wall, floor(hash(s0 * 3 + side) * 7), at);
        // lattice of the walkway under the eave, seen from below, and the edge beam
        S.quad(P(k, q0, side * f, r.eave - .02), P(k, q1, side * f, r.eave - .02), P(k, q1, side * (f - 1.1), r.eave - .02), P(k, q0, side * (f - 1.1), r.eave - .02), 0x8b9092, K.lattice, [[0, 0], [len, 0], [len, 1.1], [0, 1.1]]);
        for (const [o, h] of [[f - .02, r.eave], [f - 1.1, r.eave]]) S.tube([P(k, s0, side * o, h), P(k, s1, side * o, h)], .055, 3, STEEL, K.matte);
        if (r.half - f > .1) S.quad(at(q0, r.eave + .02), at(q1, r.eave + .02), at(q1, r.eave + .02, r.half + .1), at(q0, r.eave + .02, r.half + .1), WHITE, K.matte);
        // fascia: a grey steel band that leans out a little, with a drip edge; a side street gets a plain beam
        if (shop) { const [g0, g1] = r.g; S.quad(at(q0, g0, f - .09), at(q1, g0, f - .09), at(q1, g1, f), at(q0, g1, f), GREY, K.metal).quad(at(q0, g1, f), at(q1, g1, f), at(q1, g1 + .1, f - .1), at(q0, g1 + .1, f - .1), GREY2, K.metal).quad(at(q0, g0 - .05, f - .06), at(q1, g0 - .05, f - .06), at(q1, g0, f - .09), at(q0, g0, f - .09), 0x3c4246, K.metal); if (k !== 'd') S.quad(at(q0, g0 - .02, f - .1), at(q1, g0 - .02, f - .1), at(q1, g0 + .13, f - .105), at(q0, g0 + .13, f - .105), 0xc3ccd4, K.metal);
          const back = f + (shop.deep || .3); S.quad(at(q1, g0 - .02, f - .08), at(q0, g0 - .02, f - .08), at(q0, g0 + .02, back), at(q1, g0 + .02, back), k === 'd' ? 0x9a6a3c : 0x9a9288, k === 'd' ? K.slats : K.matte); }
        else S.quad(at(q0, low - .3), at(q1, low - .3), at(q1, low), at(q0, low), GREY2, K.metal);
      }
      // posts at the ends of the shops, not closer than 3.6 m, each with its foot plate; now and then a fire extinguisher
      for (const s of [a, b]) if (shop && s - last > 3.6 && !inCross(k, s)) { last = s; const o = shop.f - (k === 'd' ? .16 : .28), [x, , z] = P(k, s, side * o, 0), R = k === 'd' ? .085 : .19, h = shop.f < r.half - .3 ? r.g[1] : r.eave, by = y[k](s); seat(x, by, z); S.lathe([[R * 1.5, -.1], [R, .05], [R, h]], k === 'd' ? 7 : 9, 0, 0, 0, [0xa9acaa, 0xdfe1df, 0xdfe1df], K.matte); }
      if (shop) shop.ends = [[-1, 0], [1, 1]].filter(([, j]) => !mine.some(q => q !== shop && abs((side > 0) === (j === 0) ? q.s0 - shop.s1 : q.s1 - shop.s0) < .3)).map(q => q[0]), front(shop, y[k]((a + b) / 2), ROOFS[k]);
    }
    yield;
  }

  function mural(k, side, s0, s1, f, low, top, wall, what, at) {
    const L = s1 - s0, H = top - low, dark = wall === 0xb9aea2, mix = c => [16, 8, 0].map(h => ((c >> h & 255) * .42 + (wall >> h & 255) * .58) | 0), X = u => side > 0 ? s1 - u * L : s0 + u * L, p = (u, v, d) => at(X(u), low + v * H * (dark ? 1 : .72), f - .012 - d), quad = (u0, v0, u1, v1, col, d = 0) => S.quad(p(u0, v0, d), p(u1, v0, d), p(u1, v1, d), p(u0, v1, d), mix(col), K.louvre, [[u0 * L, v0 * H + low], [u1 * L, v0 * H + low], [u1 * L, v1 * H + low], [u0 * L, v1 * H + low]]), poly = (q, col) => S.fan(q.map(a => p(...a)), q.map(([u, v]) => [u * L, v * H + low]), mix(col), K.louvre), blob = (u, v, ru, rv, col, d = 0, a0 = 0, a1 = 2 * PI, n = 10) => { const q = [], uv = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, U = min(1, max(0, u + cos(a) * ru)), V = min(1, max(0, v + sin(a) * rv)); q.push(p(U, V, d)); uv.push([U * L, V * H + low]); } S.fan(q, uv, mix(col), K.louvre); };
    if (what > 3) return;
    if (dark) { // dishes drawn on the pale brown louvres
      for (let i = 0; i < 2; i++) { const u = .28 + i * .44, v = .4 + (what + i) % 2 * .1, c = [[0x8a3b22, 0xd9a03a], [0x3f6b34, 0xc84a2a], [0x6b4326, 0xe3d3a4], [0xb5542a, 0xf0e2b6]][(what + i * 3) % 4]; blob(u, v, .15, .1, 0x6f6257, 0, PI, 2 * PI); blob(u, v, .15, .035, 0xe8e0d0, .004); for (let j = 0; j < 5; j++) blob(u - .1 + j * .05, v + .03 + (j % 2) * .035, .034, .05, c[j % 2], .008, 0, 2 * PI, 8); } return;
    }
    blob(.2, 0, .5, .3, 0x4f7f4a, 0, 0, PI); blob(.78, 0, .42, .22, 0x6b9a57, .003, 0, PI);
    if (what === 0) { quad(.3, .12, .72, .34, 0x9a5b41, .006); for (let i = 0; i < 3; i++) quad(.35 + i * .13, .12, .42 + i * .13, .27, 0x4a2f28, .009); for (const [v, w] of [[.34, .27], [.5, .18]]) poly([[.51 - w, v, .012], [.51 + w, v, .012], [.51 + w * .72, v + .1, .012], [.51 - w * .72, v + .1, .012]], 0x3d4a55); quad(.41, .44, .61, .5, 0x9a5b41, .009); }
    else if (what === 1) for (let i = 0; i < 6; i++) quad(.06 + i * .15, .1, .17 + i * .15, .28 + hash(i + s0) * .42, [0x5d748c, 0x7e93a6, 0x49617c][i % 3], .006 + i * .001);
    else if (what === 2) for (let i = 0; i < 4; i++) { const u = .14 + i * .24, v = .34 + (i % 2) * .08; quad(u - .012, .12, u + .012, v, 0x6a4a30, .006); blob(u, v + .1, .075, .15, [0x3f7a3f, 0x5b9a4b][i % 2], .009); }
    else { blob(.72, .72, .075, .11, 0xf0c04a, .004); for (let i = 0; i < 3; i++) { quad(.12 + i * .22, .14, .28 + i * .22, .36, [0xd9d2bf, 0xc98a5a, 0xe0c9a0][i], .006); poly([[.1 + i * .22, .36, .009], [.3 + i * .22, .36, .009], [.25 + i * .22, .47, .009], [.15 + i * .22, .47, .009]], 0x8a3f32); } }
  }
  // ---- one shop: a thin brown bar on the grey fascia, the name in lit letters that stand off over it, a cube sign with the name in two lines, room, shutter
  function board(name, w, g0, g1, z, seed) {
    const gh = g1 - g0, bw = min(w - .5, 4.1), h = gh * .78, y0 = g0 + gh * .27, bh = gh * .29, text = name.replaceAll('/', ''), room = bw - bh * 2.1 - .5, big = min(h, room / T.width('s', text)), wide = T.width('s', text) * big, x = max(-bw / 2 + bh * 1.9 + wide / 2, -bw * .06 - (seed - .5) * .12);
    S.box(0, y0, z + .035, bw, bh, .07, BAR, K.matte, 'b'); S.box(bw / 2 - .05, y0, z + .037, .1, bh, .076, GOLD, K.metal, 'bdlr'); T.write(S, 'm', seed < .5 ? '*' : '~', -bw / 2 + bh * .95, y0 + bh * .56, z + .074, bh * 1.35, GOLD);
    T.write(S, 's', text, x, y0 + bh * .78, z + .075, big, 0xf2f6ff, { lit: true, deep: .085, side: 0xaab2ba });
  }
  /** cube sign on an arm, its written faces up and down the street: rounded corners, grey casing, pale lit face that ends in a yellow or blue haze */
  function cube(x, y, z, a, name, dark = false) {
    const t = .07, r = a * .11, half = a / 2 - r, ring = []; for (const [i, j, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let n = 0; n < 3; n++) { const v = (q + n / 2) * PI / 2; ring.push([i * half + cos(v) * r, j * half + sin(v) * r]); }
    S.box(x, y - .03, z / 2 + .05, .05, .06, z, 0x50565a, K.metal, 'fb');
    for (const e of [1, -1]) {
      S.push(x, y, z, e * PI / 2); const face = dark ? 0xb9b8b2 : 0xc6d9f4, k = dark ? K.matte : K.lamp, f = ring.map(([u, v]) => [u * .94, v * .94]); S.fan(ring.map(([u, v]) => [u, v, t]), ring, dark ? 0x8f9292 : CASE, K.matte); S.fan(f.map(([u, v]) => [u, v, t + .004]), f.map(([u, v]) => [u + a, v + a]), face, k);
      const w = a * .8, h0 = -a * .45, h1 = -a * .2; if (!dark) S.quad([-w / 2, h0, t + .007], [w / 2, h0, t + .007], [w / 2, h1, t + .007], [-w / 2, h1, t + .007], hash(x + name.length * 3.1 + y) < .6 ? [0xf0d98c, 0xf0d98c, face, face] .map(c => [c >> 16, c >> 8 & 255, c & 255]) : [0x9dbce4, 0xaac6ea, face, face].map(c => [c >> 16, c >> 8 & 255, c & 255]), k, [[a, a], [a + w, a], [a + w, a + .2], [a, a + .2]]);
      const two = name.split('/'), size = min(a * .34, ...two.map(q => a * .84 / T.width('s', q))); two.forEach((q, i) => T.write(S, 's', q, 0, a * .1 + (two.length > 1 ? (i ? -.5 : .5) * a * .34 : 0), t + .012, size, dark ? 0x3d3835 : 0x6a4f58)); S.pop();
    }
    S.push(x, y, z, PI / 2); ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; S.quad([u, v, t], [u, v, -t], [p, q, -t], [p, q, t], dark ? 0x8f9292 : CASE, K.matte); }); S.pop();
  }
  /** a printed board of the older part, each of its own kind, and what hangs over the lane beside it */
  function printed(q, w, g0, g1) {
    const h = g1 - g0, m = (g0 + g1) / 2, lit = !!q.lit; S.quad([-w / 2, g0, .02], [w / 2, g0, .02], [w / 2, g1, .02], [-w / 2, g1, .02], 0x8d918f, K.metal);
    if (q.name) {
      const W = w - .16, low = q.foot ? h * .2 : 0, room = W * (q.ends ? .56 : .9), v = m + low / 2 + (q.sub ? h * .13 : 0), H = h * (q.sub ? .5 : q.foot ? .58 : .66), gap = (q.gap || 0) * H, n = [...q.name].length, k = min(1, room / (T.width(q.face, q.name) * H + gap * (n - 1)));
      S.box(0, g0 + .02, .07, W, h - .04, .11, q.bg, K.gloss, 'b'); S.box(0, g0 + .012, .07, W + .03, .02, .13, 0x9ea3a2, K.metal, 'b').box(0, g1 - .032, .07, W + .03, .02, .13, 0x9ea3a2, K.metal, 'b');
      if (q.foot) S.box(0, g0 + .03, .07, W - .02, low, .116, q.foot[0], K.gloss, 'budlr'); if (q.ends) for (const e of [-1, 1]) S.box(e * W * .4, g0 + .03, .07, W * .19, h - .06, .116, q.ends, K.gloss, 'budlr');
      let x = -(T.width(q.face, q.name) * H + gap * (n - 1)) * k / 2; for (const c of q.name) { const p = T.width(q.face, c) * H * k; T.write(S, q.face, c, x + p / 2, v, .134, H * k, q.ink, { lit }); x += p + gap * k; }
      if (q.sub) T.write(S, 'b', q.sub[0], 0, g0 + h * .2, .134, h * .22, q.sub[1], { max: room });
      // rain has run down from its upper edge
      for (let i = 0; i < 4; i++) { const X = (hash(w * 7 + i * 3.1) - .5) * W * .94; S.quad([X - .02, m - h * .2 * hash(i + w), .129], [X + .02, m - h * .2 * hash(i + w), .129], [X + .035, g1 - .03, .129], [X - .035, g1 - .03, .129], [q.bg >> 16, q.bg >> 8 & 255, q.bg & 255].map(c => c * .93), K.matte); }
    }
    if (q.round) { const [bg, ink, lines] = q.round, X = w / 2 - .45, Y = g1 + .34, Z = .78, r = .44, ring = Array.from({ length: 20 }, (_, i) => [cos(i / 10 * PI) * r, sin(i / 10 * PI) * r]); S.tube([[X, Y, .05], [X, Y, Z - r]], .022, 4, 0x6a6f72, K.metal).tube([[X, g1 - .1, .05], [X, Y, .35]], .014, 4, 0x6a6f72, K.metal);
      S.push(X, Y, Z, PI / 2); ring.forEach(([u, v], i) => { const [a, c] = ring[(i + 1) % 20]; S.quad([u, v, .06], [u, v, -.06], [a, c, -.06], [a, c, .06], 0xc9ccca, K.matte); }); for (const e of [0, PI]) { S.push(0, 0, 0, e); S.fan(ring.map(([u, v]) => [u, v, .06]), ring, 0xe9ebe9, K.gloss); S.fan(ring.map(([u, v]) => [u * .92, v * .92, .064]), ring, bg, K.gloss); lines.forEach((t, i) => { const n = lines.length, y = n > 2 ? [.21, -.01, -.23][i] : n > 1 ? [.09, -.13][i] : 0, c = [ink[i]].flat(), h = min(n > 2 ? [.2, .2, .14][i] : n > 1 && i ? (t.length < 4 ? .2 : .15) : .23, r * (n > 2 && i !== 1 ? 1.3 : 1.62) / T.width('b', t)), m = t.length / c.length; let x = -T.width('b', t) * h / 2; c.forEach((q, k) => { const u = t.slice(k * m, (k + 1) * m), v = T.width('b', u) * h; T.write(S, 'b', u, x + v / 2, y, .068, h, q); x += v; }); }); S.pop(); } S.pop(); }
    if (q.hang) { const [bg, ink, t, more] = q.hang, X = -w / 2 + .3, Z = .62, H = .27 * [...t].length + .12 + (more ? .42 : 0), Y = more ? .15 : g1 - H + .5; S.box(X, Y, Z, .1, H, .42, bg, K.gloss, ''); S.tube([[X, Y + H - .1, .05], [X, Y + H - .1, Z]], .016, 4, 0x6a6f72, K.metal); for (const e of [-1, 1]) { S.push(X + e * .054, Y, Z, e * PI / 2); [...t].forEach((c, i) => T.write(S, 'b', c, 0, H - .2 - i * .27, .003, .27, ink)); if (more) more.split(' ').forEach((l, i) => T.write(S, 'b', l, 0, .36 - i * .12, .003, .1, 0xb3282c, { max: .38 })); S.pop(); } }
  }
  function plate(x, y, z, w, h, c, lines, ink, f = 'b') { S.box(x, y, z, w, h, .03, c, K.gloss, 'b'); const n = lines.length; lines.forEach((t, i) => T.write(S, f, t, x, y + h * (n - i - .5) / n, z + .019, h / n * .86, Array.isArray(ink) ? ink[i % ink.length] : ink, { max: w * .86 })); }
  function front(b, by, r) {
    const [g0, g1] = r.g, w = b.w, alley = b.k === 'd'; seat(b.x, by, b.z, b.yaw); const a = alley ? .54 : .7, cy = g0 + (alley ? .02 : .06), cx = -w / 2 + .48;
    if (b.sign) printed(b.sign, w, g0, g1, a);
    else if (b.name) { board(b.name, w, g0, g1, .0, b.seed); cube(cx, cy, .52, a, b.name); }
    if (b.more === 'inn') TEXT.inn.forEach((t, i) => cube(-w / 2 + .5 + i * 1.5, cy, .5, .56, t, true));
    if (b.more === 'pollack') plate(-w / 2 + .42, 1.55, .3, .62, .66, 0x1d3f9a, TEXT.pollack, 0xf4f6fa);
    if (b.more === 'chicken') { S.push(-w / 2 + 1.5, g0 - .42, .3); const q = Array.from({ length: 16 }, (_, i) => [cos(i / 8 * PI) * .33, sin(i / 8 * PI) * .24]); S.fan(q.map(([u, v]) => [u, v, .05]), q, 0xf2f2ee, K.gloss); S.fan(q.map(([u, v]) => [u * .9, v * .88, .055]), q, 0xc02a22, K.gloss); T.write(S, 'b', TEXT.chicken[0], 0, 0, .06, .34, 0xffffff); S.tube([[0, .24, .03], [0, .42, .03]], .012, 3, 0x50565a); S.pop(); S.when(OPEN); S.box(.7, g0 - .62, -.25, min(2.2, w * .5), .5, .02, 0xe2b92c, K.cloth, 'b'); T.write(S, 'b', TEXT.chicken[1], .7, g0 - .37, -.235, .27, 0x2a2320, { max: 1.95 }); S.when(0); }
    if (b.more === 'obok') { S.when(OPEN); const X = w / 2 - .3, Z = .95; S.box(X, .1, Z, .72, 1.75, .025, 0xf1ede2, K.cloth, 'd'); S.box(X, 1.32, Z, .73, .53, .03, 0xb3242a, K.cloth, 'd'); S.box(X, .1, Z, .73, .3, .03, 0xb3242a, K.cloth, 'd'); for (const [t, y, h, c] of [[TEXT.obok[0], 1.68, .26, 0xffffff], [TEXT.obok[1], 1.43, .17, 0xffffff], [TEXT.obok[3], .25, .11, 0xf4e04a]]) T.write(S, 'b', t, X, y, Z + .02, h, c, { max: .64 }); [...TEXT.obok[2]].forEach((t, i) => T.write(S, 'b', t, X, 1.19 - i * .215, Z + .02, .23, 0x1f2f6e)); S.box(X, 0, Z, .6, .1, .3, 0x3c4246, K.matte, 'd'); S.when(0); }
    if (!b.trade) { shut(b, w, g0, 0); const q = hash(b.seed * 53);
      if (b.more === 'inn') { S.box(-w / 4, 0, .02, 1.7, 2.3, .06, 0x6b4a30, K.slats, 'bd'); S.box(-w / 4, 0, .06, .92, 2.05, .05, 0xaab0b1, K.metal, 'bd'); S.face(-w / 4, .1, .09, .78, 1.86, 0x2b3438, K.gloss); S.box(-w / 4 + .3, .95, .1, .03, .3, .04, 0xd5d9da, K.metal, 'b'); S.box(-w / 4, 0, .3, 1.5, .14, .5, 0x8f8c84, K.matte, 'd'); }
      else if (q < .62) { // a stall under its cover, tied down, as shops leave it when they are closed
        const W = w - 1, h = .72, z = .55, c = q < .3 ? 0x2f5f93 : 0x5c6b52, d = .55, up = [-W / 2, -W / 6, W / 5, W / 2].map((x, n) => [x, h + .1 * hash(q * 9 + n)]); for (let n = 0; n < 3; n++) { const [a0, h0] = up[n], [a1, h1] = up[n + 1]; S.quad([a0, .01, z + d + .06], [a1, .01, z + d + .08], [a1, h1, z + d], [a0, h0, z + d], c, K.cloth).quad([a0, h0, z + d], [a1, h1, z + d], [a1, h1 + .1, z - d], [a0, h0 + .1, z - d], c, K.cloth); } for (const e of [-1, 1]) { const y = up[e < 0 ? 0 : 3][1], f = [e * W / 2, .01, z + d + .07], g = [e * W / 2, .01, z - d], t = [e * W / 2, y + .1, z - d], r = [e * W / 2, y, z + d]; e > 0 ? S.quad(f, g, t, r, c, K.cloth) : S.quad(g, f, r, t, c, K.cloth); S.tube([[e * W * .3, .02, z + d + .1], [e * W * .3, h + .06, z + d + .02], [e * W * .3, h + .2, z - d]], .008, 3, 0xd8c84a); } S.box(W * .2, h + .12, z, .34, .2, .26, 0xb08a5c, K.matte, 'd'); }
      return; }
    // the room: back wall of shelves, side walls, a strip lamp
    const deep = b.deep || .02, back = -deep - .02, top = g0;
    const eats = b.trade === 'meal' || b.trade === 'sundae', cold = b.trade === 'meat' || b.trade === 'chicken' || b.trade === 'fish'; S.when(OPEN); if (alley || eats) pane(b, w, top, -min(deep, alley ? 9 : .7) + .02);
    else if (cold) { S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, top, back], [-w / 2, top, back], b.trade === 'fish' ? 0xc6cfd1 : 0xdfe2df, K.brick); const n = 2 + (b.seed * 9 | 0) % 2, d = w * .62 / n; for (let i = 0; i < n; i++) { const x = (b.seed < .5 ? -w / 2 + .15 : w / 2 - .15 - d * n) + (i + .5) * d; S.box(x, .1, back + .12, d - .02, 1.95, .2, 0xa9b0b2, K.brush, 'bd'); S.box(x + d * .36, .95, back + .235, .03, .35, .03, 0x3c4246, K.matte, 'b'); S.box(x, 1.82, back + .225, d * .7, .1, .01, [0x2a62b8, 0xb3242a, 0x3c4246][(b.seed * 31 + i | 0) % 3], K.gloss, 'b'); }
      if (deep > .6) for (const e of [-1, 1]) S.quad([e * w / 2, 0, e > 0 ? 0 : back], [e * w / 2, 0, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? 0 : back], 0x9a968c, K.matte); }
    else { S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, top, back], [-w / 2, top, back], [40 + b.seed * 80, b.trade === 'cloth' ? 220 : b.trade === 'kitchen' ? 20 : 130, 50], K.shelves, [[0, 0], [w, 0], [w, top], [0, top]]);
      if (deep > .6) for (const e of [-1, 1]) S.quad([e * w / 2, 0, e > 0 ? 0 : back], [e * w / 2, 0, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? 0 : back], 0x9a968c, K.matte); }
    shut(b, w, top, SHUT);
    if (deep > .6) for (const e of b.ends) { const X = e * (w / 2 + .03), q = (z0, y0, z1, y1, c, kind, o = 0) => { const a = [X + e * o, y0, e > 0 ? z1 : z0], d = [X + e * o, y0, e > 0 ? z0 : z1]; S.quad(a, d, [d[0], y1, d[2]], [a[0], y1, a[2]], c, kind); }; q(back, 0, .0, top, 0xb7b0a2, K.matte); q(back, 0, .0, 1.05, 0x8c8a84, K.brick, .012);
      const m = back * .62; S.box(X + e * .07, 1.45, m, .12, .34, .24, 0xc9ccca, K.matte, ''); S.tube([[X + e * .05, 1.79, m], [X + e * .05, top, m]], .018, 4, 0xb4b6b2, K.matte); S.tube([[X + e * .04, 0, back + .15], [X + e * .04, top, back + .15]], .035, 5, 0x9ea3a4, K.metal); q(back * .4, 1.2, back * .4 + .42, 1.8, b.seed < .5 ? 0xe9e2cf : 0xd9e3ea, K.matte, .014); q(back * .4 + .05, 1.62, back * .4 + .37, 1.74, b.seed < .5 ? 0xb3242a : 0x1d3f9a, K.matte, .018); }
  }
  function shut(b, w, top, flag) { S.when(flag); for (const e of [-1, 1]) S.quad([e * w / 4 - w / 4 + .04, 0, -.03], [e * w / 4 + w / 4 - .04, 0, -.03], [e * w / 4 + w / 4 - .04, top, -.03], [e * w / 4 - w / 4 + .04, top, -.03], b.seed < .5 ? 0x9da2a0 : 0x8d979c, K.shutter); S.face(0, 0, .0, .07, top, 0x7d8284, K.metal); S.when(0); }
  // glass front of an eating house: door frames, writing on the panes
  function pane(b, w, top, z) {
    S.quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, top, z], [-w / 2, top, z], 0x3a332c, K.pane); const n = max(3, round(w / .95)); S.box(0, 0, z + .03, w, .32, .05, 0xb9bcbb, K.metal, 'dblr').box(0, 2.12, z + .03, w, .07, .06, 0xc6c9c8, K.metal, 'dblr');
    for (let i = 0; i <= n; i++) S.box(-w / 2 + i * w / n, 0, z + .03, .055, top, .06, 0xc6c9c8, K.metal, 'dbu');
  }

  // ---- the shops of the older west part whose signs are known
  for (const b of WEST_BAYS) front(b, ground(b.x + sin(b.yaw) * .5, b.z + cos(b.yaw) * .5), { g: WEST_BAND }); yield;
  // ---- the crossing: a tent over the four ends, and the corners between them
  {
    const m = ROOFS.main, sm = (CROSS[0] + CROSS[1]) / 2, [cx, cz] = LINES.main.at(sm), cy = y.main(sm), apex = [cx, cy + 12, cz], mouth = (k, s, flip) => Array.from({ length: 9 }, (_, j) => { const r = ROOFS[k], o = (-r.half + r.half * 2 * j / 8) * flip; return P(k, s, o, bend(r, o)); });
    const M = [mouth('main', CROSS[0], 1), mouth('main', CROSS[1], 1), mouth('x', LINES.x.length, 1), mouth('xe', 0, 1)], ends = []; O();
    const film = q => { const [a, b] = q, v = [(a[0] + b[0] + apex[0]) / 3 - cx, 0, (a[2] + b[2] + apex[2]) / 3 - cz], l = hypot(v[0], v[2]) || 1, n = [v[0] / l * .35, 1, v[2] / l * .35], i = [a, b, apex].map((p, j) => S.v(...p, ...n, 0xf1f1ec, K.film, j * .6, j)); S.tri(i[0], i[1], i[2]); };
    for (const q of M) { for (let j = 0; j < 8; j++) film([q[j], q[j + 1]]); S.tube([q[4], apex], .06, 5, WHITE); S.tube(q, .08, 5, WHITE); ends.push(q[0], q[8]); }
    ends.sort((a, b) => atan2(a[2] - cz, a[0] - cx) - atan2(b[2] - cz, b[0] - cx));
    for (let i = 0; i < 8; i++) { const a = ends[i], b = ends[(i + 1) % 8], own = M.some(q => q.includes(a) && q.includes(b)); if (own) continue; film([a, b]); S.tube([a, apex], .06, 5, WHITE); S.tube([a, b], .07, 5, STEEL);
      // corner wall: a blue panel with the name of the market, grey band below, posts at both ends
      const L = hypot(b[0] - a[0], b[2] - a[2]), yaw = atan2(cx - (a[0] + b[0]) / 2, cz - (a[2] + b[2]) / 2), g = [m.g[1], m.eave]; seat((a[0] + b[0]) / 2, cy, (a[2] + b[2]) / 2, atan2(-(b[2] - a[2]), b[0] - a[0])); { const t = atan2(-(b[2] - a[2]), b[0] - a[0]); if (cos(t - yaw) < 0) { seat((a[0] + b[0]) / 2, cy, (a[2] + b[2]) / 2, t + PI); } }
      S.quad([-L / 2, g[0], 0], [L / 2, g[0], 0], [L / 2, g[1], 0], [-L / 2, g[1], 0], NAVY, K.louvre); S.quad([-L / 2, m.g[0], .09], [L / 2, m.g[0], .09], [L / 2, m.g[1], 0], [-L / 2, m.g[1], 0], GREY, K.metal);
      if (L > 2.4) { logo(0, g[0] + 2.05, .03, min(1, L / 5.2), true); T.write(S, 'b', TEXT.way, .1, g[0] + .72, .03, .3, 0xd8b04a, { max: L * .7 }); }
      for (const e of [-1, 1]) S.lathe([[.24, -.2], [.24, .02], [.15, .05], [.15, m.eave]], 10, e * L / 2, 0, .02, 0xdfe1df, K.matte); O(); }
    yield;
  }
  /** the name as it hangs over the gates: white name, golden year, red seal (set in the letters of this game, not the real drawing) */
  function logo(x, yy, z, k, flat = false) {
    const d = flat ? 0 : .06; T.write(S, 'r', TEXT.name, x - .5 * k, yy - .1 * k, z, 1.05 * k, 0xf4f4f0, { deep: d, lit: !flat, side: 0x6a6d70 }); T.write(S, 'b', TEXT.year, x + 1.62 * k, yy + .48 * k, z, .5 * k, 0xe7bd3c, { deep: d, lit: !flat, side: 0x7a6430 });
    S.box(x + 1.62 * k, yy - .52 * k, z + .01, .78 * k, .66 * k, .03 + d, 0xb3262b, K.matte, 'b'); TEXT.kind.forEach((t, i) => T.write(S, 'b', t, x + 1.62 * k, yy - (.03 + i * .3) * k - .02 * k, z + .05 + d, .29 * k, 0xffffff));
  }

  // ---- gates
  for (const G of GATES) {
    const by = ground(G.x, G.z), w = G.w; seat(G.x, by, G.z, G.yaw);
    if (G.kind === 'south' || G.kind === 'east') {
      const big = G.kind === 'south', h0 = big ? 5.3 : 4.7, h = big ? 3.7 : 1.7, d = big ? .7 : .4; S.box(0, h0, 0, w, h, d, 0x8597a3, K.tiles, ''); for (let i = 0; i < w / .34 - 1; i++) S.box(-w / 2 + .17 + i * .34, h0 - .1, d / 2 - .02, .3, .12, .05, 0x7b8d99, K.matte, 'bulrd'); S.box(0, h0 + h, 0, w + .3, .16, d + .2, 0x3b4148, K.metal, '');
      const pw = big ? 4.9 : 2.3, ph = h * .8; S.box(w * .07, h0 + h * .1, d / 2 + .05, pw, ph, .12, 0x2c2f33, K.matte, 'b'); logo(w * .07 - .3 * (big ? 1 : .44), h0 + h * .53, d / 2 + .12, big ? 1.18 : .47); if (big) T.write(S, 'b', TEXT.latin, w * .07, h0 + h * .2, d / 2 + .12, .25, 0xe4e6e6, { lit: true }); T.write(S, 'b', G.kind === 'south' ? TEXT.south : TEXT.east, -w / 2 + (big ? .8 : .55), h0 + h - (big ? .5 : .4), d / 2 + .01, big ? .42 : .27, 0x20262c, { deep: .02 });
      if (big) for (const e of [-1, 1]) { const rows = [], col = []; for (const [a, b, c] of [[-.3, 1.25, 0x3f8fc0], [1.25, 1.6, 0x69c3c9], [1.6, 1.95, 0xf0dc7a], [1.95, 2.3, 0xf0a9b0], [2.3, h0, 0x4a4e53]]) { rows.push([.38, a], [.38, b]); col.push([c >> 16, c >> 8 & 255, c & 255], [c >> 16, c >> 8 & 255, c & 255]); } S.lathe(rows, 14, e * (w / 2 - .55), 0, 0, col, K.matte); }
      else for (const e of [-1, 1]) S.box(e * (w / 2 - .1), 0, 0, .16, h0, .16, 0xdadcda, K.matte);
    } else if (G.kind === 'white') {
      const up = G.n === 3 ? 1.55 : 0, h0 = 3.9 + up, e0 = 4.95 + up, top = 5.75 + up, d = .5; for (const s of [d / 2, -d / 2]) { const a = s > 0 ? 1 : -1; S.quad([-w / 2 * a, h0, s], [w / 2 * a, h0, s], [w / 2 * a, e0, s], [-w / 2 * a, e0, s], 0xe9e6dd, K.matte); S.quad([-w / 2 * a, e0, s], [w / 2 * a, e0, s], [0, top, s], [0, top, s], 0xe9e6dd, K.matte); } S.quad([-w / 2, h0, -d / 2], [w / 2, h0, -d / 2], [w / 2, h0, d / 2], [-w / 2, h0, d / 2], 0xb9b6ae);
      // coping of clay tiles on both slopes
      for (const e of [-1, 1]) { const L = hypot(w / 2 + .2, top - e0), t = atan2(top - e0, w / 2) * -e; S.push(e * w / 4, (e0 + top) / 2 + .09, 0, 0, 0, t); S.box(0, 0, 0, L, .1, d + .34, 0x8b98a4, K.tiles, ''); for (let i = 0; i < L / .26; i++) S.tube([[-L / 2 + .13 + i * .26, .11, -d / 2 - .19], [-L / 2 + .13 + i * .26, .11, d / 2 + .19]], .05, 5, 0x9aa7b2); S.pop(); } S.tube([[0, top + .19, -.45], [0, top + .19, .45]], .1, 7, 0x8b98a4); 
      S.box(0, 4.05 + up, d / 2 + .05, 2.5, 1.12, .1, 0x2c2f33, K.matte, 'b'); logo(-.13, 4.64 + up, d / 2 + .1, .5); for (const e of [-1, 1]) { S.box(e * (w / 2 - 1), 4.2 + up, d / 2 + .03, 1.1, .36, .06, 0x5d452f, K.slats, 'b'); if (G.n === 1) T.write(S, 'b', TEXT.arcade[e < 0 ? 0 : 1], e * (w / 2 - 1), 4.38 + up, d / 2 + .065, .24, 0xf0ead8, { max: .98 }); }
      T.write(S, 'b', String(G.n), 0, 5.4 + up, d / 2 + .01, .26, 0x4a4e53); for (const e of [-1, 1]) S.box(e * (w / 2 - .2), 0, 0, .34, h0, d - .06, 0x8d9296, K.metal);
    } else arch(w);
    yield;
  }
  // orange gate of the sundae alley with a pig on top
  function arch(w) {
    const o = 0xdf6a1c, h = 3.35; for (const e of [-1, 1]) { S.push(e * w / 2, 0, 0, 0, 0, e * .035); S.box(0, 0, 0, .5, h, .42, o, K.gloss, 'd'); S.box(0, .75, .22, .32, 2.2, .03, 0xf2efe6, K.matte, 'b'); [...(e < 0 ? TEXT.poleL : TEXT.poleR), ...TEXT.pole2, ...TEXT.pole3].forEach((c, i) => T.write(S, 'b', c, 0, 2.8 - i * .235, .245, .23, i < 4 ? 0xc9342a : i < 7 ? 0x1f4fa0 : 0x26262a)); for (const [a, b] of [[-.1, .5], [.1, .5], [0, .62], [0, .38]]) S.box(a, b, .22, .09, .07, .02, 0xf2efe6, K.matte, 'b'); S.pop(); }
    S.box(0, h - .05, 0, w + .36, .95, .46, o, K.gloss, ''); T.write(S, 'b', TEXT.alley, 0, h + .42, .235, .68, 0xf3e6c6, { deep: .13, side: 0xb59f74, lit: true }); S.box(-w / 2 + .75, h + .9, .1, 1.3, .3, .12, 0x3a2f2a, K.matte, ''); T.write(S, 'b', TEXT.name + ' ' + TEXT.kind.join(''), -w / 2 + .75, h + 1.05, .165, .2, 0xf4f4f0);
    const p = 0xe79aa0, q = 0xd97f88; S.push(.35, h + .9, .05); S.egg(0, .34, 0, .3, .33, .24, 7, 10, p, K.gloss).egg(0, .82, .04, .27, .25, .24, 7, 10, p, K.gloss).egg(0, .78, .27, .11, .085, .07, 5, 8, q, K.gloss); for (const e of [-1, 1]) { S.egg(e * .045, .785, .335, .018, .026, .01, 3, 5, 0x7c3b44).egg(e * .1, .9, .245, .022, .028, .015, 3, 5, 0x1c1c1c, K.gloss); S.push(e * .19, 1.02, 0, 0, 0, -e * .5); S.lathe([[.085, 0], [.05, .1], [.001, .17]], 6, 0, 0, 0, p, K.gloss); S.pop(); S.egg(e * .3, .42, .1, .08, .16, .08, 4, 6, p, K.gloss).egg(e * .14, .05, .14, .1, .08, .13, 4, 6, q, K.gloss); } S.pop();
  }

  // ---- floors, laid on the paving of the city: asphalt in the main street and the alley, red blocks at the east gate
  O(); const floors = [['main', K.asphalt, 0x6b6c6c, 1], ['d', K.asphalt, 0x606160, 1], ['xe', K.brick, 0x9c7062, 1], ['x', K.brick, 0x8b8a88, 1]];
  for (const [k, kind, col] of floors) { const cut = [], len = LINES[k].length; for (let s = 0; s < len - .3; s += k === 'main' && s < 9 ? .6 : 2.2) cut.push(s); cut.push(len); for (let i = 0; i + 1 < cut.length; i++) { const s0 = cut[i], s1 = cut[i + 1], A = k === 'main' && s0 < 9 ? 9 : 3; if (k !== 'main' && s0 < 0) continue; const wide = (side, s) => { const w = free(k, side, min(LINES[k].length - .01, s)); return w ? min(w - .1, ROOFS[k].half + (w > 6 ? 1.4 : 0)) : ROOFS[k].half; }, mid = (s0 + s1) / 2, a = -wide(-1, mid), b = wide(1, mid), g = (s, o) => { const [x, z] = beside(k, s, 1, o); return [x, k === 'main' ? max(ground(x, z), ...[.4, .8].flatMap(q => [ground(x + q, z), ground(x - q, z), ground(x, z + q), ground(x, z - q)])) + (s < 9 ? .1 : .03) : ground(x, z) + .022, z]; }; for (let j = 0; j < A; j++) { const o0 = a + (b - a) * j / A, o1 = a + (b - a) * (j + 1) / A; S.quad(g(s1, o0), g(s0, o0), g(s0, o1), g(s1, o1), col, kind, [[s1 % 30, o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o1], [s1 % 30, o1]]); } } yield; }

  { const h = y.d((HOUSE.s0 + HOUSE.s1) / 2); room(S, T, h); seat(ROOM.x, h, ROOM.z, ROOM.yaw); board(HOUSE_NAME, ROOM.w, ...ROOFS.d.g, .15, .6); cube(-ROOM.w / 2 + .3, ROOFS.d.g[0], .62, .54, HOUSE_CUBE); } yield;
  // ---- the black banner across the main street, two lines (its picture codes and marks are left out)
  { const at = 17, [x, z, ux, uz] = LINES.main.at(at), h = y.main(at) + 4.75, W = 6.2; seat(x, h, z, atan2(ux, uz)); S.box(0, 0, 0, W, .95, .02, 0x2b2730, K.cloth, 'du'); for (const e of [0, PI]) { S.push(0, .47, 0, e); TEXT.banner.forEach((t, i) => T.write(S, 'b', t, -.35, i ? -.2 : .2, .014, .4, i ? 0xf2f0f2 : 0xe0506e, { max: 5 })); S.pop(); } for (const e of [-1, 1]) for (const q of [0, .95]) S.tube([[e * W / 2, q, 0], [e * 4.9, q ? 1.6 : 0, 0]], .008, 3, 0x9a9c9c); }
  return { y };
}
