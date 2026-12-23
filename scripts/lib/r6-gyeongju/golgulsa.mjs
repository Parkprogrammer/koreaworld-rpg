// Golgulsa: the tuff cliff with weathered caves, the rock-cut seated Buddha (Treasure 581, about 4 m
// tall) under its clear shelter roof, and the cave chapel with a tiled front at the foot.
// Published: figure 4 m, seated, raised crown, petals and flames in the halo, regular robe folds,
// twelve caves in the rock (encykorea.aks.ac.kr E0041004). Place: temple point 35.8031, 129.4056
// (wikiwand.com Golgul_Temple), moved to the steep east-facing slope above the mapped halls.
// Estimated: exact place and facing, size and shape of the rock, caves, shelter, steps, chapel.
import { createLeveled, addBlob, addStrut, addBox, ribbon, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './hanok.mjs';
import { hall } from './halls.mjs';
import { P } from './parts.mjs';

export const F = { ry: 1.05 };
const W = 19, BX = 1.5, BY = 10.4; // half width, Buddha base point
const ROCK = [0x94866d, 0xa3967c, 0x85785f, 0xac9f87];

const rnd = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j); return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v; }
const CAVES = [[-11.5, 6.6, 1.5, 1.3, 1.9], [-7, 9.4, 1.1, 1, 1.5], [-4.6, 5, 1.3, 1.1, 1.7], [6.8, 7.4, 1.5, 1.2, 1.9], [10.4, 4.2, 1.6, 1.4, 2], [11.8, 9.2, 1, .8, 1.3], [5.8, 2.6, 1.2, 1.2, 1.5], [-9.3, 12.6, 1, .8, 1.2], [8.2, 12.2, .9, .8, 1.2]];
const PROF = [[-1.5, -6], [-.4, -1], [0, 2.5], [-.3, 5.5], [.5, 8.5], [.9, 11], [1.2, 14], [2.4, 16.8], [5.5, 18.8], [10, 18.2], [17, 13.5], [26, 6]];
function rock(U, v) {
  const t = v * (PROF.length - 1), i = Math.min(PROF.length - 2, Math.floor(t)), f = t - i, back = PROF[i][0] + (PROF[i + 1][0] - PROF[i][0]) * f, y0 = PROF[i][1] + (PROF[i + 1][1] - PROF[i][1]) * f;
  const x = U * W * (1 - .1 * Math.max(0, y0) / 19), side = Math.abs(U) ** 3, y = y0 > 0 ? y0 * (1 - .62 * side) * (.9 + .2 * noise(x * .16 + 5, 3)) : y0;
  const near = Math.exp(-(((x - BX) / 3) ** 4) - (((y - BY - 2.2) / 3) ** 4));
  let z = -back - 11 * Math.abs(U) ** 2.6 + ((noise(x * .22, y * .18) - .5) * 4.2 + (noise(x * .6 + 9, y * .5) - .5) * 2 + (noise(x * 1.3, y * 1.4 + 4) - .5) * .8) * (1 - near) - near * .7, dark = 0;
  if (y0 < 17.5 && v < .75) for (const [cx, cy, rx, ry, dep] of CAVES) { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2, k = Math.exp(-(q ** 2) * .8); z -= dep * k; dark = Math.max(dark, k); }
  return { p: [x, y, z], dark, near };
}
const face = (x, y) => { let best = 0, e = 1e9; for (let k = 0; k <= 60; k++) for (const v of [.2 + .5 * k / 60]) { const q = rock(x / W / (1 - .1 * Math.max(0, y) / 19), v); if (Math.abs(q.p[1] - y) < e) { e = Math.abs(q.p[1] - y); best = q.p[2]; } } return best; };

function buddha(L, z) {
  const { b, d } = L, S = 0xb5aa92, D = 0x9d927b;
  const lump = (x, y, o, rx, ry, rz, sub = 1, hex = S) => addBlob(b, { x: BX + x, y: BY + y, z: z + o, rx, ry, rz, hex, shadeHex: hex, sunHex: hex, jit: 0, sub, flattenBottom: 1, skyBias: .1 });
  // Halo: a shallow disc with a petal ring and flame edge.
  const N = 20, c = [BX, BY + 3.05, z + .05];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, e = (i + 1) / N * Math.PI * 2, m = (a + e) / 2, R = (t, r, o = .05) => [BX + Math.cos(t) * r, BY + 3.05 + Math.sin(t) * r, z + o];
    b.pushTri(0, c, R(a, 1.15), R(e, 1.15), 0xb9ae96, [0, 0, 1]); b.pushQuad(0, R(a, 1.15), R(e, 1.15), R(e, 1.5, -.3), R(a, 1.5, -.3), D, [0, 0, 1]);
    d.pushTri(0, R(a + .03, .72, .09), R(e - .03, .72, .09), R(m, 1.1, .1), S, [0, 0, 1]); }
  lump(0, .1, .35, 2.05, .62, .75); lump(-1.15, .32, .6, .95, .42, .6); lump(1.15, .32, .6, .95, .42, .6);
  lump(0, 1.45, .2, 1.02, 1.35, .55); lump(0, 2.25, .16, 1.28, .55, .45); lump(-1.12, 1.45, .24, .3, .95, .32); lump(1.12, 1.45, .24, .3, .95, .32);
  lump(0, 3.05, .38, .52, .68, .48, 2); lump(0, 3.72, .32, .27, .26, .26); lump(0, 2.55, .3, .3, .3, .3);
  lump(-.35, .75, .78, .42, .2, .26); lump(.55, .6, .85, .4, .18, .22);
  // Regular parallel robe folds and the face, close range.
  const fold = (pts, h = .035) => ribbon(d, pts.map(([x, y, o]) => [BX + x, BY + y, z + o]), h, 0x8f836c);
  for (let i = 0; i < 6; i++) { const y = 2.35 - i * .27, w = .62 - i * .03; fold([[-w, y + .16, .5], [-w * .5, y - .02, .74], [0, y - .09, .8], [w * .5, y - .02, .74], [w, y + .16, .5]]); }
  for (let i = 0; i < 4; i++) fold([[-1.6 + i * .12, .42 - i * .12, 1.08], [-.6, .2 - i * .1, 1.18], [.6, .2 - i * .1, 1.18], [1.6 - i * .12, .42 - i * .12, 1.08]]);
  for (const s of [-1, 1]) { fold([[s * .09, 3.18, .85], [s * .2, 3.16, .84], [s * .31, 3.19, .78]], .045); fold([[s * .08, 3.32, .84], [s * .2, 3.35, .82], [s * .34, 3.29, .76]], .035); lump(s * .53, 3.0, .32, .09, .32, .14, 0); }
  fold([[-.14, 2.8, .82], [0, 2.77, .86], [.14, 2.8, .82]], .05);
  d.pushTri(0, [BX - .09, BY + 2.93, z + .84], [BX + .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xd0c7b1); d.pushTri(0, [BX, BY + 2.95, z + .96], [BX - .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xd0c7b1); d.pushTri(0, [BX, BY + 2.95, z + .96], [BX + .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xb8ad95);
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .8, .52], matte: { rough: .93, metal: 0 } }), { b, d } = L;
  place(L, F, () => {
    const col = (u, v) => { const U = u * 2 - 1, r = rock(U, v), n = noise(r.p[0] * .5, r.p[1] * .7 + 3) * .6 + noise(r.p[0] * 1.7, r.p[1] * 1.5) * .4;
      if (r.dark > .3) return tone(0x6a5f4e, 1 - r.dark * .45);
      if (r.near > .4) return 0xa69a80;
      if (v > .72 && n > .35) return n > .6 ? 0x7f7f58 : 0x8a8a5c;
      return tone(ROCK[Math.floor(n * 3.99)], .92 + .16 * noise(r.p[0] * .3, r.p[1] * 2.2)); };
    // Broken faces, not a smooth skin: every triangle keeps its own normal.
    const NU = 42, NV = 29, grid = Array.from({ length: NV + 1 }, (_, j) => Array.from({ length: NU + 1 }, (_, i) => { const edge = !i || i === NU || !j || j === NV, u = (i + (edge ? 0 : (rnd(i, j) - .5) * .6)) / NU, v = (j + (edge ? 0 : (rnd(j, i + 40) - .5) * .5)) / NV; return { p: rock(u * 2 - 1, v).p, u, v }; }));
    const tri = (e, f, g) => b.pushTri(0, e.p, f.p, g.p, col((e.u + f.u + g.u) / 3, (e.v + f.v + g.v) / 3));
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const [e, f, g, h] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]; if (rnd(i + 3, j + 9) > .5) { tri(e, f, g); tri(e, g, h); } else { tri(e, f, h); tri(f, g, h); } }
    const zf = rock(BX / W, .45).p[2], z = Math.max(zf, face(BX, BY + 2)) + .1; buddha(L, z);
    // Viewing ledge with a stone kerb and steel rail.
    const LY = BY - 1.05; addBox(b, BX - 4.6, BX + 5, LY - 1.2, LY, z - 2.5, z + 3.1, 0xa79b86, 0, { bottom: true }); addBox(b, BX - 4.6, BX + 5, LY, LY + .06, z + .4, z + 3.1, 0xb9b2a4);
    for (let i = 0; i < 5; i++) addBox(b, BX - 4 + i * 2.1, BX - 3.6 + i * 2.1, LY - 5.5, LY - 1.2, z - .6, z + 2.4 - (i % 2) * .4, 0x8a7e69);
    const rail = (a, c) => { const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.5)); for (const h of [.4, .75, 1.1]) ribbon(h > 1 ? b : d, [[a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]]], h > 1 ? .07 : .04, 0xb4b8b8); for (let i = 0; i <= n; i++) { const p = a.map((v, k) => v + (c[k] - v) * i / n); addStrut(b, p, [p[0], p[1] + 1.12, p[2]], .035, 0xb4b8b8); } };
    rail([BX - 4.5, LY, z + 3], [BX + 4.9, LY, z + 3]); rail([BX - 4.5, LY, z + 3], [BX - 4.5, LY, z + .2]);
    // Clear barrel shelter on steel posts.
    const R = 3.9, CY = BY + 4.15, N = 8, arc = (i, o) => { const a = Math.PI * i / N; return [BX - Math.cos(a) * R, CY + Math.sin(a) * 1.75, o]; };
    for (let i = 0; i < N; i++) { const [p, q] = [arc(i, z - .9), arc(i + 1, z - .9)], [r, s] = [arc(i + 1, z + 2.7), arc(i, z + 2.7)]; b.pushQuad(GLASS, p, q, r, s, 0xc3d0d2, [0, 1, 0]); }
    for (const o of [z + 2.7, z + .9]) for (let i = 0; i < N; i++) addStrut(o > z + 2 ? b : d, arc(i, o), arc(i + 1, o), .06, 0x8f9698);
    for (let i = 0; i <= N; i += 2) addStrut(b, arc(i, z - .9), arc(i, z + 2.75), .045, 0x9aa1a3);
    for (const s of [0, N]) addStrut(b, [arc(s, 0)[0], LY, z + 2.7], arc(s, z + 2.7), .08, 0x8f9698);
    b.pushQuad(GLOW, [BX - 1.4, LY + .1, z + 1.5], [BX + 1.4, LY + .1, z + 1.5], [BX + 1.4, LY + .22, z + 1.4], [BX - 1.4, LY + .22, z + 1.4], 0xefe0bd, [0, 1, -.4]);
    // Steps climbing along the rock from the right.
    const a = [15.5, -.4, 2.6], c = [BX + 5, LY, z + 1.8], n = 26, dir = [c[0] - a[0], c[2] - a[2]], l = Math.hypot(...dir), nx = -dir[1] / l * .75, nz = dir[0] / l * .75;
    for (let i = 0; i < n; i++) { const p = k => a.map((v, m) => v + (c[m] - v) * k / n), [e, f] = [p(i), p(i + 1)], y = f[1];
      b.pushQuad(0, [e[0] - nx, y, e[2] - nz], [e[0] + nx, y, e[2] + nz], [f[0] + nx, y, f[2] + nz], [f[0] - nx, y, f[2] - nz], 0xb4ac9d, [0, 1, 0]);
      b.pushQuad(0, [e[0] - nx, e[1] - .02, e[2] - nz], [e[0] + nx, e[1] - .02, e[2] + nz], [e[0] + nx, y, e[2] + nz], [e[0] - nx, y, e[2] - nz], 0x8f877a, [-dir[0], 0, -dir[1]]); }
    for (const s of [-1, 1]) { b.pushQuad(0, [a[0] + s * nx, -3, a[2] + s * nz], [c[0] + s * nx, LY - 5, c[2] + s * nz], [c[0] + s * nx, c[1] - .02, c[2] + s * nz], [a[0] + s * nx, a[1] - .02, a[2] + s * nz], 0x8a7e69); }
    rail([a[0] - nx, a[1], a[2] - nz], [c[0] - nx, c[1], c[2] - nz]); rail([a[0] + nx, a[1], a[2] + nz], [c[0] + nx, c[1], c[2] + nz]);
    // Small white figures inside the larger caves.
    for (const [x, y, , ry] of [CAVES[0], CAVES[3], CAVES[4]]) { const q = face(x, y); addBlob(d, { x, y: y - ry * .35, z: q + .45, rx: .26, ry: .42, rz: .24, hex: 0xd2cdc0, shadeHex: 0xb8b2a4, sunHex: 0xd8d4c8, jit: 0, sub: 0 }); addBlob(d, { x, y: y - ry * .35 + .52, z: q + .45, rx: .15, ry: .19, rz: .15, hex: 0xd2cdc0, shadeHex: 0xb8b2a4, sunHex: 0xd8d4c8, jit: 0, sub: 0 }); }
    // Cave chapel: a tiled front built against the rock.
    place(L, { x: -8.6, z: 2.4 }, () => hall(L, { xs: [-3.9, -1.3, 1.3, 3.9], zs: [-2.6, 1.2], floor: .5, foot: -4, head: 3.3, r: .17, wood: P.red, X: 5, Z: 3.4, y: 3.9, h: 1.9, base: .8, stair: 2, sides: { front: 'door', back: 'wall', left: 'wall', right: 'wall' }, leaves: 2, bg: 2.6, bout: .6, lit: k => k === 1, roof: { lift: .2, gap: 1.1, rafters: 1.3, ornament: .2 } }));
  });
  return L;
}
export const coll = [
  { pts: boxPts(F, -13, 13, -9, .2), h: 16 }, { pts: boxPts(F, -17, 17, -16, -9), h: 14 },
  { pts: boxPts(F, -12.9, -4.3, -.6, 3.9), h: 4.4 }, { pts: boxPts(F, 6, 16.5, -.5, 3.8), h: 5 },
];
