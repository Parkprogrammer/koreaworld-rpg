// Street things that hold a person: benches, seat blocks, planters, tables, vents, pallets and the rims of fountains. The collider knows
// them only as boxes as high as their highest part (the back of a bench, the grass of a planter). This table says where the feet go.
// Each is a flat top for car-climb.js, so climbing, standing and stepping off work as they do on a car. Fences, bins, signs, hydrants
// and sloping lids are left out on purpose. tests/street-tops.mjs compares the table with the models.
const { hypot, abs, atan2, sin, cos, PI, min } = Math;
const ring = (r0, r1, n, y) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 2 * PI, r = (r0 + r1) / 2; return [sin(t) * r, cos(t) * r, r1 * Math.tan(PI / n) + .02, (r1 - r0) / 2, y, t]; });
// file: { box: its first box in rooftop-props-meta.json, tops: [middle x, z, half length, half width, height, turn], back: closed on the -z side }
export const THINGS = {
  'park-bench-lamp': { box: [-.28, -.05, .9, .3, .88], tops: [[-.28, .02, .9, .2, .47]], back: true },
  'park-bench-illustrative-front-stretcher-gussets-vc': { box: [0, -.05, .9, .29, .87], tops: [[0, .02, .9, .2, .47]], back: true },
  'seoul-park-seat-block-illustrative-tapered-supports': { box: [0, 0, .81, .23, .47], tops: [[0, 0, .8, .22, .46]] },
  'sedge-planter': { box: [0, 0, .67, .31, .78], tops: [[0, 0, .67, .31, .36]] },                 // on the soil, a hand below the rim
  'seoul-vent-illustrative-side-louvers-drip-groove': { box: [0, 0, 1.21, .56, .85], tops: [[0, 0, 1.2, .55, .85]] },
  'park-table-tennis-illustrative-eased-deck': { box: [0, 0, 1.37, .92, .91], tops: [[0, 0, 1.37, .76, .76]] },
  'seoul-park-picnic-table-illustrative-slat-fasteners': { box: [0, 0, .87, .75, .76], tops: [[0, 0, .86, .35, .75], [0, .59, .86, .14, .48], [0, -.59, .86, .14, .48]] },
  'park-baduk-table-illustrative-bearing-pads-vc': { box: [0, 0, .39, .39, .75], tops: [[0, 0, .38, .38, .74]] },
  'seoul-market-pallet-illustrative-foot-recesses': { box: [0, 0, .55, .55, .15], tops: [[0, 0, .55, .55, .15]] },
  'plaza-fountain-round': { box: [0, 0, 2.3, 2.3, .5], tops: ring(2.7, 3, 16, .5) },
  'plaza-fountain-rect': { box: [0, 0, 3, 2, .5], tops: [[0, 1.85, 3, .15, .5], [0, -1.85, 3, .15, .5], [2.85, 0, .15, 2, .5], [-2.85, 0, .15, 2, .5]] },
};
export const LEAST = .26;      // m: anything lower is an ordinary step

// The tops of one placed thing. b: its box in the collider (pts: the four corners in the model's order, scaled and turned).
export function topsOf(b) {
  const t = THINGS[b.kind]; if (!t) return [];
  const p = b.pts, [cx, cz, hx, hz, h] = t.box, ux = (p[2] - p[0]) / (2 * hx), uz = (p[3] - p[1]) / (2 * hx), vx = (p[4] - p[2]) / (2 * hz), vz = (p[5] - p[3]) / (2 * hz), k = hypot(ux, uz), w = hypot(vx, vz), up = (b.top - b.base) / h;   // a fountain is made wider without growing taller
  return t.tops.map(([x, z, hl, hw, y, turn = 0]) => {
    const u = x - cx + hx, v = z - cz + hz, flat = { x: p[0] + ux * u + vx * v, y: b.base, z: p[1] + uz * u + vz * v, yaw: atan2(ux, uz) + turn, hl: hl * k, hw: hw * w, h: y * up, vx: 0, vz: 0, model: '', pitch: 0, flat: true, least: LEAST, back: !!t.back, who: null };
    flat.who = flat; return flat;
  });
}

// Those around the player, looked up again after a few steps or when the street has been laid out anew.
export function createStreetTops({ P, st, coll, tops, dt }) {
  let near = [], at = { x: NaN, z: 0 }, laid = null, version = -1; const R = .3;
  function look() {
    const all = coll()?.propObstacles || null, v = all?._v ?? all?.length ?? 0; if (all === laid && v === version && hypot(P.x - at.x, P.z - at.z) < 3) return near;
    laid = all; version = v; at = { x: P.x, z: P.z }; near = [];
    for (const b of coll()?.nearbyProps?.(P) || []) if (b.kind && THINGS[b.kind] && P.x > b.x0 - 8 && P.x < b.x1 + 8 && P.z > b.z0 - 8 && P.z < b.z1 + 8) near.push(...topsOf(b));
    return near;
  }
  return {
    look,
    // after the cars of this frame, between begin() and end() of the standing
    step() {
      for (const c of look()) {
        const fx = sin(c.yaw), fz = cos(c.yaw), dx = P.x - c.x, dz = P.z - c.z, a = dx * fx + dz * fz, s = dz * fx - dx * fz, pa = c.hl + R - abs(a), ps = c.hw + R - abs(s), touch = pa > 0 && ps > 0;
        if (!touch && tops.was !== c || abs(P.y - c.y) > 4) continue; if (tops.on) continue;
        const how = tops.step(c, dt());
        if (how === 'on' && c.back) { const m = .1 - c.hw - ((P.z - c.z) * fx - (P.x - c.x) * fz); if (m > 0) { P.x -= fz * m; P.z += fx * m; } continue; }     // the back rest: only a jump goes over it
        if (how !== 'beside' || !touch || P.y + 1.7 < c.y || c.y + c.h - P.y <= .25) continue;       // so low that a step does it
        const pen = st.onGround ? min(pa, ps) : min(pa, ps, 3 * dt()), g = pa < ps ? (a < 0 ? -pen : pen) : 0, k = pa < ps ? 0 : (s < 0 ? -pen : pen); P.x += fx * g - fz * k; P.z += fz * g + fx * k;
      }
    },
  };
}
