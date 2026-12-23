// Seongsanpo Port general passenger terminal, Seongsan, Jeju: the boats to Udo.
// The building tiles hold a ten-sided round hall of 950 m2 joined to a bent block
// of 1,840 m2 on the quay, 6 m north of the port road; the plan follows them. The
// opening report gives two floors, 1,265 m2, waiting room, ticket office, offices,
// snack bar and a seafood shop; later work enlarged it. Heights, roofs, materials,
// colours, doors, canopies and quay furniture are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { lavaFace, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2003, [.6, .54, .4]), id = 'ferry-seongsanpo', G = 2.6; // floor level, quay deck at the back
const stone = 0xc9c8c0, lava = 0x62605d, glass = 0x3f5c6c, frame = 0x55606a, slab = 0xd2d2cb, roof = 0x7c7e7b, blue = 0x3f6b88, deepBlue = 0x33536b;

// Wall with real openings: stone panels between them, deep reveals, framed glass.
function wall(f, U0, U1, Y0, Y1, holes = [], { hex = stone, w = 3, h = 1.7, deep = .35 } = {}) {
  const ys = [...new Set([Y0, Y1, ...holes.flatMap(o => [o.y0, o.y1])])].sort((a, c) => a - c);
  for (let j = 1; j < ys.length; j++) {
    const [a, c] = [ys[j - 1], ys[j]], cut = holes.filter(o => o.y0 < c - .01 && o.y1 > a + .01).sort((p, q) => p.u0 - q.u0), n = Math.max(1, Math.round((c - a) / h));
    let u = U0;
    for (const o of [...cut, { u0: U1, u1: U1 }]) {
      if (o.u0 - u > .02) {
        panel(b, f, u, o.u0, a, c, -.03, shade(hex, .5));
        const m = Math.max(1, Math.round((o.u0 - u) / w)), s = (o.u0 - u) / m, r = (c - a) / n;
        for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) panel(b, f, u + i * s + .01, u + (i + 1) * s - .01, a + k * r + .01, a + (k + 1) * r - .01, 0, jitter(b, hex, .045));
      }
      u = Math.max(u, o.u1);
    }
  }
  for (const o of holes) {
    const { u0, u1, y0, y1, cols = 1, rows = 1, lit = .45 } = o, d = -(o.deep ?? deep), q = shade(hex, .8);
    addQuad(b, f(u0, y0, 0), f(u0, y0, d), f(u0, y1, d), f(u0, y1, 0), q); addQuad(b, f(u1, y0, d), f(u1, y0, 0), f(u1, y1, 0), f(u1, y1, d), q);
    addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), shade(hex, .6)); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, 1.1));
    const s = (u1 - u0) / cols, r = (y1 - y0) / rows;
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const on = b.rng() < lit; panel(b, f, u0 + i * s, u0 + (i + 1) * s, y0 + k * r, y0 + (k + 1) * r, d, on ? shade(0x647f88, .72 + b.rng() * .3) : jitter(b, glass, .2), on ? GLOW : 0); }
    for (let i = 0; i <= cols; i++) { const x = Math.min(u1 - .06, Math.max(u0, u0 + i * s - .03)); bar(b, f, x + .004, x + .06, y0 + .004, y1 - .004, d, d + .1, frame); }
    for (let k = 0; k <= rows; k++) { const y = Math.min(y1 - .06, Math.max(y0, y0 + k * r - .03)); bar(b, f, u0 + .004, u1 - .004, y + .004, y + .056, d, d + .08, frame); }
  }
}
const F1 = G + 4.4, F2 = F1 + 3.9, top = F2 + .9;
// Round waiting hall: glazed ground floor behind a ring of posts, curved window band, seamed cone.
const rx = -28.4, rz = 2.3, R = 17.3, K = 30, pt = (r, i) => { const a = Math.PI / 2 + Math.PI / K - i / K * 2 * Math.PI; return [rx + Math.cos(a) * r, rz + Math.sin(a) * r]; };
for (let i = 0; i < K; i++) {
  const { l, f } = runFrame(pt(R, i), pt(R, i + 1)), [mx, mz] = pt(R, i + .5); if (mx > -13 && mz > -4.5) continue; // inside the ticket hall
  const door = i === 0 || i === 1 || i === 14 || i === 15, sea = mz < rz - 6;
  lavaFace(b, f, 0, l, 0, G + (door ? 0 : .7), .02, { course: .42, size: .9, hex: lava });
  wall(f, 0, l, G + (door ? 0 : .7), top, [door ? { u0: .25, u1: l - .25, y0: G + .02, y1: G + 2.8, cols: 2, lit: .9, deep: .4 } : { u0: .25, u1: l - .25, y0: G + .75, y1: F1 - .8, cols: 2, lit: .5, deep: .4 }, { u0: .12, u1: l - .12, y0: F1 + (sea ? .5 : 1), y1: F2 - .55, cols: 2, lit: .45, deep: .3 }], { hex: stone, w: 4, h: 2 });
  for (const [y0, y1, d, c] of [[F1 - .62, F1 - .1, .5, blue], [F2 - .1, F2 + .3, .16, blue], [top - .02, top + .26, .75, slab]]) bar(b, f, -.05, l + .05, y0, y1, d > .6 ? -.4 : 0, d, c);
  const [ax, az] = pt(R + .32, i); addPolyFrustum(b, { cx: ax, cz: az, y0: G, y1: F1 - .6, r0: .16, r1: .16, sides: 6, hex: 0xb9bab4 });
}
{ const y0 = top + .1, y1 = top + 3.7, r0 = R + .2, r1 = 4.6, hex = 0x55788c, N = 30, at = (r, i, y) => { const [x, z] = pt(r, i); return [x, y, z]; };
  for (let i = 0; i < N; i++) { for (let j = 0; j < 2; j++) { const e = k => [r0 + (r1 - r0) * k / 2, y0 + (y1 - y0) * (k / 2) ** 1.18], [q, u] = e(j), [s, v] = e(j + 1); addQuad(b, at(q, i, u), at(q, i + 1, u), at(s, i + 1, v), at(s, i, v), jitter(b, hex, .05)); const w = .035; addQuad(b, at(q, i - w, u + .07), at(q, i + w, u + .07), at(s, i + w * 2.2, v + .07), at(s, i - w * 2.2, v + .07), shade(hex, .7)); } }
  for (let i = 0; i < 15; i++) { const { l, f } = runFrame(pt(4.3, i * 2), pt(4.3, i * 2 + 2)); panel(b, f, 0, l, y1 - .1, y1 + 1.5, 0, jitter(b, glass, .12), GLOW); bar(b, f, -.04, .05, y1 - .1, y1 + 1.5, 0, .1, slab); bar(b, f, -.05, l + .05, y1 + 1.4, y1 + 1.7, -.3, .45, slab);
    const [ax, az] = pt(4.8, i * 2), [cx, cz] = pt(4.8, i * 2 + 2); addQuad(b, [ax, y1 + 1.7, az], [cx, y1 + 1.7, cz], [rx, y1 + 2.9, rz], [rx, y1 + 2.9, rz], jitter(b, hex, .05)); }
  addStrut(b, [rx, y1 + 2.8, rz], [rx, y1 + 5.6, rz], .06, 0xb9bab4); }
// Ticket hall between the two larger volumes.
const M = [[-13.4, 16.6], [19.2, 15.6], [19.2, -4.8], [-13.4, -5.8]], bays = 7;
for (const i of [0, 2]) { const { l, f } = runFrame(M[i], M[(i + 1) % 4]), s = l / bays, H = [];
  for (let k = 0; k < bays; k++) { const door = i ? k % 3 === 1 : k === 2 || k === 4; H.push({ u0: k * s + .35, u1: (k + 1) * s - .35, y0: door ? G + .02 : G + .8, y1: F1 - .9, cols: 3, lit: door ? .9 : .5, deep: .45 }, { u0: k * s + .35, u1: (k + 1) * s - .35, y0: F1 + 1, y1: F2 - .7, cols: 3, lit: .4 });
    panel(b, f, k * s - .02, k * s + .02, G, F1, .01, shade(stone, .7)); }
  lavaFace(b, f, 0, l, 0, G + .02, .01, { course: .6, size: 1.2, hex: lava }); wall(f, 0, l, G, top + .2, H, { hex: stone, w: 4.7, h: 2 });
  bar(b, f, 0, l, F2 - .1, F2 + .3, 0, .12, blue); bar(b, f, 0, l, top + .2, top + .42, -.45, .2, slab); addQuad(b, f(l, F2 + .3, -.4), f(0, F2 + .3, -.4), f(0, top + .2, -.4), f(l, top + .2, -.4), shade(stone, .75));
  // Continuous canopy over the doors.
  bar(b, f, 3.2, l - .3, F1 - .72, F1 - .3, 0, i ? 4.2 : 3.1, slab); for (let k = 0; k < bays; k++) { const u = (k + .5) * s; if (u > 4) panel(b, (x, y, d) => f(u + x, F1 - .74 - d, 1.7 + y), .5, -.5, -.18, .18, 0, 0xddd2ae, GLOW); }
  if (i) for (let k = 1; k <= bays; k++) { const p = f(k * s - 1.2, 0, 3.9); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: F1 - .7, r0: .13, r1: .13, sides: 8, hex: 0x8a969c }); }
  else for (const [k, t] of [[2, '매표소'], [4, '대합실']]) signText(b, f, t, (k + .5) * s, F1 - .7, .62, { d: 3.16, hex: 0xe9ebe6, w: .095 }), bar(b, f, (k + .5) * s - 1.35, (k + .5) * s + 1.35, F1 - .84, F1 + .06, 3.05, 3.14, deepBlue);
}
{ const { l, f } = runFrame(M[3], M[0]); wall(f, 0, l, 0, top + .4, [{ u0: 18.4, u1: 21.4, y0: F1 + 1, y1: F2 - .7, cols: 2 }], { hex: stone, w: 4, h: 2.2 }); }
addQuad(b, [-13.4, F2 + .32, 16.4], [19.2, F2 + .32, 15.4], [19.2, F2 + .32, -4.6], [-13.4, F2 + .32, -5.6], roof);
{ const { l, f } = runFrame([-10.8, 16.5], [18.6, 15.6]); bar(b, f, 4, 25.6, top + .42, top + .55, -.1, .1, frame); for (let u = 4.4; u < 25.6; u += 2.6) addStrut(b, f(u, top + .5, -.05), f(u, F2 + .4, -1.5), .05, frame); signText(b, f, '성산포항종합여객터미널', 14.8, top + .55, 1.5, { d: .06, hex: 0x2f5471, w: .14, gap: .2 }); }
for (const [x, z, w, d, h] of [[-4, 6, 5, 3, 1.4], [6, 7, 3.4, 2.6, 1.2], [13, 2, 5.4, 3, 1.5]]) { addBox(b, x - w / 2, x + w / 2, F2 + .3, F2 + .3 + h, z - d / 2, z + d / 2, 0x9a9f9f); for (const k of BOTH) addPolyFrustum(b, { cx: x + k * w * .24, cz: z, y0: F2 + .3 + h, y1: F2 + .48 + h, r0: .7, r1: .7, sides: 8, hex: 0x5f6466 }); }
// East hall under one long wave roof, glazed to the road and to the quay.
const x0 = 19, x1 = 46.4, z1 = 19, z0 = -24.5, wave = t => F2 + .5 + 4.1 * Math.sin(Math.PI * (.08 + .66 * t)) ** 1.25 - .6 * t, N = 16;
const X = t => x0 - .9 + (x1 - x0 + 1.9) * t;
for (let i = 0; i < N; i++) { const s = i / N, t = (i + 1) / N, [a, c] = [X(s), X(t)], [p, q] = [wave(s), wave(t)], Z1 = 20.4, Z0 = -25.6;
  for (const [zA, zB] of [[Z1, 5], [5, -10], [-10, Z0]]) addQuad(b, [a, p, zA], [c, q, zA], [c, q, zB], [a, p, zB], jitter(b, 0x55788c, .05));
  addQuad(b, [a, p + .08, Z1], [a + .12, p + .08, Z1], [a + .12, p + .08, Z0], [a, p + .08, Z0], 0x3d5868);
  addQuad(b, [a, p - .5, Z1], [c, q - .5, Z1], [c, q, Z1], [a, p, Z1], slab); addQuad(b, [c, q - .5, Z0], [a, p - .5, Z0], [a, p, Z0], [c, q, Z0], slab);
  addQuad(b, [a, p - .5, 18], [c, q - .5, 18], [c, q - .5, Z1], [a, p - .5, Z1], 0x92806a); addQuad(b, [a, p - .5, Z0], [c, q - .5, Z0], [c, q - .5, -22], [a, p - .5, -22], 0x92806a); }
for (const t of [0, 1]) { const x = X(t), y = wave(t), q = [[x, y - .5, 20.4], [x, y - .5, -25.6], [x, y, -25.6], [x, y, 20.4]]; addQuad(b, ...(t ? q : q.reverse()), slab); }
for (const s of [1, -1]) { const z = s > 0 ? z1 : z0, f = s > 0 ? (u, y, d = 0) => [x0 + u, y, z + d] : (u, y, d = 0) => [x1 - u, y, z - d], L = x1 - x0, n = 14, w = L / n, hi = u => { const x = s > 0 ? x0 + u : x1 - u; return wave((x - x0 + .9) / (x1 - x0 + 1.9)) - .5; };
  lavaFace(b, f, 0, L, 0, G + .02, .1, { course: .6, size: 1.2, hex: lava });
  for (let i = 0; i < n; i++) { const u = i * w, v = u + w, solid = i === 0 || i === n - 1, door = i > 4 && i < 9;
    if (solid) { addQuad(b, f(u, G, .1), f(v, G, .1), f(v, hi(v), .1), f(u, hi(u), .1), stone); continue; }
    const lit = k => b.rng() < k, pane = (y0, y1, y2) => { const on = lit(.45); addQuad(b, f(u, y0, 0), f(v, y0, 0), f(v, y2, 0), f(u, y1, 0), on ? shade(0x647f88, .72 + b.rng() * .3) : jitter(b, glass, .2), on ? GLOW : 0); };
    pane(G, G + 2.9, G + 2.9); pane(G + 2.9, F1 - .35, F1 - .35); pane(F1 + .25, hi(u), hi(v)); bar(b, f, u, v, F1 - .35, F1 + .25, 0, .14, 0xb5b9b7);
    bar(b, f, u - .05, u + .05, G + .01, Math.min(hi(u), hi(v)), 0, .16, 0xc3c7c5); bar(b, f, u + .01, v - .01, G + 2.85, G + 2.97, 0, .12, frame); if (hi(u) > F2 - .5) bar(b, f, u + .01, v - .01, F2 - .7, F2 - .6, 0, .12, frame);
    if (!door) bar(b, f, u, v, G, G + .5, 0, .1, stone); else for (const k of BOTH) bar(b, f, u + w / 2 + k * .12 - .02, u + w / 2 + k * .12 + .02, G + .9, G + 1.8, .02, .1, 0xb4b9b8); }
  if (s > 0) { bar(b, f, 4.6 * w, 9.4 * w, G + 3, G + 3.4, 0, 1.5, slab); signText(b, f, '우도 성산포 여객선', 7 * w, G + 3.44, .8, { d: 1.4, hex: 0xe9ebe6, w: .14 }); }
  else bar(b, f, 1.2 * w, 12.8 * w, G + 3, G + 3.36, 0, 2.6, slab); }
for (const [x, s] of [[x1, 1], [x0, -1]]) { const Z = s > 0 ? [z1, z0] : [z0, z1], { l, f } = runFrame([x, Z[0]], [x, Z[1]]), h = wave(s > 0 ? .966 : .032) - .45, m = 7, H = [];
  for (let k = 0; k < m; k++) if (s > 0 || k < 2) H.push({ u0: l * k / m + .8, u1: l * (k + 1) / m - .8, y0: G + 1, y1: F1 - .8, cols: 3, lit: .35 }, { u0: l * k / m + .8, u1: l * (k + 1) / m - .8, y0: F1 + .9, y1: F2 - .9, cols: 3, lit: .35 });
  lavaFace(b, f, 0, l, 0, G + .5, .01, { course: .6, size: 1.4, hex: lava }); wall(f, 0, l, G + .5, h, H, { hex: stone, w: 5, h: 2.2 }); if (s > 0) bar(b, f, 0, l, F1 - .3, F1 + .05, 0, .1, blue); }
// Pavement on the road side, quay deck, rails, bollards and boarding gates.
addBox(b, -12, 47, 0, G - .03, 15, 20.9, 0x807d76); paving(b, -12, 47, 16, 20.9, G, { size: 1.6, hex: 0x99958c, bed: false });
addBox(b, -44, 47, 0, G - .28, -30.5, -4, 0x807d76); for (let i = 0; i < 26; i++) for (let k = 0; k < 7; k++) { const x = -44 + i * 3.5, z = -30.5 + k * 3.7; addQuad(b, [x + .02, G - .25, z + 3.68], [x + 3.48, G - .25, z + 3.68], [x + 3.48, G - .25, z + .02], [x + .02, G - .25, z + .02], jitter(b, 0x8f8c84, .05)); }
for (let i = 0; i < 6; i++) handrail(b, [[-42 + i * 15, G - .25, -30.1], [-31 + i * 15, G - .25, -30.1]], { h: 1.05, step: 2.2, rails: 3, hex: 0xb4b9b8 });
for (let i = 0; i < 6; i++) { const x = -29 + i * 15; if (x > 47) break; addPolyFrustum(b, { cx: x, cz: -29.4, y0: G - .25, y1: G + .2, r0: .2, r1: .16, sides: 8, hex: 0x3b4146 }); addPolyFrustum(b, { cx: x, cz: -29.4, y0: G + .2, y1: G + .33, r0: .29, r1: .25, sides: 8, hex: 0x3b4146 }); }
// Covered way from the ticket hall to the two berths.
for (const [x, t] of [[-6, '1번 승선장'], [9, '2번 승선장']]) { const n = t[0]; addBox(b, x - 1.7, x + 1.7, G + 2.75, G + 2.95, -27, -9.6, 0x55788c); for (let z = -26.4; z < -9; z += 4.1) for (const k of BOTH) addBox(b, x + k * 1.5 - .06, x + k * 1.5 + .06, G - .25, G + 2.75, z - .06, z + .06, 0xb4b9b8);
  const f = (u, y, d) => [x - u, y, -27 - d]; bar(b, f, -1.7, 1.7, G + 2.35, G + 3.1, 0, .1, deepBlue); signText(b, f, '승선장', 0, G + 2.45, .52, { d: .11, hex: 0xe9ebe6, w: .13 }); for (const k of BOTH) handrail(b, [[x + k * 1.5, G - .25, -26.4], [x + k * 1.5, G - .25, -10]], { h: .95, step: 4.1, rails: 2, hex: 0xb4b9b8 }); }
for (const x of [-9, -1.5, 3.4, 15.8]) { addBox(b, x - .9, x + .9, G + .4, G + .48, 16.9, 17.35, 0x86654a); for (const k of BOTH) addBox(b, x + k * .65 - .06, x + k * .65 + .06, G, G + .4, 16.95, 17.3, 0x5b5b59); }
for (const x of [-11, 18.4, 46.2]) { addStrut(b, [x, G - .1, 20.5], [x, G + 5, 20.5], .07, 0x6a7378); addBox(b, x - .4, x + .4, G + 4.95, G + 5.08, 20.2, 20.8, 0xe0d6b4, GLOW); }
await finishModel(b, id, { quantum: .002, fine: 1 });
