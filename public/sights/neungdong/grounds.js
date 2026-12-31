import { banks, walks } from './landscape.js';
import { finish } from './finish.js';
import { indexCorners } from './indexed.js';
// The viewing rail, enclosure, shelter, animal and sign all share the same local frame.
import { sculpt, hash, tint } from '../../nature/kit.js';
import { yards } from './plan.js';

const wood = [0.52, 0.34, 0.2],
  bark = [0.35, 0.24, 0.17],
  stone = [0.56, 0.54, 0.48],
  steel = [0.16, 0.26, 0.25];
const sand = [0.79, 0.68, 0.5],
  turf = [0.57, 0.66, 0.33],
  blue = [0.16, 0.58, 0.62],
  white = [1, 1, 1];
const { sin, cos, max, min, ceil } = Math;

function habitat(S, y, H, signs) {
  const { kind, a, b, at, x, z, yaw } = y;
  const pool = kind === 'seal' || kind === 'otter';
  const grass = ['pony', 'alpaca', 'kangaroo', 'gibbon'].includes(kind);
  const climb = ['bear', 'fox', 'gibbon', 'otter', 'meerkat'].includes(kind);
  const fence = kind === 'gibbon' ? 5.4 : kind === 'bear' ? 3.6 : kind === 'fox' ? 2.6 : 1.18;
  const rim = [
    [-a + 0.17 * a, b],
    [a * 0.83, b],
    [a, b * 0.62],
    [a, -b * 0.63],
    [a * 0.78, -b],
    [-a * 0.78, -b],
    [-a, -b * 0.63],
    [-a, b * 0.62],
  ];
  const ground = (u, v) => H(...at(u, v));
  const start = S.tris * 3;
  // Grade a gentle terrace on the DEM. Keep the surface of pools level.
  const grad = (u, v) => (pool ? 0 : max(-0.13, min(0.13, (ground(u, v) - ground(-u, -v)) / (2 * (u + v)))));
  const du = grad(a, 0),
    dv = grad(0, b);
  const dx = cos(yaw) * du + sin(yaw) * dv,
    dz = cos(yaw) * dv - sin(yaw) * du;
  let base = ground(0, 0);
  for (const [u, v] of rim) base = max(base, ground(u, v) - u * du - v * dv);
  base += pool ? 0.38 : 0.09;
  const level = (X, Z) => base + (X - x) * dx + (Z - z) * dz;
  S.at(x, base, z, yaw);
  const floor = pool ? blue : grass ? turf : sand;
  S.slab(rim, -3, 0, stone, { top: floor });
  const topEnd = S.tris * 3;
  const bar = (p, q, r, col = steel) => S.bar(p, q, r, r, r < 0.05 ? 3 : 4, col);
  for (let i = 0; i < rim.length; i++) {
    const [u, v] = rim[i],
      [U, V] = rim[(i + 1) % rim.length],
      span = Math.hypot(U - u, V - v);
    const n = ceil(span / 2.5),
      pt = (t, h) => [u + t * (U - u), h, v + t * (V - v)];
    const height = i === 4 ? max(2.1, fence) : fence;
    for (let j = 0; j < n; j++) {
      const p = pt(j / n, 0);
      bar(p, pt(j / n, height), 0.075, climb ? steel : wood);
      if (climb && i !== 0) for (let k = 1; k < 4; k++) bar(pt((j + k / 4) / n, 0), pt((j + k / 4) / n, height), 0.012);
    }
    bar(pt(0, 0.08), pt(1, 0.08), 0.085, stone);
    for (let h = height; h > 0.22; h -= i === 0 && climb ? height : climb ? 0.55 : 0.5)
      bar(pt(0, h), pt(1, h), h === height ? 0.055 : climb ? 0.012 : 0.036);
  }
  if (climb && fence > 2) for (let i = -3; i <= 3; i++) bar([(a * i) / 4, fence, -b], [(a * i) / 4, fence, b], 0.016);
  const end = S.tris * 3;
  // A low timber visitor rail stands apart from the inner barrier.
  for (let i = -3; i <= 3; i++) {
    const u = (a * i) / 4,
      v = b + 0.68,
      low = ground(u, v) - base;
    bar([u, low - 0.2, v], [u, low + 1, v], 0.065, wood);
    if (i < 3) bar([u, low + 0.95, v], [u + a / 4, ground(u + a / 4, v) - base + 0.95, v], 0.06, wood);
  }
  // A strip of paving follows the terrain on the public side of the rail.
  for (let i = -5; i < 5; i++) {
    const u = a * i * 0.16,
      U = u + 0.16 * a - 0.02;
    const p = (x, z) => [x, ground(x, z) - base + 0.045, z];
    S.quad(p(u, b + 0.38), p(u, b + 3), p(U, b + 3), p(U, b + 0.38), tint([0.75, 0.71, 0.63], 0.93 + 0.09 * hash(i, x)));
  }
  const backStart = S.tris * 3;
  banks(S, y);
  // Split stone, shade and cover at the back. The centre lane remains clear.
  for (let i = 0; i < 8; i++) {
    const u = (hash(i, x) - 0.5) * 1.43 * a,
      v = -b * (0.7 + 0.15 * hash(x, i));
    const r = 0.23 + hash(i, z) * min(0.58, b * 0.11);
    S.rock(u, 0, v, r * 1.3, r, r, tint(stone, 0.78 + hash(i, 5) * 0.4), { seed: i, sides: 6, rows: 2 });
  }
  if (pool) {
    for (let i = 0; i < 33; i++) {
      const u = (hash(i, x + 2) - 0.5) * 1.58 * a,
        v = (hash(i, z + 8) - 0.5) * 1.45 * b;
      S.tri([u, 0.012, v], [u + 0.35, 0.012, v + 0.06], [u + 0.85, 0.012, v], tint(blue, 1.12 + hash(i, 6) * 0.28));
    }
    for (let j = 0; j < 3; j++) S.box(a * 0.69, 0.01, -b * 0.65 + j * 0.5, 2, 0.45 - j * 0.12, 0.55, stone);
  } else if (!climb || kind === 'gibbon') {
    const w = min(a, 5),
      h = kind === 'elephant' ? 3.8 : 2.15;
    for (const side of [-1, 1]) bar([side * w * 0.48, 0, -0.66 * b], [side * w * 0.48, h, -0.66 * b], 0.12, bark);
    S.box(0, 0, -b * 0.93, w, h, 0.25, wood);
    S.box(0, h, -b * 0.77, w + 0.55, 0.19, b * 0.48, steel, { bottom: true });
    S.box(0, h - 0.19, -0.66 * b, w + 0.24, 0.2, 0.23, bark, { bottom: true });
    S.box(0, 0, -b * 0.93 + 0.14, w * 0.48, h * 0.83, 0.05, [0.18, 0.14, 0.105]);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) S.box(side * (0.3 + j * 0.06) * w, 0, -b * 0.93 + 0.14, 0.024, h, 0.05, bark);
    }
    const ridge = h + 0.98;
    for (const side of [-1, 1]) {
      const eave = side * (w * 0.59),
        front = -b * 0.504,
        rear = -b * 1.015;
      const a = [0, ridge, front],
        c = [eave, h + 0.126, front],
        d = [eave, h + 0.126, rear],
        e = [0, ridge, rear];
      S.quad(a, c, d, e, steel);
      S.quad(e, d, c, a, steel);
      bar(a, c, 0.108, wood);
      S.tri(a, c, [0, h + 0.12, front], bark);
      S.tri(c, a, [0, h + 0.12, front], bark);
      for (let i = 0; i < 6; i++) {
        const t = i / 6;
        bar([eave * t, ridge - 0.85 * t, front], [eave * t, ridge - 0.85 * t, rear], 0.041, tint(steel, 1.34));
      }
    }
  }
  // Clumps of sedge and broad leaves grow along the banks and shelter edges.
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const u = side * a * (0.54 + 0.31 * hash(x, i)),
        v = -b * (0.55 + 0.2 * hash(i, z));
      const h = (pool ? 0.46 : 0.85) * (0.4 + hash(i, x + 1));
      if (!pool)
        S.rock(u, 0.18 * h, v, 0.64 * h, 0.55 * h, 0.57 * h, tint([0.28, 0.47, 0.18], 0.8 + hash(z, i) * 0.55), {
          sides: 5,
          rows: 2,
        });
      for (let k = 0; k < 8; k++) {
        const angle = k * 2.4,
          r = 0.23 + 0.42 * hash(k, i);
        const tip = [u + h * r * sin(angle), h * (1.28 - r), v + h * r * cos(angle)];
        const l = [u - 0.095, 0, v - 0.04],
          right = [u + 0.095, 0, v + 0.04];
        const leaf = tint([0.47, 0.62, 0.2], 0.64 + 0.56 * hash(i, k));
        S.tri(l, right, tip, leaf);
        S.tri(right, l, tip, leaf);
      }
    }
  if (kind === 'gibbon') {
    for (const u of [-a * 0.8, a * 0.8]) bar([u, 0, 0], [u, 4.7, 0], 0.18, bark);
    for (const v of [-b * 0.255, b * 0.255]) bar([-a * 0.8, 3.45, v], [a * 0.8, 3.45, v], 0.055, wood);
    for (const u of [-a * 0.8, a * 0.8]) bar([u, 3.45, -b * 0.4], [u, 3.45, b * 0.4], 0.1, bark);
  }
  if (kind === 'bear' || kind === 'fox') {
    bar([-a * 0.66, 0.12, -b * 0.6], [-a * 0.28, 1.18, -b * 0.63], 0.23, bark);
    S.box(-a * 0.4, 1.08, -b * 0.67, 2.4, 0.19, 1.45, wood);
  }
  // A two-colour species panel facing the visitor, with a numbered route.
  const backEnd = S.tris * 3;
  const [sx, sz] = y.sign,
    sy = H(sx, sz);
  S.at(sx, sy, sz, yaw);
  // Offset the panel from the centre of the arrival point.
  S.box(-1.18, 0, 0, 0.12, 1.3, 0.13, steel);
  S.box(-1.18, 0.76, 0, 1.68, 0.68, 0.1, wood);
  signs.push(S.tris * 3);
  S.quad([-1.98, 0.8, 0.055], [-0.38, 0.8, 0.055], [-0.38, 1.4, 0.055], [-1.98, 1.4, 0.055], white);
  const pts = rim.flatMap((p) => at(...p));
  const xs = rim.map((p) => at(...p)[0]),
    zs = rim.map((p) => at(...p)[1]);
  return {
    ...y,
    base,
    level,
    dx,
    dz,
    topEnd,
    pool,
    grade: [
      [start, end],
      [backStart, backEnd],
    ],
    wall: {
      pts,
      x0: min(...xs),
      x1: max(...xs),
      z0: min(...zs),
      z1: max(...zs),
      top: base + fence + Math.abs(du * a) + Math.abs(dv * b),
    },
  };
}

export function grounds(ctx) {
  const S = sculpt(),
    H = (x, z) => ctx.G().heightAt(x, z),
    signs = [];
  const pens = yards.map((y) => habitat(S, y, H, signs));
  walks(S, H);
  const mesh = ctx.mesh(S, 'neungdong-yards');
  const pos = mesh.geometry.attributes.position;
  for (const pen of pens)
    for (const [from, to] of pen.grade)
      for (let i = from; i < to; i++) {
        pos.setY(i, pos.getY(i) + pen.level(pos.getX(i), pos.getZ(i)) - pen.base);
      }
  mesh.geometry.computeBoundingSphere();
  mesh.castShadow = false;
  const T = ctx.THREE,
    canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const pen = canvas.getContext('2d'),
    uv = new Uint16Array(pos.count * 2);
  pen.scale(0.25, 0.25);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, 1024, 1024);
  pens.forEach((y, i) => {
    const row = (i % 5) * 192,
      col = i < 5 ? 0 : 512;
    pen.fillStyle = '#154b44';
    pen.fillRect(col, row, 512, 192);
    pen.fillStyle = '#ffc858';
    pen.fillRect(col + 8, row + 14, 104, 164);
    pen.fillStyle = '#183f35';
    pen.font = 'bold 48px sans-serif';
    pen.fillText(String(i + 1).padStart(2, '0'), col + 25, row + 111);
    pen.fillStyle = '#fffbe5';
    pen.font = 'bold 63px sans-serif';
    pen.fillText(y.name, col + 126, row + 118, 364);
    const lo = 1 - (row + 188) / 1024,
      hi = 1 - (row + 4) / 1024;
    const l = (col + 4) / 1024,
      r = (col + 508) / 1024;
    uv.set(
      [l, lo, r, lo, r, hi, l, lo, r, hi, l, hi].map((t) => Math.round(t * 65535)),
      signs[i] * 2,
    );
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  const colours = mesh.geometry.attributes.color.array;
  for (let i = 3; i < colours.length; i += 4)
    colours[i] = colours[i - 2] > colours[i - 3] * 1.7 && colours[i - 2] > colours[i - 1] * 1.7 ? 3 : 0;
  for (const y of pens) for (let i = y.grade[0][0]; i < y.topEnd; i++) colours[4 * i + 3] = y.pool ? 2 : 1;
  indexCorners(T, mesh.geometry);
  // The sign atlas is 256 px across, so one byte locates a texel.
  const packed = Uint8Array.from(mesh.geometry.attributes.uv.array, (t) => Math.round(t / 257));
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(packed, 2, true));
  mesh.material = new T.MeshLambertMaterial({ map, vertexColors: true });
  const time = { value: 0 };
  finish(mesh.material, false, time);
  return {
    time,
    mesh,
    pens,
    dispose() {
      mesh.geometry.dispose();
      map.dispose();
      mesh.material.dispose();
    },
  };
}
