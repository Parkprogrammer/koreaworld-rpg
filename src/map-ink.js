// All coordinates and line widths are in metres. The same painter runs on
// an independent canvas in older browsers and in a worker elsewhere.
export function paintStreets(g, { x, z, half, ppm, fly, roads, links, holes, overview, tiles }) {
  const { min, max } = Math;
  const groups = new Map(),
    shapes = [new Path2D(), new Path2D()];
  const dim = half * 2,
    range = half / ppm + 30;
  if (g.canvas.width !== dim) g.canvas.width = g.canvas.height = dim;
  g.setTransform(ppm, 0, 0, ppm, half - x * ppm, half - z * ppm);
  g.clearRect(x - range, z - range, range * 2, range * 2);
  g.lineCap = g.lineJoin = 'round';
  function road(c, w) {
    if (!groups.has(c)) groups.set(c, new Map());
    const group = groups.get(c),
      width = max(w || 4, 1.9 / ppm);
    if (!group.has(width)) group.set(width, new Path2D());
    return group.get(width);
  }
  function surface() {
    for (const c of [8, 7, 6, 5, 4, 3, 2, 1, 0]) {
      const group = groups.get(c);
      if (!group) continue;
      for (const casing of [true, false]) {
        g.strokeStyle = casing
          ? c <= 1
            ? '#c99a2e'
            : c >= 6
            ? '#b6ad98'
            : '#b9b8b0'
          : c >= 6 && c <= 7
          ? '#fff9e7'
          : roads[c];
        for (const [w, path] of group) {
          g.lineWidth = w + (casing ? (c >= 5 ? 1.3 : 2) / ppm : 0);
          g.stroke(path);
        }
      }
    }
    groups.clear();
  }
  function flat(r) {
    const path = road(r[0], r[1]);
    path.moveTo(r[2], r[3]);
    for (let j = 4; j < r.length; j += 2) path.lineTo(r[j], r[j + 1]);
  }
  // The coarse network is only a backdrop for missing streamed tiles.
  if (holes.length) {
    overview.forEach(flat);
    g.save();
    g.beginPath();
    for (const box of holes) g.rect(...box);
    g.clip();
    surface();
    g.restore();
  }
  // Surface links and ramps are separate from the streamed lot outlines.
  links.forEach(flat);
  for (const data of tiles) {
    for (let i = 0; i < data.length; ) {
      const c = data[i++],
        w = data[i++],
        end = i + 1 + data[i];
      i++;
      const ax = data[i++],
        az = data[i++],
        bx = data[i++],
        bz = data[i++];
      if (
        ax > x + range ||
        bx < x - range ||
        az > z + range ||
        bz < z - range ||
        (fly && (c > 4 || (c < 0 && min(bx - ax, bz - az) * ppm < 3)))
      ) {
        i = end;
        continue;
      }
      const path = c < 0 ? shapes[-1 - c] : road(c, w);
      path.moveTo(data[i++], data[i++]);
      while (i < end) path.lineTo(data[i++], data[i++]);
      if (c < 0) path.closePath();
    }
  }
  for (const i of [0, 1]) {
    g.fillStyle = i ? '#acc7d9' : '#b9c2c9';
    g.strokeStyle = i ? '#7899af' : '#a0aab4';
    g.lineWidth = 1.2 / ppm;
    g.fill(shapes[i]);
    g.stroke(shapes[i]);
  }
  surface();
}
