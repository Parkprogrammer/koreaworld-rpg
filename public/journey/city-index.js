// North-south sorted references. Use the largest radius for an exact candidate
// window, then check squared distance. Stable ties follow the original data order.
// A region outside its own radius can still mask a farther atlas centre.
// Supplemental town centres only participate inside their smaller circles.
const TOWN_RADIUS_M = 2000;
export function latitudeIndex(rows, places, owners = rows) {
  let span = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    span = Math.max(span, row.r ?? row.rM);
  }
  // Sort small integer indices so coordinates stay on the original spot objects.
  const Index = rows.length <= 65536 ? Uint16Array : Uint32Array;
  const order = new Index(rows.length);
  for (let i = 0; i < order.length; i++) order[i] = i;
  order.sort((a, b) => rows[a].z - rows[b].z);
  return (x, z) => {
    let lo = 0, hi = rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (rows[order[mid]].z < z - span) lo = mid + 1;
      else hi = mid;
    }
    let best = -1, min = Infinity;
    for (let i = lo; i < rows.length; i++) {
      const j = order[i], p = rows[j];
      if (p.z > z + span) break;
      const dx = p.x - x, dz = p.z - z;
      const d = dx * dx + dz * dz;
      if (places && d >= p.r * p.r) continue;
      if (!places && p.rM === TOWN_RADIUS_M && d >= TOWN_RADIUS_M ** 2) continue;
      if (d < min || (d === min && j < best)) {
        min = d;
        best = j;
      }
    }
    if (best < 0) return null;
    const radius = rows[best].r ?? rows[best].rM;
    return min < radius * radius ? owners[best] : null;
  };
}
