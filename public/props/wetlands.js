// [BLDG-A] V84 coastal wetlands (gpu-a shots-1214-z Suncheonman 34.8870,127.5090: open grass where the reed beds, the tidal flat, the
//   boardwalks and the entrance are). Data public/props/wetlands-data.js (scripts/bake-wetlands.mjs: OSM ODbL wetland, tidal flat, water,
//   way, channel, path, park and car park shapes). Everything drawn on them is generic and estimated: no names, no real marks.
//   reeds (mesh wetland-reeds, DC +1): a straw coloured tapered clump (radius REED_R s, height 1.5 to 2.2 m) on wetGrid's REED_STEP m
//     hashed grid in the marsh rings, off tidal flats, water and mapped ways; the clumps overlap into one field
//   boxes (mesh wetland-boxes, DC +1):
//     mud: dark wet grey-brown tiles (MUD_STEP m, a little turned) on the tidal flat rings
//     channels: dark water strips CH_W m wide along the tidal channel lines
//     boardwalks: along the OSM wooden or bridge paths, a 2.4 m timber deck BOARD_Y m over the ground on legs, posts every piece and two
//       hand rails
//     entrance (estimated place): a small ticket booth (pale walls, a dark window band towards the car park, a flat roof with an overhang)
//       and granite plaza tiles around it
//     car parks: asphalt tiles and white stall lines (2.5 x 5 m stalls in two-row bays with a 6 m aisle, along the ring's long axis) in the
//       OSM amenity=parking rings
//   Items go to the chunk they stand in; reeds, mud, plaza and car park tiles inside a chunk building or on a road (class 6 or less) are
//   left out. Regional chunks only. No collider, no night light
// Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it by URL and calls make(L).create(o)
import { WETLANDS } from './wetlands-data.js';
export const REED_STEP = 6, MUD_STEP = 12, PATH_CLR = 3, REED_R = 3.4, CH_W = 8, BOARD_Y = 0.6, SINK = 0.3;

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const bb = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
const prep = new WeakMap();
const shapes = row => {
  if (!prep.has(row)) { const R = L => L.map(f => ({ f, b: bb(f) })); prep.set(row, { marsh: R(row[1]), flats: R(row[2]), water: R(row[3]), ways: R(row[4]) }); }
  return prep.get(row);
};
const inAny = (x, z, L) => L.some(P => P.b[0] <= x && x <= P.b[2] && P.b[1] <= z && z <= P.b[3] && pipF(x, z, P.f));
const nearWay = (x, z, L, r) => L.some(P => x > P.b[0] - r && x < P.b[2] + r && z > P.b[1] - r && z < P.b[3] + r && (() => { for (let i = 0; i + 3 < P.f.length; i += 2) if (segD(x, z, P.f[i], P.f[i + 1], P.f[i + 2], P.f[i + 3]) < r) return true; return false; })());
// reeds and mud of one site in the box [x0, x1) x [z0, z1): [x, z, size, mud 0 | 1] (the bake counts with it too)
export function* wetGrid(row, x0, z0, x1, z1) {
  const S = shapes(row);
  for (const P of S.marsh) {
    const gx0 = Math.floor(Math.max(P.b[0], x0) / REED_STEP), gx1 = Math.floor(Math.min(P.b[2], x1) / REED_STEP), gz0 = Math.floor(Math.max(P.b[1], z0) / REED_STEP), gz1 = Math.floor(Math.min(P.b[3], z1) / REED_STEP);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const x = (gx + 0.15 + 0.7 * hash(gx, gz)) * REED_STEP, z = (gz + 0.15 + 0.7 * hash(gz + 7, gx + 3)) * REED_STEP;
      if (x < x0 || x >= x1 || z < z0 || z >= z1 || !pipF(x, z, P.f) || inAny(x, z, S.flats) || inAny(x, z, S.water) || nearWay(x, z, S.ways, PATH_CLR)) continue;
      yield [x, z, 0.75 + 0.5 * hash(gx * 5 + 1, gz * 3 + 2), 0];
    }
  }
  for (const P of S.flats) {
    const gx0 = Math.floor(Math.max(P.b[0], x0) / MUD_STEP), gx1 = Math.floor(Math.min(P.b[2], x1) / MUD_STEP), gz0 = Math.floor(Math.max(P.b[1], z0) / MUD_STEP), gz1 = Math.floor(Math.min(P.b[3], z1) / MUD_STEP);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const x = (gx + 0.5) * MUD_STEP, z = (gz + 0.5) * MUD_STEP;
      if (x < x0 || x >= x1 || z < z0 || z >= z1 || !pipF(x, z, P.f) || inAny(x, z, S.water) || nearWay(x, z, S.ways, PATH_CLR)) continue;
      yield [x, z, hash(gx + 11, gz + 5), 1];
    }
  }
}

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const REED = lin([0.74, 0.62, 0.38]), REED2 = lin([0.62, 0.54, 0.32]), MUD = lin([0.3, 0.27, 0.23]), MUD2 = lin([0.36, 0.32, 0.27]), WATER = lin([0.2, 0.25, 0.27]),
    WOOD = lin([0.52, 0.38, 0.25]), POST = lin([0.4, 0.29, 0.2]), WALL = lin([0.86, 0.85, 0.8]), GLASS = lin([0.18, 0.22, 0.26]), ROOF = lin([0.32, 0.34, 0.36]),
    GRANITE = lin([0.7, 0.68, 0.64]), ASPH = lin([0.26, 0.27, 0.28]), LINE = lin([0.9, 0.9, 0.88]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const D2R = PI / 180, inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { reeds: [{ x, y, z, yaw, s, col }], boxes: [...] }, record wetSteps.last
  function* wetSteps({ tx, tz, bAt, rd, H, W = WETLANDS }) {
    const reeds = [], boxes = [], st = { reeds: 0, mud: 0, channel: 0, board: 0, booth: 0, plaza: 0, lot: 0, lines: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const free = (x, z) => !inB(x, z) && !rd(x, z, 0.3, 6);
    const x0 = tx * 500, z0 = tz * 500;
    // a flat ground tile of half size r: its top 3 cm over the highest corner, its foot 10 cm under the lowest
    const tile = (x, z, r, yaw, col) => { let lo = H(x, z), hi = lo; for (const [u, v] of [[r, r], [r, -r], [-r, r], [-r, -r]]) { const g = H(x + u, z + v); lo = Mmin(lo, g); hi = Mmax(hi, g); } boxes.push({ x, y: (hi + 0.03 + lo - 0.1) / 2, z, yaw, s: [2 * r + 0.02, hi - lo + 0.13, 2 * r + 0.02], col }); };
    for (const row of W) {
      yield;
      const [, , , , , chans, boards, [bx, bz, byaw], pave, lots] = row;
      // reeds and mud
      for (const [x, z, k, m] of wetGrid(row, x0, z0, x0 + 500, z0 + 500)) {
        if (!free(x, z)) { st.skipped++; continue; }
        if (m) { tile(x, z, MUD_STEP / 2 + 0.2, (k - 0.5) * 0.3, k < 0.5 ? MUD : MUD2); st.mud++; }
        else { const g = H(x, z), h = 1.5 + 0.7 * (k - 0.75) / 0.5; reeds.push({ x, y: g - SINK, z, yaw: k * 9, s: [REED_R * k, h + SINK, REED_R * k], col: k < 1 ? REED : REED2 }); st.reeds++; }
      }
      // tidal channels: one strip per piece of at most 8 m, in the chunk of its middle
      const pieces = (Lx, step, fn) => { for (let i = 0; i + 3 < Lx.length; i += 2) { const ax = Lx[i], az = Lx[i + 1], bx2 = Lx[i + 2], bz2 = Lx[i + 3], l = Mhypot(bx2 - ax, bz2 - az), n = Math.max(1, Math.ceil(l / step)); for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n; fn(ax + (bx2 - ax) * t0, az + (bz2 - az) * t0, ax + (bx2 - ax) * t1, az + (bz2 - az) * t1, l / n); } } };
      for (const C of chans) pieces(C, 8, (ax, az, bx2, bz2, l) => {
        const cx = (ax + bx2) / 2, cz = (az + bz2) / 2; if (!inC(cx, cz, tx, tz)) return;
        const ux = (bx2 - ax) / (l || 1), uz = (bz2 - az) / (l || 1), w = CH_W / 2;
        let lo = H(cx, cz), hi = lo; for (const [px, pz] of [[ax, az], [bx2, bz2]]) for (const s of [-w, w]) { const g = H(px - uz * s, pz + ux * s); lo = Mmin(lo, g); hi = Mmax(hi, g); }
        boxes.push({ x: cx, y: (hi + 0.04 + lo - 0.1) / 2, z: cz, yaw: Matan2(-(bz2 - az), bx2 - ax), s: [l + 1, hi - lo + 0.14, CH_W], col: WATER }); st.channel++;
      });
      // boardwalks
      for (const B of boards) pieces(B, 3, (ax, az, bx2, bz2, l) => {
        const cx = (ax + bx2) / 2, cz = (az + bz2) / 2; if (!inC(cx, cz, tx, tz)) return;
        const yaw = Matan2(-(bz2 - az), bx2 - ax), ux = (bx2 - ax) / (l || 1), uz = (bz2 - az) / (l || 1), nx = -uz, nz = ux, g = Mmax(H(ax, az), H(bx2, bz2), H(cx, cz)), dy = g + BOARD_Y;
        boxes.push({ x: cx, y: dy, z: cz, yaw, s: [l + 0.05, 0.12, 2.4], col: WOOD });
        for (const s of [-1, 1]) {
          boxes.push({ x: cx + nx * s * 1.15, y: dy + 0.95, z: cz + nz * s * 1.15, yaw, s: [l + 0.05, 0.08, 0.1], col: WOOD });
          boxes.push({ x: ax + nx * s * 1.15, y: dy + 0.5, z: az + nz * s * 1.15, yaw, s: [0.12, 1, 0.12], col: POST });
          boxes.push({ x: ax + nx * s * 0.9, y: (g - SINK + dy) / 2, z: az + nz * s * 0.9, yaw, s: [0.16, dy - g + SINK, 0.16], col: POST });
        }
        st.board++;
      });
      // entrance: ticket booth and plaza
      if (inC(bx, bz, tx, tz)) {
        const yaw = byaw * D2R, g = H(bx, bz), fx = Msin(yaw), fz = Mcos(yaw);
        // local frame: the window side faces (fx, fz)
        const put = (f, s, y, w, h, d, col) => boxes.push({ x: bx + fx * f + fz * s, y: g + y, z: bz + fz * f - fx * s, yaw, s: [w, h, d], col });
        put(0, 0, 1.3 - SINK / 2, 3.2, 2.6 + SINK, 2.4, WALL);
        put(1.21, 0, 1.45, 2.4, 0.9, 0.04, GLASS);
        put(1.3, 0, 0.95, 2.6, 0.06, 0.3, WALL);
        put(0.3, 0, 2.7, 4, 0.22, 3.6, ROOF);
        st.booth++;
      }
      for (let i = 0; i < pave.length; i += 2) {
        const x = pave[i], z = pave[i + 1]; if (!inC(x, z, tx, tz)) continue;
        if (!free(x, z)) { st.skipped++; continue; }
        tile(x, z, 2, byaw * D2R, GRANITE); st.plaza++;
      }
      // car parks: asphalt tiles and stall lines on the ring's long axis
      for (const P of lots) {
        const n = P.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[2 * i]; cz += P[2 * i + 1]; } cx /= n; cz /= n;
        let sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
        const th = 0.5 * Matan2(2 * sxz, sxx - szz), ux = Mcos(th), uz = Msin(th), yaw = Matan2(-uz, ux);
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz, u = dx * ux + dz * uz, v = -dx * uz + dz * ux; u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v); }
        const at = (u, v) => [cx + ux * u - uz * v, cz + uz * u + ux * v];
        for (let u = Mfloor(u0 / 4) * 4 + 2; u < u1; u += 4) for (let v = Mfloor(v0 / 4) * 4 + 2; v < v1; v += 4) {
          const [x, z] = at(u, v); if (!inC(x, z, tx, tz) || !pipF(x, z, P)) continue;
          if (!free(x, z)) { st.skipped++; continue; }
          tile(x, z, 2, yaw, ASPH); st.lot++;
        }
        // bays: [stall 5 m, stall 5 m, aisle 6 m] across v, a line every 2.5 m along u, 1.5 m in from the ring
        for (let vb = v0 + 1.5; vb + 10 <= v1 - 1.5; vb += 16) for (let u = u0 + 1.5; u <= u1 - 1.5; u += 2.5) for (const vm of [vb + 2.5, vb + 7.5]) {
          const [x, z] = at(u, vm); if (!inC(x, z, tx, tz) || !pipF(x, z, P)) continue;
          const [ax, az] = at(u, vm - 2.3), [ex, ez] = at(u, vm + 2.3); if (!pipF(ax, az, P) || !pipF(ex, ez, P) || !free(x, z)) continue;
          // over the asphalt tiles under it (their tops are 3 cm over their highest corner)
          const hi = Mmax(H(x, z), H(ax, az), H(ex, ez), H(x + 2, z + 2), H(x - 2, z - 2), H(x + 2, z - 2), H(x - 2, z + 2));
          boxes.push({ x, y: hi + 0.045, z, yaw, s: [0.12, 0.02, 4.8], col: LINE }); st.lines++;
        }
      }
    }
    wetSteps.last = st;
    return { reeds, boxes };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { reeds: [], boxes: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* wetSteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    // chunks within 900 m of a site's shapes (its booth or any marsh, tidal flat or car park ring)
    const boxOf = row => { if (!row.bb) { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const L of [row[1], row[2], row[9]]) for (const f of L) { const b = bb(f); x0 = Mmin(x0, b[0]); z0 = Mmin(z0, b[1]); x1 = Mmax(x1, b[2]); z1 = Mmax(z1, b[3]); } row.bb = [x0, z0, x1, z1]; } return row.bb; };
    const near = ctx => WETLANDS.some(row => { const [x0, z0, x1, z1] = boxOf(row), cx = (ctx.tx + 0.5) * 500, cz = (ctx.tz + 0.5) * 500; return Mhypot(Mmax(x0 - cx, 0, cx - x1), Mmax(z0 - cz, 0, cz - z1)) < 900; });
    // reed clump: a tapered 7-sided column (radius 1 at the foot, 0.55 at the top, height 1)
    const reedGeo = new THREE.CylinderGeometry(0.55, 1, 1, 7, 1).translate(0, 0.5, 0);
    const reeds = createStreetProps({
      ...o, geometry: mergeParts([[reedGeo, [1, 1, 1]]]), maxCount: 9000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).reeds : []; }, write,
    });
    reeds.mesh.name = 'wetland-reeds';
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 9000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'wetland-boxes';
    return {
      mesh: reeds.mesh, get items() { return reeds.items; }, get reeds() { return reeds; }, get boxes() { return boxes; },
      get busy() { return reeds.busy || boxes.busy; },
      update(t, p) { reeds.update(t, p); boxes.update(t, p); },
      dispose() { reeds.dispose(); boxes.dispose(); cache.clear(); },
    };
  };
  return { wetSteps, wet: o => run(wetSteps(o)), create };
}
