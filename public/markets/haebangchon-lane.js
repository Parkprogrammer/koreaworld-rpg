// The solid part of the lane of Sinheung Market in one mesh: paving, the gate through the house on Sinheung-ro, shop fronts on the walls that the city left blank, awnings, ducts,
//   bulbs on wires, boards, tables and plants. Pictures: the lower half of the sheet in places/haebangchon-art.js. Where things stand: haebangchon-plan.js.
import { shapes } from '../places/shapes.js';
import { C, L, OW, OH, uvOf } from '../places/haebangchon-art.js';
import { buildFrame, tubeOf } from './haebangchon-cloud.js';
import { fronts, reach, TABLES, PASSAGE, STAIR, BENCH } from './haebangchon-plan.js';
const { sin, cos, min, max, hypot, ceil, atan2, PI } = Math, uv = uvOf(OW, OH);

export function buildLane(K, material, H) {
  const T = K.THREE, S = shapes(T), g = (x, z) => K.ground(x, z), solids = [], lights = [], F = fronts();
  const box = (x, z, w, d, top, low) => solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top, ...(low != null && { low }) });
  const face = (x, y, z, w, h, yaw, c, col) => S.face(x, y, z, w, h, yaw, uv(c), col);
  const bulb = (x, y, z, r = .045) => { const G = new T.SphereGeometry(r, 5, 3); S.geo(G, '#fff', new T.Matrix4().makeTranslation(x, y, z), uv(C.warm)); G.dispose(); };

  // ---- grey slabs, laid on the ground of the city
  const flag = (a, b, d, e) => { const p = [a, b, d, e].map(([x, z]) => [x, g(x, z) + .035, z]), up = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) < 0; S.quad(...(up ? p : [p[1], p[0], p[3], p[2]]), '#fff', uv(L.pave)); };
  const rows = ceil(H.L / 1.15), edge = Array.from({ length: rows + 1 }, (_, i) => { const s = i * H.L / rows, [x, z, ux, uz] = H.R.at(s), [a, b] = reach(s, H.L); return t => { const o = -a + (a + b) * t; return [x + uz * o, z - ux * o]; }; });
  for (let i = 0; i < rows; i++) { const [a, b] = reach((i + .5) * H.L / rows, H.L), n = ceil((a + b) / 1.15); for (let k = 0; k < n; k++) flag(edge[i](k / n), edge[i](k / n + 1 / n), edge[i + 1](k / n + 1 / n), edge[i + 1](k / n)); }
  const strip = (A, B, D, E, n, m) => { const at = (u, v) => [0, 1].map(k => (A[k] * (1 - v) + B[k] * v) * (1 - u) + (E[k] * (1 - v) + D[k] * v) * u); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) flag(at(i / n, k / m), at(i / n, (k + 1) / m), at((i + 1) / n, (k + 1) / m), at((i + 1) / n, k / m)); };
  const [ax, az, bx, bz, cx, cz, dx, dz] = PASSAGE; strip([ax, az], [bx, bz], [cx, cz], [dx, dz], 7, 4); strip([dx, dz], [cx, cz], [619.6, 2345.6], [622.4, 2342.9], 3, 3);
  strip([STAIR[0], STAIR[1] - .8], [STAIR[0], STAIR[1] + .8], [632.6, 2347.6], [631.9, 2345.4], 8, 2);

  // ---- the gate: the house goes on over the way in
  const gy = max(g(ax, az), g(bx, bz)), under = max(gy, g(cx, cz), g(dx, dz)) + 2.75, roof = K.coll().roofAt(620, 2334, 1e5), top = Number.isFinite(roof) ? roof : under + 7.4;
  const wall = (x0, z0, x1, z1) => { // seen with (x0, z0) on the left
    const w = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0), n = 1, floors = max(1, Math.round((top - under) / 2.75)), h = (top - under) / floors;
    for (let i = 0; i < n; i++) for (let k = 0; k < floors; k++) { const t = (i + .5) / n; face(x0 + (x1 - x0) * t, under + k * h, z0 + (z1 - z0) * t, w / n, h, yaw, L.up); }
    return yaw;
  };
  const west = wall(ax, az, bx, bz), east = wall(cx, cz, dx, dz);
  S.quad([ax, under, az], [bx, under, bz], [cx, under, cz], [dx, under, dz], '#d8d3c8').quad([bx, top, bz], [ax, top, az], [dx, top, dz], [cx, top, cz], '#8a8781');
  solids.push({ pts: [...PASSAGE], x0: bx, x1: dx, z0: az, z1: cz, low: under, top, walkableRoof: true });
  { const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = sin(west), nz = cos(west); S.box(mx + nx * .1, under - .12, mz + nz * .1, 4.0, .66, .2, '#dcd9d1', west); face(mx + nx * .21, under - .09, mz + nz * .21, 3.7, .59, west, L.gate); lights.push([mx + nx * .4, mz + nz * .4, under, nx, nz, 1.3]);
    const ex = (cx + dx) / 2, ez = (cz + dz) / 2, ox = sin(east), oz = cos(east); S.box(ex + ox * .08, under - .1, ez + oz * .08, 3.9, .3, .16, '#cfcabf', east);
    for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; for (const k of [.18, .82]) { const x = (ax + (dx - ax) * t) * (1 - k) + (bx + (cx - bx) * t) * k, z = (az + (dz - az) * t) * (1 - k) + (bz + (cz - bz) * t) * k; bulb(x, under - .1, z, .055); } }
    for (const t of [.25, .75]) lights.push([ax + (dx - ax) * t + 1, az + (dz - az) * t + 1.8, under - .3, 0, 0, 1]);
    for (const k of [.3, .7]) { const x = dx + (cx - dx) * k - .9, z = dz + (cz - dz) * k - .3, y = g(x, z); S.tube(x, y, z, .06, .06, .8, '#a8281f', 8); box(x, z, .14, .14, y + .8); }
    for (const [t, c] of [[.35, L.menu], [.62, L.menu]]) face(bx + (cx - bx) * t + .06, g(bx, bz) + 1.3, bz + (cz - bz) * t - .1, .62, .48, atan2(.305, -.952), c); }
  // the way up from Sowol-ro 20-gil: a board on a bracket and a sheet roof
  { const [x0, z0, x1, z1] = STAIR, y = max(g(x0, z0), g(x1, z1)) + 2.7; for (let i = 0; i < 9; i++) { const x = x1 + .6 + (x0 - x1 - 1.2) * i / 8; S.box(x, y + (i % 2) * .025, (z0 + z1) / 2, .58, .03, 1.7, i % 2 ? '#a9aeb0' : '#959b9e'); } S.bar([x0 + .1, y + .75, z0 + .85], [x0 + .1, y + .75, z0 - .1], .025, '#3a3d3f', 5); for (const s of [1, -1]) face(x0 + .1 + s * .045, y + .1, z0 + .2, 1.15, .43, s * PI / 2, L.hang); S.box(x0 + .1, y + .08, z0 + .2, .08, .47, 1.2, '#4a1a14'); lights.push([x0 + .4, z0 + .2, y, 1, 0, .8]); }

  // ---- fronts
  const awn = (at, w, col, y) => { const a0 = at(-w / 2 + .1, .2), a1 = at(w / 2 - .1, .2), b0 = at(-w / 2 + .1, 1.15), b1 = at(w / 2 - .1, 1.15), v = (p, h) => [p[0], h, p[1]], q = (a, b, d, e, k) => col === 'stripe' ? S.quad(a, b, d, e, k ? '#8c8880' : '#fff', uv(L.stripe)) : S.quad(a, b, d, e, col); q(v(b0, y - .42), v(b1, y - .42), v(a1, y), v(a0, y)); S.quad(v(b1, y - .44), v(b0, y - .44), v(a0, y - .02), v(a1, y - .02), '#5e5850'); q(v(b0, y - .6), v(b1, y - .6), v(b1, y - .42), v(b0, y - .42)); S.quad(v(b1, y - .6), v(b0, y - .6), v(b0, y - .42), v(b1, y - .42), '#5e5850'); };
  const duct = (x, y, z, h, nx, nz) => { tubeOf(T, S, [[x + nx * .62, y, z + nz * .62], [x + nx * .3, y + .28, z + nz * .3], [x + nx * .24, y + .7, z + nz * .24], [x + nx * .24, y + h, z + nz * .24]], .125, '#b4b9bb', 9); for (let k = 1; k < h; k += 1.2) S.tube(x + nx * .24, y + .4 + k, z + nz * .24, .138, .138, .05, '#8d9395', 9); };
  const plant = (x, z, k) => { const y = g(x, z); S.tube(x, y, z, .14 * k, .19 * k, .33 * k, ['#8a5742', '#5d605c', '#a49a88'][(x * 7 + z * 3 & 3) % 3], 9); for (let i = 0; i < 3; i++) face(x, y + .28 * k, z, .74 * k, .82 * k, i * 1.05, C.leaf), face(x, y + .28 * k, z, .74 * k, .82 * k, i * 1.05 + PI, C.leaf); box(x, z, .26 * k, .26 * k, y + .6); };
  const stool = (x, z, h = .45, col = '#6f4d32') => { const y = g(x, z); S.tube(x, y + h - .04, z, .165, .165, .04, col, 9); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; S.bar([x + cos(a) * .16, y, z + sin(a) * .16], [x + cos(a) * .1, y + h - .04, z + sin(a) * .1], .012, '#33312e', 3); } };
  for (const f of F) {
    const { x, z, w, yaw, nx, nz, kind, board, i } = f, tx = cos(yaw), tz = -sin(yaw), at = (a, d) => [x + tx * a + nx * d, z + tz * a + nz * d], ends = [at(-w / 2, .3), at(w / 2, .3)].map(p => g(...p)), y = max(g(x + nx * .3, z + nz * .3), (ends[0] + ends[1]) / 2) + .05, low = min(...ends) - .15, d = .17, o = w - .24;
    const [px, pz] = at(0, d / 2); S.box(px, low, pz, w - .04, y - low, d, '#77716a', yaw); // a sill evens out the slope
    for (const s of [-1, 1]) { const [a, b] = at(s * (w / 2 - .07), .11); S.box(a, y, b, .14, 2.5, .22, ['#8a5a46', '#5b5f5c', '#b3a896'][i % 3], yaw); }
    const room = { arcade: 'grill', knit: 'shop', den: 'wine' }[kind] || kind, [fx, fz] = at(0, d); face(fx, y, fz, o, 2.45, yaw, L[room]);
    if (kind !== 'shut') lights.push([...at(0, .5), y, nx, nz, 1.25]);
    if (!f.own) continue;
    const [hx, hz] = at(0, .14); S.box(hx, y + 2.45, hz, w - .02, .56, .28, board == null ? '#9b958a' : '#2f2b27', yaw);
    if (board != null) { const [a, b] = at(0, .285), W = min(2.9, w - .3); face(a, y + 2.48, b, W, W * .177, yaw, L.boards[board]); for (const s of [-1, 1]) { const [q, r] = at(s * W * .3, .5); S.bar([a + (q - a) * .9, y + 3.12, b + (r - b) * .2], [q, y + 3.12, r], .012, '#2a2826', 4); bulb(q, y + 3.08, r, .05); } }
    const [ex, ez] = at(0, .24); S.box(ex, y + 3.2, ez, w, .1, .48, '#a9a294', yaw); // the concrete lip between the floors
    if (f.awning) awn(at, w, f.awning, y + 2.44);
    if (kind === 'grill') { const [a, b] = at(w * .4, 0); duct(a, y + 3.35, b, 4.2, nx, nz); const [q, r] = at(-w * .16, d + .02); face(q, y + 1.62, r, 1.05, .46, yaw, L.open); }
    if (i % 5 === 1) { const [a, b] = at(-w * .24, .3); S.box(a, y + 3.42, b, .8, .56, .3, '#cfccc2', yaw); const [q, r] = at(-w * .24, .455); S.geo(new T.CircleGeometry(.21, 12), '#6f6d68', new T.Matrix4().makeRotationY(yaw).setPosition(q, y + 3.7, r)); }
    if (i % 4 === 2) for (const k of [0, 1, 2]) { const [a, b] = at(w / 2 - .5 - k * .25, .33); S.box(a, y + 2.55 + .62, b, .19, .26, .14, '#d9d6cc', yaw); }
    if (kind === 'toast' || kind === 'wine' || kind === 'shop') { const [a, b] = at(w / 2 - .3, .5); plant(a, b, .9 + i % 3 * .22); }
    if (kind === 'noodle' || kind === 'toast') { const [a, b] = at(-w / 2 + .42, .62), q = g(a, b); S.box(a, q, b, .5, .86, .035, '#3a332c', yaw); const [u, v] = at(-w / 2 + .42, .645); face(u, q + .1, v, .46, .7, yaw, L.menu); box(a, b, .4, .25, q + .86); }
    if (kind === 'grill') for (const k of [-.3, 0]) { const [a, b] = at(w * k - .3, .6); stool(a, b, .62, '#8b3a2c'); }
  }

  // ---- tables: [x, z, yaw, seats]
  TABLES.forEach(([x, z, yaw, n], i) => {
    const y = g(x, z), r = n > 2 ? .56 : .34, h = .72; S.tube(x, y + h - .035, z, r, r, .035, ['#7e5a3a', '#3f6d68', '#8d8f8a'][i % 3], 12).tube(x, y, z, .03, .03, h - .04, '#33312e', 6).tube(x, y, z, .24, .22, .03, '#33312e', 10); box(x, z, r * 1.5, r * 1.5, y + h);
    for (let k = 0; k < n; k++) { const a = yaw + (n > 2 ? (k >> 1) * PI + (k % 2 ? .42 : -.42) : k * PI), q = n > 2 ? .92 : .72, X = x + sin(a) * q, Z = z + cos(a) * q; stool(X, Z, .45, ['#6f4d32', '#4c6b58', '#8b3a2c'][(i + k) % 3]); const u = x + sin(a) * r * .55, v = z + cos(a) * r * .55; S.tube(u, y + h, v, .035, .04, .13, '#d9a441', 7).tube(u, y + h + .13, v, .042, .04, .025, '#f7f1e2', 7); }
    S.tube(x, y + h, z, .13, .15, .02, '#ece7db', 10).ball(x, y + h + .03, z, .085, '#a86a35', 7, .5); if (i % 2 === 0) { S.tube(x + .02, y + h, z - .2, .03, .03, .1, '#3a3632', 6); bulb(x + .02, y + h + .14, z - .2, .055); }
  });
  { const [x, z, yaw] = BENCH, y = g(x, z); S.box(x, y + .38, z, 1.5, .05, .38, '#85603f', yaw); for (const s of [-.6, .6]) S.box(x + cos(yaw) * s, y, z - sin(yaw) * s, .06, .38, .32, '#3a3632', yaw); }

  // ---- wires with bulbs from wall to wall, and the red board of the market over the lane
  const across = (s, o) => { const [x, z, ux, uz] = H.R.at(s), r = reach(s, H.L), k = o < 0 ? -r[0] + .1 : min(r[1], 3) - .1; return [x + uz * k, g(x, z) + 4.3 + (s * 1.7 % 1) * .7, z - ux * k]; };
  const n = 26; for (let i = 0; i < n; i++) { const a = across(i * H.L / n, i % 2 ? 1 : -1), b = across((i + 1) * H.L / n, i % 2 ? -1 : 1), m = 6, line = [a]; for (let k = 1; k <= m; k++) { const t = k / m, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.5 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; line.push(q); if (k < m) bulb(q[0], q[1] - .09, q[2], .05); } tubeOf(T, S, line, .008, '#24221e', 3); if (i % 2 === 0) lights.push([(a[0] + b[0]) / 2, (a[2] + b[2]) / 2, g(a[0], a[2]) + 3.6, 0, 0, .9]); }
  for (const s of [H.L * .2, H.L * .83]) { const [x, z, ux, uz] = H.R.at(s), yaw = atan2(ux, uz), y = g(x, z) + 3.15, a = across(s, -1), b = across(s, 1); S.bar([a[0], y + .85, a[2]], [b[0], y + .85, b[2]], .03, '#3b3e40', 5); for (const k of [-.6, .6]) S.bar([x + uz * k, y + .66, z - ux * k], [x + uz * k, y + .85, z - ux * k], .012, '#3b3e40', 4); S.box(x, y - .02, z, 1.78, .7, .1, '#4a1a14', yaw); for (const q of [1, -1]) face(x + ux * q * .056, y + .005, z + uz * q * .056, 1.72, .645, yaw + (q < 0 ? PI : 0), L.hang); }

  for (const [x, y, z] of buildFrame(T, S, H, g)) box(x, z, .42, .42, y + 3);
  const mesh = S.mesh(material, 'market-haebangchon-lane'); mesh.castShadow = false; pack(T, mesh.geometry);
  // rows of the street light map (app-ext/street-glow.js): x, z, y, name, trade, facing x, facing z, lit, strength
  return { mesh, solids, fronts: F, glow: lights.map(([x, z, y, nx, nz, k]) => [x, z, y, '', 0, nx || .7, nz || .7, 1, k * .55]), triangles: S.triangles };
}
/** Normals in bytes, colours and picture places in shorts: 26 bytes a corner in place of 44. Dark linear colours need more than eight bits */
function pack(T, G) {
  const n = G.attributes.normal.array, N = new Int8Array(n.length / 3 * 4), short = (a, k) => new T.BufferAttribute(Uint16Array.from(a, v => Math.round(min(1, max(0, v)) * 65535)), k, true);
  for (let i = 0, k = 0; i < n.length; i += 3, k += 4) for (let j = 0; j < 3; j++) N[k + j] = Math.round(n[i + j] * 127);
  G.setAttribute('normal', new T.BufferAttribute(N, 4, true)); G.setAttribute('uv', short(G.attributes.uv.array, 2)); G.setAttribute('color', short(G.attributes.color.array, 3));
}
