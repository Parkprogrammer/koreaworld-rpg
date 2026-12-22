// 125 cc maxi-scooter class step-through, metres, +Z forward, +X left, ground at y = 0. Original design without a maker's marks.
// Spec limits come from fleetSpecs, every other dimension is an estimate. The belt cover sits on the left and the exhaust on the right,
// as on real scooters. The showroom model and the street models are the same drawing: `q` only changes how finely curves are cut.
// Saddle, deck and grips are contact points of the avatar pose (public/carjack/carjack.js fitRider), keep them where they are.
import { underbone } from './underbone.js';
import { kit, over, add, mix, curve, resample, flipX, TAU } from '../../../public/traffic-ext/bike-kit.js';

const tyre = 0x17191c, tread = 0x0f1113, groove = 0x101416, black = 0x1b1f25, satin = 0x2b313a, slate = 0x454f5a, cast = 0x6f7a83, steel = 0x9aa6ad;
const silver = 0xc4cccc, bronze = 0xb89263, smoke = 0x2f485a, ice = 0xc5f3ff, ruby = 0xf2273d, amber = [1.24, .42, .045], leather = 0x20242a, thread = 0x8c7a5e;
const sides = [-1, 1], { sin, cos, PI, abs, max } = Math;
const R = .252, FRONT = .655, REAR = -.66;

export function scooter(g, finish, { shape, part, tri }) {
  const s = shape(), hero = !finish, cub = finish === 'cub';
  const K = kit((c, a, b, d) => {
    if (!Array.isArray(c)) return tri(s, c, a, b, d);
    tri(s, 0, a, b, d);
    s.c.splice(-9, 9, ...c, ...c, ...c);
  }, hero ? .75 : .4);
  const { tube, lathe, patch, pod, box, coil, grid, quad, seg } = K;
  if (finish === 'rider') { seated(s, tri); part(g, 'body', s); return []; }

  const paint = hero ? 0xd3dcde : cub ? 0x9c2414 : 0xf2f4f7;
  const at = (i, p) => [i * p[0], p[1], p[2]];
  const both = f => sides.forEach(f);
  // Joins separate pieces of one assembly. The street renderer turns whatever hangs together around an axle (sign-wheel.js wheelAxes).
  const link = (c, ...points) => { for (let i = 1; i < points.length; i++) K.emit(c, points[0], points[i], points[i]); };

  if (cub) {
    const o = { cub, paint, at, both, link };
    underbone(K, o); load(K, o); part(g, 'body', s);
    return [];
  }

  // ---- wheels ----
  function wheel(z) {
    const c = [0, R, z], n = hero ? 60 : 32, ties = [], L = (color, rows, o = {}) => { ties.push(lathe(color, rows, c, { n: 32, ...o })[0][0]); };
    // Crowned tyre with grooves cut across the shoulders.
    const rows = !hero ? [[-.030, .158], [-.050, .184], [-.054, .213], [-.032, .245], [0, R], [.032, .245], [.054, .213], [.050, .184], [.030, .158]] : [[-.030, .158], [-.043, .170], [-.052, .192], [-.054, .213], [-.047, .232], [-.032, .245], [-.012, .2515], [0, R], [.012, .2515], [.032, .245], [.047, .232], [.054, .213], [.052, .192], [.043, .170], [.030, .158]];
    const P = rows.map(([x, r], i) => Array.from({ length: n }, (_, j) => {
      const cut = hero && i > 2 && i < 12 && i !== 7 && (j + (x > 0 ? 3 : 0) + (abs(x) > .02 ? 1 : 0)) % 6 === 0 ? .0035 : 0, a = TAU * j / n;
      return [x, R + (r - cut) * sin(a), z + (r - cut) * cos(a)];
    }));
    const tone = (i, j) => hero && i > 2 && i < 11 && (j + (i > 6 ? 3 : 0) + (abs(rows[i][0] + rows[i + 1][0]) > .04 ? 1 : 0)) % 6 === 0 ? tread : tyre;
    // The crown comes first: the desktop client reads the rolling radius from the first vertex of a wheel (tools/pc/world/garage.mjs).
    const top = rows.length >> 1;
    grid((i, j) => tone(i + top, j), P.slice(top), { closed: true });
    grid(tone, P.slice(0, top + 1), { closed: true });
    ties.push(P[0][0]);
    // Rim: rolled flange, drop centre, a thin bronze line on the flange.
    L(satin, [[-.030, .158, satin], [-.046, .164, bronze], [-.047, .160, satin], [-.044, .150, satin], [-.030, .143, black], [0, .139, black], [.030, .143, satin], [.044, .150, satin], [.047, .160, bronze], [.046, .164, satin], [.030, .158]], { n: 48 });
    // Five split spokes with a rounded back, swept against the direction of travel.
    for (let k = 0; k < 5; k++) for (const d of [-1, 1]) {
      const a0 = TAU * k / 5, pt = (x, r, a) => [x, R + r * sin(a), z + r * cos(a)], secs = [];
      for (const [r, a, w, t] of [[.026, d * .05, .013, .030], [.052, d * .10, .010, .028], [.095, d * .17 + .05, .0075, .023], [.144, d * .24 + .12, .0085, .030]]) {
        const b = a0 + a, h = w / r;
        secs.push(!hero ? [pt(t, r, b - h), pt(t, r, b + h), pt(-t, r, b + h), pt(-t, r, b - h)] : [pt(t, r, b - h * .6), pt(t, r, b + h * .6), pt(t * .7, r, b + h), pt(-t * .7, r, b + h), pt(-t, r, b + h * .6), pt(-t, r, b - h * .6), pt(-t * .7, r, b - h), pt(t * .7, r, b - h)]);
      }
      const fine = Array.from({ length: seg(9, 3) + 1 }, (_, i) => secs[0].map((_, j) => curve(secs.map(v => v[j]), i / seg(9, 3))));
      grid((i, j) => j === 0 || j === (hero ? 4 : 2) ? cast : slate, fine, { closed: true });
      ties.push(fine[0][0]);
    }
    L(slate, [[-.050, 0], [-.050, .018], [-.044, .024], [-.034, .034], [.034, .034], [.044, .024], [.050, .018], [.050, 0]], { n: 20 });
    // Drilled brake disc on the left, five-arm carrier.
    L(steel, [[.053, .074], [.0565, .074], [.0565, .112], [.053, .112], [.053, .074]], { n: 48 });
    L(satin, [[.050, .022], [.0545, .026], [.0545, .076]], { n: 5 });
    if (hero) for (let k = 0; k < 24; k++) for (const [r, o] of k % 2 ? [[.083, 0], [.103, 0]] : [[.093, 0]]) {
      const a = TAU * k / 24, p = [.0568, R + r * sin(a), z + r * cos(a)];
      ties.push(lathe(black, [[0, .0034], [.0001, 0]], p, { n: 6, least: 5 })[0][0]);
    }
    if (hero) { // valve
      const p = [0, R + .139, z];
      tube(satin, [p, [.012, R + .112, z]], .0035, { n: 6 });
    }
    link(satin, ...ties);
  }
  const axle = g.userData.wheelContact = { front: FRONT, rear: REAR, track: 0 };
  wheel(REAR);
  const indices = s.c.length / 3;
  wheel(FRONT);
  if (hero) { axle.rimIndices = indices; axle.radius = R; }

  // ---- fork, brake, front mudguard ----
  const forkTop = [.098, .70, .525], forkAxle = [.092, R, FRONT];
  both(i => {
    const A = at(i, forkAxle), T = at(i, forkTop), p = t => mix(A, T, t);
    tube(slate, [add(A, [0, -.018, .003]), p(.16), p(.55)], [.021, .025, .024], { n: 16 });
    tube(silver, [p(.53), T], .0165, { n: 14 });
    lathe(black, [[-.006, .0245], [.008, .027], [.016, .0245], [.018, .017]], p(.54), { axis: add(T, A, -1), n: 14 });
    lathe(steel, [[0, 0], [0, .013], [.012, .013], [.015, .009], [.015, 0]].map(([x, r]) => [x + .022, r]), A, { axis: [i, 0, 0], n: 6, least: 6 });
    // Reflector on the fork leg.
    lathe([.95, .30, .03], [[0, .014], [.004, .013], [.005, 0]], add(p(.36), [i * .024, 0, 0]), { axis: [i, 0, 0], n: 14 });
  });
  lathe(steel, [[-.092, .009], [.092, .009]], [0, R, FRONT], { n: 10 });
  { // two-piston calliper bracketed to the left leg
    const c = add([.074, R, FRONT], [0, .082, -.062]);
    box(bronze, c, [.040, .036, .066], .010, p => [p[0], p[1] * .8 - p[2] * .6, p[2] * .8 + p[1] * .6]);
    lathe(satin, [[0, .013], [.004, .012], [.004, 0]], add(c, [.020, .010, .013]), { n: 14 });
    lathe(satin, [[0, .013], [.004, .012], [.004, 0]], add(c, [.020, -.012, -.015]), { n: 14 });
    tube(slate, [add(c, [.004, 0, 0]), [.094, .36, .605]], .010, { n: 8 });
    link(slate, add(c, [0, .0144, .0108]), [.094, .62, .55], [.094, .66, .54]); // stays with the fork
    tube(black, [add(c, [.012, .03, -.02]), [.125, .46, .56], [.115, .62, .50], [.07, .80, .47]], .0045, { n: 8 });
  }
  {
    const rows = 26, from = .13 * PI, to = .98 * PI, sheet = [], w = t => curve([[.030], [.060], [.072], [.075], [.074], [.071], [.060]], t)[0];
    for (let i = 0; i <= seg(rows, 14); i++) {
      const t = i / seg(rows, 14), a = from + (to - from) * t, r0 = .2915 - .006 * t;
      sheet.push(Array.from({ length: seg(12, 8) + 1 }, (_, j, l) => {
        const u = -1 + 2 * j / seg(12, 8), v = Math.sign(u) * abs(u) ** .8, r = r0 - .052 * abs(v) ** 3.2 * (t < .12 ? t / .12 : 1) + .003 * Math.exp(-(((abs(v) - .34) / .09) ** 2));
        return [w(t) * v, R + r * sin(a), FRONT + r * cos(a)];
      }));
    }
    const cut = Math.round(sheet.length * .74);
    grid(paint, sheet.slice(0, cut + 1));
    grid(satin, sheet.slice(cut));
    const inner = sheet.map(r => r.map(p => add([p[0] * .95, p[1], p[2]], [0, (p[1] - R) / .29, (p[2] - FRONT) / .29], -.004)));
    grid(black, inner);
    for (const j of [0, sheet[0].length - 1]) grid(black, [sheet.map(r => r[j]), inner.map(r => r[j])]);
    for (const i of [0, sheet.length - 1]) grid(black, [sheet[i], inner[i]]);
    both(i => patch(satin, [[[.0735, .44, .77], [.0745, .47, .70], [.0745, .47, .62]].map(p => at(i, p)), [[.079, .36, .70], [.088, .385, .655], [.080, .37, .60]].map(p => at(i, p))], 3, 6, { rim: .004, mirror: false, inside: [0, .4, .65] }));
  }

  // ---- front cowl ----
  const nose = patch(paint, [
    [[0, 1.006, .628], [.055, 1.003, .622], [.108, .994, .600], [.148, .978, .560], [.170, .960, .500], [.176, .948, .430]],
    [[0, .945, .718], [.066, .940, .698], [.128, .930, .660], [.180, .914, .600], [.212, .896, .520], [.222, .886, .420]],
    [[0, .872, .785], [.076, .866, .755], [.146, .858, .706], [.204, .848, .636], [.240, .834, .535], [.250, .826, .412]],
    [[0, .800, .832], [.070, .786, .796], [.144, .776, .730], [.206, .764, .646], [.242, .750, .535], [.250, .742, .405]],
    [[0, .722, .806], [.058, .708, .770], [.124, .698, .702], [.184, .682, .622], [.226, .660, .522], [.236, .646, .402]],
    [[0, .650, .744], [.046, .640, .716], [.100, .626, .666], [.156, .606, .600], [.202, .578, .516], [.218, .556, .405]],
    [[0, .604, .690], [.038, .596, .672], [.084, .580, .634], [.136, .554, .578], [.184, .518, .505], [.206, .490, .405]],
  ], hero ? 34 : 45, hero ? 30 : 42, { rim: .012, rimColor: satin, edges: [1, 1, 0, 1], inside: [0, .78, .45] });
  const noseZ = over(nose, 0, 1, 2), face = (x, y, d = 0) => {
    const f = (a, b) => noseZ(abs(a), b), h = .01, u = (f(x - h, y) - f(x + h, y)) / 2 / h, v = (f(x, y - h) - f(x, y + h)) / 2 / h, l = Math.hypot(u, v, 1);
    return [x + d * u / l, y + d * v / l, f(x, y) + d / l];
  };
  // Street curves are cut coarser. Their trim gets more stations and stands a little prouder so that no facet of the cowl shows through.
  const lift = hero ? 0 : .0015, dense = hero ? 1 : 1.4;
  // A lens or trim piece laid on the cowl between two outlines, standing d proud of it with its edge returned.
  function decal(color, low, high, d, { nu = 4, nv = 18, side = 1, edge = black, surface = face, sink = .012 } = {}) {
    const a = resample(low, seg(nv * dense, 3)), b = resample(high, seg(nv * dense, 3)), rows = seg(nu * dense, 1);
    const flat = Array.from({ length: rows + 1 }, (_, i) => a.map((p, j) => mix(p, b[j], i / rows)));
    grid(color, flat.map(r => r.map(([x, y]) => surface(side * x, y, d + lift))));
    for (const line of [flat[0], flat[rows], flat.map(r => r[0]), flat.map(r => r.at(-1))]) grid(edge, [d + lift, -sink].map(h => line.map(([x, y]) => surface(side * x, y, h))));
  }
  const sideX = over(nose.map(r => r.map(p => [p[2], p[1], p[0]])), 0, 1, 2);
  // Dark centre mask from the nose down to the intake.
  decal(satin, [[-.052, .634], [0, .624], [.052, .634]], [[-.018, .748], [0, .752], [.018, .748]], .002, { nu: 8, nv: 10 });
  for (const y of [.652, .666, .680]) decal(groove, [[-.036, y - .003], [0, y - .009], [.036, y - .003]], [[-.034, y + .003], [0, y - .003], [.034, y + .003]], .004, { nu: 1, nv: 10, sink: .002 });
  both(side => {
    const o = { side };
    // Lamp unit: gloss housing swept up to the outer corner, light guide along its brow, two recessed low beams, a day light below
    // and the indicator at the tip.
    decal(0x0c1015, [[.012, .752], [.040, .708], [.100, .722], [.158, .776], [.199, .862]], [[.010, .764], [.060, .808], [.112, .844], [.160, .873], [.203, .892]], .003, { ...o, nu: 6, nv: 22 });
    decal(ice, [[.018, .760], [.062, .800], [.112, .834], [.150, .858], [.176, .871]], [[.018, .769], [.060, .811], [.110, .845], [.149, .869], [.176, .882]], .008, { ...o, nu: 1, nv: 22 });
    decal(ice, [[.036, .722], [.062, .717], [.098, .727], [.128, .750]], [[.034, .729], [.062, .725], [.095, .735], [.122, .756]], .007, { ...o, nu: 1, nv: 12 });
    decal(0x36424d, [[.030, .752], [.054, .735], [.098, .745], [.148, .790]], [[.030, .762], [.064, .790], [.106, .818], [.150, .844]], .0045, { ...o, nu: 5, nv: 16, edge: slate });
    for (const [x, y, r] of [[.062, .760, .0165], [.106, .782, .0165]]) {
      const p = face(side * x, y, -.002), axis = [side * .12, -.05, 1];
      lathe(0x5c6b78, [[0, r * 1.12], [.0085, r * 1.1], [.0085, r * .9], [.004, r * .82, 0x0d141b], [.005, r * .74, 0x6f98ac], [.008, r * .45, ice], [.0095, 0]], p, { axis, n: 20 });
    }
    decal(amber, [[.164, .798], [.180, .826], [.193, .858]], [[.158, .822], [.176, .850], [.193, .872]], .007, { ...o, nu: 2, nv: 8 });
    // Swept side vent with a bright lower edge.
    const flat = { surface: (z, y, d = 0) => [side * (sideX(z, y) + d), y, z], nu: 3, nv: 14 };
    decal(groove, [[.425, .700], [.500, .690], [.575, .672], [.625, .650]], [[.425, .742], [.500, .726], [.575, .700], [.628, .664]], .002, { ...flat, sink: .008 });
    for (const t of [.25, .6]) decal(satin, [[.430, .700 + t * .040], [.500, .690 + t * .036], [.590, .667 + t * .026]], [[.430, .708 + t * .040], [.500, .697 + t * .036], [.590, .672 + t * .026]], .006, { ...flat, nu: 1 });
    if (hero) decal(silver, [[.425, .694], [.500, .684], [.575, .666], [.628, .644]], [[.425, .700], [.500, .690], [.575, .672], [.628, .649]], .005, { ...flat, nu: 1, edge: silver });
  });
  decal(silver, [[-.016, .776], [0, .768], [.016, .776]], [[-.010, .794], [0, .797], [.010, .794]], .005, { nu: 2, nv: 10, edge: silver }); // blank badge

  // Leg shield: outer wings in the body colour, dark inner wall, lower skirt.
  patch(paint, [
    [[.214, .572, .555], [.226, .556, .490], [.226, .545, .415]],
    [[.200, .470, .505], [.219, .455, .445], [.220, .446, .384]],
    [[.176, .345, .425], [.200, .335, .372], [.203, .330, .318]],
    [[.146, .238, .345], [.166, .232, .300], [.170, .230, .255]],
  ], 14, 8, { rim: .010, rimColor: satin, inside: [0, .4, .30] });
  patch(satin, [
    [[0, .598, .640], [.09, .580, .612], [.150, .553, .570], [.206, .560, .530]],
    [[0, .470, .345], [.09, .470, .352], [.150, .465, .380], [.196, .465, .480]],
    [[0, .340, .340], [.07, .335, .345], [.125, .335, .365], [.172, .340, .405]],
    [[0, .215, .325], [.06, .215, .325], [.110, .220, .325], [.142, .235, .330]],
  ], 12, 10, { inside: [0, .4, .1] });
  const wall = patch(black, [
    [[0, .945, .330], [.07, .945, .335], [.130, .942, .355], [.178, .935, .395], [.216, .900, .420]],
    [[0, .840, .325], [.07, .840, .330], [.140, .835, .350], [.205, .825, .385], [.243, .815, .418]],
    [[0, .700, .318], [.07, .698, .328], [.140, .692, .356], [.200, .680, .388], [.238, .662, .412]],
    [[0, .560, .312], [.07, .555, .330], [.130, .550, .362], [.185, .540, .386], [.219, .520, .402]],
    [[0, .440, .300], [.066, .440, .325], [.120, .440, .358], [.175, .430, .372], [.216, .415, .366]],
    [[0, .366, .290], [.066, .366, .322], [.120, .366, .350], [.172, .366, .352], [.212, .366, .322]],
  ], 22, 18, { inside: [0, .6, .60] });
  { // glove box lid, key switch and bag hook on the rider's side
    const wallZ = over(wall.map(r => r.map(p => [p[0], p[1], -p[2]])), 0, 1, 2), on = (x, y, d = 0) => [x, y, -wallZ(abs(x), y) - d];
    decal(satin, [[.055, .690], [.125, .686], [.190, .696]], [[.055, .815], [.125, .822], [.200, .812]], .005, { surface: on, nu: 8, nv: 12 });
    decal(slate, [[.108, .792], [.150, .792]], [[.108, .802], [.150, .802]], .009, { surface: on, nu: 1, nv: 4 });
    lathe(slate, [[0, .024], [.010, .023], [.012, .019, black], [.012, .006, steel], [.016, .004], [.016, 0]], on(-.075, .800), { axis: [0, .1, -1], n: 22 });
    lathe(black, [[0, .015], [.006, .014], [.007, 0]], on(-.150, .780), { axis: [-.2, 0, -1], n: 16 });
    const h = on(0, .735);
    tube(steel, [h, add(h, [0, -.004, -.03]), add(h, [0, .018, -.040])], .005, { n: 8 });
  }

  // Smoked screen on a black base, with its edge catching light.
  const screen = [
    [[0, .962, .690], [.062, .960, .680], [.112, .950, .650], [.146, .936, .604]],
    [[0, 1.030, .638], [.066, 1.027, .630], [.120, 1.016, .603], [.154, 1.000, .556]],
    [[0, 1.088, .592], [.062, 1.084, .585], [.112, 1.072, .560], [.142, 1.054, .517]],
    [[0, 1.124, .556], [.044, 1.121, .551], [.082, 1.110, .533], [.108, 1.094, .500]],
  ];
  patch(smoke, screen, 14, 14, { rim: .005, rimColor: 0x86a6b6, edges: [0, 1, 0, 1], inside: [0, .9, .45] });
  patch(black, [screen[0].map(p => add(p, [p[0] * .06, -.008, .012])), screen[0].map((p, j) => add(p, [p[0] * .05, .028 - j * .004, -.014]))], 3, 14, { rim: .008, edges: [1, 1, 0, 1], inside: [0, .9, .45] });
  for (const i of [-1, 0, 1]) lathe(steel, [[0, .006], [.003, .005], [.004, 0]], [i * .078, .968 - abs(i) * .004, .694 - abs(i) * .012], { axis: [i * .2, .5, .9], n: 10 });

  // ---- handlebar and instruments ----
  pod(black, [[.300, .070, .945, .990], [.345, .120, .935, 1.022], [.42, .150, .925, 1.040], [.50, .148, .930, 1.034], [.575, .120, .945, 1.012], [.615, .07, .955, .985]], { n: 26, k: 4, p: .78 });
  {
    // Meter: hooded panel tilted to the rider. Neutral bars, no reading.
    const O = [0, 1.016, .336], U = [0, .86, .51], N = [0, .51, -.86], P = (x, y, d = 0) => add(add([x, O[1], O[2]], U, y), N, d);
    const plate = (c, w, h, r, d, t) => {
      const ring = (k, d) => Array.from({ length: seg(28, 16) }, (_, j) => { const f = TAU * j / seg(28, 16), p = v => Math.sign(v) * abs(v) ** .5; return P(w * k * p(cos(f)), h * k * p(sin(f)), d); });
      grid(c, [ring(1, d - t), ring(1, d), ring(.96, d + .002)], { closed: true });
      K.cap(c, ring(.96, d + .002), false);
    };
    plate(satin, .100, .044, 0, .012, .030);
    plate(0x0d1722, .084, .034, 0, .014, .004);
    const bar = (c, x, y, w, h, d = .0172) => quad(c, P(x - w, y - h, d), P(x + w, y - h, d), P(x + w, y + h, d), P(x - w, y + h, d));
    for (let j = 0; j < 12; j++) bar(j > 9 ? 0xf19b54 : 0x7fd0d8, -.055 + j * .010, .022, .0034, .0030 + j * .0004);
    for (const x of [-.050, .050]) bar(0x6fa9b5, x, -.014, .016, .0016);
    for (const x of [-.009, .009]) for (const [dx, dy, w, h] of [[0, .008, .005, .001], [0, 0, .005, .001], [0, -.008, .005, .001], [-.0058, .004, .001, .0036], [.0058, .004, .001, .0036], [-.0058, -.004, .001, .0036], [.0058, -.004, .001, .0036]]) bar(dy ? 0x9fb4ba : 0x2a3a44, x + dx, dy - .003, w, h);
    patch(black, [[[0, 1.066, .378], [.06, 1.064, .376], [.108, 1.050, .372]], [[0, 1.074, .330], [.055, 1.071, .330], [.098, 1.058, .330]]], 4, 8, { rim: .005, inside: [0, .98, .36] });
  }
  both(i => {
    const P = p => at(i, p);
    tube(satin, [P([.06, .985, .425]), P([.13, 1.000, .400]), P([.20, 1.017, .360]), P([.245, 1.02, .35])], .0135, { n: 14 });
    // Grip, ribbed around the hand, with a weighted end.
    const ribs = [[.232, .0215], [.236, .0215], [.238, .0185]];
    for (let k = 0; k < (hero ? 8 : 5); k++) { const x = .240 + k * .084 / (hero ? 8 : 5), w = .084 / (hero ? 8 : 5); ribs.push([x + w * .2, .0185], [x + w * .35, .0197], [x + w * .8, .0197], [x + w * .95, .0185]); }
    ribs.push([.327, .0185], [.329, .0220], [.334, .0220], [.336, .016]);
    lathe(black, ribs.map(([x, r]) => [i * x, r]), [0, 1.02, .35], { n: 20 });
    lathe(steel, [[.336, .015], [.340, .0185], [.352, .0185], [.356, .014], [.356, 0]].map(([x, r]) => [i * x, r]), [0, 1.02, .35], { n: 18 });
    // Switch cluster, brake reservoir, blade lever.
    box(satin, P([.213, 1.020, .352]), [.040, .052, .050], .012);
    box(slate, P([.213, 1.030, .325]), [.020, .010, .006], .002);
    box(i > 0 ? 0xc9ced1 : 0xb63a2c, P([.213, 1.012, .325]), [.018, .008, .006], .002);
    box(satin, P([.196, 1.034, .394]), [.054, .030, .034], .007);
    box(slate, P([.196, 1.051, .394]), [.056, .006, .036], .002);
    tube(silver, [P([.200, 1.016, .398]), P([.232, 1.013, .408]), P([.285, 1.010, .402]), P([.328, 1.008, .398]), P([.344, 1.010, .404])], [.0085, .0065, .0060, .0055, .0070], { n: 10, flat: .7 });
    // Mirror: curved stalk, rounded shell, glass facing back.
    tube(black, [P([.196, 1.050, .400]), P([.212, 1.070, .425]), P([.252, 1.082, .452]), P([.292, 1.086, .468])], .0055, { n: 10 });
    const c = [.306, 1.090, .472], ring = (k, d, ww = .060) => Array.from({ length: seg(26, 16) }, (_, j) => {
      const f = TAU * j / seg(26, 16), p = v => Math.sign(v) * abs(v) ** .8, x = ww * k * p(cos(f)), y = .036 * k * p(sin(f)) * (1 + .22 * cos(f));
      return P(add(c, [x, y + x * .10, d - x * .16]));
    });
    grid(black, [ring(1, -.012), ring(1.03, -.006), ring(1, .004), ring(.82, .018), ring(.5, .027), ring(.15, .030)], { closed: true });
    K.cap(black, ring(.15, .030));
    grid(satin, [ring(1, -.012), ring(.93, -.013)], { closed: true });
    grid(0x9db6c2, [ring(.93, -.0128), ring(.4, -.0128)], { closed: true });
    K.cap(0x9db6c2, ring(.4, -.0128));
  });
  tube(black, [[-.19, 1.02, .41], [-.13, .99, .47], [-.06, .955, .50], [0, .90, .48]], .0055, { n: 8 });
  tube(black, [[.19, 1.02, .41], [.13, .985, .475], [.05, .95, .50], [0, .90, .48]], .0055, { n: 8 });

  // ---- floor and belly ----
  pod(satin, [[-.20, .080, .30, .60], [-.06, .074, .31, .500], [.10, .066, .31, .432], [.25, .068, .31, .430], [.36, .080, .33, .52]], { n: 22, k: 4, p: .6 }); // centre tunnel
  both(i => {
    const P = p => at(i, p), top = z => curve([[.205], [.219], [.223], [.222], [.212]], (z + .16) / .53)[0];
    const strip = (z0, z1, n, f) => Array.from({ length: n + 1 }, (_, j) => f(z0 + (z1 - z0) * j / n));
    // Deck, rolled outer edge, then the skirt under it.
    const e = [[-.150, .066], [-.150, .110], [-.150, .160]];
    grid(black, strip(-.15, .355, seg(14, 6), z => [.060, .12, .18, 0].map((x, j) => P([j < 3 ? x : top(z), .369, z]))));
    grid(satin, strip(-.15, .355, seg(14, 6), z => { const w = top(z); return [[0, .369], [.006, .366], [.008, .357], [.004, .346]].map(([x, y]) => P([w + x, y, z])); }));
    grid(bronze, strip(-.15, .345, seg(14, 6), z => { const w = top(z); return [[.004, .346], [.0045, .340]].map(([x, y]) => P([w + x, y, z])); }));
    patch(satin, [
      [[.206, .342, -.175], [.223, .340, -.02], [.226, .340, .15], [.210, .340, .335]],
      [[.196, .285, -.185], [.208, .275, -.02], [.208, .272, .15], [.188, .280, .315]],
      [[.150, .215, -.175], [.164, .198, -.02], [.164, .196, .15], [.146, .215, .290]],
      [[.030, .196, -.160], [.030, .186, -.02], [.030, .186, .15], [.030, .200, .280]],
    ].map(r => r.map(P)), 12, 14, { mirror: false, inside: [0, .36, .08] });
    // Raised rubber strips under the shoes.
    for (let j = 0; j < 6; j++) box(slate, P([.096 + .021 * j, .3695, .055 + .006 * j]), [.007, .003, .250 - .012 * j], .0012);
    // Lower blade in the body colour.
    patch(paint, [
      [[.219, .318, -.13], [.228, .322, .06], [.219, .326, .285]],
      [[.206, .268, -.10], [.215, .262, .06], [.204, .276, .255]],
    ].map(r => r.map(P)), 4, 14, { rim: .008, rimColor: satin, mirror: false, inside: [0, .3, .08] });
    // Folding pillion peg.
    box(slate, P([.176, .352, -.262]), [.050, .016, .030], .005);
    for (let j = 0; j < 3; j++) box(black, P([.176, .3615, -.271 + j * .009]), [.044, .004, .004], .001);
    tube(slate, [P([.12, .372, -.270]), P([.158, .354, -.262])], .009, { n: 8 });
  });

  // ---- body behind the rider ----
  pod(black, [[-.86, .085, .60, .74], [-.74, .150, .56, .745], [-.52, .165, .47, .735], [-.28, .150, .40, .700], [-.10, .100, .36, .640], [.02, .060, .34, .590]], { n: 24, k: 3 });
  const flank = patch(paint, [
    [[.088, .628, .052], [.112, .585, .062], [.120, .530, .058], [.106, .470, .040]],
    [[.146, .664, -.090], [.171, .612, -.082], [.178, .540, -.085], [.160, .455, -.100]],
    [[.174, .706, -.270], [.203, .650, -.262], [.211, .575, -.265], [.186, .480, -.275]],
    [[.184, .738, -.470], [.210, .690, -.465], [.217, .628, -.470], [.190, .548, -.480]],
    [[.174, .757, -.660], [.194, .722, -.665], [.200, .680, -.675], [.176, .622, -.690]],
    [[.126, .768, -.822], [.142, .744, -.835], [.146, .716, -.850], [.126, .680, -.862]],
    [[.060, .774, -.905], [.070, .756, -.918], [.074, .732, -.928], [.062, .702, -.930]],
  ], 40, 18, { rim: .010, rimColor: satin, inside: [0, .62, -.45] });
  const flankX = over(flank.map(r => r.map(p => [p[2], p[1], p[0]])), 0, 1, 2);
  both(i => {
    const P = p => at(i, p), skin = (z, y, d = 0) => [i * (flankX(z, y) + d), y, z], o = { surface: skin };
    // Crease insert, bright line, tail vent.
    decal(satin, [[-.64, .664], [-.50, .610], [-.32, .545], [-.13, .490]], [[-.66, .690], [-.50, .656], [-.32, .598], [-.09, .535]], .003, { ...o, nu: 4, nv: 24 });
    if (hero) decal(silver, [[-.67, .694], [-.50, .660], [-.32, .602], [-.08, .538]], [[-.67, .699], [-.50, .666], [-.32, .609], [-.07, .544]], .005, { ...o, nu: 1, nv: 24, edge: silver, sink: .006 });
    if (hero) for (let j = 0; j < 4; j++) decal(groove, [[-.46 + j * .05, .628 - j * .013], [-.435 + j * .05, .621 - j * .013]], [[-.45 + j * .05, .648 - j * .013], [-.425 + j * .05, .641 - j * .013]], .004, { ...o, nu: 1, nv: 3, sink: .002 });
    // Black under-cover between the fairing and the engine.
    patch(satin, [
      [[.100, .478, .030], [.158, .466, -.110], [.180, .490, -.280], [.184, .556, -.480], [.166, .630, -.690]],
      [[.110, .420, .000], [.160, .400, -.130], [.176, .420, -.290], [.174, .490, -.470], [.150, .585, -.650]],
      [[.118, .360, -.060], [.150, .340, -.150], [.158, .360, -.290], [.150, .430, -.440], [.128, .540, -.600]],
    ].map(r => r.map(P)), 8, 20, { rim: .008, mirror: false, inside: [0, .5, -.3] });
  });

  // Two-step seat with a gripper centre panel, piping and stitching.
  const seat = [[-.775, .100, .738, .786], [-.735, .150, .734, .822], [-.660, .176, .732, .841], [-.560, .186, .728, .843], [-.475, .189, .718, .836], [-.415, .187, .708, .824], [-.360, .184, .698, .803], [-.280, .176, .682, .783], [-.180, .162, .664, .766], [-.090, .145, .647, .757], [0, .118, .632, .752], [.055, .080, .626, .735]];
  const S = pod(leather, seat, { n: 40, k: 3, p: .62 });
  {
    const n = S[0].length, ring = f => S.map(r => curve([...r, r[0]], f)), shoulder = f => ring(f).slice(2, -2);
    both(i => {
      const f = i > 0 ? .078 : .422, out = (line, d) => line.map(p => add(p, [i * d, d * .6, 0]));
      tube(0x5b4c39, out(shoulder(f), .0005), .0028, { n: 6, k: 1 / (hero ? 1 : .4), bevel: false });
      if (hero) for (const line of [out(shoulder(i > 0 ? .112 : .388), .0012)]) for (let j = 1; j + 1 < line.length; j++) for (const [a, b] of [[.05, .30], [.38, .63], [.71, .96]]) { const p = mix(line[j], line[j + 1], a), e = mix(line[j], line[j + 1], b), v = [i * .0012, .0014, 0]; quad(thread, add(p, v, -1), add(e, v, -1), add(e, v), add(p, v)); }
    });
    // Ribs across the centre panel, rider and pillion.
    const topAt = z => { for (let j = 0; j + 1 < S.length; j++) if (S[j][0][2] <= z && z <= S[j + 1][0][2]) { const t = (z - S[j][0][2]) / (S[j + 1][0][2] - S[j][0][2]); return [mix(S[j][n >> 2], S[j + 1][n >> 2], t)[1], abs(mix(S[j][0], S[j + 1][0], t)[0])]; } return [0, 0]; };
    const zs = []; for (let z = -.70; z < -.02; z += hero ? .022 : .040) if (abs(z + .39) > .05) zs.push(z);
    for (const z of zs) { const [y, w] = topAt(z), h = w * .60; tube(0x2d3239, [[-h, y - .008, z - .006], [-h * .5, y - .0005, z], [0, y + .0008, z + .004], [h * .5, y - .0005, z], [h, y - .008, z - .006]], .0035, { n: 6, k: 1, flat: .6, caps: false }); }
  }
  // Grab rail around the pillion seat.
  const rail = [[.176, .748, -.500], [.200, .772, -.560], [.202, .800, -.655], [.178, .816, -.760], [.120, .824, -.850], [0, .826, -.878]];
  tube(cast, [...rail, ...rail.slice(0, -1).reverse().map(flipX)], .0125, { n: 14, k: 6, flat: .8 });
  both(i => { tube(cast, [at(i, [.110, .822, -.856]), at(i, [.090, .768, -.845])], .011, { n: 10 }); });

  // ---- tail ----
  const tailZ = (x, y) => -.948 + .9 * x * x + 7.5 * abs(x) ** 3 + (y - .70) * .34, tail = (x, y, d = 0) => [x, y, tailZ(x, y) - d];
  {
    const T = { surface: tail, nu: 4, nv: 26, sink: .05 };
    decal(black, [[-.150, .690], [-.075, .650], [0, .640], [.075, .650], [.150, .690]], [[-.150, .744], [-.075, .762], [0, .768], [.075, .762], [.150, .744]], 0, T);
    both(side => {
      decal(ruby, [[.010, .722], [.060, .722], [.110, .722], [.141, .728]], [[.010, .734], [.060, .737], [.110, .736], [.141, .737]], .006, { ...T, side, nu: 1, nv: 14, sink: .004, edge: 0x7c1220 });
      decal(ruby, [[.010, .706], [.050, .690], [.090, .686], [.126, .700]], [[.010, .714], [.050, .698], [.090, .694], [.124, .708]], .006, { ...T, side, nu: 1, nv: 12, sink: .004, edge: 0x7c1220 });
      decal(amber, [[.066, .701], [.092, .698], [.120, .709]], [[.066, .714], [.092, .714], [.120, .717]], .005, { ...T, side, nu: 1, nv: 8, sink: .004 });
    });
    decal(0x8f1626, [[-.046, .666], [0, .661], [.046, .666]], [[-.050, .686], [0, .681], [.050, .686]], .005, { ...T, nu: 2, nv: 12, sink: .004, edge: 0x4a0d15 });
  }
  // Rear mudguard with the plate and its lamp.
  patch(satin, [
    [[0, .660, -.905], [.050, .660, -.900], [.088, .665, -.870]], [[0, .590, -.925], [.052, .590, -.918], [.090, .600, -.880]],
    [[0, .500, -.938], [.048, .500, -.932], [.080, .505, -.900]], [[0, .400, -.930], [.044, .402, -.925], [.070, .410, -.900]],
  ], 14, 10, { rim: .008, inside: [0, .52, -.7] });
  box(0xeef1f0, [0, .508, -.950], [.205, .128, .003], .001);
  box(0x2f5f9c, [0, .508, -.9495], [.211, .134, .0025], .001);
  box(satin, [0, .508, -.946], [.217, .140, .004], .002);
  for (const x of [-.07, .07]) lathe(steel, [[0, .006], [-.003, .005], [-.004, 0]], [x, .558, -.952], { axis: [0, 0, 1], n: 8 });
  box(black, [0, .592, -.948], [.070, .018, .026], .006);
  lathe([.62, .03, .016], [[0, .020], [-.004, .019], [-.006, 0]], [0, .418, -.935], { axis: [0, 0, 1], n: 18 });

  // ---- engine, belt cover, exhaust, suspension ----
  // Hugger over the back tyre.
  {
    const n = seg(14, 8), sheet = Array.from({ length: n + 1 }, (_, i) => { const a = PI * (.22 + .52 * i / n); return Array.from({ length: 9 }, (_, j) => { const u = -1 + j / 4, r = .284 - .035 * abs(u) ** 3; return [.066 * u, R + r * sin(a), REAR + r * cos(a)]; }); });
    grid(satin, sheet);
    link(satin, sheet[0][4], [0, .60, -.40]);
  }
  pod(slate, [[-.80, .018, .222, .300, .118], [-.77, .032, .194, .326, .118], [-.68, .040, .176, .340, .120], [-.52, .040, .180, .335, .120], [-.36, .040, .176, .330, .118], [-.24, .037, .180, .322, .114], [-.19, .022, .212, .300, .108]], { n: 26, k: 5, p: .62 });
  // Cover plate, cooling fins, round pulley boss, screws.
  pod(satin, [[-.74, .012, .214, .306, .152], [-.68, .014, .200, .318, .154], [-.42, .014, .200, .314, .154], [-.30, .010, .222, .296, .150]], { n: 20, k: 4, p: .5 });
  for (const [z, r] of [[-.665, .046], [-.300, .040]]) lathe(cast, [[0, r + .006], [.010, r + .004], [.013, r - .004, satin], [.010, r - .010, slate], [.013, r * .5, cast], [.017, r * .32], [.017, 0]], [.156, .258, z], { n: 26 });
  for (let j = 0; j < 7; j++) box(slate, [.169, .258, -.590 + j * .037], [.006, .078 - abs(j - 3) * .006, .012], .003);
  for (const [y, z] of [[.332, -.70], [.334, -.52], [.330, -.34], [.184, -.68], [.186, -.50], [.184, -.33], [.21, -.215], [.30, -.215]]) lathe(steel, [[0, .008], [.006, .008], [.008, .005], [.008, 0]], [.146, y, z], { n: 6, least: 6 });
  // Crankcase, finned cylinder, air box.
  pod(cast, [[-.42, .060, .200, .310, -.010], [-.30, .078, .176, .345, -.008], [-.16, .072, .184, .345, -.006], [-.09, .050, .210, .320, -.004]], { n: 20, k: 4, p: .7 });
  for (let j = 0; j < 5; j++) box(slate, [-.005, .290, -.075 + j * .020], [.150 - j * .006, .110, .008], .004);
  pod(satin, [[-.80, .030, .385, .455, .118], [-.74, .042, .362, .486, .120], [-.56, .046, .356, .492, .120], [-.44, .036, .366, .470, .116]], { n: 22, k: 4, p: .55 });
  tube(black, [[.110, .43, -.45], [.070, .42, -.37], [.02, .37, -.30]], .022, { n: 12 });
  tube(slate, [[-.074, R, REAR], [-.082, .268, -.50], [-.060, .275, -.32]], [.024, .021, .024], { n: 12, flat: 1.5 }); // right arm
  both(i => {
    const lo = at(i, [.112, .318, -.716]), hi = at(i, [.120, .588, -.596]), p = t => mix(lo, hi, t);
    tube(slate, [lo, p(.42)], .015, { n: 12 });
    tube(silver, [p(.40), hi], .0075, { n: 10 });
    if (hero) coil(bronze, p(.17), p(.87), .0245, .0046, 7, 5);
    else lathe(bronze, Array.from({ length: 11 }, (_, k) => [.050 + .0193 * k, k & 1 ? .0285 : .0200]), lo, { axis: add(hi, lo, -1), n: 10 }); // wound look
    for (const t of [.15, .88]) lathe(satin, [[-.004, .012], [-.004, .031], [.004, .031], [.004, .012]], p(t), { axis: add(hi, lo, -1), n: 18 });
    for (const e of [lo, hi]) lathe(steel, [[-.016, 0], [-.016, .013], [.016, .013], [.016, 0]], e, { n: 12 });
  });
  lathe(steel, [[-.100, 0], [-.100, .014], [-.060, .014]], [0, R, REAR], { n: 6, least: 6 });
  // Header pipe under the engine to the silencer on the right.
  tube(cast, [[-.020, .225, -.060], [-.040, .165, -.075], [-.090, .150, -.160], [-.128, .165, -.290], [-.140, .205, -.390]], .0165, { n: 14 });
  {
    const a = [-.146, .215, -.400], b = [-.166, .338, -.850], o = { n: 26, flat: 1.28, up: [0, 1, 0] };
    tube(satin, [a, mix(a, b, .10), mix(a, b, .22), mix(a, b, .6), mix(a, b, .92), b], [.018, .034, .0455, .050, .049, .043], { ...o, k: 5 });
    const d = add(b, a, -1), l = Math.hypot(...d), ax = d.map(v => v / l);
    lathe(steel, [[-.004, .043], [.006, .044], [.012, .036], [.010, .026], [.008, .021]], b, { axis: ax, n: 26 });
    lathe(cast, [[-.03, .019], [.026, .019], [.026, .015, groove], [-.01, .015, groove], [-.01, 0]], add(b, [0, -.004, 0]), { axis: ax, n: 18 });
    // Heat shield standing off the can, slotted.
    const shell = (u, f, r = .061) => { const c = mix(a, b, u); return [c[0] - r * cos(f), c[1] + r * 1.22 * sin(f), c[2]]; }, m = seg(22, 10);
    const sheet = Array.from({ length: m + 1 }, (_, i) => { const u = .24 + .60 * i / m, e = 1 - (2 * i / m - 1) ** 6 * .35; return Array.from({ length: 9 }, (_, j) => shell(u, (-.62 + 1.42 * j / 8) * e)); });
    grid((i, j) => i > 2 && i < m - 3 && i % 3 === 0 && j > 2 && j < 6 ? groove : silver, sheet);
    for (const line of [sheet[0], sheet[m], sheet.map(r => r[0]), sheet.map(r => r[8])]) grid(cast, [line, line.map(p => add(p, [.006, 0, 0]))]);
    for (const u of [.30, .78]) lathe(steel, [[0, .008], [-.004, .007], [-.005, 0]], shell(u, .1, .062), { n: 6, least: 6 });
    tube(slate, [[-.128, .290, -.640], [-.085, .262, -.655]], .012, { n: 8 });
    link(slate, [-.128, .290, -.640], [-.15, .30, -.30], [-.15, .31, -.30]); // hangs on the engine
  }
  // Centre stand folded up, side stand on the left.
  both(i => tube(black, [at(i, [.060, .200, -.360]), at(i, [.088, .150, -.440]), at(i, [.105, .128, -.560]), at(i, [.128, .122, -.590])], .0095, { n: 10 }));
  tube(black, [[-.095, .138, -.50], [.095, .138, -.50]], .008, { n: 8 });
  tube(slate, [[.120, .210, -.080], [.140, .180, -.180], [.146, .160, -.330], [.160, .152, -.350]], [.011, .010, .009, .010], { n: 10 });

  if (!hero) load(K, { cub, paint, at, both, link });
  part(g, 'body', s);
  return [[0, .76, -.12], [0, .837, -.508]];
}

// Working kit. Delivery and post: rear rack with a closed insulated box, phone holder. Country bike: open rack with a lidded crate held by
// a rubber cord, and a wire basket in front of the screen.
function load({ tube, lathe, box, grid, cap, quad, seg }, { cub, paint, at, both }) {
  const Z = -.735;
  for (const x of [-.13, 0, .13]) tube(satin, [[x, .846, Z - .215], [x, .852, Z], [x, .846, Z + .175]], .008, { n: 8, k: 2 });
  for (const z of [-.20, -.07, .06, .165]) tube(satin, [[-.155, .848, Z + z], [.155, .848, Z + z]], .007, { n: 8 });
  both(i => {
    if (cub) { tube(satin, [at(i, [.13, .846, Z - .13]), at(i, [.118, .655, -.560])], .008, { n: 12 }); tube(satin, [at(i, [.13, .846, Z + .17]), at(i, [.118, .670, -.480])], .008, { n: 12 }); return; }
    tube(satin, [at(i, [.13, .846, Z - .12]), at(i, [.165, .80, Z - .02])], .009, { n: 8 }); tube(satin, [at(i, [.13, .846, Z + .16]), at(i, [.182, .77, Z + .19])], .009, { n: 8 });
  });
  // Rounded prism: rows of [y, half width, half depth, corner radius, color].
  const prism = rows => {
    const n = seg(6, 3), m = 4 * (n + 1), ring = ([y, w, d, r]) => Array.from({ length: m }, (_, j) => { const c = j / (n + 1) | 0, f = (c + (j % (n + 1)) / n) * PI / 2; return [(c === 0 || c === 3 ? 1 : -1) * (w - r) + r * cos(f), y, Z + (c < 2 ? 1 : -1) * (d - r) + r * sin(f)]; });
    const P = rows.map(ring);
    grid(i => rows[i][4], P, { closed: true });
    cap(rows[0][4], P[0], false); cap(rows.at(-2)[4], P.at(-1), true);
  };
  if (!cub) {
    prism([[.858, .205, .195, .045, satin], [.866, .212, .202, .05, satin], [.892, .214, .204, .05, paint], [1.190, .219, .209, .05, black], [1.193, .216, .206, .048, black], [1.200, .216, .206, .048, paint], [1.203, .225, .215, .054, paint], [1.236, .225, .215, .054, paint], [1.258, .212, .202, .06, paint], [1.266, .170, .160, .06, paint], [1.268, .1, .1, .06]]);
    for (const x of [-.085, .085]) { box(satin, [x, 1.200, Z - .216], [.034, .058, .012], .004); box(steel, [x, 1.186, Z - .223], [.022, .022, .006], .002); box(satin, [x, 1.203, Z + .213], [.044, .034, .012], .004); }
    box(0xe5c861, [0, 1.055, Z - .2075], [.250, .016, .003], .001);
    box(0xb53a2a, [0, 1.036, Z - .2075], [.250, .016, .003], .001);
    both(i => { box(0xe5c861, [i * .2175, 1.055, Z], [.003, .016, .270], .001); tube(black, [[i * .222, 1.075, Z - .055], [i * .240, 1.090, Z - .045], [i * .240, 1.090, Z + .045], [i * .222, 1.075, Z + .055]], .006, { n: 8 }); });
    for (const x of [-.12, 0, .12]) box(paint, [x, 1.266, Z], [.040, .010, .270], .004);
    // Phone on its clamp, screen towards the rider.
    const T = ([x, y, z]) => [x, y * .82 - z * .57, z * .82 + y * .57];
    tube(satin, [[-.105, 1.02, .405], [-.105, 1.052, .392]], .007, { n: 8 });
    box(satin, [-.105, 1.075, .385], [.080, .150, .010], .004, T);
    box(0x0c1219, add([-.105, 1.075, .385], T([0, 0, -.006])), [.071, .140, .004], .002, T);
    box(0x3f7f9a, add([-.105, 1.075, .385], T([0, .012, -.0085])), [.062, .096, .001], .0004, T);
  } else {
    const green = 0x2f6b3b, dark = 0x204d2c;
    prism([[.858, .180, .178, .03, green], [1.085, .206, .200, .035, green], [1.088, .214, .208, .038, dark], [1.106, .214, .208, .038, dark], [1.110, .205, .199, .036, dark], [1.114, .222, .216, .04, dark], [1.138, .222, .216, .04, dark], [1.146, .205, .199, .05, dark], [1.147, .1, .1, .05]]);
    // Ribs of the moulded crate.
    const w = y => .180 + (y - .858) / .227 * .026;
    for (let j = 0; j < 7; j++) { const x = -.135 + j * .045; for (const e of [-1, 1]) tube(dark, [[x, .872, Z + e * (w(.872) - .004)], [x * 1.05, 1.075, Z + e * (w(1.075) - .008)]], .006, { n: 6 }); both(i => tube(dark, [[i * (w(.872) + .001), .872, Z + x], [i * (w(1.075) + .001), 1.075, Z + x * 1.05]], .006, { n: 6 })); }
    for (const x of [-.10, .10]) tube(groove, [[x, .850, Z - .185], [x, 1.00, Z - .206], [x, 1.125, Z - .222], [x, 1.151, Z - .195], [x, 1.151, Z], [x, 1.151, Z + .195], [x, 1.125, Z + .222], [x, 1.00, Z + .206], [x, .850, Z + .175]], .0055, { n: 6, k: 2 });
    // Wire basket over the front mudguard, under the lamp.
    const y0 = .705, y1 = .878, B = (x, z, t) => [x * (.126 + .030 * t), y0 + (y1 - y0) * t, .672 + z * (.080 + .022 * t)], wire = (...p) => tube(slate, p, .0026, { n: 4, bevel: false, caps: false });
    for (const [t, r] of [[0, .005], [.5, .0032], [1, .0065]]) tube(slate, [B(-1, -1, t), B(1, -1, t)], r, { n: 6 }), tube(slate, [B(-1, 1, t), B(1, 1, t)], r, { n: 6 }), both(i => tube(slate, [B(i, -1, t), B(i, 1, t)], r, { n: 6 }));
    for (let j = 0; j <= 10; j++) { const x = -1 + j / 5; wire(B(x, -1, 1), B(x, -1, 0)); wire(B(x, 1, 1), B(x, 1, 0)); wire(B(x, -1, 0), B(x, 1, 0)); }
    for (let j = 1; j < 7; j++) both(i => wire(B(i, -1 + j / 3.5, 1), B(i, -1 + j / 3.5, 0)));
    both(i => { tube(satin, [at(i, [.075, .702, .52]), at(i, [.078, .700, .745])], .006, { n: 6 }); tube(satin, [at(i, [.078, .700, .72]), at(i, [.074, .40, .665])], .005, { n: 6 }); });
  }
}

// Rider of the street scooters, a mesh of its own so that parked scooters stay empty. Padded riding suit, gloves, boots and a full-face
// helmet, no maker's marks. Hands, soles and seat meet the contact points of the scooter.
function seated(s, tri) {
  const { grid, cap, tube, lathe, box } = kit((c, a, b, d) => tri(s, c, a, b, d), .6), pw = (x, p) => Math.sign(x) * abs(x) ** p;
  const suit = 0x344759, dark = 0x273541, trousers = 0x263142, glove = 0x191d24, boot = 0x212734, reflective = 0xbfcfc8, shell = 0xdfe5e3, visor = 0x1e3546;
  // Rounded body from [height, half width, centre z, half depth] rows.
  const body = (color, rows, { n = 20, k = 3, p = .8, from = 0, to = 1, out = 0 } = {}) => {
    const all = resample(rows, (rows.length - 1) * k), m = all.length - 1, P = all.slice(Math.round(from * m), Math.round(to * m) + 1)
      .map(([y, w, z, d]) => Array.from({ length: n }, (_, j) => { const a = TAU * j / n; return [(w + out) * pw(cos(a), p), y, z - (d + out) * pw(sin(a), p)]; }));
    grid(color, P, { closed: true, flip: true });
    cap(color, P[0], true); cap(color, P.at(-1), false);
    return P;
  };
  const torso = [[.752, .128, -.170, .112], [.800, .158, -.166, .134], [.880, .160, -.142, .128], [.985, .176, -.112, .130], [1.090, .197, -.086, .137], [1.165, .188, -.066, .126], [1.222, .128, -.046, .094], [1.262, .074, -.034, .072]];
  body(suit, torso);
  body(reflective, torso, { from: .555, to: .60, out: .0035 });
  body(dark, torso, { from: .165, to: .215, out: .005 }); // jacket hem
  body(dark, [[1.228, .094, -.040, .082], [1.262, .083, -.034, .076], [1.284, .080, -.030, .074]], { k: 3 }); // collar
  tube(steel, [[0, .895, -.006], [0, .990, .022], [0, 1.090, .053], [0, 1.170, .062]], .0035, { n: 6, k: 3 }); // zip
  // Helmet: chin bar, shell, recessed visor with its seal.
  const head = [[1.232, .098, -.012, .112], [1.262, .121, -.016, .142], [1.330, .140, -.024, .163], [1.400, .140, -.034, .164], [1.452, .112, -.042, .134], [1.482, .066, -.047, .080], [1.492, .018, -.048, .022]];
  body(shell, head, { n: 26, k: 4, p: .93 });
  {
    const rows = resample(head, 60), at = (y, a, o) => { const r = rows.reduce((b, q) => abs(q[0] - y) < abs(b[0] - y) ? q : b); return [(r[1] + o) * pw(sin(a), .93), y, r[2] + (r[3] + o) * pw(cos(a), .93)]; };
    const sheet = (o, h, w) => Array.from({ length: 5 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const u = -1 + j / 8; return at(1.350 + (i / 2 - 1) * h * (1 - .30 * u ** 4), u * w, o); }));
    grid(boot, sheet(.0025, .056, 1.36)); grid(visor, sheet(.0055, .047, 1.29));
    for (const i of sides) {
      lathe(boot, [[0, .020], [.006, .019], [.009, .012], [.009, 0]], [i * .139, 1.352, -.030], { axis: [i, 0, .1], n: 16 });
    }
    box(boot, [0, 1.268, .128], [.074, .014, .012], .004);
  }
  for (const i of sides) {
    const P = (...p) => [i * p[0], p[1], p[2]];
    tube(suit, [P(.148, 1.150, -.078), P(.206, 1.080, -.040), P(.246, .962, .078), P(.264, .990, .190), P(.272, 1.012, .300)], [.076, .066, .053, .046, .037], { n: 18, k: 5 });
    tube(dark, [P(.223, 1.010, .022), P(.248, .955, .085), P(.257, .974, .150)], [.052, .061, .050], { n: 16, k: 5 }); // elbow guard
    tube(reflective, [P(.262, .989, .188), P(.264, .993, .208)], .0485, { n: 18 });
    // Glove closed around the grip.
    tube(glove, [P(.270, 1.010, .278), P(.273, 1.020, .318), P(.275, 1.030, .352)], [.041, .040, .035], { n: 14, k: 3 });
    for (let k = 0; k < 4; k++) { const x = .243 + k * .0205; tube(glove, [P(x, 1.040, .338), P(x, 1.056, .366), P(x, 1.036, .391), P(x, 1.004, .386)], [.0125, .0125, .0118, .010], { n: 8, k: 2 }); }
    tube(glove, [P(.240, 1.022, .330), P(.232, 1.004, .352), P(.240, .992, .374)], [.013, .012, .010], { n: 8, k: 2 });
    // Legs: over the saddle, knee guards, soft folds above the boot.
    tube(trousers, [P(.078, .826, -.190), P(.118, .800, -.050), P(.166, .752, .110), P(.186, .690, .196), P(.189, .575, .150), P(.190, .448, .090)], [.098, .099, .086, .076, .063, .055], { n: 20, k: 5 });
    tube(dark, [P(.172, .748, .140), P(.186, .702, .200), P(.189, .630, .182)], [.072, .083, .066], { n: 18, k: 5 });
    // Boot: shaft, foot and a sole that lies flat on the deck.
    tube(boot, [P(.190, .520, .124), P(.190, .455, .088), P(.190, .418, .080)], [.060, .058, .054], { n: 16, k: 3 });
    const foot = [[.018, .036, .412, .470], [.040, .046, .386, .486], [.090, .047, .384, .480], [.150, .045, .384, .452], [.210, .046, .384, .436], [.262, .036, .386, .424], [.286, .016, .392, .410]];
    const F = resample(foot, 12).map(([z, w, b, t]) => Array.from({ length: 12 }, (_, j) => { const a = TAU * j / 12; return [i * .190 + w * pw(cos(a), .7), (b + t) / 2 + (t - b) / 2 * pw(sin(a), .7), z]; }));
    grid(boot, F, { closed: true, flip: true }); cap(boot, F[0], true); cap(boot, F.at(-1), false);
    box(glove, [i * .190, .3785, .150], [.092, .019, .262], .006);
  }
}
