// Pohang ferry terminal, 44 Haean-ro, Hanggu-dong: two floors, 2,916 m2
// (https://pohang.mof.go.kr/ko/page.do?menuIdx=2743), boats to Ulleungdo and Dokdo.
// Plan: OpenStreetMap outline of 1,642 m2 at that address, bent street front, entrance block on
// the street and a low wing at the west end. Estimated: heights, the roof rising to both ends,
// glazing, upper walkway, boarding canopy on the quay, letters and colours.
// Local frame: u along the building (east-south-east), v toward the quay.
import { GLASS, GLOW, createLeveled, place, at, edge, surface, tube, addBox, slab, ringWall, grow, letters, quadUp, quadDown, lerp, ribbon, parapet, ringLatLon } from './shared.mjs';

const WHITE = 0xd6d5d1, PANEL = 0xc6c8c6, METAL = 0x9fb0ba, SEAM = 0x84969f, BASE = 0x99958d, PANE = 0x47677a, LIT = 0x3e5a69, DARK = 0x454d52, BLUE = 0x3f6f9e, STEEL = 0x9ba4a8;
export const FRAME = { ry: -.2382 };
const F = .45, W = -33.3, E = 37.8, S = 11.2, M = [-6.9, 3.4], PORCH = -15.8;
const north = u => u < M[0] ? lerp(-13.4, -7.9, (u - W) / (M[0] - W)) : u > M[1] ? lerp(-7.2, -13.2, (u - M[1]) / (E - M[1])) : -7.6;
const roof = u => F + 8.6 + 4 * ((u - 1.5) / 36) ** 2;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .58, metal: .12 }, emissive: [1, .89, .68], seed: 5 }), { b, d } = L;
  place(L, FRAME, () => {
    const body = [[W, north(W)], [M[0], -7.9], [M[1], -7.2], [E, north(E)], [E, S], [W, S]];
    ringWall(b, grow(body, .3), -4, F, BASE); slab(b, grow(body, .3), F, BASE);
    // Glazed run on a facing edge. The head follows the roof.
    const run = (p, q, n, { solid = () => 0, lit = () => 0, mid = true } = {}) => {
      const e = edge(p, q, 1), w = e.len / n, sg = (() => { const m = e.p(e.len / 2, 0, 1), c = e.p(e.len / 2, 0, 0); return (m[0] - c[0]) * (c[0] - 2) + (m[2] - c[2]) * (c[2] + 1) > 0 ? 1 : -1; })();
      const P = (s, y, o = 0) => e.p(s, y, o * sg), top = s => roof(P(s, 0)[0]), nn = P(0, 0, 1).map((v, k) => v - P(0, 0, 0)[k]);
      const Q = (k, s0, s1, y0, y1, o, hex, bk = 0) => { const Y = (y, s) => y == null ? top(s) : y; k.pushQuad(bk, P(s0, Y(y0, s0), o), P(s0, Y(y1, s0), o), P(s1, Y(y1, s1), o), P(s1, Y(y0, s1), o), hex, nn); };
      for (let i = 0; i < n; i++) {
        const s = i * w, r = s + w;
        if (solid(i)) { Q(b, s, r, F, null, 0, WHITE); for (const y of [2.6, 5.2, 7.8]) Q(d, s, r, F + y, F + y + .05, .02, 0xa9aaa6); Q(d, s + w / 2 - .025, s + w / 2 + .025, F, null, .02, 0xa9aaa6);
          if (solid(i) > 1) { for (const y of [1.2, 5.6]) { Q(b, s + w * .3, s + w * .7, F + y, F + y + 1.6, .03, PANE, GLASS); Q(d, s + w * .28, s + w * .72, F + y - .1, F + y, .1, STEEL); Q(d, s + w * .5 - .03, s + w * .5 + .03, F + y, F + y + 1.6, .06, WHITE); } } continue; }
        const g = lit(i) ? [LIT, GLOW] : [PANE, GLASS];
        Q(b, s, r, F, F + .5, 0, BASE); Q(b, s, r, F + .5, F + 3.7, -.12, ...g); Q(b, s, r, F + 3.7, F + 4.7, .05, PANEL); Q(b, s, r, F + 4.7, null, -.12, ...(lit(i + 3) ? [LIT, GLOW] : [PANE, GLASS]));
        for (const t of [1 / 3, 2 / 3]) Q(d, r - w * t - .035, r - w * t + .035, F + .5, null, .08, WHITE); for (const y of [2.6, 7.2]) Q(d, s, r, F + y, F + y + .06, .08, WHITE);
      }
      for (let i = 0; i <= n; i++) { const s = i * w; Q(b, s - .16, s + .16, F, null, .28, WHITE); for (const o of [-.16, .16]) b.pushQuad(0, P(s + o, F, -.1), P(s + o, top(s), -.1), P(s + o, top(s), .28), P(s + o, F, .28), PANEL); }
      return { P, Q, w, n, top };
    };
    run([W, north(W)], [M[0], -7.9], 6, { solid: i => i === 0 ? 2 : 0, lit: i => i % 3 === 1 });
    run([M[1], -7.2], [E, north(E)], 8, { solid: i => i === 7 ? 2 : 0, lit: i => i % 4 === 2 });
    run([E, S], [W, S], 16, { solid: i => i === 0 || i === 15 ? 2 : 0, lit: i => i % 4 === 2 });
    run([E, north(E)], [E, S], 5, { solid: i => i === 0 || i === 4 ? 1 : 2 }); run([W, S], [W, north(W)], 5, { solid: i => i === 0 || i === 4 ? 1 : 2 });

    // Roof: one sheet that lifts at both ends, wide eaves, white edge.
    const N = 18, uu = i => lerp(W - 2.2, E + 2.2, i / N), nv = u => north(Math.max(W, Math.min(E, u))) - 1.9, sv = S + 2.2;
    const P = (u, k, o) => [u, roof(u) + o, k ? sv : nv(u)];
    for (let i = 0; i < N; i++) { const a = uu(i), c = uu(i + 1);
      b.pushQuad(0, P(a, 0, .6), P(a, 1, .6), P(c, 1, .6), P(c, 0, .6), METAL, [0, 1, 0]); b.pushQuad(0, P(a, 0, 0), P(c, 0, 0), P(c, 1, 0), P(a, 1, 0), 0xc4c5c1, [0, -1, 0]);
      for (const k of [0, 1]) b.pushQuad(0, P(a, k, 0), P(a, k, .6), P(c, k, .6), P(c, k, 0), WHITE, [0, 0, k ? 1 : -1]); }
    for (const [u, s] of [[W - 2.2, -1], [E + 2.2, 1]]) b.pushQuad(0, P(u, 0, 0), P(u, 0, .6), P(u, 1, .6), P(u, 1, 0), WHITE, [s, 0, 0]);
    for (let i = 1; i < 60; i++) { const u = lerp(W - 2.2, E + 2.2, i / 60); d.pushQuad(0, [u - .05, roof(u) + .65, nv(u)], [u - .05, roof(u) + .65, sv], [u + .05, roof(u) + .65, sv], [u + .05, roof(u) + .65, nv(u)], SEAM, [0, 1, 0]); }
    for (const [u, w] of [[-20, 3.4], [21, 4.2]]) { addBox(b, u - w, u + w, roof(u), roof(u) + 2.3, -1.5, 3.5, 0xb6bab9); for (let k = 0; k < 4; k++) addBox(d, u - w + .4, u + w - .4, roof(u) + 1 + k * .3, roof(u) + 1.14 + k * .3, -1.56, 3.56, 0x7f888c); }

    // Entrance block on the street: tall glass box in a white frame, doors, canopy and name.
    const H = F + 12.2, [a, c] = M; ringWall(b, [[a, PORCH], [c, PORCH], [c, -7], [a, -7]], -4, F, BASE);
    addBox(b, a, a + 1.1, F, H, PORCH, -7, WHITE); addBox(b, c - 1.1, c, F, H, PORCH, -7, WHITE); addBox(b, a, c, H - 2.9, H, PORCH, -4, WHITE, 0, { bottom: true });
    b.pushQuad(0, [a, F + 8, -4], [a, H, -4], [c, H, -4], [c, F + 8, -4], WHITE, [0, 0, 1]);
    const z = PORCH + .5; b.pushQuad(GLOW, [a + 1.1, F, z], [a + 1.1, F + 3.3, z], [c - 1.1, F + 3.3, z], [c - 1.1, F, z], LIT, [0, 0, -1]); b.pushQuad(GLASS, [a + 1.1, F + 3.3, z], [a + 1.1, H - 2.9, z], [c - 1.1, H - 2.9, z], [c - 1.1, F + 3.3, z], PANE, [0, 0, -1]);
    for (let i = 1; i < 6; i++) { const u = lerp(a + 1.1, c - 1.1, i / 6); addBox(i % 2 ? d : b, u - .05, u + .05, F, H - 2.9, z - .14, z, WHITE); } for (const y of [5.4, 7.4]) addBox(d, a + 1.1, c - 1.1, F + y, F + y + .08, z - .1, z, WHITE);
    for (const u of [-3.1, -.4]) for (const o of [-.07, .07]) addBox(d, u + o - .02, u + o + .02, F + 1, F + 1.8, z - .22, z - .14, DARK);
    addBox(b, a - 2.2, c + 2.2, F + 3.35, F + 3.75, PORCH - 3.4, z, WHITE, 0, { bottom: true }); for (const u of [a - 1.4, c + 1.4]) tube(b, [[u, -1, PORCH - 2.7], [u, F + 3.4, PORCH - 2.7]], .15, STEEL, { sides: 7 });
    for (const u of [-4.3, -1.75, .8]) quadDown(b, u - .5, u + .5, PORCH - 2, PORCH - 1.6, F + 3.33, 0xe8e0cc, GLOW);
    for (let i = 0; i < 3; i++) addBox(b, a - 2.2, c + 2.2, i ? F - .15 * (i + 1) : -1, F - .15 * i, PORCH - 3.6 - .35 * i, i ? PORCH - 3.25 - .35 * i : PORCH, i % 2 ? 0xa39f96 : 0xb0aca2);
    letters(b, '포항여객선터미널', (x, y) => [-1.75 - x, H - 2.35 + y, PORCH - .06], 1.02, BLUE, [0, 0, -1], GLOW, { gap: 1.13 });

    // Low service wing at the west end.
    const low = [[W, -5], [-40.4, -4.9], [W - .1, S]]; ringWall(b, low, -4, F + 4.4, PANEL); parapet(b, low, F + 3.9, .5, .3, WHITE, 0x8f9190);
    const le = edge([-40.4, -4.9], [W, S], 1), lo = le.p(0, 0, 1)[0] < -40.4 ? 1 : -1; for (const s of [3, 7.4, 11.8]) { le.quad(b, s - 1.1, s + 1.1, F + 1.2, F + 2.9, .04 * lo, PANE, GLASS); le.quad(d, s - 1.25, s + 1.25, F + 1.08, F + 1.2, .1 * lo, WHITE); le.quad(d, s - .03, s + .03, F + 1.2, F + 2.9, .08 * lo, WHITE); }

    // Quay side: upper walkway with rail, stair, and a boarding canopy on Y posts.
    const y2 = F + 4.2, vz = S + 2.6; addBox(b, W + 5, E - 5, y2 - .3, y2, S, vz, PANEL, 0, { bottom: true });
    for (let i = 0; i <= 10; i++) { const u = lerp(W + 5.3, E - 5.3, i / 10); addBox(b, u - .12, u + .12, -1, y2 - .3, vz - .4, vz - .16, STEEL); }
    const rl = [[W + 5, S], [W + 5, vz - .05], [E - 5, vz - .05], [E - 5, S]].map(([x, v]) => [x, y2, v]); ribbon(b, rl.map(p => [p[0], y2 + 1.1, p[2]]), .08, STEEL); for (const h of [.25, .5, .8]) ribbon(d, rl.map(p => [p[0], y2 + h, p[2]]), .035, STEEL);
    for (let i = 0; i <= 40; i++) { const u = lerp(W + 5, E - 5, i / 40); d.pushQuad(0, [u - .025, y2, vz - .05], [u - .025, y2 + 1.1, vz - .05], [u + .025, y2 + 1.1, vz - .05], [u + .025, y2, vz - .05], STEEL, [0, 0, 1]); }
    const cv = [S + 3.6, S + 9.2]; for (let i = 0; i <= 7; i++) { const u = -24 + i * 7.6, m = (cv[0] + cv[1]) / 2; tube(b, [[u, -3, m], [u, 2.3, m]], .14, WHITE, { sides: 6 }); for (const s of [-1, 1]) ribbon(b, [[u, 2.2, m], [u, 3.55, m + s * 2.2]], .18, WHITE, { across: [1, 0, 0] }); }
    for (const [v0, v1, h0, h1] of [[cv[0], (cv[0] + cv[1]) / 2, 3.95, 3.45], [(cv[0] + cv[1]) / 2, cv[1], 3.45, 3.95]]) for (const [o, n] of [[.1, 1], [0, -1]]) b.pushQuad(0, [-26, h0 + o, v0], [-26, h1 + o, v1], [31.5, h1 + o, v1], [31.5, h0 + o, v0], n > 0 ? 0x5b7f99 : 0xc4c8c8, [0, n, 0]);
    for (const v of cv) ribbon(b, [[-26, 4, v], [31.5, 4, v]], .22, WHITE); for (let i = 0; i < 7; i++) quadDown(b, -21 + i * 7.6, -19.6 + i * 7.6, S + 5.1, S + 5.3, 3.55, 0xe8e0cc, GLOW);
  });
  return L;
}
const r2 = (u, v) => at(FRAME, [u, v]);
export const SITE = { at: ringLatLon(36.0520, 129.3790, [[-16, 52]])[0], er: 30, dem: 5.7, ring: [[-42, -7], [-35, -15.5], [-10, -10], [-10, -20.5], [6, -20.5], [6, -9], [40.5, -15.6], [40.5, 21], [-35, 21]].map(p => r2(...p)), h: 14.2, r: 46, near: 1400, night: 1,
  coll: [{ pts: [[W, -13.4], [-6.9, -7.9], [3.4, -7.2], [E, -13.2], [E, S], [W, S]].map(p => r2(...p)), h: 9.3 }, { pts: [[-6.9, -15.4], [3.4, -15.4], [3.4, -7], [-6.9, -7]].map(p => r2(...p)), h: 12.6 }, { pts: [[W, -5], [-40.4, -4.9], [W, S]].map(p => r2(...p)), h: 4.8 }],
  notes: 'Two floors, 2,916 m2 and the address from https://pohang.mof.go.kr/ko/page.do?menuIdx=2743, outline from OpenStreetMap (ODbL). Heights, roof curve, glazing, walkway, boarding canopy, letters and colours are estimated.',
  note: '바다 한가운데로 잘못 놓여 있던 포항 여객선터미널이 항구동 부두의 실제 자리로 옮겨지고, 꺾인 유리 정면과 양 끝이 들린 지붕, 부두 쪽 승선 지붕이 보입니다.' };
