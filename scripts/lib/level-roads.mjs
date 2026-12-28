// Ground roads on the 1 m patches of the Han banks, each on one height across its lanes. The 10 m ground of the levee is jagged where two roads of
// different height run side by side, and lay-han-levee.mjs would carry that onto the patches. Every road gets a height profile along its middle:
// the surveyed crest line where it is one (data/hangang/han-levee.json), else the median of the ground there, smoothed over about 25 m.
// roads: { half, pts, bridge }; lines: [half width, x, z, y ...]; at(x, z): ground or NaN; held(x, z): keep that height, 0 to 1.
// loose(x, z): the ground says nothing about the road there, it only runs on between its neighbours, or a number: the lanes are at that height.
// Returns Map(vertex x * 65536 + z -> [height, distance beyond the lanes, below 0 on them]).
const { hypot, floor, round, max, min, abs, ceil } = Math, STEP = 5, MIX = 3;
export function levelRoads(roads, lines, at, held, FADE, loose = () => false) {
  const cell = (m, x, z, o) => { const k = floor(x / 20) + ',' + floor(z / 20); (m.get(k) || m.set(k, []).get(k)).push(o); }, near = (m, x, z) => { const o = [], i = floor(x / 20), j = floor(z / 20); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...m.get((i + a) + ',' + (j + b)) || []); return o; };
  const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return [hypot(x - a - u * t, z - b - v * t), t]; };
  const crest = new Map(), ends = new Map(); for (const l of lines) for (let i = 4; i < l.length; i += 3) cell(crest, (l[i] + l[i - 3]) / 2, (l[i + 1] + l[i - 2]) / 2, [l[i - 3], l[i - 2], l[i], l[i + 1], l[i - 1], l[i + 2]]);
  for (const { pts: p, bridge } of roads) if (bridge) for (const i of [0, p.length - 2]) cell(ends, p[i], p[i + 1], [p[i], p[i + 1]]);
  const nodes = new Map(), pieces = [], node = (x, z, half) => { // one node where roads meet
    const k = round(x * 2) + ',' + round(z * 2); let q = nodes.get(k);
    if (!q) { const y = at(x, z), on = near(crest, x, z).map(s => [...seg(x, z, ...s), s]).filter(s => s[0] < .8).map(([, t, s]) => s[4] + (s[5] - s[4]) * t); nodes.set(k, q = { x, z, y, base: y, line: on.length ? on.reduce((a, b) => abs(b - y) < abs(a - y) ? b : a) : null, pin: held(x, z), half, e: [] }); if (near(ends, x, z).some(([a, b]) => hypot(a - x, b - z) < 3)) q.pin = 1; }
    q.half = max(q.half, half); return q; };
  for (const { pts: p, half, bridge } of roads) { if (bridge) continue; let last = null; for (let i = 0; i < p.length; i += 2) {
    const A = i ? [p[i - 2], p[i - 1]] : [p[0], p[1]], n = i ? max(1, ceil(hypot(p[i] - A[0], p[i + 1] - A[1]) / STEP)) : 1;
    for (let k = i ? 1 : n; k <= n; k++) { const q = node(A[0] + (p[i] - A[0]) * k / n, A[1] + (p[i + 1] - A[1]) * k / n, half); if (!Number.isFinite(q.y)) { last = null; continue; } if (last && last !== q) { last.e.push(q); q.e.push(last); pieces.push([last, q, half]); } last = q; } } }
  const all = [...nodes.values()].filter(q => Number.isFinite(q.y));
  // median of the ground over four steps each way along the roads
  for (const q of all) { if (q.line !== null) { q.want = q.line; continue; } const lane = loose(q.x, q.z); if (typeof lane === 'number') { q.want = q.line = lane; continue; } const seen = new Set([q]); let ring = [q]; for (let k = 0; k < 4; k++) { const next = []; for (const o of ring) for (const m of o.e) if (!seen.has(m)) { seen.add(m); next.push(m); } ring = next; } const h = [...seen].filter(o => o.line !== null || !loose(o.x, o.z) || o === q).map(o => o.line ?? o.base).sort((a, b) => a - b); q.want = h[h.length >> 1]; }
  for (const q of all) { q.y = q.want + (q.base - q.want) * q.pin; q.w = q.pin > .99 ? Infinity : q.line !== null ? 1.5 : loose(q.x, q.z) ? .001 : .12 + q.pin; q.goal = q.y; }
  for (let n = 0; n < 400; n++) for (const q of all) if (q.w < Infinity && q.e.length) { let s = 0; for (const m of q.e) s += m.y; q.y = (q.goal * q.w + s / q.e.length) / (q.w + 1); }
  // the nearer of two roads side by side has the vertex, over MIX metres between them they are joined
  const best = new Map();
  for (const [a, b, half] of pieces) { const R = half + 1 + FADE;
    for (let x = ceil(min(a.x, b.x) - R); x <= max(a.x, b.x) + R; x++) for (let z = ceil(min(a.z, b.z) - R); z <= max(a.z, b.z) + R; z++) {
      const [d, t] = seg(x, z, a.x, a.z, b.x, b.z), e = d - half - 1; if (e > FADE) continue; const y = a.y + (b.y - a.y) * t, k = x * 65536 + z; let l = best.get(k); if (!l) best.set(k, l = []);
      const same = l.findIndex(o => abs(o[1] - y) < .25); if (same < 0) l.push([e, y]); else if (e < l[same][0]) l[same] = [e, y]; } }
  const out = new Map();
  for (const [k, l] of best) { const e0 = min(...l.map(o => o[0])); let s = 0, w = 0; for (const [e, y] of l) { const f = max(0, 1 - (e - e0) / MIX) ** 2; s += y * f; w += f; } out.set(k, [s / w, e0]); }
  return out;
}
