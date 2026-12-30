// The streets round the fabric market (동대문종합시장): the row of loaded motorbikes and the door on Jong-ro, porters, parasols and hand trucks in Jong-ro 40-gil,
// cartons and red awnings on the Cheonggyecheon side. What it looks like: road view of June and July 2026. Which load stands where is an estimate.
import { builder, cell, P, shade } from './dongdaemun-art.js';
import { DOORS, rand } from './dongdaemun-rules.js';
import { truck } from './dongdaemun-toys.js';
import { awning, outdoor, cartons, bolt, sack, parasol, stool, bike, pick, CLOTHS, CARTON } from './dongdaemun-things.js';
const { PI, sin, cos, round, max } = Math;
export const TALK = ['짐 지나갑니다!', '원단은 안으로 들어가세요', '퀵 필요하세요?', '일요일은 쉬어요', '부자재는 1층이에요'];

export function build(K) {
  const B = builder(K.THREE), r = rand(266), solids = [], folk = [], spots = [], g = (x, z) => K.ground(x, z);
  const solid = (x0, z0, x1, z1, top) => solids.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top: g((x0 + x1) / 2, (z0 + z1) / 2) + top });
  const man = (id, x, z, yaw, o = {}) => folk.push({ id, x, y: g(x, z), z, yaw, trade: 'goods', sex: '남자', age: 46 + folk.length * 7 % 24, ...o });
  // ---- Jong-ro: the wall runs from (2559.5, -490.3) to (2623, -493.4), its shops look north
  const N = x => -490.3 - (x - 2559.5) * 3.1 / 63.5; B.part('both');
  for (let i = 0; i < 38; i++) { const x = 2562 + i * 1.56 + r() * .3; if (Math.abs(x - 2597) < 3.2 || x > 2622) continue; const z = -497.1 + r() * .3; B.at(x, g(x, z), z, PI + (r() - .5) * .35); bike(B, r, 0, 0); if (i % 9 === 4) man('rider' + i, x + .8, z + .2, PI, { age: 40 + i, work: [null, 'sit', null] }); }
  solid(2561.4, -498.1, 2593.6, -496.2, 1.1); solid(2600.4, -498.1, 2622.4, -496.2, 1.1);
  const shop = (x, w, i) => { B.at(x, g(x, N(x) - 1), N(x), PI + .049); B.part('both').box(0, 2.95, .1, w - .06, .62, .2, pick(r, ['#e9e7df', '#2f6fb0', '#f3f1ea', '#1f4f8f']), { sides: 'flrt' }); const t = ['단추 부자재', '커튼 이불', '레이스', '털실', '수예', '리본 끈', '원단'][i % 7]; B.word(t, 0, 3.02, .21, .46, w * .7, i % 2 ? '#1f4f8f' : '#b23a34'); B.part('open'); const n = max(1, round(w / 1.8)); for (let k = 0; k < n; k++) B.face(-w / 2 + w * (k + .5) / n, .1, .05, w / n - .04, 2.5, '#cfcac0', cell([P.ribbon, P.cloth, P.tray, P.wool][(i + k) % 4])); B.box(-w * .2, 0, .5, w * .5, .7, .6, '#efece2', { top: cell(P.tray, 0, 0, 1, .4) }); for (let k = 0; k < 3; k++) bolt(B, w * .22 + k * .22, .62, 1.3 + r() * .3, .3, pick(r, CLOTHS)); B.part('shut'); B.face(0, 0, .06, w - .06, 2.9, '#6f93b3', cell(P.shutter)); const a = B.to(-w * .2, 0, .24); if (i % 2) folk.push({ id: 'front' + i, x: a[0], y: g(a[0], a[2]), z: a[2], yaw: PI + .049, trade: 'cloth' }); const c = [B.to(-w * .46, 0, 0), B.to(w * .46, 0, 0), B.to(w * .46, 0, .82), B.to(-w * .46, 0, .82)]; solids.push({ pts: c.map(p => [p[0], p[2]]), top: c[0][1] + .8 }); };
  for (let i = 0; i < 6; i++) { shop(2563.6 + i * 4.9, 4.7, i); if (i < 4) shop(2604.4 + i * 4.7, 4.5, i + 6); }
  // ---- the doors into the hall, with the name of the market
  for (const d of DOORS) {
    const z0 = d.yaw ? N(d.x) : -379.2 - (d.x - 2570.8) * 9 / 133.5; B.at(d.x, g(d.x, z0 + (d.yaw ? -1 : 1)), z0, d.yaw ? PI + .049 : .068).part('both');
    B.face(0, 0, .04, 5.2, 2.9, '#241f1a').face(0, .02, .06, 4.9, 2.7, '#8f877a', cell(P.cloth, 0, .1, 1, .6), true); for (const x of [-2.6, -1.25, 0, 1.25, 2.6]) B.box(x, 0, .12, x % 2.6 ? .06 : .1, 2.9, .12, '#c9ccce', { sides: 'flr' }); B.box(0, 2.72, .12, 5.2, .2, .14, '#c9ccce', { sides: 'fu' }); for (const s of [-1, 1]) B.box(s * 2.95, 0, .2, .6, 3.3, .36, '#d9d6cd');
    B.box(0, 3.3, .3, 9.6, 1.1, .5, '#1f5f9f', { sides: 'flrtu' }).word('동대문종합시장', 0, 3.48, .57, .76, 8.8, '#ffffff'); B.box(0, 0, .9, 4.6, .04, 1.4, '#6f6a62', { sides: 'flrt' });
    const a = B.to(0, 0, 1.7); spots.push({ kind: 'door', name: d.name, x: a[0], z: a[2] });
  }
  // ---- Jong-ro 40-gil: the porters' corner on the small square, trucks along the wall, sacks and motorbikes by the kerb
  for (const [x, z, c] of [[2544.2, -434.6, ['#d8344a', '#f2c22e', '#2f86d0', '#35a861']], [2549.2, -434.9, ['#f3f1ea', '#e86a8a', '#35a861', '#f3f1ea']], [2553.8, -434.4, ['#f3f1ea', '#e9e7df']]]) { B.at(x, g(x, z), z, 0); parasol(B, 0, 0, c, 2.35, 1.35); stool(B, .8, .5); stool(B, -.7, .6, '#c9503a'); solid(x - .2, z - .2, x + .2, z + .2, 2); man('porter' + x, x + .8, z + .5, -.5, { seat: .38, age: 58 }); man('porterb' + x, x - 1.1, z - .6, 1.2, { work: [null, 'call'] }); }
  for (let i = 0; i < 7; i++) { const x = 2548.4 + i * .54, z = -437.1; B.at(x, g(x, z), z, .1); truck(B, 0, 0, i % 3 ? '#2f7f74' : '#2f6fb0'); } solid(2548.1, -437.7, 2552, -436.6, 1.1);
  { const x = 2554.4, z = -437.2; B.at(x, g(x, z), z, 0); for (let i = 0; i < 4; i++) i % 3 === 1 ? bolt(B, -.8 + i * .5, .1, 1.5, .25, pick(r, CLOTHS), .13) : sack(B, -.8 + i * .5, .1 + (i % 2) * .2, .3, .85 + r() * .4); solid(x - 1.1, z - .5, x + 1.1, z + .5, 1.1); }
  for (let i = 0; i < 15; i++) { const z = i < 11 ? -441.4 - i * 1.05 : -463 - i * 1.05, x = 2541; B.at(x, g(x, z), z, -PI / 2 + (r() - .5) * .2); bike(B, r, 0, 0); } solid(2540, -452.6, 2542.2, -440.8, 1.1); solid(2540, -478.4, 2542.2, -473.8, 1.1); man('rider-west', 2542.8, -453.4, -PI / 2, { work: [null, 'sit', null] });
  for (let i = 0; i < 4; i++) { const z = -441 - i * 5.1, x = 2546.75 + (z + 441) * .045; B.at(x, g(x - 1, z), z, -PI / 2 - .045).part('both'); awning(B, 0, 5, 3.1, 1.3, '#4a4d50', '#f1efe8'); B.box(0, 3.2, .3, 4.98, 1, .56, ['#f3f1ea', '#8f4f7f', '#2c4a6f', '#f3f1ea'][i]); B.word(['원단', '단추 부자재', '린넨', '레이스'][i], 0, 3.4, .59, .62, 4, i % 3 ? '#e8d9a0' : '#7a2a1f').part('open'); for (let k = 0; k < 3; k++) B.face(-1.66 + k * 1.66, .02, .34, 1.66, 2.6, '#cfcac0', cell([P.swatch, P.cloth, P.ribbon][(i + k) % 3])); B.box(-1, 0, .72, 2, .72, .6, '#efece2', { top: cell(P.tray, 0, 0, 1, .4) }); for (let k = 0; k < 4; k++) bolt(B, .7 + k * .26, .95, 1.3 + r() * .35, .3, pick(r, CLOTHS)); const m = B.to(.3, 0, .66); folk.push({ id: 'west' + i, x: m[0], y: m[1], z: m[2], yaw: -PI / 2, trade: 'cloth' }); B.part('shut').face(0, 0, .36, 4.98, 3, '#8f9a9c', cell(P.shutter)).part('both'); solid(x - 1.08, z - 2.1, x, z + 1.9, .8); }
  // ---- the lane between A and the other blocks: bolts, red awnings, trucks
  for (let i = 0; i < 6; i++) { const z = -481 + i * 6.2, x = 2631.2; B.at(x, g(2629, z), z, -PI / 2); awning(B, 0, 4.8, 3, 1.1, '#9f2f34'); for (let k = 0; k < 5; k++) bolt(B, -1.4 + k * .3, .34, 1.4 + r() * .3, .26, pick(r, CLOTHS)); if (i % 2) cartons(B, r, 1.2, .4, 3); if (i % 3 === 1) man('lane' + i, 2629.9, z + 1.6, -PI / 2, { trade: 'cloth', work: ['shelve', null] }); solid(2630.4, z - 1.6, 2631.3, z + 1.7, 1.2); }
  // ---- Cheonggyecheon side: the wall from (2704.3, -388.2) to (2570.8, -379.2), shutters under dark red awnings, cartons and trucks on the pavement
  const S = x => -379.2 - (x - 2570.8) * 9 / 133.5; for (let i = 0; i < 22; i++) { const x = 2575 + i * 5.9; if (Math.abs(x - 2664) < 5.4) continue; B.at(x, g(x, S(x) + 1.4), S(x), .068).part('both'); const st = i % 5 === 3; if (i % 6 !== 5) awning(B, 0, 5.6, 3.15, 1.5, st ? '#7d8285' : '#7a2430', st ? '#f1efe8' : null); B.box(0, 3.32, .1, 5.3, .72, .16, pick(r, ['#f3f1ea', '#e2ded2', '#d9d6cd'])); B.word(['커튼 이불', '수예', '원단', '털실', '레이스', '단추 부자재'][i % 6], 0, 3.43, .2, .5, 4.4, i % 2 ? '#b23a34' : '#4a4d50');
    if (i % 3) { B.part('open'); for (let k = 0; k < 3; k++) B.face(-1.75 + k * 1.75, .05, .05, 1.72, 2.6, '#cfcac0', cell([P.cloth, P.wool, P.swatch, P.ribbon][(i + k) % 4])); if (i % 3 === 1) { B.box(-.4, 0, .75, 2.6, .62, .7, '#5a5248', { top: cell(P.cloth, 0, 0, 1, .3) }); for (let k = 0; k < 5; k++) { const h = pick(r, CLOTHS); B.box(-1.4 + k * .5, .62, .75, .44, .12 + r() * .24, .56, h); } const m = B.to(1.4, 0, .6); folk.push({ id: 'south' + i, x: m[0], y: m[1], z: m[2], yaw: .068, trade: 'cloth' }); } B.part('shut'); }
    for (let k = 0; k < 2; k++) B.face(-1.35 + k * 2.7, 0, .06, 2.6, 2.75, '#c9ccc9', cell(P.shutter)); B.part('both'); if (i % 3 === 1) { const c = [[-1.8, .3], [1, .3], [1, 1.2], [-1.8, 1.2]].map(([a, b]) => { const p = B.to(a, 0, b); return [p[0], p[2]]; }); solids.push({ pts: c, top: B.to(0, 0, 0)[1] + .8 }); }
    if (i % 4 === 2) { const x1 = x + 1, z1 = S(x) + 4.6; B.at(x1, g(x1, z1), z1, .1); for (let k = 0; k < 5; k++) cartons(B, r, -1.1 + k * .52, (k % 2) * .4, 1 + (k * 7 + i) % 4); solid(x1 - 1.5, z1 - .4, x1 + 1.4, z1 + .7, 1); }
    if (i % 4 === 0) { const x1 = x - .6, z1 = S(x) + 4.4; B.at(x1, g(x1, z1), z1, .3); for (let k = 0; k < 3; k++) truck(B, k * .5, 0, k % 2 ? '#2f6fb0' : '#3a3d41'); if (i % 8 === 0) man('south-porter' + i, x1 + 1.7, z1 + .3, .4, { work: [null, 'sit', null, 'call'] }); }
  }
  return { B, solids, folk, spots, name: 'dongdaemun-cloth-street' };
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
