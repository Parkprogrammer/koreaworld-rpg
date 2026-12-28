// The free ground of one building site, read once into squares: how far each place is from buildings, roads, rails and vehicles of the game and from the outline.
import { inPoly, segD } from '../../korea-cells.mjs';

const BODY = 1;   // metres beside an obstacle that count as part of it
const AROUND = 30; // metres round the outline that are read too
const WIDTHS = [[6e4, 1], [1e6, 2], [Infinity, 4]]; // metres of a square, for sites up to so many square metres
const DIAGONAL = Math.SQRT2;

const flat = P => P.flat();

/** Squares to the nearest square that is set, measured along sides and corners (up to 8 % too far) */
function distances(set, n, m) {
  const d = new Float32Array(n * m);
  const D = DIAGONAL;
  for (let q = 0; q < d.length; q++) d[q] = set[q] ? 0 : 1e6;
  for (let j = 0, q = 0; j < m; j++) {
    for (let i = 0; i < n; i++, q++) {
      let v = d[q];
      if (!v) continue;
      if (i && d[q - 1] + 1 < v) v = d[q - 1] + 1;
      if (j) {
        if (d[q - n] + 1 < v) v = d[q - n] + 1;
        if (i && d[q - n - 1] + D < v) v = d[q - n - 1] + D;
        if (i < n - 1 && d[q - n + 1] + D < v) v = d[q - n + 1] + D;
      }
      d[q] = v;
    }
  }
  for (let j = m - 1, q = n * m - 1; j >= 0; j--) {
    for (let i = n - 1; i >= 0; i--, q--) {
      let v = d[q];
      if (!v) continue;
      if (i < n - 1 && d[q + 1] + 1 < v) v = d[q + 1] + 1;
      if (j < m - 1) {
        if (d[q + n] + 1 < v) v = d[q + n] + 1;
        if (i < n - 1 && d[q + n + 1] + D < v) v = d[q + n + 1] + D;
        if (i && d[q + n - 1] + D < v) v = d[q + n - 1] + D;
      }
      d[q] = v;
    }
  }
  return d;
}

/** buildings: rings [[x, z] ...], lines: { a, b, half }, spots: [x, z, r]. Everything in metres of the world */
export function createRoom(ring, { buildings, lines, spots = [] }, size) {
  const [xs, zs] = [0, 1].map(k => ring.map(p => p[k]));
  const [, g] = WIDTHS.find(([most]) => size <= most);
  const [x0, z0] = [Math.floor(Math.min(...xs)) - AROUND, Math.floor(Math.min(...zs)) - AROUND];
  const n = Math.ceil((Math.max(...xs) + AROUND - x0) / g);
  const m = Math.ceil((Math.max(...zs) + AROUND - z0) / g);
  const slack = g * DIAGONAL; // a place and the edge of an obstacle lie anywhere in their squares
  const [built, blocked, outside, taken] = [0, 1, 2, 3].map(() => new Uint8Array(n * m));

  const paint = (to, [a, b, c, d], covers) => {
    for (let j = Math.max(0, Math.floor((b - z0) / g)); j <= Math.min(m - 1, Math.floor((d - z0) / g)); j++) {
      for (let i = Math.max(0, Math.floor((a - x0) / g)); i <= Math.min(n - 1, Math.floor((c - x0) / g)); i++) {
        if (!to[j * n + i] && covers(x0 + (i + .5) * g, z0 + (j + .5) * g)) to[j * n + i] = 1;
      }
    }
  };
  const box = (P, e) => {
    const [us, vs] = [0, 1].map(k => P.map(p => p[k]));
    return [Math.min(...us) - e, Math.min(...vs) - e, Math.max(...us) + e, Math.max(...vs) + e];
  };
  const edge = (P, x, z) => P.some((p, i) => segD(x, z, ...p, ...P[(i + 1) % P.length]) < BODY);

  for (const P of buildings) {
    const F = flat(P);
    paint(built, box(P, 0), (x, z) => inPoly(x, z, F));
    paint(blocked, box(P, BODY), (x, z) => inPoly(x, z, F) || edge(P, x, z));
  }
  for (const { a, b, half } of lines) paint(blocked, box([a, b], half + BODY), (x, z) => segD(x, z, ...a, ...b) < half + BODY);
  for (const [x, z, r] of spots) paint(blocked, [x - r, z - r, x + r, z + r], (u, v) => Math.hypot(u - x, v - z) < r);
  const F = flat(ring);
  outside.fill(1);
  for (let j = 0; j < m; j++) {
    const z = z0 + (j + .5) * g;
    const cuts = [];
    for (let i = 0, k = F.length - 2; i < F.length; k = i, i += 2) {
      if ((F[i + 1] > z) !== (F[k + 1] > z)) cuts.push((F[k] - F[i]) * (z - F[i + 1]) / (F[k + 1] - F[i + 1]) + F[i]);
    }
    cuts.sort((a, b) => a - b);
    for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = Math.max(0, Math.ceil((cuts[c] - x0) / g - .5)); x0 + (i + .5) * g < cuts[c + 1] && i < n; i++) outside[j * n + i] = 0;
  }
  const [toBlocked, toEdge, toBuilt] = [blocked, outside, built].map(set => distances(set, n, m));
  const read = (d, x, z) => {
    const [i, j] = [Math.floor((x - x0) / g), Math.floor((z - z0) / g)];
    return i < 0 || j < 0 || i >= n || j >= m ? 0 : Math.max(0, d[j * n + i] * g * .92 - slack);
  };
  const corners = ({ x, z, yaw }, u, v) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return [x + c * u + s * v, z - s * u + c * v];
  };
  function* over(rect, grown = 0) {
    const [l, w] = [rect.long / 2 + grown, rect.wide / 2 + grown];
    const step = 1.5 * g;
    const [a, b] = [l, w].map(h => Math.max(1, Math.ceil(2 * h / step)));
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) yield corners(rect, (i / a * 2 - 1) * l, (j / b * 2 - 1) * w);
  }

  /** Shares of the site under buildings and within `near` metres of one */
  function covered(near) {
    let [all, under, close] = [0, 0, 0];
    for (let q = 0; q < n * m; q++) {
      if (outside[q]) continue;
      all++;
      if (built[q]) under++;
      if (toBuilt[q] * g < near) close++;
    }
    return { under: under / (all || 1), close: close / (all || 1) };
  }

  return {
    covered,
    /** Metres to the nearest obstacle at least */
    free: (x, z) => read(toBlocked, x, z),
    /** Neither blocked nor taken nor outside: a quick look at one place */
    open(x, z) {
      const q = Math.floor((z - z0) / g) * n + Math.floor((x - x0) / g);
      return !blocked[q] && !outside[q] && !taken[q];
    },
    /** Metres to the outline at least, 0 outside */
    within: (x, z) => read(toEdge, x, z),
    /** A rectangle { x, z, yaw, long, wide } stands free: margin metres to obstacles, edge metres to the outline, and on nothing that was put down before */
    fits(rect, margin, edge) {
      for (const [x, z] of over(rect)) {
        if (read(toBlocked, x, z) < margin || read(toEdge, x, z) < edge) return false;
        if (taken[Math.floor((z - z0) / g) * n + Math.floor((x - x0) / g)]) return false;
      }
      return true;
    },
    /** Keeps a rectangle and `gap` metres round it for one thing */
    take(rect, gap) {
      const e = gap + slack;
      const [l, w] = [rect.long / 2 + e, rect.wide / 2 + e];
      const [s, c] = [Math.sin(rect.yaw), Math.cos(rect.yaw)];
      const h = Math.hypot(l, w);
      paint(taken, [rect.x - h, rect.z - h, rect.x + h, rect.z + h], (x, z) => {
        const [dx, dz] = [x - rect.x, z - rect.z];
        return Math.abs(c * dx - s * dz) <= l && Math.abs(s * dx + c * dz) <= w;
      });
    },
  };
}
