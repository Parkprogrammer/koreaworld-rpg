// Seoul Land, Samcheolli Hill. Position and bearing from OSM contributors (ODbL), way 1234071103.
// https://seoulland.co.kr/attractions?idx=42 and Esri World Imagery reviewed 2026-12-26.
// The aerial view is partly under trees. Red and yellow arms, purple rows and the lamp band follow the park photo.
// Two ranks of twenty seats. The arms and the bench turn independently about parallel axles.
// Heights, timing and ornament are estimates. Coordinates are east, up and south in metres.
import { raised } from '../cycle.js';
import { turns, ramp, about, axisTurn, spin, add, mul } from '../everland/turns.js';
import { BULB } from './parts.js';
const { PI, sin, cos } = Math;
const hub = 9.4, arm = 7, sides = [-1, 1], pivot = [0, hub, 0], X = [1, 0, 0];
const red = 0xb42332, orange = 0xef611f, gold = 0xffb526, navy = 0x232744, iron = 0x424454, silver = 0xd1d4df;
const seats = Array.from({ length: 40 }, (_, i) => ({
  part: 'bench', p: [(i % 20 - 9.5) * .64, i < 20 ? -.27 : .34, i < 20 ? .69 : -.67], q: about(0),
}));

export const topSpin = {
  kind: 'top', name: '서울랜드 도깨비바람', at: [37.4344324, 127.0183976], yaw: .6,
  gate: [1.7, 8], deck: [17.6, 11.6], T: 84, seats, motor: 5,
  pose(s) {
    const { t } = s, a = axisTurn(X, turns(t, this.T, 7, 14));
    // The bench rocks freely between the two bursts of independent rolls.
    const roll = turns(t - 15, 26, 4, 5) - turns(t - 44, 24, 3, 6);
    const q = axisTurn(X, roll + .46 * ramp(t, 15, this.T, 15) * sin(t * 2 * PI / 7));
    const p = add(pivot, spin(a, [0, -arm, 0]));
    const hinge = mul(q, axisTurn(X, -raised(s) * 1.17));
    const restraint = i => ({ p: add(p, spin(q, [0, seats[i].p[1] + .58, seats[i].p[2] - .23])), q: hinge });
    return { arms: { p: pivot, q: a }, bench: { p, q }, front: restraint(0), rear: restraint(20) };
  },
  build({ part, box, rod, face }) {
    part('top');
    // Recessed middle, stepped loading apron, railings with a gap at the front.
    box(0x6e7180, 0, -2.46, 0, 17.6, 4.92, 11.6);
    box(0x9a9ba2, 0, .14, 3.97, 16.8, .28, 3.62);
    for (let i = -8; i <= 8; i++) box(iron, i, .29, 3.97, .04, .02, 3.54);
    for (const z of [-5.7, 5.7]) {
      const y = z > 0 ? .28 : 0;
      for (let i = -8; i <= 8; i++) if (z < 0 || i < 1 || i > 2) box(silver, i, y + .57, z, .06, 1.14, .06);
      for (const h of [.36, 1.1]) for (const [x, w] of z < 0 ? [[0, 16]] : [[-4, 8], [5.5, 5]]) box(navy, x, y + h, z, w, .06, .08);
    }
    for (const d of sides) {
      const x = d * 8.07;
      box(navy, x, .48, 0, 1.2, 1, 9.2);
      for (const z of [-4.13, 4.13]) {
        rod(red, [x,.91,z], [x,hub,0], .53, 8, .38);
        rod(orange, [x,.91,z], [x,2.78,z * .78], .56, 8, .51);
        box(iron, x, 1.1, z, 1.28, .23, 1.08);
        for (const i of sides) box(silver, x + .48 * i, 1.24, z, .1, .13, .7);
      }
      box(red, x, hub / 2, 0, .77, hub, 1.04);
      box(navy, x, hub, 0, 1.27, 2.19, 1.87);
      rod(gold, [x,hub,0], [x + d * .72,hub,0], .78, 12, .78, true);
      rod(iron, [x,hub,0], [x + d * .82,hub,0], .51, 12, .51, true);
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 4, y = hub + .65 * cos(a), z = .65 * sin(a);
        rod(silver, [x + d * .7,y,z], [x + d * .78,y,z], .056, 5, .056, true);
      }
      rod(gold, [x - d * .47,hub-1.1,.96], [x - d * .47,hub-2.48,.96], .29, 9, .26, true);
      rod(silver, [x - d * .47,hub-2.48,.96], [x - d * .47,hub-3.9,.96], .1, 8);
      for (let i = 0; i < 9; i++) box(BULB, x, 1.6 + i * .75, .54, .17, .12, .07);
    }
    part('arms');
    rod(orange, [-8,0,0], [8,0,0], .22, 10);
    for (const d of sides) {
      const x = 7.17 * d;
      box(red, x, -1.67, 0, .52, 10.74, .89);
      box(gold, x, -5.39, 0, .54, 3.31, .91);
      box(orange, x, 2.3, 0, .54, 2.78, .96);
      for (const k of sides) {
        const z = .485 * k;
        const a = [[x-.23,-5.83,z],[x+.23,-4.75,z],[x+.23,-1.32,z],[x-.23,-2.81,z]];
        face(gold, ...(k > 0 ? a : a.reverse()));
      }
      for (const k of sides) {
        const u = x + k * .29;
        for (const j of sides) {
          const f = [[u,-5.51,.39*j],[u,-3.6,.07*j],[u,-1.22,.33*j],[u,-3.19,.21*j]];
          face(gold, ...(k*j > 0 ? f.reverse() : f));
        }
      }
      box(navy, x, 3.64, 0, .88, 1.63, 1.77);
      for (let i = 0; i < 3; i++) box(iron, x, 3.04 + .55 * i, 0, .92, .08, 1.79);
      rod(iron, [x - .42,0,0], [x + .42,0,0], .88, 12, .88, true);
      rod(navy, [x - d * .59,-arm,0], [x + d * .34,-arm,0], .61, 12, .61, true);
      rod(gold, [x,-arm,0], [x + d * .39,-arm,0], .44, 12, .44, true);
    }
    part('bench');
    for (const d of sides) {
      box(iron, 6.63 * d, -.34, 0, .31, 1.64, 2.77);
      box(silver, 6.63 * d, .53, 0, .2, .14, 2.84);
    }
    for (const [z, y] of [[.71, -1.16], [-.69, -.55]]) {
      box(red, 0, y, z, 13.41, .53, 1.46);
      box(silver, 0, y - .23, z, 13.44, .1, 1.49);
      box(navy, 0, y + .28, z, 13.32, .1, 1.33);
      for (let i = -23; i <= 23; i++) box(i % 2 ? BULB : gold, .277 * i, y + .05, z + .762, .12, .12, .071);
    }
    // The footwell is red underneath, punctuated by small inspection covers and lamps.
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.16;
      rod(navy, [x,-1.42,.81], [x,-1.51,.81], .155, 8, .155, true);
      rod(i % 2 ? silver : BULB, [x,-1.5,.81], [x,-1.525,.81], .099, 7, .099, true);
      box(iron, x, -.61, -1.45, .085, .45, .09);
    }
    for (const [z, y] of [[.71, -1.16], [-.69, -.55]]) {
      box(red, 0, y - .29, z, 12.98, .065, 1.33);
      box(iron, 0, y + .38, z - .15, 12.93, .31, .29);
      for (let i = -23; i <= 23; i++) box(i % 2 ? 0x42b889 : red, .277 * i, y - .096, z + .762, .12, .1, .071);
    }
    for (const { p: [x,y,z] } of seats) {
      box(0x693467, x, y + .33, z - .31, .59, 1.24, .22);
      box(0x984471, x, y - .08, z + .02, .59, .16, .55);
      box(0xab5576, x, y + .78, z - .19, .37, .27, .11);
      box(gold, x, y + .82, z - .12, .16, .067, .04);
    }
    for (const name of ['front', 'rear']) {
      part(name);
      for (const { p: [x] } of seats.slice(0, 20)) {
        for (const d of sides) {
          const a = x + d * .22;
          rod(0x56254c, [a,0,0], [a,-.02,.52], .061, 5);
          rod(0x852e63, [a,-.02,.52], [a,-.43,.59], .061, 5);
        }
        box(navy, x, -.42, .58, .5, .12, .12);
      }
    }
  },
};
