// Gyeongju rest area, Busan-bound side of the Gyeongbu Expressway (35.7237, 129.19263).
// Mapped (OSM, ODbL): entry and exit ramps, service lane, fuel station and the small buildings of
// the site, whose bearing the hall follows. The main hall itself is missing from the map, so its
// place within the site, its size and its look are estimated: a tile-roofed hall in the manner of
// the old capital, a two-tier centre with a lower wing on each side on a stone terrace.
import { addBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { newModel, place, glazed, stall, bench, column, planter, lamp, sides, tiled, surf, ridge } from './parts.mjs';

export const AZ = Math.atan2(.978, .207);
const PLASTER = 0xd3cfc3, RED = 0x84453a, GREEN = 0x5d7a6c, STONE = 0xb3ada0, TILE = 0x4d535a;

/** Wall face divided by timber posts: glass below, plaster panel above. */
function bays(L, e, s0, s1, top, n, { doors = [], solid = [], lit = null } = {}) {
  const w = (s1 - s0) / n, { b, d } = L;
  e.quad(b, s0, s1, 0, top, 0, PLASTER);
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w;
    if (!solid.includes(i)) glazed(L, e, a + .3, a + w - .3, .1, top - 1.15, { cols: 2, rows: 1, o: .05, frame: 0x6b4a3b, sill: doors.includes(i) ? 0 : .5, doors: doors.includes(i) ? [0, 1] : [], lit: lit ? c => lit(i, c) : null });
    else { e.quad(b, a + .3, a + w - .3, .1, .9, .05, 0xa39d90); for (let k = 1; k < 5; k++) e.quad(d, a + .3 + k * (w - .6) / 5 - .03, a + .3 + k * (w - .6) / 5 + .03, 1, top - 1.2, .06, 0x6b4a3b); }
    e.quad(d, a + .3, a + w - .3, top - .62, top - .52, .05, 0x6b4a3b);
  }
  for (let i = 0; i <= n; i++) e.bar(i % 2 ? d : b, Math.max(s0, s0 + i * w - .16), Math.min(s1, s0 + i * w + .16), 0, top, 0, .12, RED);
  e.quad(b, s0, s1, top - .5, top, .13, GREEN);
  e.quad(b, s0, s1, top - 1.1, top - .85, .08, RED);
}

/** Posts of the open gallery with a painted beam above. */
function gallery({ b, d }, x0, x1, z, y, n) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    column(b, x, z, .25, y, .2, RED); addBox(b, x - .34, x + .34, 0, .28, z - .34, z + .34, STONE);
    addBox(d, x - .3, x + .3, y - .25, y + .15, z - .5, z + .5, 0x6f8c7c);
  }
  addBox(b, x0 - .4, x1 + .4, y - .05, y + .4, z - .13, z + .13, GREEN);
  for (const s of [-.14, .14]) ribbon(d, [[x0, y + .06, z + s], [x1, y + .06, z + s]], .07, 0xb98a5a);
}

export function build() {
  const L = newModel(12), { b, d } = L;
  // Stone terrace with a broad stair toward the parking lot.
  addBox(b, -36, 53, -5.5, 0, -10.5, 14.5, STONE);
  for (const y of [-.25]) for (const [x0, x1] of [[-36, -10], [10, 53]]) addBox(b, x0 - .15, x1 + .15, y, .02, 14.45, 14.8, 0xc4beb1);
  for (let y = -1; y > -4; y -= .75) for (const [x0, x1] of [[-36, -10], [10, 53]]) ribbon(d, [[x0, y, 14.53], [x1, y, 14.53]], .05, 0x8d877a);
  for (let i = 0; i < 40; i++) { const x = -34.6 + i * 2.2 + (i % 3) * .3; if (Math.abs(x) > 10.4) ribbon(d, [[x, -1 - (i % 2) * .75, 14.53], [x, -1.75 - (i % 2) * .75, 14.53]], .05, 0x8d877a, { across: [1, 0, 0] }); }
  for (let i = 0; i < 20; i++) {
    const y = -(i + 1) * .165, z = 14.5 + i * .34;
    b.pushQuad(0, [-9, y, z], [9, y, z], [9, y, z + .34], [-9, y, z + .34], 0xbdb7aa, [0, 1, 0]);
    b.pushQuad(0, [-9, y - .165, z + .34], [9, y - .165, z + .34], [9, y, z + .34], [-9, y, z + .34], 0x9f998c, [0, 0, 1]);
  }
  for (const s of [-1, 1]) { // cheek walls
    const x = s * 9.5;
    for (const o of [-.5, .5]) b.pushQuad(0, [x + o, 0, 14.5], [x + o, -3.3, 21.6], [x + o, -5.5, 21.6], [x + o, -5.5, 14.5], STONE, [o, 0, 0]);
    b.pushQuad(0, [x - .5, 0, 14.5], [x + .5, 0, 14.5], [x + .5, -3.3, 21.6], [x - .5, -3.3, 21.6], 0xc4beb1, [0, 1, .4]);
    b.pushQuad(0, [x - .5, -5.5, 21.6], [x + .5, -5.5, 21.6], [x + .5, -3.3, 21.6], [x - .5, -3.3, 21.6], STONE, [0, 0, 1]);
    ribbon(b, [[x, .95, 14.4], [x, -2.35, 21.4]], .1, 0x6a5145); for (let i = 0; i < 6; i++) ribbon(b, [[x, -i * .66, 14.4 + i * 1.4], [x, .95 - i * .66, 14.4 + i * 1.4]], .08, 0x6a5145, { across: [0, 0, 1] });
  }
  // Stone balustrade along the terrace edge.
  for (const [x0, x1] of [[-35.6, -10], [10, 52.6]]) {
    const n = Math.round((x1 - x0) / 2.6);
    addBox(b, x0, x1, .72, .88, 14, 14.2, 0xc4beb1);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; addBox(b, x - .12, x + .12, 0, 1.08, 13.98, 14.22, 0xbdb7aa); }
    ribbon(d, [[x0, .35, 14.1], [x1, .35, 14.1]], .1, 0xbdb7aa);
  }

  // Centre: tall ground floor, clerestory, two roofs.
  const c = sides(-11, 11, -8, 8);
  bays(L, c.front, 0, 22, 5, 5, { doors: [1, 3], lit: i => i === 2 }); bays(L, c.back, 0, 22, 5, 5, { solid: [0, 2, 4] });
  for (const e of [c.left, c.right]) e.quad(b, 0, 16, 0, 5, 0, PLASTER);
  gallery(L, -11, 11, 10.6, 4.7, 5);
  const EX = 13.6, EZ = 12.4, TX = 8.8, TZ = 5.6, Y = (t, s) => 5.1 + 2.7 * (1 - t) ** 1.3 + .7 * t * s ** 4;
  for (const s of [-1, 1]) {
    surf(b, (u, v) => { const k = u * 2 - 1; return [k * (TX + (EX - TX) * v), Y(v, Math.abs(k)), s * (TZ + (EZ - TZ) * v)]; }, 12, 3, TILE);
    surf(b, (u, v) => { const k = u * 2 - 1; return [s * (TX + (EX - TX) * v), Y(v, Math.abs(k)), k * (TZ + (EZ - TZ) * v)]; }, 8, 3, TILE);
    for (const q of [-1, 1]) ridge(b, [0, .35, .7, .97].map(v => [s * (TX + (EX - TX) * v), Y(v, 1) + .03, q * (TZ + (EZ - TZ) * v)]), .45, .34, 0x3b4046);
    for (let i = 1; i < 21; i++) {
      const x = -EX + i * EX * 2 / 21, v0 = Math.max(0, (Math.abs(x) - TX) / (EX - TX));
      ribbon(d, [0, .5, 1].map(k => { const v = v0 + (1 - v0) * k; return [x, Y(v, Math.abs(x) / (TX + (EX - TX) * v)) + .05, s * (TZ + (EZ - TZ) * v)]; }), .22, 0x575d64, { across: [1, 0, 0] });
    }
    // Eave edge and soffit.
    for (let i = 0; i < 12; i++) {
      const p = i / 6 - 1, q = (i + 1) / 6 - 1, y = k => Y(1, Math.abs(k));
      b.pushQuad(0, [p * EX, y(p), s * EZ], [q * EX, y(q), s * EZ], [q * EX, y(q) - .4, s * EZ], [p * EX, y(p) - .4, s * EZ], 0x8a8580, [0, 0, s]);
      b.pushQuad(0, [p * EX, y(p) - .4, s * EZ], [q * EX, y(q) - .4, s * EZ], [q * 11, 5.25, s * 8], [p * 11, 5.25, s * 8], 0x6d8475, [0, -1, 0]);
      b.pushQuad(0, [s * EX, y(p), p * EZ], [s * EX, y(q), q * EZ], [s * EX, y(q) - .4, q * EZ], [s * EX, y(p) - .4, p * EZ], 0x8a8580, [s, 0, 0]);
      b.pushQuad(0, [s * EX, y(p) - .4, p * EZ], [s * EX, y(q) - .4, q * EZ], [s * 11, 5.25, q * 8], [s * 11, 5.25, p * 8], 0x6d8475, [0, -1, 0]);
    }
  }
  const u = sides(-8.4, 8.4, -5.2, 5.2);
  for (const e of [u.front, u.back, u.left, u.right]) {
    e.quad(b, 0, e.len, 7, 9.5, 0, PLASTER); e.quad(b, 0, e.len, 9.1, 9.6, .1, GREEN); e.quad(b, 0, e.len, 7.7, 7.9, .1, RED);
    const n = Math.round(e.len / 2.8);
    for (let i = 0; i < n; i++) e.quad(b, i * e.len / n + .3, (i + 1) * e.len / n - .3, 7.95, 9, .06, i % 2 ? 0x77868c : 0x52697a, i % 2 ? GLOW : 0);
    for (let i = 0; i <= n; i++) e.bar(d, Math.max(0, i * e.len / n - .13), Math.min(e.len, i * e.len / n + .13), 7, 9.5, 0, .1, RED);
  }
  tiled(L, { hx: 11, hz: 7.8, eave: 9.7, ridgeY: 13.6, gx: 7.6, lift: .75, tile: TILE, under: 0x6d8475, over: 2.3, nx: 10, ribs: 1.3 });
  for (const s of [-1, 1]) { // ridge-end ornaments
    addBox(b, s * 7.5 - .25, s * 7.5 + .25, 14, 15.2, -.3, .3, 0x4a5056); b.pushTri(0, [s * 7.75, 15.2, 0], [s * 6.7, 14.5, 0], [s * 7.75, 14.4, 0], 0x4a5056);
  }
  // Name board above the entrance.
  addBox(b, -2.4, 2.4, 5.75, 6.95, 9.1, 9.35, 0x3f2f28); ribbon(b, [[-2.1, 6.35, 9.38], [2.1, 6.35, 9.38]], .85, 0xd9d3c0);

  // Lower wings.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -32 : 11, w = sides(x0, x0 + 21, -7, 7);
    bays(L, w.front, 0, 21, 4.3, 5, { doors: [2], lit: i => i % 4 === (s < 0 ? 1 : 3) }); bays(L, w.back, 0, 21, 4.3, 5, { solid: [0, 1, 3] });
    bays(L, s < 0 ? w.left : w.right, 0, 14, 4.3, 3, { solid: [0, 2] });
    gallery(L, s < 0 ? -31.6 : 15.6, s < 0 ? -15.6 : 31.6, 9.3, 4.05, 4);
    tiled(L, { x: s * 23.4, hx: 11, hz: 11, eave: 4.55, ridgeY: 9.1, gx: 6.2, lift: .6, tile: TILE, under: 0x6d8475, over: 3.6, nx: 8, ribs: 1.4 });
    for (const [i, c] of [0xa8553c, 0x6f8c7c, 0xc39a4a].entries()) stall(L, s * (18.4 + i * 4.6), 7.35, 3.4, c);
  }

  // Restroom pavilion under a plain gable.
  const r = sides(39, 51, -5, 5);
  for (const e of [r.front, r.back, r.left, r.right]) { e.quad(b, 0, e.len, 0, 4.2, 0, PLASTER); e.quad(b, 0, e.len, 0, 1, .05, 0xa39d90); e.quad(b, 0, e.len, 3.8, 4.2, .1, RED); for (let i = 0; i <= 3; i++) e.bar(b, Math.max(0, i * e.len / 3 - .15), Math.min(e.len, i * e.len / 3 + .15), 0, 4.2, 0, .12, RED); }
  for (const s of [2, 10]) { r.front.quad(b, s - 1, s + 1, 0, 2.7, .08, 0x38434a); r.front.quad(b, s - 1, s + 1, 2.8, 3.4, .08, 0xe5dcc4, GLOW); }
  for (const e of [r.left, r.right, r.back]) for (let i = 0; i < 3; i++) e.quad(b, (i + .25) * e.len / 3, (i + .75) * e.len / 3, 2.4, 3.4, .06, 0x52697a);
  tiled(L, { x: 45, hx: 7.8, hz: 7.2, eave: 4.3, ridgeY: 7.7, hip: false, lift: .35, tile: TILE, under: 0x7a5540, over: 1.8, nx: 6, ribs: 1.4, gable: PLASTER });

  for (const x of [-30, -21, 21, 30]) bench(L, x, 12.2, 2);
  planter(L, 34, 38, 11, 13); planter(L, -35.4, -33.6, -4, 8);
  // Stone lanterns by the stair, lit at night.
  for (const s of [-1, 1]) {
    const x = s * 11.8, z = 12.4;
    addBox(b, x - .4, x + .4, 0, .3, z - .4, z + .4, STONE); column(b, x, z, .3, 1.5, .13, STONE, 6);
    addBox(b, x - .33, x + .33, 1.5, 1.65, z - .33, z + .33, STONE); addBox(b, x - .2, x + .2, 1.65, 2.05, z - .2, z + .2, 0xe8d9b4, GLOW);
    addBox(b, x - .42, x + .42, 2.05, 2.25, z - .42, z + .42, 0xa39d90);
  }
  for (const x of [-34, 36.5]) lamp(L, x, 13.2, 6.5);
  return place(newModel(12), L, 0, 0, 0, AZ);
}
