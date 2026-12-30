// The inside of the Seoul Folk Flea Market, walked into through its gate: a ground floor of stalls in seven parts named after colours, and above it
// 청춘1번가, a little street of the 1960s and 70s, with the food court. Read from the city's magazine (mediahub.seoul.go.kr 2013622, 2015127,
// 2018702, 1077685): grey painted floor with yellow edge lines, white ceiling with round lamps, round columns with the name of the part, small coloured
// number signs, rooms under eaves of blue tiles, a ticket booth, hopscotch on the floor, a red letter box, two figures with lantern heads.
// The green part sells antiques; what the other parts sell, all measures, and where things stand are estimates (추정). One hall in place of three.
import { visitor } from '../lib/visitor.js';
import { sheet, paint, builder, goods, stock, uv, rng, ZONES } from './dongmyo-goods.js';
import { curioOf, foodOpen, folkOpen, dayOf, hash } from './dongmyo-core.js';
const { sin, cos, PI, abs, min, max, hypot, atan2, floor, round } = Math, G = () => globalThis.__game;
export const HX = 21, HZ = 26, UP = 4, STAIR = { x0: -16, x1: -7, z0: 22.7, z1: 25.1 }, VOID = { x0: -8, x1: 8, z0: 10.2, z1: 18 };
const ROWS = [5.5, 12, 18.5], BLOCKS = [[-20, -12.4], [-9.2, -1.8], [1.8, 9.2], [12.4, 20]];
const WHAT = { red: ['clothes', 'hats', 'clothes'], orange: ['shoes', 'bags', 'shoes'], yellow: ['radio', 'tools', 'radio'], green: ['brass', 'junk', 'brass'], blue: ['watch', 'junk', 'watch'], navy: ['lp', 'books', 'lp'], purple: ['brass', 'folded', 'junk'] };
/** which part a block belongs to: from red at the west end to purple at the east */
export const zoneOf = (b, r) => floor((b * 3 + r) * 7 / 12);
/** every stall: middle, side it looks to, part, what it sells */
export const STALLS = BLOCKS.flatMap(([a, b], i) => ROWS.flatMap((z, r) => [-1, 1].flatMap(side => [0, 1, 2].map(k => { const zone = zoneOf(i, r), w = (b - a) / 3; return { x: a + w * (k + .5), z: z + side * .75, side, w: w - .12, zone, what: WHAT[ZONES[zone][0]][k], n: i * 18 + r * 6 + (side > 0 ? 3 : 0) + k + 1 }; }))));
export function floorAt(x, z, y) { const S = STAIR; if (x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1) { const t = (S.x1 - x) / (S.x1 - S.x0) * UP; if (y > 2 || abs(t - y) < .7) return abs(t - y) < 1.2 ? t : y > 2 ? UP : 0; } return y > UP / 2 ? UP : 0; }

/** walls and furniture as boxes [x0, x1, z0, z1, floor] and what stops a body of .3 m */
export function solidsOf() {
  const B = [], add = (x, z, w, d, f = 0) => B.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, f]), S = STAIR, V = VOID;
  for (const [a, b] of BLOCKS) for (const z of ROWS) add((a + b) / 2, z, b - a, 2.7);
  for (const x of [-10.8, 10.8]) for (const z of ROWS) add(x, z, .5, .5);
  add((S.x0 + S.x1) / 2, S.z0 - .06, S.x1 - S.x0, .12); add((S.x0 + S.x1) / 2, S.z0 - .06, S.x1 - S.x0, .12, 1); add(S.x1 + .06, (S.z0 + S.z1) / 2, .12, S.z1 - S.z0, 1); add(S.x0 + 1.6, (S.z0 + S.z1) / 2, 3.2, S.z1 - S.z0 - .1, 0);
  for (const [x, z, w, d] of [[0, V.z0 - .06, V.x1 - V.x0, .12], [0, V.z1 + .06, V.x1 - V.x0, .12], [V.x0 - .06, (V.z0 + V.z1) / 2, .12, V.z1 - V.z0], [V.x1 + .06, (V.z0 + V.z1) / 2, .12, V.z1 - V.z0]]) add(x, z, w, d, 1);
  return { add, list: B, hit(x, z, y) { const f = y > UP / 2 ? 1 : 0; if (x < -HX + .35 || x > HX - .35 || z < .35 || z > HZ - .35) return true; const on = x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1; for (const b of B) if ((b[4] === f || on && b[2] < S.z1 && b[3] > S.z0 - .3 && abs(b[3] - b[2]) < .2) && x > b[0] - .28 && x < b[1] + .28 && z > b[2] - .28 && z < b[3] + .28) { if (on && b[4] !== f && b[0] > S.x1 - .1) continue; return true; } return false; } };
}
const SHOP = [[-18.3, 1], [-13.6, 5], [-8.9, 2], [-4.2, 3], [.5, 4], [5.2, 6]]; // x of a room of 청춘1번가 and the number of its board
const TABLES = [[11.5, 11.5], [14.2, 11.5], [11.5, 14.2], [14.2, 14.2], [11.5, 17], [14.2, 17]];

export function build(THREE, { low, day, hour = 12, closed }) {
  const dusk = min(1, max(0, hour < 12 ? 7.5 - hour : hour - 17));
  const T = builder(THREE), M = goods(T), night = { value: .85 }, mat = paint(THREE, sheet(THREE, true), night, true), solid = solidsOf(), people = [], spots = [], group = new THREE.Group();
  const flat = (x0, x1, z0, z1, y, hex, down = false) => T.quad(down ? [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]] : [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], hex), wall = (ax, az, bx, bz, y0, y1, hex, q) => T.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], hex, q);
  const lampAt = (x, y, z, r = .16) => T.turn(0xffffff, x, y, z, [[0, 0], [r, 0]], 8, 'glow'), board = (n, x, y, z, w, h, yaw = 0, hex = 0xffffff) => { const c = cos(yaw), s = sin(yaw), v = (a, b) => [x + c * a, y + b, z - s * a]; T.quad([v(-w / 2, 0), v(w / 2, 0), v(w / 2, h), v(-w / 2, h)], hex, uv(n)); };
  const sits = (q, i) => !closed && !(hash('stall' + i + day) % 3) && !(low && i % 2);
  const V = VOID, S = STAIR, W2 = 3.42; T.at(0, 0, 0);
  // ---- ground floor: grey paint in panels, yellow lines along the stalls, walls, the ceiling with round lamps
  for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) flat(-HX + i * 3, -HX + i * 3 + 3, j * HZ / 9, (j + 1) * HZ / 9, 0, 0x8b8f92 + ((i * 7 + j * 5) % 4) * 0x020202);
  for (const [a, b] of BLOCKS) for (const z of ROWS) for (const s of [-1, 1]) flat(a, b, z + s * 1.45 - .04, z + s * 1.45 + .04, .006, 0xd9b233);
  const outer = (y0, y1, hex) => { wall(-HX, HZ, -HX, 0, y0, y1, hex); wall(HX, 0, HX, HZ, y0, y1, hex); wall(HX, HZ, -HX, HZ, y0, y1, hex); wall(-HX, 0, HX, 0, y0, y1, hex); };
  outer(0, W2, 0xd6d3ca); outer(UP, 9.6, 0xdedbd2);
  for (const [x0, x1, z0, z1] of [[-HX, HX, 0, V.z0], [-HX, V.x0, V.z0, V.z1], [V.x1, HX, V.z0, V.z1], [-HX, HX, V.z1, S.z0], [S.x1, HX, S.z0, HZ], [-HX, S.x0, S.z0, HZ]]) { const nx = max(1, round((x1 - x0) / 4)), nz = max(1, round((z1 - z0) / 4)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz; flat(a, b, c, d, W2, 0xe9e8e2, true); flat(a, b, c, d, UP, x1 < 9.5 && z1 < 11 ? 0xa9998a : 0xb9b4a8); if (z1 - z0 > 2) lampAt((a + b) / 2, W2 - .012, (c + d) / 2); } }
  for (const [ax, az, bx, bz] of [[V.x0, V.z0, V.x1, V.z0], [V.x1, V.z0, V.x1, V.z1], [V.x1, V.z1, V.x0, V.z1], [V.x0, V.z1, V.x0, V.z0], [S.x0, S.z0, S.x1, S.z0], [S.x1, S.z0, S.x1, S.z1]]) { wall(ax, az, bx, bz, W2, UP, 0xc9c5ba); const l = hypot(bx - ax, bz - az), n = round(l / 1.6); T.bar(0x7a4a2c, [ax, UP + 1.05, az], [bx, UP + 1.05, bz], .035, 5).bar(0xb9bdc0, [ax, UP + .15, az], [bx, UP + .15, bz], .016); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; T.bar(0xb9bdc0, [x, UP, z], [x, UP + 1.05, z], .02); } wall(ax, az, bx, bz, UP + .2, UP + .95, 0xc9d3d6); }
  // the entrance: glass doors in a red frame, the way out over them, two figures with lantern heads beside
  board('news', 0, .05, .03, 3.4, 2.5); for (const x of [-1.75, 0, 1.75]) T.box(0x8d2a24, x, 0, .06, .1, 2.6, .1); T.box(0x8d2a24, 0, 2.55, .06, 3.6, .14, .1); board('b6', 0, 2.8, .05, 1.2, .3);
  [[-2.9, 0xb7302b, 0x2d5d9a], [2.9, 0x2d5d9a, 0xb7302b]].forEach(([x, a, b]) => { T.turn(0x3a3a3e, x, 0, 1.1, [[.3, 0], [.34, .06], [.12, .1]], 10).turn(b, x, .1, 1.1, [[.16, 0], [.24, .35], [.14, .8], [.12, .85]], 10).turn(a, x, .92, 1.1, [[.12, 0], [.4, .16], [.44, .42], [.4, .5]], 12).turn(b, x, 1.42, 1.1, [[.4, 0], [.44, .1], [.36, .34], [.12, .48], [0, .5]], 12); for (const s of [-1, 1]) T.turn(0x16161a, x + s * .15, 1.3, 1.53, [[0, 0], [.035, .03], [0, .07]], 6).bar(b, [x + s * .18, .8, 1.1], [x + s * .42, .55 + (s > 0 ? .45 : 0), 1.25], .045, 5); T.bar(0xffffff, [x - .1, 1.16, 1.53], [x + .1, 1.16, 1.53], .018); solid.add(x, 1.1, .8, .8); });
  // ---- stalls: a partition of shelves between two rows, a counter full of things, a curtain and a number in the colour of the part
  for (const [i, [a, b]] of BLOCKS.entries()) ROWS.forEach((z, r) => { const zone = zoneOf(i, r), [id, , , hex] = ZONES[zone], q = uv(id === 'red' || id === 'orange' ? 'shelfB' : 'shelfA'), n = 3, w = (b - a) / n; T.box(0x5b4a3a, (a + b) / 2, 0, z, b - a, 2.55, .08); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const x0 = a + k * w + .06, x1 = x0 + w - .12, f = z + s * .3; T.quad(s > 0 ? [[x0, .75, f], [x1, .75, f], [x1, 2.3, f], [x0, 2.3, f]] : [[x1, .75, f], [x0, .75, f], [x0, 2.3, f], [x1, 2.3, f]], 0xffffff, q); T.box(0x6b5540, (x0 + x1) / 2, 2.3, z + s * .17, w, .05, .34); }
    for (const x of [a, b]) { const s = x === a ? -1 : 1; T.box(0xc9c5b8, x, 0, z, .08, 2.6, 2.5).box(hex, x, 2.2, z, .1, .4, 2.5).box(hex, x, 0, z, .1, .12, 2.5); board('z' + zone, x + s * .055, 2.28, z, 1, .24, s * PI / 2); T.quad(s > 0 ? [[x + .05, .8, z + .55], [x + .05, .8, z - .55], [x + .05, 1.6, z - .55], [x + .05, 1.6, z + .55]] : [[x - .05, .8, z - .55], [x - .05, .8, z + .55], [x - .05, 1.6, z + .55], [x - .05, 1.6, z - .55]], 0xffffff, uv('poster')); } });
  for (const [i, q] of STALLS.entries()) {
    const [id, , , hex] = ZONES[q.zone], yaw = q.side > 0 ? 0 : PI; T.at(q.x, 0, q.z, yaw); const o = { x: q.x, y: 0, z: q.z, yaw };
    if (q.what === 'folded') M.table(0, 0, q.w, .8, .62, 0x7d6a52, 0x4a3558).folded(0, 0, q.w - .1, .7, .62, i); else counter(T, M, q, i);
    // valance, number, lamp
    for (let k = 0; k < 4; k++) { const x = -q.w / 2 + k * q.w / 4; T.quad([[x, 2.32 - (k % 2) * .03, .62], [x + q.w / 4, 2.32 - (k % 2) * .03, .62], [x + q.w / 4, 2.6, .58], [x, 2.6, .58]], k % 2 ? hex : 0xe9e4d8); } T.bar(0x9a9da0, [-q.w / 2, 2.6, .58], [q.w / 2, 2.6, .58], .015); board0(T, 'w' + q.zone, 0, 2.66, .64, .9, .2); T.quad([[.45, 2.66, .63], [-.45, 2.66, .63], [-.45, 2.86, .63], [.45, 2.86, .63]], hex); if (sits(q, i)) M.stool(q.w * .34, .72, [0xb3322c, 0x2f5a9a, 0x4a4d52][i % 3], .38);
    M.lamp(0, 2.05, .35, .055); T.bar(0x222222, [0, 2.16, .35], [0, 2.6, .35], .006);
  }
  T.at(0, 0, 0);
  for (const x of [-10.8, 10.8]) ROWS.forEach((z, r) => { const zone = zoneOf(x < 0 ? (r === 2 ? 1 : 0) : (r === 0 ? 2 : 3), r), hex = ZONES[zone][3]; T.turn(0xe6e3da, x, 0, z, [[.24, 0], [.24, W2]], 14).turn(hex, x, .02, z, [[.25, 0], [.25, .9]], 14).turn(hex, x, 1.75, z, [[.25, 0], [.25, .5]], 14); for (const y of [0, PI]) board('z' + zone, x + sin(y) * .27, 1.86, z + cos(y) * .27, .5, .15, y); for (const y of [PI / 2, -PI / 2]) board('z' + zone, x + sin(y) * .27, 1.86, z + cos(y) * .27, .5, .15, y); T.turn(0xe6e3da, x, UP, z, [[.2, 0], [.2, 4.6]], 12); });
  // stairs: treads, a wall under them, a rail
  { const n = 24, run = (S.x1 - S.x0) / n, rise = UP / n; for (let i = 0; i < n; i++) { const x = S.x1 - (i + 1) * run, y = (i + 1) * rise; T.quad([[x, y, S.z1], [x + run, y, S.z1], [x + run, y, S.z0], [x, y, S.z0]], 0x9b978c).quad([[x + run, y - rise, S.z1], [x + run, y - rise, S.z0], [x + run, y, S.z0], [x + run, y, S.z1]], i % 2 ? 0x7c786e : 0x827e74).quad([[x, 0, S.z0 - .02], [x + run, 0, S.z0 - .02], [x + run, y, S.z0 - .02], [x, y, S.z0 - .02]].reverse(), 0xcfcbc0); }
    T.bar(0x7a4a2c, [S.x1, .95, S.z0], [S.x0, UP + .95, S.z0], .03, 5); for (let i = 0; i <= 8; i++) { const x = S.x1 - i * (S.x1 - S.x0) / 8, y = i * UP / 8; T.bar(0xb9bdc0, [x, y, S.z0], [x, y + .95, S.z0], .018); } board('s0', -5.2, 2.2, HZ - .04, 1.8, .4, PI); }
  // ---- upstairs: white cloth on steel, light through it
  const mixed = (a, b) => { let o = 0; for (const k of [16, 8, 0]) o |= round((a >> k & 255) * (1 - dusk) + (b >> k & 255) * dusk) << k; return o; }, skin = mixed(0x4c4b48, 0x141519), skin2 = mixed(0x454441, 0x111216);
  for (const x of [-HX, HX]) for (let j = 0; j < 6; j++) { const z0 = j * HZ / 6, z1 = (j + 1) * HZ / 6, y = z => 9.4 + 2.1 * sin(PI * z / HZ); T.quad([[x, 9.3, z0], [x, 9.3, z1], [x, y(z1), z1], [x, y(z0), z0]], 0xdedbd2); }
  for (let i = 0; i < 6; i++) { const x0 = -HX + i * 7, x1 = x0 + 7, N = 6; for (let j = 0; j < N; j++) { const z0 = j * HZ / N, z1 = (j + 1) * HZ / N, y = (z, m) => 9.4 + 2.1 * sin(PI * z / HZ) - (m ? .7 : 0), xm = (x0 + x1) / 2; T.quad([[x0, y(z0), z0], [xm, y(z0, 1), z0], [xm, y(z1, 1), z1], [x0, y(z1), z1]], skin, uv('glow')).quad([[xm, y(z0, 1), z0], [x1, y(z0), z0], [x1, y(z1), z1], [xm, y(z1, 1), z1]], skin2, uv('glow')); if (i) T.bar(0xd8d9d8, [x0, y(z0) - .06, z0], [x0, y(z1) - .06, z1], .07, 5).bar(0xd8d9d8, [x0, y(z0) - .8, z0], [x0, y(z1) - .8, z1], .045, 4).bar(0xd8d9d8, [x0, y(z0) - .8, z0], [x0, y(z1) - .06, z1], .03, 3); } }
  // the rooms of 청춘1번가: fronts at z 4.2 under eaves of blue tiles, three of them open
  for (const [x, n] of SHOP) {
    const w = 4.5, z = 4.2, y = UP, open = n === 1 || n === 5 || n === 2, col = [0, 0x8a6a48, 0x35373d, 0xd9cfb8, 0xc9b27a, 0xb79a6a, 0x9fa79a][n]; T.at(x, y, z, 0);
    for (const s of [-1, 1]) T.box(0x5a3d28, s * w / 2, 0, -2, .1, 2.7, 4); T.quad([[-w / 2, 2.7, 0], [w / 2, 2.7, 0], [w / 2, 2.7, -4], [-w / 2, 2.7, -4]], 0x6b5540).quad([[-w / 2, 0, -3.95], [w / 2, 0, -3.95], [w / 2, 2.7, -3.95], [-w / 2, 2.7, -3.95]], [0, 0xc9a877, 0x6b3a3a, 0, 0, 0xe3dac2, 0][n] || col);
    T.box(0x6b4426, 0, 2.25, .02, w, .45, .12); board0(T, 's' + n, 0, 2.27, .1, min(2.6, w - .5), .4); for (let k = 0; k < 9; k++) { const a = -w / 2 - .1 + k * (w + .2) / 9; T.quad([[a, 2.62, .75], [a + (w + .2) / 9, 2.62, .75], [a + (w + .2) / 9, 3.15, -.25], [a, 3.15, -.25]], k % 2 ? 0x2b5f9e : 0x3a74b5); } T.box(0x24507f, 0, 3.1, -.3, w + .3, .16, .24); M.lamp(-w / 2 + .3, 2.05, .25).lamp(w / 2 - .3, 2.05, .25);
    if (!open) { T.box(col, 0, 0, 0, w - .1, .8, .1); for (const s of [-1, 1]) { T.quad([[s * w / 4 - .95, .8, .05], [s * w / 4 + .95, .8, .05], [s * w / 4 + .95, 2.25, .05], [s * w / 4 - .95, 2.25, .05]], 0xffffff, uv(n === 4 ? 'books' : n === 6 ? 'news' : 'shelfA')); T.bar(0x5a3d28, [s * w / 4, .8, .07], [s * w / 4, 2.25, .07], .03); } T.box(0x5a3d28, 0, 0, .05, .16, 2.25, .1); solid.add(x, z - 2, w, 4.1, 1); }
    else { solid.add(x - w / 2, z - 2, .1, 4, 1); solid.add(x + w / 2, z - 2, .1, 4, 1); }
    if (n === 1) { for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, -2.9]]) { M.table(a, b, .75, .75, .6, 0x5a3420); for (const s of [-1, 1]) T.box(0x8c2f2b, a + s * .75, 0, b, .55, .4, .6).box(0x8c2f2b, a + s * 1.02, .4, b, .1, .5, .6); T.turn(0xf0ece0, a, .6, b, [[.03, 0], [.045, .07]], 7); solid.add(x + a, z + b, .8, .8, 1); } T.box(0x5a3420, 1.3, 0, -3, 1.5, 1.05, .5); M.radio(1.3, 1.05, -3); solid.add(x + 1.3, z - 3, 1.5, .6, 1); }
    if (n === 5) { T.quad([[-1.5, .95, -3.9], [1.5, .95, -3.9], [1.5, 2.3, -3.9], [-1.5, 2.3, -3.9]], 0xffffff, uv('board')); for (const a of [-1.1, .1, 1.3]) for (const b of [-2.6, -1.3]) { T.box(0xa9814f, a, .52, b, .95, .04, .4, { low: true }); for (const k of [-.42, .42]) T.box(0x6b5030, a + k, 0, b, .05, .52, .36); T.box(0xa9814f, a, .32, b + .52, .9, .04, .26); for (const k of [-.36, .36]) T.box(0x6b5030, a + k, 0, b + .52, .05, .32, .2); solid.add(x + a, z + b, .95, .3, 1); spots.push({ kind: 'desk', x: x + a - .2, z: z + b + .52, y: UP, yaw: PI, seat: .36, r: .8 }); } }
    if (n === 2) { for (const s of [-1, 1]) { T.quad(s > 0 ? [[2.18, .3, -.4], [2.18, .3, -3.8], [2.18, 2.2, -3.8], [2.18, 2.2, -.4]] : [[-2.18, .3, -3.8], [-2.18, .3, -.4], [-2.18, 2.2, -.4], [-2.18, 2.2, -3.8]], 0xffffff, uv('poster')); } T.at(x, y, z - 2, 0); stock(T, M, { w: 2.4, what: 'lp' }, 7, null); solid.add(x, z - 2, 2.5, 1, 1); }
  }
  T.at(0, UP, 0); // booth, letter box, hopscotch, lamps on strings
  T.box(0x2f6fb0, 10.2, 0, 2.2, 1.7, 2.5, 1.5).box(0x24507f, 10.2, 2.5, 2.2, 2, .14, 1.8).quad([[9.6, 1.1, 2.97], [10.8, 1.1, 2.97], [10.8, 1.9, 2.97], [9.6, 1.9, 2.97]], 0x1b2a38); board0(T, 'b0', 10.2, 2.05, 2.98, 1.2, .3); solid.add(10.2, 2.2, 1.7, 1.5, 1);
  T.box(0xb3261e, 8, 0, 3.6, .4, 1.15, .4).box(0x8a1a15, 8, 1.15, 3.6, .46, .1, .46).quad([[7.86, .8, 3.81], [8.14, .8, 3.81], [8.14, .86, 3.81], [7.86, .86, 3.81]], 0x17120f); board0(T, 'b7', 8, .92, 3.81, .34, .1); solid.add(8, 3.6, .45, .45, 1);
  { const L = (x0, z0, x1, z1) => T.quad([[min(x0, x1) - .02, .008, max(z0, z1) + .02], [max(x0, x1) + .02, .008, max(z0, z1) + .02], [max(x0, x1) + .02, .008, min(z0, z1) - .02], [min(x0, x1) - .02, .008, min(z0, z1) - .02]], 0xf2f0e6); const c = (x, z, w, h) => { L(x, z, x + w, z); L(x, z + h, x + w, z + h); L(x, z, x, z + h); L(x + w, z, x + w, z + h); }; for (const [x, z, w] of [[-14, 6.6, .55], [-13.45, 6.6, .55], [-12.9, 6.05, .55], [-12.9, 6.6, .55], [-12.35, 6.6, .55], [-11.8, 6.05, .55], [-11.8, 6.6, .55], [-11.25, 6.6, .55]]) c(x, z, w, .55); }
  for (let i = 0; i < 9; i++) { const x = -19 + i * 3.3; T.bar(0x26241f, [x, 3.35, 4.7], [x + 1.65, 3.05, 6.5], .008).bar(0x26241f, [x + 1.65, 3.05, 6.5], [x + 3.3, 3.35, 4.7], .008); M.lamp(x + 1.65, 2.92, 6.5, .06).lamp(x + .8, 3.06, 5.6, .06); }
  // food court: three kitchens along the east wall, low tables
  [[1, 9.6, 0], [3, 14.2, 1], [2, 18.8, 2]].forEach(([b, z, k]) => { T.at(HX - 2.1, UP, z, -PI / 2); T.box(0xb9bdc1, 0, 0, 0, 3.8, .95, .7).box(0x8c6a45, 0, .95, .05, 3.9, .05, .85); board0(T, 'b' + b, 0, 2.45, .3, 1.9, .42); T.box([0x8c1f1c, 0x2a2a2c, 0xc98a1e][k], 0, 2.35, .22, 3.8, .62, .1); for (let i = 0; i < 3; i++) T.turn(0x9fa4a8, -1.2 + i * .55, 1, -.1, [[.2, 0], [.22, .26], [.2, .27], [0, .27]], 10); for (let i = 0; i < 4; i++) T.turn(0xf1efe8, .5 + i * .28, 1, .1, [[.06, 0], [.1, .07]], 8); T.quad([[-1.9, 1.05, -1.95], [1.9, 1.05, -1.95], [1.9, 2.3, -1.95], [-1.9, 2.3, -1.95]], 0xf3efe4, uv('news')); M.lamp(-.8, 2.1, .1, .06).lamp(.8, 2.1, .1, .06); solid.add(HX - 2.1, z, .9, 3.9, 1); spots.push({ kind: 'food', id: 'food' + k, x: HX - 3.2, z, y: UP, r: 1.5, menu: k }); people.push({ x: HX - 1.35, z, y: UP, yaw: -PI / 2, duty: 'cook', task: 'prep', age: [42, 70], role: 'food' + k }); });
  T.at(0, UP, 0); TABLES.forEach(([x, z], i) => { M.table(x, z, 1.1, .75, .7, 0xb98a55); T.box(0x8a5f38, x, .7, z, 1.12, .015, .77); for (const s of [-1, 1]) for (const k of [-.27, .27]) M.stool(x + k, z + s * .68, [0xb3322c, 0x2f5a9a][i % 2], .43); solid.add(x, z, 1.1, .75, 1); T.turn(0xf1efe8, x - .2, .71, z + .1, [[.05, 0], [.09, .06], [.08, .05], [0, .045]], 8); if (i % 3 === 0) for (const s of [-1, 1]) people.push({ x: x - .27, z: z + s * .68, y: UP, yaw: s > 0 ? PI : 0, mode: 'sit', seatHeight: .43, age: [55, 80] }); });
  board0(T, 'b4', 12.8, 2.6, 8.4, 2, .44); T.box(0x3a2a1e, 12.8, 2.5, 8.33, 2.3, .64, .1).bar(0x222222, [12, 3.1, 8.33], [12, 5, 8.33], .012).bar(0x222222, [13.6, 3.1, 8.33], [13.6, 5, 8.33], .012);
  // old things for the west side upstairs
  for (const [z, what, i] of [[11.5, 'brass', 3], [14.5, 'books', 4], [17.5, 'lp', 5]]) { T.at(-HX + 1.4, UP, z, PI / 2); stock(T, M, { w: 2.6, what }, i, null); T.quad([[-1.3, .1, -1.3], [1.3, .1, -1.3], [1.3, 2.4, -1.3], [-1.3, 2.4, -1.3]], 0xffffff, uv('shelfA')); solid.add(-HX + 1.2, z, 1.6, 2.6, 1); }

  const triangles = T.triangles, mesh = T.finish('folk-hall', mat); mesh.castShadow = false; group.add(mesh);
  // ---- people: a seller behind some of the counters, buyers who go up and down the aisles, somebody at the tea room
  const seen = new Set(); STALLS.forEach((q, i) => { if (sits(q, i)) people.push({ x: q.x + q.side * q.w * .34, z: q.z + q.side * .74, y: 0, yaw: q.side > 0 ? 0 : PI, duty: 'stall', mode: 'sit', seatHeight: .38, age: [45, 78], role: 'seller' + i }); });
  ZONES.forEach(([id], zi) => { const own = STALLS.filter(q => q.zone === zi), q = own[(day + zi) % own.length]; if (seen.has(q)) return; seen.add(q); spots.push({ kind: 'thing', id, x: q.x, z: q.z + q.side * 1.15, y: 0, r: 1.35, q: curioOf(id, day) }); });
  const lanes = [2.4, 8.75, 15.25, 21.4], walkers = Array.from({ length: low ? 4 : 8 }, (_, i) => ({ x: -18 + i * 5, z: lanes[i % 4] + (i % 2 ? .35 : -.35), y: 0, yaw: i % 2 ? PI / 2 : -PI / 2, mode: 'walk', age: [20, 80], walk: 1, dir: i % 2 ? 1 : -1, rest: 0, sp: .7 + (i % 3) * .12 })); if (!closed) people.push(...walkers);
  people.push({ x: -20.1, z: 1.4, y: UP, yaw: 0, mode: 'sit', seatHeight: .4, age: [50, 75] }); people.at(-1).x = SHOP[0][0] - 1.2 - .75; people.at(-1).z = 4.2 - 1.2; people.at(-1).yaw = PI / 2;
  return {
    group, triangles, spots, people: closed ? people.filter(q => q.y) : people, walkers, start: { x: 0, z: 1.6, yaw: 0 }, floor: floorAt, hit: solid.hit, camMax: 4.2,
    block(x, y, z) { if (x < -HX + .15 || x > HX - .15 || z < .15 || z > HZ - .15 || y > 9.2) return true; const v = x > V.x0 && x < V.x1 && z > V.z0 && z < V.z1 || x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1; if (!v && y > W2 - .12 && y < UP + .05) return true; return y < 2.6 && ROWS.some(r => abs(z - r) < .35) && BLOCKS.some(([a, b]) => x > a && x < b) || y > UP && y < UP + 2.7 && z < 4.3 && x < 7.6 && SHOP.some(([s, n]) => n !== 1 && n !== 5 && n !== 2 && abs(x - s) < 2.3); },
    lights: (() => { const d = new THREE.DirectionalLight('#fff4e0', 1.1); d.position.set(6, 14, 4); d.target.position.set(0, 0, 14); return [d]; })(), sky: ['#fffaf2', '#cfc9bd', 3], back: '#1a1a1c', exposure: .62, exits: [{ x: 0, z: 1.2, y: 0, r: 1.3, label: '난계로28길로 나가기' }],
  };
}
function board0(T, n, x, y, z, w, h) { T.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], 0xffffff, uv(n)); }
/** a counter of the ground floor: the same goods as in the street, set closer */
function counter(T, M, q, i) {
  const w = q.w, W = q.what;
  if (W === 'clothes') { M.table(0, 0, w, .9, .6, 0x6f7276, 0x39455c).folded(0, -.02, w - .1, .8, .6, i); M.heap(0, .1, w * .5, .6, .3, i + 3, { rug: null, y: .62 }); }
  else if (W === 'hats') M.table(0, 0, w, .9, .66, 0x7d6a52, 0x2f5a4a).hats(0, .05, w - .1, .66, i);
  else if (W === 'shoes') M.table(0, 0, w, .9, .5, 0x6f7276, 0x4a3a3a).shoes(0, 0, w - .1, .85, i, .5, null);
  else if (W === 'bags') M.table(0, 0, w, .9, .6, 0x7d6a52, 0x6b2f3f).bags(0, .2, w - .1, .6, i).bags(0, -.15, w - .2, .72, i + 4);
  else stock(T, M, { w, what: W === 'tools' ? 'watch' : W }, i, null);
}

/** Goes in. done(): called when the player is out again */
export async function enter(K, play, done) {
  const g = G(), day = dayOf(K.kst()), current = visitor(K), low = !!g.mobile?.lowSpecActive, stick = () => { const v = g.mobile?.moveVector; return v ? [v.side, -v.fwd] : [0, 0]; }, P = g.st.pos;
  const A = { THREE: K.THREE, g, signal: K.signal, get closed() { return K.signal.aborted || !current(); }, cue: (n, v) => globalThis.__koopSfx?.cue?.(n === 'door' ? 'door_open' : n, v), low, hour: K.hour, stick, tr: s => K.L(s), site: { id: 'folk-flea' }, x: P.x, z: P.z };
  let plan, H, meal = null; const stallsOpen = folkOpen(K.hour(), day);
  const { openHall } = await import('../places/hall.js'); if (A.closed) { done?.(); return null; }
  H = await openHall(A, {
    name: '서울풍물시장', build(T, o) { plan = build(T, { ...o, day: day.n, closed: !stallsOpen }); plan.near = near; plan.tick = tick; return plan; },
    onEnter() { K.say(stallsOpen ? '일곱 빛깔 구역에 옛날 물건이 가득해요. 계단 위에는 청춘1번가와 식당가가 있어요.' : '가게는 문을 닫았고 위층 식당가만 열려 있어요.'); }, onExit() { done?.(); },
  });
  if (!H) { done?.(); return null; }
  function near(p, out) {
    const O = H?.origin; if (!O) return; const tmp = [];
    for (const s of plan.spots) { if (abs(s.y - p.y) > 1.2 || hypot(s.x - p.x, s.z - p.z) > s.r) continue;
      if (s.kind === 'thing') { if (stallsOpen) play.offer({ ...s, ...(s.at ||= { key: s.id }), x: O.x + s.x, z: O.z + s.z, ref: s }, O.x + p.x, O.z + p.z, tmp); }
      else if (s.kind === 'desk') out.push(offer(s, '🪑', '교실 의자에 앉기', () => H.pose({ x: s.x, z: s.z, y: s.y, yaw: s.yaw }, { seat: s.seat, doing: 'hands_lap', stop: '일어나기' })));
      else if (s.kind === 'food' && foodOpen(K.hour(), dayOf(K.kst()))) { const [name, won, after] = FOOD[s.menu]; out.push(offer(s, '🍲', K.L('{what} 먹기 ({won}원)', { what: K.L(name), won: won.toLocaleString('ko-KR') }), () => eat(name, won, after))); } }
    for (const t of tmp) out.push({ ...t, kind: 'home', s: t });
  }
  const offer = (s, icon, label, run) => ({ kind: 'home', s, d: 0, r: s.r, x: s.x, z: s.z, icon, label: K.L(label), run });
  async function eat(name, won, after) {
    if (meal === 1 || meal && H.posed === meal) return; meal = 1; if (!await K.pay(won, () => H.active)) { meal = null; if (H.active) K.say('돈이 모자라요. {won}원이 필요해요.', { won: won.toLocaleString('ko-KR') }); return; } if (!H.active) return;
    const [x, z] = TABLES[1], pose = H.pose({ x: x + .27, z: z + .76, y: UP, yaw: PI }, { seat: .43, doing: 'spoon', arg: { tip: [-.04, .79, .42], lift: 0, weight: 1 }, stop: '다 먹었어요', onEnd() { if (meal) { meal = null; K.say(after); } } }); meal = pose; A.cue('pay', .5);
  }
  function tick(dt, p) {
    if (meal?.arg) { const t = meal.t % 3.2; meal.arg.lift = t < .8 ? 0 : t < 1.6 ? (t - .8) / .8 : t < 2.1 ? 1 : max(0, 1 - (t - 2.1) / .8); if (meal.t > 26) H.stand(); }
    for (const q of plan.walkers) { const near0 = hypot(q.x - p.x, q.z - p.z) < 1.1 && p.y < 1; if ((q.rest -= dt) > 0 || near0) { q.mode = 'stand'; continue; } q.mode = 'walk'; q.yaw = q.dir > 0 ? PI / 2 : -PI / 2; q.x += q.dir * q.sp * dt; if (abs(q.x) > 19.5) { q.dir *= -1; q.x = max(-19.5, min(19.5, q.x)); } if (Math.random() < dt * .12) { q.rest = 3 + Math.random() * 6; q.yaw = Math.random() < .5 ? 0 : PI; q.mode = 'stand'; } }
  }
  return H;
}
const FOOD = [['소머리국밥', 9000, '뜨끈한 국물까지 싹 비웠어요.'], ['빈대떡', 10000, '바삭한 빈대떡이 고소했어요.'], ['잔치국수', 5000, '후루룩, 멸치 국물이 시원해요.']];
