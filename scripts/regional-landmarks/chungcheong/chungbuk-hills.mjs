// Chungbuk hills and lakes: towers, dams, fortresses and one very old bridge. Outlines and headings come from the map where it
// has them, dimensions from public records. Every place says in its notes what is documented and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/chungbuk-hills.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addBox, addPaljakRoof } from '../../lib/heritage-park-kit.mjs';
import {
  WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, windowsAll, lathe, dome, tube, sheet, stairs, flagpole,
  letters, finishSite, toWorld, groundAt,
} from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {}, group = 'chungbuk-hills';
const { sin, cos, PI, max, min, abs, floor, hypot, round, sign } = Math;
const site = (b, o) => finishSite(b, { group, ...o });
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
  // granite terraces with a balustrade, open to the front
  const terrace = (r, y0, y1, w) => {
    prism(b, rect(-r, r, -r, r), y0, y1 - .22, S2); prism(b, rect(-r - .15, r + .15, -r - .15, r + .15), y1 - .22, y1, S3, { bottom: true });
    const posts = [], n = round(r * 2 / 2.6);
    for (let i = 0; i <= n; i++) { const t = -r + .3 + i * (2 * r - .6) / n; posts.push([t, -r + .3, 0], [-r + .3, t, 1], [r - .3, t, 1]); if (abs(t) > w + .1) posts.push([t, r - .3, 0]); }
    for (const [x, z] of posts) { box(b, x - .13, x + .13, y1, y1 + 1.05, z - .13, z + .13, S3); }
    for (const [a, c] of [[-r + .3, -w], [w, r - .3]]) for (const h of [.5, .85]) box(b, a, c, y1 + h, y1 + h + .12, r - .36, r - .24, S);
    for (const h of [.5, .85]) { box(b, -r + .3, r - .3, y1 + h, y1 + h + .12, -r + .24, -r + .36, S); for (const s of [-1, 1]) box(b, s * (r - .3) - .06, s * (r - .3) + .06, y1 + h, y1 + h + .12, -r + .3, r - .3, S); }
  };
  terrace(13, -5, 1.1, 2.6); terrace(10.2, 1.1, 2.3, 2.2);
  stairs(b, -2.5, 2.5, 13, -.6, 1.1, S3); stairs(b, -2.1, 2.1, 10.2, 1.1, 2.3, S3);
  // round pedestal to y 8 with the door to the hall inside, panels and two rows of lotus petals
  lathe(b, 0, 0, [[7.6, 2.3], [7.6, 2.9], [7.1, 3.1], [6.7, 3.1], [6.7, 5.7], [7.1, 5.7], [7.2, 6.05]], [S3, S2, S2, S, S2, S3], { sides: 40, smooth: false });
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 2 * PI, f = wallFrame([6.72 * cos(a - .02), 6.72 * sin(a - .02)], [6.72 * cos(a + .02), 6.72 * sin(a + .02)]); rib(b, f, -.12, .4, 3.1, 5.7, -.1, .16, S3); }
  const petal = (a, r, y, w, h, out, c) => { const N = [cos(a), sin(a)], T = [-sin(a), cos(a)]; sheet(b, (u, v) => { const s = (u - .5) * 2, ww = w * Math.sqrt(max(0, 1 - (2 * v - .75) ** 2 / 1.6)), o = r + out * sin(v * PI * .62) - .35 * s * s; return [N[0] * o + T[0] * s * ww, y + h * v, N[1] * o + T[1] * s * ww]; }, 4, 4, c); };
  for (let i = 0; i < 20; i++) { petal((i + .5) / 20 * 2 * PI, 6.4, 6.9, 1.1, -1.0, 1.0, S); petal(i / 20 * 2 * PI, 5.4, 6.85, 1.0, 1.05, 1.05, S3); }
  lathe(b, 0, 0, [[6.3, 6], [6, 6.9], [5.3, 7.2], [5.6, 8]], S2, { sides: 40 }); flat(b, ellipse(0, 0, 5.6, 5.6, 40), 8, S3);
  box(b, -1.5, 1.5, 2.3, 5.4, 6.2, 7.5, S3); box(b, -1, 1, 2.3, 4.7, 7.4, 7.55, '#4a3a2c'); letters(b, '용화전', { y: 4.85, z: 7.52, h: .42, hex: '#2c2a28', depth: .06 });
  // the figure, 25 m: robe with U folds
  const Y = 8, T = [[0, 3.05, 2.3, 0], [.6, 3.1, 2.3, 0], [3, 2.8, 2.1, 0], [8, 2.75, 2.15, 0], [11.5, 3.05, 2.3, .05], [14, 2.95, 2.15, .1], [17, 3.35, 2.3, .1], [18.8, 3.6, 2.05, 0], [19.8, 3.1, 1.7, -.05], [20.5, 1.7, 1.25, -.05], [20.9, 1.1, 1.05, 0]];
  const robe = (u, v) => { // u around, 0 at the back
    const y = v * 20.9, [, rx, rz, z0] = table(T, y), a = u * 2 * PI - PI / 2, q = u - .5, fr = max(0, 1 - abs(q) * 4.4);
    const e = min(1, (18.5 - y) / 3, y < .3 ? .4 : 1), wave = sin((y - q * q * 34) * 2 * PI / 1.5) * .12 * max(0, 1 - (abs(q) / .4) ** 3) * max(0, e) * (y < 17.5 ? 1 : .5) + (y < 6 ? cos(u * 2 * PI * 14) * .1 * (1 - y / 6) : 0);
    const legs = y < 11 ? -.32 * Math.exp(-((q / .035) ** 2)) * (1 - y / 11) : 0, k = 1 + (wave + legs * fr) / rx;
    const sq = .86 + .14 * (abs(cos(a)) ** 4 + abs(sin(a)) ** 4);
    return [cos(a) * rx * k / sq * .97, Y + y, z0 + -sin(a) * rz * k / sq * .97 * -1];
  };
  sheet(b, (u, v) => robe(1 - u, v), 54, 62, (u, v) => (v < .02 ? gLo : G), { bucket: GLASS });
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
  for (const s of [-1, 1]) { lathe(b, s * 6, 16, [[.7, -1], [.7, .25], [.25, .4], [.22, 1.6], [.6, 1.85], [.6, 2]], S2, { sides: 8, smooth: false }); lathe(b, s * 6, 16, [[.42, 2], [.42, 2.6]], '#d8c48e', { sides: 8, bucket: LIT, smooth: false }); lathe(b, s * 6, 16, [[.95, 2.6], [.85, 2.8], [.2, 3.2], [.12, 3.5], [0, 3.6]], S2, { sides: 8, smooth: false }); }
  box(b, -1.6, 1.6, 2.3, 3.4, 8.6, 9.3, S3);
  await site(b, { id: 'boeun-beopjusa-buddha', name: '보은 법주사 금동미륵대불', en: 'Beopjusa Gilt-bronze Maitreya, Boeun', gu: '보은', enGu: 'Boeun',
    lat: 36.54201, lon: 127.832664, ry: -.4172, town: false, footprint: rect(-13.4, 13.4, -13.4, 17), coll: [[-13, 13, -13, 13, 1.1], [-10.2, 10.2, -10.2, 10.2, 2.3], [-7.6, 7.6, -7.6, 7.6, 8], [-4.6, 4.6, -2.4, 3, 33]], near: 2200,
    notes: 'Documented: bronze standing Maitreya 33 m high, consecrated in 1989 on the site of the lost Yonghwabojeon hall, with the Yonghwajeon hall below its pedestal since 1990, https://encykorea.aks.ac.kr/Article/E0022716 . Generally known but not found in a source that could be read: the gilding, the split into a 25 m figure on an 8 m pedestal, and the place west of the wooden pagoda Palsangjeon. The map has no outline: the position 35 m west of the mapped Palsangjeon and the heading (parallel to the temple axis) are estimates, as are the terraces, the door in the pedestal, the drapery, the hands and the lettering. Modelled by hand, no imagery used.' });
};

// ---- Nongdari: 28 piers of rough stone laid like fish scales, one line of slabs on top ------------------------------
sites['jincheon-nongdari'] = async () => {
  const b = createHeritageBuilder({ seed: 28 }), o = { lat: 36.826254, lon: 127.493056, ry: -.7516, town: false };
  const C = ['#7c635c', '#6f5a55', '#8a7167', '#64524f', '#93796c', '#77665f', '#8c7f75'], D = ['#94857b', '#a0938a', '#867469', '#8f7b70'];
  const N = 28, L = 93.6, pitch = L / N, bend = x => 1.1 * sin(x / L * 2 * PI) + .35 * sin(x * .31);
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
    notes: 'Documented (Encyclopedia of Korean Culture, https://encykorea.aks.ac.kr/Article/E0054945 , and https://en.wikipedia.org/wiki/Jincheon_Nongdari_Bridge ): 93.6 m long, 3.6 m wide deck line with piers reaching out about 1 m on each side, purple red stones stacked like fish scales without mortar, slabs of 70 to 95 by 130 to 175 cm and 16 to 23 cm thick, 28 openings after the restoration. The published coordinates are rounded to a second, so the line follows the mapped footpath across the stream; the exact end points, the slight bends, the shape of single stones, the pier ends and the height above the terrain model are estimates. Modelled by hand, no imagery used.' });
};

// ---- Mancheonha Skywalk: a round tower of steel rings and a spiral ramp with three glass fingers over the river ------
sites['sky-danyang-mancheonha'] = async () => {
  const b = createHeritageBuilder({ seed: 320, emissive: [.8, .74, .6], waterOpts: { rough: .1, metal: .25 } });
  const steel = '#c3c6c6', dark = '#5c6164', wood = '#8b7156', floor1 = '#9a8a74', rail = '#d7dada', conc = '#a5a39c', GL = '#7fa3ad';
  const H = 22.6, turns = 5, R = y => 12.2 - 2.1 * (y / H), W = 2.3, a0 = PI / 2 + .25; // the ramp starts beside the entrance (+z)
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
  const Rt = 11.2, hole = ellipse(0, 0, 5.2, 5.2, 28), disc = ellipse(0, 0, Rt, Rt, 48), yT = H + .35;
  prism(b, disc, H - .25, yT, steel, { top: false }); flat(b, disc, yT, floor1, { holes: [hole] }); flat(b, disc, H - .25, dark, { up: false, holes: [hole] });
  hole.forEach((p, i) => { const q = hole[(i + 1) % 28]; b.pushQuad(WALL, [p[0], H - .25, p[1]], [q[0], H - .25, q[1]], [q[0], yT, q[1]], [p[0], yT, p[1]], steel); });
  const glassRail = (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), f = wallFrame(p, q); for (const s of [0, 1]) { const g = s ? wallFrame(q, p) : f; pane(b, g, 0, L, yT + .12, yT + 1.15, .012, GL, GLASS); } rib(b, f, 0, L, yT + 1.15, yT + 1.24, -.05, .05, rail, { ends: false }); rib(b, f, 0, .07, yT, yT + 1.2, -.05, .05, rail, { under: false }); };
  const fa = [-PI / 2 - .62, -PI / 2, -PI / 2 + .62], near = a => fa.some(f => abs(Math.atan2(sin(a - f), cos(a - f))) < 1.05 / Rt * 1.12);
  for (let i = 0; i < 48; i++) { const m = (i + .5) / 48 * 2 * PI; if (!near(m)) glassRail(disc[i], disc[(i + 1) % 48]); }
  for (let i = 0; i < 28; i++) glassRail(hole[(i + 1) % 28], hole[i]);
  // the fingers: 15 m by 2 m, glass underfoot, steel box beams, struts back to the ring
  for (const f of fa) {
    const u = [cos(f), sin(f)], v = [-u[1], u[0]], Q = (l, s) => [u[0] * l + v[0] * s, u[1] * l + v[1] * s], l0 = Rt - .25, l1 = Rt + 15;
    for (const s of [-1, 1]) { const p = [Q(l0, s * 1.12), Q(l1, s * 1.12), Q(l1, s * .92), Q(l0, s * .92)]; prism(b, p, yT - .62, yT + .02, steel, { bottom: true }); tube(b, [[...Q(l0 + 7.5, s * 1), 0], 0].slice(0, 1).map(q => [q[0], yT - .55, q[1]]).concat([[Q(Rt - .6, s * 1)[0], yT - 5.2, Q(Rt - .6, s * 1)[1]]]), .13, steel, { sides: 5 }); }
    prism(b, [Q(l1 - .2, -1.12), Q(l1, -1.12), Q(l1, 1.12), Q(l1 - .2, 1.12)], yT - .62, yT + .02, steel, { bottom: true });
    const fl = [Q(l0, -.92), Q(l1 - .2, -.92), Q(l1 - .2, .92), Q(l0, .92)]; flat(b, fl, yT, '#8fb4bd', { bucket: GLASS }); flat(b, fl, yT - .06, '#7fa3ad', { bucket: GLASS, up: false });
    for (let k = 1; k < 8; k++) { const l = l0 + k * 1.9; prism(b, [Q(l - .05, -.92), Q(l + .05, -.92), Q(l + .05, .92), Q(l - .05, .92)], yT - .3, yT + .015, steel, { bottom: true }); }
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const p = Q(l0 + k * 1.9, s * 1.05), q = Q(min(l1, l0 + (k + 1) * 1.9), s * 1.05); s > 0 ? glassRail(p, q) : glassRail(q, p); }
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
  await site(b, { id: 'sky-danyang-mancheonha', lines: true, name: '단양 만천하스카이워크', en: 'Danyang Mancheonha Skywalk', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', lat: 36.980438, lon: 128.339575, ry: -1.92, town: false, yOff: .8, near: 2600,
    footprint: [...ellipse(0, 0, 13.6, 13.6, 14, 2.05, 7.38), [6, 13], [6, 18.2], [2.8, 36.4], [-1.6, 36.4], [-6.2, 18.2], [-6.2, 13]], coll: [{ pts: ellipse(0, 0, 12.6, 12.6, 14, 2.0, 7.2).flat(), h: 23 }, [-5.2, -1.6, 12.6, 15.4, 3.2]], notes: 'Documented: steel tower 25 m high on Manhakcheonbong at about 320 m above sea level, reached by a spiral ramp, horseshoe shaped deck and three finger walkways 15 m long and 2 m wide of three layer safety glass, https://www.telltrip.com/domestic-travel/danyang-mancheonha-skywalk-namhangang-vista/ , https://www.ktriptips.com/kor/leisure/2519536 and https://m.go.seoul.co.kr/news/2017/06/20/20170620013021 . Position and diameter come from the round outline of 25 m on the map on that summit, 1.4 km north-west of the point used before. The number of turns, the taper, timber boards, columns, colours, the fan of the fingers towards the river in the east-south-east and the entrance canopy are estimates. Modelled by hand, no imagery used.' });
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
  const b = createHeritageBuilder({ seed: 470 }), o = { lat: 36.487985, lon: 127.740933, ry: -1.125, town: false };
  const opt = { C: ['#a39b8b', '#958d7e', '#b0a898', '#8a8375', '#9d9686', '#b5ad9c', '#7f796d'], T: ['#a8a192', '#9b9485', '#b1aa9b'], back: '#5f5a51', h: .5, w: 1.15, batter: .12 };
  const coll = [], fp = [];
  for (const s of [-1, 1]) {
    const S = stations(s < 0 ? [[-52, 1.5], [-38, .2], [-24, -1.8], [-12, -.8], [-3.6, 0]] : [[3.6, 0], [12, .8], [26, 1.7], [38, 4], [52, 8]], 1.7), g = smooth(ground(o, S.map(p => [p.x, p.z])), 8);
    const top = smooth(S.map((p, i) => max(s < 0 ? 8.6 : 8.2, g[i] + 6.2)), 6), W = fortWall(b, o, S, top, 7.4, opt); coll.push(...W.coll); fp.push(...(s < 0 ? W.out : W.out));
    if (s < 0) sites.inner = W.inn; else sites.inner = [...sites.inner, ...W.inn];
  }
  const inner = sites.inner; delete sites.inner;
  // half round bastion on the north side of the gate, as high as the wall
  { const cx = -20, cz = 2.2, r = 6.6, n = 13, A = Array.from({ length: n }, (_, i) => PI - i * PI / (n - 1)), P = A.map(a => [cx + r * cos(a), cz + r * .95 * sin(a)]), g = ground(o, A.map(a => [cx + (r + 1) * cos(a), cz + (r + 1) * sin(a)])), y = 9.9;
    stoneFace(b, P.map((p, i) => ({ p, n: [cos(A[i]), sin(A[i])], y0: g[i], y1: y })), { ...opt, batter: .14 }); flat(b, [...P, [cx + r, cz - 3], [cx - r, cz - 3]], y, opt.T[0]); coll.push({ pts: [...P.filter((_, i) => i % 2 === 0), [cx + r, cz - 3], [cx - r, cz - 3]].flat().map(v => +v.toFixed(2)), h: y }); }
  // the gateway: a paved cutting with the threshold stones whose sockets and wheel ruts survive, a low guard rail post line
  const gg = ground(o, Array.from({ length: 10 }, (_, i) => [0, -5.4 + i * 1.2]));
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const x = -3.4 + k * 1.7, z = -5.4 + i * 1.2, y = (gg[i] + gg[i + 1]) / 2 + .12; box(b, x + .04, x + 1.66, y - 3.4, y + b.rng() * .05, z + .04, z + 1.16, pick(b, opt.T)); }
  for (const s of [-1, 1]) { const y = gg[4] + .1; box(b, s * 2.6 - .55, s * 2.6 + .55, y - 1, y + .42, -.7, .7, '#b7b0a2'); lathe(b, s * 2.6, 0, [[.16, y + .42], [.16, y + .43], [0, y + .43]], '#4b473f', { sides: 8 }); }
  for (let i = 0; i < 26; i++) { const x = (b.rng() - .5) * 60, z = 8 + b.rng() * 6; if (abs(x) < 5) continue; const y = ground(o, [[x, z]])[0], w = .5 + b.rng() * .9; prism(b, ellipse(x, z, w, w * .7, 5, b.rng()).map(p => [p[0] + (b.rng() - .5) * .3, p[1]]), y - 1.2, y + .25 + b.rng() * .5, pick(b, opt.C)); }
  await site(b, { ...o, id: 'fort-boeun-samnyeon', name: '보은 삼년산성', en: 'Boeun Samnyeonsanseong Mountain Fortress', gu: '충북 보은군', enGu: 'Boeun, Chungbuk', footprint: [[-54, 7], [-28, 12], [-12, 12], [0, 6], [28, 8], [54, 15], [54, 0], [24, -7], [0, -8], [-24, -8], [-54, -5]], coll, notes: 'Documented: Silla fortress of 470 to 474, circumference about 1,680 m, walls up to 22 m high and 8 to 10 m wide of flat stones laid in courses, leaning 80 to 87 degrees, about ten half round bastions, gates on four sides with the west gate at the mouth of the valley, https://encykorea.aks.ac.kr/Article/E0026508 and https://dh.aks.ac.kr/~heritage/wiki/index.php/보은_삼년산성 . The map has no outline: the opening stands where the mapped path passes the narrow of the valley, and the two runs of wall (about 50 m each, following the terrain model) show the restored stretch only, not the whole circuit. Exact line, height at each point, the bastion beside the gate, the width of the passage and the threshold stones are estimates. Modelled by hand, no imagery used.' });
};

sites['fort-danyang-ondal'] = async () => {
  const b = createHeritageBuilder({ seed: 590 }), o = { lat: 37.057123, lon: 128.485607, ry: PI / 2, town: false };
  const opt = { C: ['#b3b0a6', '#a5a298', '#c1beb4', '#98958c', '#ada99e', '#bcb8ab', '#8d8b84'], T: ['#b8b4a9', '#aaa79c', '#c0bcb1'], back: '#66635c', h: .34, w: .95, batter: .07 };
  const line = stations([[72, -43], [52, -23], [22, -8], [0, 0], [-20, -2.5], [-38, -12], [-50, -30]].reverse(), 1.6), coll = [];
  const G = smooth(ground(o, line.map(p => [p.x, p.z])), 10), gate = line.findIndex(p => p.x > 24);
  for (const [i0, i1] of [[0, gate - 1], [gate + 1, line.length - 1]]) { const S = line.slice(i0, i1 + 1), g = G.slice(i0, i1 + 1); const W = fortWall(b, o, S, S.map((p, i) => g[i] + 5.1 + .25 * sin((i + i0) * .23)), 3.8, opt); coll.push(...W.coll); }
  // the bastion beside the gate: 5.2 m by 5.3 m, up to 8 m high, a wedge that leans into the wall
  const t = line[gate - 5], N = t.n, T = [N[1], -N[0]], at = (u, v) => [t.x + T[0] * u + N[0] * v, t.z + T[1] * u + N[1] * v], y = G[gate - 5] + 4.9, B = [[2.6, 1.6], [2.0, 5.6], [-2.0, 5.6], [-2.6, 1.6]].map(p => at(...p)), gb = ground(o, B);
  const nb = [T, [(T[0] + N[0]) * .7, (T[1] + N[1]) * .7], [(N[0] - T[0]) * .7, (N[1] - T[1]) * .7], T.map(v => -v)]; stoneFace(b, B.map((p, i) => ({ p, n: nb[i], y0: gb[i], y1: y })), { ...opt, batter: .1 }); flat(b, B, y, opt.T[1]); coll.push({ pts: B.flat().map(v => +v.toFixed(2)), h: +y.toFixed(2) });
  // paving and stone steps through the opening
  const c = line[gate], U = [c.n[1], -c.n[0]]; for (let k = -4; k < 5; k++) { const p = [c.x + c.n[0] * k * .8, c.z + c.n[1] * k * .8], g = ground(o, [p])[0]; prism(b, [[-1.5, -.4], [1.5, -.4], [1.5, .4], [-1.5, .4]].map(([u, v]) => [p[0] + U[0] * u + c.n[0] * v, p[1] + U[1] * u + c.n[1] * v]), g - 3, g + .14, pick(b, opt.T)); }
  const out = line.map(p => [p.x + p.n[0] * 7, p.z + p.n[1] * 7]).filter((_, i) => i % 9 === 0), inn = line.map(p => [p.x - p.n[0] * 3, p.z - p.n[1] * 3]).filter((_, i) => i % 9 === 0);
  await site(b, { ...o, id: 'fort-danyang-ondal', name: '단양 온달산성', en: 'Danyang Ondalsanseong Mountain Fortress', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', footprint: [...out, ...inn.reverse()], coll, near: 2200, notes: 'Documented: half moon shaped ring on a summit at about 427 m, double faced walls of squared slabs laid nearly upright, 6 to 8.5 m high and 3.6 to 4 m thick, north and south gates 3.9 m wide, a bastion of 5.2 by 5.3 m and up to 8 m high next to the gate, https://encykorea.aks.ac.kr/Article/E0013626 . The map has no outline and no source with coordinates was reachable: the summit was identified from the terrain model (the 447 m radar surface crest above the Namhan river, south-west of the drama set). This is one stretch of about 145 m on the east side following the terrain, not the whole circuit of about 680 m; its exact line, the gate position and the stones are estimates. Modelled by hand, no imagery used.' });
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
  domeOn(-8.5, -.5, 7.4, 2.3, 1.1, 2.2);
  box(b, .6, 4.4, 3, 3.3, 1.4, 4, '#8d9294'); for (const x of [.8, 4.2]) box(b, x - .08, x + .08, -6, 3, 3.7, 3.86, '#8d9294'); box(b, 1.3, 3.7, .1, 2.7, 1.42, 1.52, '#4a5a62', GLASS); prism(b, rect(.2, 4.8, 1.4, 4.4), -7, .1, '#b0ab9e');
  letters(b, '소백산천문대', { x: 9.6, y: 3.45, z: 1.45, h: .62, hex: '#3c4650', depth: .08 });
  // weather mast, water tank, low retaining wall towards the slope
  tube(b, [[14, 4.1, -5], [14, 12.5, -5]], .07, '#b9bfc2', { sides: 5 }); for (const y of [9, 10.6, 12.2]) tube(b, [[13.3, y, -5], [14.7, y, -5]], .035, '#b9bfc2', { sides: 4 }); lathe(b, 14.75, -5, dome(.14, .16, 12.2, 2), silver, { sides: 6 });
  lathe(b, 10.5, -5.5, [[1.1, 4.1], [1.1, 5.9], [0, 6.2]], '#cfd3d2', { sides: 14 }); box(b, 1.5, 4, 4.1, 5.3, -7, -5, '#a9aeb0');
  const edge = [[-11, 12], [-2, 11.5], [9, 10.5], [21, 8.5]], ge = ground(o, edge); for (let i = 0; i < 3; i++) { const p = edge[i], q = edge[i + 1], y = max(ge[i], ge[i + 1]) + .7; prism(b, [p, q, [q[0], q[1] + .4], [p[0], p[1] + .4]], -13, min(y, .8), '#9c978a'); }
  await site(b, { ...o, id: 'astro-danyang-sobaeksan', name: '단양 소백산천문대', en: 'Danyang Sobaeksan Observatory', gu: '충북 단양군', enGu: 'Danyang, Chungbuk', yOff: .4, near: 2400,
    footprint: [[-119, 13], [-96, 28], [-70, 26], [-24, 24], [-9, 28], [44, 26], [44, -12], [28, -17], [-14, -19], [-90, -22], [-114, -10]], coll: [[-13.1, -.8, -5.4, 7.1, 8.1], [-3.7, 18.7, -10.4, 1.4, 4.7], { pts: ellipse(cx, cz, 4.6, 4.6, 10).flat().map(v => +v.toFixed(2)), h: 14.6 }], notes: 'Documented: first optical observatory in Korea, a 61 cm telescope since 1978, on the ridge beside Yeonhwabong, https://koreascience.kr/article/JAKO200456605514408.pdf and https://astro.kasi.re.kr/kor/pageView/6467 . Position, heading and plan come from the mapped round outline (radius 4.7 m) and the 396 m2 house beside it, about 270 m west of the point used before. The map also draws the whole compound as one 4,743 m2 building, which the outline hides. The likeness of the tower to Cheomseongdae is generally known; its height, courses, window, collar and dome size, the second dome, the storeys, colours, roof plant, sign and retaining wall are estimates. Modelled by hand, no imagery used.' });
};

// ---- Jecheon station: the 2020 station on its mapped outline, front to the square and Uirim-daero in the north ---------
sites['station-city-jecheon'] = async () => {
  const b = createHeritageBuilder({ seed: 2020, emissive: [.72, .62, .42], waterOpts: { rough: .12, metal: .35 } });
  const stone = '#c9c5bb', panel = '#dfe0dd', dark = '#5a6064', glass = '#4d6876', fr = '#c8cccd', wood = '#9b7552';
  const M = rect(-30.2, 31, -7.2, 21.6);
  prism(b, M, -4, .3, '#9d9a92', { roofHex: '#b3b0a7' }); prism(b, rect(-29.6, 30.4, -6.8, 19.2), .3, 13.6, panel, { roofHex: '#8b908f' });
  // glazed hall between two stone wings
  const f = wallFrame([20, 19.2], [-14, 19.2]); pane(b, f, 0, 34, .3, 12.6, .03, glass, GLASS);
  windows(b, [20, 19.25], [-14, 19.25], { y0: .3, floors: 3, fh: 4.1, bay: 2.4, margin: 0, style: 'curtain', glass, frame: fr, fin: .16, finDepth: .5, lit: .7 });
  for (const [x0, x1] of [[-29.8, -14], [20, 30.6]]) { prism(b, rect(x0, x1, 17, 19.9), -4, 13.6, stone, { top: true }); windows(b, [x1, 19.9], [x0, 19.9], { y0: .6, floors: 3, fh: 4.2, bay: 3, gap: 1.5, sill: 1, head: .9, glass, frame: '#a6a298', lit: .45 }); for (let y = 1.6; y < 13.4; y += 1.4) rib(b, wallFrame([x1, 19.9], [x0, 19.9]), 0, x1 - x0, y, y + .035, 0, .02, '#a9a59b', { ends: false, under: false }); }
  // broad roof plate that folds down over the west wing and floats out in front
  const roof = [[-31.6, 9.4], [-31.6, 14.2], [-22, 16.9], [32.2, 15.1], [32.2, 14.1], [-21.8, 15.7], [-30.4, 13.2], [-30.4, 9.4]];
  for (const [z, s] of [[23.4, 1], [-8, -1]]) for (const [i, j, k, l] of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) { const q = [i, j, k, l].map(m => [...roof[m], z]); b.pushQuad(WALL, ...(s > 0 ? q.reverse() : q), '#e9eae7'); }
  roof.forEach((p, i) => { const q = roof[(i + 1) % 8]; b.pushQuad(WALL, [p[0], p[1], 23.4], [q[0], q[1], 23.4], [q[0], q[1], -8], [p[0], p[1], -8], i === 1 || i === 2 ? '#a4aaab' : i > 3 && i < 6 ? wood : '#e9eae7'); });
  prism(b, rect(-29.6, 30.4, -6.8, 19.2), 13.6, (x, z) => (x < -20 ? 13.35 : 14.1), panel, { top: false });
  letters(b, '제천역', { x: 3, y: 16.3, z: 21.8, h: 2.3, bucket: LIT, hex: '#f1f2ef', depth: .3 }); for (const x of [-.5, 3, 6.5]) box(b, x - .06, x + .06, 15.2, 16.4, 21.6, 21.75, dark);
  letters(b, 'JECHEON STATION', { x: 3, y: 5.05, z: 25.35, h: .55, hex: '#3f474c', depth: .06 });
  // entrance canopy, doors, steps and a ramp
  box(b, -9, 15, 4.75, 5.05, 19.2, 25.4, '#e4e5e2'); box(b, -9, 15, 5.05, 5.75, 25.05, 25.35, '#d3d6d5'); box(b, -8.6, 14.6, 4.68, 4.75, 19.6, 25, wood); for (const x of [-8, -.3, 7.3, 14]) lathe(b, x, 24.4, [[.24, -3], [.24, 4.7]], '#cfd2d1', { sides: 12 });
  prism(b, rect(-10, 16, 21.6, 25.8), -4, .3, '#a8a59c', { roofHex: '#bab7ae' }); stairs(b, -10, 16, 25.8, -.25, .3, '#b3b0a7', { n: 4 });
  for (let i = 0; i < 4; i++) { const x = -6 + i * 6; box(b, x - 1.5, x + 1.5, .3, 3, 19.75, 19.95, '#2d3a42', GLASS); box(b, x - 1.6, x + 1.6, 3, 3.2, 19.7, 20, fr); box(b, x - .04, x + .04, .3, 3, 19.95, 20, fr); }
  lathe(b, 25.4, 20.1, [[0, 0]], fr); // clock on the east wing
  { const F = wallFrame([26.6, 19.98], [24.2, 19.98]), c = Array.from({ length: 20 }, (_, i) => [1.2 + cos(i * PI / 10), sin(i * PI / 10)]); c.forEach((p, i) => { const q = c[(i + 1) % 20]; b.pushTri(LIT, F.at(1.2, 11.6, .06), F.at(q[0], 11.6 + q[1], .06), F.at(p[0], 11.6 + p[1], .06), '#eceeea'); }); pane(b, F, 1.16, 1.24, 11.6, 12.35, .09, '#2a2f33'); pane(b, F, .7, 1.2, 11.56, 11.64, .09, '#2a2f33'); }
  // sides, and the back towards the tracks: ribbon windows and the raised passage to the platforms, clear of the rails below
  for (const [p, q] of [[[30.4, -6.8], [30.4, 17]], [[-29.6, 17], [-29.6, -6.8]]]) windows(b, p, q, { y0: .6, floors: 3, fh: 4.2, bay: 3.2, style: 'ribbon', sill: 1.1, head: 1, glass, frame: fr, lit: .4 });
  windows(b, [-29.6, -6.8], [2, -6.8], { y0: .6, floors: 3, fh: 4.2, bay: 3.2, style: 'ribbon', sill: 1.1, head: 1, glass, frame: fr, lit: .4 });
  prism(b, rect(3, 29.5, -11.3, -6.8), -4, 12.2, panel, { roofHex: '#8b908f' }); windows(b, [3, -11.3], [29.5, -11.3], { y0: .6, floors: 1, fh: 4, bay: 3, style: 'ribbon', glass, frame: fr, lit: .4 });
  prism(b, rect(9, 24, -16.4, -11.3), 7.4, 12.2, panel, { bottom: true, roofHex: '#8b908f' }); windowsAll(b, rect(9, 24, -16.4, -11.35), { y0: 7.6, floors: 1, fh: 4.3, bay: 2.5, style: 'ribbon', sill: .9, head: .9, glass, frame: fr, lit: .6, minEdge: 3 });
  // forecourt: flagpoles, bollards
  for (let i = 0; i < 3; i++) flagpole(b, 20.5 + i * 2.2, 27.5, 10, ['#f4f4f2', '#dfe8f4', '#cfe5d4'][i]); for (const x of [20.5, 22.7, 24.9]) box(b, x - .4, x + .4, -3, .3, 27.1, 27.9, '#a8a59c');
  for (let i = 0; i < 12; i++) if (abs(i - 5.5) > .6) lathe(b, -13 + i * 2.6, 29.6, [[.14, -3], [.14, .8], [0, .84]], '#7d8285', { sides: 8 });
  await site(b, { id: 'station-city-jecheon', name: '제천역 역사', en: 'Jecheon Train Station', gu: '충북 제천시', enGu: 'Jecheon, Chungbuk', lat: 37.127871, lon: 128.205532, ry: 2.7342, night: 1.25,
    footprint: [[-31.7, -8], [-.8, -8], [-.8, -17.2], [31.6, -17], [32.2, 24.4], [16, 28], [-10, 28], [-31.7, 24.4]], coll: [[-29.8, 30.6, -6.8, 19.9, 16.4], [3, 29.5, -11.3, -6.8, 12.2]], notes: 'Documented: the station moved into this new building in May 2020 and stands at 1 Uirim-daero, https://en.wikipedia.org/wiki/Jecheon_station . Position, heading and plan come from the mapped outline of 2,204 m2 between the end of Uirim-daero and the first track (a neighbouring 2,633 m2 outline 150 m to the north-east stands across the line of the station and is taken to be another building). No description of the facade could be reached: three storeys, height, the folded roof, the glazed hall, materials, canopy, clock and forecourt are estimates. No operator logo. Modelled by hand, no imagery used.' });
};

// ---- Chungju dam, water culture hall: two storeys on the mapped outline above the dam road ------------------------------
sites['dam-chungju'] = async () => {
  const b = createHeritageBuilder({ seed: 1985, emissive: [.72, .62, .42], waterOpts: { rough: .12, metal: .35 } });
  const wall = '#d6d3ca', st = '#aca79b', roof = '#8d9291', glass = '#4c6c78', fr = '#c5cac9', blue = '#6f8f9d', y1 = 9;
  const back = [[-21.7, -25.3], [16, -25.3], [16, -6.4], [-.6, -6.4], [-.6, -9.7], [-21.7, -9.7]], mid = rect(-.5, 18.4, -9.7, 5.8), front = [[-13.9, 5.8], [18.4, 5.8], [18.4, 20.2], [4.2, 20.2], [4.2, 13.1], [-13.8, 18.7]];
  prism(b, back, -7, y1, wall, { roofHex: roof }); parapet(b, back, y1, .9, wall, { copeHex: fr });
  windowsAll(b, back, { y0: .5, floors: 2, fh: 4.2, bay: 3, style: 'ribbon', sill: 1.1, head: 1, glass, frame: fr, lit: .4, minEdge: 9 });
  prism(b, rect(-22, 16.3, -25.6, -6.1).map(([x, z]) => [x < 0 ? -21.85 : 16.15, z < -10 ? -25.45 : -9.75]), -7, .5, st, { top: false });
  // glazed hall in the middle rises over the rest, with a curved roof like a wave
  prism(b, mid, -7, y1 + .2, wall, { roofHex: roof });
  const wy = u => 11.2 + 2.1 * sin(u * PI * 1.15 + .2), X = u => lerp(-3, 20.2, u), hall = rect(.6, 17.4, -8, 5.4);
  prism(b, hall, y1, (x) => wy((x + 3) / 23.2) - .3, glass, { bucket: GLASS, top: false }); for (const [z, s] of [[5.42, 1], [-8.02, -1]]) for (let i = 0; i < 16; i++) { const a = .6 + i * 1.05, c = a + 1.05, h = x => wy((x + 3) / 23.2) - .3; const q = [[a, y1, z], [c, y1, z], [c, h(c), z], [a, h(a), z]]; b.pushQuad(GLASS, ...(s > 0 ? q : q.reverse()), glass); box(b, a - .05, a + .05, y1, h(a), z - .06, z + .06, fr); }
  sheet(b, (u, v) => [X(u), wy(u), lerp(8.4, -11, v)], 18, 2, '#dcdfdd', { thick: .35, underHex: '#c3c8c7' });
  // front wing on stone, second floor deck over the road and the dam
  prism(b, front, -7, 4.6, st, { roofHex: '#a49c8c' }); const up = [[4.2, 5.8], [18.4, 5.8], [18.4, 20.2], [4.2, 20.2]]; prism(b, up, 4.6, y1, wall, { roofHex: roof }); parapet(b, up, y1, .9, wall, { copeHex: fr });
  windows(b, [18.4, 20.2], [4.2, 20.2], { y0: .4, floors: 2, fh: 4.3, bay: 2.3, margin: .7, style: 'curtain', glass, frame: fr, lit: .6 }); windows(b, [18.4, -9.7], [18.4, 20.2], { y0: .5, floors: 2, fh: 4.2, bay: 3, style: 'ribbon', sill: 1.1, head: 1, glass, frame: fr, lit: .4 }); windows(b, [4.2, 20.2], [4.2, 13.1], { y0: 4.7, floors: 1, fh: 4.1, bay: 2.3, style: 'curtain', glass, frame: fr, lit: .5 });
  windows(b, [4.2, 13.1], [-13.8, 18.7], { y0: .1, floors: 1, fh: 4.3, bay: 2.6, margin: .8, style: 'curtain', glass, frame: fr, lit: .6 });
  const deck = [[-14.6, 5.8], [4.2, 5.8], [4.2, 14.4], [-14.5, 20.2]]; prism(b, deck, 4.6, 4.9, '#cfd0ca', { bottom: true, roofHex: '#a08d73' });
  for (const [p, q] of [[deck[3], deck[2]], [deck[0], deck[3]]]) { const e = wallFrame(q, p), g = wallFrame(p, q); pane(b, e, 0, e.L, 5, 5.95, .01, '#9dbcc4', GLASS); pane(b, g, 0, g.L, 5, 5.95, .01, '#9dbcc4', GLASS); rib(b, e, 0, e.L, 5.95, 6.03, -.05, .05, fr); for (let u = .1; u < e.L; u += 2) rib(b, e, u - .04, u + .04, 4.9, 5.95, -.05, .05, fr, { under: false }); }
  for (const x of [-10, -6]) { box(b, x - .9, x + .9, 5.3, 5.38, 9.4, 10.2, '#8a6f52'); } for (const x of [-12, -8, -4]) { tube(b, [[x, 4.9, 12.6], [x, 6.1, 12.6]], .05, '#7d8386', { sides: 5 }); tube(b, [[x, 6.15, 12.35], [x, 6.3, 12.95]], .1, '#6d7376', { sides: 6 }); }
  // entrance under the deck, a blue band for the lake, name on the front wing
  { const f = wallFrame([-.2, 14.4], [-7.4, 16.6]); rib(b, f, 0, f.L, 3.1, 3.4, 0, 2.6, '#e2e4e1'); pane(b, f, 1.4, 6, .1, 2.9, .3, '#26343c', GLASS); for (const u of [1.4, 2.93, 4.46, 6]) rib(b, f, u - .05, u + .05, .1, 2.95, .3, .36, fr); }
  prism(b, [[-13.8, 18.7], [4.2, 13.1], [4.2, 20.2], [3, 24], [-14, 24]], -7, .08, '#aeaba1'); stairs(b, -12, 2, 24, -2.6, .08, '#b4b1a7');
  rib(b, wallFrame([18.4, 20.2], [4.2, 20.2]), .1, 14.1, 8.95, 9.75, 0, .12, blue); letters(b, '충주댐 물문화관', { x: 11.3, y: 10.15, z: 20.0, h: 1.15, hex: '#3d6d86', bucket: LIT, depth: .18 }); for (const x of [6.5, 9.7, 12.9, 16.1]) box(b, x - .05, x + .05, 9.8, 10.3, 19.85, 20, '#8d9291');
  for (const [x, z] of [[-15, -18], [-8, -20], [6, -18]]) { box(b, x - 1.4, x + 1.4, y1, y1 + 1.3, z - 1, z + 1, '#a9aeae'); }
  for (let i = 0; i < 3; i++) flagpole(b, 21 + i * 2, 22, 9, ['#f4f4f2', '#dfe8f4', '#cfe5e4'][i]);
  await site(b, { id: 'dam-chungju', name: '충주댐 물문화관', en: 'Chungju Dam Water Culture Hall', gu: '충북 충주시', enGu: 'Chungju, Chungbuk', lat: 37.004452, lon: 127.997273, ry: -.8758, town: false, yOff: .6, night: 1.25,
    footprint: [[-22.5, -25.35], [19, -25.35], [21, -11], [21, 21], [3.5, 25], [-14.8, 25], [-15, 5], [-3.4, 5], [-3.4, -9], [-22.5, -9]], coll: [{ pts: back.flat(), h: 9.9 }, [-.5, 18.4, -9.7, 5.8, 13], { pts: front.flat(), h: 4.9 }, [4.2, 18.4, 5.8, 20.2, 9.9]], notes: 'Documented: water culture hall of Chungju dam at 745 Jideung-ro, two storeys above ground with exhibitions, a second floor gallery and an outdoor observation deck on it, https://www.ktriptips.com/kor/tourspot/2465869 . Position, heading and plan come from the mapped outline of 1,216 m2 at the published address, about 500 m east-south-east of the point used before. Heights, the curved roof over the middle hall, facade bays, colours, entrance, steps and lettering are estimates. No operator logo. Modelled by hand, no imagery used.' });
};

// ---- Cheongpung lake cable car: Multae-ri station, built into the slope, cabins leaving over the lake side ------------
sites['cablecar-jecheon-cheongpung'] = async () => {
  const b = createHeritageBuilder({ seed: 2019, emissive: [.72, .64, .45], waterOpts: { rough: .1, metal: .35 } });
  const wall = '#dcdcd7', st = '#8f8a80', glass = '#47646f', fr = '#cdd1d1', wood = '#a27c56', roofC = '#e3e5e3', dark = '#4d5458';
  const x0 = -30.2, x1 = 30.2, z0 = -20, z1 = 20, lo = -11.6;
  // lower levels open to the lake side, stone base; the entrance floor is y 0 on the uphill side
  prism(b, rect(x0, x1, z0, z1), -20, 0, st, { roofHex: '#a9a69d' }); prism(b, rect(x0 + 1.2, x1 - 1.2, z0 + 6.5, z1 - 1.5), 0, 5.2, wall, { top: false });
  windows(b, [x0, z0], [x1, z0], { y0: lo + .4, floors: 2, fh: 5.4, bay: 3.4, style: 'curtain', glass, frame: fr, lit: .45, margin: 1.4 }); windows(b, [x1, z0], [x1, 6], { y0: lo + 5.8, floors: 1, fh: 5.4, bay: 3.4, style: 'ribbon', glass, frame: fr, lit: .4 }); windows(b, [x0, 0], [x0, z0], { y0: lo + 5.8, floors: 1, fh: 5.4, bay: 3.4, style: 'ribbon', glass, frame: fr, lit: .4 });
  // glazed ticket hall and cafe to the front, machine hall behind
  const F = z1 - 1.5; windows(b, [x1 - 1.2, F], [x0 + 1.2, F], { y0: .1, floors: 1, fh: 5.4, bay: 2.7, margin: .4, style: 'curtain', glass, frame: fr, fin: .14, lit: .75 });
  for (const s of [-1, 1]) { const x = s * (x1 - 1.2); windows(b, ...(s > 0 ? [[x, -13], [x, F]] : [[x, F], [x, -13]]), { y0: .1, floors: 1, fh: 5.4, bay: 3, margin: .4, style: 'curtain', glass, frame: fr, lit: .55 }); }
  // one long wing shaped roof, high towards the lake where the cabins leave
  const ry = (u, v) => 6 + 5.2 * v ** 1.5 + 1.5 * sin(u * PI) - .5 * (1 - v) ** 3;
  sheet(b, (u, v) => [lerp(33, -33, u), ry(u, v), lerp(23.6, -23, v)], 22, 14, (u, v) => (abs(u * 22 % 2 - 1) < .05 ? '#d2d6d5' : roofC), { thick: .55, underHex: wood });
  const top = (x, z) => ry((x + 33) / 66, (23.6 - z) / 46.6) - .5;
  for (const [p, q] of [[[x1 - 1.2, F], [x0 + 1.2, F]], [[x0 + 1.2, F], [x0 + 1.2, -13.5]], [[x1 - 1.2, -13.5], [x1 - 1.2, F]]]) { const f = wallFrame(p, q), n = round(f.L / 3); for (let i = 0; i < n; i++) { const a = f.at(f.L * i / n, 5.2, -.02), c = f.at(f.L * (i + 1) / n, 5.2, -.02); b.pushQuad(GLASS, c, a, [a[0], top(a[0], a[2]), a[2]], [c[0], top(c[0], c[2]), c[2]], glass); } }
  // boarding hall behind: open mouth to the lake, two rope lines, bull wheel, hanging cabins
  prism(b, rect(-9, 9, z0 + .3, z0 + 6.6), 0, .5, '#b5b3aa'); for (const x of [x0 + 1.4, -10.5, 10.5, x1 - 1.4]) for (const z of [-19, -13.6]) { const h = top(x, z) + .1; box(b, x - .3, x + .3, 0, h, z - .3, z + .3, '#c9cccb'); }
  for (const [a, c] of [[x0 + 1.4, -10.5], [10.5, x1 - 1.4]]) { const f = wallFrame([a, -13.5], [c, -13.5]); prism(b, rect(a, c, -13.6, -13.3), 0, 8.6, wall, { top: false }); windows(b, [a, -13.6], [c, -13.6], { y0: 0, floors: 2, fh: 4.2, bay: 3, style: 'ribbon', glass, frame: fr, lit: .5 }); }
  prism(b, rect(-10.5, 10.5, -8.2, -8), 0, 9.2, '#59605f', { top: false });
  lathe(b, 0, -11, [[0, 5.9], [3.3, 5.9], [3.3, 6.1], [3.05, 6.2], [3.3, 6.3], [3.3, 6.5], [0, 6.5]], '#d0a53c', { sides: 28 }); lathe(b, 0, -11, [[.5, 6.5], [.5, 9.6]], dark, { sides: 10 });
  for (const s of [-1, 1]) { box(b, s * 3.3 - .16, s * 3.3 + .16, 6.7, 7.1, -22, -10, dark); tube(b, [[s * 3.3, 6.25, -11], [s * 3.3, 6.25, -23], [s * 3.3, 6.9, -33]], .045, '#3a3f42', { sides: 4 }); tube(b, [[s * 3.3, .5, -16], [s * 3.3, 5, -16]].map(([x, y, z]) => [x - s * 2.2, y, z]), .12, dark, { sides: 6 }); }
  const cabin = (x, z, y, c) => { const P = rect(x - .95, x + .95, z - 1.05, z + 1.05); prism(b, inset(P, -.12), y, y + .75, c, { bottom: true }); prism(b, P, y + .75, y + 1.95, '#41565f', { bucket: GLASS, top: false }); for (const [u, v] of P) box(b, u - .05, u + .05, y + .7, y + 2, v - .05, v + .05, '#e8e9e6'); prism(b, inset(P, -.08), y + 1.95, y + 2.2, '#e8e9e6'); tube(b, [[x, y + 2.2, z], [x + .45, y + 3.1, z], [x, 6.25, z]], .06, dark, { sides: 5 }); };
  cabin(-3.3, -13, .8, '#d8dad6'); cabin(3.3, -16, .8, '#b5473c'); cabin(3.3, -20.4, .85, '#d8dad6'); cabin(-3.3, -19.2, .85, '#3f7f9a');
  // terrace over the lake side with a glass rail
  for (const [p, q] of [[[-10.5, z0 + .15], [x0 + .15, z0 + .15]], [[x1 - .15, z0 + .15], [10.5, z0 + .15]]]) { const e = wallFrame(q, p), g = wallFrame(p, q); for (const w of [e, g]) pane(b, w, 0, w.L, .1, 1.1, .01, '#9dbcc4', GLASS); rib(b, e, 0, e.L, 1.1, 1.18, -.05, .05, fr); }
  // front: canopy, doors, plaza, name on the roof edge
  box(b, -8, 8, 3.7, 4, F, F + 4.6, '#e4e6e4'); for (const x of [-7.4, 7.4]) box(b, x - .14, x + .14, 0, 3.7, F + 4, F + 4.28, fr); for (const x of [-4, 0, 4]) { box(b, x - 1.5, x + 1.5, .1, 3, F + .15, F + .32, '#26343c', GLASS); box(b, x - .04, x + .04, .1, 3, F + .32, F + .37, fr); box(b, x - 1.6, x + 1.6, 3, 3.16, F + .1, F + .4, fr); }
  prism(b, rect(-31, 31, z1, 27), -20, .06, '#b1aea4'); letters(b, '청풍호반 케이블카', { y: 4.15, z: F + 4.5, h: 1.25, bucket: LIT, hex: '#f3f4f1', depth: .2 });
  for (let i = 0; i < 9; i++) lathe(b, -12 + i * 3, 26, [[.14, 0], [.14, .85], [0, .9]], '#7d8285', { sides: 8 }); for (const x of [-24, 24]) { box(b, x - 3, x + 3, .06, .55, 23.4, 25, '#a39f95'); for (let k = -2; k <= 2; k++) lathe(b, x + k * 1.15, 24.2, dome(.7, .75, .5, 3), k % 2 ? '#5d7a45' : '#6b8850', { sides: 7 }); }
  await site(b, { id: 'cablecar-jecheon-cheongpung', name: '제천 청풍호반 케이블카', en: 'Jecheon Cheongpung Lake Cablecar', gu: '충북 제천시', enGu: 'Jecheon, Chungbuk', lat: 37.001219, lon: 128.166568, ry: 1.4726, town: false, yOff: 7.4, h: 20, near: 2200,
    footprint: rect(-33, 33, -23, 27.4), coll: [[x0, x1, z0, z1, 0], [x0 + 1.2, x1 - 1.2, -13.6, F, 9]], notes: 'Documented: lower station Multae-ri at 166 Munhwajae-gil, open since 29 March 2019, 2.3 km line to the top of Bibongsan, cafe in the station, https://www.ktriptips.com/kor/tourspot/2606296 . Position, heading and size come from the mapped outline of 61 by 40.5 m at the published address, about 1.8 km west of the point used before. The entrance on the uphill road side and the cable mouth towards Bibongsan follow from the terrain and the direction of the summit. Heights, the wing shaped roof, facades, colours, bull wheel, cabins and plaza are estimates; only short stubs of the ropes are shown. Modelled by hand, no imagery used.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
