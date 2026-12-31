// Cross sections run from rump to nose (+Z), or from shoulder to sole (-Y).
// Each station sets axis, centre, width radius, depth radius and optional colour.
// Use the slope on either side of a station for continuous lighting through bends.
export function profile(S, vertical, rows, colour, sides = 10, x = 0) {
  const rings = rows.map(([t, m, w, h = w]) =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i * 2 * Math.PI) / sides;
      const u = x + w * Math.cos(a),
        v = m + h * Math.sin(a);
      return vertical ? [u, t, v] : [u, v, t];
    }),
  );
  const normals = rings.map((ring, j) =>
    ring.map((p, i) => {
      if (!rows[j][2]) return vertical ? [0, j ? -1 : 1, 0] : [0, 0, j ? 1 : -1];
      const prev = (rings[j - 1] || ring)[i],
        next = (rings[j + 1] || ring)[i];
      const [a, b, c] = next.map((v, k) => v - prev[k]);
      const [d, e, f] = ring[(i + 1) % sides].map((v, k) => v - ring[(i + sides - 1) % sides][k]);
      const n = [e * c - f * b, f * a - d * c, d * b - e * a];
      return n.map((v) => v / (Math.hypot(...n) || 1));
    }),
  );
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides,
        p = rings[j - 1],
        q = rings[j],
        n = normals[j - 1],
        m = normals[j];
      S.quad(p[i], p[k], q[k], q[i], rows[j][4] || colour, [n[i], n[k], m[k], m[i]]);
    }
}
