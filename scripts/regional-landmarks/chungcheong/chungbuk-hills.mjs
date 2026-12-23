// Chungbuk hills and lakes: towers, dams, fortresses and one very old bridge. Outlines and headings come from the map where it
// has them, dimensions from public records. Every place says in its notes what is documented and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/chungbuk-hills.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addBox, addPaljakRoof } from '../../lib/heritage-park-kit.mjs';
import {
  WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, stairs, flagpole,
  letters, finishSite, toWorld, groundAt,
} from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, max, min, abs, floor, hypot, round, sign } = Math;
const site = (b, o) => finishSite(b, { ...o });
const lerp = (a, c, t) => a + (c - a) * t;
// Piecewise linear table [[t, a, b, ...], ...]
const table = (T, t) => { let i = 0; while (i + 2 < T.length && T[i + 1][0] < t) i++; const A = T[i], B = T[i + 1], k = max(0, min(1, (t - A[0]) / (B[0] - A[0]))), s = k * k * (3 - 2 * k); return A.map((v, j) => (j ? lerp(v, B[j], s) : t)); };
// Ground heights at local points, relative to the origin of the place.
const ground = (o, pts) => { const [X, Z] = latLonToXZ(o.lat, o.lon), H = groundAt([[X, Z], ...pts.map(([x, z]) => { const [a, c] = toWorld(x, z, o.ry); return [X + a, Z + c]; })], o.town ?? true); return H.slice(1).map(h => h - H[0]); };
const pick = (b, C) => C[floor(b.rng() * C.length) % C.length];
const box = (b, x0, x1, y0, y1, z0, z1, hex, bucket = WALL) => addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket);
// Tube of changing radius.
function limb(b, pts, radii, hex, { sides = 12, bucket = WALL, flatZ = 1 } = {}) {
  const n = pts.length - 1, e = pts[n].map((c, j) => abs(c - pts[0][j])), alongZ = e[2] > e[1];
  const P = t => { t = max(0, min(n, t)); const i = min(n - 1, floor(t)); return pts[i].map((c, j) => lerp(c, pts[i + 1][j], t - i)); };
  sheet(b, (u, v) => {
    const t = v * n, i = min(n - 1, floor(t)), k = t - i, p = pts[i].map((c, j) => lerp(c, pts[i + 1][j], k)), r = lerp(radii[i], radii[i + 1], k);
    const q = P(t - .6), d = P(t + .6).map((c, j) => c - q[j]), l = hypot(...d) || 1, D = d.map(c => c / l);
    const A = alongZ ? [0, 1, 0] : [0, 0, 1]; let U = [A[1] * D[2] - A[2] * D[1], A[2] * D[0] - A[0] * D[2], A[0] * D[1] - A[1] * D[0]]; const m = hypot(...U); U = U.map(c => c / m);
    const V = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], a = u * 2 * PI;
    return p.map((c, j) => c + (U[j] * cos(a) + V[j] * sin(a) * (j === 2 ? flatZ : 1)) * r);
  }, sides, n * 3, hex, { bucket });
}

// ---- Beopjusa: the gilt standing Maitreya -------------------------------------------------------------------------
sites['boeun-beopjusa-buddha'] = async () => {
  const b = createHeritageBuilder({ seed: 33, emissive: [.5, .4, .2], waterOpts: { rough: .34, metal: .36 } });
  const G = '#e2ae48', gLo = '#b98a34', S = '#bdb8ac', S2 = '#a9a498', S3 = '#cdc8bc';
  // two round granite terraces with a balustrade, open where the steps rise to the front
  const terrace = (r, y0, y1, w) => {
    prism(b, ellipse(0, 0, r, r, 48), y0, y1 - .22, S2); prism(b, ellipse(0, 0, r + .15, r + .15, 48), y1 - .22, y1, S3, { bottom: true });
    for (let k = 1; k < 3; k++) lathe(b, 0, 0, [[r + .03, lerp(y0 > 0 ? y0 : -.2, y1, k / 3)], [r + .03, lerp(y0 > 0 ? y0 : -.2, y1, k / 3) + .05]], '#8d887d', { sides: 48 });
    const R = r - .3, g = Math.asin((w + .15) / R), a0 = PI / 2 + g, a1 = PI / 2 - g + 2 * PI, n = round((a1 - a0) * R / 2.7);
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = R * cos(a), z = R * sin(a); lathe(b, x, z, [[.18, y1], [.18, y1 + 1.05], [0, y1 + 1.3]], S3, { sides: 4, smooth: false }); }
    for (const h of [.42, .8]) lathe(b, 0, 0, [[R - .07, y1 + h], [R + .07, y1 + h], [R + .07, y1 + h + .13], [R - .07, y1 + h + .13], [R - .07, y1 + h]].reverse(), S, { sides: n, a0, a1, smooth: false });
  };
  terrace(16.3, -5, 1.6, 3); terrace(10.8, 1.6, 3.2, 2.4);
  prism(b, rect(-3.4, 3.4, 14, 16.2), -5, 1.6, S2); stairs(b, -3, 3, 16.1, -.6, 1.6, S3); stairs(b, -2.4, 2.4, 10.6, 1.6, 3.2, S3);
  for (const [w, z, y0, y1, l] of [[3.2, 16, -.4, 1.6, 4.4], [2.6, 10.5, 1.6, 3.2, 3.2]]) for (const s of [-1, 1]) prism(b, rect(s * w - .2, s * w + .2, z, z + l), y0 - 1.5, (x, zz) => lerp(y1 + .3, y0 + .5, (zz - z) / l), S);
  // round pedestal to y 8 with the door to the hall inside, panels and two rows of lotus petals
  lathe(b, 0, 0, [[7.6, 2.3], [7.6, 2.9], [7.1, 3.1], [6.7, 3.1], [6.7, 5.7], [7.1, 5.7], [7.2, 6.05]], [S3, S2, S2, S, S2, S3], { sides: 40, smooth: false });
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 2 * PI, f = wallFrame([6.72 * cos(a - .02), 6.72 * sin(a - .02)], [6.72 * cos(a + .02), 6.72 * sin(a + .02)]); rib(b, f, -.12, .4, 3.1, 5.7, -.1, .16, S3); }
  const petal = (a, r, y, w, h, out, c) => { const N = [cos(a), sin(a)], T = [-sin(a), cos(a)]; sheet(b, (u, v) => { const s = (u - .5) * 2, ww = w * Math.sqrt(max(0, 1 - (2 * v - .75) ** 2 / 1.6)), o = r + out * sin(v * PI * .62) - .35 * s * s; return [N[0] * o + T[0] * s * ww, y + h * v, N[1] * o + T[1] * s * ww]; }, 4, 4, c); };
  for (let i = 0; i < 20; i++) { petal((i + .5) / 20 * 2 * PI, 6.4, 6.9, 1.1, -1.0, 1.0, S); petal(i / 20 * 2 * PI, 5.4, 6.85, 1.0, 1.05, 1.05, S3); }
  lathe(b, 0, 0, [[6.3, 6], [6, 6.9], [5.3, 7.2], [5.6, 8]], S2, { sides: 40 }); flat(b, ellipse(0, 0, 5.6, 5.6, 40), 8, S3);
  box(b, -1.5, 1.5, 3.2, 6.05, 6.2, 7.5, S3); box(b, -1, 1, 3.2, 5.3, 7.4, 7.55, '#4a3a2c'); letters(b, '용화전', { y: 5.45, z: 7.52, h: .42, hex: '#2c2a28', depth: .06 });
  // the figure, 25 m: robe with U folds
  const Y = 8, T = [[0, 3.05, 2.3, 0], [.6, 3.1, 2.3, 0], [3, 2.8, 2.1, 0], [8, 2.75, 2.15, 0], [11.5, 3.05, 2.3, .05], [14, 2.95, 2.15, .1], [17, 3.35, 2.3, .1], [18.8, 3.6, 2.05, 0], [19.8, 3.1, 1.7, -.05], [20.5, 1.7, 1.25, -.05], [20.9, 1.1, 1.05, 0]];
  const robe = (u, v) => { // u around, 0 at the back
    const y = v * 20.9, [, rx, rz, z0] = table(T, y), a = u * 2 * PI - PI / 2, q = u - .5, fr = max(0, 1 - abs(q) * 4.4);
    const e = min(1, (18.5 - y) / 3, y < .3 ? .4 : 1), wave = sin((y - q * q * 34) * 2 * PI / 1.5) * .12 * max(0, 1 - (abs(q) / .4) ** 3) * max(0, e) * (y < 17.5 ? 1 : .5) + (y < 6 ? cos(u * 2 * PI * 14) * .1 * (1 - y / 6) : 0);
    const legs = y < 11 ? -.32 * Math.exp(-((q / .035) ** 2)) * (1 - y / 11) : 0, k = 1 + (wave + legs * fr) / rx;
    const sq = .86 + .14 * (abs(cos(a)) ** 4 + abs(sin(a)) ** 4);
    return [cos(a) * rx * k / sq * .97, Y + y, z0 + -sin(a) * rz * k / sq * .97 * -1];
  };
  sheet(b, (u, v) => robe(1 - u, v), 46, 54, (u, v) => (v < .02 ? gLo : G), { bucket: GLASS });
  // feet, V of the bare chest, neck, head
  for (const s of [-1, 1]) { limb(b, [[s * 1.15, Y + .35, 1.2], [s * 1.25, Y + .32, 2.5], [s * 1.3, Y + .2, 3.2]], [.62, .6, .06], G, { bucket: GLASS, sides: 10 }); }
  sheet(b, (u, v) => { const s = (u - .5) * 2, y = 16.9 + v * 3.6, w = .1 + 1.05 * v; const [, rx, rz, z0] = table(T, y); const x = s * w; return [x, Y + y, z0 + rz * Math.sqrt(max(0, 1 - (x / rx) ** 2)) * .99 + .1]; }, 8, 6, '#ecc05e', { bucket: GLASS });
  for (const s of [-1, 1]) limb(b, [[s * 1.35, Y + 20.4, 1.0], [s * 1.0, Y + 18.7, 2.15], [0, Y + 16.8, 2.62]], [.16, .2, .2], gLo, { bucket: GLASS, sides: 6 });
  lathe(b, 0, 0, [[1.08, Y + 20.3], [.92, Y + 20.8], [.98, Y + 21.1], [.9, Y + 21.6]], G, { bucket: GLASS, sides: 20 });
  const hy = Y + 22.75;
  sheet(b, (u, v) => { // head
    const a = u * 2 * PI, p = (v - .5) * PI, f = max(0, sin(a)), c = cos(p); let r = 1.42 * (1 - .1 * max(0, -sin(p)) * 1.4);
    const x = cos(a) * c, yy = sin(p), z = sin(a) * c, nose = f * Math.exp(-((x / .13) ** 2) - (((yy + .08) / .24) ** 2)) * .3, brow = f * Math.exp(-(((yy - .2 + x * x * .35) / .06) ** 2)) * (abs(x) > .06 && abs(x) < .72 ? .07 : 0), eye = -f * Math.exp(-(((abs(x) - .36) / .17) ** 2) - (((yy - .05) / .1) ** 2)) * .1, lip = f * Math.exp(-((x / .2) ** 2) - (((yy + .5) / .07) ** 2)) * .12, chin = f * Math.exp(-((x / .25) ** 2) - (((yy + .8) / .14) ** 2)) * .1;
    return [-x * r, hy + yy * 1.72, z * (1.42 + nose + brow + eye + lip + chin)];
  }, 44, 34, (u, v) => (u > .5 && u < 1 || v > .72 + .04 * abs(u - .25) ? '#8a672d' : G), { bucket: GLASS });
  lathe(b, 0, -.12, [[1.28, hy + 1.02], [1.0, hy + 1.42], [.78, hy + 1.62], [.74, hy + 1.9], [.45, hy + 2.18], [0, hy + 2.25]], '#8a672d', { bucket: GLASS, sides: 20 });
  for (let k = 0; k < 4; k++) for (let i = 0; i < 20; i++) { const p = .62 + k * .17, a = (i + k % 2 / 2) / 20 * 2 * PI, R = 1.5, x = cos(a) * cos(p) * R, z = sin(a) * cos(p) * R; if (k < 1 && z > .4) continue; lathe(b, x, z, [[.13, hy + sin(p) * 1.72 - .05], [.1, hy + sin(p) * 1.72 + .1], [0, hy + sin(p) * 1.72 + .15]], '#7a5926', { bucket: GLASS, sides: 4 }); }
  for (const s of [-1, 1]) limb(b, [[s * 1.45, hy + .45, -.05], [s * 1.62, hy + .1, 0], [s * 1.55, hy - .6, .05], [s * 1.46, hy - 1.35, .12]], [.12, .26, .2, .17], G, { bucket: GLASS, sides: 8 });
  // arms with hanging sleeves. The statue's right hand (left for the viewer) is raised, the other lowered, both palms out.
  const hand = (x, y, z, up, s) => { const d = up ? 1 : -1;
    limb(b, [[x, y - d * .3, z], [x, y + d * .55, z + .08], [x, y + d * 1.05, z + .1]], [.38, .56, .5], '#e8b954', { bucket: GLASS, sides: 10, flatZ: .45 });
    for (let i = 0; i < 4; i++) { const fx = x - .4 + i * .265, L = [.95, 1.15, 1.1, .85][s > 0 ? i : 3 - i]; limb(b, [[fx, y + d * .95, z + .1], [fx * 1 + (i - 1.5) * .03, y + d * (.95 + L * .55), z + .16], [fx + (i - 1.5) * .05, y + d * (.95 + L), z + (up ? .1 : .3)]], [.135, .13, .07], '#e8b954', { bucket: GLASS, sides: 6 }); }
    limb(b, [[x - s * .42, y + d * .2, z + .05], [x - s * .72, y + d * .75, z + .22], [x - s * .78, y + d * 1.1, z + .25]], [.18, .15, .08], '#e8b954', { bucket: GLASS, sides: 6 }); };
  limb(b, [[-3, Y + 19, 0], [-3.75, Y + 17, .15], [-4.0, Y + 14.7, .6], [-3.85, Y + 15.2, 1.7], [-3.7, Y + 16.4, 2.5]], [.75, 1.05, 1.05, .95, .62], G, { bucket: GLASS, sides: 14 }); hand(-3.7, Y + 16.65, 2.6, true, 1);
  limb(b, [[3, Y + 19, 0], [3.75, Y + 17, .15], [4.05, Y + 14.4, .45], [4.1, Y + 12.4, 1.25], [4.1, Y + 11.4, 1.7]], [.75, 1.05, 1.05, .85, .6], G, { bucket: GLASS, sides: 14 }); hand(4.1, Y + 11.1, 1.85, false, -1);
  for (const [s, y1, z1, y0] of [[-1, 15.2, 1.45, 5.4], [1, 13.2, .95, 4.4]]) sheet(b, (u, v) => { const a = u * 2 * PI, w = .75 - .1 * v + .07 * cos(a * 5), y = lerp(y1, y0, v); return [s * (3.75 - .75 * v) - cos(a) * w * 1.15, Y + y + (v > .9 ? sin(a * 2) * .22 - sin(a) * .5 : 0), z1 - .9 * v + sin(a) * w * 1.3]; }, 20, 8, G, { bucket: GLASS });
  // stone lanterns and the offering table in front
  for (const s of [-1, 1]) { lathe(b, s * 6.5, 20, [[.7, -1], [.7, .25], [.25, .4], [.22, 1.6], [.6, 1.85], [.6, 2]], S2, { sides: 8, smooth: false }); lathe(b, s * 6.5, 20, [[.42, 2], [.42, 2.6]], '#d8c48e', { sides: 8, bucket: LIT, smooth: false }); lathe(b, s * 6.5, 20, [[.95, 2.6], [.85, 2.8], [.2, 3.2], [.12, 3.5], [0, 3.6]], S2, { sides: 8, smooth: false }); }
  box(b, -1.6, 1.6, 3.2, 4.2, 8.4, 9.1, S3);
  await site(b, { id: 'boeun-beopjusa-buddha', name: '보은 법주사 금동미륵대불', en: 'Beopjusa Gilt-bronze Maitreya, Boeun', gu: '보은', enGu: 'Boeun',
    lat: 36.54202, lon: 127.83264, ry: .985, town: false, footprint: [...ellipse(0, 0, 17, 17, 20, 2.1, 7.32), [8, 21], [-8, 21]], coll: [{ pts: ellipse(0, 0, 16.3, 16.3, 16).flat(), h: 1.6 }, { pts: ellipse(0, 0, 10.8, 10.8, 14).flat(), h: 3.2 }, { pts: ellipse(0, 0, 7.4, 7.4, 10).flat(), h: 8 }, [-4.6, 4.6, -2.4, 3, 33]], near: 2200,
    notes: 'Documented: bronze standing Maitreya 33 m high, consecrated in 1989 on the site of the lost Yonghwabojeon hall, with the Yonghwajeon hall below its pedestal since 1990, https://encykorea.aks.ac.kr/Article/E0022716 . Generally known but not found in a source that could be read: the gilding, the split into a 25 m figure on an 8 m pedestal, and the place west of the wooden pagoda Palsangjeon. The map has no outline: position, the two round terraces (radius about 16 and 11 m) and the steps on the east-south-east side compared with satellite imagery; that the figure faces those steps is taken from them. Heights of the terraces, the door in the pedestal, the drapery, the hands and the lettering are estimates. Modelled by hand, no imagery used in the model.' });
};

// ---- Nongdari: 28 piers of rough stone laid like fish scales, one line of slabs on top ------------------------------
sites['jincheon-nongdari'] = async () => {
  const b = createHeritageBuilder({ seed: 28 }), o = { lat: 36.826038, lon: 127.493347, ry: -.775, town: false };
  const C = ['#7c635c', '#6f5a55', '#8a7167', '#64524f', '#93796c', '#77665f', '#8c7f75'], D = ['#94857b', '#a0938a', '#867469', '#8f7b70'];
  const N = 28, L = 93.6, pitch = L / N, bend = x => .35 * sin(x / L * 2 * PI) + .3 * sin(x * .31);
  const bed = ground(o, Array.from({ length: 41 }, (_, i) => [-50 + i * 2.5, 0])), at = x => { const u = max(0, min(39.99, (x + 50) / 2.5)), i = floor(u); return lerp(bed[i], bed[i + 1], u - i); };
  const top = x => { let m = 0; for (let k = -2; k <= 2; k++) m += max(1.55, at(x + k * 2) + .3) / 5; return m; };
  const stone = (x, y, z, w, h, d, t, c, skin) => { // rough block, turned by t
    const q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => { const j = () => (b.rng() - .5) * .1, U = u / 2 + j(), V = v / 2 + j(); return [x + U * cos(t) - V * sin(t), z + U * sin(t) + V * cos(t)]; });
    if (!skin) return prism(b, q, y, y + h * (.9 + b.rng() * .15), c, { roofHex: c });
    const Y = y + h * (.9 + b.rng() * .15); // the side towards the core stays open
    for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) b.pushQuad(WALL, [q[j][0], y, q[j][1]], [q[i][0], y, q[i][1]], [q[i][0], Y, q[i][1]], [q[j][0], Y, q[j][1]], c);
    flat(b, q, Y, c);
  };
  for (let i = 0; i < N; i++) {
    const x = -L / 2 + (i + .5) * pitch, z = bend(x), t = top(x) - .2, g = min(at(x) - .4, t - 1.5), H = t - g, W0 = 5.7 + b.rng() * .5;
    // core with pointed ends, then a skin of overlapping stones
    const shape = k => { const w = lerp(1.0, .62, k), l = lerp(W0 / 2, 1.9, k); return [[x - w, z - l + .8], [x, z - l], [x + w, z - l + .8], [x + w, z + l - .8], [x, z + l], [x - w, z + l - .8]]; };
    prism(b, shape(0), -4, g + .1, C[3], { top: false });
    const rows = 4; for (let r = 0; r < rows; r++) {
      const P = outward(shape(r / rows)), y0 = g + H * r / rows, y1 = g + H * (r + 1) / rows + .02;
      prism(b, inset(P, -.18), y0, y1, C[1], { roofHex: C[5] });
      P.forEach((p, k) => { const q = P[(k + 1) % 6], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / .95)), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        for (let m = 0; m < n; m++) { const f = (m + .5 + (r % 2 ? .25 : -.1)) / n; stone(lerp(p[0], q[0], f), y0 + (b.rng() - .5) * .06, lerp(p[1], q[1], f), l / n * .95, H / rows * .98, .42 + b.rng() * .2, a, pick(b, C), 1); } });
    }
    // slabs from pier to pier, single or side by side
    const y = top(x) - .2, x1 = x + pitch, z1 = bend(x1), a = Math.atan2(z1 - z, pitch);
    if (i < N - 1) { const wide = b.rng() < .35, y1 = top(x1) - .2, m = (y + y1) / 2 + .02, s = wide ? [-.36, .36] : [0]; for (const v of s) stone(x + pitch / 2 - sin(a) * v, m, (z + z1) / 2 + cos(a) * v, pitch - .25, .2, wide ? .68 : 1.0 + b.rng() * .2, a, pick(b, D)); }
    stone(x, y, z, 1.05, .2, 1.35, a, pick(b, D));
  }
  // flat landing stones on both banks and stepping stones downstream
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (L / 2 + .3 + k * 1.1); stone(x, top(x) - .75, bend(x) + (b.rng() - .5) * .5, 1, .55, 1.5, 0, pick(b, D)); }
  const coll = Array.from({ length: N }, (_, i) => { const x = -L / 2 + i * pitch, z = bend(x + pitch / 2); return [x, x + pitch, z - 1.0, z + 1.0, +top(x + pitch / 2).toFixed(2)]; });
  await site(b, { ...o, id: 'jincheon-nongdari', name: '진천 농다리', en: 'Nongdari Bridge, Jincheon', gu: '충북 진천군', enGu: 'Jincheon, Chungbuk', footprint: rect(-51, 51, -5, 5), coll, clear: 0,
    notes: 'Documented (Encyclopedia of Korean Culture, https://encykorea.aks.ac.kr/Article/E0054945 , and https://en.wikipedia.org/wiki/Jincheon_Nongdari_Bridge ): 93.6 m long, 3.6 m wide deck line with piers reaching out about 1 m on each side, purple red stones stacked like fish scales without mortar, slabs of 70 to 95 by 130 to 175 cm and 16 to 23 cm thick, 28 openings after the restoration. Position, heading, the nearly straight line and the single row of pale slabs compared with satellite imagery: about 81 m of the bridge lies between the banks there, so each end runs about 6 m into the bank. The slight bends, the shape of single stones, the pier ends and the height above the terrain model are estimates. Modelled by hand, no imagery used in the model.' });
};

// ---- Mancheonha Skywalk: a round tower of steel rings and a spiral ramp with three glass fingers over the river ------
sites['sky-danyang-mancheonha'] = async () => {
  const b = createHeritageBuilder({ seed: 320, emissive: [.8, .74, .6], waterOpts: { rough: .1, metal: .25 } });
  const steel = '#c3c6c6', dark = '#5c6164', wood = '#8b7156', floor1 = '#9a8a74', rail = '#d7dada', conc = '#a5a39c', GL = '#7fa3ad';
  const H = 22.6, turns = 5, R = y => 12.2 - 2.1 * (y / H), W = 2.3, a0 = PI / 2 + .25, FL = [7.2, 15, 7.2]; // the ramp starts beside the entrance (+z)
  prism(b, ellipse(0, 0, 13, 13, 40), -13, -.1, conc); prism(b, ellipse(0, 0, 13.2, 13.2, 40), -.1, .25, '#b7b4ab', { bottom: true });
  const P = (a, r, y) => [r * cos(a), y, r * sin(a)], n = turns * 40, Yr = i => .35 + (H - .35) * i / n;
  for (let i = 0; i < n; i++) {
    const A = a0 + i / 40 * 2 * PI, B = A + PI / 20, y0 = Yr(i), y1 = Yr(i + 1), r0 = R(y0), r1 = R(y1), i0 = r0 - W, i1 = r1 - W, w = [P(A, i0, y0), P(B, i1, y1), P(B, r1, y1), P(A, r0, y0)], d = v => v.map(p => [p[0], p[1] - .32, p[2]]), u = d(w);
    b.pushQuad(WALL, ...w, i % 4 ? floor1 : '#8d7d68'); b.pushQuad(WALL, ...[...u].reverse(), dark);
    b.pushQuad(WALL, w[3], w[2], u[2], u[3], steel); b.pushQuad(WALL, w[1], w[0], u[0], u[1], steel);
    // outer balustrade: timber boards in two bands with gaps, a steel handrail. Inner: a thin rail
    for (const [h0, h1, c, off] of [[.1, .42, wood, .02], [.52, .84, wood, .02], [1.08, 1.2, rail, .03]]) { const q = (a, r, y, h) => P(a, r + off, y + h); b.pushQuad(WALL, q(A, r0, y0, h0), q(A, r0, y0, h1), q(B, r1, y1, h1), q(B, r1, y1, h0), c); b.pushQuad(WALL, q(B, r1, y1, h0), q(B, r1, y1, h1), q(A, r0, y0, h1), q(A, r0, y0, h0), c); }
    if (i % 2) for (const [h0, h1] of [[1.05, 1.13], [.5, .56]]) { const A2 = A - PI / 20, yp = Yr(i - 1), rp = R(yp) - W, q = (a, r, y, h) => P(a, r, y + h); b.pushQuad(WALL, q(A2, rp, yp, h0), q(A2, rp, yp, h1), q(B, i1, y1, h1), q(B, i1, y1, h0), rail); b.pushQuad(WALL, q(B, i1, y1, h0), q(B, i1, y1, h1), q(A2, rp, yp, h1), q(A2, rp, yp, h0), rail); }
  }
  // raking columns in two rings, tied at every turn
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 2 * PI; tube(b, [P(a, R(0) + .28, 0), P(a, R(H) + .28, H)], .17, steel, { sides: 6 }); if (i % 2) tube(b, [P(a, R(0) - W - .25, 0), P(a, R(H) - W - .25, H)], .14, steel, { sides: 5 }); }
  for (let k = 1; k < 5; k++) { const y = k * H / 5 - 1.2; tube(b, Array.from({ length: 33 }, (_, i) => P(i / 32 * 2 * PI, R(y) - W - .25, y)), .09, dark, { sides: 4 }); }
  // horseshoe deck at the top, open in the middle
  const Rt = 11.2, hole = ellipse(0, 0, 7.2, 7.2, 28), disc = ellipse(0, 0, Rt, Rt, 48), yT = H + .35;
  prism(b, disc, H - .25, yT, steel, { top: false }); flat(b, disc, yT, floor1, { holes: [hole] }); flat(b, disc, H - .25, dark, { up: false, holes: [hole] });
  hole.forEach((p, i) => { const q = hole[(i + 1) % 28]; b.pushQuad(WALL, [p[0], H - .25, p[1]], [q[0], H - .25, q[1]], [q[0], yT, q[1]], [p[0], yT, p[1]], steel); });
  const glassRail = (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), f = wallFrame(p, q); for (const s of [0, 1]) { const g = s ? wallFrame(q, p) : f; pane(b, g, 0, L, yT + .12, yT + 1.15, .012, GL, GLASS); } rib(b, f, 0, L, yT + 1.15, yT + 1.24, -.05, .05, rail, { ends: false }); rib(b, f, 0, .07, yT, yT + 1.2, -.05, .05, rail, { under: false }); };
  const fa = [-PI / 2 - .8, -PI / 2, -PI / 2 + .8], near = a => fa.some(f => abs(Math.atan2(sin(a - f), cos(a - f))) < 1.05 / Rt * 1.12);
  for (let i = 0; i < 48; i++) { const m = (i + .5) / 48 * 2 * PI; if (!near(m)) glassRail(disc[i], disc[(i + 1) % 48]); }
  for (let i = 0; i < 28; i++) glassRail(hole[(i + 1) % 28], hole[i]);
  // the fingers: 15 m by 2 m, glass underfoot, steel box beams, struts back to the ring
  for (const [j, f] of fa.entries()) {
    const u = [cos(f), sin(f)], v = [-u[1], u[0]], Q = (l, s) => [u[0] * l + v[0] * s, u[1] * l + v[1] * s], l0 = Rt - .25, l1 = Rt + FL[j], nb = round((l1 - l0) / 1.9), db = (l1 - l0) / nb;
    for (const s of [-1, 1]) { const p = [Q(l0, s * 1.12), Q(l1, s * 1.12), Q(l1, s * .92), Q(l0, s * .92)]; prism(b, p, yT - .62, yT + .02, steel, { bottom: true }); tube(b, [[...Q(l0 + FL[j] / 2, s * 1), 0], 0].slice(0, 1).map(q => [q[0], yT - .55, q[1]]).concat([[Q(Rt - .6, s * 1)[0], yT - 5.2, Q(Rt - .6, s * 1)[1]]]), .13, steel, { sides: 5 }); }
    prism(b, [Q(l1 - .2, -1.12), Q(l1, -1.12), Q(l1, 1.12), Q(l1 - .2, 1.12)], yT - .62, yT + .02, steel, { bottom: true });
    const fl = [Q(l0, -.92), Q(l1 - .2, -.92), Q(l1 - .2, .92), Q(l0, .92)]; flat(b, fl, yT, '#8fb4bd', { bucket: GLASS }); flat(b, fl, yT - .06, '#7fa3ad', { bucket: GLASS, up: false });
    for (let k = 1; k < nb; k++) { const l = l0 + k * db; prism(b, [Q(l - .05, -.92), Q(l + .05, -.92), Q(l + .05, .92), Q(l - .05, .92)], yT - .3, yT + .015, steel, { bottom: true }); }
    for (const s of [-1, 1]) for (let k = 0; k < nb; k++) { const p = Q(l0 + k * db, s * 1.05), q = Q(l0 + (k + 1) * db, s * 1.05); s > 0 ? glassRail(p, q) : glassRail(q, p); }
    glassRail(Q(l1 - .06, -1.05), Q(l1 - .06, 1.05));
  }
  // entrance: ticket gate and a canopy at the foot of the ramp
  box(b, -5.2, -1.6, -13, 3.2, 12.6, 15.4, '#9b8a74'); pane(b, wallFrame([-1.6, 15.4], [-5.2, 15.4]), .5, 3.1, 1, 2.4, .04, '#d9c48f', LIT);
  box(b, -5.8, 5.4, 3.2, 3.55, 12.2, 17.4, dark); for (const x of [-5.4, 5]) box(b, x - .12, x + .12, -13, 3.2, 16.9, 17.1, steel);
  prism(b, rect(-6, 5.6, 12, 18), -13, .22, '#aaa79e'); letters(b, '만천하스카이워크', { y: 3.75, z: 17.2, h: .85, hex: '#f0efe9', bucket: LIT, depth: .12 });
  // the west side of the summit falls away: a stair climbs to the gate
  stairs(b, -1.2, 2.4, 18, -8.8, .22, '#b1aea4'); prism(b, rect(-1.2, 2.4, 18, 36), -14, -9, conc);
  for (const x of [-1.2, 2.4]) { tube(b, [[x, 1.25, 18], [x, -7.75, 36]], .05, rail, { sides: 5 }); for (let k = 0; k <= 8; k++) tube(b, [[x, .2 - k * 1.125, 18 + k * 2.25], [x, 1.25 - k * 1.125, 18 + k * 2.25]], .04, rail, { sides: 4 }); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, p = P(a, R(H) - .2, H - .5); box(b, p[0] - .12, p[0] + .12, p[1] - .05, p[1] + .12, p[2] - .12, p[2] + .12, '#f0e2bd', LIT); }
  await site(b, { id: 'sky-danyang-mancheonha', lines: true, name: '단양 만천하스카이워크', en: 'Danyang Mancheonha Skywalk', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat: 36.980492, lon: 128.33962, ry: -PI / 2, town: false, yOff: .8, near: 2600,
    footprint: [...ellipse(0, 0, 13.6, 13.6, 14, 2.05, 7.38), [6, 13], [6, 18.2], [2.8, 36.4], [-1.6, 36.4], [-6.2, 18.2], [-6.2, 13]], coll: [{ pts: ellipse(0, 0, 12.6, 12.6, 14, 2.0, 7.2).flat(), h: 23 }, [-5.2, -1.6, 12.6, 15.4, 3.2]], notes: 'Documented: steel tower 25 m high on Manhakcheonbong at about 320 m above sea level, reached by a spiral ramp, horseshoe shaped deck and three finger walkways of up to 15 m by 2 m of three layer safety glass, https://www.telltrip.com/domestic-travel/danyang-mancheonha-skywalk-namhangang-vista/ , https://www.ktriptips.com/kor/leisure/2519536 and https://m.go.seoul.co.kr/news/2017/06/20/20170620013021 . Diameter from the round outline of 25 m on the map on that summit. Position of the foot, the entrance in the west, the wide open middle of the deck and the three fingers (a long one to the east and two short ones to the north-east and south-east) compared with satellite imagery, which shows the tower leaning by about 16 m. The number of turns, the taper, timber boards, columns, colours and the entrance canopy are estimates. Modelled by hand, no imagery used in the model.' });
};

// ---- mountain fortress walls that follow the ground -------------------------------------------------------------------
// Catmull-Rom line through points, one station every step metres: { x, z, n: outward normal }.
function stations(pts, step) {
  const Q = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, p, q, c] = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(pts.length - 1, i + 2)]], m = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < m; k++) { const t = k / m; Q.push([0, 1].map(j => .5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - c[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + c[j]) * t ** 3))); } } Q.push(pts[pts.length - 1]);
  return Q.map(([x, z], i) => { const a = Q[max(0, i - 1)], c = Q[min(Q.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return { x, z, n: [-(c[1] - a[1]) / l, (c[0] - a[0]) / l] }; });
}
// Dry stone face through columns { p: [x, z] at the top, n, y0, y1 }: a backing and loose courses in front of it.
function stoneFace(b, cols, { C, back, h = .45, w = 1, batter = .1 }) {
  const lean = (c, y, d) => { const o = (c.y1 - y) * batter + d; return [c.p[0] + c.n[0] * o, y, c.p[1] + c.n[1] * o]; };
  let bw = cols[0], acc = 0; const at = cols.map((c, i) => (acc += i ? hypot(c.p[0] - cols[i - 1].p[0], c.p[1] - cols[i - 1].p[1]) : 0));
  const get = u => { let i = 0; while (i + 2 < cols.length && at[i + 1] < u) i++; const A = cols[i], B = cols[i + 1], t = max(0, min(1, (u - at[i]) / (at[i + 1] - at[i] || 1))); return { p: [lerp(A.p[0], B.p[0], t), lerp(A.p[1], B.p[1], t)], n: [lerp(A.n[0], B.n[0], t), lerp(A.n[1], B.n[1], t)], y0: lerp(A.y0, B.y0, t), y1: lerp(A.y1, B.y1, t) }; };
  for (let i = 1; i < cols.length; i++) { const A = cols[i - 1], B = cols[i]; b.pushQuad(WALL, lean(A, A.y0 - 4, 0), lean(B, B.y0 - 4, 0), lean(B, B.y1, 0), lean(A, A.y1, 0), back); }
  const rows = Math.ceil(max(...cols.map(c => c.y1 - c.y0 + .6)) / h);
  for (let r = 0; r < rows; r++) for (let u = r % 2 ? -.5 * w * b.rng() : 0; u < acc;) {
    const e = u + w * (.6 + b.rng() * .9), A = get(max(0, u + .03)), B = get(min(acc, e - .03)), ya = A.y1 - r * h - .02, yb = B.y1 - r * h - .02; u = e;
    if (ya < A.y0 - .7 && yb < B.y0 - .7) continue;
    const d = .05 + b.rng() * .09, k = h - .045; b.pushQuad(WALL, lean(A, ya - k, d), lean(B, yb - k, d), lean(B, yb, d), lean(A, ya, d), pick(b, C));
  }
}
// One run of wall: outer and inner face, both ends and a walk of flat stones on top. S = stations, top = heights, th thickness at the top.
function fortWall(b, o, S, top, th, opt) {
  const out = S.map(s => [s.x + s.n[0] * th / 2, s.z + s.n[1] * th / 2]), inn = S.map(s => [s.x - s.n[0] * th / 2, s.z - s.n[1] * th / 2]), k = opt.batter ?? .1;
  const go = ground(o, S.map((s, i) => [out[i][0] + s.n[0] * 1.2, out[i][1] + s.n[1] * 1.2])), gi = ground(o, inn);
  const co = S.map((s, i) => ({ p: out[i], n: s.n, y0: min(go[i], top[i] - .5), y1: top[i] })), ci = S.map((s, i) => ({ p: inn[i], n: s.n.map(v => -v), y0: min(gi[i], top[i] - .5), y1: top[i] }));
  stoneFace(b, co, opt); stoneFace(b, [...ci].reverse(), { ...opt, w: (opt.w ?? 1) * 1.25, h: (opt.h ?? .45) * 1.15, batter: .05 });
  for (let i = 1; i < S.length; i++) for (let m = 0; m < 3; m++) { const q = (P, Q, j, t) => [lerp(P[j][0], Q[j][0], t), top[j] + .03 * sin(j * 2 + m), lerp(P[j][1], Q[j][1], t)]; b.pushQuad(WALL, q(out, inn, i - 1, m / 3), q(out, inn, i, m / 3), q(out, inn, i, (m + 1) / 3), q(out, inn, i - 1, (m + 1) / 3), pick(b, opt.T)); }
  for (const e of [0, S.length - 1]) { const s = e ? 1 : -1, t = [s * S[e].n[1], -s * S[e].n[0]], A = { p: out[e], n: t, y0: co[e].y0, y1: top[e] }, B = { p: inn[e], n: t, y0: ci[e].y0, y1: top[e] }; stoneFace(b, e ? [A, B] : [B, A], { ...opt, batter: 0 });
    const f = (c, y, m) => [c.p[0] + c.n[0] * (c.y1 - y) * m, y, c.p[1] + c.n[1] * (c.y1 - y) * m], q = [f(co[e], co[e].y0 - 4, k), f(ci[e], ci[e].y0 - 4, .05), f(ci[e], top[e], .05), f(co[e], top[e], k)]; b.pushQuad(WALL, ...(e ? q : q.reverse()), opt.back); }
  const coll = []; for (let i = 0; i + 1 < S.length; i += 4) { const j = min(S.length - 1, i + 4); coll.push({ pts: [...out[i], ...out[j], ...inn[j], ...inn[i]].map(v => +v.toFixed(2)), h: +max(top[i], top[j]).toFixed(2) }); }
  return { coll, out, inn, co, ci };
}
const smooth = (A, n) => { for (let k = 0; k < n; k++) A = A.map((v, i) => (A[max(0, i - 1)] + v * 2 + A[min(A.length - 1, i + 1)]) / 4); return A; };

sites['fort-boeun-samnyeon'] = async () => {
  const b = createHeritageBuilder({ seed: 470 }), o = { lat: 36.487915, lon: 127.740638, ry: 0, town: false };
  const opt = { C: ['#a39b8b', '#958d7e', '#b0a898', '#8a8375', '#9d9686', '#b5ad9c', '#7f796d'], T: ['#b3a99a', '#a69c8d', '#bcb2a3'], back: '#5f5a51', h: .52, w: 1.35, batter: .1 };
  const coll = [], fp = [[], []], TH = 9;
  // the course on the satellite picture: north run from the round bastion down to the gate, south run over a second bastion and up the ridge
  const north = [[-53.6, -34], [-45.5, -35.5], [-32.7, -29], [-20, -19.1], [-13, -12.3], [-8.4, -8.2]], south = [[3.5, 6.8], [10, 17.3], [13.3, 26.4], [14.5, 39], [15.5, 53.6], [14.5, 68.2], [10, 80], [3.6, 91], [1.8, 101], [6.4, 119], [13.6, 133.6], [23.6, 149], [33.6, 160]];
  const tops = [];
  for (const P of [north, south]) {
    const S = stations(P, 1.9), gi = ground(o, S.map(p => [p.x - p.n[0] * 7, p.z - p.n[1] * 7])), go = ground(o, S.map(p => [p.x + p.n[0] * 7, p.z + p.n[1] * 7]));
    const top = smooth(S.map((p, i) => max(gi[i] + 2.6, min(go[i] + 11, gi[i] + 5))), 14), W = fortWall(b, o, S, top, TH, opt); coll.push(...W.coll); tops.push(top);
    fp[0].push(...S.filter((_, i) => i % 6 === 0 || i === S.length - 1).map(p => [p.x + p.n[0] * 8, p.z + p.n[1] * 8])); fp[1].push(...S.filter((_, i) => i % 6 === 0 || i === S.length - 1).map(p => [p.x - p.n[0] * 7, p.z - p.n[1] * 7]));
    // round bastions that stand out to the west, as high as the wall
    const [cx, cz, r, a0, a1, y] = P === north ? [-52.5, -33, 6.4, .25 * PI, 1.45 * PI, top[2]] : [-3.6, 90.4, 5.2, .5 * PI, 1.55 * PI, top[S.findIndex(p => p.z > 91)] + .1];
    const n = 15, A = Array.from({ length: n }, (_, i) => a1 - i * (a1 - a0) / (n - 1)), R = A.map(a => [cx + r * cos(a), cz + r * sin(a)]), g = ground(o, A.map(a => [cx + (r + 1) * cos(a), cz + (r + 1) * sin(a)]));
    stoneFace(b, R.map((p, i) => ({ p, n: [cos(A[i]), sin(A[i])], y0: min(g[i], y - 1), y1: y })), { ...opt, batter: .12 }); flat(b, P === north ? R : [...R, [cx + 6, cz - 6], [cx + 6, cz + 6]], y + .04, opt.T[0]); coll.push({ pts: R.filter((_, i) => i % 2 === 0).flat().map(v => +v.toFixed(2)), h: +y.toFixed(2) });
  }
  // the gateway: a paved cutting with the threshold stones whose sockets and wheel ruts survive
  const d = [.93, -.36], T = [.36, .93], at = (u, v) => [d[0] * u + T[0] * v, d[1] * u + T[1] * v], gg = ground(o, Array.from({ length: 12 }, (_, i) => at(-6.6 + i * 1.2, 0)));
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) { const u = -6.6 + i * 1.2, v = -2.4 + k * 1.2, y = (gg[i] + gg[i + 1]) / 2 + .12; prism(b, [at(u + .04, v + .03), at(u + 1.16, v + .03), at(u + 1.16, v + 1.17), at(u + .04, v + 1.17)], y - 3.4, y + b.rng() * .05, pick(b, opt.T)); }
  for (const s of [-1, 1]) { const y = gg[5] + .1, c = at(0, s * 2.1); prism(b, ellipse(...c, .75, .6, 6), y - 1, y + .42, '#b7b0a2'); lathe(b, ...c, [[.16, y + .42], [.16, y + .43], [0, y + .43]], '#4b473f', { sides: 8 }); }
  await site(b, { ...o, id: 'fort-boeun-samnyeon', name: '보은 삼년산성', en: 'Boeun Samnyeonsanseong Mountain Fortress', gu: '충북 보은군', enGu: 'Boeun, Chungbuk', footprint: [...fp[0], ...fp[1].reverse()], coll, notes: 'Documented: Silla fortress of 470 to 474, circumference about 1,680 m, walls up to 22 m high and 8 to 10 m wide of flat stones laid in courses, leaning 80 to 87 degrees, about ten half round bastions, gates on four sides with the west gate at the mouth of the valley, https://encykorea.aks.ac.kr/Article/E0026508 and https://dh.aks.ac.kr/~heritage/wiki/index.php/보은_삼년산성 . Position, course, width, the gap of the west gate and the two bastions compared with satellite imagery: the restored west side from the bastion north of the gate to the ridge in the south, about 240 m, not the whole circuit. Heights follow the terrain model and are estimates, as are the single stones and the threshold stones. Modelled by hand, no imagery used in the model.' });
};

sites['fort-danyang-ondal'] = async () => {
  const b = createHeritageBuilder({ seed: 590 }), o = { lat: 37.0584, lon: 128.48505, ry: 0, town: false };
  const opt = { C: ['#b3b0a6', '#a5a298', '#c1beb4', '#98958c', '#ada99e', '#bcb8ab', '#8d8b84'], T: ['#c2b8a4', '#b5ab98', '#cbc2b0'], back: '#66635c', h: .68, w: 2.1, batter: .07 };
  const q = (x, y) => [(x - 550) / 9.167, (y - 550) / 9.167], coll = [], out = [];
  // the closed course on the satellite picture, between the north gate and the east gate and round the west and south sides
  const northRun = [[985, 522], [1040, 445], [1052, 355], [1005, 328], [920, 355], [830, 405], [750, 455], [680, 478], [610, 463], [540, 430], [472, 397]].map(p => q(...p));
  const longRun = [...[[395, 405], [310, 510], [240, 600], [170, 690], [100, 790], [40, 900]].map(p => q(...p)), [-66.5, 60], [-75.3, 82], [-85.9, 106], [-95.9, 126], [-105, 148], [-115, 172], [-113, 184], [-98.9, 184.4], [-82.9, 179], [-68.9, 173], [-52.9, 166], [-38.9, 160], [-24.9, 153], [-12.9, 148], [-2.5, 139], [.7, 124], [2.5, 106], [4.7, 88], [6.5, 70], [8.2, 55], ...[[655, 930], [700, 820], [780, 735], [860, 650], [930, 582]].map(p => q(...p))];
  for (const P of [northRun, longRun]) {
    const S = stations(P, 2.5), gi = ground(o, S.map(p => [p.x - p.n[0] * 4, p.z - p.n[1] * 4])), go = ground(o, S.map(p => [p.x + p.n[0] * 4, p.z + p.n[1] * 4]));
    const top = smooth(S.map((p, i) => max(gi[i] + 1.3, min(go[i] + 7, gi[i] + 3.2))), 10), W = fortWall(b, o, S, top, 4, opt); coll.push(...W.coll);
    out.push(...S.filter((_, i) => i % 6 === 0).map(p => [p.x + p.n[0] * 7, p.z + p.n[1] * 7]));
    if (P === northRun) { // the bastion beside the north gate: 5.2 m by 5.3 m, up to 8 m high
      const e = S.length - 1, y = top[e], B = [[432, 372], [432, 285], [470, 285], [522, 345], [500, 385]].map(p => q(...p)), gb = ground(o, B), N = [[-1, 0], [-.7, -.7], [.3, -.95], [.8, -.6], [.6, .8]];
      stoneFace(b, B.slice(0, 4).map((p, i) => ({ p, n: N[i], y0: min(gb[i], y - 1), y1: y })), { ...opt, h: .5, w: 1.3 }); flat(b, B, y + .02, opt.T[1]); coll.push({ pts: B.flat().map(v => +v.toFixed(2)), h: +y.toFixed(2) });
    }
  }
  // paving and stone steps through both openings
  for (const [c, a] of [[q(958, 552), .72], [q(428, 392), -1.15]]) { const U = [cos(a), sin(a)], V = [-U[1], U[0]]; for (let k = -3; k < 4; k++) { const p = [c[0] + U[0] * k * .8, c[1] + U[1] * k * .8], g = ground(o, [p])[0]; prism(b, [[-.4, -1.3], [.4, -1.3], [.4, 1.3], [-.4, 1.3]].map(([u, v]) => [p[0] + U[0] * u + V[0] * v, p[1] + U[1] * u + V[1] * v]), g - 3, g + .14, pick(b, opt.T)); } }
  // the open shelter in the south of the enclosure
  { const [x, z] = [-38.5, 136], g = ground(o, [[x, z]])[0]; prism(b, rect(x - 3.6, x + 3.6, z - 3.8, z + 3.8), g - 4, g + .3, '#a7a194'); for (const u of [-3, 3]) for (const v of [-3.2, 0, 3.2]) box(b, x + u - .13, x + u + .13, g + .3, g + 2.9, z + v - .13, z + v + .13, '#6d4a34'); for (const s of [-1, 1]) { const a = [x + s * 4.1, g + 2.8], c = [x, g + 4.4]; const r = [[...a, z - 4.4], [...a, z + 4.4], [...c, z + 4.4], [...c, z - 4.4]]; b.pushQuad(WALL, ...(s > 0 ? [...r].reverse() : r), '#55595a'); b.pushQuad(WALL, ...(s > 0 ? r : [...r].reverse()), '#6d4a34'); } }
  await site(b, { ...o, id: 'fort-danyang-ondal', name: '단양 온달산성', en: 'Danyang Ondalsanseong Mountain Fortress', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', footprint: out, coll, near: 2200, notes: 'Documented: half moon shaped ring on a summit at about 427 m, about 680 m round, double faced walls of squared slabs laid nearly upright, 6 to 8.5 m high and 3.6 to 4 m thick, north and south gates 3.9 m wide, a bastion of 5.2 by 5.3 m and up to 8 m high next to the gate, https://encykorea.aks.ac.kr/Article/E0013626 . Position, the whole closed course, the openings in the north and east, the bastion and the shelter compared with satellite imagery; the south-west corner lies under trees and is an estimate. Heights follow the terrain model and are estimates, as are the single stones. Modelled by hand, no imagery used in the model.' });
};

// ---- Sobaeksan observatory: a dome tower in the shape of Cheomseongdae and the long observing house beside it ---------
sites['astro-danyang-sobaeksan'] = async () => {
  const b = createHeritageBuilder({ seed: 1978, emissive: [.72, .6, .38], waterOpts: { rough: .2, metal: .4 } }), o = { lat: 36.934485, lon: 128.457385, ry: -.1203, town: false };
  const S = ['#c6c1b4', '#bdb8aa', '#cec9bd', '#b6b1a4'], mortar = '#a5a093', white = '#d9d8d2', silver = '#c4c9cc', roof = '#6a6f70', brick = '#9a6f5a';
  // the tower on the mapped round outline (radius 4.7 m): 27 courses that narrow like the Silla observatory, a square stone collar, then the dome
  const cx = -18.4, cz = 8.7, base = 4.55, prof = y => { const t = y / 10.6; return t > .72 ? 3.12 : 3.12 + (base - 3.12) * (1 - (t / .72) ** 1.55) ** 1.1; };
  prism(b, ellipse(cx, cz, 5.2, 5.2, 28), -13, .35, '#aaa598'); prism(b, ellipse(cx, cz, 4.85, 4.85, 28), .35, .7, '#b8b3a6');
  const y0 = .7, c = 10.6 / 27;
  for (let k = 0; k < 27; k++) lathe(b, cx, cz, [[prof(k * c), y0 + k * c], [prof((k + 1) * c), y0 + (k + 1) * c - .035], [prof((k + 1) * c) - .05, y0 + (k + 1) * c - .03], [prof((k + 1) * c) - .05, y0 + (k + 1) * c]], (r, i) => (r ? mortar : S[(i * 7 + k * 5 + (i * k) % 3) % 4]), { sides: 28 });
  const yT = y0 + 10.6; for (const [h, r, a] of [[0, 3.75, 0], [.42, 3.75, 1]]) for (const s of [-1, 1]) { const L = 4.05, w = .5; a ? box(b, cx - L, cx + L, yT + h, yT + h + .42, cz + s * (r - w) - w / 2, cz + s * (r - w) + w / 2, S[2]) : box(b, cx + s * (r - w) - w / 2, cx + s * (r - w) + w / 2, yT + h, yT + h + .42, cz - L, cz + L, S[0]); }
  flat(b, ellipse(cx, cz, 3.2, 3.2, 24), yT + .3, roof);
  // the square window half way up, on the south side, and the door at the foot
  { const y = y0 + 12 * c, z = cz + prof(12 * c); box(b, cx - .75, cx + .75, y - .2, y + 1.45, z - 1.1, z + .1, S[1]); box(b, cx - .5, cx + .5, y, y + 1.2, z, z + .13, '#2b3338', GLASS); }
  { const z = cz + base; box(b, cx - 1, cx + 1, .7, 3.35, z - 1, z + .28, S[2]); box(b, cx - .65, cx + .65, .7, 2.95, z + .1, z + .32, '#55585a'); stairs(b, cx - 1.3, cx + 1.3, cz + 5.2, -1.2, .7, '#b0ab9e'); }
  const domeOn = (x, z, y, r, wall, turn) => {
    lathe(b, x, z, [[r, y], [r, y + wall], [r + .1, y + wall], [r + .1, y + wall + .18]], [white, '#8d9294', '#8d9294'], { sides: 32 }); lathe(b, x, z, dome(r + .06, r, y + wall + .18, 8), (k, i) => (i % 4 ? silver : '#b2b8bb'), { sides: 32, bucket: GLASS });
    const e = [cos(turn), sin(turn)], t = [-e[1], e[0]], w = r * .2; // slit shutter over the top
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const a = k / 9 * PI * .62, a1 = (k + 1) / 9 * PI * .62, R = r + .2, p = (q, u) => [x + e[0] * cos(q) * R + t[0] * u, y + wall + .18 + sin(q) * R, z + e[1] * cos(q) * R + t[1] * u]; s < 0 ? b.pushQuad(WALL, p(a, w), p(a, -w), p(a1, -w), p(a1, w), k % 2 ? '#9aa1a4' : '#a4abae') : [-1, 1].forEach(m => { const P = (q, d) => { const v = p(q, m * w); return [v[0] - e[0] * cos(q) * d, v[1] - sin(q) * d, v[2] - e[1] * cos(q) * d]; }; const q = [P(a, 0), P(a, .22), P(a1, .22), P(a1, 0)]; b.pushQuad(WALL, ...(m > 0 ? q : q.reverse()), '#7d8487'); }); }
  };
  domeOn(cx, cz, yT + .3, 3.0, .9, .9);
  // main house on its mapped outline, two storeys to the south with stone base, small roof dome on the higher end
  const A = rect(-13.1, -.8, -5.4, 7.1), B = rect(-3.7, 18.7, -10.4, 1.4);
  prism(b, A, -8, 7.4, white, { roofHex: roof }); parapet(b, A, 7.4, .7, white, { copeHex: '#8d9294' }); prism(b, inset(A, .06), -8, .9, brick, { top: false });
  prism(b, B, -8, 4.1, white, { roofHex: roof }); parapet(b, B, 4.1, .6, white, { copeHex: '#8d9294' }); prism(b, inset(B, .06), -8, .9, brick, { top: false });
  const W = { fh: 3.4, bay: 2.6, gap: 1.1, glass: '#34444d', frame: '#b9bcbc', lit: .5 };
  const win = (p, q, f) => windows(b, p, q, { ...W, y0: .5, floors: f });
  win([-.8, 7.1], [-13.1, 7.1], 2); win([-13.1, 7.1], [-13.1, -5.4], 2); win([-.8, 1.4], [-.8, 7.1], 2); win([18.7, 1.4], [4.6, 1.4], 1); win([18.7, -10.4], [18.7, 1.4], 1); win([-3.7, -10.4], [18.7, -10.4], 1); win([-13.1, -5.4], [-3.7, -5.4], 2);
  flat(b, rect(-1.5, 16.6, -2.8, 1.1), 4.13, '#b9bdb9');
  // the round dome tower at the west end of the red roofed house
  { const x = -59.4, z = 7.6, y = -3.4; prism(b, ellipse(x, z, 4.7, 4.7, 24), -14, y + .3, '#aaa598'); lathe(b, x, z, [[3.9, y + .3], [3.9, 3.2], [4.1, 3.2], [4.1, 3.6]], [brick, '#cfcbc0', '#cfcbc0'], { sides: 32, smooth: false }); for (const a of [.9, 1.9, 2.9]) { const c = [x + 3.86 * cos(a), z + 3.86 * sin(a)], t = [-sin(a) * .5, cos(a) * .5], f = wallFrame([c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]]), g = wallFrame([c[0] + t[0], c[1] + t[1]], [c[0] - t[0], c[1] - t[1]]); for (const h of [f, g]) rib(b, h, 0, 1, -.4, 1, -.1, .12, '#34444d', { bucket: GLASS }); } domeOn(x, z, 3.6, 3.75, .8, -.7); }
  // the house between both dome towers: two gabled wings under red roofs and a taller cross wing
  const red = '#a05f4d', redD = '#8a4a38', cream = '#d8cfbd', yb = -3.2;
  const gable = (x0, x1, z0, z1, eave, ridge, alongX, o = .7) => {
    prism(b, rect(x0, x1, z0, z1), -14, eave, cream, { top: false }); prism(b, inset(rect(x0, x1, z0, z1), .06), -14, yb + 1, brick, { top: false });
    const m = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2, h = alongX ? (z1 - z0) / 2 : (x1 - x0) / 2, k = (ridge - eave) / h, at = (l, s, y) => (alongX ? [l, y, m + s] : [m + s, y, l]), [l0, l1] = alongX ? [x0, x1] : [z0, z1];
    for (const s of [-1, 1]) { const q = [at(l0 - o, s * (h + o), eave - k * o), at(l1 + o, s * (h + o), eave - k * o), at(l1 + o, 0, ridge), at(l0 - o, 0, ridge)], up = v => v.map(p => [p[0], p[1] + .22, p[2]]), w = alongX === (s > 0); b.pushQuad(WALL, ...up(w ? q : [...q].reverse()), s > 0 ? red : redD); b.pushQuad(WALL, ...(w ? [...q].reverse() : q), '#cfc6b4');
      const e = [q[0], q[1], up(q)[1], up(q)[0]]; b.pushQuad(WALL, ...(w ? e : [...e].reverse()), '#e4ded0'); for (let i = 1; i < 14; i++) { const l = lerp(l0 - o, l1 + o, i / 14), c = [at(l - .05, s * (h + o), eave - k * o + .26), at(l + .05, s * (h + o), eave - k * o + .26), at(l + .05, 0, ridge + .26), at(l - .05, 0, ridge + .26)]; b.pushQuad(WALL, ...(w ? c : [...c].reverse()), '#8a4330'); } }
    for (const [l, s] of [[l0, -1], [l1, 1]]) { const t = [at(l, -h, eave), at(l, h, eave), at(l, 0, ridge)]; b.pushTri(WALL, ...(alongX === (s < 0) ? t : [t[1], t[0], t[2]]), cream); for (const f of [-1, 1]) { const E = at(l + s * o, f * (h + o), eave - k * o), R = at(l + s * o, 0, ridge), v = [E, R, [R[0], R[1] + .22, R[2]], [E[0], E[1] + .22, E[2]]]; b.pushQuad(WALL, ...((alongX === (s > 0)) === (f > 0) ? v : [...v].reverse()), '#e4ded0'); } }
  };
  gable(-54.8, -43, 1.2, 15, 2.9, 6.1, true); gable(-37.6, -25, .8, 13.8, 2.9, 6, true); gable(-43.4, -37.2, -2.8, 18.6, 3.5, 6.9, false);
  const V = { y0: yb + .3, floors: 2, fh: 2.95, bay: 2.4, gap: 1, glass: '#34444d', frame: '#ece8dd', lit: .5 };
  for (const [p, q, f] of [[[-43.4, 15], [-54.8, 15]], [[-25, 13.8], [-37.2, 13.8]], [[-37.2, 18.6], [-43.4, 18.6]], [[-54.8, 1.2], [-43.4, 1.2]], [[-37.2, .8], [-25, .8]], [[-54.8, 15], [-54.8, 1.2]]]) windows(b, p, q, V);
  box(b, -41.7, -38.9, yb + 2.7, yb + 2.95, 18.6, 20.6, '#e4ded0'); for (const x of [-41.5, -39.1]) box(b, x - .1, x + .1, yb - .2, yb + 2.7, 20.3, 20.5, '#e4ded0');
  // concrete yard in front of it, the lane to the west, the grey yard of the east house
  prism(b, [[-60.5, 19], [-19.6, 15.2], [-18.8, 26.8], [-61.5, 27], [-73, 21.5], [-77, 13], [-72.5, 11.5], [-68, 18]], -14, yb + .05, '#c9c4b6'); prism(b, [[-7.6, 12], [18.8, 5.5], [22.5, -8], [41.8, -1.5], [36, 16.5], [8, 16.8]], -14, .06, '#a9b0b3');
  // the small observing hut on the western knoll: flat roof and a white dome on its corner
  { const y = -3.6; prism(b, rect(-114, -101.5, 21.5, 32.5), -16, y + .1, '#a5a195'); prism(b, rect(-113, -106, 22.6, 31.4), y, y + 3.2, white, { roofHex: '#8d918e' }); parapet(b, rect(-113, -106, 22.6, 31.4), y + 3.2, .35, white, { copeHex: '#8d9294' }); windows(b, [-106, 31.4], [-113, 31.4], { ...V, y0: y, floors: 1 }); lathe(b, -102.6, 23.6, [[3.05, y], [3.05, y + 2.6]], white, { sides: 28 }); domeOn(-102.6, 23.6, y + 2.6, 2.95, .4, .6); }
  box(b, .6, 4.4, 3, 3.3, 1.4, 4, '#8d9294'); for (const x of [.8, 4.2]) box(b, x - .08, x + .08, -6, 3, 3.7, 3.86, '#8d9294'); box(b, 1.3, 3.7, .1, 2.7, 1.42, 1.52, '#4a5a62', GLASS); prism(b, rect(.2, 4.8, 1.4, 4.4), -7, .1, '#b0ab9e');
  letters(b, '소백산천문대', { x: 9.6, y: 3.45, z: 1.45, h: .62, hex: '#3c4650', depth: .08 });
  // weather mast, water tank, low retaining wall towards the slope
  tube(b, [[14, 4.1, -5], [14, 12.5, -5]], .07, '#b9bfc2', { sides: 5 }); for (const y of [9, 10.6, 12.2]) tube(b, [[13.3, y, -5], [14.7, y, -5]], .035, '#b9bfc2', { sides: 4 }); lathe(b, 14.75, -5, dome(.14, .16, 12.2, 2), silver, { sides: 6 });
  lathe(b, 10.5, -5.5, [[1.1, 4.1], [1.1, 5.9], [0, 6.2]], '#cfd3d2', { sides: 14 }); box(b, 1.5, 4, 4.1, 5.3, -7, -5, '#a9aeb0');
  const edge = [[-11, 12], [-2, 11.5], [9, 10.5], [21, 8.5]], ge = ground(o, edge); for (let i = 0; i < 3; i++) { const p = edge[i], q = edge[i + 1], y = max(ge[i], ge[i + 1]) + .7; prism(b, [p, q, [q[0], q[1] + .4], [p[0], p[1] + .4]], -13, min(y, .8), '#9c978a'); }
  await site(b, { ...o, id: 'astro-danyang-sobaeksan', name: '단양 소백산천문대', en: 'Danyang Sobaeksan Observatory', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', yOff: .4, near: 2400,
    footprint: [[-120, 13], [-116, 34], [-70, 29], [-17, 28.5], [-9, 28], [44, 26], [44, -12], [28, -17], [-14, -19], [-90, -22], [-114, -10]], coll: [[-13.1, -.8, -5.4, 7.1, 8.1], [-3.7, 18.7, -10.4, 1.4, 4.7], { pts: ellipse(cx, cz, 4.6, 4.6, 10).flat().map(v => +v.toFixed(2)), h: 14.6 }, [-54.8, -43.4, 1.2, 15, 5], [-43.4, -37.2, -2.8, 18.6, 6], [-37.2, -25, .8, 13.8, 5], { pts: ellipse(-59.4, 7.6, 4, 4, 10).flat().map(v => +v.toFixed(2)), h: 8 }, [-113, -99.7, 22.6, 31.4, -.2]], notes: 'Documented: first optical observatory in Korea, a 61 cm telescope since 1978, on the ridge beside Yeonhwabong, https://koreascience.kr/article/JAKO200456605514408.pdf and https://astro.kasi.re.kr/kor/pageView/6467 . Position, heading and plan come from the mapped round outline (radius 4.7 m) and the 396 m2 house beside it, about 270 m west of the point used before. The map also draws the whole compound as one 4,743 m2 building, which the outline hides. The red roofed house with its cross wing, the second dome tower at its west end, the yards and the hut with a third dome on the western knoll were placed and shaped by comparison with satellite imagery. The likeness of the tower to Cheomseongdae is generally known; its height, courses, window, collar and dome size, the storeys, wall colours, roof plant, sign and retaining wall are estimates. Modelled by hand, no imagery used in the model.' });
};

// ---- Jecheon station: the 2020 station on its mapped outline, front to the square and Uirim-daero in the north ---------
sites['station-city-jecheon'] = async () => {
  const b = createHeritageBuilder({ seed: 2020, emissive: [.72, .62, .42], waterOpts: { rough: .12, metal: .35 } });
  const white = '#e6e7e4', panel = '#d4d6d4', stone = '#b9b5ab', glass = '#476473', fr = '#d2d6d7', under = '#c9ccca', grey = '#8f9596';
  // the roof on the satellite picture: a concave front edge between two tips, straight sides, a deep part towards the tracks in the west
  const E0 = -30.4, E1 = 29.6, front = x => 13.2 + 4.4 * (abs(x + 1) / 30) ** 1.9, side = z => (z - 17.6) / 37, X = (u, z) => lerp(E0 + 3.1 * min(0, side(z)) * -1, E1 + .6, u);
  const back = x => (x > -3.3 ? -25.4 + (x + 3) * .165 : -13), Y = (x, z) => 13.4 + 1.9 * (abs(x) / 30) ** 2 + 2.6 * max(0, min(1, (z + 25) / 40)) ** 1.6;
  const xs = [0, .06, .12, .19, .26, .33, .39, .45].map(u => lerp(E0, -3.3, u / .45)).concat([.0001, .12, .24, .36, .5, .62, .74, .87, 1].map(u => lerp(-3.299, E1 + .5, u))), T = .95;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], c = xs[i + 1]; if (c - a < .01) continue; const n = 6, z = (x, k) => lerp(front(x), back(x), k / n), lean = (x, zz) => (x < -3.3 ? x + 3 * max(0, (17.6 - zz) / 31) * ((-3.3 - x) / 27.1) : x), P = (x, k, d) => { const q = z(x, k), m = lean(x, q); return [m, Y(m, q) - d, q]; };
    for (let k = 0; k < n; k++) { b.pushQuad(WALL, P(a, k, 0), P(c, k, 0), P(c, k + 1, 0), P(a, k + 1, 0), white); b.pushQuad(WALL, P(a, k + 1, T), P(c, k + 1, T), P(c, k, T), P(a, k, T), under); }
    b.pushQuad(WALL, P(a, 0, T), P(c, 0, T), P(c, 0, 0), P(a, 0, 0), '#f0f1ee'); b.pushQuad(WALL, P(c, n, T), P(a, n, T), P(a, n, 0), P(c, n, 0), white);
    if (i === 0) for (let k = 0; k < n; k++) b.pushQuad(WALL, P(a, k + 1, T), P(a, k, T), P(a, k, 0), P(a, k + 1, 0), white);
    if (i + 2 === xs.length) for (let k = 0; k < n; k++) b.pushQuad(WALL, P(c, k, T), P(c, k + 1, T), P(c, k + 1, 0), P(c, k, 0), white);
  }
  { const p = z => [-3.3, Y(-3.3, z), z]; for (let k = 0; k < 4; k++) { const z0 = lerp(-13, -25.4, k / 4), z1 = lerp(-13, -25.4, (k + 1) / 4), q = [p(z1), p(z0)], d = v => [v[0], v[1] - T, v[2]]; b.pushQuad(WALL, d(q[0]), d(q[1]), q[1], q[0], white); } }
  // standing seams, and the plant well cut into the west side of the roof
  for (let i = 1; i < 11; i++) { const x = lerp(-2, E1, i / 11), z1 = front(x) - .3, z0 = back(x) + .3; for (let k = 0; k < 4; k++) { const a = lerp(z1, z0, k / 4), c = lerp(z1, z0, (k + 1) / 4); b.pushQuad(WALL, [x - .05, Y(x, a) + .04, a], [x + .05, Y(x, a) + .04, a], [x + .05, Y(x, c) + .04, c], [x - .05, Y(x, c) + .04, c], '#cfd1ce'); } }
  { const w = rect(20.6, 30.2, -7.6, -4.6); flat(b, w, Y(25, -6) + .22, '#7c7f7a'); for (const [x0, x1, z0, z1] of [[20.6, 30.2, -4.7, -4.4], [20.6, 30.2, -7.8, -7.5], [20.4, 20.7, -7.8, -4.4], [30, 30.3, -7.8, -4.4]]) box(b, x0, x1, 13, Y(27, -5) + .5, z0, z1, white); for (const x of [23.6, 26.8]) box(b, x - .8, x + .8, 13.5, Y(27, -6) + .55, -7, -5.2, '#b9bdbc'); }
  // body: a glazed front that follows the curve, stone and panel sides, the back over the first platform
  const N = 14, F = Array.from({ length: N + 1 }, (_, i) => { const x = lerp(27.6, -27.6, i / N); return [x, front(x) - 2.6]; }), body = [...F, [-25.6, -11.6], [-1.8, -11.6], [-1.8, -23.6], [28.4, -18.6]].reverse();
  prism(b, body, -4, 11.4, panel, { roofHex: grey }); prism(b, body, 11.4, (x, z) => Y(x, z) - T + .1, panel, { top: false }); prism(b, inset(body, .08), -4, .5, stone, { top: false });
  for (let i = 0; i < N; i++) { const p = F[i], q = F[i + 1], f = wallFrame(p, q), L = f.L, y1 = min(Y(...p), Y(...q)) - T - .1; if (i === 0 || i === N - 1) { for (let y = 1.7; y < y1; y += 1.35) rib(b, f, 0, L, y, y + .04, 0, .03, '#b3b1a8', { ends: false, under: false }); pane(b, f, .9, L - .9, 2, 11.4, .06, glass, GLASS); continue; }
    pane(b, f, 0, L, .5, y1, .05, glass, GLASS); for (const u of [0, L / 2]) rib(b, f, u - .07, u + .07, .5, y1, .04, u ? .18 : .4, fr, { under: false }); for (const y of [2.6, 4.9, 7.4, 9.9, 12.4]) rib(b, f, 0, L, y, y + (y === 4.9 ? .5 : .1), .04, y === 4.9 ? .3 : .14, y === 4.9 ? white : fr, { ends: false }); if (i % 3 === 1) pane(b, f, .2, L / 2 - .2, 7.6, 9.8, .08, '#e9d9ae', LIT); if (i % 3 === 2) pane(b, f, L / 2 + .2, L - .2, 5.5, 7.3, .08, '#e9d9ae', LIT); }
  for (const [p, q] of [[[-27.6, front(27.6) - 2.6], [-25.6, -11.6]], [[-25.6, -11.6], [-1.8, -11.6]], [[-1.8, -11.6], [-1.8, -23.6]], [[-1.8, -23.6], [28.4, -18.6]], [[28.4, -18.6], [27.6, front(27.6) - 2.6]]]) windows(b, p, q, { y0: .8, floors: 3, fh: 3.7, bay: 3.2, margin: 1.4, style: 'ribbon', sill: 1.1, head: .8, glass, frame: fr, lit: .4 });
  // canopy, doors and name
  { const c = Array.from({ length: 9 }, (_, i) => lerp(-13, 13, i / 8)); prism(b, [...c.map(x => [x, front(x) + 1.2]), ...[...c].reverse().map(x => [x, front(x) - 2.5])], 4.4, 4.75, white, { bottom: true }); for (const x of [-12, -4, 4, 12]) lathe(b, x, front(x) + .6, [[.2, -3], [.2, 4.4]], '#dfe1df', { sides: 10 });
    for (const x of [-9, -3, 3, 9]) { const z = front(x) - 2.35; box(b, x - 1.6, x + 1.6, .2, 3, z - .2, z + .12, '#22303a', GLASS); box(b, x - 1.7, x + 1.7, 3, 3.2, z - .2, z + .2, fr); box(b, x - .04, x + .04, .2, 3, z, z + .17, fr); } }
  letters(b, '제천역', { x: 0, y: 12.55, z: 13.75, h: 1.9, bucket: LIT, hex: '#f1f2ef', depth: .3 }); for (const x of [-3, 0, 3]) box(b, x - .05, x + .05, 14.3, Y(0, 13) - T + .1, 13.35, 13.5, grey); for (const x of [-3, 0, 3]) box(b, x - .05, x + .05, 14.25, 14.4, 13.4, 13.8, grey);
  prism(b, [...F.map(([x, z]) => [x, z - .1]), [-28, 21], [28, 21]], -4, .15, '#a8a59c', { roofHex: '#b9b6ad' });
  // covered bridge over the tracks and the glazed stair and escalator hall that climbs to it from the square
  const slab = (P, y0, y1, c, o) => prism(b, P, y0, y1, c, { bottom: true, ...o }), H0 = 7, H1 = 11.4;
  { const P = [[-35.6, -.5], [-28, -.5], [-26.4, -49.6], [-34, -49.7]]; slab(P, H0 - .7, H0, '#b9bcba'); slab(P, H0, H1, panel, { bottom: false, top: false }); slab(inset(P, .3), H1, H1 + .4, '#d3d6d4');
    for (const [p, q] of [[P[0], P[3]], [P[2], P[1]]]) { const r = outward(P), k = r.findIndex(v => v === p), s = r[(k + 1) % 4] === q; windows(b, s ? p : q, s ? q : p, { y0: H0, floors: 1, fh: 4.2, bay: 3, margin: .4, style: 'ribbon', sill: 1, head: .7, glass, frame: fr, lit: .5 }); }
    windows(b, P[2], P[3], { y0: H0, floors: 1, fh: 4.2, bay: 3, margin: .4, style: 'ribbon', sill: 1, head: .7, glass, frame: fr, lit: 0 }); for (const z of [-14, -28, -45.5]) for (const s of [-2.3, 2.3]) { const x = lerp(-31.8, -30.2, (-z) / 49.6) + s; lathe(b, x, z, [[.42, -3], [.42, H0 - .7]], '#aeb1af', { sides: 10 }); } }
  const fall = (A, B, w, ya, yb, roofC, sideC) => { // sloping covered stair from A up at floor ya down to B at yb
    const L = hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-d[1], d[0]], q = (t, s, h) => [lerp(A[0], B[0], t) + n[0] * s * w / 2, lerp(ya, yb, t) + h, lerp(A[1], B[1], t) + n[1] * s * w / 2], m = max(3, round(L / 3)), Q = (...v) => b.pushQuad(WALL, ...v);
    Q(q(0, -1, -.5), q(1, -1, -.5), q(1, 1, -.5), q(0, 1, -.5), '#a9acaa');
    for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const a = i / m, c = (i + 1) / m, r = (bk, h0, h1, hex, e = 0) => { const v = [q(a + e / m, s, h0), q(c - e / m, s, h0), q(c - e / m, s, h1), q(a + e / m, s, h1)]; b.pushQuad(bk, ...(s > 0 ? v.reverse() : v).map(p => [p[0] + (e ? n[0] * s * .04 : 0), p[1], p[2] + (e ? n[1] * s * .04 : 0)]).reverse(), hex); }; r(WALL, -.5, 3.2, sideC); r(GLASS, .9, 2.8, glass, .06); }
    for (let i = 0; i < m; i++) Q(q(i / m, -1.08, 3.35), q(i / m, 1.08, 3.35), q((i + 1) / m, 1.08, 3.35), q((i + 1) / m, -1.08, 3.35), i % 2 ? roofC : '#dfe1df'); for (const s of [-1, 1]) { const v = [q(0, s * 1.08, 3.1), q(1, s * 1.08, 3.1), q(1, s * 1.08, 3.35), q(0, s * 1.08, 3.35)]; Q(...(s > 0 ? v : v.reverse()).reverse(), white); }
    { const v = [q(1, -1, 2.6), q(1, 1, 2.6), q(1, 1, 3.35), q(1, -1, 3.35)]; Q(...v, white); Q(...[...v].reverse(), white); const e = q(1, 0, 0); prism(b, [q(.96, -1, 0), q(1.02, -1, 0), q(1.02, 1, 0), q(.96, 1, 0)].map(p => [p[0], p[2]]), -3, e[1] - .02, '#a9acaa'); } };
  fall([-31.9, -1], [-36, 27], 4.8, H0, .2, '#9fb0b4', panel); fall([-34.5, -4.6], [-61, 1.2 - 1.5], 4.2, H0, .4, '#eceeeb', panel); fall([-33.6, -29.4], [-60, -25.6], 4.2, H0, .4, '#eceeeb', panel); fall([-34, -47.6], [-60.5, -46.4], 4.2, H0, .4, '#eceeeb', panel); fall([-28, -30.4], [-3, -24.9], 4.2, H0, .4, '#a9b3b2', panel); fall([-27.4, -47.4], [.5, -43.6], 4.2, H0, .4, '#a9b3b2', panel);
  await site(b, { id: 'station-city-jecheon', name: '제천역 역사', en: 'Jecheon Train Station', gu: '충북 제천시', enGu: 'Jecheon, Chungbuk', lat: 37.127871, lon: 128.205419, ry: 2.741, night: 1.25,
    footprint: [[-40, 29], [-31, 22], [28.6, 22], [30, 17.8], [31, -21], [2, -26.5], [2, -50.5], [-35, -50.5], [-37, -7], [-37, 0]], coll: [[-26, 28, -11.6, 10.6, 14], [-1.8, 28, -18.6, -11.6, 14], [-1.8, 14, -21, -18.6, 14], [-27.4, -19, 10.6, 13, 14], [20, 27.6, 10.6, 13, 14]], notes: 'Documented: the station moved into this new building in May 2020 and stands at 1 Uirim-daero, https://en.wikipedia.org/wiki/Jecheon_station . The one large white roof with its hollow front edge, the step towards the tracks, the plant well, the stair hall, the bridge over the platforms and its covered stairs were placed and shaped by comparison with satellite imagery; the mapped outline of 2,204 m2 lies about 12 m further north-east. No description of the facade could be reached: heights, the gentle rise of the roof towards its tips, the glazed front, materials, canopy and lettering are estimates. No operator logo. Modelled by hand, no imagery used in the model.' });
};

// ---- Chungju dam, water culture hall: two storeys on the mapped outline above the dam road ------------------------------
sites['dam-chungju'] = async () => {
  const b = createHeritageBuilder({ seed: 1985, emissive: [.72, .62, .42], waterOpts: { rough: .12, metal: .35 } });
  const wall = '#d9d5cb', st = '#a9a498', roof = '#cfcac0', glass = '#4c6c78', fr = '#c5cac9', blue = '#6f8f9d', y1 = 8.6;
  // plan of the roof on the satellite picture: a long back wing, a west wing, the front block and three notches
  const P = [[-23.7, -25.5], [16.3, -25.5], [16.3, -9.1], [11, -9.1], [11, -4.5], [17.8, -4.5], [17.8, 21.3], [5.2, 21.3], [5.2, 12.9], [-.3, 12.9], [-.3, 18.7], [-19.6, 17.7], [-19.6, 4.6], [-2.2, 4.8], [-2.4, -9.8], [-23.5, -10.6]];
  prism(b, P, -7, y1, wall, { roofHex: roof }); parapet(b, P, y1, .8, wall, { copeHex: '#eceae4', t: .4 });
  // stone plinth course, windows of both storeys, a glazed front block
  outward(P).forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], L = hypot(q[0] - p[0], q[1] - p[1]), f = wallFrame(q, p); if (L < 3) return;
    rib(b, f, 0, L, -7, .5, 0, .12, st, { ends: false, under: false }); rib(b, f, 0, L, 4.35, 4.65, 0, .1, '#e4e1d8', { ends: false });
    const front = p[0] > 5 && p[1] > -5 && q[1] > -5 && L > 12; windows(b, p, q, { y0: front ? .3 : .5, floors: 2, fh: 4.15, bay: front ? 2.3 : 3, margin: .8, style: front ? 'curtain' : 'ribbon', sill: 1.1, head: .9, glass, frame: fr, lit: front ? .6 : .4 }); });
  // entrance in the notch towards the road, with a canopy, steps and a low forecourt
  { const f = wallFrame([5.2, 12.9], [-.3, 12.9]); pane(b, f, .5, 5, .1, 3.2, .06, '#26343c', GLASS); for (const u of [.5, 2, 3.5, 5]) rib(b, f, u - .05, u + .05, .1, 3.2, .05, .14, fr); }
  box(b, -.2, 5.1, 3.6, 3.95, 13, 22.2, '#e6e5df'); for (const x of [.1, 4.8]) box(b, x - .14, x + .14, 0, 3.6, 21.6, 21.9, fr);
  prism(b, [[-19.6, 18], [-.3, 18.8], [-.3, 13], [5.2, 13], [5.2, 21.4], [5.4, 24], [-14, 24]], -7, .08, '#aeaba1'); stairs(b, -6, 5, 24, -2.6, .08, '#b4b1a7');
  // solar arrays: four rows on the back wing, three on the west wing
  const row = (x0, x1, z0, z1, k) => { const y0 = y1 + .55, h = 1.05; b.pushQuad(GLASS, [x0, y0, z1], [x1, y0 + h, z1], [x1, y0 + h, z0], [x0, y0, z0], '#3d4654'); b.pushQuad(WALL, [x1, y1, z1], [x1, y1, z0], [x1, y0 + h, z0], [x1, y0 + h, z1], '#8c9194');
    b.pushTri(WALL, [x0, y0, z1], [x1, y0, z1], [x1, y0 + h, z1], '#8c9194'); b.pushTri(WALL, [x1, y0, z0], [x0, y0, z0], [x1, y0 + h, z0], '#8c9194');
    for (let z = z0; z < z1 + .1; z += (z1 - z0) / k) { const t = .05, d = .03; b.pushQuad(WALL, [x0, y0 + d, z + t], [x1, y0 + h + d, z + t], [x1, y0 + h + d, z - t], [x0, y0 + d, z - t], '#9aa1a6'); } const m = (x0 + x1) / 2, ym = y0 + h / 2 + .03; b.pushQuad(WALL, [m - .06, ym - .02, z1], [m + .06, ym + .02, z1], [m + .06, ym + .02, z0], [m - .06, ym - .02, z0], '#9aa1a6'); };
  for (const [x, z0] of [[-22.6, -23], [-17.7, -24.6], [-12.8, -24.6], [-7.9, -21]]) row(x, x + 4.2, z0, -11.8, 9); for (const x of [-18.8, -14, -9.2]) row(x, x + 4.1, 6.3, 17, 9);
  // roof plant and the long skylight of the hall
  prism(b, rect(8.4, 10.8, -2.6, 8.2), y1, y1 + 1, '#8f9594', { roofHex: '#77807f' }); windowsAll(b, rect(8.4, 10.8, -2.6, 8.2), { y0: y1 + .1, floors: 1, fh: .8, bay: 1.5, margin: .1, style: 'ribbon', sill: .1, head: .1, glass, frame: fr, lit: 0 }); for (const [x, z] of [[4.4, 1.4], [6.4, 3.6], [2.2, 10], [13, -20], [10, -13]]) box(b, x - .7, x + .7, y1, y1 + .9, z - .5, z + .5, '#a9aeae');
  rib(b, wallFrame([17.8, 21.3], [5.2, 21.3]), .1, 12.5, 8.4, 9.3, 0, .14, blue); letters(b, '충주댐 물문화관', { x: 11.5, y: 9.7, z: 21.1, h: 1.05, hex: '#3d6d86', bucket: LIT, depth: .18 }); for (const x of [6.9, 9.9, 13, 16]) box(b, x - .05, x + .05, 9.3, 9.8, 20.95, 21.1, '#8d9291');
  for (let i = 0; i < 3; i++) flagpole(b, 20.5 + i * 1.8, 22, 9, ['#f4f4f2', '#dfe8f4', '#cfe5e4'][i]);
  await site(b, { id: 'dam-chungju', name: '충주댐 물문화관', en: 'Chungju Dam Water Culture Hall', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 37.004452, lon: 127.997273, ry: -.8758, town: false, yOff: .6, night: 1.25,
    footprint: [[-24.2, -26], [16.8, -26], [16.8, -10], [21, -5], [24.6, 21], [24.6, 23], [3.5, 25], [-14.8, 25], [-20.1, 18.5], [-20.1, 4.2], [-3, 4.2], [-3, -9.4], [-24.2, -10]], coll: [[-23.6, -2.3, -25.5, -10.2, 9.4], [-2.4, 11, -25.5, 12.9, 9.4], [11, 16.3, -25.5, -9.1, 9.4], [11, 17.8, -4.5, 21.3, 9.4], [5.2, 11, 12.9, 21.3, 9.4], [-19.6, -.3, 4.7, 18, 9.4]], notes: 'Documented: water culture hall of Chungju dam at 745 Jideung-ro, two storeys above ground with exhibitions and a second floor gallery, https://www.ktriptips.com/kor/tourspot/2465869 . Position and heading from the mapped outline at the published address; the plan with its wings and notches, the pale flat roofs, the rows of solar panels and the roof plant compared with satellite imagery. Heights, facade bays, colours of the walls, entrance, steps and lettering are estimates. No operator logo. Modelled by hand, no imagery used in the model.' });
};

// ---- Cheongpung lake cable car: Multae-ri station, built into the slope, cabins leaving over the lake side ------------
sites['cablecar-jecheon-cheongpung'] = async () => {
  const b = createHeritageBuilder({ seed: 2019, emissive: [.72, .64, .45], waterOpts: { rough: .1, metal: .35 } });
  const wall = '#dcdcd7', st = '#8f8a80', glass = '#47646f', fr = '#d6dada', deck = '#8d8674', dark = '#4d5458', pale = '#eceeec';
  // y 0 is the ground in the middle of the plan. The roof terrace lies level with the road in the east, the hall opens to the south-west.
  const H = 10.4, M = 4.6, U = [[-20, -26.5], [15.2, -26], [15.2, -20.5], [19, -20.5], [19.7, -4.5], [21.6, 22], [9.9, 21], [9.4, 13.2], [1.6, 13], [.6, 4.8], [-18.9, 4.4]], base = [[-20, -26.5], [15.2, -26], [15.2, -20.5], [19, -20.5], [19.7, -4.5], [21.9, 26.8], [-17.5, 22.4]];
  prism(b, base, -18, M, st, { roofHex: '#6e7470' }); prism(b, U, M, H, wall, { roofHex: deck }); parapet(b, U, H, .95, pale, { t: .35 }); prism(b, inset(U, -.02), H + .01, H + .02, deck, { top: false });
  // window bands: four levels towards the valley in the north-west, two in the north, one towards the road
  const W = { style: 'ribbon', sill: 1.1, head: .8, glass, frame: fr, bay: 3.4, margin: 1.2 };
  windows(b, [-20, -26.5].map((v, i) => v + (i ? .1 : 0)), [15.2, -26], { ...W, y0: -4.9, floors: 3, fh: 4.7, lit: .4 }); windows(b, [-18.9, 4.4], [-20, -26.5], { ...W, y0: -8.6, floors: 4, fh: 4.7, lit: .45 }); windows(b, [-17.5, 22.4], [-18.9, 4.4], { ...W, y0: -8.6, floors: 2, fh: 4.7, lit: .45 }); windows(b, [19.7, -4.5], [21.5, 21], { ...W, y0: M + .3, floors: 1, fh: 5, lit: .4 });
  windows(b, [.8, 5], [-18.8, 4.4], { ...W, y0: M + .2, floors: 1, fh: 5.2, style: 'curtain', lit: .6 }); windows(b, [9.4, 13.2], [1.6, 13], { ...W, y0: M + .2, floors: 1, fh: 5.2, style: 'curtain', lit: .5 });
  // glass front of the lower levels to the south-west, with doors
  { const p = [21.9, 26.8], q = [-17.5, 22.4]; windows(b, p, q, { y0: -8.4, floors: 3, fh: 4.2, bay: 2.8, margin: .5, style: 'curtain', glass, frame: fr, fin: .16, finDepth: .3, lit: .65 }); const f = wallFrame(p, q); for (const u of [9, 13.5]) { rib(b, f, u - 1.6, u + 1.6, .1, 3, .3, .42, '#22303a', { bucket: GLASS }); rib(b, f, u - 1.8, u + 1.8, 3, 3.3, 0, 2.4, pale); } }
  // the two halves of the bright sloping glass canopy above it, open in the middle where the cabins leave
  const slope = (A, B, C, D, n) => { // A, B upper edge from right to left, D, C lower edge
    const P = (u, v) => [0, 1, 2].map(j => lerp(lerp(A[j], B[j], u), lerp(D[j], C[j], u), v)), up = (p, d) => [p[0], p[1] + d, p[2]];
    b.pushQuad(GLASS, P(0, 1), P(0, 0), P(1, 0), P(1, 1), '#dfe8ea'); b.pushQuad(WALL, ...[P(1, 1), P(1, 0), P(0, 0), P(0, 1)].map(p => up(p, -.3)), '#c3c9c9');
    for (let i = 0; i <= n; i++) { const u = i / n, w = .07 / abs(B[0] - A[0]), v = [P(max(0, u - w), 1), P(max(0, u - w), 0), P(min(1, u + w), 0), P(min(1, u + w), 1)].map(p => up(p, .07)); b.pushQuad(WALL, ...v, '#f2f4f2'); if (i % 2 === 0) tube(b, [up(P(u, 1), -.2), [P(u, 1)[0], M, lerp(P(u, 0)[2], P(u, 1)[2], .15)]], .12, fr, { sides: 5 }); }
    for (const [v0, d0] of [[0, 0], [1, 0], [.5, .08]]) { const e = [P(0, v0), P(1, v0)]; tube(b, e.map(p => up(p, d0)), v0 === .5 ? .06 : .16, pale, { sides: 5 }); }
    for (const u of [0, 1]) { const q = [P(u, 0), P(u, 1), up(P(u, 1), -.3), up(P(u, 0), -.3)]; b.pushQuad(WALL, ...q, pale); b.pushQuad(WALL, ...[...q].reverse(), pale); } };
  slope([21.6, 11.2, 26.2], [3.4, 11.2, 24.2], [1.6, 9.3, 31.4], [21, 9.3, 29.9], 7); slope([.4, 11.2, 23.4], [-17.4, 11.2, 21.4], [-20.4, 9.3, 28.4], [-.2, 9.3, 27.2], 7);
  // plant rooms with white roofs and the timber and steel pergola on the terrace
  prism(b, [[-14.8, 13.3], [-.6, 13.7], [-.6, 19.4], [-14.4, 19.2]], M, 9.7, pale, { roofHex: '#eceeed' }); prism(b, [[2.6, 13.1], [9.4, 13.3], [9.2, 21], [1.4, 19.8]], M, 9.9, wall, { roofHex: '#dadcda' }); for (const [x, z] of [[4.6, 15.6], [7.3, 16.5], [5.4, 18.4]]) { box(b, x - 1, x + 1, 9.9, 11, z - .8, z + .8, '#b4b9b9'); lathe(b, x, z, [[.55, 11], [.55, 11.2], [0, 11.2]], '#6e7577', { sides: 10 }); }
  flat(b, rect(9.8, 16.4, 17.6, 25.2), H + .05, '#6d7168'); box(b, 9.8, 16.4, H + 2.7, H + 2.95, 17.4, 17.7, pale); box(b, 9.8, 16.4, H + 2.7, H + 2.95, 24.7, 25, pale); for (let i = 0; i < 6; i++) box(b, 9.9 + i * 1.28, 10.05 + i * 1.28, H + 2.9, H + 3.15, 17, 25.4, pale); for (const x of [10, 16.2]) for (const z of [17.55, 24.85]) box(b, x - .1, x + .1, M, H + 2.8, z - .1, z + .1, pale);
  // terrace: orange telescopes corner, seats, link to the road in the east
  for (const [x, z, c] of [[-14.4, -24, '#b5593f'], [-13.4, -22.6, '#b5593f'], [-15.6, -19.8, '#c79ba6'], [-14.2, -19.4, '#c79ba6']]) lathe(b, x, z, [[.95, H], [.95, H + .45], [0, H + .5]], c, { sides: 10 }); for (let i = 0; i < 9; i++) { const t = i / 8 * 3; lathe(b, -13.5 + 1.2 * sin(t * 1.4), -12 + i * 1.3, [[.35, H], [.35, H + .5], [0, H + .5]], '#d6a53a', { sides: 6 }); }
  { const P = [[19.4, -11.8], [35.5, -11.4], [35.5, -5], [19.7, -4.6]]; prism(b, P, H - .6, H + .02, '#a9a698', { bottom: true }); prism(b, rect(33, 35.5, -11.2, -5.2), -3, H - .6, st); prism(b, rect(26, 27, -10.6, -5.8), -8, H - .6, st); for (const [p, q] of [[P[1], P[0]], [P[3], P[2]]]) for (const f of [wallFrame(p, q), wallFrame(q, p)]) { pane(b, f, 0, f.L, H + .1, H + 1, .02, '#9dbcc4', GLASS); rib(b, f, 0, f.L, H + 1, H + 1.08, -.03, .04, fr); } }
  // cabin track through the gap: bull wheel, guide rails, ropes leaving to the south-west, hanging cabins
  const D = [-.477, .879], R = [D[1], -D[0]], at = (u, v, y) => [2.2 + D[0] * u + R[0] * v, y, 19.5 + D[1] * u + R[1] * v];
  prism(b, [at(-6, -3, 0), at(12, -3, 0), at(12, 3, 0), at(-6, 3, 0)].map(p => [p[0], p[2]]), M - .8, M + .05, '#a3a7a4', { bottom: true });
  { const c = at(-4.4, 0, 0); lathe(b, c[0], c[2], [[0, 8.1], [2.3, 8.1], [2.3, 8.25], [2.1, 8.35], [2.3, 8.45], [2.3, 8.6], [0, 8.6]], '#d0a53c', { sides: 22 }); lathe(b, c[0], c[2], [[.35, M], [.35, 8.1]], dark, { sides: 8 }); }
  for (const s of [-1, 1]) { tube(b, [at(-5, s * 2.3, 8.6), at(12, s * 2.3, 8.6)], .16, dark, { sides: 6 }); tube(b, [at(-4, s * 2.3, 8.3), at(14, s * 2.3, 8.3), at(34, s * 2.3, 11.4)], .05, '#3a3f42', { sides: 4 }); }
  for (const u of [5, 12]) { tube(b, [at(u, -3.6, M - 12), at(u, -3.6, 8.8)], .2, pale, { sides: 6 }); tube(b, [at(u, 3.6, M - 12), at(u, 3.6, 8.8)], .2, pale, { sides: 6 }); tube(b, [at(u, -3.6, 8.8), at(u, 3.6, 8.8)], .2, pale, { sides: 6 }); }
  const cabin = (u, v, y, c) => { const P = (a, k) => { const q = at(u + a, v + k, 0); return [q[0], q[2]]; }, sq = r => [P(-r, -r), P(r, -r), P(r, r), P(-r, r)]; prism(b, sq(.9), y, y + .75, c, { bottom: true }); prism(b, sq(1), y + .75, y + 1.95, '#41565f', { bucket: GLASS, top: false }); prism(b, sq(.94), y + 1.95, y + 2.2, '#e8e9e6'); for (const [x, z] of sq(1)) box(b, x - .05, x + .05, y + .7, y + 2, z - .05, z + .05, '#e8e9e6'); tube(b, [at(u, v, y + 2.2), at(u, v + .4, y + 2.9), at(u, v, u > 14 ? 8.3 + (u - 14) * .155 : 8.3)], .06, dark, { sides: 5 }); };
  cabin(0, -2.3, M + .3, '#d8dad6'); cabin(6, 2.3, M + .3, '#b5473c'); cabin(18, 2.3, 5.8, '#3f7f9a'); cabin(26, -2.3, 7.1, '#d8dad6');
  letters(b, '청풍호반 케이블카', { x: 12, y: 11.75, z: 25.3, h: 1.35, bucket: LIT, hex: '#3b7c9c', depth: .2, dir: [.995, .1] }); for (const x of [6.5, 12, 17.5]) box(b, x - .05, x + .05, 11.1, 11.8, 24.95 + (x - 12) * .1, 25.15 + (x - 12) * .1, fr);
  await site(b, { id: 'cablecar-jecheon-cheongpung', name: '제천 청풍호반 케이블카', en: 'Jecheon Cheongpung Lake Cablecar', gu: '충북 제천시', enGu: 'Jecheon, Chungbuk', lat: 37.001336, lon: 128.166634, ry: -.434, town: false, near: 2200, lines: true,
    footprint: [[-20.8, -27.3], [16, -26.8], [16, -21.3], [19.8, -21.3], [20.4, -12], [35.5, -12], [35.5, -4.4], [20.6, -4], [22.5, 31], [0, 32.5], [-21, 29.5]], coll: [{ pts: base.flat(), h: M }, { pts: [-20, -26.5, 15.2, -26, 19, -20.5, 19.7, -4.5, 20.2, 4.8, -18.9, 4.4], h: H }, [9.9, 20.8, 4.8, 21, H], [-14.6, -.7, 13.6, 19.3, 9.8]], notes: 'Documented: lower station Multae-ri at 166 Munhwajae-gil, open since 29 March 2019, 2.3 km line to the top of Bibongsan, cafe in the station, https://www.ktriptips.com/kor/tourspot/2606296 . Position, heading, plan, the flat brown roof terrace with pale edges, the link to the road in the east, the bright sloping glass canopies in the south-west with the gap for the cabins, the white plant rooms and the pergola compared with satellite imagery; the mapped outline is turned by about 20 degrees against the real building. The direction of the ropes follows the band seen on the ground. Heights, window bands, colours of the walls, bull wheel, cabins, terrace furniture and lettering are estimates; only short stubs of the ropes are shown. Modelled by hand, no imagery used in the model.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
