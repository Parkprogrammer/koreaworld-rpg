// Hulls under construction and fitting out: ship [type, length, breadth, depth of the hull, stage, sunk]. Types: 0 LNG carrier (membrane), 1 container ship, 2 tanker, 3 bulk carrier.
//   Stages: 0 bottom blocks, 1 half erected (stern to midships, the top steps down to the open end), 2 hull closed in primer, 3 painted with its deckhouse, 4 afloat at the quay.
//   sunk: metres of the hull that lie in the dock or in the water, out of sight (bottom blocks alone are laid on the floor that is drawn, or they would not be seen). Bow towards +z. Sizes are those of the usual class; forms and colours are ESTIMATED.
import { C, beam, dome, drum, lights } from './kit.js';
const { max, min, sin, abs, PI } = Math;
// share of the full breadth at station t (0 stern, 1 bow), at the keel and at the deck
const plan = t => { const run = min(1, .55 + t * 3.2), entry = t > .78 ? (1 - t) / .22 : 1; return [max(.02, min(run - .3 * (t < .18 ? 1 - t / .18 : 0), Math.sqrt(max(0, entry)) * entry)), max(.05, min(run + .3, 1) * Math.sqrt(max(.004, t > .84 ? (1 - t) / .16 : 1)))]; };
export function ship(S, [type, L, B, D, stage, sunk], lod) {
  const n = lod > 1 ? 16 : lod ? 10 : 6, base = stage ? -sunk : .3, side = stage < 3 ? C.primer : [C.blue, C.steel, C.black, C.rust][type], end = stage === 0 ? .92 : stage === 1 ? .55 : 1, full = stage < 1 ? 3.2 : D;
  const at = t => (t - (stage === 1 ? end / 2 : .5)) * L; // a half ship is centred on what there is of it
  const ht = t => stage === 1 ? D * max((sunk + 3) / D, min(1, 1.5 - t / end * 1.05)) : full, water = stage === 4 ? .4 : stage === 3 ? D * .52 - sunk : -1e3;
  const row = t => { const [k, d] = plan(t), z = at(t), h = ht(t), y = base + h, wall = k + (d - k) * min(1, h / D), a = [k * B / 2 * .86, base, z], b = [(k + (wall - k) * .4) * B / 2, base + min(h, D * .16), z], m = [(k + (wall - k) * .7) * B / 2, max(base + min(h, D * .16), min(y, water)), z], c = [wall * B / 2, y, z]; return [a, b, m, c]; };
  let last = null; for (let i = 0; i <= n; i++) {
    const t = end * i / n, R = row(i === n ? min(t, .997) : t); if (last) for (const s of [1, -1]) {
      const q = (p, o) => [p[0] * s, p[1], p[2]], f = (a, b, d, e, col) => s > 0 ? S.quad(q(a), q(b), q(d), q(e), col) : S.quad(q(b), q(a), q(e), q(d), col);
      if (R[1][1] > -1) f(R[0], last[0], last[1], R[1], stage > 2 ? C.keel : side); if (R[2][1] - R[1][1] > .1) f(R[1], last[1], last[2], R[2], stage > 2 ? C.keel : side); f(R[2], last[2], last[3], R[3], side);
      if (s > 0) S.quad([-last[3][0], last[3][1], last[3][2]], [-R[3][0], R[3][1], R[3][2]], R[3], last[3], stage > 2 ? C.brown : C.primer);
    } last = R;
  }
  const cap = (R, fwd) => { for (let i = 0; i < 3; i++) { const a = R[i], b = R[i + 1], m = p => [-p[0], p[1], p[2]]; fwd ? S.quad(m(a), a, b, m(b), C.primer) : S.quad(a, m(a), m(b), b, side); } }; cap(row(0), false); if (end < 1) cap(last, true);
  const deck = base + D;
  if (lod && stage === 1) for (let i = 1; i < 6; i++) S.box(0, base + ht(end * i / 6) - .5, at(end * i / 6), B * .9, 2.6, .5, C.primer); // bulkheads that stand out of the open blocks
  if (lod > 1 && stage < 3) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = at(.12 + end * .72 * i / 9), h = max(0, base + ht(.12 + end * .72 * i / 9)); for (let y = 2.2; y < h; y += 4.4) S.box(s * (B / 2 + 1), y, z, 1.4, .16, L * .055, C.steel, { bottom: true }); S.box(s * (B / 2 + 1.7), 0, z, .14, h + 1, .14, C.steel); }
  if (stage < 2) return S;
  if (type === 0) { S.slab([[-B * .33, at(.2)], [B * .33, at(.2)], [B * .33, at(.84)], [-B * .33, at(.84)]], deck, deck + 6.5, stage > 2 ? C.rust : C.primer); if (lod) for (let i = 0; i < 4; i++) { const z = at(.28 + i * .155); drum(S, 0, z, 2.6, 2.6, deck + 6.5, deck + 10, 8, C.white); if (lod > 1) lattice4(S, 4.5, z, deck + 6.5); } if (stage > 2) S.box(0, deck + 7.6, at(.52), 1.6, 1, L * .6, C.pipe); }
  if (type === 1) for (let i = 0; i < (lod ? 12 : 5); i++) { const m = lod ? 12 : 5, t = .24 + .62 * i / m; if (abs(t - .66) > .03) S.box(0, deck, at(t), B * .92, stage > 2 ? 9 : 2, lod ? 1.6 : 4, stage > 2 ? C.steel : C.primer); }
  if (type === 2 && lod) { S.box(0, deck + 1, at(.55), 4, 1.2, L * .6, C.pipe); for (const s of [-1, 1]) S.box(s * B * .2, deck, at(.53), B * .5, 2.2, 2, C.rust); }
  if (type === 3) for (let i = 0; i < 7; i++) S.box(0, deck, at(.27 + i * .092), B * .55, 2.4, L * .066, stage > 2 ? C.green : C.primer);
  if (stage < 3) return S;
  // deckhouse and funnel; a large container ship has its bridge forward
  const house = (t, w, l, h) => { S.box(0, deck, at(t), w, h, l, C.white); if (lod) { S.mark(0, stage === 4 ? .55 : .25); for (let y = 3; y < h - 2; y += lod > 1 ? 3 : 6) for (const s of [-1, 1]) S.box(0, deck + y, at(t) + s * (l / 2 + .02), w * .86, 1, .1, C.black, { bottom: true }); S.mark(); } S.box(0, deck + h - 3, at(t) + l * .1, B * 1.02, 2.8, 5, C.white, { bottom: true }); };
  const back = .14; if (type === 1 && L > 300) { house(.66, B * .8, 13, 36); S.box(0, deck, at(back), 16, 26, 14, C.white); } else house(back, B * .74, 16, type === 1 ? 32 : 26);
  drum(S, 0, at(back - .055), 4.4, 3.6, deck, deck + (type === 0 ? 30 : 32), lod ? 8 : 4, C.orange); if (lod) beam(S, [0, deck, at(.95)], [0, deck + 13, at(.95)], .5, C.pale);
  if (lod > 1) { for (const s of [-1, 1]) S.bar([s * B * .42, deck + 5, at(back) - 4], [s * B * .42, deck + 8, at(back) + 5], 1.5, 1.5, 6, C.orange, 2); lights(S, Array.from({ length: 10 }, (_, i) => [i % 2 ? B * .45 : -B * .45, deck + 3, at(.2 + i * .07)]), .6); }
  return S;
}
function lattice4(S, r, z, y) { for (let i = 0; i < 4; i++) { const a = i * PI / 2; S.bar([sin(a) * r, y, z + Math.cos(a) * r], [sin(a) * r, y + 3.5, z + Math.cos(a) * r], .5, .5, 6, C.pipe, 1); } dome(S, 0, y + 3.5, z, 2.6, .8, 8, 2, C.white); }
