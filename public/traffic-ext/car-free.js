// [BLDG-A] V64 car-free downtown streets (gpu-a shots-1213-y Dongseong-ro 1): OSM pedestrian and living streets inside estimated
// downtown circles (car-free.json, scripts/bake-car-free-streets.mjs) that the national road tiles carry as car roads. src/traffic
// flags the regional graph edges that run along them (e.cf): no car spawns on one or turns into one, buses keep their routes, and no
// parked car stands on them. The graph is built as before (V64 first cut the spans out of the ways, which renumbered every regional
// edge and reshuffled the hashed choices of all traffic, e.g. Seomyeon bus stop calls). Out of the bundle, loaded with regional.js.
//   piece along a car-free line: pieces of PIECE m or less; car-free when its middle and both ends are within NEAR m of one car-free
//   line segment and it runs within 30 degrees of it (a crossing road stays open); an edge is car-free when half its length is
//   parked car spot: within PARK m of a car-free line (the street and its kerbs)
// [BLDG-A] V80 + rail yards (gpu-a shots-1214-u Iksan 35.9400,126.9460: cars driving and parked across twelve station tracks): road
//   pieces of the national road tiles that cross 3 or more ground tracks at grade (rail-yards.json, scripts/bake-rail-yard-roads.mjs).
//   An edge with any piece along one is car-free (not half: such a piece is a short stretch of a longer road); no parked car within PARK m
export const NEAR = 6, PIECE = 8, PARK = 7, COS = Math.cos(Math.PI / 6);
const CELL = 50;
const lineIndex = rows => {
  const S = [], G = new Map();
  for (const r of rows || []) for (let i = 1; i + 3 < r.length; i += 2) {
    const s = [r[i], r[i + 1], r[i + 2], r[i + 3]], id = S.push(s) - 1;
    for (let gx = Math.floor((Math.min(s[0], s[2]) - PARK) / CELL); gx <= Math.floor((Math.max(s[0], s[2]) + PARK) / CELL); gx++)
      for (let gz = Math.floor((Math.min(s[1], s[3]) - PARK) / CELL); gz <= Math.floor((Math.max(s[1], s[3]) + PARK) / CELL); gz++) { const k = gx + ',' + gz; (G.get(k) || G.set(k, []).get(k)).push(id); }
  }
  return { S, segsAt: (x, z) => G.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [] };
};
export function createCarFree(data, yards = null) {
  const { S, segsAt } = lineIndex(data?.w), Y = lineIndex(yards?.w);
  const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L)); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
  // within m of any car-free line
  const near = (x, z, m) => segsAt(x, z).some(i => segD(x, z, S[i]) < m);
  // the piece (ax, az)-(bx, bz) runs along one car-free segment
  const alongIn = ({ S, segsAt }, ax, az, bx, bz) => {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az) || 1;
    return segsAt(mx, mz).some(i => { const s = S[i], l = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1; return Math.abs(((bx - ax) * (s[2] - s[0]) + (bz - az) * (s[3] - s[1])) / (L * l)) > COS && segD(mx, mz, s) < NEAR && segD(ax, az, s) < NEAR && segD(bx, bz, s) < NEAR; });
  };
  const along = (ax, az, bx, bz) => alongIn({ S, segsAt }, ax, az, bx, bz);
  // an edge's flat points [x0, z0, x1, z1, ...] run along car-free lines for at least half their length (pieces of PIECE m or less)
  // [BLDG-A] V80 any piece of the edge along a rail-yard piece
  const edgeYard = P => {
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / PIECE));
      for (let k = 0; k < n; k++) { const x0 = ax + (bx - ax) * k / n, z0 = az + (bz - az) * k / n, x1 = ax + (bx - ax) * (k + 1) / n, z1 = az + (bz - az) * (k + 1) / n; if (Y.segsAt((x0 + x1) / 2, (z0 + z1) / 2).length && alongIn(Y, x0, z0, x1, z1)) return 1; }
    }
    return 0;
  };
  const edgeCarFree = P => {
    if (Y.S.length && edgeYard(P)) return 1;
    if (!segsAt(P[0], P[1]).length && !segsAt(P[P.length - 2], P[P.length - 1]).length && !segsAt((P[0] + P[P.length - 2]) / 2, (P[1] + P[P.length - 1]) / 2).length) return 0;
    let L = 0, A = 0;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / PIECE));
      for (let k = 0; k < n; k++) { L += l / n; if (along(ax + (bx - ax) * k / n, az + (bz - az) * k / n, ax + (bx - ax) * (k + 1) / n, az + (bz - az) * (k + 1) / n)) A += l / n; }
    }
    return L > 0 && A >= L * 0.5 ? 1 : 0;
  };
  const nearYard = (x, z, m) => Y.segsAt(x, z).some(i => segD(x, z, Y.S[i]) < m);
  return { segs: S.length, yards: Y.S.length, near, along, edgeYard, edgeCarFree, parkOk: (x, z) => !near(x, z, PARK) && !nearYard(x, z, PARK) };
}
// the data next to this module (browser: fetch; node tests: the file)
export async function loadCarFree() {
  const u = new URL('car-free.json', import.meta.url), uy = new URL('rail-yards.json', import.meta.url);
  if (u.protocol === 'file:') { const fs = await import('node:fs'); return createCarFree(JSON.parse(fs.readFileSync(u, 'utf8')), fs.existsSync(uy) ? JSON.parse(fs.readFileSync(uy, 'utf8')) : null); }
  const get = v => fetch(v).then(r => (r.ok ? r.json() : null), () => null);
  const [a, b] = await Promise.all([get(u), get(uy)]); return createCarFree(a, b);
}
