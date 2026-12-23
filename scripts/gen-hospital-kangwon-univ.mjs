// Kangwon National University Hospital, Chuncheon: the ward tower and three lower wings round a west forecourt.
// Plans, heights and the turn of the site follow the mapped footprints; elevations, storeys and roof plant are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1562, emissive: [.8, .74, .56], rough: .6, metal: .06 });
const IVORY = '#d6d0c3', PALE = '#e2dfd6', TAN = '#b39c80', BASE = '#8f897e', FRAME = '#6b757a', GLASS = '#48616e', DARK = '#36424a', ROOF = '#96988f', STEEL = '#b9bfc0', PAVE = '#aaa499';

/** Ring of walls over a clockwise plan (seen from above, z down): ribbon windows by bay and storey. */
function block(plan, floor, h, storeys, { hex = IVORY, bay = 7.2, band = PALE, lit = .24, glaze = () => false, parapet = 1.1, plain = () => false, pier = 0 } = {}) {
  const fh = h / storeys;
  plan.forEach((p, e) => {
    const q = plan[(e + 1) % plan.length];
    K.face(p, q, floor, w => {
      const n = Math.max(1, Math.round(w / bay)), cw = w / n;
      K.q([0, -6, 0], [w, -6, 0], [w, .5, 0], [0, .5, 0], BASE);
      if (plain(e)) { for (let r = 0; r < storeys; r++) K.q([0, r * fh + (r ? 0 : .5), 0], [w, r * fh + (r ? 0 : .5), 0], [w, (r + 1) * fh, 0], [0, (r + 1) * fh, 0], hex, .97 + (r % 2) * .05); }
      else if (glaze(e)) K.curtain(w, h - .5, { base: .5, cols: Math.round(w / 2.4), rows: storeys * 2, lit: .3, glass: GLASS, frame: STEEL, fin: .14, tint: '#c6cdbd' });
      else for (let r = 0; r < storeys; r++) {
        const y0 = r * fh + (r ? 0 : .5), a0 = r * fh + (r ? fh * .3 : .75), a1 = (r + 1) * fh - fh * .19, y1 = (r + 1) * fh;
        K.q([0, y0, 0], [w, y0, 0], [w, a0, 0], [0, a0, 0], r ? hex : TAN, r % 2 ? 1 : .97); K.q([0, a1, 0], [w, a1, 0], [w, y1, 0], [0, y1, 0], r ? hex : TAN);
        K.q([0, a1, -.24], [w, a1, -.24], [w, a1, 0], [0, a1, 0], hex, .42); K.box(0, w, a0 - .09, a0, -.24, .08, band, 'st');
        for (let i = 0; i < n; i++) {
          const a = i * cw, c = a + cw, g = [[a + .45, a0, -.24], [c - .45, a0, -.24], [c - .45, a1, -.24], [a + .45, a1, -.24]];
          if (K.rng() < lit) K.glow(...g, '#cbbf9c', .42 + K.rng() * .3); else K.q(...g, GLASS, .75 + K.rng() * .5);
          for (const x of [a + cw * .5]) K.q([x - .045, a0, -.18], [x + .045, a0, -.18], [x + .045, a1, -.18], [x - .045, a1, -.18], FRAME);
          K.q([a - .45 * (i > 0), a0, 0], [a + .45, a0, 0], [a + .45, a1, 0], [a - .45 * (i > 0), a1, 0], r ? hex : TAN, .95); if (i === n - 1) K.q([c - .45, a0, 0], [c, a0, 0], [c, a1, 0], [c - .45, a1, 0], r ? hex : TAN, .95);
        }
      }
      if (pier) for (let i = 0; i <= n; i += pier) K.box(i * cw - .28, i * cw + .28, .5, h, 0, .26, band, 'sew');
      K.box(-.12, w + .12, h, h + parapet, -.3, .12, hex, 'ns'); K.box(-.2, w + .2, h + parapet, h + parapet + .16, -.4, .22, band, 'nst');
    });
  });
  K.prism(plan, floor + h + .1, floor + h + .15, ROOF, { sides: false });
}
const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const plant = (x, y, z, w, h, d) => { K.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, '#a9aca6', 'nsewt'); for (let i = 0; i < 4; i++) K.box(x - w / 2 + .1, x + w / 2 - .1, y + h * (.18 + i * .19), y + h * (.26 + i * .19), z + d / 2, z + d / 2 + .05, '#666e70', 's'); K.cyl(x, z, y + h, y + h + .15, Math.min(w, d) * .3, Math.min(w, d) * .3, 10, '#525a5d'); };

// ward tower with a stepped south-east corner, eight storeys
const W = 2.6, HW = 29.4;
block([[52.4, 95], [98, 94.6], [98, 79.6], [103.8, 79.6], [103.8, 60.6], [86.6, 60.6], [86.6, 10.6], [52.4, 10.6]], W, HW, 8, { lit: .3, plain: e => e === 1 || e === 3, pier: 2, glaze: e => e === 5 && false });
for (const x of [52.3]) K.face([x, 62], [x, 78], W, w => { K.box(0, w, 0, HW + 2.2, 0, 1.1, PALE, 'sewt'); K.in(0, 0, 1.1, 0, () => { K.curtain(w - 1.6, HW - 3, { base: 4, cols: 6, rows: 16, lit: .3, glass: '#40606f', frame: STEEL }); }); });
K.prism(rect(60, 82, 38, 60), W + HW, W + HW + 4.2, PALE, { top: ROOF }); K.prism(rect(64, 80, 66, 86), W + HW, W + HW + 3.4, IVORY, { top: ROOF });
for (const [x, z] of [[58, 18], [66, 18], [74, 18], [82, 18], [58, 28], [66, 28], [90, 68], [90, 86]]) plant(x, W + HW + .15, z, 4.4, 2, 3.2);
// name and cross-free health mark on the tower head
K.face([60, 38], [60, 60], W + HW, w => { K.sign('강원대학교병원', w / 2, 1.15, 2.3, .2, '#eef3ef', { glow: true, gap: .22 }); });
K.face([82, 38], [60, 38], W + HW, w => { K.sign('강원대학교병원', w / 2, 1.15, 2.3, .2, '#eef3ef', { glow: true, gap: .22 }); });
K.box(59.85, 60, W + HW + .7, W + HW + 3.9, 38, 60, '#2d5f7f', 'w'); K.box(60, 82, W + HW + .7, W + HW + 3.9, 37.85, 38, '#2d5f7f', 'n');

// outpatient wing: long bar and cross bar, five storeys
const O = -.3, HO = 20;
block([[-42.4, 8.4], [-17.6, 8.4], [-18, 75.1], [1.2, 75.2], [1.8, 9.6], [34.3, 9.7], [34.3, .2], [28.4, .2], [28.4, -5.4], [20.4, -5.4], [20.4, -17.9], [-42.4, -17.9]], O, HO, 5, { glaze: e => e === 0, plain: e => e === 5 || e === 6 || e === 7, lit: .28 });
for (const [x, z] of [[-34, -10], [-26, -10], [-14, -9], [-6, -9], [8, -10], [-8, 26], [-8, 40], [-8, 56]]) plant(x, O + HO + .15, z, 5, 1.9, 3.4);
K.prism(rect(-24, -12, -4, 7), O + HO, O + HO + 3.8, PALE, { top: ROOF });
// diagnostic block between the wing and the tower, three storeys, and glazed links at both ends
block([[18.2, 81], [45.6, 81], [46.6, 13.8], [19.4, 13.8]], 0, 13.2, 3, { hex: '#c9c1b2', lit: .22, plain: e => e === 1, bay: 5 });
for (const [x, z] of [[25, 24], [33, 24], [40, 24], [25, 44], [33, 44], [40, 60], [26, 68]]) plant(x, 13.35, z, 4.6, 1.7, 3);
for (const [x0, x1, z0, z1, y0, y1] of [[1.4, 18.6, 40, 46, 4.2, 11.6], [45.9, 52.4, 34, 42, 4, 12.4]]) { for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z0], [x0, z0]]]) K.face(p, q, y0, w => K.curtain(w, y1 - y0, { cols: Math.round(w / 2), rows: 4, lit: .35, frame: STEEL })); K.box(x0, x1, y1, y1 + .4, z0 - .3, z1 + .3, PALE, 'nst'); K.box(x0, x1, y0 - .5, y0, z0 - .2, z1 + .2, PALE, 'nsb'); }
// south wing, four storeys
block([[-11.2, 155.2], [9, 154.4], [9, 142.8], [15.8, 142.6], [15.8, 134.6], [27, 134], [26, 94.2], [-13, 95.8]], -4.2, 16.4, 4, { hex: '#cdc4b4', band: TAN, plain: e => e === 1 || e === 3, lit: .22 });
for (const [x, z] of [[-4, 108], [6, 108], [16, 108], [-2, 128], [8, 128]]) plant(x, 12.35, z, 4.4, 1.8, 3.2);
K.prism(rect(-2, 12, 112, 122), 12.2, 15.6, PALE, { top: ROOF });

// main entrance on the forecourt: deep canopy, revolving drum, drive and planting
const G = -1.4;
K.box(-42, -18.1, -7, G, 8.5, 34, PAVE, 'swt'); K.box(-42.2, -18.1, G + 5, G + 5.7, 9, 24, PALE, 'nsewtb'); K.box(-42.3, -18, G + 5.7, G + 5.85, 8.9, 24.2, TAN, 'nswt');
for (const x of [-40.6, -33.2, -25.8]) for (const z of [14.5, 22.6]) { K.cyl(x, z, G, G + 5, .38, .38, 12, PALE, { cap: false }); K.cyl(x, z, G, G + .5, .52, .52, 12, BASE); }
for (let i = 0; i < 5; i++) for (const z of [12, 18.6]) K.glow([-39.4 + i * 4.4, G + 4.98, z], [-37.6 + i * 4.4, G + 4.98, z], [-37.6 + i * 4.4, G + 4.98, z + .4], [-39.4 + i * 4.4, G + 4.98, z + .4], '#fff2d4');
K.cyl(-30, 9.4, G, G + 3, 2, 2, 16, '#59717c', { cap: false }); K.cyl(-30, 9.4, G + 3, G + 3.35, 2.15, 2.15, 16, STEEL); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; K.box(-30 + Math.cos(a) * 2.02 - .05, -30 + Math.cos(a) * 2.02 + .05, G, G + 3, 9.4 + Math.sin(a) * 2.02 - .05, 9.4 + Math.sin(a) * 2.02 + .05, STEEL, 'nsew'); }
K.face([-42.2, 24.2], [-18, 24.2], G, w => K.sign('본관', w / 2, 5.12, .5, .02, '#2d5f7f', { gap: .3 }));
K.face([-18.05, 34], [-18.03, 62], O, w => { K.box(4, w - 4, -.2, 3.6, 0, 3.4, '#52646d', 'sew'); K.box(3.4, w - 3.4, 3.6, 4.1, 0, 4, PALE, 'sewtb'); K.box(8, w - 8, 4.1, 5.2, 3.4, 3.6, '#b23a34', 'nsewt'); K.sign('응급의료센터', w / 2, 4.28, .72, 3.64, '#ffffff', { glow: true, gap: .24 }); for (let i = 0; i < 5; i++) K.box(5 + i * 4, 5.14 + i * 4, -.2, 3.6, 3.4, 3.5, STEEL, 'sew'); });
for (const [a, e, z0, z1] of [[-41.4, -34, 27, 33.4], [-31, -23.6, 27, 33.4]]) { K.box(a, e, G, G + .45, z0, z1, '#b9b3a6', 'nsewt'); K.box(a + .3, e - .3, G + .45, G + .5, z0 + .3, z1 - .3, '#5f7d47', 't'); for (let i = 0; i < 5; i++) K.cyl(a + 1 + i * 1.35, z1 - 1, G + .4, G + 1.2, .6, .45, 7, i % 2 ? '#547240' : '#648049'); K.tree((a + e) / 2, G + .4, z0 + 2.4, 5.6, 1.7, { hex: '#557642' }); }
await K.save('hospital-kangwon-univ');
