// What both safaris have beside their road: the road itself, gates that keep two fields apart, log fences and a station.
import { LIT, WALL, V, bar, hypot, lathe, min } from './kit.mjs';
import { across } from './tour-routes.mjs';

const EARTH = ['#a98f68', '#a1875f', '#b0966f'], RUT = '#8d7450';
/** Point of a road: i along it, w metres to the right, h above it */
export const besides = P => (i, w, h = 0) => { const k = (i + P.length) % P.length, [u, v] = across(P, k), p = P[k]; return [p[0] + u * w, p[1] + h, p[2] + v * w]; };

/** Earth road with two ruts and slopes down into the ground. skip(i): no road there */
export function road(b, { P, g, half }, skip = () => false, step = 2) {
  const at = besides(P), n = P.length, ruts = [-half, -1.15, -.6, .6, 1.15, half];
  for (let i = 0; i < n; i += step) {
    const j = min(i + step, n); if (skip(i) && skip(j % n)) continue;
    for (let k = 0; k + 1 < ruts.length; k++) b.pushQuad(WALL, at(i, ruts[k + 1]), at(j, ruts[k + 1]), at(j, ruts[k]), at(i, ruts[k]), k % 2 ? RUT : EARTH[(i / step + k) % 3]);
    for (const s of [-1, 1]) {
      const low = m => { const p = at(m, s * (half + .9)); return [p[0], min(g(p[0], p[2]) - .8, p[1] - .4), p[2]]; }, q = [at(i, s * half), at(j, s * half), low(j), low(i)];
      b.pushQuad(WALL, ...(s > 0 ? q.reverse() : q), '#8f7d5a');
    }
  }
}

/** A gate over the road, as it closes one field off from the next: two towers of logs, a beam and a pair of open wings */
export function gate(b, { P, g, half }, i, hex) {
  const at = besides(P);
  for (const s of [-1, 1]) {
    const w = half + 1.1, [x, y, z] = at(i, s * w);
    lathe(b, x, z, [[.75, min(y, g(x, z)) - 1.5], [.62, y + 3.6], [.85, y + 3.7], [.1, y + 5]], ['#8a6238', hex, hex], { sides: 7 });
    for (const h of [.5, 1.3, 2.1]) bar(b, at(i, s * (w - .5), h), at(i + 2, s * (w + .6), h), .06, '#6f4e2c');
  }
  bar(b, at(i, -half - 1.1, 3.9), at(i, half + 1.1, 3.9), .24, '#7a5530'); bar(b, at(i, -half - .6, 4.5), at(i, half + .6, 4.5), .16, hex);
  for (const w of [-1, 1]) bar(b, at(i, w, 3.45), at(i, w, 3.65), .13, '#ffe2a6', { bucket: LIT, caps: true });
}

/** Log fence along points [x, z], open where the road passes */
export function fence(b, line, { P, g, half }, { gap = 5, high = 1.7 } = {}) {
  const posts = [];
  line.slice(1).forEach((q, k) => { const p = line[k], l = hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / gap)); for (let i = 0; i < n; i++) posts.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); });
  posts.push(line.at(-1));
  const y = posts.map(p => g(...p)), open = posts.map(([x, z]) => P.some(p => hypot(p[0] - x, p[2] - z) < half + 1.6));
  posts.forEach(([x, z], i) => {
    if (open[i]) return;
    bar(b, [x, y[i] - 1.2, z], [x, y[i] + high, z], .1, '#7a5a38'); const q = posts[i + 1]; if (!q || open[i + 1]) return;
    for (const h of [.6, 1.4]) bar(b, [x, y[i] + h, z], [q[0], y[i + 1] + h, q[1]], .055, '#94714a');
  });
}

/** Platform with a thatched roof on the left (s -1) or right (1) of a road, from point i on, `long` points */
export function platform(b, { P, g, half }, i, long, s, hex) {
  const at = besides(P), w0 = s * (half + .3), w1 = s * (half + 4.1), order = q => (s > 0 ? q : q.reverse());
  for (let k = i; k < i + long; k += 2) {
    const m = k + 2, top = [at(k, w1, .42), at(m, w1, .42), at(m, w0, .42), at(k, w0, .42)]; b.pushQuad(WALL, ...order(top), (k - i) % 4 ? '#c2ae88' : '#b8a37c');
    for (const w of [w0, w1]) { const low = q => { const p = at(q, w); return [p[0], min(g(p[0], p[2]), p[1]) - 1.2, p[2]]; }, f = [low(k), low(m), at(m, w, .42), at(k, w, .42)]; b.pushQuad(WALL, ...f, '#9a8763'); b.pushQuad(WALL, ...f.reverse(), '#9a8763'); }
    const eave = [at(k, s * (half - 1.1), 4.3), at(m, s * (half - 1.1), 4.3)], ridge = [at(k, s * (half + 2.1), 6), at(m, s * (half + 2.1), 6)], back = [at(k, s * (half + 5), 4.1), at(m, s * (half + 5), 4.1)];
    for (const q of [[eave[1], eave[0], ridge[0], ridge[1]], [ridge[1], ridge[0], back[0], back[1]]]) { const f = V(q[1]).sub(V(q[0])).cross(V(q[2]).sub(V(q[0]))).y > 0 ? q : q.reverse(); b.pushQuad(WALL, ...f, (k - i) % 4 ? '#b59768' : '#a8895a'); b.pushQuad(WALL, ...[...f].reverse(), '#7c603f'); }
  }
  for (let k = i; k <= i + long; k += 4) { for (const w of [half + .7, half + 3.8]) bar(b, at(k, s * w, .3), at(k, s * w, 5.1), .13, hex); bar(b, at(k, s * (half + .7), 4), at(k, s * (half + .7), 4.2), .14, '#ffe2a6', { bucket: LIT, caps: true }); }
  for (let k = i; k < i + long; k += 4) bar(b, at(k, s * (half + 3.8), 1.4), at(k + 4, s * (half + 3.8), 1.4), .06, hex);
}
