// 굽기 단계의 삼각형 합치기(meshoptimizer, MIT). 가까운 모델은 1 mm 안쪽 오차로 평평한 곳만 합치고, 먼 거리용은 오차를 크게 준다.
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
await S.ready;

// mesh: {p, n, c} 삼각형마다 꼭짓점 셋(각 xyz), m: 삼각형마다 재질 값. 같은 꼴로 돌려준다.
// normal, color: 법선과 색이 1만큼 어긋날 때를 몇 m 어긋난 것으로 볼지
// s가 있으면 색 대신 음영(꼭짓점마다 하나)으로 잰다. 도장 색이 달라도 같은 차는 같은 삼각형으로 줄어야 한다.
export function simplify({ p, n, c, m, s }, error, { normal = .012, color = .05, keep = true, prune = false } = {}) {
  const ids = new Map(), P = [], A = [], M = [], from = [], I = new Uint32Array(p.length / 3), first = new Map(), lock = [];
  for (let i = 0; i < I.length; i++) {
    const v = [0, 1, 2].map(k => Math.round(p[i * 3 + k] * 2000) / 2000), a = [0, 1, 2].map(k => Math.round(n[i * 3 + k] * 127) / 127), q = [0, 1, 2].map(k => (s ? s[i] : Math.max(0, c[i * 3 + k]) ** (1 / 2.2))); // 눈이 느끼는 밝기 차이로 잰다
    const mat = m[i / 3 | 0], at = v.join(), key = at + '|' + a.join() + '|' + q.map(x => x.toFixed(3)).join() + '|' + mat;
    let id = ids.get(key);
    if (id === undefined) { ids.set(key, id = M.length); P.push(...v); A.push(...a, ...q); M.push(mat); lock.push(0); from.push(i); }
    // 재질이 갈리는 자리의 꼭짓점은 경계선을 따라서만 움직인다(meshopt_SimplifyVertex_Protect).
    if (keep) { const f = first.get(at); if (!f) first.set(at, { mat, all: [id] }); else { f.all.push(id); if (f.mat !== mat) f.mixed = true; } }
    I[i] = id;
  }
  for (const f of first.values()) if (f.mixed) for (const id of f.all) lock[id] = 2;
  const [R] = S.simplifyWithAttributes(I, new Float32Array(P), 3, new Float32Array(A), 6, [normal, normal, normal, color, color, color], new Uint8Array(lock), 0, error, ['ErrorAbsolute', 'Permissive', ...(prune ? ['Prune'] : [])]);
  const out = { p: [], n: [], c: [], m: [], s: [] };
  for (let i = 0; i < R.length; i++) {
    const v = from[R[i]];
    for (let k = 0; k < 3; k++) { out.p.push(p[v * 3 + k]); out.n.push(n[v * 3 + k]); out.c.push(c[v * 3 + k]); }
    if (s) out.s.push(s[v]);
    if (i % 3 === 0) out.m.push(m[v / 3 | 0]);
  }
  return out;
}

// 타이어 색 셋(cars.js의 tyre, wall, groove)
const linear = h => [16, 8, 0].map(b => { const x = (h >> b & 255) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const RUBBER = [0x1c1e20, 0x232528, 0x0e1014].map(linear), LAMP = [0xdcf1ff, 0xc8202c, 0x96182a, 0xf59a1c].map(linear); // 전조등, 미등, 방향등

// 같은 칠인지 가르는 번호: 그늘과 유리의 밝기 기울기에는 바뀌지 않는다. 칠이 갈리는 선을 지켜야 멀리서 창과 등의 색이 번지지 않는다.
const paintOf = (c, i) => { const [r, g, b] = [c[i], c[i + 1], c[i + 2]], m = Math.max(r, g, b); return m < .045 ? 0 : (m > .5 ? 100 : 200) + Math.round(r / m * 3) * 4 + Math.round(b / m * 3); };

// 바깥에서 보이지 않는 삼각형(실내, 문 안쪽, 바닥)을 고른다. 여러 방향에서 비춰 맨 앞에 남는 것만 보이는 것으로 친다.
function outside(p, step = .008) {
  const n = p.length / 9, seen = new Uint8Array(n), dirs = [];
  for (const [up, count] of [[.03, 16], [.35, 16], [.8, 8]]) for (let i = 0; i < count; i++) { const a = i / count * 2 * Math.PI; dirs.push([Math.cos(up) * Math.cos(a), Math.sin(up), Math.cos(up) * Math.sin(a)]); }
  const q = new Float32Array(n * 9);
  for (const d of dirs) {
    const h = Math.hypot(d[0], d[2]), u = [-d[2] / h, 0, d[0] / h], v = [d[1] * u[2], d[2] * u[0] - d[0] * u[2], -d[1] * u[0]];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n * 9; i += 3) {
      const [a, b, c] = [p[i], p[i + 1], p[i + 2]], x = q[i] = (a * u[0] + c * u[2]) / step, y = q[i + 1] = (a * v[0] + b * v[1] + c * v[2]) / step; q[i + 2] = a * d[0] + b * d[1] + c * d[2];
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    x0 = Math.floor(x0); y0 = Math.floor(y0);
    const W = Math.ceil(x1 - x0) + 1, H = Math.ceil(y1 - y0) + 1, z = new Float32Array(W * H).fill(-1e9), id = new Int32Array(W * H).fill(-1), all = new Uint32Array(n), top = new Uint32Array(n);
    for (let t = 0; t < n; t++) {
      const o = t * 9, ax = q[o] - x0, ay = q[o + 1] - y0, bx = q[o + 3] - x0, by = q[o + 4] - y0, cx = q[o + 6] - x0, cy = q[o + 7] - y0, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(D) < 1e-6) continue;
      for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
        const s = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, r = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D;
        if (s < 0 || r < 0 || s + r > 1) continue;
        const depth = q[o + 2] + s * (q[o + 5] - q[o + 2]) + r * (q[o + 8] - q[o + 2]), k = y * W + x;
        all[t]++;
        if (depth > z[k]) { z[k] = depth; id[k] = t; }
      }
    }
    for (const t of id) if (t >= 0) top[t]++;
    // 틈으로 모서리만 살짝 비치는 안쪽 벽은 보이는 것으로 치지 않는다.
    for (let t = 0; t < n; t++) if (top[t] && (top[t] > 24 || top[t] >= all[t] * .3)) seen[t] = 1;
  }
  return seen;
}

// 먼 거리용: 겉모양, 색, 유리, 등은 그대로 두고 화면에서 1픽셀이 안 되는 작은 굴곡과 부품만 없앤다.
export const farGeometry = geo => reduce(geo, .025, false);
// 일반 형상: 문틈 선을 남기고, 삼각형이 most개 안에 들 때까지만 합친다.
export function stdGeometry(geo, most) {
  for (let e = .004; ; e += .001) { const g = reduce(geo, e, true); if (g.attributes.position.count <= most * 3 || e > .02) return g; }
}
function reduce(geo, error, lines) {
  const g = geo.index ? geo.toNonIndexed() : geo, { position, normal, color } = g.attributes;
  const seen = outside(position.array), P = position.array;
  // 문틈 같은 1 cm 안쪽의 검은 선은 멀리서 점점이 끊겨 반짝이므로 뺀다.
  if (!lines) for (let t = 0; t < seen.length; t++) if (color.array[t * 9] < .0055 && color.array[t * 9 + 2] < .0065) {
    const e = [0, 1, 2].map(k => [0, 1, 2].map(j => P[t * 9 + (k + 1) % 3 * 3 + j] - P[t * 9 + k * 3 + j])), [a, b] = e;
    const area = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
    if (area / Math.max(...e.map(v => Math.hypot(...v))) < .0095) seen[t] = 0;
  }
  // 타이어와 등은 따로 줄인다. 타이어는 둘레가 둥글어야 하고, 등은 작아도 남아야 밤에 켜진다.
  const is = (t, list) => [0, 1, 2].every(v => list.some(q => q.every((x, k) => Math.abs(color.array[t * 9 + v * 3 + k] - x) < 2e-4)));
  const kind = Uint8Array.from(seen, (s, t) => s && (is(t, RUBBER) ? 2 : is(t, LAMP) ? 3 : 1));
  const part = (want, e, o) => {
    const pick = a => a.array.filter((_, i) => kind[i / 9 | 0] === want), p = pick(position), q = pick(color);
    return p.length ? simplify({ p, n: pick(normal), c: q, m: Float64Array.from({ length: p.length / 9 }, (_, i) => paintOf(q, i * 9)) }, e, { prune: true, ...o }) : { p: [], n: [], c: [] };
  };
  const r = part(1, error, { normal: .02, color: .12 }), w = part(2, error / 2, { normal: .01, color: .05 }), l = part(3, error / 2, { normal: .01, prune: false });
  const out = g.clone();
  for (const [k, v] of [['position', r.p.concat(w.p, l.p)], ['normal', r.n.concat(w.n, l.n)], ['color', r.c.concat(w.c, l.c)]]) out.setAttribute(k, new position.constructor(new Float32Array(v), 3));
  return out;
}
