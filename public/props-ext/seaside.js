// Haeundae and Gwangalli beach fronts, Busan: the promenade right behind the sand.
//   A paved walk with a band pattern and a low step down to the sand, palms along it, black pines in groups, lifeguard towers and racks of paddle
//   boards on the sand. Rails, benches and lamps are public/props/promenades.js, the name letters and huts the two landmark models.
//   Line: public/props/promenades.json (land edge of the sand, ESA WorldCover 2021, CC BY 4.0). Estimates: width and pattern of the paving,
//   every tree, tower and rack. Heights always come from the live ground.
import { pine, rnd, walk } from './site-kit.js';

const HAE = [[192036, 267400], [192044, 267383], [192062, 267349], [192088, 267326], [192113, 267305], [192142, 267288], [192172, 267271], [192200, 267256], [192228, 267240], [192256, 267225], [192284, 267210], [192311, 267195], [192339, 267181], [192369, 267167], [192399, 267156], [192429, 267147], [192461, 267140], [192493, 267132], [192522, 267125], [192552, 267118], [192583, 267111], [192613, 267103], [192641, 267090], [192670, 267080], [192702, 267076], [192735, 267074], [192765, 267067], [192795, 267059], [192823, 267054], [192854, 267047], [192885, 267040], [192916, 267035], [192948, 267035], [192979, 267035], [193010, 267035], [193040, 267035], [193072, 267035], [193104, 267035], [193139, 267035], [193174, 267034], [193208, 267035], [193244, 267037], [193278, 267045], [193312, 267057], [193345, 267066], [193371, 267072], [193380, 267075]];
const GWANG = [[188514, 268359], [188516, 268318], [188531, 268282], [188552, 268249], [188570, 268218], [188586, 268185], [188605, 268156], [188622, 268128], [188635, 268102], [188652, 268075], [188672, 268050], [188688, 268024], [188703, 267996], [188713, 267963], [188726, 267934], [188742, 267908], [188765, 267888], [188783, 267862], [188803, 267836], [188821, 267806], [188839, 267775], [188861, 267744], [188891, 267717], [188920, 267692], [188944, 267674], [188969, 267658], [188996, 267636], [189022, 267612], [189055, 267596], [189090, 267583], [189120, 267568], [189146, 267556], [189175, 267540], [189211, 267526], [189225, 267520]];

// fan palm with a skirt of old leaves under the crown
export function palm(K, h, seed) {
  const a = rnd(seed, 1) * 6.283, l = .25 + rnd(seed, 2) * .5, at = t => [Math.cos(a) * l * t * t, h * t, Math.sin(a) * l * t * t], [x, y, z] = at(1);
  K.tube([at(-.03), at(.1), at(.5), at(1)], t => .19 - t * .07, 0x8b7a66, { n: 6 }); K.lathe(x, z, [[.16, y - 1.1], [.42, y - .45], [.2, y]], 0x9a8560, { n: 6 });
  for (let i = 0; i < 16; i++) {
    const b = i * 2.4 + a, up = i < 5 ? .95 : i < 11 ? .4 : -.2, r = 1.55 + .35 * rnd(seed, i), c = Math.cos(b), s = Math.sin(b), w = .42, m = [x + c * r * .55, y + up * .75 + .1, z + s * r * .55], e = [x + c * r, y + up * .55 - .35, z + s * r], g = [0x55733a, 0x64823f, 0x4a6634][i % 3];
    K.tri([x, y - .05, z], [m[0] - s * w, m[1] - .1, m[2] + c * w], m, g); K.tri([x, y - .05, z], m, [m[0] + s * w, m[1] - .1, m[2] - c * w], g);
    K.tri(m, [m[0] - s * w, m[1] - .1, m[2] + c * w], e, g); K.tri(m, e, [m[0] + s * w, m[1] - .1, m[2] - c * w], g);
  }
}
function tower(K, col) {
  for (const x of [-.8, .8]) for (const z of [-.8, .8]) K.box(x, -.4, z, .12, 2.8, .12, 0xe9e6dc, { skip: 'bt' });
  K.box(0, 2.3, 0, 2.1, .12, 2.1, 0xc9b28c, { skip: '' }); K.box(0, 2.42, -.95, 2.1, 1.0, .06, col); for (const s of [-1, 1]) K.box(s * 1.0, 2.42, 0, .06, .8, 2.0, col);
  for (const x of [-.95, .95]) for (const z of [-.95, .95]) K.box(x, 2.4, z, .07, 1.9, .07, 0xe9e6dc, { skip: 'bt' }); K.box(0, 4.3, 0, 2.7, .55, 2.7, col, { top: .15, skip: '' });
  for (let i = 0; i < 6; i++) K.box(0, .1 + i * .38, 1.65 - i * .13, .8, .05, .1, 0xe9e6dc, { skip: '' }); K.block(0, 0, 1.8, 1.8, 4.5);
}
function boards(K, seed) {
  for (const x of [-1.6, 1.6]) K.box(x, 0, 0, .1, 1.3, .1, 0x8a6a48); K.box(0, 1.2, 0, 3.6, .08, .08, 0x8a6a48, { skip: '' });
  for (let i = 0; i < 7; i++) { const x = -1.45 + i * .48, c = [0x3aa0b8, 0xf0ede2, 0xe58a3c, 0xe0c34a, 0xd55a5a][(i + seed) % 5], o = [[0, 0], [.27, .5], [.31, 1.5], [.2, 2.6], [0, 3.05]]; for (let k = 0; k < 4; k++) { const [a, y] = o[k], [b, v] = o[k + 1], z = q => .75 - q * .32; K.quad([x - a, y, z(y)], [x + a, y, z(y)], [x + b, v, z(v)], [x - b, v, z(v)], k === 1 ? 0xf3efe4 : c); } }
}
function front(name, line, x, z, o) {
  return {
    id: name, x, z, show: 780, near: 780, probes: walk(line, 180).map(p => [p[0], p[1]]),
    sign: ({ streamer }) => streamer.collider?.byChunk?.size ? 1 : 0,
    *build(K, { ground, streamer }) {
      const H = [], inside = (P, a, b) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > b) !== (P[j + 1] > b) && a < (P[j] - P[i]) * (b - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
      for (const l of streamer.collider?.byChunk?.values?.() || []) for (const b of l) if (b.pts?.length > 5 && line.some(([a, c]) => Math.hypot(a - b.pts[0], c - b.pts[1]) < 60)) H.push(b.pts);
      yield; const free = (a, b, r = 1.2) => !H.some(P => Math.abs(P[0] - a) < 90 && Math.abs(P[1] - b) < 90 && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([u, v]) => inside(P, a + u, b + v)));
      const R = walk(line, 4), n = R.length, N = R.map((r, i) => { const a = R[Math.max(0, i - 2)], b = R[Math.min(n - 1, i + 2)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1; return [-v / l, u / l]; });
      const P = (i, d) => [R[i][0] + N[i][0] * d, R[i][1] + N[i][1] * d], Q = (i, d, h = .06) => { const p = P(i, d); return [p[0], ground(p[0], p[1]) + h, p[1]]; };
      // paving: a dark kerb, two light fields with a cross band every 12 m, a step towards the sand
      for (let i = 1; i < n; i++) {
        if (!free(...P(i, -1.5), 2) || !free(...P(i - 1, -1.5), 2)) continue;
        if (i % 60 === 0) yield;
        const band = i % 3 === 0, w = o.pave;
        for (const [a, b, c] of [[-4.2, -3.8, w[2]], [-3.8, -1, band ? w[1] : w[0]], [-1, 1.9, band ? w[1] : w[0]], [1.9, 2.4, w[2]]]) K.quad(Q(i - 1, a), Q(i - 1, b), Q(i, b), Q(i, a), c);
        K.quad(Q(i - 1, 2.4), Q(i - 1, 2.44, -.45), Q(i, 2.44, -.45), Q(i, 2.4), w[2]);
      }
      yield; let k = 0; const put = (i, d, f, yaw = 0, r = 1.2) => { const p = P(i, d); if (free(p[0], p[1], r) && ground(p[0], p[1]) > .9) { K.at(p[0], ground(p[0], p[1]) - .05, p[1], yaw, f); return true; } };
      for (let i = 4; i < n; i += o.palm) put(i, -4.9, () => { palm(K, 6.2 + rnd(i, 3) * 2.6, ++k); K.box(0, -.1, 0, 1.3, .22, 1.3, 0x8d877c); K.block(0, 0, .5, .5, 6); });
      yield; for (const [a, b, m] of o.pines) for (let i = Math.round(a / 4); i < b / 4 && i < n; i += m) put(i, -9 - rnd(i, 4) * 9, () => pine(K, 7 + rnd(i, 5) * 3.5, ++k + 20));
      for (const s of o.towers) { const i = Math.min(n - 1, Math.round(s / 4)); put(i, 17, () => tower(K, o.col), Math.atan2(N[i][0], N[i][1])); }
      for (const s of o.boards) { const i = Math.min(n - 1, Math.round(s / 4)); put(i, 7, () => boards(K, s), Math.atan2(N[i][0], N[i][1])); }
    },
  };
}
export const haeundae = front('haeundae', HAE, 192740, 267090, { pave: [0xbdb3a1, 0x9d8f7c, 0x7d766b], palm: 9, pines: [[20, 330, 5], [1010, 1130, 6]], towers: [250, 560, 860, 1160], boards: [], col: 0xe3b23a });
export const gwangalli = front('gwangalli', GWANG, 188790, 267870, { pave: [0xc0b8aa, 0xa5a59e, 0x77756f], palm: 7, pines: [[640, 720, 7]], towers: [220, 520, 800], boards: [120, 134, 150, 640], col: 0xd9574a });
