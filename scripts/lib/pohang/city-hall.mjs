// Pohang City Hall, Daejam-dong. Published (imaeil.com 2006-11-29, skyscraperpage.com b133633):
// 14 floors above ground and 3 below, 54,160 m2, on a 66,681 m2 hillside site, finished about the
// turn of 2006 to 2007. The building outline is missing from the map tiles, so everything below is
// estimated: slab 84 m long set along the road with a bowed front to the west, 62 m high, stone
// and glass facade, roof sail, three-floor podium, round council hall, doors, steps, flag poles.
// Direction of the axes: the mapped street and the small mapped building on the same site.
// Local frame: x along the road (south-east), z toward the road.
import { GLASS, GLOW, addBox, slab, walls, surface, tube, ringArea } from '../leveled-kit.mjs';
import { createLeveled } from './common.mjs';
import { place, steps, boxPts, rewind } from '../andong/hanok.mjs';
import { grow, ringWall, parapet, circle } from '../ulsan/shared.mjs';

export const RY = Math.atan2(-.863, .505);
const STONE = 0xc9c5bb, STONE2 = 0xaba598, WHITE = 0xd6d5d0, PANE = 0x4d6a7a, PANE2 = 0x587787, DARK = 0x474d51, LIT = 0x5d7680, ROOF = 0x92938e;
const X = 42, BACK = 0, H0 = 9.2, FL = 3.85, N = 12, TOP = H0 + FL * N; // twelve floors over a double-height base
const front = x => 17 + 5.5 * (1 - (x / X) ** 2);
export const TOWER = [...Array.from({ length: 15 }, (_, i) => { const x = -X + 2 * X * i / 14; return [x, front(x)]; }), [X, BACK], [-X, BACK]];
export const POD = [[-30, 14], [30, 14], [30, 33], [-30, 33]], DRUM = [47, 27, 14.5];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .1 }, emissive: [1, .88, .66], seed: 3 }), { b, d } = L;
  let r = 11; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  place(L, { ry: RY }, () => {
    ringWall(b, grow(TOWER, .3), -5, .5, STONE2); slab(b, grow(TOWER, .3), .5, STONE2);
    walls(TOWER, (e, i) => {
      const long = i < 14 || i === 15, glassy = i > 4 && i < 9, n = i === 15 ? 26 : i < 14 ? 2 : 4, w = e.len / n;
      if (!long) { // Stone ends with one glass slot down the middle.
        e.quad(b, 0, 5.8, .5, TOP + 3, 0, STONE); e.quad(b, e.len - 5.8, e.len, .5, TOP + 3, 0, STONE); e.quad(b, 5.8, e.len - 5.8, TOP, TOP + 3, 0, STONE); e.quad(b, 5.8, e.len - 5.8, .5, TOP, -.3, PANE, GLASS);
        for (let f = 0; f <= N; f++) { const y = H0 + f * FL; e.quad(b, 5.8, e.len - 5.8, y - .45, y + .45, -.1, WHITE); for (const s of [0, e.len - 5.8]) e.quad(d, s, s + 5.8, y - .03, y + .03, .015, 0x99958a); }
        for (const s of [1.95, 3.9, e.len - 3.9, e.len - 1.95]) e.quad(d, s - .03, s + .03, .5, TOP + 3, .015, 0x99958a);
        return;
      }
      e.quad(b, 0, e.len, .5, TOP, 0, glassy ? PANE2 : PANE, GLASS);
      for (let f = 0; f < N; f++) {
        const y = H0 + f * FL, band = glassy ? .5 : 1.25;
        e.quad(b, 0, e.len, y - .25, y - .25 + band, glassy ? .12 : .22, glassy ? WHITE : STONE);
        if (!glassy) b.pushQuad(0, e.p(0, y - .25 + band, 0), e.p(0, y - .25 + band, .22), e.p(e.len, y - .25 + band, .22), e.p(e.len, y - .25 + band, 0), WHITE, [0, 1, 0]);
        for (let k = 0; k < n; k++) {
          if (rnd() < (i === 15 ? .1 : .13)) e.quad(b, k * w + .15, (k + 1) * w - .15, y - .25 + band, y + FL - .25, .03, LIT, GLOW);
          e.quad(d, (k + .5) * w - .04, (k + .5) * w + .04, y - .25 + band, y + FL - .25, .07, WHITE);
        }
        e.quad(d, 0, e.len, y + FL - 1.1, y + FL - 1.03, .06, WHITE);
      }
      e.quad(b, 0, e.len, TOP - .25, TOP + 1.3, .25, glassy ? WHITE : STONE);
      // Piers: broad stone on the wings, slim white fins over the glass middle.
      for (let k = 0; k < n; k++) { const s = k * w; if (glassy) e.bar(b, s - .07, s + .07, .5, TOP + 1.3, 0, .5, WHITE); else e.bar(b, s - (k ? .22 : .42), s + (k ? .22 : .42), .5, TOP + .6, 0, .45, STONE); }
      e.quad(b, 0, e.len, 4.9, 5.4, .2, WHITE);
    });
    // Roof tray, plant rooms and the curved sail on slim posts.
    slab(b, TOWER, TOP + .5, ROOF); for (const [x0, x1, h] of [[-33, -13, 3.6], [-9, 9, 5.2], [13, 33, 3.6]]) { addBox(b, x0, x1, TOP + .5, TOP + .5 + h, 4, 14, 0xb3b2ac); for (let y = 1; y < h - .4; y += .5) addBox(d, x0 + .6, x1 - .6, TOP + .5 + y, TOP + .62 + y, 13.95, 14.12, 0x8d918f); }
    const sail = (x, z, o = 0) => [x, TOP + 6.4 + 3.4 * (1 - (x / 46) ** 2) + (z - 10) * .1 + o, z];
    for (const o of [0, .5]) surface(b, (u, v) => sail(-45 + 90 * u, o ? 27 - 27 * v : 27 * v, o), 20, 2, o ? WHITE : 0xbfc0bc);
    for (let i = 0; i < 20; i++) for (const z of [0, 27]) { const x0 = -45 + 4.5 * i, x1 = x0 + 4.5; b.pushQuad(0, sail(x0, z), sail(x1, z), sail(x1, z, .5), sail(x0, z, .5), WHITE, [0, 0, z ? 1 : -1]); }
    for (const x of [-45, 45]) b.pushQuad(0, sail(x, 0), sail(x, 27), sail(x, 27, .5), sail(x, 0, .5), WHITE, [Math.sign(x), 0, 0]);
    for (let i = 0; i < 7; i++) for (const z of [2, 16]) { const x = -39 + i * 13; tube(b, [[x, TOP + .4, z], sail(x, z, .05)], .2, WHITE, { sides: 5 }); if (z === 2) tube(d, [[x, TOP + 1, 3], sail(x, 15, 0)], .08, WHITE, { sides: 4 }); }
    // Warm strip under the sail edge.
    for (let i = 0; i < 20; i++) { const x0 = -45 + 4.5 * i, x1 = x0 + 4.5; b.pushQuad(GLOW, sail(x0, 26.4, -.03), sail(x1, 26.4, -.03), sail(x1, 26.8, -.03), sail(x0, 26.8, -.03), 0xe9dcc0, [0, -1, 0]); }

    // Podium: three floors, open porch in the middle behind tall columns.
    const P = 13.4; ringWall(b, grow(POD, .3), -6, .3, STONE2);
    const pe = []; walls(POD, e => pe.push(e));
    pe.forEach((e, i) => {
      if (i === 0) return; const m = i === 2 ? 20 : 6, w = e.len / m;
      for (let k = 0; k < m; k++) {
        const s = k * w, mid = i === 2 && k > 5 && k < 14; if (i === 2 && k === 6) e.bar(b, s - .35, s + .05, .3, 13.2, -.3, .02, STONE); if (mid) continue;
        for (let f = 0; f < 3; f++) { const y = .3 + f * 4.3; e.quad(b, s + .35, s + w - .35, y + 1, y + 3.5, -.25, (k + f * 2) % 5 === 0 ? LIT : PANE, (k + f * 2) % 5 === 0 ? GLOW : GLASS); e.quad(b, s, s + w, y, y + 1, 0, STONE); e.quad(b, s, s + w, y + 3.5, y + 4.3, 0, STONE); e.quad(d, s + w / 2 - .04, s + w / 2 + .04, y + 1, y + 3.5, -.18, WHITE); b.pushQuad(0, e.p(s, y + 1, 0), e.p(s, y + 1, -.25), e.p(s + w, y + 1, -.25), e.p(s + w, y + 1, 0), WHITE, [0, 1, 0]); }
        e.bar(b, s - .35, s + .35, 1.2, 13.2, -.25, .02, STONE);
      }
      if (i !== 2) e.quad(b, e.len - .35, e.len, 1.2, 13.2, 0, STONE);
    });
    parapet(b, POD, P, 1, .4, WHITE, 0x90918b);
    // Porch recess: glass wall set back, six columns, flat soffit, doors.
    const z1 = 33, z0 = 28; addBox(b, -12, 12, .28, .32, z0, z1, 0xb7b2a6); b.pushQuad(0, [-12, 12.4, z0], [12, 12.4, z0], [12, 12.4, z1], [-12, 12.4, z1], WHITE, [0, -1, 0]); b.pushQuad(0, [-12, 12.4, z1], [12, 12.4, z1], [12, P, z1], [-12, P, z1], WHITE, [0, 0, 1]);
    b.pushQuad(GLASS, [-12, .3, z0], [12, .3, z0], [12, 12.4, z0], [-12, 12.4, z0], PANE2, [0, 0, 1]); b.pushQuad(GLOW, [-11.8, .4, z0 + .03], [11.8, .4, z0 + .03], [11.8, 3.6, z0 + .03], [-11.8, 3.6, z0 + .03], LIT, [0, 0, 1]);
    for (const x of [-12, 12]) { b.pushQuad(0, [x, .3, z0], [x, .3, z1], [x, 12.4, z1], [x, 12.4, z0], STONE, [-Math.sign(x), 0, 0]); }
    for (let i = 0; i <= 8; i++) addBox(b, -12 + i * 3 - .07, -12 + i * 3 + .07, .3, 12.4, z0, z0 + .22, WHITE); for (const y of [3.7, 6.6, 9.5]) addBox(b, -12, 12, y - .08, y + .08, z0, z0 + .16, WHITE);
    for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; addBox(d, x - .03, x + .03, .35, 2.6, z0 + .05, z0 + .1, DARK); addBox(d, x - 1.4, x + 1.4, 2.6, 2.75, z0 + .05, z0 + .14, DARK); for (const s of [-.14, .14]) addBox(d, x + s - .02, x + s + .02, 1, 1.9, z0 + .1, z0 + .16, WHITE); }
    for (let i = 0; i < 6; i++) tube(b, [[-10 + i * 4, .3, z1 - .8], [-10 + i * 4, 12.4, z1 - .8]], .42, STONE, { sides: 10 });
    for (const x of [-8, 0, 8]) b.pushQuad(GLOW, [x - 1.5, 12.37, 29.4], [x + 1.5, 12.37, 29.4], [x + 1.5, 12.37, 30], [x - 1.5, 12.37, 30], 0xe9dcc0, [0, -1, 0]);
    b.pushQuad(0, [-5.5, 12.55, z1 + .05], [5.5, 12.55, z1 + .05], [5.5, 13.35, z1 + .05], [-5.5, 13.35, z1 + .05], 0x5c6468, [0, 0, 1]);
    steps(b, -13, 13, 33, 38.6, -2.2, .28, 7, 0xb5b0a4); for (const s of [-1, 1]) { addBox(b, s * 13.35 - .35, s * 13.35 + .35, -5, .7, 33, 38.8, STONE2); tube(d, [[s * 4.4, -2, 38.5], [s * 4.4, -1, 38.5], [s * 4.4, 1.2, 33.4], [s * 4.4, .3, 33.4]], .035, DARK, { sides: 5 }); }

    // Round council hall with tall slots, joined by a glass link.
    const [cx, cz, R] = DRUM, c = circle(cx, cz, R, 32), y1 = 18.4;
    ringWall(b, circle(cx, cz, R + .4, 32), -9, .3, STONE2);
    walls(c, (e, i) => {
      const open = i % 2 === 0; e.quad(b, 0, e.len, .3, 1.2, 0, STONE2); e.quad(b, 0, e.len, 14.6, y1, 0, STONE);
      if (!open) e.quad(b, 0, e.len, 1.2, 14.6, 0, STONE); else { const on = i % 6 === 0; e.quad(b, 0, e.len, 1.2, 14.6, -.35, on ? LIT : PANE, on ? GLOW : GLASS); for (const y of [5.4, 10]) e.quad(b, 0, e.len, y, y + .7, -.1, WHITE); e.quad(d, e.len / 2 - .04, e.len / 2 + .04, 1.2, 14.6, -.28, WHITE); for (const y of [3.3, 8, 12.4]) e.quad(d, 0, e.len, y - .03, y + .03, -.28, WHITE); for (const [s, k] of [[0, 1], [e.len, -1]]) b.pushQuad(0, e.p(s, 1.2, 0), e.p(s, 14.6, 0), e.p(s, 14.6, -.35), e.p(s, 1.2, -.35), STONE2, [e.dx * k, 0, e.dz * k]); }
      e.quad(d, 0, e.len, 16.4, 16.46, .02, 0x99958a);
    });
    ringWall(b, circle(cx, cz, R + .9, 32), y1, y1 + .9, WHITE); slab(b, circle(cx, cz, R + .9, 32), y1 + .9, WHITE); slab(b, circle(cx, cz, R + .9, 32), y1, WHITE, { down: true });
    ringWall(b, circle(cx, cz, 8, 20), y1 + .9, y1 + 2.6, PANE, GLASS); slab(b, circle(cx, cz, 8.5, 20), y1 + 2.6, ROOF); ringWall(b, circle(cx, cz, 8.5, 20), y1 + 2.4, y1 + 2.9, WHITE);
    addBox(b, 29.8, 36, 4.4, 9.4, 19, 28, PANE, GLASS); addBox(b, 29.8, 36, 9.4, 9.9, 18.8, 28.2, WHITE); addBox(b, 29.8, 36, 3.9, 4.4, 18.8, 28.2, WHITE, 0, { bottom: true }); for (let x = 31; x < 34; x += 1.5) addBox(d, x - .05, x + .05, 4.4, 9.4, 28, 28.1, WHITE);
    // Flag poles beside the steps.
    for (let i = 0; i < 3; i++) { const x = -20 - i * 2.2; addBox(b, x - .35, x + .35, -4, .1, 40.6, 41.3, STONE2); tube(b, [[x, 0, 41], [x, 11 - (i ? 1 : 0), 41]], t => .09 - .04 * t, 0xc3c7c8, { sides: 6 }); }
  });
  L.top = TOP; return rewind(L);
}
