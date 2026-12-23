// Water culture hall of Hapcheon dam: a round glazed hall between two angled stone wings, on the knoll
// above the lake at the south end of the dam. The plan is the mapped outline; the front looks south.
import { addBox, lathe, ribbon, slab, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { bands, fin, panels, parapet, plant, steps, walls } from './modern.mjs';

export const RING = [[-26.1, 2.2], [-15.6, 18.3], [-11.9, 14.6], [-5.4, 17.7], [.8, 17.4], [7.9, 12.3], [15.9, 16.5], [18.6, 9.8], [18, -2.8], [10.9, -13.3], [16.2, -17], [7.9, -27.5], [-10.1, -9.1], [-12.8, -11.4]];
const WEST = [[-26.1, 2.2], [-15.6, 18.3], [-9.6, 12.2], [-9.6, -8.2], [-12.8, -11.4]], EAST = [[10.9, -13.3], [16.2, -17], [7.9, -27.5], [-10.1, -9.1], [-2, -5]];
const STONE = 0xb5ab99, PALE = 0xcfccc3, DARK = 0x77756f, FRAME = 0xb9bfc0, PANE = 0x587682, LOW = -11, WARM = 0xe8d3a4;

export function hapcheonHall(L) {
  const { b, d } = L, F = 4.8, y0 = .3, R = 11.6, cx = 1.2, cz = 1.2;
  // Ground storey over the mapped outline.
  walls(RING, (e, i) => {
    e.quad(b, 0, e.len, LOW, y0, .04, 0x8b867b); fin(b, e, 0, e.len, y0 - .12, y0 + .1, 0, .16, DARK);
    if (e.len < 9 && i !== 2 && i !== 3 && i !== 4) { panels(L, e, 0, e.len, y0, F, STONE, { w: 1.9, h: .95, joint: 0x8b8374 }); if (e.len > 4) { e.quad(b, e.len * .3, e.len * .7, 1.3, 3.9, .03, PANE, GLASS); fin(b, e, e.len * .3, e.len * .7, 1.18, 1.3, 0, .12, PALE); e.bar(d, e.len / 2 - .04, e.len / 2 + .04, 1.3, 3.9, .03, .1, FRAME); } }
    else bands(L, e, { y0, floors: 1, h: F - y0, low: y0, bay: 2.9, band: i === 3 ? .15 : 1.05, wall: STONE, pier: STONE, pierW: i === 3 ? .16 : .6, out: .16, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => i === 3 || (c + i) % 3 === 0 });
    fin(b, e, 0, e.len, F - .3, F + .15, 0, .3, PALE);
  });
  slab(b, RING, F + .02, 0x9b9a94);
  walls(RING, (e, i) => { if (i === 7 || i === 6 || i === 5) { e.quad(b, 0, e.len, F + .15, F + 1.15, .1, 0x86a0a8, GLASS); fin(b, e, 0, e.len, F + 1.15, F + 1.23, .06, .14, FRAME); for (let k = 0; k <= 4; k++) fin(d, e, e.len * k / 4 - .025, e.len * k / 4 + .025, F + .15, F + 1.15, .06, .13, FRAME); } });
  // Upper storey of the two wings.
  for (const [ring, own] of [[WEST, [0, 1, 4]], [EAST, [0, 1, 2]]]) {
    walls(ring, (e, i) => { if (!own.includes(i)) { e.quad(b, 0, e.len, F, 9.6, 0, STONE); return; }
      if (i === 1 && ring === EAST || i === 0 && ring === WEST) { panels(L, e, 0, e.len, F + .15, 9.6, STONE, { w: 2.1, h: .95, joint: 0x8b8374 });
        for (let k = 0; k < 4; k++) { const s = e.len * (k + .5) / 4 - .5; e.quad(b, s, s + 1, F + .9, 8.7, .03, PANE, GLASS); fin(b, e, s - .1, s, F + .8, 8.8, 0, .2, PALE); fin(b, e, s + 1, s + 1.1, F + .8, 8.8, 0, .2, PALE); e.bar(d, s, s + 1, 6.9, 7, .03, .1, FRAME); } return; }
      bands(L, e, { y0: F + .15, floors: 1, h: 4.65, low: F + .15, bay: 2.9, band: 1, wall: STONE, pier: STONE, pierW: .6, out: .16, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c + i) % 3 === 1 }); });
    parapet(b, ring, 9.6, .75, PALE);
  }
  // Round hall: glass drum with slender piers, floor rings, and the lookout storey under a broad disc.
  const N = 28, T = 14.6, pt = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = (i + 1) / N * Math.PI * 2, m = (a + c) / 2, nrm = [Math.cos(m), 0, Math.sin(m)];
    for (const [u, v, r, k] of [[F + .1, 9.2, R, 0], [10.1, T - .4, R - .9, 1]]) {
      const on = (i * 5 + k * 3) % 7 < 3; b.pushQuad(GLASS, pt(a, r, u), pt(a, r, v), pt(c, r, v), pt(c, r, u), 0x5a7c89, nrm);
      if (on) b.pushQuad(GLOW, pt(a + .02, r + .02, u + .9), pt(a + .02, r + .02, v - .6), pt(c - .02, r + .02, v - .6), pt(c - .02, r + .02, u + .9), 0x68848e, nrm);
      for (const y of [u + .85, v - .55]) d.pushQuad(0, pt(a, r + .05, y), pt(a, r + .05, y + .07), pt(c, r + .05, y + .07), pt(c, r + .05, y), FRAME, nrm); }
    const p = pt(a, R + .14, 0), w = .11, s = [-Math.sin(a) * w, Math.cos(a) * w], f = [Math.cos(a), 0, Math.sin(a)], q = pt(a, R - .02, 0), g = i % 2 ? d : b;
    g.pushQuad(0, [p[0] - s[0], F, p[2] - s[1]], [p[0] - s[0], 9.3, p[2] - s[1]], [p[0] + s[0], 9.3, p[2] + s[1]], [p[0] + s[0], F, p[2] + s[1]], PALE, f);
    for (const o of [-1, 1]) g.pushQuad(0, [p[0] + o * s[0], F, p[2] + o * s[1]], [p[0] + o * s[0], 9.3, p[2] + o * s[1]], [q[0] + o * s[0], 9.3, q[2] + o * s[1]], [q[0] + o * s[0], F, q[2] + o * s[1]], PALE, [o * s[0], 0, o * s[1]]);
  }
  lathe(b, cx, cz, [[R, 9.05], [R + .5, 9.05], [R + .5, 10.05], [R - .9, 10.05]], PALE, { sides: N });
  lathe(b, cx, cz, [[R + .38, 11.05], [R + .38, 11.12], [R + .3, 11.12]], FRAME, { sides: N }); lathe(d, cx, cz, [[R + .37, 10.6], [R + .37, 10.64]], FRAME, { sides: N });
  for (let i = 0; i < N * 2; i++) { const p = pt(i / N * Math.PI, R + .36, 10.05); addBox(i % 2 ? d : b, p[0] - .025, p[0] + .025, 10.05, 11.08, p[2] - .025, p[2] + .025, FRAME, 0, { top: false }); }
  lathe(b, cx, cz, [[R - 1, T - .45], [R + 1.9, T - .1], [R + 2.1, T + .2], [R + 1.9, T + .45], [4.4, T + 1.15], [4.4, T + 1.15]], PALE, { sides: N });
  for (let i = 0; i < N; i += 2) ribbon(d, [pt(i / N * Math.PI * 2, R + 1.85, T + .49), pt(i / N * Math.PI * 2, 4.4, T + 1.18)], .08, 0x999a94, { across: [-Math.sin(i / N * Math.PI * 2), 0, Math.cos(i / N * Math.PI * 2)] });
  // Roof lantern and mast.
  lathe(b, cx, cz, [[4.2, T + 1.1], [4.2, T + 2.3]], 0x6f8c96, { sides: 16, bucket: GLASS }); lathe(b, cx, cz, [[4.6, T + 2.3], [4.6, T + 2.6], [0, T + 3.3]], PALE, { sides: 16 }); tube(b, [[cx, T + 3.2, cz], [cx, T + 6, cz]], .06, 0xb5b9b8, { sides: 5 });
  // Entrance on the south front: canopy, doors and forecourt steps.
  addBox(b, -5.6, 1.8, 3.35, 3.75, 17.2, 21.4, PALE, 0, { bottom: true }); for (const x of [-5, 1.2]) tube(b, [[x, -1, 20.8], [x, 3.4, 20.8]], .13, FRAME, { sides: 7 });
  for (const x of [-4, -1.9, .2]) addBox(b, x - .2, x + .2, 3.28, 3.34, 19, 19.4, WARM, GLOW, { bottom: true, top: false });
  addBox(b, -6.4, 2.6, -2.5, y0, 16.9, 21.8, 0xa8a398); steps(b, -6.4, 2.6, 21.8, y0, 3, 1, 0xaeaa9e);
  for (let k = 0; k <= 4; k++) addBox(d, -4.6 + k * 1.1 - .04, -4.6 + k * 1.1 + .04, y0, 2.9, 17.75, 17.95, 0x565b5d); addBox(b, -4.6, -.2, 2.8, 3, 17.6, 17.98, 0x565b5d);
  // Lake terrace on the inner side with scopes, and roof plant on the wings.
  plant(L, -17, 6, 9.6, 4, 3.4, 1.4); plant(L, 6, -18, 9.6, 3.6, 3.6, 1.4);
  for (const [x, z] of [[14.6, 11.6], [15.8, 5], [15.4, -1]]) { tube(d, [[x, F, z], [x, F + 1.1, z]], .06, DARK); tube(d, [[x - .3, F + 1.15, z], [x + .45, F + 1.3, z]], .11, 0x4d7f95); }
  for (const [x, z] of [[-8.6, 23], [4.8, 23], [-15.8, 21.6]]) { addBox(b, x - .1, x + .1, -3, 3.4, z - .1, z + .1, DARK); addBox(b, x - .16, x + .16, 3.4, 3.75, z - .16, z + .16, WARM, GLOW); }
}
