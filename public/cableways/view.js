// Puts the parts of a line on their bones: towers and ropes once, the cabins near the player every frame.
import { rope } from '../sites/namsan-cable-rules.js';
import { isGlass } from './cycle.js';
import { shaft, head, ropes, cabin, station } from './shapes.js';

const { hypot, ceil, min, max, abs, sin } = Math, SEEN = 26, PIECE = 55; // most cabins drawn, metres of rope for one straight piece

/** how many bones each part needs. O: createLine() after plan() */
export function layout(O) {
  const { line } = O, towers = O.legs.reduce((n, l) => n + l.sup.length - 2, 0), spans = O.legs.flatMap((l, leg) => l.sup.slice(1).map((q, i) => ({ leg, a: l.sup[i][0], b: q[0] })));
  for (const s of spans) s.n = max(1, min(9, ceil((s.b - s.a) / PIECE)));
  const show = min(SEEN, line.cabins), glass = line.glass ? max(1, ceil(show * line.glass / line.cabins) + 2) : 0, plain = line.glass >= line.cabins ? 0 : show;
  let at = 0; const take = n => { const a = at; at += n; return a; };
  const B = { shaft: take(towers), head: take(towers), rope: take(spans.reduce((n, s) => n + s.n, 0)), plain: take(plain), glass: take(glass), station: take(O.at.length) };
  return { ...B, towers, spans, plains: plain, glasses: glass, count: at };
}
export function* shapesOf(T, THREE, O, B) {
  const { line, gauge, hang } = O, jig = line.kind === 'jig', rgb = parseInt(line.rgb, 16);
  for (let i = 0; i < B.towers; i++) { shaft(T, B.shaft + i, THREE, jig); head(T, B.head + i, gauge); } yield;
  for (let i = B.rope; i < B.plain; i++) ropes(T, i, gauge, jig); yield;
  const size = jig ? { w: 2.6, d: line.seats > 30 ? 5 : 4, h: 2.4, bench: false } : { w: line.seats > 8 ? 2.1 : 1.95, d: line.seats > 6 ? 2.2 : 1.8 };
  for (let i = 0; i < B.plains; i++) { cabin(T, B.plain + i, rgb, hang, size); if (i % 8 === 7) yield; }
  for (let i = 0; i < B.glasses; i++) cabin(T, B.glass + i, 0x23303a, hang, { ...size, glass: true }); yield;
  O.at.forEach((p, i) => { if (p.end.own) station(T, B.station + i, p.deck, gauge, hang); });
}

/** R: puppet of the mesh, [x0, y0, z0]: its place */
export function createView(O, B, R, [x0, y0, z0]) {
  const bones = R.mesh.skeleton.boneMatrices, c = {}, p = {}, near = [], line = O.line;
  // columns: across, up, along, place
  const set = (b, ax, ay, az, ux, uy, uz, lx, ly, lz, x, y, z) => { const o = b * 16; bones[o] = ax; bones[o + 1] = ay; bones[o + 2] = az; bones[o + 4] = ux; bones[o + 5] = uy; bones[o + 6] = uz; bones[o + 8] = lx; bones[o + 9] = ly; bones[o + 10] = lz; bones[o + 12] = x - x0; bones[o + 13] = y - y0; bones[o + 14] = z - z0; bones[o + 15] = 1; };
  function fixed() {
    let t = 0, r = B.rope;
    for (const l of O.legs) for (const [s, y, g] of l.sup.slice(1, -1)) {
      const x = l.x + l.u * s, z = l.z + l.v * s, high = y - 1.1 - g, wide = max(1, min(3, high / 30));
      set(B.shaft + t, l.v * wide, 0, -l.u * wide, 0, high, 0, l.u * wide, 0, l.v * wide, x, g, z); R.put(B.head + t, x - x0, y - y0, z - z0, l.yaw); t++;
    }
    for (const q of B.spans) {
      const l = O.legs[q.leg]; for (let i = 0; i < q.n; i++) {
        const a = q.a + (q.b - q.a) * i / q.n, b = q.a + (q.b - q.a) * (i + 1) / q.n, ya = rope(l.sup, a), dy = rope(l.sup, b) - ya, d = b - a, f = hypot(d, dy);
        set(r++, l.v, 0, -l.u, -l.u * dy / f, d / f, -l.v * dy / f, l.u * d, dy, l.v * d, l.x + l.u * a, ya, l.z + l.v * a);
      }
    }
    O.at.forEach((e, i) => { const l = O.legs[min(i, O.legs.length - 1)]; if (e.end.own) R.put(B.station + i, e.x - x0, e.y - y0, e.z - z0, l.yaw + (i === O.at.length - 1 ? Math.PI : 0)); });
  }
  /** cabins at T seconds round the point (x, z); mine: the cabin the player rides, always drawn */
  function cabins(C, T, x, z, mine, nod) {
    near.length = 0;
    for (let i = 0; i < line.cabins; i++) { C.at(T, i, c); O.place(c, p); const e = near[near.length] = pool[i]; e.i = i; e.x = p.x; e.y = p.y; e.z = p.z; e.yaw = p.yaw; e.far = i === mine ? -1 : hypot(p.x - x, p.z - z); }
    if (line.cabins > SEEN) near.sort(nearer);
    let a = 0, g = 0; const all = min(near.length, SEEN);
    for (let j = 0; j < all; j++) {
      const e = near[j], glass = isGlass(line, e.i); if (glass ? g >= B.glasses : a >= B.plains) continue;
      R.put(glass ? B.glass + g++ : B.plain + a++, e.x - x0, e.y - y0, e.z - z0, e.yaw, e.i === mine ? nod : 0, .012 * sin(T * .7 + e.i * 2.1));
    }
    if (a < B.plains) R.hide(B.plain + a, B.plains - a); if (g < B.glasses) R.hide(B.glass + g, B.glasses - g);
  }
  const pool = Array.from({ length: line.cabins }, () => ({ i: 0, x: 0, y: 0, z: 0, yaw: 0, far: 0 })), nearer = (a, b) => a.far - b.far;
  return { fixed, cabins };
}
