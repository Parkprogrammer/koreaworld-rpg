// The wholesale shoe arcade (동대문 신발도매상가) on Cheonggyecheon-ro: four blocks A to D, 400 m of shop fronts under striped awnings, white shoe boxes on the pavement.
//   Road view of June 2026: letters on the wall of block B, dark slats with letters on C and D, air conditioners in a row, awning colours by block. Which front sells what is an estimate.
import { builder, shade } from './dongdaemun-art.js';
import { SHOES, SHOE, rand } from './dongdaemun-rules.js';
import { truck } from './dongdaemun-toys.js';
import { awning, outdoor, seats, cartons, pick } from './dongdaemun-things.js';
const { atan2, hypot, round, sin, cos } = Math;
export const TALK = ['신발 보고 가세요, 싸게 드려요!', '한 켤레도 팔아요', '사이즈 말씀하세요', '새벽에 들어온 거예요', '겨울 부츠 있어요!'];
const AWN = { A: ['#2458a8', '#9f2f34', 'awn0'], B: ['awn0', 'awn0', '#5a8a76'], C: ['#1f7f9a', 'awn5', '#2a7f9f'], D: ['#1f6f8a', 'awn5', '#2458a8', '#1f7f9a'] };
const BOX = ['#f0eee8', '#e6e3da', '#f3f2ee', '#e9e8e2', '#dfe3e6'];

export function build(K) {
  const B = builder(K.THREE, 'shoes'), r = rand(374), solids = [], folk = [], spots = []; let n = 0;
  for (const [key, x0, z0, x1, z1] of SHOES) {
    const l = hypot(x1 - x0, z1 - z0), yaw = atan2(-(z1 - z0), x1 - x0), m = round(l / 5.1), mid = [(x0 + x1) / 2, (z0 + z1) / 2], C = key > 'B';
    const my = K.ground(mid[0], mid[1] + 2); B.at(mid[0], my, mid[1], yaw).part('both');
    { const w = 27, h = 3.3; for (const s of l > 90 ? [-1, 1] : [0]) { const x = s * l * .24; B.box(x, 6.6, .16, w, h * .72, .3, C ? '#3d5147' : '#c9cbc8', { sides: 'lrtu' }).face(x, 6.6, .315, w, h * .72, '#ffffff', B.pic('name' + key, 0, .06, 1, .94)); } }
    for (let i = 0; i < m; i++, n++) {
      const k = (i + .5) / m, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, w = l / m, y = K.ground(x, z + .9), cloth = pick(r, AWN[key]), dead = r() < (C ? .58 : .4), name = 'shoes-' + n * 5 % 6; B.at(x, y, z, yaw).part('both');
      awning(B, 0, w - .08, 3.02, 1.9, cloth, .27); if (!C || i % 3 === 0) B.box(0, 3.04, .18, w - .1, 1.06, .36, B.tint(name)).board(name, 0, 3.1, .36, Math.min(w - .4, 3.9), { deep: .08 }).box(0, 4.1, .2, w - .1, .05, .42, '#8d9294', { sides: 'flrtb' });
      for (let q = 0; q < 1 + (i % 3); q++) outdoor(B, -w * .3 + q * 1.15, 4.35 + (i % 2) * .2);
      // open: racks of shoes, a stand in front; shut or used as a store: a shutter or a white wall
      if (!dead) {
        B.part('open').face(0, 0, .05, w - .1, 2.9, '#1d1a17').wall('shoes', 0, .5, .07, w - .2, 2, r(), '#ddd8cf').wall('shoebox', 0, 2.5, .075, w - .2, .36, r(), '#bdb8b0').box(0, 2.76, .4, w * .6, .04, .1, '#fffdf4', { sides: 'flrbu', glow: true });
        // stepped stands to the pavement, a pair in every place
        for (let q = 0; q < 2; q++) { const sx = -w * .24 + q * w * .33; for (let s = 0; s < 3; s++) B.box(sx, 0, 1.33 - s * .27, 1.44, .2 + s * .27, .27, '#cfcabd', { sides: 'flrt' }).wall('shoes', sx, .2 + s * .27, 1.33 - s * .27 - .06, 1.4, .27, r(), '#ffffff'); }
        const p = B.to(w * .36, 0, .62); folk.push({ id: key + i, x: p[0], y, z: p[2], yaw, trade: 'goods', work: ['shelve', 'sit', null, 'shelve', 'call'] }); if (i % 3 === 1) { const s = B.to(-w * .08, 0, 1.95); spots.push({ kind: 'shoes', id: key + i, x: s[0], z: s[2] }); }
        if (i % 4 === 2) { const g = B.to(-w * .1, 0, 1.95); folk.push({ id: 'guest-' + key + i, guest: true, x: g[0], y: K.ground(g[0], g[2]), z: g[2], yaw: yaw + Math.PI, trade: 'goods', work: [null, 'shelve'] }); }
        const c = [[-w * .4, .1], [w * .26, .1], [w * .26, 1.45], [-w * .4, 1.45]].map(([u, v]) => { const q = B.to(u, 0, v); return [q[0], q[2]]; }); solids.push({ pts: c, top: y + .9 }); B.part('shut');
      }
      if (dead && i % 3) B.wall('front', 0, 0, .06, w - .06, 2.5, (i % 4) / 4).face(0, 2.5, .06, w - .06, .45, '#dcdcd6'); else for (const s of [-1, 1]) B.face(s * w / 4, 0, .06, w / 2 - .06, 2.9, '#e3e6e6', B.pic('shutter'));
      B.part('both');
      if (dead || i % 3 === 0) { const s = dead ? 0 : w * .44; if (dead) { const u = r() * .3, hh = .7 + r() * .45; B.wall('shoebox', -.05, 0, .74, 1.9, hh, u).box(-.05, 0, .42, 1.9, hh, .62, '#e6e4dd', { sides: 'lrt' }); cartons(B, r, 1.25, .5, 1 + i % 3, i % 2 ? BOX : null, .42); } else cartons(B, r, s, .42, 2 + (i * 5) % 4, i % 2 ? BOX : null, .38); if (dead) { const c = [[-1, .1], [.95, .1], [.95, .75], [-1, .75]].map(([u, v]) => { const q = B.to(u, 0, v); return [q[0], q[2]]; }); solids.push({ pts: c, top: y + 1 }); } }
      if (i % 6 === 5) for (let q = 0; q < 3; q++) truck(B, w * .3 + q * .42, 2.3, q % 2 ? '#2f8f84' : '#2f7f74');
    }
  }
  seats(B, folk); return { B, solids, folk, spots, name: 'dongdaemun-shoe-arcade' };
}
export function play(K, Z) {
  let seen = '', busy = false; const near = {};
  near.near = (x, z, out, on) => { if (!on || busy) return; for (const s of Z.spots) { const d = hypot(s.x - x, s.z - z); if (d > 1.7) continue; const q = SHOE[Z.spots.indexOf(s) % SHOE.length]; out.push({ kind: 'visit', s: 'dongdaemun-shoes', x: s.x, z: s.z, d, r: 1.7, low: -1, icon: '👟', label: K.L('{name} 사기 ({n}원)', { name: K.L(q[0]), n: q[1].toLocaleString('ko-KR') }), run: () => buy(s, q) }); return; } };
  async function buy(s, [name, won]) {
    if (busy) return; busy = true; const who = Z.men.by(s.id); try { Z.men.busy(who, 'serve'); if (!await K.pay(won, () => Z.open())) return void (Z.open() && Z.men.say(who, '돈이 조금 모자라네요')); const k = K.kept; (k.shoes ||= {})[name] = (k.shoes[name] || 0) + 1; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .3); Z.men.say(who, '상자에 담아 드릴게요. 안 맞으면 바꾸러 오세요'); K.say('{name} 한 켤레를 샀어요', { name: K.L(name) }); if (!seen) { seen = s.id; K.reward(4); } } finally { busy = false; Z.men.busy(who, null); }
  }
  return near;
}
