import { slab, walls } from '../leveled-kit.mjs';
import { tower, terrace, wings } from './sites.mjs';
import { dark, roof, dove, cream, iron, stone, panel, shell, storefront, entrance } from './facade.mjs';

function vents(L, plan, y, high, cladding) {
  const { b, d } = L;
  walls(plan, (e, i) => {
    const { len, quad } = e;
    quad(b, 0, len, y, high, 0, cladding);
    const n = Math.ceil(len / 3);
    for (let j = 0; j < n; j++) {
      const a = (j + .05) * len / n, c = (j + .95) * len / n;
      quad(b, a, c, y + .46, high - .49, .14, iron);
      for (let k = y + .72; k < high - .57; k += .43) quad(d, a, c, k, k + .11, .2, stone);
    }
    if (i % 2) L.light(d, panel(e, .22, .52, high - .37, high - .1, .11), 'red');
  });
  slab(b, plan, high, roof);
}

export function terraceAndTower(L, site) {
  const { b, d } = L, { ring, top, farBox } = site;
  const curve = ring(terrace), high = ring(tower);
  // The upper housing steps around the curve. Shallow reveals and
  // green roof bays follow the shorter wall, away from the tower.
  walls(curve, (e, i) => {
    const { len, quad, bar } = e;
    const count = Math.ceil(len / 4.8), face = i < 5;
    quad(b, 0, len, 12.24, 26.9, 0, cream);
    for (let j = 0; j < count; j++) {
      const x = len / count * j, t = x + len / count;
      L.panes(b, e, 7 * i + j, x + .39, t - .39, 12.81, 25.95, 2, 4, 0xffecd2, .11);
      if (!face) continue;
      for (let k = 0; k < 4; k++) {
        const y = 12.67 + k * 3.31;
        bar(d, x + .16, t - .16, y, y + .24, 0, .84, stone);
        quad(d, x + .21, t - .21, y + 1, y + 1.14, .81, iron);
      }
      const mid = (x + t) / 2;
      b.pushQuad(0, e.p(x, 26.51, .28), e.p(mid, 28.34, .28),
        e.p(mid, 28.34, -3), e.p(x, 26.51, -3), 0x43867a);
      b.pushQuad(0, e.p(mid, 28.34, .28), e.p(t, 26.51, .28),
        e.p(t, 26.51, -3), e.p(mid, 28.34, -3), 0x356c63);
      b.pushTri(0, e.p(x, 26.54, .18), e.p(mid, 28.25, .18), e.p(t, 26.54, .18), cream);
    }
    quad(b, 0, len, 26.24, 26.88, .38, stone);
  });
  slab(b, curve, 26.86, roof);
  walls(high, (e, i) => {
    const { len, quad, bar } = e;
    const core = i === 4 || i === 5;
    const count = Math.round(len / (core ? 4.5 : 3.65));
    quad(b, 0, len, 11.88, top - 2, 0, core ? 0x898783 : 0xb29c89);
    for (let j = 0; j < count; j++) {
      const x = j * len / count, c = x + len / count;
      const band = !core && (j < 2 || j === count - 1);
      if (!core || j % 2) {
        L.panes(b, e, 11 * i + j, x + .34, c - .34, 12.86, 68.6,
          core ? 1 : 2, 16, band ? 0x9ababd : 0xffede3, .1);
        bar(b, x, x + .29, 12.41, 69.77, 0, .54, band ? 0x7e8583 : cream);
      }
      if (core) continue;
      for (let k = 0; k < 16; k++) {
        const y = 12.86 + k * (68.6 - 12.86) / 16;
        quad(d, x + .26, c, y, y + .54, .24, band ? iron : 0xb9a58f);
      }
    }
    quad(b, 0, len, top - 3.12, top - 1.3, .19, 0x96887f);
    if (i === 0 || i === 2) L.light(b, panel(e, 0, len, top - 2.53, top - 2.34, .23), 'white');
  });
  slab(b, high, top - 2, roof);
  vents(L, ring([[23, 97], [42, 97], [42, 110], [23, 110]]), top - 2.1, top, iron);
  return [
    farBox(27, 101, 37, 37, -3, 75, 0xab9d93),
    farBox(24, 56, 17, 54, -3, 30, cream, -.49),
    farBox(55, -2, 31, 84, -3, 16, stone),
    farBox(32, -63, 94, 21, -3, 16, dark, -.34),
  ];
}

export function annex(L, site) {
  const ring = site.ring([[-4, -26], [4, -26], [4, 3], [-4, 3]]);
  shell(L.b, ring, 14.85, site.top - .17, roof, stone);
  // Long clerestory over the detached gallery.
  for (let i = 0; i < 8; i++) {
    const v = -25.4 + 3.46 * i;
    const pane = site.ring([[-3.55, v], [3.55, v], [3.55, v + 3.17], [-3.55, v + 3.17]]);
    shell(L.b, pane, site.top - .18, site.top, 0x776e60, 0x7f989f);
  }
  return [site.farBox(0, -10, 14, 55, -3, 18.6, 0xac7c5c),
    site.farBox(-4, 28, 6, 23, -3, 18.6, cream)];
}

const white = 0xeeeae1, silver = 0xc0c3c5, graphite = 0x434b57;
function offices(L, plan, top, floors, main) {
  const { b, d } = L;
  const lip = top - (main ? 5.4 : 2.1);
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    const long = len > 35;
    const n = Math.max(3, Math.round(len / (long ? 3.42 : 3.05)));
    const base = main ? white : 0xdbdcdf;
    quad(b, 0, len, 10.7, top, 0, base);
    for (let j = 0; j < n; j++) {
      const a = len * j / n, t = a + len / n;
      const pair = (j + i) % 3 === 1;
      L.panes(b, e, n * i + j, a + .28, t - .28, 11.3, lip, pair ? 1 : 2, floors, 0xc9d6de, .12);
      quad(b, a - .09, a + .21, 11.2, lip, .21, white);
      if (main && long && pair) {
        bar(b, t - .78, t - .11, 11.2, lip, 0, .49, white);
        for (let k = 0; k < floors; k++) {
          const y = 11.3 + (k + .66) * (lip - 11.3) / floors;
          quad(d, t - .68, t - .24, y, y + .95, .57, graphite);
        }
      }
    }
    for (let k = 0; k < floors; k++) {
      const y = 11.3 + k * (lip - 11.3) / floors;
      quad(b, 0, len, y, y + (main ? 1.56 : 1.17), .26, base);
      quad(d, 0, len, y + .26, y + .41, .36, silver);
      if (!main || k % 2) continue;
      quad(d, 0, len, y + .05, y + .26, .39, 0xb7bcbd);
    }
    if (main && long) {
      quad(b, 0, len, lip, top - 1.36, .14, graphite);
      const count = Math.floor(len / 1.5);
      for (let j = 0; j < count; j++) {
        const x = len * (j + .5) / count;
        quad(d, x, x + .18, lip, top - 1.36, .26, silver);
      }
    }
    quad(b, 0, len, top - .62, top, .16, silver);
    if (main && i % 2) for (const x of [.49, len - .49])
      L.light(b, panel(e, x - .21, x + .21, top - .62, top - .29, .24), 'red');
  });
  slab(b, plan, top, silver);
}

export function cityHall(L, site) {
  const { b, d } = L, { plan, top, ring, farBox } = site;
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    const side = (left, right) => {
      quad(b, left, right, -5, 11, 0, graphite);
      const n = Math.max(1, Math.round((right - left) / 5));
      for (let j = 0; j < n; j++) {
        const a = left + j * (right - left) / n, c = a + (right - left) / n;
        storefront(L, e, a + .16, c - .16, -.23, 5.72, (3 * i + j) % 7, .13);
        L.foyer(b, panel(e, a + .17, c - .17, 6.04, 10.91, .14), (4 * i + j) % 7, 0x93a9b4);
        bar(b, a - .13, a + .37, -.91, 11, 0, .99, silver);
        quad(d, a - .13, a + .04, -.91, 10.92, 1.07, white);
      }
    };
    if (i === 5) {
      const m = len * 19 / 63;
      side(0, m - 5);
      side(m + 5, len);
      entrance(L, e, m, 10, 0, graphite, silver);
      quad(b, m - 5, m + 5, 4.65, 11, 0, graphite);
      storefront(L, e, m - 4.87, m + 4.87, 4.93, 10.78, 4, .14);
    } else side(0, len);
    bar(b, 0, len, 10.93, 11.14, 0, .84, silver);
  });
  slab(b, plan, 11, graphite);
  offices(L, ring(wings[0]), top - .64, 17, true);
  offices(L, ring(wings[1]), 64.36, 12, false);
  for (const [wing, h] of [[wings[0], top], [wings[1], 65]]) {
    walls(ring(wing), e => {
      e.bar(b, 0, e.len, h - .69, h, -.42, .11, white);
    });
  }
  for (const [u, v, h] of [[-91, -55, top], [-91, -31, top], [-62, -33, 65]]) {
    shell(b, ring([[u, v], [u + 9, v], [u + 9, v + 12], [u, v + 12]]),
      h - .69, h - .09, graphite, 0x81909b);
    for (let j = 0; j < 6; j++) {
      const z = v + .75 + j * 2;
      slab(d, ring([[u, z], [u + 9, z], [u + 9, z + .16], [u, z + .16]]), h - .02, silver);
    }
  }
  return [farBox(-85.5, -42.5, 25, 57, -3, top + 3, white),
    farBox(-53.5, -27, 37, 28, -3, 68, silver)];
}
