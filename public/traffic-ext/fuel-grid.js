// The binary stores signed int32 decimetres, so either kilometre
// coordinate is within ±214749. Pack both into an exact JS integer.
const cell = (x, z) => x * 524288 + z;

export function fuelGrid({s, n}, stride) {
  const heads = new Map();
  // One-based links, zero for end of chain. Prepend backwards so ties
  // in a tile keep file order without an array for each sparse tile.
  const next = n <= 65535 ? new Uint16Array(n) : new Uint32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const k = cell(Math.floor(s[i * stride] / 1000), Math.floor(s[i * stride + 1] / 1000));
    next[i] = heads.get(k) || 0;
    heads.set(k, i + 1);
  }

  function nearby(x, z, visit) {
    const X = Math.floor(x / 1000), Z = Math.floor(z / 1000);
    for (let a = X - 2; a <= X + 2; a++) {
      for (let b = Z - 2; b <= Z + 2; b++) {
        for (let id = heads.get(cell(a, b)); id; id = next[id - 1]) visit(id - 1);
      }
    }
  }

  function nearest(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    let best = -1, distance = 1e9;
    function consider(i) {
      const offset = i * stride;
      if (s[offset + 6]) return; // charging bay
      const dx = s[offset] - x, dz = s[offset + 1] - z;
      if (Math.abs(dx) > distance || Math.abs(dz) > distance) return;
      const d = Math.hypot(dx, dz);
      if (d < distance || (d === distance && i < best)) {
        best = i;
        distance = d;
      }
    }
    // No unvisited tile can be closer than 2 km. For remote islands
    // and sparse inland areas retain the unbounded service lookup.
    if (Math.abs(x) < 1e9 && Math.abs(z) < 1e9) nearby(x, z, consider);
    if (distance >= 2000) for (let i = 0; i < n; i++) consider(i);
    return best < 0 ? null : {x: s[best * stride], z: s[best * stride + 1], d: distance};
  }

  return {nearby, nearest};
}
