// Chuncheon toll plaza at the end of the Jungang Expressway: full-width canopy over the mapped carriageways and the plaza office.
// The frame is the one the game's own toll gate uses (public/traffic-ext/toll-plazas.js), whose two booths stay on their islands below.
// Canopy and office plans follow the mapped footprints. Section, storeys, lane signals and signs are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 556, emissive: [.8, .8, .74], rough: .55, metal: .1 });
const WHITE = '#dfe3e2', GREY = '#9aa3a6', STEEL = '#b6bdbf', NAVY = '#27557f', GREEN = '#2f7a56', CON = '#b0aca1', CON_D = '#88847b', FRAME = '#596469', PANEL = '#d3d2c9', TAN = '#a98f74';
const X0 = -24.6, X1 = 26.8, Z = 10.6, LOW = 5.95, TOP = 7.7, SPAN = 12;
// space frame roof: two shallow wings meeting over the median, deep fascia, ribbed top
const rise = x => 1.75 * (Math.abs(x - 1.1) / 25.7) ** 1.5;
for (let i = 0; i < SPAN * 2; i++) {
  const a = lerp(X0, X1, i / (SPAN * 2)), e = lerp(X0, X1, (i + 1) / (SPAN * 2)), ya = TOP + rise(a), ye = TOP + rise(e);
  K.q([a, ya, Z], [e, ye, Z], [e, ye, -Z], [a, ya, -Z], WHITE, i % 2 ? .94 : 1.03); K.q([a, LOW, -Z], [e, LOW, -Z], [e, LOW, Z], [a, LOW, Z], '#aeb4b3', i % 2 ? .52 : .58);
  for (const s of [-1, 1]) {
    const f = (y0, y1a, y1e, z, hex, k = 1) => { const q = [[a, y0, s * z], [e, y0, s * z], [e, y1e, s * z], [a, y1a, s * z]]; K.q(...(s > 0 ? q : q.reverse()), hex, k); };
    f(LOW, ya, ye, Z, WHITE, .98); f(LOW - .12, LOW + .16, LOW + .16, Z + .12, NAVY); K.q([a, LOW + .16, s * Z], [e, LOW + .16, s * Z], [e, LOW + .16, s * (Z + .12)], [a, LOW + .16, s * (Z + .12)], NAVY);
    K.beam([a, ya + .06, s * (Z - .05)], [e, ye + .06, s * (Z - .05)], .3, .16, GREY); K.box(a - .025, a + .025, LOW + .16, ya, s > 0 ? Z : -Z - .05, s > 0 ? Z + .05 : -Z, GREY, 'nsew');
  }
  if (i % 2 === 0) K.box(a - .05, a + .05, Math.min(ya, ye), ya + .14, -Z, Z, GREY, 'ewt');
}
for (const [x, s] of [[X0, -1], [X1, 1]]) { const y = TOP + rise(x); K.box(Math.min(x, x + s * .14), Math.max(x, x + s * .14), LOW - .1, y + .1, -Z, Z, NAVY, 'nsewtb'); }
// ceiling lights
for (const x of [-20.5, -17.3, -14.6, -9.6, -6.8, -4, 4, 7.1, 10, 16.4, 19.4, 22.4]) for (const z of [-8.9, 8.9]) K.glow([x - .7, LOW - .015, z - .18], [x + .7, LOW - .015, z - .18], [x + .7, LOW - .015, z + .18], [x - .7, LOW - .015, z + .18], '#fbf7e6');

// islands in the mapped gaps between carriageways: kerbs, columns, noses, cushions
const isl = [[-12.05, 1.15], [.2, 2.4], [13.25, 1.8], [-23.1, 1.1], [25.2, 1.1]];
for (const [x, w] of isl) {
  K.box(x - w, x + w, -1.2, .34, -16, 16, CON, 'nsewt'); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) K.box(x + s * w - .02, x + s * w + .02, .02, .345, -16 + i * 2, -15 + i * 2, i % 2 ? '#d7b23e' : '#33383a', s > 0 ? 'e' : 'w');
  for (const z of [-8.4, 8.4]) { K.cyl(x, z, .3, LOW + .1, .34, .34, 12, WHITE, { cap: false }); K.cyl(x, z, .3, 1.35, .42, .42, 12, NAVY); K.cyl(x, z, LOW - .5, LOW, .38, .62, 12, GREY, { cap: false }); }
  for (const s of [-1, 1]) { const z = s * 14.6; K.cyl(x, z, .3, 1.35, .62, .62, 10, '#d8b23a'); for (const y of [.55, .95]) K.cyl(x, z, y, y + .16, .64, .64, 10, '#2f3335', { cap: false }); K.box(x - .5, x + .5, 1.35, 2.2, z - .04, z + .04, '#d8b23a', 'nsewt'); K.beam([x - .3, 1.45, z + s * .05], [x, 2.05, z + s * .05], .02, .12, '#2f3335'); K.beam([x + .3, 1.45, z + s * .05], [x, 2.05, z + s * .05], .02, .12, '#2f3335'); }
  // antenna mast and card pillar
  K.box(x - .22, x + .22, .34, 1.5, 5.6, 6.1, '#c8ccca', 'nsewt'); K.glow([x - .15, 1.05, 6.11], [x + .15, 1.05, 6.11], [x + .15, 1.35, 6.11], [x - .15, 1.35, 6.11], '#9fc7d6'); K.box(x - .07, x + .07, .34, 5.4, -10.05, -9.9, STEEL, 'nsew'); K.box(x - .5, x + .5, 5.1, 5.5, -10.4, -9.95, WHITE, 'nsewtb');
}
// median booth, larger than the two the game places
for (const [x, z] of [[.2, 0]]) {
  K.box(x - 1.2, x + 1.2, .34, 1.35, z - 2.6, z + 2.6, WHITE, 'nsew'); K.box(x - 1.14, x + 1.14, 1.35, 2.5, z - 2.54, z + 2.54, '#3d5662', 'nsew'); K.box(x - 1.45, x + 1.45, 2.5, 2.8, z - 2.9, z + 2.9, NAVY, 'nsewtb'); for (const a of [-1.17, 1.17]) for (const b of [-2.56, -.9, .9, 2.56]) K.box(x + a - .06, x + a + .06, 1.35, 2.5, z + b - .06, z + b + .06, WHITE, 'nsew'); K.glow([x - .8, 2.48, z - 1.8], [x + .8, 2.48, z - 1.8], [x + .8, 2.48, z + 1.8], [x - .8, 2.48, z + 1.8], '#fff0cf');
}
// lane signals and name on both fascias
for (const s of [-1, 1]) K.in(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
  const lanes = [-19.3, -15.3, -8.8, -4.9, 5, 9, 17.4, 21.4].map(x => x * s).sort((a, b) => a - b), z = Z + .13;
  lanes.forEach((x, i) => {
    const open = x * s * s > 0 ? x > 0 : false, hi = i % 2 === 0; K.box(x - .62, x + .62, LOW + .28, LOW + 1.5, Z, z + .12, '#23282b', 'nsewtb'); const c = LOW + .89, y = z + .13;
    if (open) { const G = '#7fe0a0'; K.glow([x - .1, c - .02, y], [x + .1, c - .02, y], [x + .1, c + .42, y], [x - .1, c + .42, y], G); K.glow([x - .4, c, y], [x, c - .42, y], [x + .001, c - .42, y], [x + .4, c, y], G); }
    else for (const d of [-1, 1]) K.glow([x - .4 * d - .07, c - .4, y], [x - .4 * d + .07, c - .4, y], [x + .4 * d + .07, c + .4, y], [x + .4 * d - .07, c + .4, y], '#ff7a62');
    if (hi) { K.box(x + .85, x + 3.1, LOW + .4, LOW + 1.35, Z, z + .04, NAVY, 'nsewtb'); K.sign('전용', x + 1.98, LOW + .57, .62, z + .06, '#f3f5f1', { glow: true, gap: .2 }); }
  });
  K.in(1.1 * s, 0, 0, 0, () => { K.box(-3.1, 3.1, LOW + .3, LOW + 2.75, Z, Z + .3, GREEN, 'nsewtb'); K.box(-3.2, 3.2, LOW + .2, LOW + .3, Z, Z + .34, WHITE, 'nsewb'); K.sign('춘천', 0, LOW + .72, 1.6, Z + .32, '#f7faf5', { glow: true, gap: .26 }); });
});
// approach sign gantries, clear of the lanes
for (const [z, s] of [[-52, -1], [52, 1]]) {
  for (const x of [-26, 28.6]) { K.cyl(x, z, -4, 7.6, .24, .18, 8, STEEL); K.box(x - .6, x + .6, -3, .35, z - .6, z + .6, CON, 'nsewt'); }
  for (const [y, d] of [[7.4, -.45], [7.4, .45], [6.4, 0]]) K.beam([-26, y, z + d], [28.6, y, z + d], .13, .13, STEEL); for (let i = 0; i < 22; i++) { const a = lerp(-26, 28.6, i / 22), e = lerp(-26, 28.6, (i + 1) / 22); K.beam([a, i % 2 ? 7.4 : 6.4, z], [e, i % 2 ? 6.4 : 7.4, z], .07, .07, STEEL); }
  K.in(1.3, 0, z, s > 0 ? 0 : Math.PI, () => { for (const [x, t, hex] of [[-14, '하이패스', NAVY], [0, '요금소', GREEN], [14, '일반', GREEN]]) { K.box(x - 4.6, x + 4.6, 5.9, 8.3, .5, .62, hex, 'nsewtb'); for (const [y0, y1] of [[5.98, 6.05], [8.15, 8.22]]) K.box(x - 4.5, x + 4.5, y0, y1, .62, .63, WHITE, 's'); K.sign(t, x, 6.45, 1.3, .64, '#f4f7f2', { glow: true, gap: .22 }); } });
}

// plaza office east of the lanes, on ground that falls away
K.in(51.9, -1, -19.7, 0, () => {
  const a = -10.4, e = 10.4, n = -13.6, s = 13.6, F = 3.8, H = 8.1;
  K.box(a - 6, e + 1.4, -8, 0, n - 1.4, s + 1.4, CON_D, 'nsew'); K.box(a - 6, e + 1.4, -.1, 0, n - 1.4, s + 1.4, CON, 't');
  const wall = (p, q, cols, o = {}) => K.face(p, q, 0, w => { K.windows(w, H - .3, { base: .3, cols, rows: 2, hex: PANEL, winW: .7, sill: .3, head: .22, depth: .22, lit: .35, frame: '#e4e7e5', trim: '#e6e5de', ...o }); K.box(0, w, 0, .3, -.1, .08, CON_D, 'st'); K.box(0, w, F + .15, F + .5, 0, .1, TAN, 'stb'); K.box(-.2, w + .2, H, H + 1, -.3, .18, TAN, 'nstew'); K.box(-.28, w + .28, H + 1, H + 1.12, -.38, .26, '#e6e5de', 'nstew'); });
  wall([a, s], [e, s], 5); wall([e, s], [e, n], 7); wall([e, n], [a, n], 5); wall([a, n], [a, -4], 3); wall([a, 4], [a, s], 3);
  K.face([a - .6, -4], [a - .6, 4], 0, w => { K.curtain(w, H + .4, { cols: 5, rows: 5, lit: .4, tint: '#d2d0bd', frame: STEEL }); K.box(2.6, 5.4, .02, 2.7, .1, .35, STEEL, 'sewt'); for (const x of [2.75, 4.05]) K.box(x, x + 1.2, .1, 2.55, .35, .38, '#2f454f', 's'); });
  K.box(a - .7, a, 0, H + 1.5, -4.2, -4, WHITE, 'nsewt'); K.box(a - .7, a, 0, H + 1.5, 4, 4.2, WHITE, 'nsewt'); K.box(a - .7, a + 3, H + .4, H + 1.5, -4.2, 4.2, WHITE, 'nsewt'); K.box(a - 3.6, a - .6, 3, 3.3, -3, 3, WHITE, 'nsewtb'); for (const z of [-2.6, 2.6]) K.cyl(a - 3.3, z, 0, 3, .11, .11, 8, STEEL, { cap: false });
  K.face([a - .7, -4], [a - .7, 4], H + .5, w => K.sign('춘천영업소', w / 2, .12, .78, .04, NAVY, { gap: .25 }));
  K.box(a, e, H + .15, H + .2, n, s, '#8f938c', 't'); for (const [x, z] of [[-5, -8], [3, -8], [5, 6]]) { K.box(x - 1.2, x + 1.2, H + .2, H + 1.7, z - .9, z + .9, '#a8aeac', 'nsewt'); K.cyl(x, z, H + 1.7, H + 1.85, .6, .6, 10, '#535b5e'); }
  for (let i = 0; i < 4; i++) { const x = -6 + i * 3.4; K.q([x, H + .5, 11], [x + 3, H + .5, 11], [x + 3, H + 1.7, 9], [x, H + 1.7, 9], '#263a55'); K.box(x, x + 3, H + .2, H + 1.7, 8.95, 9, FRAME, 'n'); }
  K.cyl(-7, 9, H, H + 9, .16, .07, 8, STEEL); for (let i = 0; i < 3; i++) K.box(-7.5, -6.5, H + 5 + i * 1.3, H + 5.1 + i * 1.3, 8.9, 9.1, STEEL, 'nsewtb'); K.cyl(-6.4, 9, H + 6.4, H + 7.4, .35, .35, 8, WHITE);
  K.steps(-1.6, 1.6, 0, 0, 0, .01, CON, { n: 1 });
  for (const z of [-12, -8.4, 8.6, 12.2]) { K.box(a - 5.4, a - 2.2, 0, .3, z - 1.4, z + 1.4, '#b8b2a6', 'nsew'); K.box(a - 5.3, a - 2.3, .2, .32, z - 1.3, z + 1.3, '#5d7a47', 't'); K.cyl(a - 3.8, z, .3, 1.2, .8, .6, 7, '#557340'); }
  for (let i = 0; i < 3; i++) K.cyl(a - 5, -2.4 + i * 2.4, 0, 8, .06, .035, 7, STEEL);
});
// high masts on the verge
for (const [x, z] of [[-31, 24], [34, 24], [-31, -26]]) { K.cyl(x, z, -4, 22, .3, .12, 8, STEEL, { cap: false }); K.cyl(x, z, 21.4, 21.7, .9, .9, 10, FRAME); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, p = x + Math.cos(a) * 1.15, q = z + Math.sin(a) * 1.15; K.box(p - .28, p + .28, 21.35, 21.65, q - .28, q + .28, FRAME, 'nsewt'); K.glow([p - .24, 21.33, q - .24], [p + .24, 21.33, q - .24], [p + .24, 21.33, q + .24], [p - .24, 21.33, q + .24], '#fff4dc'); } }
await K.save('toll-chuncheon-ic');
