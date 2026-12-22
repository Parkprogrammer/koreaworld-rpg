// What the buildings around the camera hide. Each frame the walls of the near buildings are turned into a skyline seen from
// the eye: for every direction and several distances, the slope up to which nothing further away can be seen. A box or
// ball that lies wholly behind and below that skyline is not drawn. Only the main camera asks: shadows, mirrors and the reflection
// capture still see everything. It never guesses: whatever is not proven hidden is drawn.
import { Vector3 } from 'three';

const N = 2048, HALF = N / 2, RINGS = [10, 16, 24, 34, 48, 66, 90, 125, 170, 230, 310, 420], K = RINGS.length;
const REACH = 420, MOVE = 12;
// Directions as a number from 0 to N around the square |x| + |z| = 1. Same order as the true angle, without trigonometry.
const turn = (x, z) => { const q = x / (Math.abs(x) + Math.abs(z)); return (z >= 0 ? 1 - q : 3 + q) * (N / 4); };
const near = d => d > HALF ? d - N : d < -HALF ? d + N : d;

// lists(): array of the building lists (collider) whose tiles are on screen.
// ground(x, z): terrain height. A camera below it (metro, underpass, stream bed) sees the undersides of things, so nothing is hidden.
export function createHorizon(lists, ground) {
  const sky = new Float32Array(N * K), far = new Float32Array(N);
  let ex = 0, ey = 0, ez = 0, on = false, walls = [], wx = NaN, wz = NaN, shown = [];

  // Upright, closed, solid outlines only: no stilts, no pitched roofs (their stated height is the ridge), no ledges.
  // A modelled landmark says so itself (solid).
  function gather() {
    walls = [];
    for (const list of shown) for (const b of list) {
      if (!('ridge' in b || b.solid) || b.pil || b.gw || b.proceduralFacade || !(b.pts?.length > 5)) continue;
      if (Math.max(b.x0 - ex, ex - b.x1, 0) > REACH || Math.max(b.z0 - ez, ez - b.z1, 0) > REACH) continue;
      const q = b.pts, n = q.length / 2, p = new Float64Array(n * 2 + 2);
      let area = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += q[i * 2] * q[j * 2 + 1] - q[j * 2] * q[i * 2 + 1]; }
      if (!(Math.abs(area) > 12)) continue;
      for (let i = 0; i <= n; i++) { const j = (area > 0 ? i : n - i) % n; p[i * 2] = q[j * 2]; p[i * 2 + 1] = q[j * 2 + 1]; }
      walls.push({ p, top: b.top, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, r: Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 });
    }
  }

  function add(w) {
    const { p } = w, mid = turn(w.x - ex, w.z - ez), up = w.top - ey;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < p.length - 2; i += 2) {
      const d = near(turn(p[i] - ex, p[i + 1] - ez) - mid);
      if (d < lo) lo = d; if (d > hi) hi = d;
    }
    if (hi - lo > HALF * .9) return; // the eye is inside or right at the wall
    const a = Math.ceil(mid + lo), b = Math.floor(mid + hi);
    if (b <= a) return;
    for (let i = a; i < b; i++) far[i & N - 1] = 0;
    // The distance to the walls that face the eye, the farther end within each direction.
    for (let i = 0; i < p.length - 2; i += 2) {
      const x0 = p[i] - ex, z0 = p[i + 1] - ez, x1 = p[i + 2] - ex, z1 = p[i + 3] - ez;
      if (x0 * z1 - x1 * z0 >= 0) continue;
      const t0 = mid + near(turn(x0, z0) - mid), t1 = mid + near(turn(x1, z1) - mid), s = Math.min(t0, t1), e = Math.max(t0, t1);
      const r0 = Math.hypot(x0, z0), r1 = Math.hypot(x1, z1), from = Math.max(a, Math.floor(s)), to = Math.min(b, Math.ceil(e));
      const c = x0 * z1 - x1 * z0, dx = x1 - x0, dz = z1 - z0;
      const at = t => { // distance along direction t to the line of this wall
        if (t <= s) return t0 < t1 ? r0 : r1;
        if (t >= e) return t0 < t1 ? r1 : r0;
        const q = (t % N + N) % N / (N / 4), z = q <= 2 ? 1 - Math.abs(1 - q) : -(1 - Math.abs(3 - q)), x = q <= 2 ? 1 - q : q - 3;
        return Math.abs(c / (x * dz - z * dx)) * Math.hypot(x, z);
      };
      let u = at(from);
      for (let j = from; j < to; j++) { const v = at(j + 1), m = Math.max(u, v), o = j & N - 1; if (m > far[o]) far[o] = m; u = v; }
    }
    for (let i = a; i < b; i++) {
      const o = i & N - 1, r = far[o];
      let k = 0; while (k < K && RINGS[k] < r) k++;
      if (k === K || !r) continue;
      const slope = up / r;
      if (slope > sky[k * N + o]) sky[k * N + o] = slope;
    }
  }

  function update(camera) {
    const m = camera.matrixWorld.elements;
    ex = m[12]; ey = m[13]; ez = m[14];
    on = self.enabled && ey > ground(ex, ez) - 1;
    if (!on) return;
    const now = lists();
    if (now.length !== shown.length || now.some((l, i) => l !== shown[i]) || !(Math.abs(ex - wx) < MOVE && Math.abs(ez - wz) < MOVE)) { shown = now; wx = ex; wz = ez; gather(); }
    sky.fill(0);
    let any = false;
    for (const w of walls) {
      if (w.top < ey + 1.5) continue;
      const x = w.x - ex, z = w.z - ez;
      if (x * -m[8] + z * -m[10] < -w.r) continue; // behind the camera (a steep view up or down only loses savings)
      any = true; add(w);
    }
    on = any;
    for (let i = N, e = N * K; i < e; i++) if (sky[i - N] > sky[i]) sky[i] = sky[i - N];
  }

  function box(x0, y0, z0, x1, y1, z1) {
    if (!on) return false;
    const nx = Math.max(x0 - ex, ex - x1, 0), nz = Math.max(z0 - ez, ez - z1, 0), d = Math.hypot(nx, nz);
    if (d < RINGS[0] + .3) return false;
    let k = K - 1; while (RINGS[k] > d - .3) k--;
    const slope = Math.max(0, y1 - ey) / d + .001, a = x0 - ex, b = x1 - ex, c = z0 - ez, e = z1 - ez;
    const mid = turn((a + b) / 2, (c + e) / 2), p = near(turn(a, c) - mid), q = near(turn(b, c) - mid), r = near(turn(a, e) - mid), s = near(turn(b, e) - mid);
    const from = Math.floor(mid + Math.min(p, q, r, s)), to = Math.floor(mid + Math.max(p, q, r, s));
    for (let i = from, o = k * N; i <= to; i++) if (sky[o + (i & N - 1)] < slope) return false;
    return true;
  }
  // Asked by three for every mesh inside the view (scripts/vite-three-lean.mjs). Labels that ignore depth stay.
  const c = new Vector3();
  function hides(o, camera) {
    if (!camera.userData.main || o.material.depthTest === false) return false;
    const s = o.boundingSphere === undefined ? o.geometry.boundingSphere : o.boundingSphere, { reach } = o.userData;
    if (!s || !on && !reach) return false;
    c.copy(s.center).applyMatrix4(o.matrixWorld);
    const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
    // Thin things that are less than a few pixels wide from further away say so in userData.reach (metres).
    if (reach && Math.hypot(c.x - ex, c.y - ey, c.z - ez) > reach + r) return true;
    return box(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r);
  }

  // __koopHorizon.enabled = false draws everything again, to compare pictures.
  const self = globalThis.__koopHorizon = { enabled: true, update, box, hides, get walls() { return walls.length; } };
  return self;
}
