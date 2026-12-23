// The glass house zoo of the ecological park at 891 Gachang-ro, Gachang, Daegu: a very large glasshouse of
// 73.5 by 30.5 m on a hillside, with an indoor zoo and garden. Facilities (indoor zoo in a glass house, bird
// garden, squirrel village): https://www.ktriptips.com/kor/tourspot/2756646 . Footprint: OpenStreetMap (ODbL).
// Estimated: that this footprint is the glasshouse, the arched section, height, bays, lobby and colours.
import { createLeveled, ribbon, addBox, addStrut, slab, walls, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, win, rail, plate, lamp } from './common.mjs';

export const FRAME = { ry: -.049 };
const HX = 36.75, HZ = 15.25, STEEL = 0xc6c9c5, BASE = 0xa8a297, PLINTH = 0x8f897d;

export function glasshouse() {
  const L = createLeveled({ matte: { rough: .7, metal: .05 }, glass: { rough: .14, metal: .3 }, emissive: [1, .87, .62] });
  const { b, d } = L, rnd = mulberry32(35);
  // Planting shows through the lower panes, sky through the upper ones.
  const pane = v => { const r = rnd(); return v < .3 ? [0x76897f, 0x6f8277, 0x7d9189, 0x84999a][r * 4 | 0] : v < .6 ? [0x86a3a3, 0x7c9c98, 0x93afb0][r * 3 | 0] : [0x9db8bd, 0xa7c0c4, 0x94b0b6][r * 3 | 0]; };
  place(L, FRAME, () => {
    // Plinth cut into the slope: tall on the north side, buried on the south.
    walls([[-HX - .3, -HZ - .3], [HX + .3, -HZ - .3], [HX + .3, HZ + .3], [-HX - .3, HZ + .3]], (e, k) => {
      e.quad(b, 0, e.len, -8, 1.1, 0, PLINTH); e.bar(b, -.1, e.len + .1, 1.1, 1.3, -.3, .12, BASE);
      if (k !== 2) for (let s = 2.62; s < e.len; s += 5.25) e.bar(b, s - .2, s + .2, -8, 1.1, 0, .16, BASE);
      for (let y = -5; y < 1; y += 1.5) e.quad(d, 0, e.len, y, y + .05, .01, 0x7d776c);
    });
    // Arched section, walls 5.4 m and ridge 12.6 m over the floor.
    const sec = [[HZ, 1.3], [HZ, 5.4], [13.6, 7.9], [10.6, 9.9], [7, 11.4], [3.4, 12.3], [0, 12.6]], n = 14, w = 2 * HX / n;
    const tone = [0, .35, .6, .7, .8, .9];
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
      const x = -HX + i * w;
      for (let j = 0; j < 6; j++) {
        const [p, q] = [sec[j], sec[j + 1]], nn = [0, p[0] - q[0], (q[1] - p[1]) * k];
        const m = j < 2 ? 2 : 1;
        for (let c = 0; c < m; c++) b.pushQuad(GLASS, [x + w * c / m, p[1], p[0] * k], [x + w * (c + 1) / m, p[1], p[0] * k], [x + w * (c + 1) / m, q[1], q[0] * k], [x + w * c / m, q[1], q[0] * k], pane(tone[j]), nn);
      }
    }
    const out = (s, o) => s.map(([z, y]) => [z + (z ? o : 0), y + (y > 5.5 ? o : 0)]);
    const rib = out(sec, .09), thin = out(sec, .05);
    for (let i = 0; i <= n; i++) for (const k of [-1, 1]) {
      const x = -HX + i * w, line = rib.map(([z, y]) => [x, y, z * k]);
      ribbon(b, line, .22, STEEL, { across: [1, 0, 0] });
      for (const e of [-.11, .11]) ribbon(d, line.map(([, y, z]) => [x + e, y, z - k * .06]), .14, STEEL, { across: [0, .4, .9] });
      if (i < n) for (let c = 1; c < 5; c++) ribbon(d, thin.map(([z, y]) => [x + w * c / 5, y, z * k]), .05, STEEL, { across: [1, 0, 0] });
    }
    for (const k of [-1, 1]) for (const [j, h] of [[1, .3], [2, .1], [3, .1], [4, .1], [5, .1]]) {
      const [z, y] = rib[j]; ribbon(b, [[-HX, y, (z + .02) * k], [HX, y, (z + .02) * k]], h, STEEL, { across: j === 1 ? [0, 1, 0] : [0, .5, -.8 * k] });
    }
    for (const k of [-1, 1]) ribbon(b, [[-HX, 3.3, (HZ + .1) * k], [HX, 3.3, (HZ + .1) * k]], .1, STEEL);
    // Gutter and the raised vent along the ridge.
    for (const k of [-1, 1]) addBox(b, -HX, HX, 5.3, 5.5, (HZ + .05) * k, (HZ + .4) * k, 0xb2b6b3, 0, { bottom: true });
    addBox(b, -HX + w, HX - w, 12.2, 13.1, -1.3, 1.3, 0x9db8bd, GLASS, { top: false });
    for (const k of [-1, 1]) b.pushQuad(0, [-HX + w - .2, 13.05, 1.6 * k], [HX - w + .2, 13.05, 1.6 * k], [HX - w + .2, 13.6, 0], [-HX + w - .2, 13.6, 0], STEEL, [0, 1, .3 * k]);
    for (const q of [-1, 1]) b.pushTri(0, [q * (HX - w), 13.05, -1.5], [q * (HX - w), 13.05, 1.5], [q * (HX - w), 13.6, 0], STEEL, [q, 0, 0]);
    for (let i = 1; i < n; i++) for (const k of [-1, 1]) ribbon(d, [[-HX + i * w, 12.3, 1.33 * k], [-HX + i * w, 13.05, 1.33 * k]], .08, STEEL, { across: [1, 0, 0] });
    // Glazed ends with upright mullions.
    const top = z => { const a = Math.abs(z); for (let j = 1; j < 6; j++) if (a >= sec[j + 1][0]) { const [p, q] = [sec[j], sec[j + 1]]; return p[1] + (q[1] - p[1]) * (p[0] - a) / (p[0] - q[0]); } return 12.6; };
    const zs = [-15.25, -13.6, -10.6, -7, -3.4, 0, 3.4, 7, 10.6, 13.6, 15.25];
    for (const q of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const [u, v] = [zs[i], zs[i + 1]];
        b.pushQuad(GLASS, [q * HX, 1.3, u], [q * HX, 1.3, v], [q * HX, 5.4, v], [q * HX, 5.4, u], pane(.1), [q, 0, 0]);
        b.pushQuad(GLASS, [q * HX, 5.4, u], [q * HX, 5.4, v], [q * HX, top(v), v], [q * HX, top(u), u], pane(.7), [q, 0, 0]);
        const X = q * (HX + .06);
        ribbon(b, [[X, 1.3, u], [X, top(u), u]], .16, STEEL, { across: [0, 0, 1] });
        ribbon(b, [[X + q * .02, top(u), u], [X + q * .02, top(v), v]], .3, STEEL);
        ribbon(d, [[X, 1.3, (u + v) / 2], [X, (top(u) + top(v)) / 2, (u + v) / 2]], .06, STEEL, { across: [0, 0, 1] });
      }
      for (const y of [3.3, 5.4, 7.9, 9.9]) { const z = zs.filter(z => z >= 0 && top(z) >= y - .01).pop(); ribbon(b, [[q * (HX + .08), y, -z], [q * (HX + .08), y, z]], y === 5.4 ? .24 : .1, STEEL); }
      // Service door and its landing.
      const e = q > 0 ? east(-HZ, HZ, HX) : west(-HZ, HZ, -HX);
      e.bar(b, HZ - 1.3, HZ + 1.3, 0, 3.7, 0, .32, 0x6d7470); e.quad(b, HZ - 1.05, HZ + 1.05, .1, 3.4, .33, 0x4d6265); for (const s of [HZ - .03, HZ - 1.05, HZ + .99]) e.quad(d, s, s + .06, .1, 3.4, .35, STEEL);
      if (q > 0) { addBox(b, HX, HX + 3, -8, .02, -2.2, 2.2, BASE); rail(L, [[HX + .4, .02, -2.1], [HX + 2.9, .02, -2.1], [HX + 2.9, .02, 2.1], [HX + .4, .02, 2.1]], { hex: 0x7f8886, gap: 1.4 }); }
    }

    // Entrance lobby at the lower ground on the north side.
    const G = -4.8, z0 = -HZ - 7, z1 = -HZ - .2, x1 = 8;
    addBox(b, -x1, x1, -9, G + .02, z0, z1, BASE);
    const F = north(-x1, x1, z0), E = east(z0, z1, x1), W = west(z0, z1, -x1);
    for (const [e, m] of [[F, 6], [E, 3], [W, 3]]) for (let i = 0; i < m; i++) {
      const [s, t] = [e.len * i / m, e.len * (i + 1) / m], door = e === F && (i === 2 || i === 3);
      e.quad(b, s, t, G + .02, G + .45, 0, door ? 0x55676a : BASE);
      e.quad(b, s, t, G + .45, G + 3, 0, door || i % 2 ? 0x8a7c62 : 0x5d777a, door || i % 2 ? GLOW : GLASS); e.quad(b, s, t, G + 3.1, 1.6, 0, pane(.4), GLASS);
      e.bar(b, s - .08, s + .08, G, 1.6, 0, .12, STEEL); e.quad(d, (s + t) / 2 - .03, (s + t) / 2 + .03, G, 1.6, .04, STEEL);
      if (door) for (const q of [.44, .52]) e.quad(d, s + (t - s) * q, s + (t - s) * q + .04, G + .9, G + 1.6, .07, 0x3b4142);
    }
    for (const e of [F, E, W]) { e.bar(b, 0, e.len, G + 2.95, G + 3.15, 0, .1, STEEL); e.bar(b, 0, e.len, -.6, -.45, 0, .08, STEEL); }
    plate(b, -x1 - .6, x1 + .6, 1.6, 2.1, z0 - .6, z1 + .1, 0xb8bab2);
    // Canopy on slim columns with a blank sign board.
    plate(b, -5.2, 5.2, G + 3.4, G + 3.75, z0 - 3.4, z0, 0xb8bab2);
    for (const x of [-4.8, 4.8]) addStrut(b, [x, G - 3, z0 - 3], [x, G + 3.4, z0 - 3], .12, STEEL);
    north(-4, 4, z0 - 3.3).bar(b, 0, 8, G + 3.8, G + 4.9, 0, .15, 0x55705c); north(-4, 4, z0 - 3.45).quad(d, .2, 7.8, G + 3.95, G + 4.75, .02, 0xcfcbb8);
    for (const x of [-3, 0, 3]) lamp(b, x, G + 3.36, z0 - 1.7, 0xd9caa2, .13);
    slab(b, [[-6, z0 - 3.6], [6, z0 - 3.6], [6, z0], [-6, z0]], G + .03, 0x9c978c); addBox(b, -6, 6, -9, G + .02, z0 - 3.6, z0, BASE);
    // Lit bays inside the hall at night, low between the plants.
    for (const i of [1, 4, 9, 12]) north(-HX, HX, -HZ).quad(b, i * w + .3, i * w + 2.3, 1.7, 3, .03, 0x74877d, GLOW);
    for (const i of [2, 7, 11]) south(-HX, HX, HZ).quad(b, i * w + .3, i * w + 2.3, 3.5, 5, .03, 0x74877d, GLOW);
    // Air units beside the lobby.
    for (const x of [14, 17.6, -15]) { addBox(b, x, x + 2.4, 1.3 - 9.5, -2.6, -HZ - 2.6, -HZ - .9, 0xb0b2ac); north(x, x + 2.4, -HZ - 2.6).quad(d, .3, 2.1, -4.2, -2.9, .02, 0x6b7172); }
  });
  return L;
}
