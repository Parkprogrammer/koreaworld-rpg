// Ulsan Dongheon, the old magistrate's office: main hall, inner quarters and the two-storey gate Gahangnu.
// Sources: main hall 6 by 2 bays with bird-wing brackets, double eaves and a hip and gable roof, inner
// quarters 6 by 1 bays with a gable roof: https://encykorea.aks.ac.kr/Article/E0040467 .
// Position: see the manifest note. Bay widths, heights, the gate, walls, room layout and colours are estimated.
import { addBox, createLeveled, ribbon, slab } from '../leveled-kit.mjs';
import { doors, frame, gateTower, yardWall, FLOOR, GREEN, PLASTER, RED, STONE, STONE2 } from './hanok.mjs';
import { giwaRoof, lerp, part, post, prism, range, stair } from './shared.mjs';
import { LAYOUT } from './dongheon-plan.mjs';

/** Six by two bays: open floor in the middle, rooms at both ends, open veranda in front. */
export function mainHall(L) {
  const { b, d } = L, hx = 8.4, hz = 3.3, base = .95, fl = 1.55, cap = 4.35;
  const xs = range(7).map(i => -hx + i * 2.8), zs = [-hz, 0, hz];
  prism(b, [[-hx - 1.5, -hz - 1.5], [hx + 1.5, -hz - 1.5], [hx + 1.5, hz + 1.5], [-hx - 1.5, hz + 1.5]], -2.5, base, STONE2, { top: STONE });
  for (const y of [.3, .62]) for (const s of [-1, 1]) ribbon(d, [[-hx - 1.5, y, s * (hz + 1.52)], [hx + 1.5, y, s * (hz + 1.52)]], .03, 0x857f74);
  for (const x of [-5.6, 5.6]) stair(b, x, hz + 1.5, [0, 1], 2, 0, base, 1.5, STONE, { cheek: .22 });
  frame(L, xs, zs, base, cap, .2);
  addBox(b, -hx, hx, fl - .3, fl, -hz, hz + .25, FLOOR, 0, { bottom: true });
  // Rooms: two bays each side, set back one half bay behind the veranda.
  for (const s of [-1, 1]) {
    const x0 = Math.min(s * 2.8, s * hx), x1 = Math.max(s * 2.8, s * hx), zf = 1.6;
    addBox(b, x0, x1, fl, cap - .3, -hz + .06, zf, PLASTER, 0, { top: false });
    for (const k of [0, 1]) { doors(L, x0 + k * 2.8 + .35, x0 + k * 2.8 + 2.45, fl + .08, cap - .75, zf, 1, 2); post(b, x0 + k * 2.8, zf, fl, cap, .13, RED, 6); ribbon(d, [[x0 + k * 2.8, 2.5, -hz + .04], [x0 + k * 2.8 + 2.8, 2.5, -hz + .04]], .14, RED); }
    ribbon(b, [[s * (hx + .02), 2.55, -hz], [s * (hx + .02), 2.55, zf]], .16, RED);
  }
  for (const k of [0, 1]) doors(L, -2.8 + k * 2.8 + .1, k * 2.8 - .1, fl + .05, cap - .4, -hz + .05, -1, 2);
  // Low railing on the outer veranda bays.
  for (const s of [-1, 1]) { ribbon(b, [[s * 2.8, fl + .55, hz + .2], [s * hx, fl + .55, hz + .2]], .09, RED); for (let i = 0; i <= 8; i++) ribbon(d, [[s * lerp(2.8, hx, i / 8), fl, hz + .2], [s * lerp(2.8, hx, i / 8), fl + .55, hz + .2]], .06, RED, { across: [1, 0, 0] }); }
  // Bird-wing brackets and the purlin.
  for (const s of [-1, 1]) addBox(b, -hx - .4, hx + .4, cap + .3, cap + .55, s * hz - .13, s * hz + .13, 0x5c7f70, 0, { bottom: true });
  for (const s of [-1, 1]) addBox(b, s * hx - .13, s * hx + .13, cap + .3, cap + .55, -hz - .4, hz + .4, 0x5c7f70, 0, { bottom: true });
  for (const x of xs) for (const s of [-1, 1]) { addBox(b, x - .07, x + .07, cap - .05, cap + .32, s * hz - .1, s * (hz + .62), 0x4a6b86, 0, { bottom: true }); addBox(d, x - .4, x + .4, cap + .1, cap + .28, s * hz - .1, s * hz + .1, 0xa8674e, 0, { bottom: true }); }
  slab(b, [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], cap + .6, 0x5b4a3e, { down: true });
  addBox(b, -1.2, 1.2, cap - .2, cap + .55, hz + .55, hz + .63, 0x2c3030, 0, { bottom: true });
  giwaRoof(L, { ex: 10.6, ez: 5.5, rx: 7.3, hx, hz, eave: cap + .4, ridge: 8.4, split: .5, lift: .55, nx: 10, rows: .48, ridgeH: .6, rise: .4 });
}

/** Inner quarters: six bays, one deep, with a front porch. */
export function innerHall(L) {
  const { b } = L, hx = 7.2, hz = 2.1, base = .6, fl = 1.05, cap = 3.4, xs = range(7).map(i => -hx + i * 2.4);
  addBox(b, -hx - 1, hx + 1, -2.5, base, -hz - 1, hz + 1, STONE2);
  frame(L, xs, [-hz, hz], base, cap, .14);
  addBox(b, -hx, hx, fl - .25, fl, -hz, hz, FLOOR, 0, { bottom: true });
  addBox(b, -hx, hx, fl, cap - .2, -hz + .05, hz - 1.1, PLASTER, 0, { top: false });
  for (let i = 0; i < 6; i++) if (i === 2 || i === 3) doors(L, xs[i] + .1, xs[i + 1] - .1, fl, cap - .4, hz - 1.1, 1, 4); else doors(L, xs[i] + .55, xs[i + 1] - .55, fl + .1, cap - .75, hz - 1.1, 1, 2);
  stair(b, 0, hz + 1, [0, 1], 1.8, 0, base, .9, STONE);
  giwaRoof(L, { kind: 'matbae', ex: 8.4, ez: 3.8, rx: 8.3, hx, hz, eave: cap + .02, ridge: 6, lift: .25, nx: 6, rows: .5, rise: .3, ridgeH: .45, gable: 0xcfc8b6 });
}

export function build() {
  const L = createLeveled({ flat: true, seed: 69 });
  for (const [kind, a, x, z, y = 0] of LAYOUT.halls) part(L, { mainHall, innerHall, gateTower }[kind], a, x, z, y);
  for (const [p, q] of LAYOUT.walls) yardWall(L, p, q);
  return L;
}
