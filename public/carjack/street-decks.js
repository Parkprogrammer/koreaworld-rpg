// Tops for the second street layer, whose walls and posts are capsules in
// carjack's 4 m cells. Rebuilt together with them. A canopy only spans the
// air above the pavement, so it never changes the ground of a spawn or a car.
import { flatTop, LEAST } from './street-tops.js';
const { abs, min, max, hypot, atan2, sin, cos } = Math;
// Sine and cosine of the two sheet pitches, before the instance rotation.
const bs = sin(-.05), bc = cos(-.05), rs = sin(.055), rc = cos(.055);

function over(o, x, z) {
  const dx = x - o.ax, dz = z - o.az, u = o.bx - o.ax, v = o.bz - o.az;
  const d = u * u + v * v, k = d ? max(0, min(1, (dx * u + dz * v) / d)) : 0;
  return (dx - u * k) ** 2 + (dz - v * k) ** 2 <= o.r ** 2;
}

// Only the upper slabs. Treating their whole outlines as walls would close
// the pavement below. Dimensions from shop-alley/fronts, park-props/structures
// and facility-props/gas. Small fasteners and individual slats are omitted.
const slab = (w, z0, z1, lo, hi) => (u, v, under) => u <= w && v >= z0 && v <= z1 ? (under ? lo : hi) : undefined;
const fuel = profile => (u, v, under) => {
  v = abs(v);
  if (u <= 8 && v <= 5) return profile(v, min(8 - u, 5 - v), under, u);
};
// Six radial panels. r measures out to a corner of a regular hexagon,
// f across one panel from its centre line to a raised hip.
const pavilion = tile => (u, v, under) => {
  const w = abs(v) / Math.sqrt(3), r = max(w * 2, u + w);
  if (r > 2.93) return;
  if (r < .17) return under ? 3.94 : 4.44;
  const t = (r - .17) / 2.76, f = u <= w ? u / w : abs(u - 3 * w) / r;
  return 2.6 + 1.43 * (1 - t) ** (tile ? 1.38 : 1.22)
    + (tile ? .2 : .09) * f ** 2.6 * t ** 3 + (under ? -.09 : .02);
};
export const streetCovers = new Map([
  ['roof-helipad', slab(4.4, -4.4, 4.4, 3.36, 3.66)],
  ['park-pavilion', pavilion(false)],
  ['park-pavilion-illustrative-tile-ends', pavilion(true)],
  ['apt-gate', (u, v, under) => {
    if (u > 3.93 || abs(v) > .91) return;
    if (!under) return 4.4;
    return abs(v) > .8 ? 4.28 : u > 3.6 || abs(v) > .7 ? 3.62 : 3.5;
  }],
  ['villa-stair-entry', slab(1.62, .44, 1.24, 2.4, 2.52)],
  ['seoul-convenience-front', slab(2.73, -.13, .62, 2.7, 3.43)],
  ['commercial-awning', (u, v, under) => {
    if (u > 2.62 || v < -.22 || v > 1.31) return;
    if (v <= .24) return under ? 2.88 : 3.6;
    return under ? 2.888 - .46 * (v - .22) / 1.08 : 2.9 - .46 * (v - .22) / 1.09;
  }],
  ['building-glass-canopy', (u, v, under) => {
    if (u > 3.23 || v < .02 || v > 2.66) return;
    if (v > 2.6 || u > 3.2) return under ? 3.56 : 3.7;
    return under ? 3.695 : 3.72;
  }],
  ['hanriver-ramen-kiosk', slab(2.46, -1.38, 1.42, 2.73, 3.15)],
  ['hanriver-shade-pergola', slab(1.97, -1.47, 1.47, 2.66, 2.85)],
  ['gas-canopy-sk', fuel((v, d, under, u) => {
    if (hypot(max(0, u - 6.9), max(0, v - 3.9)) > 1.1) return;
    return under ? 4.98 : d < .3 ? 5.92 : 5.8;
  })],
  ['gas-canopy-gs', fuel((v, d, under) => under ? 4.98 : d < .14 ? 5.9 : 5.78)],
  ['gas-canopy-soil', fuel((v, d, under) => under ? 5 : d < .35 ? 5.22 : d < .47 ? 5.9 : 5.7)],
  ['gas-canopy-hd', fuel((v, d, under) => {
    // Piecewise linear wing through the five roof panels.
    const a = v < 3 ? 1 : 3, t = max(0, v - a) / 2;
    const lo = 4.98 + .5 * ((1 - t) * (a / 5) ** 1.6 + t * ((a + 2) / 5) ** 1.6);
    return under ? lo : lo + .22 + .04 * max(1, v);
  })],
  ['gas-canopy-etc', fuel((v, d, under) => 5.92 - .14 * v - (under ? .06 : 0))],
]);

// Local coordinates of the drawn instance. Bus roof from buildShelterGeometry.
// Metro codes, widths and elevated flights follow metro/metro-entrance.js.
// Regional entrances use the inclined sheet in subway-meta.json.
function panel(b, x, z, underside) {
  const dx = x - b.x, dz = z - b.z;
  if (dx * dx + dz * dz > b.range2) return;
  const u = abs(dx * b.ux + dz * b.uz), v = dx * b.vx + dz * b.vz;
  const h = b.sheet ? b.sheet(u, v, underside) : transitRoof(b, u, v, underside);
  if (h != null) return b.y + h * b.sy;
}

function across(b, x, z, feet, step) {
  const low = panel(b, x, z, true);
  return low < feet + 1.7 - 1e-6 && (panel(b, x, z, false) ?? low) > feet + step + 1e-6;
}

function transitRoof(b, u, v, underside) {
  if (b.bus) {
    if (u > 3.95) return;
    if (abs(v + 1.084) <= .047) return underside ? 2.52 : 2.77;
    if (abs(v - .85) <= .025) return underside ? 2.61 : 2.79;
    const h = underside ? -.06 : .06;
    if (u <= 3.94 && abs(v + .1 - h * bs) <= .955 * bc) return 2.67 + (h - (v + .1) * bs) / bc;
    return;
  }
  if (b.code == null) {
    const h = underside ? -.0225 : .0225;
    if (u <= 1.94 && abs(v + .02 - h * rs) <= 2.96 * rc) return 2.715 + (h - (v + .02) * rs) / rc;
    return;
  }
  // The header remains even at an open stair without a canopy.
  if (u <= 2 && abs(v + 2.88) <= .12) return underside ? 2.5285 : 3.1835;
  const type = b.code % 16;
  if (!type || u > 1.928 || abs(v + .055) > 2.86) return;
  const f = u / 1.928, rise = b.code >= 16 && b.code < 32 ? 2.25 * max(0, min(1, (v + 2.6) / 4.2)) : 0;
  let y = rise + (underside ? 2.8185 : 2.8615);
  if (type === 1 || type === 5) {
    // The arch is drawn in eight straight strips.
    const k = f * 4, a = Math.floor(k);
    y += (type === 1 ? .374 : .11) * (1 - (a * a + (2 * a + 1) * (k - a)) / 16);
  } else if (type === 2) y += .22 * (1 - f);
  else if (type === 4) y += .34 * (.5 - v / 5.8);
  else if (type === 8 && !underside) y = max(y, rise + (v > .95 ? 3.105 : 2.99));
  return y;
}

export function createStreetDecks(cellAt, obstacles) {
  const covers = [];
  return {
    clear() { covers.length = 0; },
    cover(a, j, bus, code, sheet) {
      // Inverse of the horizontal axes, preserving nonuniform plan scale.
      const sx = a[j] ** 2 + a[j+2] ** 2, sz = a[j+8] ** 2 + a[j+10] ** 2;
      if (!sx || !sz || !(a[j+5] > 0)) return;
      // The largest plan is the 16 by 10 m fuel canopy.
      covers.push({ bus, code, sheet, x:a[j+12], y:a[j+13], z:a[j+14], sy:a[j+5], sx, range2:64 * sx + 25 * sz,
        ux:a[j]/sx, uz:a[j+2]/sx, vx:a[j+8]/sz, vz:a[j+10]/sz });
    },
    // At the apex of a jump the head can meet the side of a sheet even
    // when vertical speed is already negative. Keep the motion along it.
    slide(p, x0, z0, step) {
      for (const b of covers) {
        if (p.y + 1.7 <= b.y + 2.4 * b.sy || !across(b, p.x, p.z, p.y, step) || across(b, x0, z0, p.y, step)) continue;
        const u = ((p.x - x0) * b.ux + (p.z - z0) * b.uz) * b.sx;
        const dx = u * b.ux, dz = u * b.uz;
        if (!across(b, x0 + dx, z0 + dz, p.y, step)) { p.x = x0 + dx; p.z = z0 + dz; }
        else if (!across(b, p.x - dx, p.z - dz, p.y, step)) { p.x -= dx; p.z -= dz; }
        else { p.x = x0; p.z = z0; }
      }
    },
    top(x, z, limit) {
      let best = -Infinity;
      const list = cellAt(x, z);
      if (list) for (const o of list)
        if (o.cap && o.y1 > best && o.y1 <= limit && over(o, x, z)) best = o.y1;
      for (const b of covers) {
        if (limit < b.y + 2.4 * b.sy) continue;
        const y = panel(b, x, z, false);
        if (y > best && y <= limit) best = y;
      }
      return best;
    },
    ceil(x, z, from, to) {
      let best = Infinity;
      for (const b of covers) {
        const y = panel(b, x, z, true);
        if (y > from && y < to && y < best) best = y;
      }
      return best;
    },
    // Only the exposed lip is reachable. A player below a canopy cannot
    // pull straight through it. Measure from the step the jump started on.
    lip(p, dx, dz, reach = .9, nearer = Infinity) {
      let best = null;
      for (const b of covers) {
        if (b.y + 2.4 * b.sy > p.y + 1.95 || panel(b, p.x, p.z, false) != null) continue;
        for (let edge = .04; edge <= reach && edge < nearer; edge += .04) {
          const rim = panel(b, p.x + edge * dx, p.z + edge * dz, false);
          if (rim == null) continue;
          const x = p.x + (edge + .23) * dx, z = p.z + (edge + .23) * dz;
          const y = panel(b, x, z, false);
          if (y != null && y > p.y + LEAST && max(rim, y) <= p.y + 1.95
              && this.ceil(x, z, y, y + 1.7) === Infinity) {
            best = { edge, rise: y - p.y, now(out = {}) { out.x = x; out.y = y; out.z = z; return out; } };
            nearer = edge;
          }
          break;
        }
      }
      return best;
    },
    // Only probed when a jump begins. Inscribe a handhold in each cap so
    // the climb always ends with the feet inside the round or oblong top.
    grips(p) {
      const near = [];
      for (const o of obstacles) {
        if (!o.cap || abs(o.ax - p.x) > 5 || abs(o.az - p.z) > 5) continue;
        const u = o.bx - o.ax, v = o.bz - o.az, w = o.r * Math.SQRT1_2;
        const y = o.y0 + .5;
        near.push(flatTop((o.ax + o.bx) / 2, y, (o.az + o.bz) / 2, atan2(u, v), hypot(u, v) / 2 + w, w, o.y1 - y));
      }
      return near;
    },
  };
}
