// Old Jinhae post office on Jungwon rotary, 40 Baekgu-ro, Jinhae-gu, Changwon (Historic Site 291).
// Published (ko.wikipedia.org and namu.wiki pages of the post office): one storey timber building of 1912 in an eclectic manner with
// Russian traits, about 452 m2, on the wedge between two roads of the rotary; narrow at the entrance and wider
// inside; two Tuscan columns with a strong swelling beside the front door; copper sheet roof, restored in 1984, with half round roof lights.
// Plan: the five sided OpenStreetMap outline (ODbL), taken as the eave line. Estimated: all heights, bay
// rhythm, arched windows, porch depth, number of roof lights, roof pitch and the wall and roof colours.
// y = 0 at the front yard; x east, z south.
import { createLeveled, addBox, addPolyFrustum, edge, lathe, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone } from './modern.mjs';

export const EAVE = [[3.9, -19.7], [18.8, -9.4], [16.8, 8.7], [-11.6, 5.4], [-10, -8.6]];
const WALL = 0xd9d5c9, TRIM = 0xe0ddd3, BASE = 0xa39e93, ROOF = 0x7f9489, FRAME = 0x6f7f78, PANE = 0x4d5f66;
const Y0 = .75, H = 5.15, PITCH = .47;

const inset = (ring, t) => { const n = ring.length, line = i => { const [a, c] = [ring[i], ring[(i + 1) % n]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return { p: [a[0] - u[1] * t, a[1] + u[0] * t], u }; };
  return ring.map((_, i) => { const A = line((i + n - 1) % n), B = line(i), k = A.u[0] * B.u[1] - A.u[1] * B.u[0], s = ((B.p[0] - A.p[0]) * B.u[1] - (B.p[1] - A.p[1]) * B.u[0]) / k; return [A.p[0] + A.u[0] * s, A.p[1] + A.u[1] * s]; }); };
export const RING = inset(EAVE, .55);
const dist = (i, [x, z]) => { const [a, c] = [EAVE[i], EAVE[(i + 1) % 5]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return (-(x - a[0]) * (c[1] - a[1]) + (z - a[1]) * (c[0] - a[0])) / l; };
const clip = (poly, f) => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], a = f(p), c = f(q), out = []; if (a >= 0) out.push(p); if ((a > 0 && c < 0) || (a < 0 && c > 0)) { const t = a / (a - c); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; });

/** One bay of wall with a round headed opening, trim and sash bars. */
function archBay({ b, d }, e, s0, s1, { w = 1.25, y0 = 1.75, spring = 3.75, top = H, lit = false, door = false, n = 8 }) {
  const m = (s0 + s1) / 2, r = w / 2, o = -.2, arc = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [m + Math.cos(a) * r, spring + Math.sin(a) * r, m + Math.cos(a) * (r + .17), spring + Math.sin(a) * (r + .17)]; });
  e.quad(b, s0, m - r, Y0, top, 0, WALL); e.quad(b, m + r, s1, Y0, top, 0, WALL); if (!door) e.quad(b, m - r, m + r, Y0, y0, 0, WALL);
  const nor = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), g = lit ? GLOW : GLASS, c = lit ? 0x66726f : PANE;
  if (!door) e.quad(b, m - r, m + r, y0, spring, o, c, g);
  for (let i = 0; i < n; i++) { const [p, q] = [arc[i], arc[i + 1]];
    b.pushQuad(0, e.p(p[0], p[1]), e.p(p[0], top), e.p(q[0], top), e.p(q[0], q[1]), WALL, nor);
    b.pushTri(g, e.p(m, spring, o), e.p(p[0], p[1], o), e.p(q[0], q[1], o), c, nor);
    b.pushQuad(0, e.p(p[0], p[1], .07), e.p(p[2], p[3], .07), e.p(q[2], q[3], .07), e.p(q[0], q[1], .07), TRIM, nor);
    d.pushQuad(0, e.p(p[0], p[1], .07), e.p(p[0], p[1], o), e.p(q[0], q[1], o), e.p(q[0], q[1], .07), tone(TRIM, .88)); }
  if (!door) { e.bar(b, m - r - .22, m + r + .22, y0 - .14, y0, o, .16, TRIM); for (const s of [-1, 1]) e.quad(b, m + s * (r + .085) - .085, m + s * (r + .085) + .085, y0, spring, .07, TRIM); }
  for (const [s, k] of [[m - r, 1], [m + r, -1]]) (door ? b : d).pushQuad(0, e.p(s, door ? Y0 : y0, .07), e.p(s, spring, .07), e.p(s, spring, o), e.p(s, door ? Y0 : y0, o), tone(TRIM, .86), [e.dx * k, 0, e.dz * k]);
  if (door) return;
  e.quad(b, m - .035, m + .035, y0, spring + r, o + .03, TRIM); e.quad(b, m - r, m + r, spring - .05, spring + .05, o + .04, TRIM);
  for (const s of [-1, 1]) e.quad(d, m + s * (r - .035) - .035, m + s * (r - .035) + .035, y0, spring, o + .03, TRIM);
  for (const y of [y0 + .04, y0 + (spring - y0) / 3, y0 + (spring - y0) * 2 / 3]) e.quad(d, m - r, m + r, y - .025, y + .025, o + .035, TRIM);
  for (const a of [.25, .75]) { const x = Math.cos(a * Math.PI), y = Math.sin(a * Math.PI); d.pushQuad(0, e.p(m - y * .02, spring + x * .02, o + .035), e.p(m + y * .02, spring - x * .02, o + .035), e.p(m + x * r + y * .02, spring + y * r - x * .02, o + .035), e.p(m + x * r - y * .02, spring + y * r + x * .02, o + .035), TRIM, nor); }
}
function pilaster(b, e, s, w = .42) { e.bar(b, s - w / 2, s + w / 2, Y0, H - .55, 0, .1, TRIM); e.bar(b, s - w / 2 - .07, s + w / 2 + .07, Y0, Y0 + .3, 0, .17, TRIM); e.bar(b, s - w / 2 - .07, s + w / 2 + .07, H - .75, H - .55, 0, .17, TRIM); }

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: 0 }, emissive: [1, .84, .56], seed: 9 }), { b, d } = L;
  const E = RING.map((p, i) => edge(p, RING[(i + 1) % 5], 1)), F = E[0];
  E.forEach((e, i) => {
    e.quad(b, -.12, e.len + .12, -2.2, Y0 - .1, .12, BASE); b.pushQuad(0, e.p(-.12, Y0 - .1, .12), e.p(-.05, Y0, .02), e.p(e.len + .05, Y0, .02), e.p(e.len + .12, Y0 - .1, .12), tone(BASE, 1.08), [0, 1, 0]);
    // Entablature under the eaves.
    e.bar(b, -.14, e.len + .14, H - .5, H - .38, 0, .14, TRIM); e.quad(b, -.05, e.len + .05, H - .38, H, .05, TRIM); e.bar(b, -.3, e.len + .3, H, H + .16, 0, .3, TRIM);
    if (i < 3 ? true : i === 4) for (const y of [.35]) e.quad(d, 0, e.len, y - .015, y + .015, .13, 0x7d786e);
    for (let k = 1; k < e.len / .45; k++) e.bar(d, k * .45 - .07, k * .45 + .07, H - .16, H, .05, .2, TRIM);
  });
  // Front: narrow side toward the rotary, a porch in its middle.
  const m = F.len / 2, half = 2.5, side = m - half;
  for (const s of [0, 1]) { const a = s ? m + half : 0, w = side / 2; for (let k = 0; k < 2; k++) archBay(L, F, a + k * w, a + (k + 1) * w, { lit: k === s }); pilaster(b, F, s ? F.len - .2 : .2); pilaster(b, F, a + w, .34); }
  archBay(L, F, m - half, m + half, { w: 2.3, spring: 3.35, door: true, lit: true });
  F.quad(b, m - 1.15, m + 1.15, Y0, 3.35, -.2, 0x5c4a38); F.bar(b, m - 1.15, m + 1.15, 3.28, 3.42, -.2, -.1, TRIM);
  for (const s of [-1, 1]) { F.quad(b, m + s * .56 - .42, m + s * .56 + .42, 1.75, 3.1, -.17, PANE, GLASS); F.quad(d, m + s * .56 - .4, m + s * .56 + .4, .95, 1.55, -.175, 0x6d5a45); F.quad(d, m + s * .56 - .02, m + s * .56 + .02, 1.75, 3.1, -.16, 0x6d5a45); F.quad(d, m + s * .12 - .025, m + s * .12 + .025, 1.7, 2.05, -.12, 0xb59a5b); }
  F.quad(d, m - .02, m + .02, Y0, 3.28, -.16, 0x3d3226); for (const a of [.25, .5, .75]) { const x = Math.cos(a * Math.PI) * 1.15, y = Math.sin(a * Math.PI) * 1.15; ribbon(d, [F.p(m, 3.35, -.16), F.p(m + x, 3.35 + y, -.16)], .05, TRIM, { across: a === .5 ? [F.dx, 0, F.dz] : [0, 1, 0] }); }
  // Porch: two swelling Tuscan columns on pedestals, entablature, balustrade.
  const D = 2.3, W = 2.35, PT = 4.62;
  F.bar(b, m - W - .35, m + W + .35, -1, Y0, .1, D + .45, 0xaaa59a); for (let i = 0; i < 4; i++) F.bar(b, m - W + .55, m + W - .55, -.6, Y0 - .19 * (i + 1) + .02, D + .45 + i * .32, D + .45 + (i + 1) * .32, tone(0xaaa59a, i % 2 ? .95 : 1.03));
  for (const s of [-1, 1]) {
    const c = F.p(m + s * W * .82, 0, D - .15); F.bar(b, m + s * W * .82 - .46, m + s * W * .82 + .46, Y0, Y0 + .62, D - .61, D + .31, TRIM); F.quad(d, m + s * W * .82 - .32, m + s * W * .82 + .32, Y0 + .12, Y0 + .5, D + .325, tone(TRIM, .9));
    const y = Y0 + .62, k = PT - .06 - y; b.pushQuad(0, F.p(m + s * W * .82 - .46, y, D - .61), F.p(m + s * W * .82 - .46, y, D + .31), F.p(m + s * W * .82 + .46, y, D + .31), F.p(m + s * W * .82 + .46, y, D - .61), TRIM, [0, 1, 0]);
    const prof = [[.42, 0], [.42, .1], [.36, .16], [.33, .2], [.355, k * .3], [.365, k * .42], [.33, k * .7], [.255, k - .32], [.3, k - .28], [.3, k - .23], [.26, k - .2], [.36, k - .1], [.36, k]].map(([r, v]) => [r, y + v]);
    lathe(b, c[0], c[2], prof, TRIM, { sides: 14 });
    pilaster(b, F, m + s * W * .82, .5);
    // Lamp beside the door.
    const q = F.p(m + s * 1.62, 2.75, .22); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: 2.62, y1: 2.92, r0: .1, r1: .14, sides: 6, hex: 0xd8c79c, bucket: GLOW }); d.pushQuad(0, F.p(m + s * 1.62 - .02, 2.95, 0), F.p(m + s * 1.62 - .02, 3, 0), F.p(m + s * 1.62 - .02, 3, .24), F.p(m + s * 1.62 - .02, 2.95, .24), 0x3a3d3c);
  }
  F.bar(b, m - W - .2, m + W + .2, PT - .06, PT + .4, 0, D + .22, TRIM); F.bar(b, m - W - .42, m + W + .42, PT + .4, PT + .58, 0, D + .44, TRIM);
  const yb = PT + .58; for (const [a, c, o] of [[m - W - .2, m + W + .2, 0]]) {
    const P = [[a + .2, D], [c - .2, D]], bal = (u, v) => { const p = F.p(u, 0, v); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: yb + .1, y1: yb + .4, r0: .05, r1: .09, sides: 5, hex: TRIM, capTop: false, capBottom: false }); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: yb + .4, y1: yb + .68, r0: .09, r1: .05, sides: 5, hex: TRIM, capTop: false, capBottom: false }); };
    F.bar(b, a, c, yb, yb + .12, D - .12, D + .12, TRIM); F.bar(b, a, c, yb + .68, yb + .82, D - .14, D + .14, TRIM); F.quad(b, a, c, yb + .68, yb + .82, D - .14, TRIM);
    for (const [u, v] of [...P, [m - .75, D], [m + .75, D]]) { F.bar(b, u - .16, u + .16, yb, yb + .95, v - .16, v + .16, TRIM); F.quad(b, u - .16, u + .16, yb, yb + .95, v - .16, TRIM); const q = F.p(u, 0, v); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: yb + .95, y1: yb + 1.08, r0: .28, r1: .05, sides: 4, hex: TRIM, rotY: 0 }); }
    for (let k = 1; k < 20; k++) { const u = P[0][0] + (P[1][0] - P[0][0]) * k / 20; if ([5, 6, 7, 13, 14, 15].includes(k) && Math.abs(Math.abs(u - m) - .75) < .2) continue; bal(u, D); }
    for (const u of [P[0][0], P[1][0]]) { for (const [y, h] of [[yb, .12], [yb + .68, .14]]) for (const s of [-.12, .12]) b.pushQuad(0, F.p(u + s, y, 0), F.p(u + s, y + h, 0), F.p(u + s, y + h, D), F.p(u + s, y, D), TRIM, [F.dx * s, 0, F.dz * s]); b.pushQuad(0, F.p(u - .12, yb + .82, 0), F.p(u - .12, yb + .82, D), F.p(u + .12, yb + .82, D), F.p(u + .12, yb + .82, 0), TRIM, [0, 1, 0]); for (let k = 1; k < 8; k++) bal(u, D * k / 8); }
  }
  F.quad(b, m - 1.5, m + 1.5, PT + .06, PT + .32, D + .235, 0x5f5a4e); // blank name panel
  // Long sides with round headed windows, plain sash windows at the back.
  for (const [i, n] of [[4, 6], [1, 6]]) { const e = E[i], w = e.len / n; for (let k = 0; k < n; k++) archBay(L, e, k * w, (k + 1) * w, { lit: (k * 3 + i) % 5 === 1 }); for (let k = 0; k <= n; k++) pilaster(b, e, Math.max(.2, Math.min(e.len - .2, k * w)), .36); }
  for (const [i, n] of [[2, 8], [3, 4]]) { const e = E[i], w = e.len / n; let s = 0; for (let k = 0; k < n; k++) { const c = (k + .5) * w, r = .6, dr = i === 2 && k === 3, y0 = dr ? Y0 : 1.75, y1 = 4, on = (k + i) % 4 === 0;
    e.quad(b, s, c - r, Y0, H, 0, WALL); if (!dr) e.quad(b, c - r, c + r, Y0, y0, 0, WALL); e.quad(b, c - r, c + r, y1, H, 0, WALL); e.quad(b, c - r, c + r, y0, y1, -.15, dr ? 0x5c4a38 : on ? 0x66726f : PANE, dr ? 0 : on ? GLOW : GLASS); if (!dr) { e.bar(b, c - r - .12, c + r + .12, y0 - .12, y0, -.15, .12, TRIM); e.quad(b, c - .03, c + .03, y0, y1, -.12, TRIM); e.quad(b, c - r, c + r, 2.85, 2.93, -.11, TRIM); } else e.bar(b, c - r - .2, c + r + .2, .1, Y0, .1, .9, BASE); e.bar(b, c - r - .12, c + r + .12, y1, y1 + .14, -.15, .1, TRIM);
    for (const [q, u] of [[c - r, 1], [c + r, -1]]) d.pushQuad(0, e.p(q, y0), e.p(q, y1), e.p(q, y1, -.15), e.p(q, y0, -.15), tone(WALL, .86), [e.dx * u, 0, e.dz * u]); s = c + r; } e.quad(b, s, e.len, Y0, H, 0, WALL); pilaster(b, e, .2); pilaster(b, e, e.len - .2); }
  // Metal hip roof: each face is the part of the plan nearest to its eave.
  const ye = H + .16, rise = p => ye + .06 + PITCH * Math.min(...[0, 1, 2, 3, 4].map(k => dist(k, p)));
  const hips = new Map();
  for (let i = 0; i < 5; i++) { let poly = EAVE; for (let j = 0; j < 5; j++) if (j !== i) poly = clip(poly, p => dist(j, p) - dist(i, p) + 1e-9);
    const P = poly.map(p => [p[0], rise(p), p[1]]), sh = tone(ROOF, [1, .97, 1.02, .96, 1.01][i]); for (let k = 1; k + 1 < P.length; k++) { if (Math.hypot(P[k][0] - P[k + 1][0], P[k][2] - P[k + 1][2]) < 1e-4) continue; b.pushTri(0, P[0], P[k], P[k + 1], sh, [0, 1, 0]); }
    poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < .05 || (dist(i, p) < .01 && dist(i, q) < .01)) return; const key = [p, q].map(v => v.map(x => x.toFixed(1)).join()).sort().join(';'); hips.set(key, [p, q]); });
    const [a, c] = [EAVE[i], EAVE[(i + 1) % 5]], e = edge(a, c, 1); e.quad(b, 0, e.len, ye - .02, ye + .07, 0, tone(ROOF, .8)); b.pushQuad(0, e.p(0, ye, 0), e.p(0, ye, -.6), e.p(e.len, ye, -.6), e.p(e.len, ye, 0), TRIM, [0, -1, 0]);
    // Standing seams.
    for (let s = .55; s < e.len - .3; s += .62) { let t = 0; const at = t => { const p = e.p(s, 0, -t); return [p[0], p[2]]; }; while (t < 14 && dist(i, at(t + .1)) <= Math.min(...[0, 1, 2, 3, 4].filter(j => j !== i).map(j => dist(j, at(t + .1))))) t += .1; if (t < .5) continue; const [p, q] = [at(0), at(t)]; ribbon(d, [[p[0], rise(p) + .035, p[1]], [q[0], rise(q) + .035, q[1]]], .07, tone(ROOF, .9)); } }
  for (const [p, q] of hips.values()) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [-(q[1] - p[1]) / l * .14, (q[0] - p[0]) / l * .14]; const T = (v, k) => [v[0] + u[0] * k, rise(v) + (k ? -.02 : .1), v[1] + u[1] * k]; for (const s of [-1, 1]) b.pushQuad(0, T(p, s), T(q, s), T(q, 0), T(p, 0), tone(ROOF, .88), [u[0] * s, .3, u[1] * s]); }
  // Round headed vent dormers over the porch and the long sides.
  for (const [i, ss] of [[0, [F.len / 2]], [4, [6, 12]], [1, [6, 12]]]) { const [a, c] = [EAVE[i], EAVE[(i + 1) % 5]], e = edge(a, c, 1); for (const s of ss) { const k = i ? 1 : 1.35, t = 2, y = ye + .06 + PITCH * t, w = .62 * k, n = 8, arc = Array.from({ length: n + 1 }, (_, j) => { const q = Math.PI * (1 - j / n); return [s + Math.cos(q) * w, y + .5 * k + Math.sin(q) * w]; }), pts = [[s - w, y - .1], ...arc, [s + w, y - .1]];
      const nor = e.p(0, 0, 1).map((v, j) => v - e.p(0, 0, 0)[j]); for (let j = 0; j + 1 < pts.length; j++) { const [p, q] = [pts[j], pts[j + 1]], back = v => e.p(v[0], v[1], -(v[1] - ye - .06) / PITCH - .1), f = v => e.p(v[0], v[1], -t + .12); b.pushQuad(0, f(p), f(q), back(q), back(p), ROOF, [e.dx * (p[0] + q[0] - 2 * s), 1, e.dz * (p[0] + q[0] - 2 * s)]); b.pushTri(0, e.p(s, y + .4, -t + .1), f(p), f(q), TRIM, nor); const z = v => e.p(s + (v[0] - s) * .72, y + .12 + (v[1] - y) * .76, -t + .13); b.pushTri(0, e.p(s, y + .4, -t + .13), z(p), z(q), 0x59645f, nor); }
      for (let j = 0; j < 4; j++) e.quad(d, s - w * .66, s + w * .66, y + .1 + j * .2 * k, y + .16 + j * .2 * k, -t + .15, 0x8d978f); } }
  // Downpipes.
  RING.forEach((p, i) => { const e = E[i], q = e.p(.55, 0, .12); addBox(d, q[0] - .05, q[0] + .05, 0, H, q[2] - .05, q[2] + .05, 0x8b958f); });
  return L;
}
