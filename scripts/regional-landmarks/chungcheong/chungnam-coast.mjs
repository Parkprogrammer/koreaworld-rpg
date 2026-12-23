// The coast of South Chungcheong: harbour lights on their breakwaters, the footbridge of Anheung, the tower above Mallipo beach
// and the memorial hall of the Chollipo arboretum. Every place says in its notes what is documented and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/chungnam-coast.mjs [id ...]
import { createHeritageBuilder, addKoreanPine, addBlob } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, lathe, tube, sheet, stairs, letters, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, max, min, abs, hypot, round } = Math;
const lerp = (a, c, t) => a + (c - a) * t;
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);
const pick = (b, C) => C[Math.floor(b.rng() * C.length) % C.length];

// Wave breaker block of four tapered legs, tumbled at random.
function tetrapod(b, x, y, z, s, hex) {
  const a = b.rng() * 6.3, c = b.rng() * 6.3, d = b.rng() * 6.3;
  const turn = ([p, q, r]) => { [p, q] = [p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)]; [q, r] = [q * cos(c) - r * sin(c), q * sin(c) + r * cos(c)]; return [p * cos(d) - q * sin(d), p * sin(d) + q * cos(d), r]; };
  const X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const leg of [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]]) {
    const n = turn(leg), t = abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; let u = X(n, t); const l = hypot(...u); u = u.map(v => v / l); const w = X(n, u), N = 5;
    const at = (k, r, h) => { const g = k / N * 2 * PI; return [x, y, z].map((o, j) => o + s * (n[j] * h + (u[j] * cos(g) + w[j] * sin(g)) * r)); };
    for (let k = 0; k < N; k++) { b.pushQuad(WALL, at(k, .4, 0), at(k + 1, .4, 0), at(k + 1, .23, 1), at(k, .23, 1), hex); if (k > 1) b.pushTri(WALL, at(0, .23, 1), at(k - 1, .23, 1), at(k, .23, 1), hex); }
  }
}

// Head of a breakwater with its light. y 0 is the sea. The head lies round the origin, the arm runs along +z to the shore, the open sea is at -x.
// H tower height, deck height of the walkway, base height of the foot of the tower.
function harbourLight(b, { H, deck, base, arm, red = '#b92a20', halfW = 4.2 }) {
  const con = '#b3afa5', con2 = '#9d998f', dark = '#85827a', deep = '#c4c0b6', R = 8.6;
  // head: a round caisson, then the arm in lengths of 10 m with open joints
  const head = ellipse(0, 0, R, R, 28); prism(b, head, -7, deck, con2, { roofHex: con }); prism(b, inset(head, .25), deck - .55, deck, con, { roofHex: con });
  for (let z = 6; z < arm; z += 10) { const z1 = min(arm, z + 10); box(b, -halfW, halfW, z + .04, z1 - .04, -7, deck, z % 20 > 9 ? con2 : '#a5a197', { roofHex: con }); box(b, -halfW - .2, halfW + .2, z + .06, z1 - .06, deck - .5, deck + .01, con, { bottom: true, roofHex: con }); }
  // wave wall on the sea side, round the outer half of the head, with a coping and a darker foot
  const wy = deck + 2.1, W = [];
  for (let i = 0; i <= 14; i++) { const a = PI * 1.02 + i / 14 * PI * .86; W.push([7.9 * cos(a), 7.9 * sin(a)]); }
  const line = [[-halfW + .5, arm], [-halfW + .5, 6.6], ...W];
  for (let i = 0; i + 1 < line.length; i++) {
    const p = line[i], q = line[i + 1], f = wallFrame(q, p), t = .75; // outside face to the sea
    for (const s of [0, 1]) { const g = s ? wallFrame(p, q) : f; if (s) { const o = u => { const v = f.at(f.L - u, 0, -t); return [v[0], v[2]]; }; const h = wallFrame(o(0), o(f.L)); pane(b, h, 0, f.L, deck, wy, 0, con); pane(b, h, 0, f.L, deck, deck + .35, .03, con2); } else { pane(b, g, 0, f.L, deck, wy, 0, con2); } }
    b.pushQuad(WALL, f.at(f.L, wy, .12), f.at(0, wy, .12), f.at(0, wy, -t - .06), f.at(f.L, wy, -t - .06), deep);
    b.pushQuad(WALL, f.at(f.L, wy - .25, .12), f.at(0, wy - .25, .12), f.at(0, wy, .12), f.at(f.L, wy, .12), deep);
  }
  for (const [x, z] of [line[0], line[line.length - 1]]) box(b, x - .1, x + .85, z - .12, z + .12, deck, wy, deep);
  // foot of the tower: two round steps
  lathe(b, 0, 0, [[4.2, deck - .1], [4.2, lerp(deck, base, .5)], [3.3, lerp(deck, base, .5)], [3.3, base], [0, base]], [deep, con, deep, con], { sides: 28, smooth: false });
  // tower: flared foot, tapered shaft, ring under the gallery
  const g = base + H * .73, rT = 1.28, rB = 1.75, sh = '#a5241b';
  lathe(b, 0, 0, [[2.35, base], [2.3, base + .35], [1.95, base + .8], [rB, base + 1.35]], red, { sides: 28 });
  lathe(b, 0, 0, [[rB, base + 1.35], [lerp(rB, rT, .5), base + H * .4], [rT, g - .7]], red, { sides: 28 });
  lathe(b, 0, 0, [[rT, g - .7], [1.5, g - .5], [2.2, g - .08]], sh, { sides: 28 }); lathe(b, 0, 0, [[2.2, g - .08], [2.3, g - .08], [2.3, g + .14], [0, g + .14]], red, { sides: 28, smooth: false });
  // gallery rail
  for (const y of [.55, 1.05]) tube(b, Array.from({ length: 25 }, (_, i) => [2.16 * cos(i / 12 * PI), g + .14 + y, 2.16 * sin(i / 12 * PI)]), .035, red, { sides: 4 });
  for (let i = 0; i < 12; i++) { const a = i / 6 * PI; tube(b, [[2.16 * cos(a), g + .1, 2.16 * sin(a)], [2.16 * cos(a), g + 1.2, 2.16 * sin(a)]], .035, red, { sides: 4 }); }
  // lantern: low drum, glass with bars, dome, vent and rod
  const L = H * .27 - .14, y = g + .14;
  lathe(b, 0, 0, [[1.02, y], [1.02, y + L * .3]], red, { sides: 16 }); lathe(b, 0, 0, [[.9, y + L * .3], [.9, y + L * .64]], '#cfe0dc', { sides: 16, bucket: LIT });
  for (let i = 0; i < 8; i++) { const a = i / 4 * PI; tube(b, [[.95 * cos(a), y + L * .3, .95 * sin(a)], [.95 * cos(a), y + L * .64, .95 * sin(a)]], .045, red, { sides: 4 }); }
  lathe(b, 0, 0, [[1.18, y + L * .62], [1.18, y + L * .68], [1.0, y + L * .76], [.6, y + L * .87], [.18, y + L * .92], [.18, y + L * .97], [0, y + L]], red, { sides: 16 });
  tube(b, [[.75, y + L * .3, .75], [.75, y + L * 1.12, .75]], .03, '#d8d8d4', { sides: 4 });
  // door to the shore, small windows above it, ladder to the gallery on the harbour side
  const door = wallFrame([.55, 1.98], [-.55, 1.98]); rib(b, door, -.14, 1.24, base, base + 2.32, -.6, .06, sh); pane(b, door, .06, 1.04, base + .04, base + 2.1, .1, '#dcd9d0'); pane(b, door, .14, .22, base + 1, base + 1.12, .14, '#55585a');
  for (const k of [.36, .52]) { const r = lerp(rB, rT, k * 1.2), w = wallFrame([.3, r + .03], [-.3, r + .03]); rib(b, w, 0, .6, base + H * k, base + H * k + .95, -.4, .05, sh); pane(b, w, .09, .51, base + H * k + .1, base + H * k + .85, .08, '#31444e', GLASS); }
  for (const s of [-.24, .24]) tube(b, [[1.95, base + .3, s], [1.5, g - .8, s], [2.32, g - .1, s], [2.32, g + 1.1, s]], .03, '#d5d3cc', { sides: 4 });
  for (let i = 0; i < 14; i++) { const t = i / 14, x = lerp(1.95, 1.5, t); tube(b, [[x, lerp(base + .3, g - .8, t), -.24], [x, lerp(base + .3, g - .8, t), .24]], .025, '#d5d3cc', { sides: 3 }); }
  // steps from the walkway to the foot
  stairs(b, -1.1, 1.1, 3.1, deck, base, con, { tread: .32 });
  // solar panel, life ring post, bollards, kerb and lamps on the harbour side
  tube(b, [[2.6, base, -1.6], [2.6, base + 1.5, -1.6]], .05, '#8e9294', { sides: 5 }); b.pushQuad(GLASS, [1.9, base + 1.35, -1.1], [3.3, base + 1.35, -1.1], [3.3, base + 2, -2], [1.9, base + 2, -2], '#27384f'); b.pushQuad(WALL, [3.3, base + 1.33, -1.1], [1.9, base + 1.33, -1.1], [1.9, base + 1.98, -2], [3.3, base + 1.98, -2], '#8e9294');
  for (let z = 12; z < arm; z += 10) { lathe(b, halfW - .55, z, [[.26, deck], [.2, deck + .3], [.34, deck + .42], [.3, deck + .55], [0, deck + .58]], '#3c4144', { sides: 10 }); }
  for (let z = 6; z < arm; z += 2.5) box(b, halfW - .18, halfW + .06, z, z + 1.5, deck, deck + .28, round(z / 2.5) % 2 ? '#d9b23a' : '#3d3d3b');
  for (let z = 16; z < arm; z += 22) { tube(b, [[-halfW + 1.55, deck, z], [-halfW + 1.55, deck + 5.2, z], [-halfW + 2.3, deck + 5.7, z], [-halfW + 3.1, deck + 5.7, z]], .07, '#c9cccc', { sides: 6 }); box(b, -halfW + 2.7, -halfW + 3.3, z - .13, z + .13, deck + 5.58, deck + 5.66, '#e9dfbd', { bottom: true }); }
  { const z = 9; tube(b, [[2.9, deck, z], [2.9, deck + 1.5, z]], .05, '#e6e6e2', { sides: 5 }); tube(b, Array.from({ length: 13 }, (_, i) => [2.9 + .33 * cos(i / 6 * PI), deck + 1.45 + .33 * sin(i / 6 * PI), z + .1]), .07, '#d8602b', { sides: 5 }); }
  // wave breaker blocks: two courses at sea level and one on top, along the sea side and round the head
  const C = ['#a7a399', '#97938a', '#b2aea4', '#8b8880'];
  for (const [o, y0, st] of [[2.1, 1.7, 2.7], [4.1, .7, 2.6], [6.2, -.5, 2.8]]) {
    for (let z = 7; z < arm; z += st) tetrapod(b, -halfW - o + (b.rng() - .5) * .7, y0 + (b.rng() - .5) * .5, z + (b.rng() - .5), 1.75, pick(b, C));
    const r = R + o - .4, n = round(r * PI * 1.0 / st); for (let i = 0; i <= n; i++) { const a = PI * .86 + i / n * PI * 1.06; tetrapod(b, r * cos(a), y0 + (b.rng() - .5) * .5, r * sin(a), 1.75, pick(b, C)); }
  }
  // way down to the shore end
  const n = round(deck / .17); stairs(b, -halfW + 1.3, halfW, arm, 0, deck, con, { n, tread: .3 }); box(b, -halfW, halfW, arm, arm + n * .3, -7, .02, con2, { roofHex: con });
  return { n, R };
}
const lightSite = (b, o, { arm, deck, base, halfW = 4.2 }) => finishSite(b, { ...o, town: false, near: 2600, night: 2,
  footprint: [[-11, -8], [-4, -14], [4, -13], [10, -4], [10, 5], [5, 9], [5, arm + 8], [-12, arm + 8]],
  coll: [[-halfW, halfW, 6, arm, deck], { pts: ellipse(0, 0, 8.6, 8.6, 12), h: deck }, { pts: ellipse(0, 0, 3.2, 3.2, 8), h: base }, [-1.6, 1.6, -1.6, 1.6, base + 9], [-halfW - .2, -halfW + .55, 6.6, arm, deck + 2.1]] });

sites['boryeong-daecheon-lighthouse'] = async () => {
  const b = createHeritageBuilder({ seed: 5, emissive: [1, .25, .16], waterOpts: { rough: .15, metal: .2 } }), o = { deck: 3.6, base: 6, arm: 62 };
  harbourLight(b, { H: 10, ...o });
  await lightSite(b, { id: 'boryeong-daecheon-lighthouse', name: '보령 대천항 방파제등대', en: 'Daecheon Port Breakwater Lighthouse', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lat: 36.33008, lon: 126.50534, ry: -.52, 
    notes: 'Documented: West Breakwater Light of Daecheon port, a round concrete tower 10 m high painted red at the end of the west breakwater, focal plane 17 m, red flash every 6 s, https://ibiblio.org/lighthouse/krbory.htm . The point used before stood among harbour yards, about 290 m south of this one. The breakwater is not in the building or road map: its place and heading are read from a narrow built-up strip that runs north-north-east into the sea in the ESA WorldCover land cover, so the position is an estimate to about 40 m. Tower profile, gallery, lantern, door, height of the pier above the sea, wave wall, blocks and fittings are estimates. No imagery used.' }, o);
};
sites['fport-seocheon-hongwon'] = async () => {
  const b = createHeritageBuilder({ seed: 9, emissive: [1, .25, .16], waterOpts: { rough: .15, metal: .2 } }), o = { deck: 3.6, base: 6.4, arm: 16 };
  harbourLight(b, { H: 11, red: '#c0311f', ...o });
  await lightSite(b, { id: 'fport-seocheon-hongwon', name: '서천 홍원항', en: 'Hongwon Port, Seocheon', gu: '충남 서천군', enGu: 'Seocheon, Chungnam', lat: 36.16161, lon: 126.5036, ry: -.7125, yOff: .1,
    notes: 'Documented: West Breakwater Light of Hongwon port, a round concrete tower 11 m high painted red at the end of the west (main) breakwater, focal plane 18 m, two red flashes every 6 s, https://ibiblio.org/lighthouse/krguns.htm . The model stands where the mapped breakwater road ends in the sea, about 590 m north-north-east of the point used before, and turns its door to that road. Tower profile, gallery, lantern, door, height of the pier above the sea, wave wall, blocks and fittings are estimates. The white east light and the marina light of the same port are not modelled. No imagery used.' }, o);
};

// ---- Anheung Narae footbridge: two arch spans like the wings of a gull between Sinjindo and the inner harbour ------------------
sites['fport-taean-anheung'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.55, .75, 1], waterOpts: { rough: .2, metal: .2 } });
  const steel = '#dfe3e4', steel2 = '#b9c0c3', con = '#b4b0a6', con2 = '#9a968d', S = 98, x0 = -150, x1 = 140;
  // walkway: highest over the middle, easy grades to both shores
  const Y = x => (x < 0 ? 11.6 - 1.1 * (x / 150) ** 2 : 11.6 - 5.6 * (1 - cos(min(1, x / 140) * PI)) / 2);
  const hw = x => 1.9 + .9 * max(0, 1 - abs(x) / 9); // a wider place at the middle pier
  const X = []; for (let x = x0; x < x1 + .01; x += 5) X.push(x);
  X.slice(1).forEach((c, i) => {
    const a = X[i], ya = Y(a), yc = Y(c), wa = hw(a), wc = hw(c), q = (z0, y0, z1, y1, z2, y2, z3, y3, hex, bk = WALL) => b.pushQuad(bk, [a, y0, z0], [c, y1, z1], [c, y2, z2], [a, y3, z3], hex);
    q(wa, ya, wc, yc, -wc, yc, -wa, ya, i % 2 ? '#a58c6c' : '#9d8464');                       // boards
    for (const s of [1, -1]) {
      const F = (y0, y1, z, hex, bk) => { const P = [[a, ya + y0, s * (wa + z)], [c, yc + y0, s * (wc + z)], [c, yc + y1, s * (wc + z)], [a, ya + y1, s * (wa + z)]]; b.pushQuad(bk ?? WALL, ...(s > 0 ? P : P.reverse()), hex); };
      F(-1.0, .12, .12, steel); F(-.34, -.22, .15, '#9fc4d8', LIT);
      const T = [[a, ya + .12, s * (wa + .12)], [c, yc + .12, s * (wc + .12)], [c, yc + .12, s * (wc - .06)], [a, ya + .12, s * (wa - .06)]]; b.pushQuad(WALL, ...(s > 0 ? T : T.reverse()), steel);
      const U = [[a, ya - 1, s * (wa + .12)], [c, yc - 1, s * (wc + .12)], [c, yc - 1.25, s * .7], [a, ya - 1.25, s * .7]]; b.pushQuad(WALL, ...(s < 0 ? U : U.reverse()), steel2); // haunch
      for (const h of [.45, .78, 1.12]) tube(b, [[a, ya + h, s * wa], [c, yc + h, s * wc]], h > 1 ? .045 : .02, h > 1 ? steel : '#c8cdce', { sides: h > 1 ? 5 : 3 });
      for (const t of [0, .5]) { const x = lerp(a, c, t), y = lerp(ya, yc, t), w = lerp(wa, wc, t) * s; tube(b, [[x, y, w], [x, y + 1.12, w]], .035, steel, { sides: 3 }); }
    }
    q(-.7, ya - 1.25, -.7, yc - 1.25, .7, yc - 1.25, .7, ya - 1.25, steel2);
  });
  // two arches, each a pair of box ribs that lean together, tall on the middle side so that both read as wings lifted from the pier
  const rise = 19, L = S - 2;
  const arch = (s, side, t) => { const u = t ** .86, h = 4 * u * (1 - u), x = s * (1.5 + L * t), y = lerp(Y(x) - 2.6, Y(x) + rise, h) , z = side * lerp(3.5, 1.15, h ** .9); return [x, y, z]; };
  for (const s of [-1, 1]) {
    const n = 30;
    for (const side of [-1, 1]) {
      const P = Array.from({ length: n + 1 }, (_, i) => arch(s, side, i / n));
      const r = t => .46 + .24 * (1 - Math.sin(t * PI));
      sheet(b, (u, v) => { const t = v, p = arch(s, side, t), e = .01, q = arch(s, side, min(1, t + e)), o = arch(s, side, max(0, t - e)), d = [q[0] - o[0], q[1] - o[1]], l = hypot(...d), nx = -d[1] / l, ny = d[0] / l, a = u * 2 * PI * s, k = r(t), ca = cos(a), sa = sin(a), m = 1 / max(abs(ca), abs(sa)) * .86; return [p[0] + nx * ca * k * 1.35 * m, p[1] + ny * ca * k * 1.35 * m, p[2] + sa * k * m]; }, 8, n, steel);
      // hangers
      for (let i = 1; i < 14; i++) { const t = i / 14, p = arch(s, side, t); if (p[1] > Y(p[0]) + 1.4) tube(b, [p, [p[0], Y(p[0]) - .2, side * (hw(p[0]) + .16)]], .032, '#e9ecec', { sides: 3 }); }
    }
    for (const t of [.24, .36, .48, .6, .72]) { const p = arch(s, 1, t); tube(b, [p, [p[0], p[1], -p[2]]], .16, steel, { sides: 6 }); }
  }
  // piers with rounded ends in the water, wide feet, steel saddles
  const pier = (x, w, t, y0, y1) => { const P = [...Array.from({ length: 7 }, (_, i) => [x + t * cos(i / 6 * PI), w + t * sin(i / 6 * PI)]), ...Array.from({ length: 7 }, (_, i) => [x - t * cos(i / 6 * PI), -w - t * sin(i / 6 * PI)])]; prism(b, P, y0, y1, con, { roofHex: con }); return P; };
  const coll = [];
  for (const x of [-S, 0, S]) { const top = Y(x) - 2.9; pier(x, 3.4, 2.1, -9, 1.1); pier(x, 2.7, 1.25, 1.1, top - .8); const c = pier(x, 3.5, 1.5, top - .8, top); flat(b, c, top - .8, con2, { up: false });
    for (const y of [2.6, 4.1, 5.6]) if (y < top - 1) for (const s of [-1, 1]) { const f = s > 0 ? wallFrame([x - 1.25, -2.6], [x - 1.25, 2.6].map(v => v)) : wallFrame([x + 1.25, 2.6], [x + 1.25, -2.6]); pane(b, f, 0, f.L, y, y + .05, s > 0 ? -.0 : .02, con2); }
    for (const s of [-1, 1]) box(b, x - 1.9, x + 1.9, s * 3.5 - .55, s * 3.5 + .55, top - .02, top + .75, steel2); box(b, x - .5, x + .5, -1.5, 1.5, top - .02, Y(x) - 1.2, steel2);
    coll.push([x - 2.1, x + 2.1, -5.5, 5.5, 1.1], [x - 1.5, x + 1.5, -4, 4, top]); }
  for (const x of [-124, 120]) { const top = Y(x) - 1.25; lathe(b, x, 0, [[1.5, -9], [1.5, 1], [.85, 1], [.85, top - 1.2], [1.4, top - .5], [1.4, top]], [con2, con, con, con, con], { sides: 14, smooth: false }); coll.push([x - .9, x + .9, -.9, .9, top]); }
  // landings on both shores with low walls, steps down on the harbour side
  box(b, x0 - 7, x0 + 1, -3.4, 3.4, -9, Y(x0), con, { roofHex: '#a9a59b' }); box(b, x1 - 1, x1 + 5, -3.2, 3.2, -9, Y(x1) - .02, con, { roofHex: '#a9a59b' });
  for (const s of [-1, 1]) { for (const [a, c, y] of [[x0 - 7, x0 + 1, Y(x0)], [x1 - 1, x1 + 5, Y(x1)]]) box(b, a, c, s * 3 - .2, s * 3 + .2, y - .5, y + 1.1, con2); }
  { const y = Y(x1), n = round((y - 2.2) / .17); for (let i = 0; i < n; i++) box(b, x1 + 5 + i * .32, x1 + 5.33 + i * .32, -2.4, 2.4, -9, y - .17 * (i + 1), i % 2 ? '#aaa69c' : '#b6b2a8'); }
  coll.push([x0 - 7, x0 + 1, -3.4, 3.4, Y(x0)], [x1 - 1, x1 + 5, -3.2, 3.2, Y(x1)]);
  // name at both ends on plain gate posts
  for (const [x, s] of [[x0 + .4, -1], [x1 - .4, 1]]) for (const z of [-2.75, 2.75]) box(b, x - .35, x + .35, z - .35, z + .35, Y(x) - .5, Y(x) + 2.1, steel);
  letters(b, '안흥나래교', { x: x1 + 5.02, y: Y(x1) - 1.25, z: 0, h: .62, hex: '#3f4a50', dir: [0, -1], depth: .05 });
  await finishSite(b, { id: 'fport-taean-anheung', name: '태안 안흥항', en: 'Anheung Port, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.677195, lon: 126.15413, ry: .2658, town: false, yOff: 1.8, near: 3200, night: 1.4, lines: true,
    footprint: [[-157, -4], [-100, -6], [0, -6], [100, -6], [152, -4], [152, 4], [100, 6], [0, 6], [-100, 6], [-157, 4]], coll,
    notes: 'The footbridge of Anheung port (Anheung Narae bridge). Documented: a sea footbridge between Sinjindo and the inner harbour whose shape follows a gull with its wings spread, https://info.koreacharts.com/tour/en/4247568/contents.html ; planned as a two-span arch bridge 300 m long in the form of a rising gull, http://www.ccnnews.co.kr/news/articleView.html?idxno=47068 . The place moved from the west harbour of Sinjindo to the coordinates that the first source gives for the bridge. The bridge is not in the map data: its exact position and heading are estimates from those coordinates, the end of the harbour road on the east shore and the width of the water. 300 m is the published plan, 290 m of deck are modelled. Rib form and lean, rise, width, clearance, piers, hangers, colours, boards and lighting are estimates. Modelled by hand, no imagery used.' });
};

// ---- Mallipo observation tower: a round steel tower with a wider glazed top ------------------------------------------------
sites['beach-taean-mallipo'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.75, .42, .85], waterOpts: { rough: .1, metal: .35 } });
  const white = '#d9dbd9', grey = '#a8aeb0', glass = '#4c6a78', con = '#b3afa6', dark = '#5d666a', ring = '#c5b6d0';
  // terrace on the slope
  const T = ellipse(0, 0, 11, 11, 36); prism(b, T, -9, 0, con, { roofHex: '#bab5aa' }); lathe(b, 0, 0, [[11, -.35], [11.15, -.35], [11.15, .05], [10.6, .05]], '#cbc7bd', { sides: 36, smooth: false });
  flat(b, ellipse(0, 0, 9.4, 9.4, 32), .03, '#a49e92'); 
  // ground floor: round glazed shop behind columns, solid back
  const R0 = 6.4; lathe(b, 0, 0, [[R0, 0], [R0, .5]], grey, { sides: 32 }); lathe(b, 0, 0, [[R0, .5], [R0, 3.5]], (k, i) => (i > 1 && i < 14 ? glass : white), { sides: 32, smooth: false, bucket: (k, i) => (i > 1 && i < 14 ? (i % 4 === 1 ? LIT : GLASS) : WALL) });
  lathe(b, 0, 0, [[R0, 3.5], [7.5, 3.5], [7.5, 4.15], [0, 4.4]], [white, white, grey], { sides: 36, smooth: false });
  for (let i = 2; i <= 14; i++) { const a = i / 32 * 2 * PI; tube(b, [[R0 * cos(a), 0, R0 * sin(a)], [R0 * cos(a), 3.5, R0 * sin(a)]], .06, white, { sides: 4 }); }
  // door, name
  box(b, -1.6, 1.6, R0 - .5, R0 + .3, 0, 2.8, white); { const f = wallFrame([1.4, R0 + .3], [-1.4, R0 + .3]); pane(b, f, 0, 1.36, .05, 2.5, .04, '#dcc9e0', LIT); pane(b, f, 1.44, 2.8, .05, 2.5, .04, '#dcc9e0', LIT); for (const u of [0, .68, 1.34, 2.08, 2.74]) rib(b, f, u, u + .07, .05, 2.5, .04, .09, '#6c7679', { under: false }); rib(b, f, 0, 2.8, .95, 1.03, .05, .12, '#6c7679'); }
  { const text = [...'만리포전망타워'], r = 7.55; text.forEach((c, i) => { const a = PI / 2 + (3 - i) * .135; letters(b, c, { x: r * cos(a), z: r * sin(a), y: 4.05, h: .92, hex: '#55606a', depth: .1, dir: [sin(a), -cos(a)] }); }); }
  // shaft: lift core with a glazed strip, eight steel columns, ring beams, a stair winding between them
  const y0 = 4.2, y1 = 28.6, core = 1.95, rc = 4.1;
  lathe(b, 0, 0, [[core, y0], [core, y1 + 2]], (k, i) => (i > 3 && i < 9 ? glass : grey), { sides: 24, bucket: (k, i) => (i > 3 && i < 9 ? GLASS : WALL) });
  for (let y = y0 + 3.05; y < y1; y += 3.05) lathe(b, 0, 0, [[core + .03, y], [core + .03, y + .22]], white, { sides: 24 });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 4 * PI; tube(b, [[rc * cos(a), y0 - .2, rc * sin(a)], [rc * cos(a), y1 - 1.6, rc * sin(a)], [(rc + .6) * cos(a), y1 + .2, (rc + .6) * sin(a)], [6.7 * cos(a), y1 + 2.4, 6.7 * sin(a)]], .27, white, { sides: 8 }); }
  for (let k = 0; k < 7; k++) { const y = y0 + 2.4 + k * 3.5; lathe(b, 0, 0, [[rc - .16, y], [rc + .2, y], [rc + .2, y + .36], [rc - .16, y + .36], [rc - .16, y]], [white, ring, white, white], { sides: 32, smooth: false, bucket: j => (j === 1 ? LIT : WALL) });
    for (let i = 0; i < 4; i++) { const a = (i + (k % 2) / 2 + .25) / 2 * PI; tube(b, [[core * cos(a), y + .18, core * sin(a)], [rc * cos(a), y + .18, rc * sin(a)]], .1, grey, { sides: 4 }); } }
  { const turns = 7, n = 84, ri = 2.1, ro = 3.55, H = y1 - y0, at = i => { const a = i / n * turns * 2 * PI + .8, y = y0 + .3 + H * i / n; return [cos(a), sin(a), y]; }; // stair ribbon with a solid outer cheek
    for (let i = 0; i < n; i++) { const [c, s, y] = at(i), [C, S, Yy] = at(i + 1);
      b.pushQuad(WALL, [ri * c, y, ri * s], [ri * C, Yy, ri * S], [ro * C, Yy, ro * S], [ro * c, y, ro * s], grey); b.pushQuad(WALL, [ro * c, y - .2, ro * s], [ro * C, Yy - .2, ro * S], [ri * C, Yy - .2, ri * S], [ri * c, y - .2, ri * s], dark);
      b.pushQuad(WALL, [ro * C, Yy - .28, ro * S], [ro * c, y - .28, ro * s], [ro * c, y + .95, ro * s], [ro * C, Yy + .95, ro * S], white); b.pushQuad(WALL, [ro * c, y - .28, ro * s], [ro * C, Yy - .28, ro * S], [ro * C, Yy + .95, ro * S], [ro * c, y + .95, ro * s], '#bfc3c3'); } }
  // top: flared soffit, glazed round deck leaning out a little, roof with an open rail and a plant drum up to 37.5 m
  lathe(b, 0, 0, [[core, y1 + .4], [rc + .7, y1 + .7], [6.9, y1 + 2.3], [7.4, y1 + 2.8]], ['#b3b9ba', '#c9cccb', white], { sides: 40 });
  lathe(b, 0, 0, [[7.4, y1 + 2.8], [7.5, y1 + 3], [7.5, y1 + 3.4], [7.1, y1 + 3.45]], [ring, white, white], { sides: 40, smooth: false, bucket: j => (j === 0 ? LIT : WALL) });
  lathe(b, 0, 0, [[7.05, y1 + 3.4], [7.2, y1 + 6.2]], '#527486', { sides: 40, bucket: (k, i) => (i % 5 === 2 ? LIT : GLASS) });
  for (let i = 0; i < 20; i++) { const a = i / 10 * PI; tube(b, [[7.1 * cos(a), y1 + 3.4, 7.1 * sin(a)], [7.26 * cos(a), y1 + 6.2, 7.26 * sin(a)]], .06, white, { sides: 4 }); }
  lathe(b, 0, 0, [[7.15, y1 + 6.15], [7.5, y1 + 6.2], [7.5, y1 + 6.75], [7.2, y1 + 6.75], [0, y1 + 6.7]], [white, ring, white, grey], { sides: 40, smooth: false, bucket: j => (j === 1 ? LIT : WALL) });
  for (const h of [.6, 1.1]) tube(b, Array.from({ length: 33 }, (_, i) => [7.2 * cos(i / 16 * PI), y1 + 6.75 + h, 7.2 * sin(i / 16 * PI)]), .035, white, { sides: 4 });
  for (let i = 0; i < 16; i++) { const a = i / 8 * PI; tube(b, [[7.2 * cos(a), y1 + 6.7, 7.2 * sin(a)], [7.2 * cos(a), y1 + 7.85, 7.2 * sin(a)]], .035, white, { sides: 4 }); }
  lathe(b, 0, 0, [[2.6, y1 + 6.7], [2.6, y1 + 8.6], [2.8, y1 + 8.6], [2.8, 37.5], [0, 37.5]], [grey, white, white, grey], { sides: 24, smooth: false });
  // approach: steps to the beach side, planting
  stairs(b, -2.4, 2.4, 10.8, -4.2, .02, '#c3beb3'); for (const s of [-1, 1]) { box(b, s * 2.55 - .15, s * 2.55 + .15, 10.4, 19.4, -9, -3.2, con); tube(b, [[s * 2.55, .95, 10.9], [s * 2.55, -3.2, 19.2]], .05, '#cfd2d1', { sides: 5 }); for (let i = 0; i <= 4; i++) { const t = i / 4; tube(b, [[s * 2.55, lerp(.95, -3.2, t) - 1.1, lerp(10.9, 19.2, t)], [s * 2.55, lerp(.95, -3.2, t), lerp(10.9, 19.2, t)]], .04, '#cfd2d1', { sides: 4 }); } }
  for (let i = 0; i < 26; i++) { const a = PI * .72 + i / 25 * PI * 1.56; tube(b, [[10.7 * cos(a), 0, 10.7 * sin(a)], [10.7 * cos(a), 1.1, 10.7 * sin(a)]], .035, dark, { sides: 4 }); } for (const y of [.6, 1.1]) tube(b, Array.from({ length: 27 }, (_, i) => { const a = PI * .72 + i / 26 * PI * 1.56; return [10.7 * cos(a), y, 10.7 * sin(a)]; }), .035, dark, { sides: 4 });
  await finishSite(b, { id: 'beach-taean-mallipo', clear: 14, name: '태안 만리포 전망타워', en: 'Mallipo Observation Tower, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.78341, lon: 126.14095, ry: -2.674, town: false, near: 3000, night: 1.5, lines: true,
    footprint: ellipse(0, 1, 13, 13, 12), coll: [{ pts: ellipse(0, 0, 6.6, 6.6, 12), h: 4.2 }, { pts: ellipse(0, 0, 4.3, 4.3, 8), h: 36 }],
    notes: 'The observation tower of Mallipo beach. Documented: 37.5 m high and 15 m across, opened on 3 July 2021, a shop on the ground floor, evening lighting in orange, magenta, purple and blue, https://www.dailycc.net/news/articleView.html?idxno=651328 ; a round tower with steel columns whose round glazed top floor is wider than the shaft and looks out all round, one lift, https://www.imetalart.co.kr/taean-observatory . The place moved about 850 m from the wet sand of the beach to the coordinates given for the tower, https://info.koreacharts.com/tour/en/4199428/contents.html . The tower is not in the building map. Number and place of the columns, ring beams, stair, heights of the parts, white paint, ground floor, terrace, steps, lettering and heading are estimates. The song stone on the beach is not modelled because no published text gives its form. Modelled by hand, no imagery used.' });
};

// ---- Chollipo arboretum: the memorial hall of the founder, two wings under thatch-shaped roofs ------------------------------
sites['arboretum-chollipo'] = async () => {
  const b = createHeritageBuilder({ seed: 41, emissive: [.95, .7, .38], waterOpts: { rough: .1, metal: .1 } });
  const wall = '#ddd6c6', timber = '#5e4430', timber2 = '#7a5a3f', stone = '#99938a', glass = '#3f5058', G = ['#83715b', '#7e6c56', '#87755f', '#7b6954'];
  // roof like a heap of thatch: a full round body with soft corners, thick eaves that dip at the corners
  const thatch = (cx, cz, a, c, y, h) => {
    const K = 5, sup = t => { const C = cos(t), S = sin(t); return [Math.sign(C) * abs(C) ** (2 / K), Math.sign(S) * abs(S) ** (2 / K)]; };
    const N = 40, M = 9, hexAt = (u, v) => G[(round(v * M) * 5 + round(u * N) * round(u * N) + round(u * N * .37)) % 4];
    const f = (u, v) => { const [p, q] = sup(-u * 2 * PI), k = 1 - v; // shrinks to a short ridge along x
      const X = (p * (a - c * v ** 1.15 * .96)), Z = q * c * (1 - v ** 1.15); return [cx + X, y + h * sin(v * PI / 2) ** .92 - .22 * (abs(p) * abs(q)) ** 6 * k, cz + Z]; };
    sheet(b, f, N, M, hexAt);
    // thick rounded edge and soffit
    sheet(b, (u, v) => { const [p, q] = sup(-u * 2 * PI), t = v * PI / 2, d = .3 * (1 - sin(t)); return [cx + p * (a - d), y - .46 * (1 - v) - .22 * (abs(p) * abs(q)) ** 6, cz + q * (c - d)]; }, N, 3, '#6a5945');
    sheet(b, (u, v) => { const [p, q] = sup(u * 2 * PI), k = 1 - v * .35; return [cx + p * (a - .3) * k, y - .46 + .16 * v - .22 * (abs(p) * abs(q)) ** 6 * (1 - v), cz + q * (c - .3) * k]; }, N, 1, '#6b5038');
    // straw ropes over the ridge
    for (const s of [-.62, -.2, .2, .62]) { const X = cx + s * (a - c * .55), P = []; for (let i = 0; i <= 14; i++) { const t = -1 + i / 7, v = (1 - abs(t)) ; const z = Math.sign(t) * c * (1 - v ** 1.15), yy = y + h * sin(v * PI / 2) ** .92; P.push([X, yy + .05, cz + z]); } tube(b, P, .045, '#5b4c39', { sides: 4 }); }
  };
  // lattice window with timber frame
  const win = (f, u0, u1, y0, y1, lit) => { rib(b, f, u0 - .12, u1 + .12, y0 - .12, y1 + .12, 0, .08, timber); pane(b, f, u0, u1, y0, y1, .1, lit ? '#cbb48a' : glass, lit ? LIT : GLASS); const n = max(2, round((u1 - u0) / .55)); for (let i = 1; i < n; i++) { const u = lerp(u0, u1, i / n); pane(b, f, u - .025, u + .025, y0, y1, .12, timber2); } for (const t of [.33, .67]) pane(b, f, u0, u1, lerp(y0, y1, t) - .02, lerp(y0, y1, t) + .02, .12, timber2); };
  const wing = (x0, x1, z0, z1, h1, h2, rise) => {
    box(b, x0 - .5, x1 + .5, z0 - .5, z1 + .5, -4, .35, stone, { roofHex: '#aaa59b' });
    const P = rect(x0, x1, z0, z1); prism(b, P, .35, h2 + .5, wall);
    for (const [i, p] of outward(P).entries()) { const q = outward(P)[(i + 1) % 4], f = wallFrame(p, q), n = max(2, round(f.L / 2.75));
      for (let k = 0; k <= n; k++) { const u = lerp(.13, f.L - .13, k / n); rib(b, f, u - .13, u + .13, .35, h2 + .3, 0, .1, timber, { under: false }); }
      for (const y of [h1 - .14, h2 - .1]) rib(b, f, 0, f.L, y, y + .28, 0, .13, timber2);
      const back = f.at(0, 0, 1)[2] < z0; // fewer openings behind
      for (let k = 0; k < n; k++) { const a = lerp(.13, f.L - .13, k / n) + .42, c = lerp(.13, f.L - .13, (k + 1) / n) - .42; if (back && k % 2) continue; win(f, a, c, back ? 1.3 : .75, h1 - .5, b.rng() < .4); win(f, a, c, h1 + .85, h2 - .45, b.rng() < .45); } }
    // a gallery along the upper floor on the garden side
    const d = 1.25; box(b, x0 - .1, x1 + .1, z1, z1 + d, h1 - .1, h1 + .14, timber2, { bottom: true });
    const n = round((x1 - x0) / 2.75); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); tube(b, [[x, .2, z1 + d - .12], [x, h2 + .3, z1 + d - .12]], .1, timber, { sides: 8 }); }
    for (const y of [.5, .95]) box(b, x0, x1, z1 + d - .16, z1 + d - .08, h1 + y, h1 + y + .08, timber, { bottom: true }); for (let x = x0 + .4; x < x1; x += .45) box(b, x - .025, x + .025, z1 + d - .14, z1 + d - .1, h1 + .14, h1 + .95, timber);
    thatch((x0 + x1) / 2, (z0 + z1) / 2 + .25, (x1 - x0) / 2 + 1.25, (z1 - z0) / 2 + 1.55, h2 + .62, rise);
  };
  const y = [2.95, 5.55]; wing(-12.4, -4.9, -2, 2.4, ...y, 2.5); wing(2.6, 17.3, -3.9, 2.4, ...y, 3.1);
  // glazed link on the ground floor with the entrance, terrace roof above
  box(b, -4.9, 2.6, -1.3, 1.6, -4, .35, stone); box(b, -4.9, 2.6, -1.2, 1.5, .35, 3, wall, { roofHex: '#8d8578' }); { const f = wallFrame([2.6, 1.5], [-4.9, 1.5]); pane(b, f, .3, 7.2, .4, 2.7, .05, '#c4ae85', LIT); for (let i = 0; i <= 6; i++) { const u = .3 + 6.9 * i / 6; rib(b, f, u - .06, u + .06, .35, 2.8, 0, .12, timber, { under: false }); } rib(b, f, -.1, 7.6, 2.7, 3.02, 0, .9, timber2); }
  letters(b, '민병갈기념관', { x: -1.15, y: 3.06, z: 2.35, h: .5, hex: '#3a2d22', depth: .06 }); box(b, -3.4, 1.1, 2.24, 2.34, 3, 3.66, '#c9b28c');
  // forecourt: stepping stones, lawn edge, round shrubs, pines
  box(b, -4.2, 2, 1.6, 3.4, -4, .18, '#a39e94'); for (let i = 0; i < 9; i++) { const x = -1.1 + sin(i * .8) * .5, z = 4.3 + i * 1.05; prism(b, ellipse(x, z, .62 + .1 * sin(i * 3), .42, 8, .3), -1.6, .07, i % 2 ? '#a7a298' : '#98938a'); }
  for (const [x, z, r, c] of [[-13.6, 4.6, .8, 1], [-11.4, 5.2, 1, 0], [-7, 4.9, .75, 2], [4.4, 5, .8, 0], [7, 5.4, 1, 1], [10.6, 5.1, .85, 2], [14.4, 5.2, 1.05, 0], [18.4, 4, .8, 1]]) addBlob(b, { x, y: r * .45 - .1, z, rx: r * 1.15, ry: r * .8, rz: r, shadeHex: ['#2f4a2c', '#3a4f2a', '#54402f'][c], midHex: ['#46683c', '#57703a', '#8c5a62'][c], sunHex: ['#64854f', '#7a8f4c', '#b97f88'][c], seed: 7 + round(x * 3 + 60), sub: 1 });
  addKoreanPine(b, { x: -8.6, z: 8.8, y: -.2, scale: .8, seed: 4 }); addKoreanPine(b, { x: 5.4, z: 9.4, y: -.2, scale: .7, seed: 8 });
  addKoreanPine(b, { x: 14.8, z: 9.2, y: -.2, scale: 1.45, seed: 3 }); addKoreanPine(b, { x: -15.8, z: .6, y: -.2, scale: 1.5, seed: 12 }); addKoreanPine(b, { x: -1.2, z: -5.2, y: -.2, scale: 1.7, seed: 15 });
  await finishSite(b, { id: 'arboretum-chollipo', clear: 14, name: '태안 천리포수목원', en: 'Chollipo Arboretum, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.798473, lon: 126.149877, ry: -.659, town: false, yOff: .3, near: 1500, night: 1.1,
    footprint: [[-17, -4], [-4, -6], [19.5, -6], [19.5, 7], [14, 11], [-10, 11], [-17, 6]], coll: [[-12.4, -4.9, -2, 2.4, 8], [2.6, 17.3, -3.9, 2.4, 8.4], [-4.9, 2.6, -1.2, 1.5, 3]],
    notes: 'The memorial hall of the founder, the landmark of the arboretum. Documented: shaped like a thatched house, gallery on the first floor and memorial rooms on the second, https://www.imaeil.com/page/view/2019012217273207536 ; built in 1994 after the form of the Korean thatched roof, with an east and a west wing, https://xn--989a00af8jnslv3dba.com/wiki/%EC%B2%9C%EB%A6%AC%ED%8F%AC%EC%88%98%EB%AA%A9%EC%9B%90 . The map has one building in the garden made of two wings with a narrow link; that it is this hall is a reading of those two texts, not a labelled fact. Position, heading and wing sizes come from its outline, 70 m west-south-west of the point used before, which lay on the road. Side of the front, heights, windows, gallery, timber, roof colour and ropes, link, lettering, plants and stones are estimates. Modelled by hand, no imagery used.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
