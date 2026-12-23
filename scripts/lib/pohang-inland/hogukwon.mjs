// Yeongcheon National Cemetery, memorial tower and gate, 1720 Hoguk-ro, Gogyeong-myeon.
// Published: tower 26 m tall, angel reliefs on the front, soldier reliefs on the sides, a gate as the
// entrance to the tower (https://mpva.go.kr/ycnc/contents.do?key=470). National road 28 runs past the site (namu.wiki page).
// Place: read from the map tiles (OpenStreetMap footprints and land cover). The cleared bowl of
// terraces, car parks and halls beside national road 28 near the east edge of Gogyeong-myeon has a
// level paved shelf with one 11.5 m x 18.5 m footprint against the hill, taken as the tower base.
// Estimated: that reading, tower outline, relief figures, gate form and position, paving, lamps.
// Local frame: z toward the gate and car parks (west), x to the south.
import { GLOW, createLeveled, place, at, tube, addBox, surface, quadUp, lathe, lerp, TAU, ringLatLon, addPolyFrustum } from './shared.mjs';
import { giwaRoof, body, steps, outEdges, terrace } from './hanok.mjs';

const G = 0xcbc7bd, G1 = 0xb7b2a7, G2 = 0x9f9a90, G3 = 0x837f77, REL = 0xa49d91, DARK = 0x55534f, RED = 0x84402f, GREEN = 0x55705f, STEEL = 0x8f979a;
export const FRAME = { ry: Math.atan2(-.9975, .0705) };
const TZ = -28, GZ = 33, Y0 = .7, P = 2.5; // court level and tower base level

const loft = (b, rows, hex, n = 8) => surface(b, (u, v) => { const t = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(t)), f = t - i, r = rows[i].map((a, k) => lerp(a, rows[i + 1][k], f)), a = -u * TAU; return [r[3] + Math.cos(a) * r[1], r[0], r[4] + Math.sin(a) * r[2]]; }, n, rows.length - 1, hex);

/** Relief figure 1.8 units tall, facing +z. pose: angel or soldier. */
function figure(L, f, k, pose, i = 0) {
  const { b, d } = L;
  place(L, f, () => {
    const S = r => [r[0] * k, r[1] * k, r[2] * k, (r[3] || 0) * k, (r[4] || 0) * k], Q = (x, y, z) => [x * k, y * k, z * k];
    if (pose === 'angel') {
      loft(b, [[0, .2, .14], [.5, .17, .12], [.95, .12, .1], [1.2, .17, .11], [1.42, .15, .09], [1.5, .05, .05]].map(S), REL);
      const s = i ? -1 : 1; // wings sweep up behind the shoulders
      for (const w of [-1, 1]) { const pts = [[.05, 1.35], [.45, 1.75], [.62, 2.35], [.5, 1.7], [.48, 1.3], [.34, 1.0], [.12, .95]]; for (let j = 1; j + 1 < pts.length; j++) b.pushTri(0, Q(w * pts[0][0], pts[0][1], -.01), Q(w * pts[j][0], pts[j][1], -.04), Q(w * pts[j + 1][0], pts[j + 1][1], -.04), G2, [0, 0, 1]);
        for (let j = 0; j < 4; j++) d.pushQuad(0, Q(w * (.16 + j * .08), 1.12 + j * .06, -.02), Q(w * (.18 + j * .08), 1.12 + j * .06, -.02), Q(w * (.3 + j * .09), 1.6 + j * .16, -.02), Q(w * (.27 + j * .09), 1.62 + j * .16, -.02), G3, [0, 0, 1]); }
      tube(b, [Q(.15, 1.4, 0), Q(.26, 1.2, .1), Q(.05 * s, 1.28, .2)], .04 * k, REL, { sides: 5 }); tube(b, [Q(-.15, 1.4, 0), Q(-.26, 1.2, .1), Q(-.02, 1.28, .2)], .04 * k, REL, { sides: 5 });
      for (const x of [-.08, 0, .08]) tube(d, [Q(x, .05, .13), Q(x * .8, .85, .1)], .012 * k, G3, { sides: 3 });
    } else {
      for (const x of [-.12, .14]) loft(b, [[0, .07, .1, x, x > 0 ? .1 : -.05], [.45, .08, .09, x, x > 0 ? .08 : -.02], [.85, .1, .1, x * .7, 0]].map(S), REL, 5);
      loft(b, [[.8, .17, .12], [1.1, .16, .12], [1.38, .2, .12], [1.48, .07, .06]].map(S), REL, 6);
      const up = i % 2; tube(b, [Q(-.18, 1.38, 0), Q(-.3, 1.14, .1), up ? Q(-.24, 1.05, .28) : Q(-.05, 1.1, .24)], .052 * k, REL, { sides: 4 }); tube(b, [Q(.18, 1.38, 0), up ? Q(.32, 1.62, .06) : Q(.3, 1.16, .1), up ? Q(.3, 1.92, .1) : Q(.12, 1.02, .26)], .052 * k, REL, { sides: 4 });
      tube(d, up ? [Q(-.34, .95, .3), Q(-.05, 1.2, .26)] : [Q(-.3, .92, .22), Q(.32, 1.3, .22)], .028 * k, G3, { sides: 4 });
      loft(b, [[1.62, .125, .14], [1.7, .115, .13], [1.79, .06, .07], [1.8, .001, .001]].map(S), G2, 6); // helmet
    }
    loft(b, [[1.46, .05, .05], [1.56, .078, .088, 0, .01], [1.68, .07, .08], [1.73, .02, .02]].map(S), REL, 6);
  });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .02 }, emissive: [1, .86, .62], seed: 12 }), { b, d } = L;
  place(L, FRAME, () => {
    // Tower base on the mapped footprint, broad steps to the front, low side walls.
    const X = 9.25, z0 = TZ - 5.75, z1 = TZ + 5.75; addBox(b, -X, X, -5, P, z0, z1, G1); quadUp(b, -X + .4, X - .4, z0 + .4, z1 - .3, P + .012, G);
    steps(b, -6.5, 6.5, z1, z1 + 3, Y0, P - .01, 10, G1); for (const s of [-1, 1]) { addBox(b, s * 6.5, s * 7.3, -3, P + .35, z1 - .3, z1 + 3.2, G2); addBox(b, s * 6.4, s * 7.4, P + .35, P + .5, z1 - .4, z1 + 3.3, G, 0, { bottom: true }); }
    addBox(b, -5.4, 5.4, P, P + .5, TZ - 4.6, TZ + 1.8, G2); addBox(b, -4.6, 4.6, P + .5, P + 1, TZ - 4.1, TZ + 1.3, G1);

    // Shaft: two granite blades that draw in and up, with a shadowed core between them.
    const top = 26.6, y0 = P + 1, cz = TZ - 1.4, N = 12, V = i => i / N, Y = v => lerp(y0, top, v);
    const outer = v => .55 + 2.5 * (1 - v) ** 1.5 + .35 * v, inner = v => .28 + .3 * v, dep = v => 1.75 - .75 * v;
    for (const s of [-1, 1]) {
      const yt = v => Y(v) - (s > 0 ? 0 : 2.2 * v); // the north blade stops a little lower
      for (let i = 0; i < N; i++) { const [p, q] = [V(i), V(i + 1)], pt = (v, x, z) => [s * x, yt(v), cz + z];
        for (const z of [-1, 1]) b.pushQuad(0, pt(p, inner(p), z * dep(p)), pt(q, inner(q), z * dep(q)), pt(q, outer(q), z * dep(q) * .72), pt(p, outer(p), z * dep(p) * .72), i % 2 ? G : 0xc6c2b8, [s * .2, 0, z]);
        b.pushQuad(0, pt(p, outer(p), -dep(p) * .72), pt(q, outer(q), -dep(q) * .72), pt(q, outer(q), dep(q) * .72), pt(p, outer(p), dep(p) * .72), G1, [s, .1, 0]); b.pushQuad(0, pt(p, inner(p), -dep(p)), pt(q, inner(q), -dep(q)), pt(q, inner(q), dep(q)), pt(p, inner(p), dep(p)), G2, [-s, 0, 0]);
        for (const z of [-1, 1]) d.pushQuad(0, pt(q, inner(q), z * (dep(q) + .012)), [s * inner(q), yt(q) + .035, cz + z * (dep(q) + .012)], [s * outer(q), yt(q) + .035, cz + z * (dep(q) * .72 + .012)], pt(q, outer(q), z * (dep(q) * .72 + .012)), G3, [0, 0, z]); }
      const t = (x, z, u) => [s * x, yt(1) + u, cz + z]; b.pushQuad(0, t(inner(1), -dep(1), 0), t(inner(1), dep(1), 0), t(outer(1), dep(1) * .72, 0), t(outer(1), -dep(1) * .72, 0), G, [0, 1, 0]);
    }
    for (const z of [-.9, .9]) b.pushQuad(0, [-.32, y0, cz + z], [-.5, 22, cz + z * .7], [.5, 22, cz + z * .7], [.32, y0, cz + z], DARK, [0, 0, z]); b.pushQuad(0, [-.5, 22, cz - .63], [-.5, 22, cz + .63], [.5, 22, cz + .63], [.5, 22, cz - .63], G2, [0, 1, 0]);
    b.pushQuad(GLOW, [-.06, y0 + 4.2, cz + .87], [-.06, 21, cz + .67], [.06, 21, cz + .67], [.06, y0 + 4.2, cz + .87], 0xe6decb, [0, 0, 1]);
    // Front panel with two rising angels, altar and incense burner.
    addBox(b, -2.7, 2.7, y0, y0 + 3.9, TZ + .1, TZ + .75, G); addBox(b, -2.85, 2.85, y0 + 3.9, y0 + 4.12, TZ, TZ + .85, G2, 0, { bottom: true }); addBox(d, -2.45, 2.45, y0 + .25, y0 + .32, TZ + .75, TZ + .8, G3);
    for (const s of [-1, 1]) figure(L, { x: s * 1.2, y: y0 + .3, z: TZ + .86, ry: 0 }, 1.5, 'angel', s < 0 ? 1 : 0);
    addBox(b, -1.7, 1.7, P, P + 1, TZ + 2.7, TZ + 3.7, G3); addBox(b, -1.85, 1.85, P + 1, P + 1.14, TZ + 2.6, TZ + 3.8, G, 0, { bottom: true });
    lathe(b, 0, TZ + 4.7, [[.26, P], [.2, P + .55], [.34, P + .7], [.42, P + .95], [.36, P + 1.06], [.3, P + 1.02]], 0x6b5b3f, { sides: 12 }); for (const s of [-1, 1]) tube(d, [[s * .38, P + .85, TZ + 4.7], [s * .55, P + 1, TZ + 4.7], [s * .5, P + 1.22, TZ + 4.7]], .035, 0x6b5b3f, { sides: 5 });
    // Wing walls with soldiers in high relief, on the front and round the outer sides.
    for (const s of [-1, 1]) {
      addBox(b, s * 4, s * 8.6, P, P + .55, TZ - 2.2, TZ + 1.6, G2); addBox(b, s * 4.2, s * 8.3, P + .55, P + 4.3, TZ - 1.8, TZ - .4, G); addBox(b, s * 4.05, s * 8.45, P + 4.3, P + 4.55, TZ - 1.95, TZ - .25, G1, 0, { bottom: true });
      for (let i = 0; i < 4; i++) figure(L, { x: s * (4.95 + i * .92), y: P + .55, z: TZ + (i % 2) * .4, ry: s * (.1 + i * .08) }, 1.72 + (i % 2) * .1, 'soldier', i + (s > 0 ? 1 : 0));
      for (const y of [1.6, 2.9]) addBox(d, s * 4.2, s * 8.3, P + y, P + y + .03, TZ - 1.815, TZ - 1.8, G3);
      for (const z of [z1 - .8]) { addBox(b, s * 8.35 - .25, s * 8.35 + .25, P, P + .25, z - .25, z + .25, G3); addBox(b, s * 8.35 - .16, s * 8.35 + .16, P + .25, P + .4, z - .16, z + .16, 0xe6decb, GLOW); }
    }

    // Court: thin paving with bands, lamp posts, flag poles.
    const y = Y0; addBox(b, -10.5, 10.5, -4, y, z1 + 2.9, GZ - 4.3, 0xb1ab9e); for (const x of [-3.3, 3]) quadUp(b, x, x + .3, z1 + 3, GZ - 4.4, y + .012, G3); for (let z = -17; z < 28; z += 4) for (const [a, c] of [[-10.5, -3.3], [3.3, 10.5]]) quadUp(b, a, c, z, z + .3, y + .012, G2);
    for (let z = -18; z < 28; z += 1) quadUp(d, -3, 3, z, z + .02, y + .014, G3); for (const x of [-1.5, 0, 1.5]) quadUp(d, x - .01, x + .01, z1 + 3, GZ - 4.4, y + .014, G3);
    for (const s of [-1, 1]) for (const z of [-13, 0, 13, 26]) { const x = s * 9.6; addBox(b, x - .22, x + .22, y, y + .3, z - .22, z + .22, G3); tube(b, [[x, y + .3, z], [x, y + 3.4, z]], .06, DARK, { sides: 5 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.4, y1: y + 3.85, r0: .14, r1: .2, sides: 6, hex: 0xe6decb, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.85, y1: y + 4.05, r0: .3, r1: .05, sides: 6, hex: DARK, capBot: true }); }
    for (let i = 0; i < 3; i++) { const x = 9.7, z = -17.6 + i * 1.6; tube(b, [[x, y, z], [x, 9.6 + (i === 1 ? 1 : 0), z]], .055, STEEL, { sides: 5 }); }

    // Gate: three bays in tile and painted timber form on a stone base.
    const F = Y0 + .55, xs = [-6.3, -2.2, 2.2, 6.3], zs = [GZ - 2.5, GZ + 2.5]; terrace(b, -8, 8, GZ - 4.2, GZ + 4.2, -3, F, { course: .7, len: 2.4, cap: G, floor: G1, hex: 0xaca69b });
    for (let i = 0; i < 3; i++) addBox(b, -6, 6, -3, F - .18 * (i + 1), GZ - 4.2 - .34 * (i + 1), GZ - 4.2 - .34 * i, i % 2 ? G1 : G2);
    for (let i = 0; i < 12; i++) addBox(b, -6, 6, -3.5, F - .17 * (i + 1), GZ + 4.2 + .33 * i, GZ + 4.2 + .33 * (i + 1), i % 2 ? G1 : G2); for (const s of [-1, 1]) addBox(b, s * 6, s * 6.6, -3.5, F - .5, GZ + 4.2, GZ + 7.6, G1);
    body(L, { xs, zs, y0: F, y1: F + 4.1, r: .27, wood: RED, base: .3, head: .42, round: 8, footing: G1, sides: { left: 'plaster', right: 'plaster' } });
    for (const x of xs) addPolyFrustum(b, { cx: x, cz: GZ, y0: F, y1: F + 4.1, r0: .22, r1: .2, sides: 7, hex: RED, capTop: false });
    for (let i = 0; i < 3; i++) { const a = xs[i] + .25, c = xs[i + 1] - .25; addBox(b, a, c, F + 3.3, F + 3.6, GZ - .12, GZ + .12, RED, 0, { bottom: true }); for (let k = 0; k < 9; k++) addBox(k % 2 ? d : b, lerp(a, c, (k + .5) / 9) - .05, lerp(a, c, (k + .5) / 9) + .05, F + 3.6, F + 4.1, GZ - .05, GZ + .05, RED);
      for (const s of [0, 1]) { const x = s ? c : a, q = s ? -1 : 1; addBox(b, x - .05, x + .05, F + .12, F + 3.3, GZ - 1.75, GZ - .1, 0x5b3a2c); for (const v of [.6, 1.6, 2.6]) addBox(d, x + q * .05, x + q * .075, F + v, F + v + .12, GZ - 1.7, GZ - .15, 0x3a3734); } }
    for (const e of outEdges(-6.3, 6.3, GZ - 2.5, GZ + 2.5)) { e.bar(b, -.35, e.len + .35, F + 4.1, F + 4.42, -.22, .24, GREEN); e.quad(b, 0, e.len, F + 4.42, F + 5.05, -.06, 0xc9bfa8); const n = Math.round(e.len / 1.05); for (let i = 0; i <= n; i++) { const s = e.len * i / n; e.bar(i % 2 ? d : b, s - .15, s + .15, F + 4.42, F + 4.7, -.1, .3, i % 2 ? GREEN : RED); e.bar(d, s - .11, s + .11, F + 4.7, F + 5, -.1, .62, i % 2 ? RED : GREEN); } e.bar(d, 0, e.len, F + 4.2, F + 4.3, .24, .255, 0xb58a4a); }
    addBox(b, -1.5, 1.5, F + 4.15, F + 4.95, GZ + 2.95, GZ + 3.05, 0x2f3331); for (const v of [4.07, 4.95]) addBox(d, -1.62, 1.62, F + v, F + v + .09, GZ + 2.93, GZ + 3.12, GREEN);
    for (const x of [-4.25, 0, 4.25]) addPolyFrustum(b, { cx: x, cz: GZ + 1.3, y0: F + 3.45, y1: F + 3.85, r0: .17, r1: .2, sides: 6, hex: 0xe6decb, bucket: GLOW, capBot: true });
    place(L, { z: GZ }, () => giwaRoof(L, { X: 8.5, Z: 4.9, y: F + 4.95, h: 3.3, wx: 6.3, wz: 2.5, flat: true, rafters: .85, gap: .62, lift: .5, soffit: 0x7d5b44, rafter: GREEN, ornament: .5, nu: 6 }));
  });
  return L;
}
const p2 = (x, z) => at(FRAME, [x, z]), bx = (x0, x1, z0, z1, h) => ({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => p2(...p)), h });
export const SITE = { at: ringLatLon(35.982, 129.111, [[250.4 - 28 * .9975, 102 + 28 * .0705]])[0], er: 37, dem: 218.8, ring: [[-11, -34.5], [11, -34.5], [11, 41.5], [-11, 41.5]].map(p => p2(...p)), h: 26.6, r: 43, near: 1800, night: 1,
  coll: [bx(-9.25, 9.25, TZ - 5.75, TZ + 5.75, P), bx(-3.4, 3.4, TZ - 3.2, TZ + .75, 25), ...[-1, 1].map(s => bx(Math.min(s * 4.2, s * 8.3), Math.max(s * 4.2, s * 8.3), TZ - 1.8, TZ + .6, 7)), bx(-1.75, 1.75, TZ + 2.65, TZ + 3.75, 3.65), bx(-8, 8, GZ - 4.2, GZ + 4.2, 1.25), bx(-10.5, 10.5, -19.2, GZ - 4.3, Y0), ...[-6.3, -2.2, 2.2, 6.3].map(x => bx(x - .3, x + .3, GZ - 2.7, GZ + 2.7, 5.4))],
  notes: 'Tower height of 26 m, angel and soldier reliefs and the gate from https://mpva.go.kr/ycnc/contents.do?key=470. The site is read from OpenStreetMap footprints (ODbL) and land cover beside national road 28. Which footprint is the tower, its outline, the figures, the gate form and position, paving and lamps are estimated.',
  note: '숲 속에 잘못 놓여 있던 국립영천호국원이 고경면 28번 국도 옆 묘역으로 옮겨지고, 천사와 군인 부조가 있는 26 m 현충탑과 기와지붕 현충문이 마주 섭니다.' };
