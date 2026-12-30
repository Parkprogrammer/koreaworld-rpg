// The streets round the fabric market (동대문종합시장): the row of loaded motorbikes and the door on Jong-ro, porters, parasols and hand trucks in Jong-ro 40-gil,
// cartons and red awnings on the Cheonggyecheon side. What it looks like: road view of June and July 2026. Which load stands where is an estimate.
import { builder, shade } from './dongdaemun-art.js';
import { DOORS, rand } from './dongdaemun-rules.js';
import { truck } from './dongdaemun-toys.js';
import { awning, outdoor, cartons, bolt, sack, parasol, seats, stool, bike, pick, CLOTHS, CARTON } from './dongdaemun-things.js';
const { PI, sin, cos, round, max, min } = Math;
/** the open front of a shop between x - w/2 and x + w/2: goods to the ceiling, a table with trays or folded cloth, bolts that lean on it */
function front(B, r, x, w, h, kinds, z = .06) {
  B.face(x, 0, z, w, h, '#171513'); const n = max(1, round(w / 1.7)), e = w / n; for (let k = 0; k < n; k++) { const t = kinds[k % kinds.length], hang = t === 'swatch' || t === 'drapes'; B.wall(t, x - w / 2 + e * (k + .5), hang ? .62 : .08, z + .02, e - .05, min(h - .1 - (hang ? .54 : 0), 2.5), r(), '#d2cdc4'); if (hang) B.wall('bolts', x - w / 2 + e * (k + .5), .04, z + .03, e - .05, .56, r()); }
  for (const s of [-1, 1]) B.box(x + s * w / 2, 0, z + .04, .08, h, .1, '#9ba0a3', { sides: 'flr' }); B.box(x, h - .06, z + .04, w, .08, .1, '#9ba0a3', { sides: 'fu' });
  for (let k = -1; k < 2; k += 2) B.box(x + k * w * .22, h - .12, z + .3, .9, .04, .1, '#fffdf4', { sides: 'flrbu', glow: true });
}
function table(B, r, x, w, z0, z1, h, beads) {
  B.box(x, 0, (z0 + z1) / 2, w, h, z1 - z0, '#e9e5da', { sides: 'lr' }).wall('cartons', x, 0, z1, w, h - .08, r(), '#cfc6b8').box(x, h - .08, (z0 + z1) / 2, w + .04, .08, z1 - z0 + .04, '#d9d3c4'); if (beads) B.heap('beads', x, w, z0, h + .12, z1, h + .01, r());
  else for (let k = 0, n = max(1, round(w / .55)); k < n; k++) { let y = h; const m = 3 + Math.floor(r() * 5), c = pick(r, CLOTHS); for (let e = 0; e < m; e++) { const t = .045 + r() * .03; B.box(x - w / 2 + w * (k + .5) / n + (r() - .5) * .03, y, (z0 + z1) / 2, w / n - .05, t - .006, z1 - z0 - .06, shade(r() < .5 ? c : pick(r, CLOTHS), .9 + r() * .2)); y += t; } }
}
const BOARDS = { trim: ['cloth-5', 'cloth-6', 'cloth-7', 'cloth-8', 'cloth-10'], cloth: ['cloth-0', 'cloth-1', 'cloth-2', 'cloth-3'], more: ['cloth-4', 'cloth-9'] };
export const TALK = ['짐 지나갑니다!', '원단은 안으로 들어가세요', '퀵 필요하세요?', '일요일은 쉬어요', '부자재는 1층이에요'];

export function build(K) {
  const B = builder(K.THREE, 'cloth'), r = rand(266), solids = [], folk = [], spots = [], g = (x, z) => K.ground(x, z);
  const solid = (x0, z0, x1, z1, top) => solids.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top: g((x0 + x1) / 2, (z0 + z1) / 2) + top });
  const man = (id, x, z, yaw, o = {}) => folk.push({ id, x, y: g(x, z), z, yaw, trade: 'goods', sex: '남자', age: 46 + folk.length * 7 % 24, ...o });
  // ---- Jong-ro: the wall runs from (2559.5, -490.3) to (2623, -493.4), its shops look north
  const N = x => -490.3 - (x - 2559.5) * 3.1 / 63.5; B.part('both');
  for (let i = 0; i < 38; i++) { const x = 2562 + i * 1.56 + r() * .3; if (Math.abs(x - 2597) < 3.2 || x > 2622) continue; const z = -497.1 + r() * .3; B.at(x, g(x, z), z, PI + (r() - .5) * .35); bike(B, r, 0, 0); if (i % 9 === 4) man('rider' + i, x + .8, z + .2, PI, { age: 40 + i, work: [null, 'sit', null] }); }
  solid(2561.4, -498.1, 2593.6, -496.2, 1.1); solid(2600.4, -498.1, 2622.4, -496.2, 1.1);
  const ROW = ['cloth-5', 'cloth-0', 'cloth-7', 'cloth-4', 'cloth-2', 'cloth-8', 'cloth-3', 'cloth-10', 'cloth-1', 'cloth-9'], WALL = { 5: ['tubes', 'ribbon'], 0: ['bolts', 'swatch'], 7: ['ribbon', 'tubes'], 4: ['yarn', 'yarn'], 2: ['bolts', 'rolls'], 8: ['tubes', 'ribbon'], 3: ['drapes', 'beds'], 10: ['charms', 'tubes'], 1: ['swatch', 'bolts'], 9: ['cartons', 'ribbon'] };
  const shop = (x, w, i) => {
    B.at(x, g(x, N(x) - 1), N(x), PI + .049); const name = ROW[i % 10], t = +name.slice(6); B.part('both').box(0, 2.86, .18, w - .04, 1.12, .36, B.tint(name)).board(name, 0, 2.94, .36, min(w - .3, 3.85), { deep: .07 }).box(0, 3.98, .2, w - .04, .05, .42, '#8d9294', { sides: 'flrtb' });
    B.part('open'); front(B, r, 0, w - .12, 2.86, WALL[t]); table(B, r, -w * .2, w * .5, .3, .95, .7, [5, 7, 8, 10].includes(t)); for (let k = 0; k < 3; k++) bolt(B, w * .2 + k * .22, .62, 1.3 + r() * .35, .3, pick(r, CLOTHS));
    B.part('shut'); for (const s of [-1, 1]) B.face(s * w / 4, 0, .06, w / 2 - .05, 2.86, '#a9c0d2', B.pic('shutter'));
    const a = B.to(-w * .2, 0, .24); if (i % 2) folk.push({ id: 'front' + i, x: a[0], y: g(a[0], a[2]), z: a[2], yaw: PI + .049, trade: 'cloth' }); const c = [B.to(-w * .46, 0, 0), B.to(w * .46, 0, 0), B.to(w * .46, 0, .95), B.to(-w * .46, 0, .95)]; solids.push({ pts: c.map(p => [p[0], p[2]]), top: c[0][1] + .8 });
  };
  for (let i = 0; i < 6; i++) { shop(2563.6 + i * 4.9, 4.7, i); if (i < 4) shop(2604.4 + i * 4.7, 4.5, i + 6); }
  // ---- the doors into the hall, with the name of the market
  for (const d of DOORS) {
    const z0 = d.yaw ? N(d.x) : -379.2 - (d.x - 2570.8) * 9 / 133.5; B.at(d.x, g(d.x, z0 + (d.yaw ? -1 : 1)), z0, d.yaw ? PI + .049 : .068).part('both');
    B.face(0, 0, .04, 5.2, 2.9, '#241f1a').wall('bolts', 0, .3, .05, 4.9, 1.7, .2, '#8f877a', true).box(0, 2.35, .07, 4.8, .06, .06, '#fff6e0', { sides: 'fu', glow: true }); for (const x of [-2.6, -1.25, 0, 1.25, 2.6]) B.box(x, 0, .12, x % 2.6 ? .06 : .1, 2.9, .12, '#c9ccce', { sides: 'flr' }); B.box(0, 2.72, .12, 5.2, .2, .14, '#c9ccce', { sides: 'fu' }); for (const s of [-1, 1]) B.box(s * 2.95, 0, .2, .6, 3.3, .36, '#d9d6cd');
    B.box(0, 3.3, .3, 9.6, 1.3, .5, B.tint('cloth-11'), { sides: 'flrtu' }).board('cloth-11', 0, 3.33, .55, 4.96, { deep: .05 }); B.box(0, 0, .9, 4.6, .04, 1.4, '#6f6a62', { sides: 'flrt' });
    const a = B.to(0, 0, 1.7); spots.push({ kind: 'door', name: d.name, x: a[0], z: a[2] });
  }
  // ---- Jong-ro 40-gil: the porters' corner on the small square, trucks along the wall, sacks and motorbikes by the kerb
  for (const [x, z, c] of [[2544.2, -434.6, ['#d8344a', '#f2c22e', '#2f86d0', '#35a861']], [2549.2, -434.9, ['#f3f1ea', '#e86a8a', '#35a861', '#f3f1ea']], [2553.8, -434.4, ['#f3f1ea', '#e9e7df']]]) { B.at(x, g(x, z), z, 0); parasol(B, 0, 0, c, 2.35, 1.35); stool(B, .8, .5); stool(B, -.7, .6, '#c9503a'); solid(x - .2, z - .2, x + .2, z + .2, 2); man('porter' + x, x + .8, z + .5, -.5, { seat: .38, age: 58 }); man('porterb' + x, x - 1.1, z - .6, 1.2, { work: [null, 'call'] }); }
  for (let i = 0; i < 7; i++) { const x = 2548.4 + i * .54, z = -437.1; B.at(x, g(x, z), z, .1); truck(B, 0, 0, i % 3 ? '#2f7f74' : '#2f6fb0'); } solid(2548.1, -437.7, 2552, -436.6, 1.1);
  { const x = 2554.4, z = -437.2; B.at(x, g(x, z), z, 0); for (let i = 0; i < 4; i++) i % 3 === 1 ? bolt(B, -.8 + i * .5, .1, 1.5, .25, pick(r, CLOTHS), .13) : sack(B, -.8 + i * .5, .1 + (i % 2) * .2, .3, .85 + r() * .4); solid(x - 1.1, z - .5, x + 1.1, z + .5, 1.1); }
  for (let i = 0; i < 15; i++) { const z = i < 11 ? -441.4 - i * 1.05 : -463 - i * 1.05, x = 2541; B.at(x, g(x, z), z, -PI / 2 + (r() - .5) * .2); bike(B, r, 0, 0); } solid(2540, -452.6, 2542.2, -440.8, 1.1); solid(2540, -478.4, 2542.2, -473.8, 1.1); man('rider-west', 2542.8, -453.4, -PI / 2, { work: [null, 'sit', null] });
  for (let i = 0; i < 4; i++) { const z = -441 - i * 5.1, x = 2546.75 + (z + 441) * .045; B.at(x, g(x - 1, z), z, -PI / 2 - .045).part('both'); const name = ['cloth-6', 'cloth-5', 'cloth-1', 'cloth-10'][i]; awning(B, 0, 5, 3.05, 1.3, ['awn3', '#7f8a92', '#b9a98a', 'awn3'][i]); const out = i === 3 ? .74 : .44; B.box(i === 3 ? -.55 : 0, 3.05, out / 2, i === 3 ? 6.1 : 4.98, 1.25, out, B.tint(name)).board(name, 0, 3.2, out, 3.8, { deep: .08 }).part('open'); front(B, r, 0, 4.9, 2.95, [['ribbon', 'tubes'], ['tubes', 'charms'], ['swatch', 'bolts'], ['charms', 'strings']][i], .3); table(B, r, -1, 2, .5, 1.05, .74, i !== 2); if (i !== 2) B.wall('strings', -1, .02, 1.075, 1.9, .7, r()); for (let k = 0; k < 4; k++) bolt(B, .7 + k * .26, .95, 1.3 + r() * .35, .3, pick(r, CLOTHS)); const m = B.to(.3, 0, .66); folk.push({ id: 'west' + i, x: m[0], y: m[1], z: m[2], yaw: -PI / 2, trade: 'cloth' }); B.part('shut'); for (const e of [-1, 1]) B.face(e * 1.24, 0, .36, 2.44, 3, '#cfd4d5', B.pic('shutter')); B.part('both'); solid(x - 1.08, z - 2.1, x, z + 1.9, .8); }
  // ---- the lane between A and the other blocks: bolts, red awnings, trucks
  for (let i = 0; i < 6; i++) { const z = -481 + i * 6.2, x = 2631.2; B.at(x, g(2629, z), z, -PI / 2); awning(B, 0, 4.8, 3, 1.1, '#9f2f34', .32); for (let k = 0; k < 5; k++) bolt(B, -1.4 + k * .3, .34, 1.4 + r() * .3, .26, pick(r, CLOTHS)); if (i % 2) cartons(B, r, 1.2, .4, 3); if (i % 3 === 1) man('lane' + i, 2629.9, z + 1.6, -PI / 2, { trade: 'cloth', work: ['shelve', null] }); solid(2630.4, z - 1.6, 2631.3, z + 1.7, 1.2); }
  // ---- Cheonggyecheon side: the wall from (2704.3, -388.2) to (2570.8, -379.2), shutters under dark red awnings, cartons and trucks on the pavement
  const S = x => -379.2 - (x - 2570.8) * 9 / 133.5; for (let i = 0; i < 22; i++) { const x = 2575 + i * 5.9; if (Math.abs(x - 2664) < 5.4) continue; B.at(x, g(x, S(x) + 1.4), S(x), .068).part('both'); const st = i % 5 === 3; if (i % 6 !== 5) awning(B, 0, 5.6, 3.02, 1.5, st ? 'awn3' : '#7a2430', .32); const name = ['cloth-3', 'cloth-0', 'cloth-1', 'cloth-4', 'cloth-9', 'cloth-2', 'cloth-8'][i % 7]; B.box(0, 3.04, .18, 5.92, 1.06, .36, B.tint(name)).board(name, 0, 3.12, .36, 3.6, { deep: .06 }).box(0, 4.1, .2, 5.92, .05, .42, '#8d9294', { sides: 'flrtb' });
    if (i % 3) { B.part('open'); front(B, r, 0, 5.2, 2.9, [['drapes', 'beds'], ['bolts', 'swatch'], ['swatch', 'bolts'], ['yarn', 'yarn'], ['cartons', 'ribbon'], ['rolls', 'bolts'], ['tubes', 'ribbon']][i % 7]); if (i % 3 === 1) { table(B, r, -.4, 2.6, .4, 1.1, .62, false); const m = B.to(1.4, 0, .6); folk.push({ id: 'south' + i, x: m[0], y: m[1], z: m[2], yaw: .068, trade: 'cloth' }); } B.part('shut'); }
    for (let k = 0; k < 2; k++) B.face(-1.35 + k * 2.7, 0, .06, 2.62, 2.9, k && i % 2 ? '#f0efea' : '#dfe2e2', B.pic('shutter')); B.part('both'); if (i % 3 === 1) { const c = [[-1.8, .3], [1, .3], [1, 1.2], [-1.8, 1.2]].map(([a, b]) => { const p = B.to(a, 0, b); return [p[0], p[2]]; }); solids.push({ pts: c, top: B.to(0, 0, 0)[1] + .8 }); }
    if (i % 4 === 2) { const x1 = x + 1, z1 = S(x) + 4.6; B.at(x1, g(x1, z1), z1, .1); for (let k = 0; k < 5; k++) cartons(B, r, -1.1 + k * .52, (k % 2) * .4, 1 + (k * 7 + i) % 4); solid(x1 - 1.5, z1 - .4, x1 + 1.4, z1 + .7, 1); }
    if (i % 4 === 0) { const x1 = x - .6, z1 = S(x) + 4.4; B.at(x1, g(x1, z1), z1, .3); for (let k = 0; k < 3; k++) truck(B, k * .5, 0, k % 2 ? '#2f6fb0' : '#3a3d41'); if (i % 8 === 0) man('south-porter' + i, x1 + 1.7, z1 + .3, .4, { work: [null, 'sit', null, 'call'] }); }
  }
  seats(B, folk); return { B, solids, folk, spots, name: 'dongdaemun-cloth-street' };
}

/** going in through one of the doors */
export function play(K, Z) {
  let going = false;
  return {
    near(x, z, out, on) {
      for (const s of Z.spots) { const d = Math.hypot(s.x - x, s.z - z); if (d > 2.8) continue;
        if (on) out.push({ kind: 'visit', s: 'dongdaemun-door', x: s.x, z: s.z, d, r: 2.8, low: -1, icon: '🧵', label: K.L('동대문종합시장 들어가기'), run: enter });
        else out.push({ kind: 'visit', s: 'dongdaemun-door', x: s.x, z: s.z, d, r: 2.8, low: 0, icon: '🌙', label: K.L('동대문종합시장: 8시부터 18시까지, 일요일은 쉬어요'), run: () => K.say('문이 잠겨 있어요. 월요일부터 토요일, 8시에 다시 오세요') }); }
    },
    dispose() { Z.hall?.exit?.(true, true); },
  };
  async function enter() { if (going) return; going = true; try { const m = await import('./dongdaemun-hall.js'); if (!K.signal.aborted) await m.enter(K); } finally { going = false; } }
}
