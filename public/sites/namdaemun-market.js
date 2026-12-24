// Namdaemun Market: goods before the shop fronts and down the middle of the main street, awnings, parasols, hand carts, numbered
//   gates, signs and bulbs, instead of the 60 bare carts of the street model, which are hidden while this stands. One visits stalls,
//   haggles once a day at each, looks for the bargain of the day and keeps what one bought.
// The streets come from the loaded map: walls from the building outlines, so that stalls line the fronts and at least 3 m stay free.
// Facts: gates 1 to 8 are the ways in, 2, 4, 5, 6 and 8 with pillars (m.go.seoul.co.kr/news/2015/03/31/20150331015009); gate 2 is the main
//   street, gate 5 is at Hoehyeon station (asoview.com/note/6804); a roof of membrane shaped like hanok eaves covers 135 m of the main
//   street since November 2025 (mediahub.seoul.go.kr/archives/2016212). Which stall sells what, sizes, prices, the look of the gates
//   and the height and exact place of the roof are estimates (추정).
// Draws: 1. The triangles lie in the order [covers | frames | night goods | day goods], and the hour picks a run of them.
import { streetStallHours } from '../lib/shop-hours.js';
import { kstDate } from '../lib/kr-holidays.js';
import { KINDS, BULK, BARGAIN_WON, ASKS, hash, phase, goodsOf, bulk, mood, reasons, haggle, bargain } from './namdaemun-market-rules.js';
import { paint } from './namdaemun-market-art.js';
const { sin, cos, PI, hypot, min, max, abs, floor, atan2, round } = Math;
const LANE = 3, FULL = 19400;
// middle lines of the market's open streets, metres in the game (OpenStreetMap ways of data/chunks): main street north to south, the cross street
const MAIN = [[-55.8, 636.3], [-58.9, 697.4], [-63.6, 779], [-67.5, 842.3], [-69.5, 875.8], [-71.3, 916], [-73.6, 940]], CROSS = [[7, 676.6], [-14.3, 682.5], [-58.9, 697.4], [-94.2, 708.6], [-127.3, 718.3], [-166, 725.7]];
const ROOF = [702, 837]; // z from, to: the stretch of 135 m between the big blocks (추정)
const MIX = { north: ['ginseng', 'heap', 'dolls', 'gim', 'hats', 'camera', 'scarf', 'bags'], mid: ['heap', 'kids', 'rack', 'hats', 'bags', 'scarf', 'socks', 'kids', 'rack', 'dolls'], south: ['kitchen', 'glasses', 'heap', 'gim', 'kitchen', 'ginseng', 'socks', 'rack'], cross: ['rack', 'kitchen', 'camera', 'kids', 'heap', 'bags', 'dolls', 'glasses'], centre: ['heap', 'socks', 'hats', 'scarf', 'heap', 'bags', 'glasses', 'socks'] };
const CARD = { heap: 0, socks: 1, rack: 2, kids: 2, hats: 3 };
const FACE = ['계산기를 세게 두드리고 있어요.', '물건을 개고 있어요.', '콧노래를 부르고 있어요.'];

export async function create(kit) {
  const { THREE, st, g, coll } = kit, G = () => globalThis.__game, pause = () => new Promise(r => requestAnimationFrame(r)), tr = kit.tr;
  const day = floor(Date.now() / 864e5 + .375), today = kstDate(Date.now()), month = () => G()?.month ?? today.m;
  let dead = false, mesh = null, runs = null, now = '', wait = 0, unglow = null, unsolid = null, hid = [], s = null;
  const stalls = [], solids = [];
  const boxes = []; // buildings near the market: walls to stand before
  const inside = (x, z) => { for (const b of boxes) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) { const p = b.pts, n = p.length; let c = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return true; } return false; };
  const ground = (x, z) => { const y = coll.sidewalkAt?.(x, z); return y > -1e8 ? y : kit.ground(x, z); };
  const wall = (x, z, nx, nz) => { for (let d = 1; d < 13; d += .2) if (inside(x + nx * d, z + nz * d)) return d; return 13; };

  /** builds everything in slices; false while the streets are not loaded yet */
  async function build() {
    const sr = G()?.streamer; if (!sr?.isChunkLoaded?.(-1, 1) || !sr.isChunkLoaded(0, 1) || coll.warmAt?.(-62, 770, 2) === false) return false;
    for (const k of ['-1,1', '0,1']) for (const b of coll.byChunk.get(k) || []) if (!b.tank && !b.ledge && b.bx === undefined && b.x1 > -190 && b.x0 < 30 && b.z1 > 620 && b.z0 < 970) boxes.push(b);
    if (!boxes.length) return false;
    const taken = [], markets = await fetch(new URL('data/seoul-markets.json', document.baseURI)).then(r => r.json(), () => []);
    const m0 = markets.find(m => m.id === 'namdaemun'); if (m0) for (const k of ['a', 'm', 's']) for (const [la, lo] of m0[k] || []) taken.push([...kit.xz(la, lo), k === 'a' ? 2.4 : 2]);
    s = new kit.Shape(THREE, { w: 1024, h: 1024 }); const C = await paint(s, pause); await pause(); if (dead) return true;
    let t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 5) { await pause(); t0 = performance.now(); } };
    const seg = { cover: [], coverNight: [], frame: [], night: [], day: [] }, into = k => { s.i = seg[k]; };
    const count = () => (seg.frame.length + seg.night.length + seg.day.length) / 3;
    let rnd = 5; const R = () => (rnd = rnd * 16807 % 2147483647) / 2147483647, pick = a => a[floor(R() * a.length)];
    const tint = ['#ffffff', '#f3ece0', '#e8eef2'];

    // ---- a place to build at: u along the street, v out into it, h over y0
    const frame = (x, z, nx, nz) => { const yaw = atan2(nx, nz), c = cos(yaw), q = sin(yaw), F = { x, z, yaw, c, q, X: (u, v) => x + u * c + v * q, Z: (u, v) => z - u * q + v * c }; F.G = (u, v) => ground(F.X(u, v), F.Z(u, v)); F.y = max(F.G(-1.2, 0), F.G(1.2, 0), F.G(0, .4)); F.P = (u, h, v) => [F.X(u, v), F.y + h, F.Z(u, v)]; return F; };
    const box = (F, u, h, v, w, t, d, o = {}) => s.box(F.X(u, v), F.y + h, F.Z(u, v), w, t, d, { ...o, yaw: F.yaw + (o.turn || 0) });
    // a thin bar as two crossed strips: 4 triangles
    const stick = (a, b, r = .022, color = 0x9aa1a6) => { const up = abs(b[1] - a[1]) > hypot(b[0] - a[0], b[2] - a[2]), d = up ? [[r, 0, 0], [0, 0, r]] : (() => { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1; return [[0, r, 0], [-(b[2] - a[2]) / l * r, 0, (b[0] - a[0]) / l * r]]; })(); for (const [x, y, z] of d) s.quad([a[0] - x, a[1] - y, a[2] - z], [a[0] + x, a[1] + y, a[2] + z], [b[0] + x, b[1] + y, b[2] + z], [b[0] - x, b[1] - y, b[2] - z], { color, normal: [0, 1, 0] }); };
    const post = (F, u, v, h, r, color) => stick([F.X(u, v), F.G(u, v) - .05, F.Z(u, v)], F.P(u, h, v), r, color);
    const sheet = (F, u0, u1, h0, h1, v0, v1, cell, n = 1, color) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, w = n > 1 ? (i & 1 ? .05 : -.04) : 0, A = cell[0] + (cell[2] - cell[0]) * i / n, B = cell[0] + (cell[2] - cell[0]) * (i + 1) / n; s.quad(F.P(a, h0, v0 + w), F.P(b, h0, v0 - w), F.P(b, h1, v1), F.P(a, h1, v1), { cell: [A, cell[1], B, cell[3]], color }); } };
    // a table: board, cloth in front that follows the slope, legs
    function table(F, w, d, h, v = 0, skirt = '#5a6f8c', cell) {
      box(F, 0, h - .04, v, w, .04, d, { cell: C.wood, skip: 'b' });
      const lo = u => F.G(u, v + d / 2) - F.y + .07; s.quad(F.P(-w / 2, lo(-w / 2), v + d / 2), F.P(w / 2, lo(w / 2), v + d / 2), F.P(w / 2, h - .04, v + d / 2), F.P(-w / 2, h - .04, v + d / 2), { color: skirt, cell });
      for (const u of [-1, 1]) { s.quad(F.P(u * w / 2, F.G(u * w / 2, v - d / 2) - F.y + .07, v - d / 2), F.P(u * w / 2, lo(u * w / 2), v + d / 2), F.P(u * w / 2, h - .04, v + d / 2), F.P(u * w / 2, h - .04, v - d / 2), { color: skirt, normal: [u * F.c, 0, -u * F.q] }); }
    }
    // clothes thrown on a table: a bumpy hill
    function hill(F, w, d, h0, h, v, nx = 7, nz = 3) {
      const H = [], cu = R() * .3, cv = R() * .3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * 2 - 1, b = j / nz * 2 - 1, e = (1 - a ** 4) * (1 - b ** 4); H.push(h0 + (e ? .06 + h * e * (.62 + .55 * R()) : 0)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const P = (a, b) => F.P((a / nx - .5) * w, H[b * (nx + 1) + a], v + (b / nz - .5) * d), U = (a, b) => [C.heap[0] + (C.heap[2] - C.heap[0]) * ((a / nx) * .92 + cu * .08), C.heap[1] + (C.heap[3] - C.heap[1]) * (b / nz * .55 + cv)], p = U(i, j), q = U(i + 1, j + 1); s.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), { cell: [p[0], p[1], q[0], q[1]] }); }
    }
    const ball = new THREE.SphereGeometry(1, 7, 4), pot = new THREE.CylinderGeometry(1, .9, 1, 9, 1, true), lid = new THREE.CircleGeometry(1, 9), dome = new THREE.SphereGeometry(1, 7, 2, 0, 2 * PI, 0, PI / 2), brim = new THREE.CircleGeometry(1, 8), bulb = new THREE.SphereGeometry(.055, 4, 2), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
    lid.rotateX(-PI / 2); brim.rotateX(-PI / 2);
    const put = (geo, p, sx, sy, sz, o, rx = 0, ry = 0) => s.add(geo, M.compose(V.set(...p), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), S.set(sx, sy, sz)), o);
    const sack = (F, u, h, v, r) => put(ball, F.P(u, h + r * .62, v), r * (1 + R() * .3), r * .68, r, { cell: C.sack }, 0, R() * 3);
    const crate = (F, u, h, v, w, t, d, turn = 0) => box(F, u, h, v, w, t, d, { cell: C.carton, turn });
    const hat = (F, u, h, v) => { const col = pick([0xb3262e, 0x27406f, 0xe6d9bd, 0x2d2d33, 0x6d7f4b, 0xd8a24a, 0xd8677c, 0xf1efe8]), wide = R() < .45; put(dome, F.P(u, h, v), .115, .13, .13, { color: col }); if (wide) put(brim, F.P(u, h + .012, v), .2, 1, .2, { color: col }); else box(F, u, h, v + .16, .15, .015, .11, { color: col, skip: 'bn' }); };
    const tag = (F, u, h, v, i, k = 1) => { stick(F.P(u, h - .3, v - .01), F.P(u, h, v - .01), .01, 0x8a6b45); s.quad(F.P(u - .27 * k, h, v), F.P(u + .27 * k, h, v), F.P(u + .27 * k, h + .38 * k, v - .05), F.P(u - .27 * k, h + .38 * k, v - .05), { cell: C['c' + i] }); };

    // ---- goods of a stall (w 2.6 along the front, d deep). back: a wall stands behind it
    const GOODS = {
      heap(F, d, back) { hill(F, 2.5, d - .08, .6, .34, 0); if (back) sheet(F, -1.2, 1.2, 1.0, 2.05, -d / 2, -d / 2, C.garB, 4); },
      rack(F, d) { sheet(F, -1.25, 1.25, .78, 2, .16, .12, C.garA, 6); sheet(F, 1.2, -1.2, .9, 2.0, -.26, -.26, C.garB, 4); for (const u of [-.7, .1, .85]) crate(F, u, F.G(u, 0) - F.y, -.05, .6, .42, .5, R() * .3); },
      hats(F, d, back) { for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) hat(F, -1.05 + i * .42 + j * .12, .7 + (1 - j) * .16, -d * .18 + j * .42); if (back) sheet(F, -1.2, 1.2, .95, 2.25, -d / 2, -d / 2, C.hats); },
      socks(F, d) { sheet(F, -1.25, 1.25, .7, .98, d / 2 - .03, -d / 2 + .08, C.socks); for (const u of [-.8, .1, .75]) sack(F, u, .82, -d * .3, .2); },
      bags(F, d, back) { for (let i = 0; i < 5; i++) { const u = -1 + i * .5; box(F, u, .7, .05 + R() * .12, .36, .3, .15, { color: pick([0x6b3f28, 0x222226, 0xa2582c, 0xb9a07c, 0x7b1f2b, 0x46563a]), turn: R() * .6 - .3 }); } if (back) sheet(F, -1.2, 1.2, 1, 2.25, -d / 2, -d / 2, C.bags); else sheet(F, -1.2, 1.2, 1.15, 2.0, -.1, -.1, [C.bags[0], C.bags[1], C.bags[2], (C.bags[1] + C.bags[3]) / 2]); },
      kids(F, d, back) { if (back) sheet(F, -1.2, 1.2, .9, 2.3, -d / 2, -d / 2, C.kids); hill(F, 2.4, d * .7, .62, .17, .1, 6, 2); const k = C.kids, y = (k[3] - k[1]) / 3; for (const u of [-1.05, 1.05]) box(F, u, 1.05, .25, .34, .75, .1, { cell: [k[0], k[1] + y, k[0] + (k[2] - k[0]) / 5, k[1] + 2 * y] }); },
      ginseng(F, d) { sheet(F, -1.25, .35, .74, .94, d / 2 - .04, -d / 2 + .1, C.ginseng); for (let i = 0; i < 6; i++) { const p = F.P(.55 + (i % 3) * .28, .85 + (i > 2 ? .3 : 0), (i > 2 ? -.22 : .1)); put(pot, p, .12, .29, .12, { cell: C.jar }); put(lid, [p[0], p[1] + .15, p[2]], .125, 1, .125, { color: 0xb5272b }); } },
      gim(F, d) { for (let i = 0; i < 4; i++) for (let j = 0, n = 1 + floor(R() * 3); j <= n; j++) box(F, -.95 + i * .62, .7 + j * .2, -.12 + R() * .05, .54, .19, .42, { cell: C.gim, turn: R() * .12 - .06 }); for (let i = 0; i < 3; i++) box(F, -.8 + i * .75, .7, .36, .5, .1, .24, { cell: C.gim }); },
      kitchen(F, d, back) { for (let i = 0; i < 7; i++) { const r = .13 + R() * .08, u = -1.05 + i * .35, v = i & 1 ? -.16 : .2; for (let j = 0, n = 1 + floor(R() * 2); j < n; j++) put(pot, F.P(u, .77 + j * .13, v), r * (1 - j * .12), .14, r * (1 - j * .12), { cell: C.pot, color: i % 3 === 1 ? 0xf0cf72 : 0xffffff }); put(lid, F.P(u, .77 + .07 * (1) + .13 * 0, v), r * .98, 1, r * .98, { color: i % 3 === 1 ? 0xb99a45 : 0x8d9499 }); } sheet(F, -1.15, 1.15, 1.35, 2.05, back ? -d / 2 + .04 : 0, back ? -d / 2 + .04 : 0, C.tools); },
      glasses(F, d) { sheet(F, -1.25, 1.25, .74, 1.12, d / 2 - .05, -.02, C.glasses); const c = C.glasses, m = (c[0] + c[2]) / 2; for (const u of [-.85, .85]) box(F, u, 1.0, -d * .3, .34, .72, .34, { cell: [c[0], c[1], m, c[3]] }); box(F, 0, 1.12, -d * .3, 1.1, .5, .05, { cell: c }); },
      dolls(F, d, back) { for (let j = 0; j < 3; j++) sheet(F, -1.2, 1.2, .72 + j * .17, 1.1 + j * .17, d * .32 - j * .28, d * .32 - j * .28, C.dolls); for (let j = 1; j < 3; j++) box(F, 0, .7, d * .32 - j * .28, 2.4, .02 + j * .17, .2, { color: 0xb12a33 }); if (back) sheet(F, -1.2, 1.2, 1.5, 2.2, -d / 2, -d / 2, C.scarf, 1); },
      camera(F, d) { box(F, 0, .3, 0, 2.5, .72, d * .75, { cell: C.camera, top: C.glasses }); box(F, 0, 1.2, -d * .32, 2.3, .85, .16, { cell: C.camera }); },
      scarf(F, d) { sheet(F, -1.25, 1.25, 1.02, 2.0, .2, .2, C.scarf); sheet(F, 1.25, -1.25, .95, 2.0, -.2, -.2, C.scarf); hill(F, 2.4, d * .8, .62, .13, 0, 5, 2); },
    };
    function stall(x, z, nx, nz, kind, no, centre) {
      const d = centre ? 1.4 : .95, F = frame(x, z, nx, nz), night = BULK.kinds.includes(kind) && !centre, w = 2.6, back = !centre;
      into('frame');
      if (kind !== 'rack') { if (kind !== 'camera') table(F, w, d, kind === 'heap' || kind === 'scarf' || kind === 'kids' ? .62 : .72, 0, pick(['#41566f', '#7c2f33', '#3f5f4c', '#8c7a5e', '#c9c2b2'])); }
      const roof = centre ? (no % 3 === 0 ? 'sun' : 'tent') : no % 4 === 3 ? '' : 'lean', cs = C[pick(['stred', 'stblue', 'stgreen', 'stred'])];
      if (roof === 'tent') { // a cart roof on four posts
        for (const u of [-1.28, 1.28]) for (const v of [-.62, .62]) post(F, u, v, 2.2); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const a = -1.4 + i * .934, b = a + .934; s.quad(F.P(a, 2.18, e * .95), F.P(b, 2.18, e * .95), F.P(b, 2.52, 0), F.P(a, 2.52, 0), { cell: cs, normal: [0, 1, 0] }); s.quad(F.P(a, 1.98, e * .96), F.P(b, 1.98, e * .96), F.P(b, 2.18, e * .95), F.P(a, 2.18, e * .95), { cell: cs }); }
      } else if (roof === 'sun') { // a parasol of eight panels
        const c0 = pick([0xc4252c, 0x2458a6, 0x2f7a4c, 0xe0942a]); post(F, 0, 0, 2.75, .025, 0xd8d8d4); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4, r = 1.5; s.quad(F.P(cos(a) * r, 2.2, sin(a) * r), F.P(cos(b) * r, 2.2, sin(b) * r), F.P(0, 2.72, 0), F.P(0, 2.72, 0), { color: i & 1 ? 0xf2ede2 : c0, normal: [0, 1, 0] }); s.quad(F.P(cos(a) * r, 2.06, sin(a) * r), F.P(cos(b) * r, 2.06, sin(b) * r), F.P(cos(b) * r, 2.2, sin(b) * r), F.P(cos(a) * r, 2.2, sin(a) * r), { color: i & 1 ? 0xf2ede2 : c0 }); }
      } else if (roof === 'lean') { // an awning that leans from the shop
        for (const u of [-1.28, 1.28]) post(F, u, d / 2 + .05, 2.2); for (let i = 0; i < 3; i++) { const a = -1.4 + i * .934, b = a + .934; s.quad(F.P(a, 2.2, d / 2 + .3), F.P(b, 2.2, d / 2 + .3), F.P(b, 2.62, -d / 2 - .1), F.P(a, 2.62, -d / 2 - .1), { cell: cs, normal: [0, 1, 0] }); s.quad(F.P(a, 1.98, d / 2 + .31), F.P(b, 1.98, d / 2 + .31), F.P(b, 2.2, d / 2 + .3), F.P(a, 2.2, d / 2 + .3), { cell: cs }); }
      } else for (const u of [-1.25, 1.25]) post(F, u, -d / 2 + .05, 2.1);
      stick(F.P(-1.28, 2.05, 0), F.P(1.28, 2.05, 0), .018); // the rail that things hang on
      if (kind === 'rack') for (const u of [-1.28, 1.28]) post(F, u, 0, 2.05);
      for (const u of centre ? [-.7, .7] : [0]) { put(bulb, F.P(u, 1.93, .28), 1, 1.2, 1, { cell: C.bulb }); }
      into(night ? 'night' : 'day'); GOODS[kind](F, d, back);
      if (centre && kind !== 'heap' && kind !== 'socks' && kind !== 'scarf') box(F, 0, .7, -d / 2 + .08, 2.4, .32, .2, { cell: C.carton });
      if (CARD[kind] !== undefined) tag(F, no & 1 ? .8 : -.8, kind === 'rack' ? 1.0 : 1.12, d / 2 - .06, CARD[kind]); else if (no % 2) tag(F, .9, 1.14, d / 2 - .1, 4, .8);
      // boxes and sacks at the side
      if (no % 3 === 0) { const u = 1.62; crate(F, u, F.G(u, -.1) - F.y, -.1, .5, .4, .42, .2); if (R() < .6) crate(F, u, F.G(u, -.1) - F.y + .4, -.1, .44, .32, .36, -.3); }
      into(night ? 'coverNight' : 'cover'); { const h = kind === 'rack' ? 1.95 : 1.12, o = { cell: C.tarp }, a = 1.36, e = d / 2 + .08, y = (u, v) => F.G(u, v) - F.y + .12, p = [[-a, e], [a, e], [a, -e], [-a, -e]]; for (let i = 0; i < 4; i++) { const A = p[i], B = p[(i + 1) % 4]; s.quad(F.P(A[0], y(...A), A[1]), F.P(B[0], y(...B), B[1]), F.P(B[0] * .9, h - .1 * (i & 1), B[1] * .72), F.P(A[0] * .9, h - .1 * (1 - (i & 1)), A[1] * .72), o); } s.quad(...p.map((q, i) => F.P(q[0] * .9, h - .1 * ((i + 1 >> 1) & 1), q[1] * .72)), o); }
      solids.push({ x, z, w, d, yaw: F.yaw, y0: F.y - .4, y1: F.y + (kind === 'rack' ? 2 : 1), });
      stalls.push({ no, kind, x, z, y: F.y, nx, nz, d, centre, night });
    }

    // ---- walk the streets
    const along = (L, step, from, to, fn) => { let s0 = 0; const len = []; for (let i = 1; i < L.length; i++) len.push(hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = len.reduce((a, b) => a + b, 0), out = []; for (let q = from; q < min(to, T); q += step) { s0 = q; let i = 0; while (s0 > len[i]) s0 -= len[i++]; const a = L[i], b = L[i + 1], f = s0 / len[i], ux = (b[0] - a[0]) / len[i], uz = (b[1] - a[1]) / len[i]; out.push([a[0] + ux * s0, a[1] + uz * s0, ux, uz, q]); } return out.map(fn); };
    const free = (x, z, r) => !taken.some(t => hypot(t[0] - x, t[1] - z) < r * .2 + t[2]) && !coll.hits({ x, z }, .1);
    const clear = (x, z, ux, uz) => [-1.3, -.65, 0, .65, 1.3].every(q => free(x + ux * q, z + uz * q, 1.2) && !inside(x + ux * q, z + uz * q));
    let no = 0; const plates = [], both = (x, z, ux, uz) => [wall(x, z, -uz, ux), wall(x, z, uz, -ux)];
    async function street(L, step, zone, centre) {
      for (const p of along(L, step, 3, 1e9, p => p)) {
        await breathe(); if (dead) return; const [x, z, ux, uz, q] = p, D = both(x, z, ux, uz), D1 = both(x - ux * 1.3, z - uz * 1.3, ux, uz), D2 = both(x + ux * 1.3, z + uz * 1.3, ux, uz), W = [0, 1].map(i => min(D[i], D1[i], D2[i])), flat = [0, 1].map(i => max(D[i], D1[i], D2[i]) - W[i] < .7 && W[i] < 9.5), wide = min(9.5, W[0]) + min(9.5, W[1]);
        // middle row where three metres stay free on both sides of it, between the two rows at the fronts
        if (centre && wide - 2 * 1.2 - 1.4 >= 2 * LANE && flat[0] && flat[1]) { const m = (W[0] - W[1]) / 2, cx = x - uz * m, cz = z + ux * m; if (no % 4 !== 2 && clear(cx, cz, ux, uz)) { const e = no & 1 ? 1 : -1; if (count() < FULL) stall(cx, cz, -uz * e, ux * e, MIX.centre[no % MIX.centre.length], no, true); } no++; }
        for (const i of [0, 1]) if (flat[i]) {
          const e = i ? -1 : 1, nx = uz * e, nz = -ux * e, off = W[i] - .1 - .95 / 2, sx = x - nx * off, sz = z - nz * off, name = zone(x, z);
          if (wide - 2.4 < LANE) continue; const has = floor(q / step + i * 2) % 5 !== 4;
          const o = has ? [0, .5, -.5].find(o => clear(sx + ux * o, sz + uz * o, ux, uz)) : undefined; if (o !== undefined && count() < FULL) stall(sx + ux * o, sz + uz * o, nx, nz, MIX[name][(no * 3 + i) % MIX[name].length], no++, false);
          if (floor(q / step) % 2 === i) plates.push([x - nx * (W[i] - .42), z - nz * (W[i] - .42), nx, nz, name]);
        }
      }
    }
    const zone = (x, z) => abs(z - 697 - (x + 59) * -.3) < 9 && abs(x + 59) > 8 ? 'cross' : z < 697 ? 'north' : z < 838 ? 'mid' : 'south';

    // gates first, so that stalls keep clear of them
    async function gate(L, at, n, flip) {
      const [x, z, ux, uz] = along(L, 1, at, at + .5, p => p)[0], [a, b] = both(x, z, ux, uz), W = min(a, 6) + min(b, 6) - .9, m = (min(a, 6) - min(b, 6)) / 2, F = frame(x - uz * m, z + ux * m, ux * flip, uz * flip), hw = W / 2 - .3;
      into('frame'); for (const e of [-1, 1]) { const y = F.G(e * hw, 0) - F.y; box(F, e * hw, y - .1, 0, .7, .6, .7, { color: 0x8c8a85 }); box(F, e * hw, y + .5, 0, .48, 4.7 - y, .48, { color: 0x7a2a25 }); solids.push({ x: F.X(e * hw, 0), z: F.Z(e * hw, 0), w: .7, d: .7, yaw: F.yaw, y0: F.y - .5, y1: F.y + 5 }); taken.push([F.X(e * hw, 0), F.Z(e * hw, 0), 2.2]); }
      box(F, 0, 4.7, 0, W + .3, 1.25, .4, { color: 0x1d3b78, skip: '' }); for (const v of [1, -1]) { const w = min(W - 1.6, 5.4) / 2, e = v * .215; s.quad(F.P(-w * v, 4.78, e), F.P(w * v, 4.78, e), F.P(w * v, 5.87, e), F.P(-w * v, 5.87, e), { cell: C.gate }); for (const q of [-1]) { const c = q * (w + .62), r = .52; s.quad(F.P(c - r * v, 4.8, e + v * .01), F.P(c + r * v, 4.8, e + v * .01), F.P(c + r * v, 5.84, e + v * .01), F.P(c - r * v, 5.84, e + v * .01), { cell: C['n' + n] }); } }
      // small tiled eaves over the beam, curled up at both ends
      for (const v of [-1, 1]) for (let i = 0; i < 8; i++) { const f = q => { const t = q / 4 - 1; return [t * (W / 2 + .7), 6.02 + .3 * t ** 4]; }, [a, p] = f(i), [b, q] = f(i + 1); s.quad(F.P(a, p, v * .75), F.P(b, q, v * .75), F.P(b, q + .5, 0), F.P(a, p + .5, 0), { color: i & 1 ? 0x3b4045 : 0x474d52, normal: [v * F.q, .7, v * F.c] }); s.quad(F.P(a, p - .12, v * .74), F.P(b, q - .12, v * .74), F.P(b, q, v * .75), F.P(a, p, v * .75), { color: 0x2f7a5c }); }
    }
    await gate(MAIN, 9, '2', -1); await gate(MAIN, 297, '5', 1);
    // the roof of 2025 over the main street
    {
      into('frame'); const rows = along(MAIN, 9, ROOF[0] - 636, ROOF[1] - 636 + 1, ([x, z, ux, uz]) => { const [a, b] = both(x, z, ux, uz); return { x, z, ux, uz, a: min(a, 6.6) - .25, b: min(b, 6.6) - .25 }; }), n = 8;
      const lift = t => 1.55 * (1 - abs(t)) ** 1.5 + .4 * abs(t) ** 6; let base = -1e9; for (const r of rows) { r.y = ground(r.x, r.z); }
      const at = (r, t, more = 0) => { const d = t < 0 ? -t * r.b : t * r.a; return [r.x - r.uz * d * (t < 0 ? -1 : 1), r.y + 5.9 + lift(t) + more, r.z + r.ux * d * (t < 0 ? -1 : 1)]; };
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], q = rows[i + 1]; await breathe();
        for (let k = 0; k < n; k++) { const t = k / n * 2 - 1, v = (k + 1) / n * 2 - 1; stick(at(r, t, -.09), at(r, v, -.09), .055, 0x6a4a32); if (q) s.quad(at(r, t, .04), at(q, t, .04), at(q, v, .04), at(r, v, .04), { cell: C.membrane, normal: [0, 1, 0] }); }
        for (const t of [-1, 1]) { const p = at(r, t); s.box(p[0], ground(p[0], p[2]) - .1, p[2], .16, p[1] - ground(p[0], p[2]) + .1, .16, { yaw: atan2(r.ux, r.uz), color: 0x5b4030, skip: 'bt' }); solids.push({ x: p[0], z: p[2], w: .2, d: .2, yaw: 0, y0: r.y - .5, y1: p[1] }); taken.push([p[0], p[2], .35]); if (q) stick(p, at(q, t), .06, 0x6a4a32); }
        if (q) stick(at(r, 0, -.1), at(q, 0, -.1), .06, 0x6a4a32);
      }
    }
    // carts, a carrying frame and sacks waiting to be moved
    async function load(x, z, nx, nz, type) {
      const F = frame(x, z, nx, nz); into('frame');
      if (type === 0) { box(F, 0, .5, 0, 1.7, .06, .85, { cell: C.wood, skip: '' }); for (const v of [-.47, .47]) s.quad(F.P(-.34, .02, v), F.P(.34, .02, v), F.P(.34, .7, v), F.P(-.34, .7, v), { cell: C.wheel }); for (const v of [-.4, .4]) { stick(F.P(.8, .53, v), F.P(1.75, .85, v), .025, 0x3d6b8f); stick(F.P(-.85, .53, v), F.P(-.85, 1.1, v), .02, 0x3d6b8f); } stick(F.P(1.75, .85, -.4), F.P(1.75, .85, .4), .025, 0x3d6b8f); into('night'); for (const [u, h, v, r] of [[-.5, .56, 0, .4], [.3, .56, .08, .42], [-.1, 1.0, 0, .38]]) sack(F, u, h, v, r); solids.push({ x, z, w: 1.8, d: 1, yaw: F.yaw, y0: F.y - .3, y1: F.y + 1.2 }); }
      else if (type === 1) { // a wooden A frame for the back, leaning on its stick
        const w = 0x7d5a34; for (const e of [-1, 1]) { stick(F.P(e * .34, 0, .05), F.P(e * .1, 1.35, -.2), .03, w); stick(F.P(e * .27, .5, -.05), F.P(e * .25, .62, .48), .025, w); } for (const h of [.3, .55, .95, 1.2]) stick(F.P(-.3 + h * .16, h, -.02 - h * .1), F.P(.3 - h * .16, h, -.02 - h * .1), .022, w); stick(F.P(0, 0, -.75), F.P(0, 1.0, -.16), .02, w); into('night'); crate(F, 0, .6, .2, .62, .42, .42); sack(F, 0, 1.02, .2, .3); }
      else { into('night'); for (const [u, h, v, r] of [[-.42, 0, 0, .4], [.4, 0, .05, .38], [0, .46, 0, .36]]) sack(F, u, h, v, r); solids.push({ x, z, w: 1.6, d: .8, yaw: F.yaw, y0: F.y - .3, y1: F.y + .9 }); }
      taken.push([x, z, 1.9]);
    }
    for (const [L, a, i, type] of [[MAIN, 22, 0, 0], [MAIN, 57, 1, 2], [MAIN, 146, 0, 0], [MAIN, 152, 1, 1], [MAIN, 188, 0, 2], [MAIN, 232, 1, 0], [CROSS, 52, 1, 1], [CROSS, 84, 0, 0], [CROSS, 118, 0, 2]]) { const [x, z, ux, uz] = along(L, 1, a, a + .5, p => p)[0], W = both(x, z, ux, uz)[i], e = i ? -1 : 1, nx = uz * e, nz = -ux * e, o = W - .75; if (W < 9 && free(x - nx * o, z - nz * o, 1)) await load(x - nx * o, z - nz * o, nx, nz, type); }
    await street(MAIN, 3.9, zone, true); await street(CROSS, 5.6, zone, false);
    // signs in rows over the fronts, and bulbs on wires across the open part of the streets
    into('frame'); const TOPIC = { north: [4, 5, 3, 6], mid: [0, 7, 9, 0, 8], south: [1, 2, 1, 4], cross: [5, 1, 6, 7] };
    plates.forEach(([x, z, nx, nz, name], i) => { const F = frame(x, z, nx, nz), h = 2.95 + (i % 3) * .12, c = C['p' + TOPIC[name][i % TOPIC[name].length]]; stick(F.P(0, h + 1.02, -.4), F.P(0, h + 1.02, .34), .02, 0x55595d); for (const e of [-.04, .04]) s.quad(F.P(e, h, e < 0 ? -.3 : .32), F.P(e, h, e < 0 ? .32 : -.3), F.P(e, h + .98, e < 0 ? .32 : -.3), F.P(e, h + .98, e < 0 ? -.3 : .32), { cell: c, normal: [e < 0 ? -F.c : F.c, 0, e < 0 ? F.q : -F.q] }); });
    for (const [L, a, b] of [[MAIN, 14, 60], [MAIN, 212, 292], [CROSS, 20, 168]]) for (const [x, z, ux, uz] of along(L, 11, a, b, p => p)) { const [p, q] = both(x, z, ux, uz); if (p > 9 || q > 9) continue; const y = ground(x, z) + 4.3, A = [x - uz * (p - .1), y + .5, z + ux * (p - .1)], B = [x + uz * (q - .1), y + .5, z - ux * (q - .1)]; let o = A; for (let i = 1; i <= 6; i++) { const t = i / 6, n = [A[0] + (B[0] - A[0]) * t, y + .5 - 2 * t * (1 - t) * 1, A[2] + (B[2] - A[2]) * t]; stick(o, n, .008, 0x222426); if (i < 6) put(bulb, [n[0], n[1] - .06, n[2]], 1.2, 1.4, 1.2, { cell: C.bulb }); o = n; } }
    for (const x of [ball, pot, lid, dome, brim, bulb]) x.dispose();
    await pause(); if (dead) return true;
    const order = ['coverNight', 'cover', 'frame', 'night', 'day'], n = order.map(k => seg[k].length), cut = k => n.slice(0, k).reduce((a, b) => a + b, 0), all = cut(5); s.i = [].concat(...order.map(k => seg[k]));
    runs = { shut: [0, cut(3)], night: [cut(1), cut(4) - cut(1)], day: [cut(2), all - cut(2)] };
    mesh = s.mesh({ side: THREE.DoubleSide, alphaTest: .45, roughness: .88 }); mesh.name = 'site-namdaemun-market'; mesh.updateMatrix(); kit.scene.add(mesh);
    unglow = kit.glow(mesh.material, 1.15); unsolid = kit.solid(solids); return true;
  }

  // ---- the bare carts of the street model go while this stands
  function hide() { const q = kit.scene.getObjectByName('lm-near-namdaemun-street'); if (q) for (const o of q.children) if (o.visible) { o.visible = false; hid.push(o); } if (hid.length > 8) hid = hid.filter(o => o.parent); }

  // ---- play
  const hours = () => streetStallHours(-62, 770), dow = () => { const w = G()?.weekday; return Number.isInteger(w) ? w : today.wd; };
  const state = () => phase(kit.hour(), hours(), dow()), wet = () => ['rain', 'snow'].includes((g.weather?.() ?? G()?.weather)?.mode);
  const bag = () => kit.note('bag') || {}, mine = () => { const d = kit.note('today'); return d?.day === day ? d : { day, tried: {}, asked: [] }; }, keep = d => kit.note('today', d);
  const visits = () => (kit.note('days') || []).filter(d => d !== day).length;
  const special = () => stalls[bargain(stalls.length, day)], kindsKept = () => { const b = bag(); return Object.keys(KINDS).filter(k => KINDS[k].slice(2).some(q => b[q[0]])).length; };
  async function bought(q, name, n, won) {
    if (!await kit.pay(won, '')) return false;
    const b = { ...bag() }; b[name] = (b[name] || 0) + n; kit.note('bag', b); const d = kit.note('days') || []; if (!d.includes(day)) kit.note('days', [...d, day].slice(-30));
    kit.act('gift', KINDS[q.kind][0]); const k = kindsKept();
    if (k === 13 && await kit.once('all', 60)) kit.toast('시장 한 바퀴 완성! 열세 가지 가게의 물건이 장바구니에 모였어요.'); else if (await kit.once('first', 10)) kit.toast('첫 장보기! {s}, 까만 봉지에 담아 주셨어요.', { s: tr(name) }); else kit.toast('{s}, 까만 봉지에 담아 주셨어요. 열세 가게 중 {n}곳의 물건을 모았어요.', { s: tr(name), n: k });
    return true;
  }
  function basket(back) { const b = bag(), names = Object.keys(b); kit.menu('시장 장바구니', names.length ? [kit.fill('열세 가게 중 {n}곳의 물건을 모았어요.', { n: kindsKept() }), ...names.slice(-10).map(k => kit.fill('{s} {n}개', { s: tr(k), n: b[k] }))] : ['아직 비어 있어요. 마음에 드는 물건을 하나 골라 보세요.'], [['다시 구경하기', null, () => { back(); return true; }]]); }
  function tip(q) {
    const d = mine(), t = special(); if (!t) return; if (!d.asked.includes(q.no)) { d.asked.push(q.no); keep(d); }
    if (t === q) return kit.toast('그 집이 바로 여기예요! 떨이 물건부터 보세요.');
    if (d.asked.length > 1) return kit.toast('두 집 말을 맞춰 보니 {s} 파는 집이래요. 여기서 {n}m쯤이요.', { s: tr(KINDS[t.kind][1]), n: round(hypot(t.x - q.x, t.z - q.z) / 10) * 10 });
    const dx = t.x - q.x, dz = t.z - q.z; kit.toast(abs(dz) > abs(dx) ? dz > 0 ? '회현역 쪽 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : '큰길 2번 게이트 쪽 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : dx > 0 ? '동쪽 골목 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : '숭례문 쪽 골목 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.');
  }
  function browse(q) {
    const night = state() === 'night', [icon, name] = KINDS[q.kind], goods = goodsOf(q.kind, month()), low = !night && special() === q, title = kit.fill('{i} {s}', { i: icon, s: tr(name) });
    const rows = goods.map(([n, won], i) => night ? [kit.fill('{s} 다섯 개 묶음', { s: tr(n) }), bulk(won), () => bought(q, n, BULK.n, bulk(won))]
      : low && !i && !mine().got ? [kit.fill('오늘의 떨이! {s}', { s: tr(n) }), BARGAIN_WON, async () => { if (!await bought(q, n, 1, BARGAIN_WON)) return false; const d = mine(); d.got = 1; keep(d); kit.note('finds', (kit.note('finds') || 0) + 1); if (await kit.once('bargain', 40)) kit.toast('숨은 떨이를 찾았어요! 내일은 다른 집이에요.'); return true; }]
      : [tr(n), won.toLocaleString() + '원', () => { deal(q, n, won, 1, true); return true; }]);
    if (!night) rows.push(['오늘 싸게 파는 집 물어보기', null, () => { tip(q); return true; }]);
    rows.push(['장바구니 보기', null, () => { basket(() => browse(q)); return true; }]);
    kit.menu(title, night ? ['새벽 도매 시간이에요. 같은 물건 다섯 개부터 팔고, 도매값은 이미 깎은 값이에요.'] : [low && !mine().got ? '한쪽에 빨간 글씨로 떨이라고 적어 두었어요.' : kit.fill('사장님이 {m}', { m: tr(FACE[mood(q.no, day)]) }), '물건을 고르면 값을 물어볼 수 있어요.'], rows);
  }
  function deal(q, name, won, n, cash) {
    const list = won * n, why = reasons({ hour: kit.hour(), open: hours() || [9.5, 21.5], n, cash, days: visits(), wet: wet() }), tried = mine().tried[q.no];
    const sub = [kit.fill('{s} {n}개, 부르는 값 {w}원', { s: tr(name), n, w: list.toLocaleString() })];
    if (tried !== undefined) sub.push('이 집 흥정은 오늘 한 번 했어요. 내일 또 물어봐 주세요.');
    else sub.push(kit.fill('깎을 이유: {r}', { r: why.map(([a, p]) => tr(a) + ' ' + p + '%').join(', ') }), kit.fill('사장님이 {m}', { m: tr(FACE[mood(q.no, day)]) }), '이유를 더한 만큼, 기분이 좋으면 8%까지 더 깎아 줘요. 너무 세게 부르면 그날은 끝이에요.');
    const rows = [[n > 1 ? '한 개만 살게요' : '세 개 살게요', null, () => { deal(q, name, won, n > 1 ? 1 : 3, cash); return true; }], [cash ? '카드로 낼게요' : '현금으로 낼게요', null, () => { deal(q, name, won, n, !cash); return true; }]];
    if (tried === undefined) for (const a of ASKS) rows.push([kit.fill('{p}% 깎아 주세요', { p: a }), null, () => { offer(q, name, won, n, cash, a, list, why); return true; }]);
    rows.push(['부르는 값에 사기', list, () => bought(q, name, n, list)]); kit.menu(kit.fill('{s} 흥정', { s: tr(name) }), sub, rows);
  }
  function offer(q, name, won, n, cash, ask, list, why) {
    const r = haggle(ask, list, why, mood(q.no, day)), d = mine(); d.tried[q.no] = r.pct; keep(d);
    const say = !r.ok ? '아이고, 그 값엔 저도 못 떼 와요. 부르는 값이면 드릴게요.' : r.met ? kit.fill('그건 안 되고, 딱 {p}%까지는 맞춰 드릴게요!', { p: r.pct }) : r.fit ? '아휴, 흥정 잘하시네! 남는 것도 없어요.' : '좋아요! 조금 더 부르셨어도 됐는데, 하하.';
    if (r.ok) kit.sfx('chime');
    kit.menu(kit.fill('{s} 흥정', { s: tr(name) }), [say, kit.fill('{a}원이 {b}원이 됐어요.', { a: list.toLocaleString(), b: r.won.toLocaleString() })].slice(0, r.ok ? 2 : 1), [[r.ok ? '이 값에 사기' : '부르는 값에 사기', r.won, async () => { if (!await bought(q, name, n, r.won)) return false; if (r.ok) { kit.note('saved', (kit.note('saved') || 0) + list - r.won); if (r.fit && await kit.once('haggler', 20)) kit.toast('흥정의 달인! 사장님 마음을 딱 맞췄어요.'); } return true; }], ['다음에 올게요', null, () => true]]);
  }

  return {
    near(x, z, out) {
      if (!mesh || z < 625 || z > 970 || x < -185 || x > 25) return;
      const p = state(); let best = null, bd = 2.3;
      for (const q of stalls) { const vx = x - q.x, vz = z - q.z, v = vx * q.nx + vz * q.nz, u = abs(vx * q.nz - vz * q.nx), d = hypot(max(0, u - 1.2), (q.centre ? abs(v) : v < 0 ? 9 : v) - q.d / 2); if (d < bd && d > -1) { bd = d; best = q; } }
      if (!best || abs(st.pos.y - best.y) > 2.5) return; const q = best, open = p === 'day' || p === 'night' && q.night, h = hours();
      kit.point(out, x, z, { x, z, y: q.y, r: 2.4, low: 0, icon: open ? KINDS[q.kind][0] : '🌙', label: open ? kit.fill('{s} 구경하기', { s: tr(KINDS[q.kind][1]) }) : '천막으로 덮어 둔 가판', run: () => open ? browse(q) : kit.toast(h ? q.night ? '도매는 평일 밤 10시 반, 소매는 아침 9시 반에 열어요.' : '밤이라 천막으로 덮어 두었어요. 아침 9시 반에 열어요.' : '명절이라 오늘은 시장이 쉬어요.') });
    },
    step(dt) {
      if ((wait -= dt) > 0) return; wait = .5;
      if (!mesh) { if (s || dead) return; if (runs === null) { runs = 0; build().then(ok => { if (!ok) runs = null; }, e => { console.warn('[namdaemun-market]', e); }); } return; }
      hide(); const p = state(); if (p !== now) { now = p; mesh.geometry.setDrawRange(...runs[p]); }
    },
    get info() { return { stalls, runs, state: state(), special: special() }; },
    dispose() { dead = true; for (const o of hid) o.visible = true; hid = []; unglow?.(); unsolid?.(); s?.dispose(); mesh = null; },
  };
}
