// Ganggu harbour, Haeparang Park: a giant snow crab on a seaside deck.
// Local frame: x along the shore (north east), z toward the sea (south east).
import { createLeveled, addBox, addStrut, addPolyFrustum, lathe, tube, ribbon, surface, slab, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, tone } from './hanok.mjs';

export const SHORE = { ry: 1.02 };
const SHELL = 0xc05a30, SHELL2 = 0xa94a28, PALE = 0xdcb893, TIP = 0x4a352c, STONE = 0xb3aea3, DECK = 0xa9a498, WOOD = 0x86694c, STEEL = 0x9aa3a6;

export function ganggu() {
  const L = createLeveled({ seed: 21, flat: true, emissive: [1, .88, .62], matte: { rough: .55 } });
  place(L, SHORE, () => { deck(L); place(L, { y: 1.15 }, () => crab(L)); });
  return L;
}

function deck(L) {
  const { b, d } = L, X = 19, Z0 = -12, Z1 = 12.5;
  // Terrace with a retaining wall on the sea side; its back edge meets the slope.
  addBox(b, -X, X, -4, 0, Z0, Z1, 0x8f8b82);
  addBox(b, -X - .15, X + .15, 0, .14, Z0 - .15, Z1 + .15, STONE);
  // Paving fields: rings around the plinth and long bands beside them.
  const ring = (r0, r1, y, hex, k = b) => { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, c = (i + 1) / 28 * 6.2832, p = (r, t) => [Math.cos(t) * r, y, Math.sin(t) * r]; k.pushQuad(0, p(r0, a), p(r1, a), p(r1, c), p(r0, c), i % 2 ? hex : tone(hex, .95), [0, 1, 0]); } };
  ring(5.6, 8.6, .16, 0x8e8a83); ring(8.6, 9.1, .165, 0xc4beb1); ring(9.1, 11.2, .16, 0xa19c92); ring(11.2, 11.5, .165, 0xc4beb1);
  for (let i = -6; i <= 6; i++) if (Math.abs(i) > 4) for (let k = 0; k < 6; k++) d.pushQuad(0, [i * 2.8 - 1.3, .16, Z0 + .6 + k * 4], [i * 2.8 + 1.3, .16, Z0 + .6 + k * 4], [i * 2.8 + 1.3, .16, Z0 + 4.4 + k * 4], [i * 2.8 - 1.3, .16, Z0 + 4.4 + k * 4], (i + k) % 2 ? DECK : 0xb9b4a8, [0, 1, 0]);
  // Round plinth: two steps, stone band, wave of blue tiles.
  addPolyFrustum(b, { y0: .1, y1: .45, r0: 5.6, r1: 5.6, sides: 28, hex: STONE });
  lathe(b, 0, 0, [[4.7, .45], [4.6, 1.05]], 0x4e7f94, { sides: 28 }); lathe(b, 0, 0, [[4.6, 1.05], [4.75, 1.05], [4.75, 1.2]], 0xc4beb1, { sides: 28 }); addPolyFrustum(b, { y0: 1.19, y1: 1.2, r0: 4.75, r1: 4.75, sides: 28, hex: 0xc4beb1 });
  for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * 6.2832, r = 4.72, y = .72 + .12 * Math.sin(i * 1.35), p = (t, v) => [Math.cos(t) * r, v, Math.sin(t) * r]; d.pushQuad(0, p(a - .1, y), p(a + .1, y + .05), p(a + .1, y + .18), p(a - .1, y + .13), 0xd3ddde); }
  // Uplights set in the lower step.
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 6.2832; addPolyFrustum(b, { cx: Math.cos(a) * 5.2, cz: Math.sin(a) * 5.2, y0: .45, y1: .62, r0: .16, r1: .13, sides: 6, hex: 0xe8dfc8, bucket: GLOW }); }
  // Land side steps along the whole back, sea side railing.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) addBox(b, s * (X + .1), s * (X + 1.5 - i * .45), -3, -.32 + i * .15, Z0 + 2, Z1 - 3, i % 2 ? STONE : 0xa7a297);
  const rail = [[-X, Z1 - 3], [-X, Z1], [X, Z1], [X, Z1 - 3]];
  for (let i = 0; i < 3; i++) {
    const [x0, z0] = rail[i], [x1, z1] = rail[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.9));
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; addBox(b, x - .05, x + .05, .14, 1.24, z - .05, z + .05, STEEL); }
    addStrut(b, [x0, 1.26, z0], [x1, 1.26, z1], .055, WOOD);
    for (const y of [.4, .68, .96]) ribbon(y === .68 ? b : d, [[x0, y, z0], [x1, y, z1]], .035, STEEL);
  }
  // Benches, lamp posts, blank name stone.
  for (const [x, z] of [[-13, 9.8], [-6.5, 10.6], [6.5, 10.6], [13, 9.8]]) {
    for (const o of [-.85, .85]) addBox(b, x + o - .12, x + o + .12, .14, .5, z - .25, z + .25, STONE);
    for (let k = 0; k < 4; k++) addBox(k % 3 ? d : b, x - 1.1, x + 1.1, .5, .56, z - .28 + k * .145, z - .16 + k * .145, WOOD, 0, { bottom: true });
    addBox(b, x - 1.1, x + 1.1, .49, .54, z - .25, z + .27, tone(WOOD, .8));
  }
  for (const x of [-16.5, 16.5]) for (const z of [-9, 9]) {
    addPolyFrustum(b, { cx: x, cz: z, y0: .14, y1: .55, r0: .2, r1: .14, sides: 8, hex: 0x4e585c }); addPolyFrustum(b, { cx: x, cz: z, y0: .55, y1: 5, r0: .08, r1: .06, sides: 6, hex: 0x5b666a });
    const s = -Math.sign(x); addStrut(b, [x, 4.95, z], [x + s * 1.1, 5.2, z], .05, 0x5b666a); addBox(b, x + s * .75, x + s * 1.5, 5.12, 5.24, z - .14, z + .14, 0x5b666a); addBox(b, x + s * .8, x + s * 1.45, 5.07, 5.12, z - .11, z + .11, 0xf1e6cc, GLOW, { bottom: true });
  }
  addBox(b, -14.6, -10.4, .1, .5, -9.7, -8.7, STONE); addBox(b, -14.2, -10.8, .5, 2, -9.45, -8.95, 0x77736b); for (const s of [-1, 1]) addBox(d, -13.8, -11.2, .85, 1.65, -9.2 + s * .25, -9.2 + s * .27, 0xc4beb1);
}

/** Snow crab: flat rounded triangular shell, ten long jointed legs, claws up. */
function crab(L) {
  const { b, d } = L, cy = 3.55, W = 2.75, D = 2.6, rng = mulberry32(8), S = 1.24;
  const all = [...b.buckets, ...d.buckets], from = all.map(k => k.pos.length);
  // Shell outline: broad at the back, narrowing to the face at +z.
  const out = a => { const s = Math.sin(a), c = Math.cos(a); return [c * W * (1 - .24 * Math.max(0, s) ** 1.5) * (1 + .04 * Math.cos(6 * a)), s * D * (s > 0 ? 1.06 : .92)]; };
  const top = (u, v) => { const a = -u * 6.2832, [x, z] = out(a), r = Math.sin(v * Math.PI / 2), lump = .1 * Math.cos(3 * a + 1.57) * r * (1 - r) * 4; return [x * r, cy + (1.02 + lump) * Math.cos(v * Math.PI / 2) ** .8 + .12 * z * r / D, z * r]; };
  surface(b, top, 28, 7, (u, v) => v > .8 ? SHELL2 : v < .4 ? 0xc8673a : SHELL);
  surface(b, (u, v) => { const [x, z] = out(u * 6.2832), r = 1 - v * .999; return [x * r, cy + .12 * z * r / D - .75 * Math.sin(v * Math.PI / 2) ** .7, z * r]; }, 28, 3, PALE);
  // Warts and spines on the shell.
  for (let i = 0; i < 70; i++) { const u = rng(), v = .2 + rng() * .68, p = top(u, v), h = .07 + rng() * .09; addPolyFrustum(d, { cx: p[0], cz: p[2], y0: p[1] - .04, y1: p[1] + h, r0: .1, r1: 0, sides: 5, hex: i % 3 ? 0xd68a5c : 0xe0b48c, capTop: false }); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, [x, z] = out(a); if (z > D * .8) continue; const y = cy + .12 * z / D; tube(i % 2 ? d : b, [[x * .97, y, z * .97], [x * 1.1, y + .1, z * 1.1]], t => .11 * (1 - t) + .01, SHELL2, { sides: 5 }); }
  // Face: two rostral horns, stalked eyes, mouth plates.
  for (const s of [-1, 1]) {
    tube(b, [[s * .28, cy + .3, 2.45], [s * .34, cy + .36, 2.9], [s * .3, cy + .42, 3.25]], t => .15 * (1 - t) + .02, SHELL, { sides: 6 });
    tube(b, [[s * .62, cy + .25, 2.4], [s * .82, cy + .52, 2.78]], .11, PALE, { sides: 6 });
    addPolyFrustum(b, { cx: s * .85, cz: 2.84, y0: cy + .42, y1: cy + .6, r0: .12, r1: .2, sides: 8, hex: 0x1d1a1a, capTop: false }); addPolyFrustum(b, { cx: s * .85, cz: 2.84, y0: cy + .6, y1: cy + .8, r0: .2, r1: .08, sides: 8, hex: 0x1d1a1a });
    addBox(b, s * .06, s * .5, cy - .45, cy + .1, 2.3, 2.62, 0xcf9a70, 0, { bottom: true }); addBox(d, s * .1, s * .2, cy - .55, cy + .12, 2.62, 2.72, SHELL2, 0, { bottom: true });
  }
  // The shell and face were drawn at a smaller size; widen them.
  all.forEach((k, n) => { for (let i = from[n]; i < k.pos.length; i += 3) { k.pos[i] *= S; k.pos[i + 1] = cy + (k.pos[i + 1] - cy) * 1.12; k.pos[i + 2] *= S; } });
  // Curling wave blades between the plinth and the belly carry the weight.
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.2832, P = (r, y, o) => [Math.cos(a + o) * r, y, Math.sin(a + o) * r], line = [[3.5, .02, 0], [2.6, .5, .12], [1.95, 1.2, .3], [1.75, 2, .5], [2.05, 2.75, .62]], w = [.9, .75, .55, .4, .28];
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const at = (j, e) => { const [r, y, o] = line[j]; return P(r + e * .12 * s, y, o + e * w[j] / r * .5); };
      b.pushQuad(0, at(k, -1), at(k, 1), at(k + 1, 1), at(k + 1, -1), k > 2 ? 0xd3ddde : k > 1 ? 0x86aebb : i % 2 ? 0x4e7f94 : 0x3f6f87); }
  }
  // One limb from joint points: segments swell in the middle and pinch at joints.
  const limb = (pts, radii, hexes) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], [r0, r1] = radii[i], m = [0, .12, .5, .9, 1].map(t => p.map((v, k) => v + (q[k] - v) * t));
      tube(b, m, t => { const r = r0 + (r1 - r0) * t; return t < .01 || t > .99 ? r * .62 : r; }, hexes[i], { sides: 7 });
      // Pale joint knuckle.
      if (i) { const e = .02; tube(b, [[p[0], p[1] - r0 * .8, p[2]], [p[0], p[1] - e, p[2]], [p[0], p[1] + r0 * .8, p[2]]], t => t > .2 && t < .8 ? r0 * 1.02 : .03, PALE, { sides: 6 }); }
      // Small thorns along the upper side.
      if (i < 2) for (let k = 1; k < 5; k++) { const t = k / 5, c = p.map((v, n) => v + (q[n] - v) * t), r = r0 + (r1 - r0) * t; addPolyFrustum(d, { cx: c[0], cz: c[2], y0: c[1] + r * .8, y1: c[1] + r + .12, r0: .06, r1: 0, sides: 4, hex: 0xe0b48c, capTop: false }); }
    }
  };
  // Walking legs, front to back: angle from the side axis, reach.
  const legs = [[.62, 7.6], [.2, 8.6], [-.24, 8.4], [-.68, 7]];
  for (const s of [-1, 1]) legs.forEach(([a, R], i) => {
    const c = Math.cos(a), k = Math.sin(a), P = (r, y, bend = 0) => [s * (c * r - k * bend), y, k * r + c * bend];
    const [ox, oz] = out(a), r0 = Math.hypot(ox, oz) * .88 * S;
    // Feet reach past the plinth down to the deck.
    limb([P(r0, cy - .2), P(r0 + (R - r0) * .5, cy + 1.75 - i * .12, .1), P(r0 + (R - r0) * .72, cy + 1.05, .2), P(R * .97, .55, .1), P(R + .15, -1.03, 0)],
      [[.45, .41], [.36, .34], [.31, .19], [.16, .03]], [SHELL, SHELL2, SHELL, TIP]);
  });
  // Claw arms raised over the face.
  for (const s of [-1, 1]) {
    limb([[s * 1.9, cy - .1, 2.4], [s * 3.1, cy + .9, 3.9], [s * 3.55, cy + 2, 4.1]], [[.45, .46], [.42, .42]], [SHELL, SHELL2]);
    const palm = [[s * 3.55, cy + 1.95, 4.1], [s * 3.55, cy + 2.4, 4.2], [s * 3.45, cy + 3.1, 4.35], [s * 3.3, cy + 3.7, 4.4]];
    tube(b, palm, t => t < .1 ? .3 : t < .5 ? .66 : t < .9 ? .74 : .5, SHELL, { sides: 9 });
    tube(b, [[s * 3.62, cy + 3.4, 4.45], [s * 3.85, cy + 4.2, 4.5], [s * 3.6, cy + 4.95, 4.45], [s * 3.2, cy + 5.35, 4.4]], t => .34 * (1 - t) + .03, SHELL2, { sides: 7 });
    tube(b, [[s * 2.98, cy + 3.35, 4.4], [s * 2.65, cy + 4, 4.45], [s * 2.72, cy + 4.65, 4.4], [s * 2.98, cy + 5.05, 4.35]], t => .27 * (1 - t) + .03, 0xc8673a, { sides: 7 });
    for (let k = 0; k < 4; k++) { const y = cy + 3.95 + k * .28; addPolyFrustum(d, { cx: s * (3.52 - k * .06), cz: 4.46, y0: y, y1: y + .16, r0: .09, r1: .02, sides: 5, hex: PALE }); }
  }
}
