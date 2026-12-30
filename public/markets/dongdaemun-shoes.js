// The wholesale shoe arcade (동대문 신발도매상가) on Cheonggyecheon-ro: four blocks A to D, 400 m of shop fronts under striped awnings, white shoe boxes on the pavement.
//   Road view of June 2026: letters on the wall of block B, dark slats with letters on C and D, air conditioners in a row, awning colours by block. Which front sells what is an estimate.
import { builder, cell, P, shade } from './dongdaemun-art.js';
import { SHOES, SHOE, rand } from './dongdaemun-rules.js';
import { truck } from './dongdaemun-toys.js';
import { awning, outdoor, cartons, pick } from './dongdaemun-things.js';
const { atan2, hypot, round, sin, cos } = Math;
export const TALK = ['신발 보고 가세요, 싸게 드려요!', '한 켤레도 팔아요', '사이즈 말씀하세요', '새벽에 들어온 거예요', '겨울 부츠 있어요!'];
const AWN = { A: [['#2458a8', null], ['#9f2f34', null], ['#2f7f74', '#f1efe8']], B: [['#2f6f5a', '#f1efe8'], ['#2f6f5a', '#e9e4d4']], C: [['#1f7f8f', null], ['#1f8f84', '#174f5a'], ['#2a7f9f', null]], D: [['#1f6f7f', null], ['#2f6f5a', '#f1efe8'], ['#2458a8', null]] };
const BOX = ['#f0eee8', '#e6e3da', '#f0eee8', '#d9c9a8', '#dfe3e6'];

export function build(K) {
  const B = builder(K.THREE), r = rand(374), solids = [], folk = [], spots = []; let n = 0;
  for (const [key, x0, z0, x1, z1] of SHOES) {
    const l = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0), m = round(l / 5.1), mid = [(x0 + x1) / 2, (z0 + z1) / 2], C = key > 'B';
    const my = K.ground(mid[0], mid[1] + 2); B.at(mid[0], my, mid[1], yaw).part('both');
    if (C) { const w = Math.min(l * .72, 62); B.box(0, 7.15, .2, w, 1.5, .22, '#2b3a33', { sides: 'lrtu' }); for (let k = 0, q = round(w / 2.4); k < q; k++) B.face(-w / 2 + w * (k + .5) / q, 7.15, .31, w / q, 1.5, '#6f8074', cell(P.tarp)); B.word('동대문 신발도매상가', -w * .16, 7.38, .4, 1.05, w * .5, '#eef1ea').word(key + '동', w * .3, 7.38, .4, 1.05, 4, '#eef1ea'); }
    else { B.box(2.5, 7, .08, 46, 1.95, .1, '#cfd8de', { sides: 'flrtu' }).word('동대문 신발도매상가', -4, 7.3, .14, 1.35, 30, key === 'B' ? '#3f4a46' : '#2f4f7f', false).word(key + '동', 17, 7.3, .14, 1.35, 6, '#2f7f6a', false); }
    for (let i = 0; i < m; i++, n++) {
      const k = (i + .5) / m, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, w = l / m, y = K.ground(x, z + .9), [a, b] = pick(r, AWN[key]), dead = r() < .28, t = pick(r, ['운동화', '구두', '아동화', '등산화', '부츠', '신발 도매']); B.at(x, y, z, yaw).part('both');
      awning(B, 0, w - .08, 3.05, 1.9, a, b, .27); if (!C || i % 3 === 0) { const [bg, ink] = pick(r, [['#f3f1ea', '#1f4f8f'], ['#e8c92c', '#1f5a3a'], ['#2c3f8f', '#ffffff'], ['#f3f1ea', '#b23a34'], ['#c9503a', '#ffffff']]); B.box(0, 3.2, .1, w - .2, .8, .18, bg).word(t, 0, 3.32, .2, .56, w * .7, ink); }
      for (let q = 0; q < 1 + (i % 3); q++) outdoor(B, -w * .3 + q * 1.15, 4.35 + (i % 2) * .2);
      // open: racks of shoes, a stand in front; shut or used as a store: a shutter or a white wall
      if (!dead) {
        B.part('open').face(0, 0, .05, w - .1, 2.7, '#3a332c'); for (let q = 0; q < 3; q++) B.face(-w / 3 + q * w / 3, .15, .07, w / 3 - .06, 2.35, '#ece8de', cell(q === i % 3 ? P.shoebox : P.shoes));
        for (let q = 0; q < 2; q++) { const sx = -w * .24 + q * w * .33; for (let s = 0; s < 3; s++) { const yy = .22 + s * .28, zz = 1.35 - s * .26; B.quad([sx - .72, yy, zz + .13], [sx + .72, yy, zz + .13], [sx + .72, yy + .09, zz - .14], [sx - .72, yy + .09, zz - .14], '#d9d4c6').quad([sx - .72, yy - .05, zz + .13], [sx + .72, yy - .05, zz + .13], [sx + .72, yy, zz + .13], [sx - .72, yy, zz + .13], '#8a8478'); for (let e = 0; e < 3 + (s + i) % 2; e++) shoe(B, sx - .52 + e * (.345 + ((s + i) % 2 ? 0 : .17)), yy + .045, zz, pick(r, ['#1f2126', '#f3f1ea', '#6a4630', '#d8d9dc', '#b23a34', '#2f4f7f', '#9a7a55'])); } B.quad([sx - .74, 0, 1.44], [sx - .74, 0, .7], [sx - .74, .86, .7], [sx - .74, .2, 1.44], '#9a9488').quad([sx + .74, 0, 1.44], [sx + .74, 0, .7], [sx + .74, .86, .7], [sx + .74, .2, 1.44], '#9a9488'); }
        const p = B.to(w * .36, 0, .62); folk.push({ id: key + i, x: p[0], y, z: p[2], yaw, trade: 'goods', work: ['shelve', 'sit', null, 'shelve', 'call'] }); if (i % 3 === 1) { const s = B.to(-w * .08, 0, 1.95); spots.push({ kind: 'shoes', id: key + i, x: s[0], z: s[2] }); }
        if (i % 4 === 2) { const g = B.to(-w * .1, 0, 1.95); folk.push({ id: 'guest-' + key + i, guest: true, x: g[0], y: K.ground(g[0], g[2]), z: g[2], yaw: yaw + Math.PI, trade: 'goods', work: [null, 'shelve'] }); }
        const c = [[-w * .4, .1], [w * .26, .1], [w * .26, 1.45], [-w * .4, 1.45]].map(([u, v]) => { const q = B.to(u, 0, v); return [q[0], q[2]]; }); solids.push({ pts: c, top: y + .9 }); B.part('shut');
      }
      B.face(-w * .25, 0, .06, w / 2 - .06, 2.7, dead && i % 2 ? '#d9d8d2' : '#a9b0b0', cell(P.shutter)).face(w * .25, 0, .06, w / 2 - .06, 2.7, '#a9b0b0', cell(P.shutter)); B.part('both');
      if (dead || i % 3 === 0) { const s = dead ? 0 : w * .44; for (let q = 0; q < (dead ? 4 : 1); q++) cartons(B, r, s - .7 + q * .42 + (dead ? 0 : .7), .42 + (q % 2) * .1, 2 + (q * 5 + i) % 5, BOX, .38); if (dead) { const c = [[-1, .1], [.95, .1], [.95, .75], [-1, .75]].map(([u, v]) => { const q = B.to(u, 0, v); return [q[0], q[2]]; }); solids.push({ pts: c, top: y + 1 }); } }
      if (i % 6 === 5) for (let q = 0; q < 3; q++) truck(B, w * .3 + q * .42, 2.3, q % 2 ? '#2f8f84' : '#2f7f74');
    }
  }
  return { B, solids, folk, spots, name: 'dongdaemun-shoe-arcade' };
}
/** one shoe of a pair on show, toe to the lane: 12 triangles */
function shoe(B, x, y, z, hex) { const w = .05; for (const s of [-.055, .055]) { const c = x + s; B.quad([c - w, y - .01, z + .13], [c + w, y - .01, z + .13], [c + w, y + .045, z + .12], [c - w, y + .045, z + .12], hex).quad([c - w, y + .045, z + .12], [c + w, y + .045, z + .12], [c + w, y + .1, z - .02], [c - w, y + .1, z - .02], hex).quad([c - w, y + .1, z - .02], [c + w, y + .1, z - .02], [c + w, y + .11, z - .13], [c - w, y + .11, z - .13], shade(hex, .6)); } }

export function play(K, Z) {
  let seen = '', busy = false; const near = {};
  near.near = (x, z, out, on) => { if (!on || busy) return; for (const s of Z.spots) { const d = hypot(s.x - x, s.z - z); if (d > 1.7) continue; const q = SHOE[Z.spots.indexOf(s) % SHOE.length]; out.push({ kind: 'visit', s: 'dongdaemun-shoes', x: s.x, z: s.z, d, r: 1.7, low: -1, icon: '👟', label: K.L('{name} 사기 ({n}원)', { name: K.L(q[0]), n: q[1].toLocaleString('ko-KR') }), run: () => buy(s, q) }); return; } };
  async function buy(s, [name, won]) {
    if (busy) return; busy = true; const who = Z.men.by(s.id); try { Z.men.busy(who, 'serve'); if (!await K.pay(won, () => Z.open())) return void (Z.open() && Z.men.say(who, '돈이 조금 모자라네요')); const k = K.kept; (k.shoes ||= {})[name] = (k.shoes[name] || 0) + 1; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .3); Z.men.say(who, '상자에 담아 드릴게요. 안 맞으면 바꾸러 오세요'); K.say('{name} 한 켤레를 샀어요', { name: K.L(name) }); if (!seen) { seen = s.id; K.reward(4); } } finally { busy = false; Z.men.busy(who, null); }
  }
  return near;
}
