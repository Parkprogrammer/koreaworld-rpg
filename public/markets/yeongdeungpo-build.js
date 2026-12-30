// What always stands in Yeongdeungpo market: film roof on white ribs, posts, lattice beams, louvre walls with pictures, the grey fascia with its boards and
//   cube signs, the rooms of the shops, shutters, floors and the gates. Goods: yeongdeungpo-goods.js. Places, sources and estimates: yeongdeungpo-plan.js.
import { KIND as K, OPEN, SHUT } from './yeongdeungpo-kit.js';
import { room } from './yeongdeungpo-house.js';
import { ROOFS, LINES, GATES, HOUSE, TEXT, bays, beside, free, hash } from './yeongdeungpo-plan.js';
const { sin, cos, PI, hypot, atan2, min, max, abs, round, floor } = Math;
const WHITE = 0xe9ebe9, STEEL = 0xd4d7d6, GREY = 0x868d92, GREY2 = 0x9aa1a5, BOARD = 0x2b2522, NAVY = 0x1f3f77;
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
        const pic = k === 'd' ? 0 : hash(n * 7 + side + s0 | 0), wall = k === 'd' ? 0xc3c6c4 : k === 'xe' || (k === 'x' && s0 < 34) ? 0xb9aea2 : pic < .3 ? 0x3d5f8c : pic < .8 ? 0x6d8da3 : 0x8ba3b0; n++;
        S.quad(at(q0, low), at(q1, low), at(q1, r.eave), at(q0, r.eave), wall, K.louvre, [[0, low], [len, low], [len, r.eave], [0, r.eave]]);
        if (k !== 'd' && len > 3) mural(k, side, s0, s1, f, low, r.eave, wall, floor(hash(s0 * 3 + side) * 7), at);
        // lattice of the walkway under the eave, seen from below, and the edge beam
        S.quad(P(k, q0, side * f, r.eave - .02), P(k, q1, side * f, r.eave - .02), P(k, q1, side * (f - 1.1), r.eave - .02), P(k, q0, side * (f - 1.1), r.eave - .02), 0x8b9092, K.lattice, [[0, 0], [len, 0], [len, 1.1], [0, 1.1]]);
        for (const [o, h] of [[f - .02, r.eave], [f - 1.1, r.eave]]) S.tube([P(k, s0, side * o, h), P(k, s1, side * o, h)], .055, 3, STEEL, K.matte);
        if (r.half - f > .1) S.quad(at(q0, r.eave + .02), at(q1, r.eave + .02), at(q1, r.eave + .02, r.half + .1), at(q0, r.eave + .02, r.half + .1), WHITE, K.matte);
        // fascia: a grey steel band that leans out a little, with a drip edge; a side street gets a plain beam
        if (shop) { const [g0, g1] = r.g; S.quad(at(q0, g0, f - .09), at(q1, g0, f - .09), at(q1, g1, f), at(q0, g1, f), GREY, K.metal).quad(at(q0, g1, f), at(q1, g1, f), at(q1, g1 + .1, f - .1), at(q0, g1 + .1, f - .1), GREY2, K.metal).quad(at(q0, g0 - .05, f - .06), at(q1, g0 - .05, f - .06), at(q1, g0, f - .09), at(q0, g0, f - .09), 0x3c4246, K.metal);
          const back = f + (shop.deep || .3); S.quad(at(q1, g0 - .02, f - .08), at(q0, g0 - .02, f - .08), at(q0, g0 + .02, back), at(q1, g0 + .02, back), k === 'd' ? 0x9a6a3c : 0x9a9288, k === 'd' ? K.slats : K.matte); }
        else S.quad(at(q0, low - .3), at(q1, low - .3), at(q1, low), at(q0, low), GREY2, K.metal);
      }
      // posts at the ends of the shops, not closer than 3.6 m, each with its foot plate; now and then a fire extinguisher
      for (const s of [a, b]) if (shop && s - last > 3.6 && !inCross(k, s)) { last = s; const o = shop.f - (k === 'd' ? .16 : .28), [x, , z] = P(k, s, side * o, 0), R = k === 'd' ? .085 : .19, h = shop.f < r.half - .3 ? r.g[1] : r.eave, by = y[k](s); seat(x, by, z); S.lathe([[R * 1.5, -.1], [R, .05], [R, h]], k === 'd' ? 7 : 9, 0, 0, 0, [0xa9acaa, 0xdfe1df, 0xdfe1df], K.matte); }
      if (shop) front(shop, y[k]((a + b) / 2), ROOFS[k]);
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
  // ---- one shop: board with letters that stand off it, cube sign, lamps, room, shutter
  function front(b, by, r) {
    const [g0, g1] = r.g, w = b.w, alley = b.k === 'd', gh = g1 - g0, bw = min(w - .9, 3.5), bx = .28, by0 = g0 + gh * .16, bh = gh * .62; seat(b.x, by, b.z, b.yaw);
    S.box(bx, by0, .15, bw, bh, .1, b.seed < .24 ? 0x3b3f44 : BOARD, K.matte, 'b'); S.box(bx, by0 - .025, .13, bw + .05, bh + .05, .06, 0x6a5a4a, K.metal, 'bdlr');
    T.write(S, 'b', b.words[0], bx - bw * .06, by0 + bh / 2, .205, bh * .98, 0xffffff, { lit: true, deep: .04, max: bw * .8, side: 0x8f979c });
    // cube sign on an arm, its written faces up and down the street
    const cx = -w / 2 + .5, ch = alley ? .52 : .58, cw = alley ? .5 : .56, cy = g0 - .02, cz = .56; S.box(cx, cy + ch * .5, .2, .05, .05, .5, 0x50565a, K.metal, 'fbu'); S.box(cx, cy, cz, .2, ch, cw, 0xb9d3f0, K.lamp, 'u');
    for (const e of [1, -1]) { S.push(cx + e * .104, cy, cz, e * PI / 2); const t = b.words[1], two = t.length > 2 ? [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))] : [t]; two.forEach((q, i) => T.write(S, 'b', q, 0, ch / 2 + (two.length > 1 ? (i ? -.115 : .115) : 0), .004, two.length > 1 ? .2 : .235, i % 2 || b.seed > .5 ? 0x2c4a7c : 0x31455f, { max: cw * .84 })); S.pop(); }
    // the room: back wall of shelves, side walls, a strip lamp
    const deep = b.deep || .02, back = -deep - .02, inner = ['fish', 'greens', 'fruit'].includes(b.trade) ? 0x8f8d85 : 0x7d766a, top = g0;
    S.when(OPEN); if (alley) pane(b, w, top, -deep + .02);
    else { S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, top, back], [-w / 2, top, back], [40 + b.seed * 80, b.trade === 'cloth' ? 220 : b.trade === 'fish' || b.trade === 'greens' || b.trade === 'fruit' ? 130 : 60, 50], K.shelves, [[0, 0], [w, 0], [w, top], [0, top]]);
      if (deep > .6) for (const e of [-1, 1]) S.quad([e * w / 2, 0, e > 0 ? 0 : back], [e * w / 2, 0, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? back : 0], [e * w / 2, top, e > 0 ? 0 : back], 0xb9bcb8, K.shutter);
      if (b.trade === 'fish' || b.trade === 'greens') { S.quad([-w / 2, 0, back + .01], [w / 2, 0, back + .01], [w / 2, 1.3, back + .01], [-w / 2, 1.3, back + .01], 0xc9d3d6, K.brick); } }
    S.when(SHUT); for (const e of [-1, 1]) S.quad([e * w / 4 - w / 4 + .04, 0, -.03], [e * w / 4 + w / 4 - .04, 0, -.03], [e * w / 4 + w / 4 - .04, top, -.03], [e * w / 4 - w / 4 + .04, top, -.03], b.seed < .5 ? 0x9da2a0 : 0x8d979c, K.shutter); S.face(0, 0, .0, .07, top, 0x7d8284, K.metal); S.when(0);
  }
  // glass front of an eating house: door frames, writing on the panes
  function pane(b, w, top, z) {
    S.quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, top, z], [-w / 2, top, z], 0x3a332c, K.pane); const n = max(3, round(w / .95)); S.box(0, 0, z + .03, w, .32, .05, 0xb9bcbb, K.metal, 'dblr').box(0, 2.12, z + .03, w, .07, .06, 0xc6c9c8, K.metal, 'dblr');
    for (let i = 0; i <= n; i++) S.box(-w / 2 + i * w / n, 0, z + .03, .055, top, .06, 0xc6c9c8, K.metal, 'dbu');
  }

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
      if (L > 2.4) { logo(0, g[0] + 2.05, .03, min(1, L / 5.2), true); T.write(S, 'b', '순대골목 가는 길', .1, g[0] + .72, .03, .3, 0xd8b04a, { max: L * .7 }); }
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
      S.box(0, 4.05 + up, d / 2 + .05, 2.5, 1.12, .1, 0x2c2f33, K.matte, 'b'); logo(-.13, 4.64 + up, d / 2 + .1, .5); for (const e of [-1, 1]) S.box(e * (w / 2 - 1), 4.2 + up, d / 2 + .03, 1.1, .36, .06, 0x5d452f, K.slats, 'b');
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
  for (const [k, kind, col] of floors) { const n = Math.ceil(LINES[k].length / 2.2), A = 3; for (let i = 0; i < n; i++) { const s0 = LINES[k].length * i / n, s1 = LINES[k].length * (i + 1) / n; if (k !== 'main' && s0 < 0) continue; const wide = (side, s) => { const w = free(k, side, min(LINES[k].length - .01, s)); return w ? min(w - .1, ROOFS[k].half + (w > 6 ? 1.4 : 0)) : ROOFS[k].half; }, mid = (s0 + s1) / 2, a = -wide(-1, mid), b = wide(1, mid), g = (s, o) => { const [x, z] = beside(k, s, 1, o); return [x, ground(x, z) + (k === 'main' ? .03 : .022), z]; }; for (let j = 0; j < A; j++) { const o0 = a + (b - a) * j / A, o1 = a + (b - a) * (j + 1) / A; S.quad(g(s1, o0), g(s0, o0), g(s0, o1), g(s1, o1), col, kind, [[s1 % 30, o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o1], [s1 % 30, o1]]); } } yield; }

  room(S, T, y.d((HOUSE.s0 + HOUSE.s1) / 2)); yield;
  // ---- banners across the main street
  for (const [s, t, c, ink] of [[134, TEXT.banner, 0x33302f, 0xf06a8a], [82, TEXT.banner2, 0xd9dcd6, 0x3a4a66]]) { const [x, z, ux, uz] = LINES.main.at(s), h = y.main(s) + 5.1; seat(x, h, z, atan2(ux, uz)); S.box(0, 0, 0, 6.4, .8, .02, c, K.cloth, 'du'); for (const e of [0, PI]) { S.push(0, .4, 0, e); T.write(S, 'b', t, 0, 0, .014, .38, ink, { max: 5.7 }); S.pop(); } for (const e of [-1, 1]) for (const q of [0, .8]) S.tube([[e * 3.2, q, 0], [e * 4.9, q ? 1.6 : 0, 0]], .008, 3, 0x9a9c9c); }
  return { y };
}
