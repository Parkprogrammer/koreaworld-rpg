import { hash, tint } from '../../nature/kit.js';

const bark = [0.335, 0.236, 0.157],
  leaf = [0.269, 0.476, 0.166],
  stone = [0.518, 0.483, 0.41];
const { sin, cos } = Math;

// Plant along the back wall and return on the flanks, leaving the viewing
// windows and animal lanes clear. Coordinates are relative to each terrace.
export function banks(S, { a, b, x, kind }) {
  const large = a >= 7,
    wet = kind === 'seal' || kind === 'otter';
  const scale = Math.min(1, a / 8);
  for (const side of [-1, 1]) {
    const u = side * a * 0.683,
      v = -b * 0.739;
    const h = (4.85 + hash(x, side) * 3.35) * scale;
    const branch = [u + 0.31, h * 0.48, v];
    S.bar([u, -0.24, v], branch, 0.27 * scale, 0.165 * scale, 6, bark);
    for (let j = 0; j < 5; j++) {
      const t = j * 2.41 + x,
        r = j ? 1.64 * scale : 0;
      const q = [u + cos(t) * r, h * (j ? 0.69 + hash(x, j, side) * 0.26 : 1.12), v + sin(t) * r];
      S.bar(branch, q, 0.127 * scale, 0.061 * scale, 4, bark);
      const radius = scale * (1.61 + hash(x, j + 44, side) * 1.07);
      S.rock(...q, radius, radius * 0.89, radius, tint(leaf, 0.76 + hash(x, side, j) * 0.48), {
        sides: 7,
        rows: 3,
        seed: x + j,
        sunk: 0.5,
        rough: 0.26,
        smooth: true,
      });
    }
    for (let j = 0; j < 9; j++) {
      const t = j / 8,
        X = side * a * (0.825 + 0.066 * sin(3 * t) + 0.05 * (hash(j, x) - 0.5)),
        Z = b * (-0.62 + 1.34 * t);
      const d = (0.57 + hash(x, j, side) * 0.59) * scale * (1 - 0.54 * t);
      S.rock(X, 0, Z, d * 1.36, d * 1.53, d * 1.81, tint(stone, 0.72 + hash(x, side, j) * 0.46), {
        sides: 6,
        rows: 2,
        rough: 0.27,
        seed: x + j,
        smooth: true,
      });
      for (let k = 0; k < 3; k++) {
        const angle = k * 2.41 + j;
        S.blade(X - side * d, 0, Z, d * (0.34 + hash(x, k, j)), 0.15, angle, 0.41, tint(leaf, 0.81 + hash(j, k)));
      }
      if (j % 2 === 0)
        S.rock(X - 0.37 * d * side, d * 1.34, Z, d * 1.33, d * 1.44, d * 1.58, tint(leaf, 0.87 + hash(x, j) * 0.51), {
          sides: 6,
          rows: 2,
          rough: 0.28,
          smooth: true,
        });
    }
  }
  if (wet || kind === 'bear' || kind === 'fox' || kind === 'meerkat') {
    for (let j = -5; j <= 5; j++) {
      const r = (0.85 + hash(j, x) * 0.71) * scale;
      S.rock(j * 0.135 * a, 0, -0.837 * b, r * 1.39, r * (kind === 'bear' ? 2.45 : 1.22), r, tint(stone, 0.78 + hash(x, j) * 0.45), {
        sides: 7,
        rows: 3,
        seed: x + j,
        rough: 0.24,
        smooth: true,
      });
    }
  } else if (large) {
    // Sloping rafters and paired knee braces on the timber shelter.
    const h = kind === 'elephant' ? 3.8 : 2.15;
    for (const s of [-1, 1]) {
      const r = s * 2.4;
      S.bar([r, h - 0.92, -b * 0.66], [r * 0.635, h - 0.09, -b * 0.66], 0.108, 0.108, 4, bark);
      S.bar([r, h - 0.92, -b * 0.66], [r, h - 0.09, -b * 0.85], 0.105, 0.105, 4, bark);
    }
    if (kind === 'elephant') {
      // Shallow bathing hollow and retaining boulders, clear of the turn.
      for (let j = 0; j < 15; j++) {
        const p = (t) => [4.68 + 2.22 * cos(t), 0.026, 2.99 + 1.32 * sin(t)];
        const t = (j * Math.PI * 2) / 15;
        S.tri([4.68, 0.026, 2.99], p(t + (Math.PI * 2) / 15), p(t), [0.176, 0.517, 0.509]);
        const r = 0.246 + 0.29 * hash(x, j);
        S.rock(...p(t), r * 1.56, r * 0.93, r * 1.24, stone, { sides: 6, rows: 2, seed: j, smooth: true });
      }
    }
  }
}

// Estimated links between visitor terraces on the existing DEM.
export function walks(S, H) {
  S.at(0, 0, 0);
  const paths = [
    [
      [9139, 1956],
      [9144, 1962],
      [9154, 1950],
      [9156, 1935],
      [9169, 1934],
      [9189, 1945],
      [9200, 1935],
      [9224, 1930],
      [9237, 1938],
      [9245, 1967],
      [9256, 1989],
      [9267, 2009],
    ],
    [
      [9154, 1950],
      [9163, 1977],
      [9177, 2017],
      [9183, 2031],
      [9196, 2033],
      [9212, 2027],
      [9227, 2009],
      [9245, 1967],
    ],
    [
      [9183, 2031],
      [9188, 2057],
      [9202, 2081],
      [9223, 2083],
      [9244, 2111],
      [9249, 2139],
    ],
  ];
  for (const route of paths)
    for (let i = 1; i < route.length; i++) {
      const [x, z] = route[i - 1],
        dx = route[i][0] - x,
        dz = route[i][1] - z;
      const len = Math.hypot(dx, dz),
        n = Math.ceil(len / 2);
      const point = (j, r) => {
        const X = x + (dx * j) / n + (dz * r) / len,
          Z = z + (dz * j) / n - (dx * r) / len;
        return [X, H(X, Z) + 0.034, Z];
      };
      for (let j = 0; j < n; j++) {
        const a = point(j, -1.49),
          b = point(j + 1, -1.49),
          c = point(j + 1, 1.49),
          d = point(j, 1.49);
        S.quad(a, b, c, d, tint([0.71, 0.621, 0.49], 0.95 + 0.08 * hash(x, j)));
        for (const s of [-1, 1])
          S.quad(point(j, 1.49 * s), point(j + 1, 1.49 * s), point(j + 1, 1.49 * s + 0.16), point(j, 1.49 * s + 0.16), stone);
      }
    }
}
