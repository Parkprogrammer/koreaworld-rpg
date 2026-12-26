// OSM contributors (ODbL), ways 693915541 and 1523983906, checked against Esri World Imagery.
// The park photos show a blue six-spoke inward-facing gondola on purple A-frames and
// an outward-facing red ring on striped yellow legs. Dimensions, timings and lights are estimates.
// https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/10 and /13, reviewed 2026-12-26.
import { swing, SWING, raised } from '../cycle.js';
import { turns, ramp, about, axisTurn, spin, add, mul, STILL } from '../everland/turns.js';
import { BULB } from './parts.js';
import { chairs } from './seat-faces.js';

const { PI, sin, cos } = Math;
const X = [1, 0, 0], sides = [-1, 1], iron = 0x414250, silver = 0xd6d5da;
const violet = 0x943f9e, blue = 0x098ad6, gold = 0xffaf23, red = 0xbf233a, orange = 0xf7851a;

// Tornado, six sets of four seats facing each other. 230 degrees from side to side.
// Shorter pendulum than the island's Gyro Swing, with the same smooth rise and wind-down.
export const tornado = pendulum({
  kind: 'tornado', name: '경주월드 토네이도', at: [35.8368500, 129.2800913], yaw: -.919,
  gate: [-7.9, 0], deck: [11.2, 24.4], T: 74, groups: 6, row: 4, radius: 3.39, arm: 10.5,
  motion(t) {
    const { a, turn } = swing(t * SWING / this.T);
    return [a * 115 / 60, turn];
  },
});

// Klake, 30 seats looking out. Build up a swing, then three full revolutions,
// slowing at each inversion, before the decreasing swings back into the station.
export const klake = pendulum({
  kind: 'klake', name: '경주월드 크라크', at: [35.8380897, 129.2823901], yaw: -.008,
  gate: [-9.8, 0], deck: [15, 24], T: 88, groups: 30, row: 1, radius: 3.45, arm: 13.65,
  motion(t) {
    const u = turns(t - 24, 40, 3, 8);
    const rock = v => 1.58 * ramp(v, 14, 24, 6) * sin(v * PI / 4.4);
    return [rock(t) + u + .33 * sin(u) - rock(this.T - t), turns(t, this.T, 8, 12)];
  },
});

function pendulum(config) {
  const { kind, groups, row, radius, arm } = config, inward = row > 1;
  const disc = kind + '-disc', pivot = [0, arm + 2.36, 0];
  const seats = Array.from({ length: row * groups }, (_, i) => {
    const a = 2 * PI * Math.floor(i / row) / groups, offset = (i % row - (row - 1) / 2) * .665;
    return { part: disc, p: spin(about(a), [offset, 0, radius]), q: about(inward ? a + PI : a) };
  });
  return {
    ...config, seats, motor: 14,
    pose(s) {
      const [angle, turn] = this.motion(s.t), a = axisTurn(X, angle), q = mul(a, about(turn));
      const p = add(pivot, spin(a, [0, -arm, 0])), lift = raised(s);
      return {
        [kind + '-arm']: { p: pivot, q: a },
        [disc]: { p, q },
        [disc + '-bars']: { p: add(p, [0, .62 * lift, 0]), q },
        [kind + '-floor']: { p: [0, 1.48 * lift, 0], q: STILL },
      };
    },
    build(model) {
      supports(model, config, inward, pivot[1]);
      const { part, rod, box, face } = model;
      part(kind + '-arm');
      rod(iron, [-3.3,0,0], [3.3,0,0], .4, 10);
      const shaft = (tint, u, v) => rod(tint, [0,-arm*u,0], [0,-arm*v,0], .61, 10);
      if (inward) shaft(gold, 0, .85);
      else { shaft(red, 0, .37); shaft(gold, .37, .58); shaft(red, .58, .85); }
      for (let i = 0; i < 8; i++) {
        const q = about(i * PI / 4);
        rod(inward ? i % 2 ? silver : orange : red, spin(q,[0,0,.6]), spin(q,[0,-arm*.83,.6]), .059, 4);
      }
      const collar = inward ? 1.98 : 1.23;
      rod(inward ? gold : red, [0, -arm+collar+1.45, 0], [0, -arm+collar, 0], 1.04, 12, 1.04, true);
      rod(silver, [0, -arm+collar, 0], [0, -arm+collar-.29, 0], .83, 12);
      part(disc);
      rod(inward ? blue : red, [0,inward ? 1.2 : .29,0], [0,inward ? 1.92 : 1.06,0], .85, 12, .85, true);
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3, q = about(a);
        const ray = (x, y, z) => spin(q, [x,y,z]);
        if (inward) rod(blue, ray(0,1.58,.52), ray(0,1.58,3.77), .35, 4, .32);
        else rod(gold, ray(0,.64,.52), ray(0,.89,3.12), .43, 4, .3);
        if (inward) {
          const [x,,z] = ray(0,0,3.8);
          box(blue, x, 1.11, z, 2.74, 1.14, .29, a);
          box(gold, x, 1.46, z, 2.78, .17, .32, a);
          box(silver, x, 1.69, z, 2.76, .12, .33, a);
          for (let j = 0; j < 5; j++) {
            const d = 1 + j * .52, y = 1.95;
            face(silver, ray(-.21,y,d), ray(0,y,d+.43), ray(.21,y,d));
            for (const side of sides) {
              const u = .363 * side, a = [ray(u,1.38,d), ray(u,1.78,d), ray(u,1.58,d+.43)];
              face(j % 2 ? silver : BULB, ...(side < 0 ? a.reverse() : a));
            }
          }
        }
      }
      if (!inward) {
        for (let i = 0; i < groups; i++) {
          const a = 2 * PI * i / groups;
          box(red, 3 * sin(a), .58, 3 * cos(a), .65, .57, .22, a);
        }
      }
      chairs(model, seats, disc, i => i < 5 ? iron : i < 10 ? inward ? blue : orange : gold,
        i => i >= 16 ? silver : inward ? 0xc22e65 : 0x2d2330);
    },
  };
}

function supports({ part, box, rod, face }, { kind, deck: [w,d] }, inward, h) {
  const color = inward ? violet : red, x = w/2 - .78, z = d/2 - 1.42;
  part(kind);
  box(0x75737d, 0, -2.49, 0, w, 5, d);
  for (const i of sides) {
    const a = 3.01 * i, edge = i * (w/2 - .11);
    for (const j of sides) {
      const b = i * x, c = j * z;
      box(iron, b, .4, c, 1.42, .8, 1.63);
      box(silver, b, .85, c, 1.23, .11, 1.37);
      const leg = (t, k = 0) => [b + (a - b) * t + i * k, .87 + (h - .87) * t, c * (1 - t)];
      if (inward) {
        rod(color, leg(0), leg(1), .56, 6);
        rod(gold, leg(.12,.54), leg(.62,.54), .11, 4);
      } else {
        rod(color, leg(0), leg(.42), .61, 8);
        rod(gold, leg(.42), leg(.92), .61, 8);
        rod(color, leg(.92), leg(1), .61, 8);
      }
      // Lamp strips on the outer faces. Keep the gate side open at the loading floor.
      const light = inward ? .59 : .64;
      for (let k = 1; k <= 24; k++) {
        const [u,v,t] = leg(k/26, light), y = v + .08;
        face(k % 4 === 0 ? gold : BULB, [u,v,t-i*.088], [u,y+.08,t-i*.088], [u,y+.08,t+i*.088], [u,v,t+i*.088]);
      }
      for (const n of [.55, 1.14]) box(silver, edge, n, j * 5.53, .07, .07, 8.2);
      for (const n of [1.48, 4, 7, 9.5]) box(color, edge, .57, j * n, .08, 1.17, .08);
    }
    box(color, a, h - .79, 0, 1.72, .22, 3.64);
    rod(color, [a-i*.66,h,0], [a+i*.62,h,0], 1.19, 12, 1.19, true);
    rod(gold, [a+i*.62,h,0], [a+i*.72,h,0], .9, 10, .9, true);
    rod(inward ? blue : red, [a+i*.72,h,0], [a+i*.79,h,0], .47, 8, .47, true);
  }
  // The boarding side is a short stairway, opposite the machinery.
  const tread = (w/2 - 4.24) / 7;
  for (let i = 0; i < 7; i++) {
    const x = -w/2 + (i + .5) * tread, y = (i + 1) * .21;
    box(i % 2 ? iron : 0x5f5f6e, x, y/2, 0, tread, y, 2.32);
  }
  for (const i of sides) rod(silver, [-w/2,1.1,i*1.23], [-4.24,2.49,i*1.23], .055, 4);
  part(kind + '-floor');
  rod(0x555464, [0,-1.74,0], [0,.02,0], 4.34, 24, 4.34, true);
  rod(gold, [0,-.13,0], [0,-.04,0], 4.35, 24);
  for (let i = 0; i < 24; i++) {
    const q = about(i * PI / 12), p = (x, r) => spin(q, [x,.033,r]);
    face(i % 2 ? iron : silver, p(-.018,.72), p(-.018,4.29), p(.018,4.29), p(.018,.72));
  }
}
