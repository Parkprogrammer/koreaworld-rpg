// Overhead wires of the alley poles: the spans from pole to pole and the service drops to the houses. src/street-poles.js places the
// poles, asks lay() for each of them while a chunk is laid out, and hands the shown ones to fill(). Everything is one line mesh.
// p: { x, y, z, yaw, tr, prev, at(x, z) = buildings near a point: { x0, z0, x1, z1, top, pts } }. The arm of a pole points along yaw.
// The pole is the 14 m one (see app-ext/road-models.js): 22.9 kV on the arm at 10.9 m, the low voltage rack at 7.9 to 8.4 m and the
// telecom bundles under it. Telecom cable must hang 5 m or more above an alley, and at least 0.6 m under the low voltage lines
// (KEPCO training centre, koreascience.kr/article/CFKO200703977435914.pdf, tables 4 and 5). Seoul had 62.2 % of its lines
// underground at the end of 2024 (mediahub.seoul.go.kr/archives/2012616); the alleys are most of the rest.
// A telecom line there is a bundle: a steel strand with cable upon cable lashed to it, some of them hanging loose. A screen line is one
// pixel wide and fades with distance (lib/thin-line.js), so a bundle is drawn as its cables, side by side: solid black from a few
// metres off, single cables close up. How many cables, where drops meet a wall and which house has one are estimates (추정).
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
}
const hit = (p, x, y, z) => p.at(x, z).some(b => b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(x, z, b.pts));

// [along the arm, height, share of the sag]: earth wire, three phases, three low voltage lines. Places of the insulators of the model.
export const POWER = [[0, 11.77, .7], [-.8, 10.9, 1], [.8, 10.9, 1], [.4, 10.9, 1], [.24, 8.42, .8], [.24, 8.18, .9], [.24, 7.94, 1]];
// [along the arm, height, share of the sag, cables at least, and at most as many again]. The first cables carry the far view.
export const BUNDLES = [[.3, 6.35, .55, 9, 6], [-.27, 6.05, .4, 5, 5]];
const SAG = .03, SEG = 6, FAR = 4, NEAR = 130;

function put(out, at, n) { for (let k = 0; k < n * 2; k++) out.push(...at((k + 1 >> 1) / n)); }
/** the wires from pole q to pole p: [seen from afar, more of them close up], or null when a building is in the way */
export function span(q, p) {
  const L = Math.hypot(p.x - q.x, p.z - q.z), far = [], near = [], turned = Math.cos(p.yaw - q.yaw) < 0;
  if (hit(p, (p.x + q.x) / 2, -Infinity, (p.z + q.z) / 2)) return null;
  // Poles on opposite sides of a corner face each other: the outer phases change places rather than cross.
  const wire = (e, h, f, dx = 0, dy = 0) => {
    const g = turned && Math.abs(e) === .8 ? -e : e, ax = q.x + Math.cos(q.yaw) * (e + dx), az = q.z - Math.sin(q.yaw) * (e + dx), bx = p.x + Math.cos(p.yaw) * (g + dx), bz = p.z - Math.sin(p.yaw) * (g + dx);
    return t => [ax + (bx - ax) * t, q.y + (p.y - q.y) * t + h + dy - 4 * SAG * L * f * t * (1 - t), az + (bz - az) * t];
  };
  const free = at => { for (let k = 1; k < 12; k++) if (hit(p, ...at(k / 12))) return false; return true; };
  for (const [i, [e, h, f]] of POWER.entries()) {
    const at = wire(e, h, f);
    if (free(at)) put(far, at, SEG); else if (i < 3) return null; // the high voltage needs a clear way, or there is no line here
  }
  for (const [e, h, f, least, more] of BUNDLES) {
    if (!free(wire(e, h, f))) continue;
    const n = least + Math.floor(hash(q.x + p.x + e, q.z + p.z) * (more + 1));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = .038 * Math.sqrt((i * .618 + .1) % 1), loose = i > FAR && i % 4 === 1 ? .1 + .3 * hash(p.x + i, p.z) : 0;
      put(i < FAR ? far : near, wire(e, h, f + loose * Math.min(1, 25 / L), Math.cos(a) * r, Math.sin(a) * r - loose * .1), SEG);
    }
  }
  return [new Float32Array(far), new Float32Array(near)];
}

/** the drops from a pole to the walls of the nearest houses (five at most, within 18 m): power from the rack, telephone and cable
 *  from the bundle under it. Buildings over seven floors take their lines underground. */
export function drops(p) {
  const around = new Set(), hits = [], far = [], near = [];
  for (let i = 0; i < 9; i++) for (const b of p.at(p.x + (i % 3 - 1) * 18, p.z + Math.floor(i / 3) * 18 - 18)) around.add(b);
  for (const { pts, top } of around) {
    if (top <= p.y + 3 || top >= p.y + 24) continue;
    let m = [18];
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const ex = pts[i] - pts[j], ez = pts[i + 1] - pts[j + 1], t = Math.max(0, Math.min(1, ((p.x - pts[j]) * ex + (p.z - pts[j + 1]) * ez) / (ex * ex + ez * ez || 1)));
      const x = pts[j] + ex * t - p.x, z = pts[j + 1] + ez * t - p.z, d = Math.hypot(x, z);
      if (d < m[0]) m = [d, x, z, Math.min(top - p.y - .4, 5.2 + hash(x, z) * 1.8)];
    }
    if (m[0] > 1 && m[0] < 18) hits.push(m);
  }
  hits.sort((a, b) => a[0] - b[0]).slice(0, 5).forEach(([d, x, z, h]) => {
    const wire = (from, to, aside) => t => [p.x + x * t - z / d * aside * t, p.y + from + (to - from) * t - Math.min(1.6, d * .11) * t * (1 - t), p.z + z * t + x / d * aside * t];
    const main = wire(7.94, h, 0), low = Math.max(2.4, h - .45);
    // a house in between, higher than the wire
    if ([.2, .4, .6, .8, .95].some(t => hit(p, ...main(t)))) return;
    put(far, main, 4);
    for (let i = 0, n = 2 + Math.floor(hash(z, x) * 3); i < n; i++) put(near, wire(6 + i * .05, low - i * .04, .12 + i * .05), 4);
  });
  return [new Float32Array(far), new Float32Array(near)];
}

/** before a pole is shown: its drops and the span from the pole before it on the same road */
export function lay(p) { p.lines = [drops(p), p.prev && span(p.prev, p)]; }

/** Copy the wires of the shown poles into the line buffer, the nearest poles first, and return the count of numbers written.
 *  A row of poles ends where its road is cut (a crossing, the edge of a map tile). The line goes on in reality, so the last pole is
 *  tied to the nearest pole of another row that is not back along its own.
 *  mesh: the poles. Its second morph weight shows the outer two transformers of a bank of three. */
export function fill(placed, x, z, out, mesh) {
  const shown = new Set(placed), next = new Map(), tied = new Set(); let n = 0;
  const near = p => (p.x - x) ** 2 + (p.z - z) ** 2 < NEAR ** 2;
  const copy = (pair, close) => { for (const a of close ? pair : [pair[0]]) if (n + a.length <= out.length) { out.set(a, n); n += a.length; } };
  for (const p of placed) if (p.prev && shown.has(p.prev)) next.set(p.prev, p);
  const by = [...placed].sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2);
  for (const p of by) {
    if (!p.lines) lay(p);
    const back = shown.has(p.prev) && p.lines[1] && p.prev, on = next.get(p), go = on && (on.lines || (lay(on), on.lines))[1] && on, close = near(p);
    if (back) copy(p.lines[1], close || near(back));
    if (!back || !go) { // the end of a row
      const mate = back || go, c = [];
      for (const q of placed) {
        const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (q === p || q === mate || q === p.prev || q.prev === p || d < 12 || d > 46) continue;
        if (mate && dx * (mate.x - p.x) + dz * (mate.z - p.z) > .3 * d * Math.hypot(mate.x - p.x, mate.z - p.z)) continue;
        c.push([d, q]);
      }
      const ties = p.ties ||= new Map();
      for (const [, q] of c.sort((a, b) => a[0] - b[0]).slice(0, 3)) {
        if (tied.has(q) && q.tie === p) break;
        if (!ties.has(q)) ties.set(q, span(q, p));
        if (ties.get(q)) { copy(ties.get(q), close || near(q)); tied.add(p); p.tie = q; break; }
      }
      if (ties.size > 12) ties.clear();
    }
    copy(p.lines[0], close);
  }
  if (mesh?.morphTexture?.image.width === 3) placed.forEach((p, i) => { if (p.tr && hash(p.z, p.x) < BANK) mesh.setMorphAt(i, { morphTargetInfluences: [1, 1] }); });
  return n;
}
/** share of the poles with a transformer that carry three: single phase or a three phase bank (estimate) */
export const BANK = .45;
