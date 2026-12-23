// Dodong ferry terminal, Ulleungdo. Published: three storeys, 1,496.24 m2 of floor
// (https://pohang.mof.go.kr/ko/page.do?menuIdx=2743). Wedge plan, bearing and the 16 m top: OpenStreetMap footprint
// (ODbL); its coast path crosses the building, so the roof is reached from the quay and from the cliff walk.
// Estimated: storey split, glass and timber fronts, stair, roof deck, top floor, lift tower, canopy, colours, lettering.
import { createLeveled, slab, walls, edge, addBox, addPolyFrustum, addStrut, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { rail, band, word, lampBox } from './common.mjs';

const W = 0xd6d4ce, SH = 0xb4b5b0, CON = 0xa5a29a, G = 0x4a6370, G2 = 0x3b525e, F = 0xc3c7c6, WOOD = 0x99785a, WOOD2 = 0x7d614a, DECK = 0xa1866b, ST = 0x7f8a8e, LIT = 0x8f8a78;
const A = [-16.4, -11.2], B = [-3.5, -17.2], C = [5.4, -11.3], D = [21.9, -5.2], E = [8.6, 26.9], P = [-16.3, -.8];
const lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
// The stair strip on the cliff side is 3.6 m wide.
const D2 = lerp(D, C, 3.7 / 17.6), E2 = lerp(E, P, 3.9 / 37.2);
export const BODY = [A, B, C, D2, E2, P], TOP3 = [[-10.8, -7.6], [-2, -10.9], [10.2, -5], [4.2, 9.2]], LIFT = [[-14.4, -10.4], [-10.6, -12.2], [-8.6, -7.9], [-12.4, -6.1]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .68 }, emissive: [1, .86, .62], seed: 6 }), { b, d } = L;
  const H1 = 4.3, H2 = 8.3, H3 = 12.1;
  // Quay apron under the building only.
  const apron = [[-17.8, -12.4], [-3.3, -18.6], [22.9, -5.9], [9.2, 28.6], [-17.6, -.2]];
  walls(apron, e => e.quad(b, 0, e.len, -6, .14, 0, CON)); slab(b, apron, .14, 0xb0ada4);
  // Ground floor: glass set back 1.1 m behind round columns on the quay front, solid ends.
  walls(BODY, (e, i) => {
    const quay = i === 4, prow = i === 3, town = i === 5;
    if (quay || town) {
      const n = quay ? 8 : 3, w = e.len / n, o = -1.1;
      e.quad(b, 0, e.len, .14, .5, o, CON); e.quad(b, 0, e.len, .5, H1 - .5, o + .01, G, GLASS);
      e.quad(b, 0, e.len, H1 - .5, H1, o, SH);
      b.pushQuad(0, e.p(0, H1 - .02, o), e.p(0, H1 - .02, 0), e.p(e.len, H1 - .02, 0), e.p(e.len, H1 - .02, o), 0xc8c5bd, [0, -1, 0]);
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .35, Math.max(.35, k * w)), p = e.p(s, 0, -.35); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: .14, y1: H1, r0: .24, r1: .24, sides: 8, hex: W, capTop: false }); }
      const m = Math.round(e.len / 1.5); for (let k = 0; k <= m; k++) { const s = e.len * k / m; e.quad(k % 3 ? d : b, Math.max(0, s - .035), Math.min(e.len, s + .035), .5, H1 - .5, o + .05, F); }
      e.quad(d, 0, e.len, 2.6, 2.68, o + .055, F);
      // Doors with lit lobbies behind, and downlights in the soffit.
      for (const s of quay ? [w * 1.5, w * 4.5] : [w * 1.5]) { e.quad(b, s - 1.4, s + 1.4, .14, 2.6, o + .06, LIT, GLOW); for (const q of [-1.4, -.7, 0, .7, 1.4]) e.quad(b, s + q - .05, s + q + .05, .14, 2.65, o + .08, 0x5c676b); e.quad(b, s - 1.45, s + 1.45, 2.6, 2.75, o + .08, 0x5c676b); }
      for (let k = 0; k < n; k++) { const p = e.p((k + .5) * w, H1 - .05, -.5); b.pushQuad(GLOW, [p[0] - .16, p[1], p[2] - .16], [p[0] - .16, p[1], p[2] + .16], [p[0] + .16, p[1], p[2] + .16], [p[0] + .16, p[1], p[2] - .16], 0xd8d2c0, [0, -1, 0]); }
    } else {
      e.quad(b, 0, e.len, .14, H1, 0, prow ? 0x9c9a93 : W);
      if (!prow) { const n = Math.max(1, Math.round(e.len / 4)); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.quad(b, s - 1.1, s + 1.1, 1.3, 3.4, .03, F); e.quad(b, s - 1.02, s + 1.02, 1.38, 3.32, .05, G2, GLASS); e.quad(d, s - .03, s + .03, 1.38, 3.32, .07, F); } }
    }
  });
  // Upper floor: white frame round a long window with timber fins on the quay side.
  walls(BODY, (e, i) => {
    if (i === 3) { e.quad(b, 0, e.len, H1, H2, 0, W); return; }
    const big = i === 4;
    e.quad(b, 0, e.len, H1, H1 + .75, 0, W); e.quad(b, 0, e.len, H2 - .75, H2, 0, W);
    e.quad(b, 0, .8, H1 + .75, H2 - .75, 0, W); e.quad(b, e.len - .8, e.len, H1 + .75, H2 - .75, 0, W);
    e.quad(b, .8, e.len - .8, H1 + .75, H2 - .75, -.3, G, GLASS);
    b.pushQuad(0, e.p(.8, H1 + .75, -.3), e.p(.8, H1 + .75, 0), e.p(e.len - .8, H1 + .75, 0), e.p(e.len - .8, H1 + .75, -.3), SH, [0, 1, 0]);
    b.pushQuad(0, e.p(.8, H2 - .75, -.3), e.p(.8, H2 - .75, 0), e.p(e.len - .8, H2 - .75, 0), e.p(e.len - .8, H2 - .75, -.3), SH, [0, -1, 0]);
    // A few bays of the waiting hall stay lit.
    if (big) for (const s of [12, 16, 24, 28]) e.quad(b, s, s + 2.8, H1 + 1, H2 - 1, -.27, 0x5d6d70, GLOW);
    if (i === 5) e.quad(b, 2, 5, H1 + 1, H2 - 1, -.27, 0x5d6d70, GLOW);
    const n = Math.round((e.len - 1.6) / (big ? .62 : 1.4));
    for (let k = 1; k < n; k++) {
      const s = .8 + (e.len - 1.6) * k / n;
      if (big && s > 11 && s < 33) { for (const q of [-.05, .05]) b.pushQuad(0, e.p(s + q, H1 + .75, -.02), e.p(s + q, H2 - .75, -.02), e.p(s + q, H2 - .75, -.28), e.p(s + q, H1 + .75, -.28), k % 2 ? WOOD : WOOD2, [e.dx * Math.sign(q), 0, e.dz * Math.sign(q)]); e.quad(b, s - .05, s + .05, H1 + .75, H2 - .75, -.02, WOOD); }
      else if (!big || k % 2 === 0) e.quad(d, s - .035, s + .035, H1 + .75, H2 - .75, -.25, F);
    }
  });
  band(b, BODY, H1 - .12, H1 + .1, SH, .04);
  // Roof deck with parapet cap, boards and rail; open where the stair arrives.
  slab(b, BODY, H2, DECK, { holes: [TOP3, LIFT] });
  walls(BODY, (e, i) => { if (i !== 3) e.bar(b, 0, e.len, H2 - .1, H2 + .3, -.25, .1, W); });
  for (let z = -15; z < 24; z += 1.1) { const hit = []; BODY.forEach((p, i) => { const q = BODY[(i + 1) % BODY.length]; if ((p[1] - z) * (q[1] - z) < 0) hit.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); }); hit.sort((a, c) => a - c); if (hit.length === 2 && z > 9.4) d.pushQuad(0, [hit[0] + .3, H2 + .012, z], [hit[1] - .1, H2 + .012, z], [hit[1] - .1, H2 + .012, z + .05], [hit[0] + .3, H2 + .012, z + .05], WOOD2, [0, 1, 0]); }
  const in3 = lerp(D2, E2, .12), y3 = p => [p[0], H2 + .3, p[1]];
  rail(L, [lerp(E2, P, .01), lerp(P, E2, .01), A, B, C, lerp(D2, C, .05)].map(y3), { h: .9, gap: 2, hex: ST });
  // Planters and benches on the deck.
  { const e = edge(E2, P, 1); for (const s of [5, 11, 17]) { const c = [1.6, 2.7].map(o => [e.p(s, 0, -o), e.p(s + 3.6, 0, -o)]), r = [c[0][0], c[0][1], c[1][1], c[1][0]].map(p => [p[0], p[2]]); walls(r, q => q.quad(b, 0, q.len, H2, H2 + .5, 0, 0x8d8880)); slab(b, r, H2 + .42, 0x5f7a48); } }
  // Top floor: glass room under a thin white roof that oversails.
  walls(TOP3, e => {
    e.quad(b, 0, e.len, H2, H2 + .45, 0, SH); e.quad(b, 0, e.len, H2 + .45, H3 - .5, 0, G, GLASS); e.quad(b, 0, e.len, H3 - .5, H3, 0, W);
    const n = Math.round(e.len / 1.6); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .06, Math.max(.06, e.len * k / n)); e.quad(b, s - .05, s + .05, H2 + .45, H3 - .5, .04, F); }
    for (let k = 0; k + 1 < n; k += 2) e.quad(b, e.len * k / n + .1, e.len * (k + 1) / n - .1, H2 + .6, H3 - .7, .02, 0x62726f, GLOW);
    e.quad(d, 0, e.len, H2 + 1.5, H2 + 1.56, .045, F);
  });
  const c3 = [0, 1].map(k => TOP3.reduce((s, p) => s + p[k], 0) / 4), roof = TOP3.map(([x, z], i) => [c3[0] + (x - c3[0]) * (i === 3 ? 1.38 : 1.2), c3[1] + (z - c3[1]) * (i === 3 ? 1.38 : 1.2)]), lift = [0, .1, .5, 1.05];
  const top = roof.map((p, i) => [p[0], H3 + .3 + lift[i], p[1]]), under = roof.map((p, i) => [p[0], H3 + lift[i], p[1]]);
  b.pushQuad(0, ...top, W, [0, 1, 0]); b.pushQuad(0, ...under, 0xc3bfb6, [0, -1, 0]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, under[i], top[i], top[j], under[j], 0xe0ded8); }
  // Lift and stair tower with a sign panel toward the town.
  walls(LIFT, (e, i) => {
    e.quad(b, 0, e.len, H2, 15.4, 0, i % 2 ? WOOD : W); e.bar(b, 0, e.len, 15.3, 15.7, -.2, .12, W);
    if (i % 2) for (let s = .3; s < e.len; s += .3) e.quad(d, s - .02, s + .02, H2, 15.3, .015, WOOD2);
    else { e.quad(b, 1.2, e.len - 1.2, H2 + .3, 14.6, .03, G, GLASS); for (let y = H2 + 1.6; y < 14.5; y += 1.3) e.quad(d, 1.2, e.len - 1.2, y, y + .07, .05, F); }
  });
  slab(b, LIFT, 15.5, SH); addStrut(b, [-11.6, 15.5, -9.3], [-11.6, 16.6, -9.3], .04, ST);
  // Lettering on the quay front.
  { const e = edge(P, E2, -1); word(b, e, '도동항', e.len - 9.6, H1 + .95, 2.1, 0xe6e4dc, { o: .02 }); }
  // Stair from the south tip up to the deck and the cliff walk: three flights with landings.
  const run = edge(E, D, 1), SW = 3.5, len = run.len, inn = (s, y) => run.p(s, y, -SW), out = (s, y) => run.p(s, y, 0);
  const steps = [[1, 9.5], [12, 20.5], [23, 31]], R = (H2 - .14) / 3; let y = .14, prev = 0;
  const tread = (s0, s1, y0, y1, k) => { k.pushQuad(0, inn(s0, y1), out(s0, y1), out(s1, y1), inn(s1, y1), 0xb7b4ab, [0, 1, 0]); if (y1 > y0) k.pushQuad(0, inn(s0, y0), out(s0, y0), out(s0, y1), inn(s0, y1), 0x8f8c84, [-run.dx, 0, -run.dz]); };
  const side = (s0, s1, y0, y1) => { b.pushQuad(0, out(s0, 0), out(s0, y0), out(s1, y1), out(s1, 0), W, out(0, 0).map((v, k) => v - inn(0, 0)[k])); };
  const line = [];
  for (const [s0, s1] of steps) {
    if (s0 > prev) { tread(prev, s0, y, y, b); if (y > 1) side(prev, s0, y, y); }
    line.push([s0, y]); const n = 9; for (let k = 0; k < n; k++) tread(s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n, y + R * k / n, y + R * (k + 1) / n, b);
    side(s0, s1, y + .1, y + R + .1); y += R; prev = s1; line.push([s1, y]);
  }
  tread(prev, len, y, y, b); side(prev, len, y, y); line.push([len, y]);
  b.pushQuad(0, inn(len, 0), inn(len, H2), out(len, H2), out(len, 0), W, [run.dx, 0, run.dz]);
  rail(L, line.map(([s, v]) => run.p(s, v + .1, -.12)), { h: 1.05, gap: 1.9, hex: ST });
  // Footbridge stub to the cliff path at the north-east corner.
  { const e = edge(D, [30.5, -10.6], 1); e.bar(b, -.6, e.len, H2 - .35, H2 - .02, -2, .2, SH); const p = [e.p(0, H2, .1), e.p(e.len, H2, .1)], q = [e.p(.8, H2, -1.9), e.p(e.len, H2, -1.9)]; rail(L, p, { gap: 1.6, hex: ST }); rail(L, q, { gap: 1.6, hex: ST }); }
  // Covered walk toward the town.
  const all = [...b.buckets], from = all.map(k => k.pos.length);
  const cano = [[-39.7, -25.8], [-36.3, -28.2], [-26, -19.1], [-16.2, -16.6], [-16.4, -11.6], [-35.4, -20.8]];
  slab(b, cano, 3.95, W); slab(b, cano, 3.6, 0xc6c3bb, { down: true }); walls(cano, e => e.quad(b, 0, e.len, 3.6, 3.95, 0, 0xe0ded8));
  for (const [x, z] of [[-37, -25.6], [-31.4, -20.9], [-28.6, -22.4], [-24.6, -17.3], [-18.2, -14]]) { addPolyFrustum(b, { cx: x, cz: z, y0: -1.5, y1: 3.62, r0: .13, r1: .13, sides: 6, hex: ST, capTop: false }); }
  for (const [x, z] of [[-34.6, -23.6], [-29, -20.8], [-22, -16.2]]) lampBox(b, x, 3.57, z, .16, 0xd8d2c0);
  // It climbs with the road toward the town.
  all.forEach((k, n) => { for (let i = from[n]; i < k.pos.length; i += 3) k.pos[i + 1] += Math.max(0, -26 - k.pos[i]) * .2; });
  return L;
}
