// National university hospital in Jinju. Podium on the mapped outline with two ward slabs and a lift core on it.
// Frame: s runs along the north slab toward the street (east), t toward the south.
import { addBox, edge, ringArea, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { place } from './timber.mjs';
import { bands, curtain, fin, panels, parapet, plant, rect, walls } from './modern.mjs';

const A = Math.atan2(.37, .93), CREAM = 0xcfc5b2, PALE = 0xd5d0c4, BROWN = 0x9f917f, STONE = 0x9c968b, PANE = 0x587080, FRAME = 0xc3c7c7, low = -5;
export const FRAME_OF = { x: -28, z: -41, ry: -A };

export function hospital(L) {
  place(L, FRAME_OF, L => {
    const { b, d } = L, F = 3.8, base = .3, P = base + 3 * 4.2;
    // Podium, three storeys, following the mapped outline squared to its own grid.
    const pod = [[-16.4, -17.5], [0, -17.5], [0, 0], [65, 0], [65, 28], [77.5, 28], [77.5, 45], [74.4, 45], [74.4, 69.5], [57, 69.5], [57, 81], [35.5, 81], [35.5, 56.5], [21.5, 56.5], [21.5, 18], [-16.4, 18]];
    walls(pod, (e, i) => {
      if (i === 3) return;
      bands(L, e, { y0: base, floors: 3, h: 4.2, low, bay: 4.2, band: 1.5, wall: i > 4 && i < 8 ? PALE : CREAM, pier: BROWN, pierW: .7, out: .22, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c * 7 + f * 3 + i) % 5 === 0 });
      fin(b, e, 0, e.len, low, 1.1, 0, .28, STONE);
    });
    parapet(b, pod, P, 1, PALE);
    // Ward slabs above the podium: tan end walls, cream floor bands, punched windows.
    const ward = (s0, s1, t0, t1, n, seed) => {
      const top = P + n * F;
      walls(rect(s0, s1, t0, t1), (e, i) => {
        if (i % 2) { panels(L, e, 0, e.len, P, top, BROWN, { w: 2.8, h: F / 2, joint: 0x857361 }); const m = e.len / 2;
          e.quad(b, m - 1.1, m + 1.1, P + .9, top - .8, .05, PANE, GLASS); for (let f = 1; f < n; f++) fin(b, e, m - 1.1, m + 1.1, P + f * F - .5, P + f * F + .9, .05, .16, CREAM); fin(d, e, m - .05, m + .05, P + .9, top - .8, .05, .14, FRAME);
          for (const q of [.3, e.len - 1.5]) fin(b, e, q, q + 1.2, P, top, 0, .2, CREAM); return; }
        bands(L, e, { y0: P, floors: n, h: F, low: P, bay: 3.95, band: 1.55, wall: CREAM, pier: CREAM, pierW: 1.15, out: .14, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => (c * 5 + f * 7 + c * f + seed) % 5 === 0 });
        // Every third pier stands forward the full height.
        const k = Math.round(e.len / 3.95), w = e.len / k; for (let c = 0; c <= k; c += 3) fin(b, e, Math.max(0, c * w - .45), Math.min(e.len, c * w + .45), P, top, .14, .5, BROWN);
        fin(b, e, 0, e.len, top - .5, top + .2, .1, .62, PALE);
      });
      parapet(b, rect(s0, s1, t0, t1), top, 1.3, PALE); return top;
    };
    const tn = ward(-14, 64, .8, 17.2, 7, 1), ts = ward(23, 73.6, 45.8, 62.4, 7, 4);
    // Lift and stair core joining the slabs, taller, glazed toward the street.
    const core = rect(36, 55, 17.2, 45.8), tc = tn + 4.6;
    walls(core, (e, i) => { if (i % 2 === 0) { panels(L, e, 0, e.len, tn, tc, PALE, { w: 3.1, h: 1.5 }); return; }
      panels(L, e, 0, e.len, P, tc, PALE, { w: 3.2, h: 1.9 }); const m = e.len / 2; curtain(L, e, m - 5.4, m + 5.4, P + .8, tn + 2.6, { step: 1.8, rows: 12, depth: -.12, glass: 0x5d7f8c, frame: FRAME, major: 3, lit: (c, r) => (c * 3 + r * 5) % 11 === 0, glow: 0xb9b19c }); });
    parapet(b, core, tc, .9, PALE);
    // Blank sign fields: a blue panel with a plain white cross on the core and the slab end.
    const sign = (e, s, y, r) => { e.bar(b, s - r, s + r, y, y + 2 * r, 0, .25, 0x3a6a84); e.bar(b, s - r * .22, s + r * .22, y + r * .35, y + r * 1.65, .25, .33, 0xdedbd2); e.bar(b, s - r * .65, s + r * .65, y + r * .78, y + r * 1.22, .25, .32, 0xdedbd2); };
    walls(rect(23, 73.6, 45.8, 62.4), (e, i) => { if (i === 1) sign(e, 3.9, ts - 5.4, 2); }); walls(core, (e, i) => { if (i === 1) sign(e, e.len / 2 - 9.5, tc - 6, 2.2); });
    // Entrance hall in the recess on the street side: tall glass between the two projections.
    const hall = [[65, 0], [76, 0], [76, 28], [65, 28]], H = 9.4;
    walls(hall, (e, i) => { if (i > 1) return; e.quad(b, 0, e.len, low, base, .05, STONE); curtain(L, e, 0, e.len, base, H - 1, { step: 2.33, rows: 4, depth: .1, glass: 0x5e7e8a, frame: FRAME, major: 2, lit: (c, r) => r === 0 && c % 3 !== 1 || r === 2 && c % 4 === 0, glow: 0xc9bd9f }); fin(b, e, 0, e.len, H - 1, H + .9, -.1, .5, PALE); fin(b, e, 0, e.len, 4.25, 4.75, -.1, .3, PALE); });
    slab(b, hall, H, 0x9c9d99);
    addBox(b, 76, 88, 4.6, 5.3, 3, 25, PALE, 0, { bottom: true }); addBox(b, 88, 88.08, 4.75, 5.15, 3, 25, 0x3a6a84);
    for (const s of [80, 86.6]) for (const t of [4.6, 14, 23.4]) addBox(b, s - .32, s + .32, -2, 4.6, t - .32, t + .32, CREAM, 0, { top: false });
    for (const s of [79, 83.4]) for (const t of [8, 14, 20]) addBox(b, s - .5, s + .5, 4.52, 4.58, t - .5, t + .5, 0xf0e2c0, GLOW, { bottom: true, top: false });
    addBox(b, 76, 80.5, -2, .16, 2, 26, 0xaaa69b); for (let i = 1; i < 12; i++) addBox(d, 76.1, 80.4, .16, .172, 2 + i * 2, 2.05 + i * 2, 0x7f7b72);
    for (let i = 0; i < 11; i++) addBox(d, 80.0, 80.3, .16, .175, 2.6 + i * 2.2, 3.9 + i * 2.2, 0xb59a50);
    for (const t of [10.5, 14, 17.5]) { addBox(b, 76.05, 77.6, .16, 3, t - 1.3, t + 1.3, 0x6d8791, GLASS); addBox(d, 76, 77.7, 2.9, 3.1, t - 1.4, t + 1.4, FRAME); for (const q of [-1.3, 0, 1.3]) addBox(d, 77.58, 77.66, .16, 2.9, t + q - .05, t + q + .05, FRAME); }
    for (let i = 0; i < 6; i++) addBox(d, 84.2, 84.4, .0, .9, 3.5 + i * 4, 3.7 + i * 4, 0x7b8083);
    // Emergency entrance on the south projection with a red edged canopy.
    addBox(b, 74.4, 83, 4.1, 4.7, 52, 64, PALE, 0, { bottom: true }); addBox(b, 83, 83.08, 4.2, 4.6, 52, 64, 0xa3473d); for (const t of [53, 63]) addBox(b, 81.6, 82.1, -2, 4.1, t - .25, t + .25, CREAM, 0, { top: false }); addBox(b, 74.6, 74.72, .4, 3.4, 55, 61, 0xd8ccb0, GLOW);
    for (let i = 0; i <= 4; i++) addBox(d, 74.72, 74.8, .4, 3.4, 54.95 + i * 1.5, 55.05 + i * 1.5, FRAME);
    // Roofs: machine rooms, cooling units, ducts, guard rails.
    for (const [s, t, y, w, l, h] of [[-6, 9, tn, 7, 7, 3], [14, 9, tn, 9, 6, 2.4], [28, 54, ts, 6, 8, 2.6], [64, 54, ts, 8, 7, 3], [45.5, 30, tc, 10, 14, 2.2], [48, 72, P, 9, 7, 2.6], [28, 36, P, 6, 12, 2.4], [-9, -9, P, 6, 9, 2.2], [66, 36, P, 9, 7, 2]]) plant(L, s, t, y, w, l, h);
    for (const [s0, s1, t, y] of [[20, 34, 9, tn], [36, 58, 54, ts], [6, 11, 9, tn]]) { addBox(b, s0, s1, y + .5, y + 1.3, t - .5, t + .5, 0xa2a4a1, 0, { bottom: true }); for (let s = s0 + 1; s < s1; s += 3) addBox(d, s, s + .2, y, y + .5, t - .5, t + .5, 0x7f8280); }
  });
}
