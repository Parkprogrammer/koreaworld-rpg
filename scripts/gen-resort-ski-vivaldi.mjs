// Ski base of the Vivaldi resort in Hongcheon: the row of tall condominium blocks along the foot of the runs with the
// ski house hall and a gondola. Evidence and estimates: contributions/assets/resort-ski-vivaldi.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-300, -300, 50, 12, [1260, 989, 960, 934, 804, 710, 505, 539, 470, 346, 172, -39, 1174, 942, 814, 836, 745, 511, 307, 168, 151, 42, 45, -28, 1082, 837, 707, 653, 592, 416, 233, -17, -85, -84, -60, -62, 984, 816, 517, 483, 507, 401, 104, -95, -115, -95, -82, -73, 906, 703, 555, 413, 330, 224, 17, -82, -93, -93, -72, -88, 959, 812, 665, 374, 223, 79, -46, -72, -67, -77, -73, -78, 951, 840, 636, 386, 192, -37, 0, 48, -22, -72, -73, -81, 793, 697, 464, 239, 44, -79, 26, 27, -87, -68, -72, -89, 646, 492, 257, 64, -41, -62, 35, -9, -66, -39, -40, -67, 535, 356, 145, -46, -22, 24, -2, -74, -31, -37, -23, -37, 569, 374, 182, -22, -31, -13, -42, -52, -62, -72, -30, 3, 797, 554, 364, 167, 28, -31, -41, -54, -68, -63, -50, -5, 927, 713, 590, 426, 155, 14, 3, -14, -35, -7, 59, 98]);
const s = new Resort('resort-ski-vivaldi', { seed: 6455, emissive: [.92, .68, .38] }), P = l => l.map(([x, z]) => [x + 80, z + 90]);
const ivory = '#e6dcc4', peach = '#cda27c', stone = '#93887a', roof = '#7d4a3a', green = '#4c6d60', frame = '#5d5f5e';
// Condominium blocks: balconied slabs, taller stair towers and hipped tile coloured crowns.
const east = P([[-19.9, -148], [-2.6, -168.6], [13.3, -155.5], [27.5, -158.1], [36.5, -147.2], [-.3, -96.7], [-12.3, -106.2], [-39.2, -74.2], [-56.7, -89.2]]), west = P([[-78.6, -65.1], [-69.5, -60.7], [-60.5, -49.5], [-94.6, -5.4], [-140.1, 44.3], [-152.6, 37.2], [-158.5, 29], [-104.7, -46.2], [-99, -41.2]]);
for (const [plan, y, h] of [[east, -4, 42], [west, -2, 62]]) {
  s.block(plan, { y, skirt: 9, h, ground: 5.4, floor: 3.1, wall: ivory, base: stone, trim: '#f2ebdb', accent: peach, bay: 11.5, lit: .15, short: 12 });
  s.mansard(plan, y + h, { out: 1.8, run: 5, rise: 6.4, color: roof, pitch: 5 });
}
// Projecting stair bays with gabled tops break the long fronts facing the runs.
const bay = (a, b, t, y, h, w) => { const [[ax, az], [bx, bz]] = P([a, b]); s.at(ax + (bx - ax) * t, y, az + (bz - az) * t, Math.atan2(-(bz - az), bx - ax), () => { s.box(0, -8, 1.2, w, h + 1.6, 4.4, peach, { skip: 'b', top: false }); for (let k = 0; k < Math.round(h / 6.2); k++) s.pane(-w * .28, w * .28, 6 + k * 6.2, 10.6 + k * 6.2, 3.5, .25); s.at(0, 0, -1.4, Math.PI / 2, () => s.gable(4.9, w / 2, h + 1.6, 4.6, { color: roof, wall: ivory, trim: '#f2ebdb', pitch: 5, over: .9 })); }); };
for (const t of [.2, .5, .8]) bay([-94.6, -5.4], [-60.5, -49.5], t, -2, 62, 7), bay([-104.7, -46.2], [-158.5, 29], t, -2, 62, 7);
for (const t of [.25, .75]) { bay([-19.9, -148], [-56.7, -89.2], t, -4, 42, 7); bay([-.3, -96.7], [36.5, -147.2], t, -4, 42, 7); }
// Southern L shaped block.
const south = P([[-154.2, 67.3], [-200.6, 119.9], [-141.5, 171.8], [-133.2, 162.3], [-184, 117.8], [-141, 78.9]]);
s.block(south, { y: 0, skirt: 9, h: 30, ground: 5, floor: 3.1, wall: ivory, base: stone, trim: '#f2ebdb', style: 'window', bay: 9, lit: .15, short: 13 }); s.mansard(south, 30, { out: 1.5, run: 4, rise: 5, color: roof, pitch: 6 });
// Ski house: broad hall with a glazed front to the condominiums and a barrel of pitched skylights.
const hall = P([[-214.4, 12.6], [-161, 58.8], [-216, 121.5], [-269.6, 75]]), hy = 5; s.block(hall, { y: hy, skirt: 12, h: 11, ground: 5.4, floor: 5.2, wall: ivory, base: stone, style: 'band', bay: 9, lit: .3, piers: true }); s.flat(hall, hy + 11, { deck: '#7e7f7b', trim: green });
s.at(...(([x, z]) => [x, hy, z])(P([[-215.4, 67]])[0]), -Math.atan2(46.2, 53.4), () => {
  for (const z of [-22, 0, 22]) s.at(0, 0, z, 0, () => s.gable(29, 8.4, 11.6, 5.2, { color: green, wall: ivory, trim: '#f2ebdb', pitch: 5, over: 1.4 }));
  s.at(35.3, 0, 0, Math.PI / 2, () => { s.glazing(-24, 24, .3, 10.4, 14, 3, { z: .8, lit: .4, frame, bar: .2 }); s.box(0, 4.3, 4.4, 56, 4.8, 7, '#ece5d4', { bottom: true }); range(8, i => s.box(-26 + i * 7.43, -6, 7, .6, 4.3, .6, stone, { top: false })); s.at(0, .1, 5.6, 0, () => s.terrace(58, 11, { racks: 4, tables: 5, foot: 7 })); s.at(0, 0, 1.4, Math.PI / 2, () => s.gable(3.4, 11, 10.6, 6.4, { color: green, wall: ivory, trim: '#f2ebdb', timber: '#80573d', pitch: 4 })); });
});
s.lift([-104, 20], [-262, -30], ground, { hall: true, pylons: 4, seats: 8, stripe: green, cabin: '#3f7d6c', tall: 11 });
await s.save(); console.log(JSON.stringify(s.colliders()));
