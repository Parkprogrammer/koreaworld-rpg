// Chuncheon Bioindustry Foundation campus ("Bio Town"), Hupyeong-dong: research blocks and pilot plants on their mapped plans.
// Published: six centres on one 36,000 m2 site. Which block is which, storeys, fronts, links, yard and plant are estimated.
// The access road runs along the west side (-X); +Z is roughly south.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1999, emissive: [.78, .76, .62], rough: .5, metal: .12 });
const WHITE = '#dcdedb', GREY = '#a3abad', TEAL = '#3d7f7c', BRICK = '#a8795f', BASE = '#87837b', FRAME = '#5d686d', STEEL = '#b7bfc1', GLASS = '#47656f', ROOF = '#93968f', PAVE = '#aaa59a';
/** Panelled laboratory front inside face(): storeys of ribbon windows, sunshade blade and joints. */
const front = (w, h, st, { hex = WHITE, bay = 4.4, blade = true, lit = .28, base = BRICK, joint = true } = {}) => {
  const n = Math.max(1, Math.round(w / bay)), cw = w / n, fh = h / st; K.q([0, -4, 0], [w, -4, 0], [w, .4, 0], [0, .4, 0], BASE);
  for (let r = 0; r < st; r++) {
    const y = r * fh, s = r ? y + fh * .3 : .9, t = y + fh * .8, c = r ? hex : base; K.q([0, r ? y : .4, 0], [w, r ? y : .4, 0], [w, s, 0], [0, s, 0], c); K.q([0, t, 0], [w, t, 0], [w, y + fh, 0], [0, y + fh, 0], c, 1.02); K.q([0, t, -.2], [w, t, -.2], [w, t, 0], [0, t, 0], c, .45);
    for (let i = 0; i < n; i++) { const a = i * cw, e = a + cw, on = K.rng() < lit, q = [[a + .3, s, -.2], [e - .3, s, -.2], [e - .3, t, -.2], [a + .3, t, -.2]]; on ? K.glow(...q, '#c8c6aa', .45 + K.rng() * .25) : K.q(...q, GLASS, .75 + K.rng() * .5); for (const k of [.5]) { const x = lerp(a + .3, e - .3, k); K.q([x - .04, s, -.14], [x + .04, s, -.14], [x + .04, t, -.14], [x - .04, t, -.14], FRAME); } K.q([a - (i ? .3 : 0), s, 0], [a + .3, s, 0], [a + .3, t, 0], [a - (i ? .3 : 0), t, 0], c, .97); if (i === n - 1) K.q([e - .3, s, 0], [e, s, 0], [e, t, 0], [e - .3, t, 0], c, .97); }
    if (blade && r) K.box(0, w, t + .02, t + .1, 0, .55, STEEL, 'stb'); K.box(0, w, s - .08, s, -.2, .08, STEEL, 'st'); if (joint && r) K.box(0, w, y - .02, y + .02, 0, .015, GREY, 's');
  }
  K.box(-.1, w + .1, h, h + 1, -.25, .1, hex, 'ns'); K.box(-.15, w + .15, h + 1, h + 1.12, -.32, .18, STEEL, 'nst');
};
const box = (x0, x1, z0, z1, y, h, st, o = {}, skip = '') => { for (const [k, p, q] of [['s', [x0, z1], [x1, z1]], ['e', [x1, z1], [x1, z0]], ['n', [x1, z0], [x0, z0]], ['w', [x0, z0], [x0, z1]]]) if (!skip.includes(k)) K.face(p, q, y, w => front(w, h, st, { ...o, ...(o[k] ?? {}) })); K.box(x0, x1, y + h + .05, y + h + .1, z0, z1, ROOF, 't'); };
const core = (p, q, y, h, rows) => K.face(p, q, y, w => { K.curtain(w, h + 1.6, { cols: Math.round(w / 1.5), rows, lit: .35, tint: '#c3cfc6', frame: STEEL, glass: '#3f6a72' }); });
const ahu = (x, y, z, w = 3.4, d = 2.2, h = 1.7) => { K.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, '#aab0ae', 'nsewt'); for (let i = 0; i < 4; i++) K.box(x - w / 2 + .1, x + w / 2 - .1, y + .25 + i * .3, y + .36 + i * .3, z + d / 2, z + d / 2 + .04, '#646d70', 's'); K.cyl(x, z, y + h, y + h + .14, .7, .7, 10, '#4f585b'); };
const stack = (x, y, z, h) => { K.cyl(x, z, y, y + h, .24, .24, 8, STEEL); K.cyl(x, z, y + h * .8, y + h * .84, .32, .32, 8, FRAME); K.cyl(x, z, y, y + .7, .5, .3, 8, '#8f9899', { cap: false }); };
const canopy = (w, h, d) => { K.box(-w / 2, w / 2, h, h + .35, 0, d, WHITE, 'nsewtb'); for (const x of [-w / 2 + .3, w / 2 - .3]) K.cyl(x, d - .3, -.2, h, .12, .12, 8, STEEL, { cap: false }); for (const x of [-w / 5, w / 5]) K.glow([x - .4, h - .02, d / 2], [x + .4, h - .02, d / 2], [x + .4, h - .02, d / 2 + .3], [x - .4, h - .02, d / 2 + .3], '#fff2d6'); K.box(-w / 2 + .5, w / 2 - .5, 0, 2.7, .02, .3, '#3a5058', 's'); for (let i = 0; i <= 4; i++) { const x = lerp(-w / 2 + .5, w / 2 - .5, i / 4); K.box(x - .05, x + .05, 0, 2.7, .3, .38, STEEL, 'sew'); } K.box(-w / 2, w / 2, -1.4, .02, 0, d + .8, PAVE, 'sewt'); };

// main support centre: five storeys, glazed stair and entrance on the road side
{ const y = .6, h = 19.4; box(-32.6, -.1, 10.8, 30, y, h, 5, { bay: 5.4 }); core([-32.95, 15.6], [-32.95, 25.2], y, h, 11); K.box(-33, -30, y + h + 1, y + h + 1.75, 15.4, 25.4, WHITE, 'nsewt'); for (const z of [15.4, 25.2]) K.box(-33.05, -32.5, y, y + h + 1.7, z, z + .2, WHITE, 'nsw');
  K.in(-33, y, 20.4, -Math.PI / 2, () => canopy(8, 3.4, 4)); K.box(-17.5, 0, y, y + 8, 30, 34.2, GREY, 'sewt');
  K.face([-32.6, 30], [-17.5, 30], y + h - 1.4, w => K.sign('바이오타운', w / 2, 1.1, 1.05, .14, TEAL, { gap: .2 }));
  K.box(-22, -10, y + h + .1, y + h + 3.4, 14, 22, GREY, 'nsewt'); for (const x of [-28, -23.5]) ahu(x, y + h + .1, 26); ahu(-6, y + h + .1, 25); for (let i = 0; i < 3; i++) stack(-7 + i * 1.7, y + h + .1, 15, 3.4); }
// second centre with a south wing, five storeys, brick ground floor and teal end panels
{ const y = 1.7, h = 16; box(-35.5, .6, 37.4, 56.5, y, h, 4, { hex: '#d3cdc0', blade: false, bay: 5.7 }); K.box(-3, .7, y - 3, y + h + 1.6, 56.5, 64.9, TEAL, 'sewt'); for (let i = 0; i < 4; i++) K.box(-2.4, .1, y + 1.4 + i * 4, y + 3.2 + i * 4, 64.9, 64.93, '#3b5560', 's'); K.box(-35.9, -35.5, y, y + h + 1, 37.4, 41, TEAL, 'nsw'); K.in(-35.6, y, 47, -Math.PI / 2, () => canopy(6.5, 3.2, 3.4));
  for (const [x, z] of [[-29, 43], [-23, 43], [-17, 43], [-8, 50]]) ahu(x, y + h + .1, z); K.box(-22, -13, y + h, y + h + 3, 48, 54, '#c9c3b6', 'nsewt'); for (let i = 0; i < 5; i++) { const x = -33 + i * 2.1; K.q([x, y + h + .4, 55], [x + 1.95, y + h + .4, 55], [x + 1.95, y + h + 1.4, 53], [x, y + h + 1.4, 53], '#253a58'); } }
// glazed bridge between the two
K.box(-14, -9.5, 8.1, 8.5, 34, 37.6, WHITE, 'ewb'); for (const [p, q] of [[[-9.5, 37.4], [-9.5, 34.2]], [[-14, 34.2], [-14, 37.4]]]) K.face(p, q, 8.5, w => K.curtain(w, 3.2, { cols: 2, rows: 2, frame: STEEL })); K.box(-14.2, -9.3, 11.7, 12, 34, 37.6, WHITE, 'ewt');
// east research centre
{ const y = -.6, h = 17.2; box(24, 40, -2.5, 32.5, y, h, 4, { bay: 5.7, hex: '#d5d9d8' }); core([23.7, 10], [23.7, 18], y, h, 9); K.in(23.7, y, 14, -Math.PI / 2, () => canopy(6, 3.2, 3)); K.box(23.6, 27, y + h, y + h + 1.8, 9.8, 18.2, WHITE, 'nsewt'); for (const [x, z] of [[33, 3], [33, 9], [36, 24]]) ahu(x, y + h + .1, z); for (let i = 0; i < 4; i++) stack(28 + i * 1.6, y + h + .1, 28, 3); K.box(29, 38, y + h, y + h + 2.8, 13, 20, GREY, 'nsewt'); }
// low laboratory and pilot plants: profiled metal, shutters, tanks
{ const y = .7; box(15.6, 45, 52.6, 61.6, y, 11, 3, { bay: 6.4, blade: false, hex: '#cfd3d0' }); for (const x of [22, 30, 38]) ahu(x, y + 11.1, 57); }
const plant = (x0, x1, z0, z1, y, h, doors, side) => {
  for (const [k, p, q] of [['s', [x0, z1], [x1, z1]], ['e', [x1, z1], [x1, z0]], ['n', [x1, z0], [x0, z0]], ['w', [x0, z0], [x0, z1]]]) K.face(p, q, y, w => {
    const n = Math.round(w / 1.6); K.q([0, -4, 0], [w, -4, 0], [w, .8, 0], [0, .8, 0], BASE); for (let i = 0; i < n; i++) K.box(w * i / n, w * (i + .7) / n, .8, h, 0, .07, '#c2c9ca', 'se'); K.q([0, .8, 0], [w, .8, 0], [w, h, 0], [0, h, 0], '#9aa4a7'); K.box(-.1, w + .1, h - .1, h + .5, -.2, .16, TEAL, 'nstb');
    if (k === side) for (let i = 0; i < doors; i++) { const c = w * (i + .5) / doors; K.box(c - 2, c + 2, 0, 4.2, .07, .16, '#7e8a8e', 'sewt'); for (let j = 1; j < 8; j++) K.box(c - 1.9, c + 1.9, j * .5, j * .5 + .05, .16, .19, '#626d71', 's'); K.box(c - 2.4, c + 2.4, 4.5, 4.7, .1, 1.6, WHITE, 'nsewtb'); K.glow([c - .3, 4.9, .18], [c + .3, 4.9, .18], [c + .3, 5.15, .18], [c - .3, 5.15, .18], '#fff0cd'); }
  });
  const lx = x1 - x0 > z1 - z0, m = lx ? (z0 + z1) / 2 : (x0 + x1) / 2, r = h + 1.7, n = 12; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = i / n, e = (i + 1) / n; const P = (t, edge) => lx ? [lerp(x0 - .2, x1 + .2, t), y + (edge ? h + .3 : r), edge ? (s > 0 ? z1 + .2 : z0 - .2) : m] : [edge ? (s > 0 ? x1 + .2 : x0 - .2) : m, y + (edge ? h + .3 : r), lerp(z0 - .2, z1 + .2, t)]; const q = [P(a, 1), P(e, 1), P(e, 0), P(a, 0)]; K.q(...((s > 0) === lx ? q : q.reverse()), '#aeb7b8', i % 2 ? .92 : 1.04); }
  for (const e of [0, 1]) { const f = e ? 1 : -1; lx ? K.t([e ? x1 : x0, y + h, z0], [e ? x1 : x0, y + h, z1], [e ? x1 : x0, y + r, m], '#b5bdbe') : K.t([x0, y + h, e ? z1 : z0], [x1, y + h, e ? z1 : z0], [m, y + r, e ? z1 : z0], '#b5bdbe'); }
};
plant(60.5, 71, -5.4, 25, -1.2, 8.4, 3, 'w'); plant(4.8, 17, 63.4, 93, 1.8, 6.6, 3, 'e');
for (const [z, r, h] of [[-9.5, 1.4, 6.8], [-13, 1.4, 6.8], [-16.4, 1.1, 5.2]]) { K.cyl(63, z, -4, -.8, r + .4, r + .4, 14, BASE); K.cyl(63, z, -.8, h - 1, r, r, 14, '#ced4d4', { cap: false }); K.cyl(63, z, h - 1, h - .5, r, r * .4, 14, '#c2c9c9'); K.path([[63 + r, 1, z], [63 + r + .5, 1, z], [63 + r + .5, h - 1.5, z]], .1, .1, STEEL); }
// north factory building: long bar with a turned head
{ const y = .4, h = 19.6; box(-61.6, 2.4, -93, -80.4, y, h, 5, { bay: 6.4, hex: '#d6d3ca', blade: false }, 'e');
  const P = [[2.4, -80.4], [3.4, -115.5], [12.3, -103.8], [24.9, -113.3], [5.3, -138.9], [-7.1, -129.5], [-7.4, -93]].reverse(); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 11) K.face(p, q, y, w => front(w, h, 5, { bay: 6.4, hex: '#d6d3ca', blade: false })); });
  K.prism(P, y + h + .04, y + h + .1, ROOF, { sides: false }); core([-20, -80], [-10, -80], y, h, 11); K.box(-20.2, -9.8, y + h + 1, y + h + 1.7, -83, -79.9, WHITE, 'nsewt'); K.in(-15, y, -80, 0, () => canopy(8, 3.4, 4.2)); for (const x of [-54, -46, -38, -30]) ahu(x, y + h + .1, -87); K.box(-8, 0, y + h, y + h + 3, -92, -84, GREY, 'nsewt'); }
// forecourt: paving, parking lines, lawn, name wall at the gate, trees and lamps
K.box(-62, -4, -5, .42, -57, 4, PAVE, 'nsewt'); K.box(-58, -34, .42, .46, -50, -14, '#5f6366', 't'); for (let i = 0; i < 13; i++) for (const z of [-50, -20.5]) K.box(-57.5 + i * 1.92, -57.4 + i * 1.92, .46, .47, z, z + 5.4, '#dcddd6', 't');
K.box(-30, -7, .42, .6, -52, -12, '#b9b3a7', 'nsew'); K.box(-29.8, -7.2, .5, .62, -51.8, -12.2, '#64814a', 't'); for (let i = 0; i < 8; i++) K.box(-19.6, -17.4, .62, .66, -51 + i * 4.9, -47 + i * 4.9, PAVE, 't');
for (const [x, z, h] of [[-26, -47, 6.4], [-11, -44, 7], [-25.5, -33, 7.2], [-11.6, -29, 6.2], [-26, -18, 6.6], [-10.6, -16, 7.2]]) K.tree(x, .6, z, h, h * .28, { hex: '#567541', pine: h > 7 });
for (const [x, z] of [[-32, -44], [-32, -20], [-5.4, -32]]) { K.cyl(x, z, .4, 5, .09, .06, 7, FRAME, { cap: false }); K.box(x - .5, x + .5, 5, 5.12, z - .18, z + .18, FRAME, 'nsewt'); K.glow([x - .45, 4.98, z - .14], [x + .45, 4.98, z - .14], [x + .45, 4.98, z + .14], [x - .45, 4.98, z + .14], '#fff1d2'); }
K.in(-61, .42, -10, -Math.PI / 2, () => { K.box(-7, 7, 0, 2.4, -.35, .35, '#8f8a80', 'nsewt'); K.box(-7.2, 7.2, 2.4, 2.55, -.45, .45, STEEL, 'nsewtb'); K.sign('춘천바이오산업진흥원', 0, .85, .95, .38, '#f2f1ea', { gap: .24 }); K.box(-7.6, 7.6, 0, .4, .35, 1.6, '#5f7c47', 'sewt'); });
await K.save('tech-chuncheon-bio');
