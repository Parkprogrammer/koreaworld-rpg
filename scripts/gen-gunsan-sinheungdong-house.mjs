// Sinheung-dong Japanese style house, Gunsan (Hirotsu house, 1925, Registered
// Heritage 183): a timber house of two storeys and 381.66 square metres. Two
// L-shaped wings stand side by side, joined by a two-storey vault block, with a
// Japanese garden (pond, stone pagoda, stone lantern) in front. The three parts
// follow their mapped outlines; storey heights, windows, weatherboards, roof
// slopes, the garden plan and the street wall are estimated. One draw.
// Ground at the pivot is y = 1.3; it falls half a metre to the right.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1925), id = 'gunsan-sinheungdong-house';
const timber = 0x4b3a2e, dark = 0x352a23, plaster = 0xcfc8b6, stone = 0x8f8a80, wood = timber, glass = 0x58676b, pale = 0xa39277, sided = 0x5f4a39;

// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
const mix = (a, c, t) => a + (c - a) * t;
function roof({ cx = 0, cz = 0, a: rot = 0, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = timber, light = false, tip = 0xa98d6c, soffit = 0x54402f }) {
  const ca = Math.cos(rot), sa = Math.sin(rot), at = (x, y, z) => [cx + x * ca + z * sa, y, cz - x * sa + z * ca];
  const hipX = z => !hip || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg)), hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), side = hip && ax > hipX(az) + 1e-6, run = side ? hipZ(ax) : az, t = run / Z;
    const s = hip ? Math.max(0, (run - zg) / (Z - zg)) : t, c = !hip ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * (1.3 * t - .3 * t * t) + lift * s * s * Math.min(1, c) ** 3 + lift * (hip ? .35 * Math.min(1, ax / gx) ** 4 * (1 - t) : .5 * (ax / X) ** 3 * (1 - s));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z), put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex), up = (p, d) => [p[0], p[1] + d, p[2]];
  const slope = (len, top, point, sign) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, HUE.roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (hip || i % 2 === 0) { const e = hip ? u1 : Math.min(len, u1 + w), t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse);
    }
  };
  // Fascia, boarded soffit and rafters.
  const under = (len, edge) => {
    const n = len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, dark); addQuad(b, up(p, -.13), up(edge(u0, inset), -.13), up(edge(u1, inset), -.13), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), p = up(edge(u, .1), -.13), q = up(edge(u, inset), -.13), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k, y) => [o[0] + a[0] * k, o[1] - y, o[2] + a[2] * k];
      addQuad(b, v(p, -1.3, 0), v(q, -1.3, 0), v(q, 0, .14), v(p, 0, .14), rafter); addQuad(b, v(q, 1.3, 0), v(p, 1.3, 0), v(p, 0, .14), v(q, 0, .14), rafter); addTri(b, v(p, -1.3, 0), v(p, 0, .14), v(p, 1.3, 0), tip);
    }
  };
  // Ridges: tiles on a lime joint, with a raised end.
  const course = (v, w, h, end = 0) => {
    const d = Math.hypot(v[1][0] - v[0][0], v[1][2] - v[0][2]) || 1, nx = -(v[1][2] - v[0][2]) / d * w / 2, nz = (v[1][0] - v[0][0]) / d * w / 2, c = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, 0x74797b], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), 0x6a6f72); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), 0x6a6f72);
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(light && X < 9 ? 2 : 4, t => P(mix(-gx, gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !hip || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (hip ? d * .8 : 0)), s * (Z - d)));
    if (hip) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!hip) { course(line(light ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}

// Sliding windows: n leaves of glass behind a thin timber grid.
function windows(f, u0, u1, y0, y1, n, rows, d = .02) {
  const w = (u1 - u0) / n;
  rail(f, u0 - .08, u1 + .08, y0 - .1, y0, .14); rail(f, u0 - .08, u1 + .08, y1, y1 + .1, .12);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w;
    panel(b, f, a, c, y0, y1, d, i % 2 ? shade(pale, .95) : pale);
    panel(b, f, a + .06, c - .06, y0 + .06, y1 - .06, d + .012, jitter(b, glass, .12));
    panel(b, f, (a + c) / 2 - .016, (a + c) / 2 + .016, y0 + .06, y1 - .06, d + .024, pale);
    for (let k = 1; k < rows; k++) { const y = y0 + (y1 - y0) * k / rows; panel(b, f, a + .06, c - .06, y - .014, y + .014, d + .026, pale); }
  }
}
function rail(f, u0, u1, y0, y1, d) { panel(b, f, u0, u1, y0, y1, d, timber); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), timber); }

// One block of rooms, turned by a. Levels go up from the floor; every level has
// a height, a skin (w weatherboards, p plaster) and its windows on each side:
// [side, centre, width, sill, head, leaves, rows].
function block({ cx, cz, a = 0, X, Z, F, low = 0, levels, lap = .34 }) {
  const c = Math.cos(a), s = Math.sin(a), T = ([x, y, z]) => [cx + x * c + z * s, y, cz - x * s + z * c];
  let y = F;
  for (const [side, U, d] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) { const w = wallFrame(side, d + .12), f = (u, v, e = 0) => T(w(u, v, e)); if (F > low) { panel(b, f, -U - .12, U + .12, low, F, 0, stone); addQuad(b, f(-U - .12, F, 0), f(U + .12, F, 0), f(U + .12, F, -.14), f(-U - .12, F, -.14), shade(stone, 1.1)); for (let u = -U + 1; u < U - .6; u += 2) panel(b, f, u, u + .7, F - .34, F - .12, .012, dark); } }
  for (const { h, skin, wins = [], x = X, z = Z } of levels) {
    for (const [side, U, d] of [['front', x, z], ['back', x, z], ['left', z, x], ['right', z, x]]) {
      const w = wallFrame(side, d), f = (u, v, e = 0) => T(w(u, v, e)), foot = skin === 'w' ? h - .75 : .9;
      panel(b, f, -U, U, y + foot, y + h, 0, plaster);
      const n = Math.round(foot / lap);   // boards lap over each other: each leans out at its foot
      if (skin !== 'v') for (let i = 0; i < n; i++) { const p = y + foot * i / n, q = y + foot * (i + 1) / n; addQuad(b, f(-U, p, .05), f(U, p, .05), f(U, q, .012), f(-U, q, .012), jitter(b, sided, .13)); addQuad(b, f(-U, p, 0), f(U, p, 0), f(U, p, .05), f(-U, p, .05), dark); }
      else panel(b, f, -U, U, y, y + foot, 0, plaster);
      const m = Math.max(2, Math.round(U / 1.9)); if (skin !== 'v') for (let i = 0; i <= m; i++) { const u = -U + 2 * U * i / m; panel(b, f, u - .08, u + .08, y, y + h, .07, timber); }
      rail(f, -U, U, y + h - .2, y + h, .09); if (skin !== 'v') rail(f, -U, U, y + foot, y + foot + .1, .08);
      for (const [q, u, wide, y0, y1, k, r, kind] of wins) if (q === side) {
        if (kind) { panel(b, f, u - wide / 2 - .1, u + wide / 2 + .1, y + y0 - .1, y + y1 + .1, .06, shade(plaster, .8)); for (const t of BOTH) panel(b, f, u + t * wide / 4 - wide / 4 + .02, u + t * wide / 4 + wide / 4 - .02, y + y0, y + y1, .1, 0x3f4a47); }
        else windows(f, u - wide / 2, u + wide / 2, y + y0, y + y1, k, r, .09);
      }
    }
    y += h;
  }
  return { y, T };
}
// Lean-to eaves of tiles round a block: from the wall out by e, mitred at m0 and m1.
function skirt(f, u0, u1, y, e, drop, m0 = e, m1 = e) {
  const n = Math.max(2, Math.round((u1 - u0) / .62)), w = (u1 - u0) / n, low = y - drop;
  addQuad(b, f(u0, low, e), f(u1, low, e), f(u1 - m1, y, 0), f(u0 + m0, y, 0), HUE.tile);
  for (let i = 0; i <= n; i++) {
    const u = u0 + i * w, t = Math.min(1, m0 ? (u - u0) / m0 : 1, m1 ? (u1 - u) / m1 : 1), d = e * (1 - t), v = low + drop * t;
    if (t > .06) for (const s of BOTH) { const q = [f(u, low + .13, e), f(u + s * .1, low, e), f(u + s * .1, v, d), f(u, v + .13, d)]; addQuad(b, ...(s > 0 ? q : q.reverse()), s > 0 ? HUE.roll : shade(HUE.roll, .84)); }
  }
  addQuad(b, f(u0, low - .12, e), f(u1, low - .12, e), f(u1, low, e), f(u0, low, e), dark);
  addQuad(b, f(u0 + m0, low - .12, 0), f(u1 - m1, low - .12, 0), f(u1, low - .12, e), f(u0, low - .12, e), 0x54402f);
}

// Main wing, x -6.2 to 6.3 and z -5.3 to 5.7: a deep ground floor and an L upstairs.
const F = 1.95, h1 = 3, h2 = 2.75;
{
  block({ cx: .05, cz: .15, X: 5.6, Z: 4.85, F, low: .7, levels: [{ h: h1, skin: 'w', wins: [
    ['front', 2.75, 4.9, .12, 2.15, 5, 4], ['front', -3.9, 1.6, .9, 2.1, 2, 3], ['left', -2.6, 2.4, .9, 2.1, 3, 3], ['left', 2.2, 1.7, .9, 2.1, 2, 3], ['back', -2.8, 1.8, 1, 2.1, 2, 3], ['back', 2.4, 1.4, 1.2, 2.1, 2, 2], ['right', -3.3, 2.2, .9, 2.1, 2, 3]] }] });
  const y = F + h1, up = [{ h: h2, skin: 'w', wins: [['front', 2.4, 4.8, .95, 2.15, 5, 3], ['left', 0, 3.4, .8, 2, 4, 3], ['right', -.9, 2.6, .8, 2, 3, 3], ['back', -2.6, 2.4, .9, 2, 3, 2], ['back', 2.4, 2.4, .9, 2, 3, 2]] }];
  block({ cx: .05, cz: -1.35, X: 5.05, Z: 2.85, F: y, low: y, levels: up });
  block({ cx: -2.6, cz: 2.85, X: 2.4, Z: 1.72, F: y, low: y, levels: [{ h: h2, skin: 'w', wins: [['front', 0, 3.2, .75, 2.1, 4, 3], ['right', 0, 1.6, .75, 2.1, 2, 3], ['left', 0, 1.6, .75, 2.1, 2, 3]] }] });
  const eave = (side, d, u0, u1, ...r) => skirt(wallFrame(side, d, .05, .15), u0, u1, ...r);
  eave('back', 4.45, -6.35, 6.35, y + .22, 1.3, .55); for (const side of ['left', 'right']) eave(side, 5.05, -5.75, 5.75, y + .22, 1.3, .55);
  eave('front', 4.45, -6.35, -.25, y + .22, 1.3, .55, 1.3, 0);
  // Deeper lean-to in the corner of the L, with the cheek towards the side eaves.
  eave('front', 1.35, -.25, 6.35, y + .77, 4.4, 1.1, 0, 1.3);
  addTri(b, [5.1, y + .15, 5.2], [5.1, y + .15, 1.5], [5.1, y + .77, 1.5], sided);
  roof({ cx: .05, cz: -1.35, X: 6, Z: 3.8, gx: 2.6, zg: .05, eave: y + h2 + .02, ridge: y + h2 + 2.3, lift: .1, pitch: .66, seg: 2, inset: .85, raf: .8, rh: .34, r: .09 });
  roof({ cx: -2.6, cz: 1.8, a: Math.PI / 2, X: 3.65, Z: 3.3, gx: .6, zg: .05, eave: y + h2 + .01, ridge: y + h2 + 2, lift: .1, pitch: .66, seg: 2, inset: .85, raf: 0, rh: .3, r: .09 });
  // Entrance porch with its own gable, and a step stone.
  addBox(b, -5.3, -2.5, .7, 1.75, 5, 7.3, 0x8b867c); addBox(b, -4.9, -2.9, .7, 1.5, 7.3, 7.75, 0x9a958a);
  for (const x of [-5.1, -2.7]) { addBox(b, x - .1, x + .1, 1.75, 4.15, 6.9, 7.1, timber); addBox(b, x - .06, x + .06, 1.75, 3.9, 5, 6.9, sided); }
  const f = wallFrame('front', 5.02); windows(f, -4.9, -2.9, 1.95, 4, 2, 5, .12); addBox(b, -5.2, -2.6, 4, 4.2, 6.88, 7.12, timber, 0, { bottom: true });
  roof({ cx: -3.9, cz: 6.1, a: Math.PI / 2, X: 1.65, Z: 1.95, hip: false, eave: 4.15, ridge: 5.25, lift: 0, pitch: .55, seg: 1, inset: .5, raf: 0, rh: .26, r: .08 });
  const p = wallFrame('front', 7.2); addTri(b, p(-5.4, 4.15), p(-2.4, 4.15), p(-3.9, 5.1), plaster); bar(b, p, -4.7, -3.1, 4.5, 4.62, 0, .06, timber);
}

// Vault block: thick plaster walls, small shuttered openings.
{
  const v = block({ cx: 7.9, cz: -7.5, a: -.26, X: 2.9, Z: 3.95, F: 1.6, low: .5, levels: [{ h: 5.7, skin: 'v', wins: [['front', 0, 1.1, .4, 2.3, 0, 0, 1], ['right', -1.6, .8, 3.7, 4.6, 0, 0, 1], ['right', 1.6, .8, 3.7, 4.6, 0, 0, 1], ['left', 1.4, .8, 3.7, 4.6, 0, 0, 1], ['back', 0, .8, 3.7, 4.6, 0, 0, 1], ['back', 0, .8, 1.3, 2.1, 0, 0, 1]] }] });
  roof({ cx: 7.9, cz: -7.5, a: Math.PI / 2 - .26, X: 4.5, Z: 3.45, gx: 1.3, zg: .05, eave: v.y, ridge: v.y + 1.95, lift: .08, pitch: .74, seg: 1, inset: .5, raf: 0, rh: .3 });
}

// Second wing, an L of one storey round the right side of the garden.
{
  const y = 1.7, h = 2.95, a = Math.atan2(4.3, 20.7) - Math.PI / 2;
  const w1 = { cx: 19.65, cz: 8.6, a, X: 10, Z: 2.55 }, w2 = { cx: 17.1, cz: -2.9, a: -.65, X: 4.9, Z: 2.45 };
  block({ ...w1, F: y, low: 0, levels: [{ h, skin: 'w', wins: [
    ['front', -3.2, 11.2, .12, 2.1, 10, 4], ['front', 6.4, 2.2, .85, 2.05, 2, 3], ['back', -5, 2.4, .9, 2.05, 3, 3], ['back', 0, 2.4, .9, 2.05, 3, 3], ['back', 5, 2.4, .9, 2.05, 3, 3], ['right', 0, 2.6, .9, 2.05, 3, 3]] }] });
  block({ ...w2, F: y, low: 0, levels: [{ h, skin: 'w', wins: [['front', -1.7, 3, .85, 2.05, 3, 3], ['back', -2, 2.2, .9, 2.05, 2, 3], ['back', 2, 2.2, .9, 2.05, 2, 3], ['left', 0, 1.8, .9, 2.05, 2, 3]] }] });
  roof({ ...w1, X: 10.8, Z: 3.4, gx: 7.6, zg: .05, eave: y + h, ridge: y + h + 1.95, lift: .08, pitch: .74, seg: 2, inset: .8, raf: 0, rh: .3 });
  roof({ ...w2, X: 5.7, Z: 3.25, gx: 3, zg: .05, eave: y + h + .02, ridge: y + h + 1.9, lift: .08, pitch: .74, seg: 1, inset: .7, raf: 0, rh: .3 });
}

// Garden: pond with a rock edge, a three-tier pagoda, a lantern, stepping stones, clipped shrubs.
{
  const G = 1.3, px = 6.6, pz = 12.6, P = Array.from({ length: 12 }, (_, i) => { const t = Math.PI * i / 6, r = 2.5 + .55 * Math.sin(2 * t + .6) + .3 * Math.cos(3 * t); return [px + Math.cos(t) * r * 1.15, pz - Math.sin(t) * r * .85]; });
  P.forEach(([x, z], i) => {
    const [x1, z1] = P[(i + 1) % 12]; addTri(b, [px, G + .08, pz], [x, G + .08, z], [x1, G + .08, z1], 0x2f3b38);
    addPolyFrustum(b, { cx: x, cz: z, y0: .7, y1: G + .28 + b.rng() * .4, r0: .62, r1: .3 + b.rng() * .15, sides: 5, hex: jitter(b, 0x77736a, .14), angleOff: b.rng() * 3 });
  });
  const prism = (x, z, y0, y1, r0, r1, sides = 4, hex = 0x9d978b) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides, hex: jitter(b, hex, .06), angleOff: Math.PI / 4 });
  prism(10.4, 14.8, .6, G + .35, .72, .66); let y = G + .35;
  for (const r of [.52, .43, .35]) { prism(10.4, 14.8, y, y + r * .95, r * .72, r * .7); prism(10.4, 14.8, y + r * .95, y + r * .95 + .1, r * 1.25, r * 1.3); prism(10.4, 14.8, y + r * .95 + .1, y + r * .95 + .26, r * 1.28, r * .6); y += r * .95 + .24; }
  prism(10.4, 14.8, y, y + .4, .1, .05, 6);
  const L = [3.1, 10.2]; prism(...L, .6, G + .22, .46, .4, 6); prism(...L, G + .22, G + 1.05, .15, .13, 6); prism(...L, G + 1.05, G + 1.22, .2, .36, 6); prism(...L, G + 1.22, G + 1.58, .24, .24, 6); prism(...L, G + 1.58, G + 1.68, .5, .52, 6); prism(...L, G + 1.68, G + 1.92, .52, .1, 6); prism(...L, G + 1.92, G + 2.12, .1, .03, 6);
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'front' : 'back', .215, ...L); panel(b, f, -.09, .09, G + 1.28, G + 1.52, .005, 0x37322b); }
  for (let i = 0; i < 9; i++) prism(-3.9 + i * .28 + Math.sin(i * 1.7) * .25, 8.5 + i * 1.38, .7, G + .1, .46, .4, 6, 0x89847a);
  for (const [x, z, r] of [[1.2, 12.6, .85], [2.4, 16.8, 1], [5.4, 17.1, .8], [11.8, 11.6, .75], [12.6, 16.6, .95], [-6.4, 10.5, .9], [-7, 13.4, .75], [9.2, 9.4, .7], [-6.6, 17.2, .95]]) {
    const hex = jitter(b, 0x47523a, .14); prism(x, z, .8, G + r * .55, r * .92, r, 7, hex); prism(x, z, G + r * .55, G + r * .95, r, r * .55, 7, shade(hex, 1.15));
  }
}

// Street wall on a stone foot under a tile coping, with a roofed gate on the approach.
{
  const z = 20.6, wallRun = (x0, x1) => { addBox(b, x0, x1, .3, 1.75, z - .2, z + .2, stone); addBox(b, x0, x1, 1.75, 3.1, z - .13, z + .13, 0xb8ae9b); for (const s of BOTH) { const q = [[x0, 3.06, z + s * .38], [x1, 3.06, z + s * .38], [x1, 3.36, z], [x0, 3.36, z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), HUE.tile); } for (let x = x0 + .3; x < x1; x += .6) for (const s of BOTH) { const q = [[x - .07, 3.12, z + s * .4], [x + .07, 3.12, z + s * .4], [x + .07, 3.42, z], [x - .07, 3.42, z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), HUE.roll); } };
  wallRun(-9, -3); wallRun(.2, 13.9);
  for (const x of [-2.75, -.05]) addBox(b, x - .16, x + .16, .4, 3.75, z - .16, z + .16, timber);
  addBox(b, -3.1, .3, 3.45, 3.68, z - .13, z + .13, timber, 0, { bottom: true });
  for (const s of BOTH) { const x = s < 0 ? -2.58 : -.22; addBox(b, x - .03, x + .03, 1.4, 3.4, z - 1.25, z - .1, 0x64503e); }
  roof({ cx: -1.4, cz: z, X: 2.2, Z: 1.05, hip: false, eave: 3.72, ridge: 4.45, lift: 0, pitch: .55, seg: 1, inset: .35, raf: 0, rh: .24, r: .07 });
  addBox(b, -2.6, -.2, .4, 1.36, z - .3, z + .3, 0x8b867c);
}
await finishModel(b, id, { fine: 1 });
