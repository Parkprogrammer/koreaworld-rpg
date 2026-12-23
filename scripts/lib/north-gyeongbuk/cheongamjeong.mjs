// Cheongamjeong pavilion and the study Chungjae, Daksil village, Bonghwa. Published (encykorea.aks.ac.kr
// E0012484, E0069835): built 1526 on a turtle-shaped flat rock in a dug pond, reached by a plain bridge
// of long dressed stones; T-shaped plan with an open hall of two by two bays on the east under a hipped
// and gabled roof, and on the west a room one bay wide and two deep with raised floors front and back
// under a gable roof with wind boards; square posts on tall stone bases set straight on the bedrock,
// rubble and mud walls with round vent holes below the floor, carved rail round the raised floors.
// Estimated: every size, the facing, the study (three bays, gable roof), pond outline and trees. Place and
// turn of the pavilion, the study and the ring of trees follow an aerial view.
// Local frame: x along the ridge of the hall (east), z to the front; y = 0 the pond bank at 209 m.
import { createLeveled, addBox, addPolyFrustum, addZelkovaTree, addKoreanPine, edge, slab } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, bay, balustrade, steps, tone, noise, rock, masonry, outEdges, strip } from './hanok.mjs';

export const STUDY = { x: 17.9, y: .2, z: 4.8, ry: -1.74 };
export const RY = -.2, POND = 11.2;
// Terrain model, 10 m grid from (-23, -23) of the origin in world axes.
const T = [[206.7, 206.5, 206.9, 207.8, 208.6, 209.1, 209.9], [206.1, 206.6, 207.5, 208.3, 208.8, 209, 209.6], [205.8, 206.7, 208, 208.8, 209.1, 209.4, 209.8], [205.8, 206.6, 208, 208.7, 209.3, 209.8, 209.9], [205.5, 206.3, 207.4, 208.3, 209.1, 209.4, 209.5], [205.5, 206, 206.7, 207.7, 208.8, 208.9, 209.1]];
export const BANK = 209;
export const ground = (x, z) => { const w = x * Math.cos(RY) + z * Math.sin(RY), k = -x * Math.sin(RY) + z * Math.cos(RY), u = Math.max(0, Math.min(5.99, (w + 23) / 10)), v = Math.max(0, Math.min(4.99, (k + 23) / 10)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (T[j][i] * (1 - f) + T[j][i + 1] * f) * (1 - g) + (T[j + 1][i] * (1 - f) + T[j + 1][i + 1] * f) * g - BANK; };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, emissive: [.95, .72, .42], seed: 2 }), { b, d } = L, n = noise(6);
  place(L, { ry: RY }, () => {
    // Pond in a stone-lined ring, grassy bank running out to the terrain.
    const N = 24, R = a => POND * (1 + .07 * Math.cos(a * 4 + .4) + .05 * n(Math.cos(a) * 2, Math.sin(a) * 2)), pt = (i, o) => { const a = i / N * Math.PI * 2, r = R(a) + o; return [Math.cos(a) * r, Math.sin(a) * r]; };
    slab(b, Array.from({ length: N }, (_, i) => pt(i, .1)), -.5, 0x4d5d50);
    for (let i = 0; i < N; i++) { const [p, q, r, s, t, u] = [pt(i, 0), pt(i + 1, 0), pt(i, .7), pt(i + 1, .7), pt(i, 6), pt(i + 1, 6)], e = edge(p, q, -1), g = c => Math.min(0, ground(...c) - .35), k = [0xa49d90, 0x98917f, 0xaca598][i % 3];
      e.quad(b, 0, e.len, -.9, .04, 0, k); b.pushQuad(0, [p[0], .04, p[1]], [q[0], .04, q[1]], [s[0], .02, s[1]], [r[0], .02, r[1]], tone(k, 1.05), [0, 1, 0]); e.quad(d, 0, e.len, -.26, -.23, -.012, 0x6b655a); e.quad(d, e.len * .5, e.len * .5 + .03, -.24, .04, -.012, 0x6b655a); e.quad(d, 0, .03, -.5, .04, -.012, 0x6b655a);
      const [m, w] = [pt(i, 2.8), pt(i + 1, 2.8)], hm = c => Math.max(ground(...c) - .1, -.25); b.pushQuad(0, [r[0], .02, r[1]], [s[0], .02, s[1]], [w[0], hm(w), w[1]], [m[0], hm(m), m[1]], tone(0x7d8058, 1 + .06 * n(i, 1)), [0, 1, 0]); b.pushQuad(0, [m[0], hm(m), m[1]], [w[0], hm(w), w[1]], [u[0], g(u) - .3, u[1]], [t[0], g(t) - .3, t[1]], tone(0x6f754e, 1 + .08 * n(i, 4)), [m[0], 8, m[1]]); }
    for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 8.3 + 1.4 * ((i * .37) % 1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 1.2) < 1 && x > 0) continue; addPolyFrustum(d, { cx: x, cz: z, y0: -.49, y1: -.485, r0: .4, r1: .38, sides: 6, hex: i % 2 ? 0x5f7443 : 0x6d8049 }); }
    // The turtle: a broad low back, a head to the front and stub feet.
    const back = (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = (1 - .3 * t ** 1.6) * (1 + .1 * n(c * 2, t * 2, s * 2)); return [-.3 + c * 6.5 * k, -1.1 + (2.35 + .25 * n(c * 3, s * 3)) * Math.sin(t * Math.PI / 2), .1 + s * 6.7 * k]; };
    rock(b, back, { nu: 20, nv: 5, hex: 0x8d8779, seed: 3 });
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - .5 * t * t; return [-2.6 + c * 1.2 * k, -1 + 1.75 * t, 6.9 + s * 1.7 * k]; }, { nu: 9, nv: 3, hex: 0x928c7d, seed: 4 });
    for (const [x, z, s] of [[5.2, 4.6, 1], [5.6, -3.6, 2], [-6.2, 3.9, 3], [-6.1, -4, 4]]) rock(b, (a, t) => { const k = (1 - .5 * t * t) * (1 + .2 * n(a + s, t * 2)); return [x + Math.cos(a) * 1.1 * k, -1 + 1.15 * t, z + Math.sin(a) * 1.0 * k]; }, { nu: 7, nv: 2, hex: 0x878173, seed: 5 + s });
    // Stone bridge: two spans of long slabs on one pier, then cut steps up the rock.
    const bz = 1.2; for (const [x0, x1, o] of [[6.5, 8.75, 0], [8.65, 11.6, .02]]) for (const s of [-1, 1]) addBox(b, x0, x1, .1 + o, .4 + o, bz + s * .36 - .34, bz + s * .36 + .34, s > 0 ? 0xada697 : 0xa39c8e, 0, { bottom: true }); addBox(b, 8.4, 9, -1, .1, bz - .8, bz + .8, 0x958e80); addBox(b, 11.2, 12, -.8, .12, bz - .95, bz + .95, 0x9d9688); addBox(b, 6.1, 6.8, -1, .1, bz - .9, bz + .9, 0x958e80);
    for (let i = 0; i < 6; i++) addBox(b, 6.52 - i * .38 - .4, 6.52 - i * .38, .1, .66 + i * .32, bz - .75, bz + .75, i % 2 ? 0xa9a293 : 0x9f988a);
    // Pavilion. Floor above the rock on stone posts with rubble walls between.
    const y = 2.55, t = y + 2.55, W = tone(C.wood, .92), P = [[-4.2, -1.4, -3.95, 3.95], [-1.4, 3.8, -2.6, 2.6]];
    const under = (x0, x1, z0, z1, solid) => { for (const [i, e] of outEdges(x0, x1, z0, z1).entries()) { if (!solid.includes(i)) continue; masonry(b, e, { y0: .5, y1: y - .24, course: .36, len: .62, seed: 31 + i, hex: 0x9c9079, joint: 0xab9a78, gap: .045, vary: .14, o: -.12 }); if (e.len > 2) for (const f of [.3, .7]) { const m = e.len * f; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, c = (k + 1) / 6 * Math.PI * 2, A = r => e.p(m + Math.cos(r) * .13, y - .75 + Math.sin(r) * .13, -.07); b.pushTri(0, e.p(m, y - .75, -.07), A(a), A(c), 0x2b2723); } } } };
    under(-4.2, -1.4, -2.6, 2.6, [0, 2, 3]); under(-1.4, 3.8, -2.6, 2.6, [2]);
    const stone = (x, z) => { addPolyFrustum(b, { cx: x, cz: z, y0: .4, y1: 1.65, r0: .27, r1: .21, sides: 4, hex: C.granite, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 1.65, y1: y - .2, r0: .19, r1: .19, sides: 4, hex: W, capTop: false }); };
    for (const x of [-1.4, 1.2, 3.8]) for (const z of [-2.6, 0, 2.6]) stone(x, z); for (const x of [-4.2, -1.4]) for (const z of [-3.95, 3.95]) stone(x, z); stone(-4.2, -2.6); stone(-4.2, 2.6);
    for (const [x0, x1, z0, z1] of [[-4.4, -1.35, -4.4, 4.4], [-1.35, 4.25, -3.05, 3.05]]) addBox(b, x0, x1, y - .24, y, z0, z1, tone(C.wood, 1.02), 0, { bottom: true });
    for (let i = 1; i < 9; i++) d.pushQuad(0, [-1.35 + i * .62, y + .006, -3], [-1.32 + i * .62, y + .006, -3], [-1.32 + i * .62, y + .006, 3], [-1.35 + i * .62, y + .006, 3], tone(W, .6), [0, 1, 0]);
    const opt = { r: .15, round: 4, wood: W, base: .02, head: .28, footing: W, y0: y, y1: t };
    body(L, { ...opt, xs: [-1.4, 1.2, 3.8], zs: [-2.6, 0, 2.6], sides: { front: 'open', back: 'plank', right: 'open', left: 'none' }, inner: false });
    place(L, { x: -2.8 }, () => body(L, { ...opt, xs: [-1.4, 1.4], zs: [-2.6, 0, 2.6], sides: { front: 'door', back: 'plank', left: ['window', 'window'], right: 'none' }, opt: { bars: 6, leaves: 2 } }));
    const f = edge([-1.4, 2.6], [-1.4, -2.6], -1); for (const s of [0, 2.6]) { bay(L, f, s + .13, s + 2.47, y + .05, t - .28, 'door', { wood: W, lit: s > 0, leaves: 4, bars: 4 }); } f.bar(b, 0, f.len, t - .28, t, -.1, .1, W);
    for (const s of [-1, 1]) { for (const x of [-4.2, -1.4]) addBox(b, x - .11, x + .11, y, t, s * 3.95 - .11, s * 3.95 + .11, W); addBox(b, -4.35, -1.25, t - .28, t, s * 3.95 - .1, s * 3.95 + .1, W, 0, { bottom: true }); for (const x of [-4.2, -1.4]) addBox(b, x - .1, x + .1, t - .28, t, Math.min(s * 2.6, s * 3.95), Math.max(s * 2.6, s * 3.95), W, 0, { bottom: true }); balustrade(L, [[-4.35, y, s * 2.7], [-4.35, y, s * 4.35], [-1.3, y, s * 4.35], [-1.3, y, s * 3.05]], { h: .62, gap: 1.1 }); }
    balustrade(L, [[-1.3, y, 3], [.35, y, 3]], { h: .62, gap: 1.1 }); balustrade(L, [[2.1, y, 3], [4.2, y, 3], [4.2, y, 1.95]], { h: .62, gap: 1.1 }); balustrade(L, [[4.2, y, .45], [4.2, y, -3]], { h: .62, gap: 1.1 });
    const roof = { nu: 6, gap: .52, ribW: .085, rafters: .75, rafterR: .06, flat: true, soffit: C.wood, ridgeH: .38, ridgeW: .32, ornament: .28 };
    place(L, { x: 2.0 }, () => giwaRoof(L, { ...roof, X: 3.95, Z: 3.95, y: t + .02, h: 2.45, kind: 'paljak', wx: 1.85, wz: 2.65, lift: .42, g: .42 }));
    place(L, { x: -2.8, ry: Math.PI / 2 }, () => giwaRoof(L, { ...roof, X: 5.0, Z: 2.75, y: t + .06, h: 2.0, kind: 'matbae', wx: 4.05, wz: 1.45, lift: .22, gable: 0x6b5a48, gap: .55 }));
    for (const s of [-1, 1]) b.pushQuad(0, [-4.25, t - .02, s * 4.04], [-1.35, t - .02, s * 4.04], [-1.35, t + 1.02, s * 4.04], [-4.25, t + 1.02, s * 4.04], 0x5f4f3f, [0, 0, s]);
    for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) d.pushQuad(0, [-2.8 + k * .3 - .02, t + .3, s * 4.09], [-2.8 + k * .3 + .02, t + .3, s * 4.09], [-2.8 + k * .3 + .02, t + 1.95 - Math.abs(k) * .42, s * 4.09], [-2.8 + k * .3 - .02, t + 1.95 - Math.abs(k) * .42, s * 4.09], 0x44382c, [0, 0, s]);
    addBox(b, .5, 1.9, t - .36, t + .18, 2.72, 2.8, 0x2f2d2a); for (let i = 0; i < 3; i++) for (const [a, c, u, v] of [[-.14, .14, .1, .13], [-.14, .14, -.13, -.1], [-.02, .02, -.17, .15]]) d.pushQuad(0, [1.2 + (i - 1) * .43 + a, t - .09 + u, 2.806], [1.2 + (i - 1) * .43 + c, t - .09 + u, 2.806], [1.2 + (i - 1) * .43 + c, t - .09 + v, 2.806], [1.2 + (i - 1) * .43 + a, t - .09 + v, 2.806], 0xcfc8b6, [0, 0, 1]);
    // Chungjae: a small three-bay study facing the bridge.
    place(L, STUDY, () => { const q = .7; for (const e of outEdges(-4, 4, -1.9, 2.2)) { masonry(b, e, { y0: -.7, y1: .4, course: .37, len: .9, hex: 0x9f988a, seed: 41 }); e.quad(b, 0, e.len, -4, -.7, 0, 0x8d867a); } addBox(b, -4.05, 4.05, .38, .46, -1.95, 2.25, 0xb0a998); steps(b, -.6, .6, 2.25, 3.3, -.6, .4, 3);
      body(L, { xs: [-3.45, -1.15, 1.15, 3.45], zs: [-1.4, 1.4], y0: q, y1: q + 2.3, r: .13, round: 4, wood: W, base: .02, head: .22, sides: { front: ['door', 'door', 'open'], back: ['plaster', 'window', 'plank'], left: 'plaster', right: 'open' }, opt: { bars: 6 } }); addBox(b, -3.5, 3.5, .46, q, -1.45, 1.75, W); b.pushQuad(0, [1.15, q, -1.4], [1.15, q, 1.4], [1.15, q + 2.2, 1.4], [1.15, q + 2.2, -1.4], C.plaster, [1, 0, 0]);
      giwaRoof(L, { ...roof, X: 4.55, Z: 2.75, y: q + 2.25, h: 1.75, kind: 'matbae', nu: 4, wx: 3.55, wz: 1.45, lift: .18, ridgeLift: .1, gap: .62, ornament: .16, ridgeH: .28 }); addBox(b, -.55, .55, q + 2.02, q + 2.4, 1.53, 1.58, 0x34322e); });
    for (const [x, z, k, q] of [[-13.4, -8.6, .95, 5], [-14.6, 4.8, .8, 9]]) addZelkovaTree(b, { x, z, y: ground(x, z) - .15, scale: k, seed: q, detail: 'low' });
    addKoreanPine(b, { x: -2.5, z: 14.6, y: ground(-2.5, 14.6) - .1, scale: 1.25, leanX: .5, leanZ: -.3, seed: 12, detail: 'low' });
  });
  return L;
}
