// Ski base of the Phoenix resort at Bongpyeong: ski house and plaza at the foot of the runs, the stepped hotel, and the
// 107.8 m blue condominium tower. Evidence and estimates: contributions/assets/resort-ski-phoenix.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { range, Resort, wind } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-300, -200, 50, 13, [61, 55, -62, -75, -98, -91, -88, -28, 68, 245, 426, 472, 497, 68, 65, -14, -93, -112, -90, -111, -113, -72, 150, 334, 414, 375, 86, 29, 1, -32, -39, -81, -110, -133, -136, 68, 269, 412, 373, 135, 59, 41, 21, 22, -27, -34, -101, -166, -58, 78, 250, 269, 240, 216, 161, 2, 27, -9, 0, 28, -47, -139, -85, 9, 133, 473, 492, 439, 139, 67, -39, 10, 192, 108, -113, -176, -157, -45, 600, 530, 402, 267, 122, -18, 8, 155, 153, -47, -130, -237, -214, 589, 435, 330, 229, 116, 72, 25, 166, 359, 110, -14, -101, -225, 523, 440, 341, 283, 261, 237, 133, 289, 502, 297, 11, -8, -71, 471, 463, 486, 421, 340, 234, 180, 183, 363, 229, 38, 14, -14, 674, 649, 596, 469, 357, 315, 267, 161, 160, 238, 167, 50, 3]);
const s = new Resort('resort-ski-phoenix', { seed: 5846, emissive: [.92, .7, .4] }), P = l => l.map(([x, z]) => [x - 60, z - 170]);
const white = '#e4e2da', stone = '#8c8579', blue = '#6a97c0', blue2 = '#4f7ba5', metal = '#6b7f8c', wood = '#7a5339';
// Ski house: long two storey hall with a sawtooth of glazed gables toward the runs on the south side.
const house = P([[7.6, 115.2], [10.9, 105.4], [52.1, 116.9], [54, 113.1], [108.3, 130.1], [99.6, 162.8], [83.1, 167.9], [-11.9, 136], [-3.6, 111.5]]), y0 = 1.6;
s.block(house, { y: y0, skirt: 8, h: 10, ground: 5, floor: 4.6, wall: white, base: stone, style: 'band', bay: 6, lit: .28, short: 8 });
s.flat(house, y0 + 10, { deck: '#77797a', trim: '#dcdad2' });
const a0 = -Math.atan2(31.9, 95), mid = P([[35.6, 151.95]])[0];
s.at(mid[0], y0, mid[1], a0, () => {
  range(5, i => { const x = -39 + i * 19.5; s.at(x, 0, -2, 0, () => {
    s.glazing(-7.6, 7.6, .3, 9.6, 7, 3, { z: 3.4, lit: .4, frame: wood, bar: .18 }); for (const k of [-1, 1]) s.box(k * 8, -7, 1.4, 1, 10, 4.4, stone, { vary: .06, lo: .7 });
    s.at(0, 0, -1.6, Math.PI / 2, () => s.gable(5, 8.4, 9.9, 5, { color: blue, trim: '#e6e3da', wall: white, timber: wood, pitch: 3.4, over: 1.5 })); }); });
  s.box(0, 4, 5.4, 92, 4.35, 4, '#d9d7d0', { bottom: true }); range(11, i => s.box(-44 + i * 8.8, -.1, 6.9, .34, 4, .34, metal, { top: false }));
  s.at(0, .05, 11.4, 0, () => s.terrace(94, 14, { racks: 4, tables: 6, foot: 8 }));
});
// Plaza hall and the slab beyond it.
const hall = P([[2.8, 104.2], [-31.3, 133.5], [-48, 114.2], [-13.9, 84.9]]), wing = P([[-83.7, 14.5], [-31.4, 78], [-29.8, 87.5], [-66.8, 121.1], [-70.9, 116.9], [-61.4, 104.2], [-85.9, 74.7], [-73.3, 64.2], [-98.4, 30.8]]);
s.block(hall, { y: -1, skirt: 7, h: 17, ground: 5.5, floor: 3.9, wall: white, base: stone, style: 'band', bay: 6, lit: .25 });
s.mansard(hall, 16, { out: 1.6, run: 9, rise: 6.5, color: blue, pitch: 3.4 });
s.block(wing, { y: -4, skirt: 8, h: 24, ground: 5, floor: 3.4, wall: '#ddd8cb', base: stone, style: 'window', bay: 10, lit: .14, short: 10 });
s.mansard(wing, 20, { out: 1.4, run: 5, rise: 5, color: metal, pitch: 4.4 });
// Hotel: stepped plan with curtain walls toward the runs.
const hotel = P([[148, 184.6], [154.2, 213.4], [173.2, 229.1], [164.6, 239.5], [183.2, 254.9], [178.1, 261], [191.2, 271.8], [162.2, 280.6], [119, 245.9], [115.8, 197.6], [131.6, 187.4]]), hy = 1;
s.block(hotel, { y: hy, skirt: 13, h: 41, ground: 6.5, floor: 3.45, wall: '#dfd6c4', base: stone, trim: '#efe9dc', style: 'window', bay: 8.2, lit: .16, short: 9 });
s.flat(hotel, hy + 41, { rim: 1.6, trim: '#efe9dc' });
const crown = P([[138, 204], [150, 226], [168, 250], [165, 262], [150, 258], [130, 240], [127, 206]]); s.block(crown, { y: hy + 41, skirt: 0, h: 6, ground: .4, floor: 5, wall: metal, style: 'band', bay: 6, lit: .3, shop: false, piers: false }); s.mansard(crown, hy + 47, { out: 1.8, run: 4, rise: 2.6, color: blue2, pitch: 6 });
for (const [p, q] of [[[115.8, 197.6], [119, 245.9]], [[119, 245.9], [162.2, 280.6]]]) { const [[ax, az], [bx, bz]] = P([p, q]), L = Math.hypot(bx - ax, bz - az); s.at((ax + bx) / 2, hy, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { s.glazing(-L * .3, L * .3, .4, 34, 6, 10, { z: 1.4, lit: .2, frame: '#c9d0d3', bar: .22 }); for (const k of [-1, 1]) s.box(k * L * .3, 0, .7, .7, 34.6, 1.5, white, { skip: 'b' }); s.box(0, 34, .75, L * .6 + .7, 34.6, 1.5, white, { skip: 'b' }); s.box(0, 6, 3.4, L * .5, 6.5, 5.4, white, { bottom: true, skip: 'b' }); for (const k of [-1, 1]) s.box(k * L * .2, -4, 5, .7, 6, .7, stone, { top: false }); }); }
// Blue condominium: slab with blue end walls, blue spandrel stripes and a stepped blue crown.
const tower = P([[162.4, 334.9], [186.6, 321.3], [211.1, 416.4], [191.9, 424.1]]), ty = 7, th = 100;
s.block(tower, { y: ty, skirt: 20, h: th, ground: 7, floor: 3.32, wall: '#e9e8e3', base: '#8f9196', trim: '#f3f2ee', accent: blue, quiet: [0, 2], style: 'balcony', bay: 15, lit: .13, shop: false });
s.flat(tower, ty + th, { rim: 1.2, trim: blue2 });
s.walls(wind(tower), ty, (L, i) => { if (L < 40) return; for (const x of [-L * .5 + 7.5, 0, L * .5 - 7.5]) { s.box(x, 7, .9, 3.4, th + 1, 1.6, blue, { skip: 'b', vary: .03 }); } });
s.at(...(([x, z]) => [x, ty + th, z])(P([[188, 374]])[0]), -Math.atan2(95, 24), () => { for (const [x, w, h] of [[0, 24, 6.6], [-31, 15, 4.4], [31, 15, 4.4]]) { s.box(x, 0, 0, w, h, 14, '#e9e8e3', { lo: .8 }); s.box(x, h - 1.2, 0, w + .6, h, 14.6, blue, { bottom: true }); } });
const annex = P([[193.9, 334.3], [200.4, 333.1], [201.6, 340.4], [217.1, 343.8], [219.2, 351], [203.6, 353.8], [194, 346]]); s.block(annex, { y: 1, skirt: 12, h: 11, ground: 5, floor: 5, wall: white, style: 'band', bay: 6, lit: .2, short: 6 }); s.flat(annex, 12);
s.lift([-37, 40], [-190, 170], ground, { pylons: 4, seats: 12, stripe: blue });
await s.save(); console.log(JSON.stringify(s.colliders()));
