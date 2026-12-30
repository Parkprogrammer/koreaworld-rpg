// The older west part of Yeongdeungpo market keeps the shared shops (./kit/row.js), but its signs are the real ones: where a name is known (WEST in
//   yeongdeungpo-signs.js) the market builds that front itself in the gap it leaves in the row; the other shops get plain sheet metal without a word.
import { ROWS } from './rows.js';
import { lanesOf } from './keepers.js';
import { cut, TRADES } from './kit/row.js';
import { WEST } from './yeongdeungpo-signs.js';
import { hash } from './yeongdeungpo-plan.js';
export const WEST_ROWS = ['yeongdeungpo-w', 'yeongdeungpo-g1', 'yeongdeungpo-g2'], WEST_BAND = [2.62, 3.34];
const bare = { boards: [''], }, SHEET = [['#a9aba6', .9], ['#b8b2a2', .9], ['#8f979b', .9]].map(([bg]) => ({ kind: 'flex', bg, ink: '#4a4a48', strip: '', face: 9, w: .97, full: 1, sub: false }));
const plain = Object.fromEntries(WEST_ROWS.map(id => { const r = ROWS[id]; return [id, { ...r, gaps: {}, shut: .32, goods: Object.fromEntries(['veg', 'fruit', 'fish', 'dried'].map(t => [t, { ...TRADES[t], ...bare }])), fascia: { ...r.fascia, looks: SHEET } }]; }));
/** the fronts this market builds itself, in the words of bays() */
export const WEST_BAYS = (() => {
  const shops = Object.fromEntries(lanesOf('yeongdeungpo', WEST_ROWS).map(l => [l.id, cut({ ...l, gaps: {} })])), used = new Set();
  return WEST.map(([row, side, at, trade, from, sign], i) => {
    const s = shops[row].filter(q => q.side === side && !used.has(q)).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]; used.add(s); (plain[row].gaps[side] ||= []).push([s.at - s.w / 2, s.at + s.w / 2]);
    return { id: 'west' + i, k: 'w', row, side, s0: s.at - s.w / 2, s1: s.at + s.w / 2, f: s.front, deep: s.depth, x: s.x, z: s.z, yaw: s.yaw, w: s.w - .06, trade, name: sign.name, from, sign, seed: hash(i * 5.3 + 2), ends: [-1, 1] };
  });
})();
/** hands the plain rows to the shared shops */
export const plainRows = () => Object.assign(ROWS, plain);
