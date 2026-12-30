// The toy and stationery street (문구완구거리, 종로52길): a green lane with orange edges, low awnings on both sides, boards over them, toys in front of every shop.
//   As in the road view of July 2026: the lane, its arrows, the banner over the entrance, awning colours, covers over closed stands, hand trucks, cartons, balls in nets.
//   Estimates: which shop sells what, the words on the boards (kinds of goods, never a real name), what stands in front of which shop.
import { builder, shade } from './dongdaemun-art.js';
import { CAPSULE, TOYS, LANE, GREEN, along, bays, off, prize, rand } from './dongdaemun-rules.js';
import { awning, cartons, seats, parasol } from './dongdaemun-things.js';
const { max, min, sin, cos, atan2, hypot, floor, round } = Math;
const TEE = [0x2f3a4a, 0xb23a34, 0x3f6f4a, 0xd8d4c8, 0x44505c, 0x6a4a7a];
// what stands before a shop of each trade: boards (numbers of the pictures toys-0 to toys-23), walls of shelves, heaps on the stand
const SHOW = {
  toy: { board: [1, 0, 3, 7, 21, 13, 19, 14], wall: ['shelf', 'plush'], heap: ['boxes', 'mixed', 'packs'] }, pen: { board: [2, 8, 15, 20], wall: ['pens', 'pens'], heap: ['packs', 'boxes'] }, ball: { board: [5], wall: ['hang', 'shelf'], heap: ['balls', 'mixed'] },
  party: { board: [4, 16], wall: ['cards', 'hang'], heap: ['packs', 'mixed'] }, bag: { board: [6, 9, 23, 17], wall: ['bags', 'bags'], heap: ['packs', 'boxes'] }, doll: { board: [10, 11], wall: ['plush', 'cards'], heap: ['mixed', 'packs'] }, book: { board: [12, 18, 22], wall: ['pens', 'shelf'], heap: ['boxes', 'packs'] },
};
export const TALK = ['찾는 장난감 있으세요?', '도매도 하고 낱개도 팔아요', '새로 나온 거 구경하세요!', '학용품 싸게 드려요!', '아이 선물 골라 보세요!'];

/** Lays a painted strip on the ground: rows [middle x, z, along x, z], columns across in metres. Neighbours in one plane become one piece */
function drape(B, ground, rows, cols, lift, hexOf, uvOf) {
  const Y = rows.map(r => cols.map(c => ground(r[0] - r[3] * c, r[1] + r[2] * c) + lift)), at = (i, j) => [rows[i][0] - rows[i][3] * cols[j], Y[i][j], rows[i][1] + rows[i][2] * cols[j]];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < cols.length;) {
    let k = j + 1; const hex = hexOf(j); const even = r => { for (let q = j + 1; q < k + 1; q++) { const t = (cols[q] - cols[j]) / (cols[k + 1] - cols[j]); if (Math.abs(Y[r][q] - Y[r][j] - (Y[r][k + 1] - Y[r][j]) * t) > .012) return false; } return true; };
    while (k + 1 < cols.length && hexOf(k) === hex && even(i) && even(i + 1)) k++;
    B.quad(at(i, j), at(i, k), at(i + 1, k), at(i + 1, j), hex, uvOf?.(i, j, k)); j = k;
  }
}

export function build(K) {
  const { THREE } = K, B = builder(THREE, 'toys'), ground = (x, z) => K.ground(x, z), shops = bays(), solids = [], folk = [], spots = [], line = along(LANE);
  // ---- the lane. The world is left-handed on the ground (x east, z south), so the side to the right of the walk is +c
  B.at(0, 0, 0).part('both'); const rows = []; for (let s = 11.5; s <= line.length - 1; s += 1) { const q = line.at(s); rows.push([q.x, q.z, q.tx, q.tz]); }
  for (let i = 1; i + 1 < rows.length; i++) { const a = rows[max(0, i - 2)], b = rows[min(rows.length - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]); rows[i][2] = (b[0] - a[0]) / l; rows[i][3] = (b[1] - a[1]) / l; }
  const cols = [-GREEN, -GREEN + .16, -1, -.75, -.5, -.25, 0, .25, .5, .75, 1, GREEN - .16, GREEN].map(c => -c); // from right to left, so that the pieces face up
  drape(B, ground, rows, cols, .022, j => j === 0 || j === cols.length - 2 ? '#f08a55' : '#a4ecca', (i, j, k) => B.pic('lane', (GREEN - cols[j]) / 2 / GREEN, i % 3 / 3, (GREEN - cols[k]) / 2 / GREEN, (i % 3 + 1) / 3));
  for (const s of [-1, 1]) drape(B, ground, rows, [s * 2.42 + .05, s * 2.42 - .05], .018, () => '#c9a23a');
  // arrows of the one way lane, and the yellow and white hump
  const ink = (s, pts, hex) => { const q = line.at(s), w = ([a, b]) => { const x = q.x + q.tx * b - q.tz * a, z = q.z + q.tz * b + q.tx * a; return [x, ground(x, z) + .034, z]; }; B.quad(...pts.map(w), hex); };
  for (const s of [16, 62, 108, 152, 196]) { ink(s, [[.09, -1.2], [-.09, -1.2], [-.09, .4], [.09, .4]].map(([a, b]) => [a, b]).reverse(), '#f1f0ea'); ink(s, [[.42, .4], [0, 1.3], [0, 1.3], [-.42, .4]], '#f1f0ea'); }
  for (let k = 0; k < 9; k++) { const a = -1.4 + k * .312; ink(131, [[a, -.7], [a, .7], [a + .3, .7], [a + .3, -.7]], k & 1 ? '#f1f0ea' : '#e8b92c'); }

  const used = {};
  shops.forEach((q, i) => {
    const r = rand(900 + i), y = max(ground(q.x + sin(q.yaw) * .5, q.z + cos(q.yaw) * .5), ground(q.x + sin(q.yaw) * q.stand, q.z + cos(q.yaw) * q.stand)), w = q.w, D = q.stand + .35, R = q.roof, t = q.trade, S = SHOW[t]; q.y = y; B.at(q.x, y, q.z, q.yaw);
    const pick = a => a[floor(r() * a.length)];
    // ---- the board: raised letters and figures on a wall painted in one colour, over the awning
    B.part('both'); const top = 3.0 + (i % 3) * .06, no = used[t] = (used[t] ?? floor(r() * 5)) + 1, name = 'toys-' + S.board[no % S.board.length], low = q.h < 4.6, bw = min(w - .3, 3.7), bh = bw / 4, by = top + .2;
    B.box(0, top, .18, w - .02, bh + .42, .36, B.tint(name), { sides: low ? 'flrtb' : 'flrt' }); if (low) B.box(0, top + bh + .42, .18, w, .06, .42, '#8d9294', { sides: 'flrtb' }); B.board(name, 0, by, .36, bw, { deep: .09 }); for (const s of [-1, 1]) if (r() < .5) B.rod([s * bw * .3, by + bh + .02, .38], [s * bw * .3, by + bh + .1, .72], .012, .012, 3, '#3a3d40').box(s * bw * .3, by + bh + .04, .74, .12, .07, .1, '#2a2c2e', { sides: 'flrtu' });
    // ---- awning, and here and there a second, plain one under it
    awning(B, 0, w - .04, top, R, q.awn, .3); for (const s of [-1, 1]) if (s > 0 || i % 2) B.rod([s * (w / 2 - .14), 0, D + .06], [s * (w / 2 - .14), top - .3 * D - .06, D + .06], .02, .02, 5, '#a9acad');
    if (!q.shut) {
      B.part('open'); const gap = i % 2 ? 1 : -1, gw = .82, sw = w - gw - .1, sx = -gap * gw / 2, bz = .34 + (q.stand < .8 ? 0 : .2), sd = D - bz, h = t === 'pen' || t === 'book' ? .76 : .62;
      // the front of the shop: goods up to the awning, dark towards the inside, a doorway beside them
      B.face(0, 0, .05, w - .04, 2.75, '#161412'); B.wall(S.wall[i % 2], sx, .42, .07, sw, 2, r(), '#c4beb4'); B.face(gap * (w / 2 - gw / 2 - .02), 0, .07, gw - .1, 2.1, '#0e0d0c'); B.wall(S.wall[(i + 1) % 2], gap * (w / 2 - gw / 2 - .02), .5, .075, gw - .24, 1.5, r(), '#5f5a52'); B.box(gap * (w / 2 - gw), 0, .1, .07, 2.75, .1, '#8d9294', { sides: 'flr' });
      // the stand: boxes, bags and trays edge to edge on a board that tips to the lane, cartons under it
      const parts = max(1, round(sw / 1.2)), pw = sw / parts, y0 = h + .26 * min(1, sd), y1 = h;
      for (let k = 0; k < parts; k++) B.heap(S.heap[(k + i) % S.heap.length], sx - sw / 2 + (k + .5) * pw, pw - .02, bz, y0, D, y1, r(), 0, 1);
      B.wall('cartons', sx, .02, D - .05, sw, h - .1, r(), '#d9d2c6'); B.quad([sx - sw / 2, h - .1, D + .012], [sx + sw / 2, h - .1, D + .012], [sx + sw / 2, h + .05, D + .012], [sx - sw / 2, h + .05, D + .012], pick(['#d9d5ca', '#2f5f96', '#b9a888', '#8b8f91']));
      for (const s of [-1, 1]) B.quad([sx + s * sw / 2, 0, D - .05], [sx + s * sw / 2, 0, bz], [sx + s * sw / 2, y0 + .05, bz], [sx + s * sw / 2, y1 + .05, D - .05], '#c9b08a', B.pic('box1', 0, 0, .7, .62));
      if (sd > .7) { const m = pick(['boxes', 'packs']); B.box(sx, y0 - .02, bz - .06, sw, .3, .16, '#7b6a52', { sides: 'lrt' }); B.wall('shelf', sx, y0 - .02, bz + .025, sw, .3, r()); B.heap(m, sx, sw, bz - .15, y0 + .27, bz + .02, y0 + .27, r(), 0, .5); }
      // cards that hang from a rod under the awning, every one by itself
      if (t !== 'ball' && r() < .75) { const z = bz + sd * .35, yy = 2.12, n = floor(min(sw, 2.2) / .145), rows = 1 + (i % 2); B.rod([sx - n * .0725, yy + .02, z], [sx + n * .0725, yy + .02, z], .01, .01, 4, '#b9bcbe'); for (let e = 0; e < rows; e++) for (let k = 0; k < n; k++) card(B, r, sx + (k - (n - 1) / 2) * .145, yy - .22 - e * .24, z + r() * .03); }
      if (i % 3 === 0) rack(B, r, sx + (gap > 0 ? -1 : 1) * (sw / 2 - .25), D + .3, off(LANE, ...at(B, sx, D + .3)) > GREEN + .55);
      if (i % 5 === 2) { const x = gap * (w / 2 - .32), z = D - .05; B.box(x, 0, z, .5, 1.24, .42, '#8f2a2c', { sides: 'lrt' }).face(x, 0, z + .215, .5, 1.24, '#ffffff', B.pic('capsule'), true); if (!spots.some(s => s.kind === 'capsule' && hypot(s.x - q.x, s.z - q.z) < 26)) { const p = B.to(x, 0, D + .75); spots.push({ kind: 'capsule', id: q.id, x: p[0], z: p[2] }); } }
      // lamps over the goods
      for (const k of [-1, 1]) { const x = k * w * .22, z = bz + sd * .4; B.rod([x, 2.42, z], [x, 2.5, z], .05, .03, 6, '#fff3d6', null, null, true); B.rod([x, 2.5, z], [x, 2.8, z], .006, .006, 3, '#2a2a2a'); }
      const m0 = B.to(gap * (w / 2 - gw / 2 - .04), 0, max(.42, D - .62)); if (i % 2 === 0 || w > 3.6) folk.push({ id: q.id, x: m0[0], y, z: m0[2], yaw: q.yaw, trade: 'goods', col: TEE[floor(r() * TEE.length)], work: i % 3 ? ['shelve', null, 'shelve', 'sit', 'call'] : ['shelve', 'till', null, 'call'] });
      const p = B.to(sx, 0, D + .7); if (i % 4 === 1) spots.push({ kind: 'toys', id: q.id, x: p[0], z: p[2], trade: t }); if (i % 3 === 1 && q.d > 2.5) { const g = B.to(sx + .3, 0, D + .5); folk.push({ id: 'guest-' + q.id, guest: true, x: g[0], y: ground(g[0], g[2]), z: g[2], yaw: q.yaw + Math.PI, trade: 'goods', age: i % 2 ? 34 + i % 9 : 11 + i % 5, work: [null, 'shelve', null] }); }
    }
    // ---- shut: a sheet tied over the stand from the awning to the ground, or a shutter
    B.part(q.shut ? 'both' : 'shut'); const cover = pick(['#2f4f9a', '#6b4038', '#2f4f9a', '#7f858a', '#8a7a52']);
    if (i % 3) for (let k = 0, m = max(1, round(w / 2)); k < m; k++) { const a = -w / 2 + .05 + (w - .1) * k / m, b = a + (w - .1) / m; B.quad([a, 0, D + .03], [b, 0, D + .03], [b, 1.05, D - .06], [a, 1.05, D - .06], cover, B.pic('tarp', 0, 0, 1, .45)).quad([a, 1.05, D - .06], [b, 1.05, D - .06], [b, 2.5, .2], [a, 2.5, .2], cover, B.pic('tarp', 0, .45, 1, 1)); if (!k) for (const s of [-1, 1]) B.quad([s * (w / 2 - .05), 0, D + .03], [s * (w / 2 - .05), 0, .1], [s * (w / 2 - .05), 2.5, .2], [s * (w / 2 - .05), 1.05, D - .06], shade(cover, .7)); }
    else for (let k = 0, m = max(1, round(w / 2.4)); k < m; k++) B.face(-w / 2 + (w - .06) * (k + .5) / m, 0, .06, (w - .06) / m - .04, 2.7, i % 2 ? '#d5d8d6' : '#8fb0c8', B.pic('shutter'));
    B.part('both'); if (i % 4 === 3) cartons(B, r, w / 2 - .46, D + .3, 2 + i % 3);
    if (i % 9 === 4 && q.d > 3.2) truck(B, -w / 2 + .4, D + .22);
    const e = [[-w / 2 + .08, 0], [w / 2 - .08, 0], [w / 2 - .08, D], [-w / 2 + .08, D]].map(([a, b]) => { const p = B.to(a, 0, b); return [p[0], p[2]]; }); solids.push({ pts: e, top: y + 1.1 });
  });
  banner(B, ground, line); stripes(B, ground);
  seats(B, folk); return { B, solids, folk, spots, shops, at: { x: 3156, z: -566 }, name: 'dongdaemun-toy-street' };
}
const at = (B, x, z) => { const p = B.to(x, 0, z); return [p[0], p[2]]; };
/** one packed toy on a hook: a part of the wall of cards, a little turned */
function card(B, r, x, y, z) { const a = floor(r() * 9), b = floor(r() * 5), u = (a * .134 + .065) / 1.2, v = (1.1 - b * .25) / 1.2, t = (r() - .5) * .05, k = (r() - .5) * .02, w = .062, h = .1; B.quad([x - w, y - h + k, z + t], [x + w, y - h - k, z - t], [x + w, y + h - k, z - t], [x - w, y + h + k, z + t], '#ffffff', B.pic('cards', u - .049, v - .082, u + .049, v + .082)); }
/** a wire rack that turns, full of small bags */
function rack(B, r, x, z, ok) { if (!ok) return; B.rod([x, 0, z], [x, 1.85, z], .015, .015, 5, '#c3c6c8'); B.rod([x, 0, z], [x, .05, z], .24, .24, 8, '#8a8d8f', '#8a8d8f'); for (let j = 0; j < 5; j++) { B.rod([x, 1.72 - j * .31, z], [x, 1.73 - j * .31, z], .2, .2, 8, '#b9bcbe'); for (let k = 0; k < 8; k++) { const t = k / 8 * 6.2832 + j * .3, cx = x + sin(t) * .21, cz = z + cos(t) * .21, a = floor(r() * 9), b = floor(r() * 5), u = (a * .134 + .065) / 1.2, v = (1.1 - b * .25) / 1.2, dx = cos(t) * .058, dz = -sin(t) * .058, y = 1.42 - j * .31; B.quad([cx - dx, y, cz - dz], [cx + dx, y, cz + dz], [cx + dx, y + .27, cz + dz], [cx - dx, y + .27, cz - dz], '#ffffff', B.pic('cards', u - .049, v - .082, u + .049, v + .082)); } } }
/** a folding hand truck leaning on the stand */
export function truck(B, x, z, hex = '#2f6fb0') { for (const s of [-.17, .17]) { B.rod([x + s, .1, z + .1], [x + s * .85, 1.15, z - .16], .016, .016, 4, hex); B.rod([x + s * 1.5 - .02, .1, z + .02], [x + s * 1.5 + .02, .1, z + .02], .1, .1, 8, '#1f2022', '#2a2b2d'); } B.rod([x - .15, 1.15, z - .16], [x + .15, 1.15, z - .16], .016, .016, 4, hex); for (const y of [.45, .8]) B.rod([x - .16, y, z + .1 - (y - .1) * .25], [x + .16, y, z + .1 - (y - .1) * .25], .01, .01, 3, hex); B.box(x, .03, z + .2, .38, .02, .24, '#9aa0a4', { sides: 'flrt' }); }
/** the cloth banner over the entrance, the same on both sides, with ropes to the houses */
function banner(B, ground, line) {
  const q = line.at(8.5), yaw = atan2(-q.tx, -q.tz), y = ground(q.x, q.z), p = B.pic('banner-0', 0, 0, 1, 1), N = 6, W = 5.9, H = 1.48, at = (k, e) => [-W / 2 + W * k / N, 4.4 + e * H - .1 * sin(k / N * Math.PI), .06 * sin(k * 1.9)]; B.at(q.x, y, q.z, yaw).part('both');
  for (let k = 0; k < N; k++) { const u = v => p[0] + (p[2] - p[0]) * v / N, a = at(k, 0), b = at(k + 1, 0), c = at(k + 1, 1), d = at(k, 1), back = v => [v[0], v[1], v[2] - .02]; B.quad(a, b, c, d, '#ffffff', [u(k), p[1], u(k + 1), p[3]]).quad(back(b), back(a), back(d), back(c), '#ffffff', [u(N - k - 1), p[1], u(N - k), p[3]]); }
  for (const s of [-1, 1]) B.rod([s * W / 2, 5.86, 0], [s * 4.4, 6.5, 0], .008, .008, 3, '#3a3a3a').rod([s * W / 2, 4.42, 0], [s * 4.4, 4.1, 0], .008, .008, 3, '#3a3a3a');
}
/** the wall of rainbow stripes half way along */
function stripes(B, ground) { const x = 3141.5, z = -555.6, yaw = atan2(.2, -.98); B.at(x, ground(x, z - 1), z, yaw).part('both'); const H = ['#d8344a', '#f28a2a', '#f2c22e', '#58a84a', '#2f86d0', '#5a4a9a', '#f07fa8']; for (let k = 0; k < 14; k++) B.box(-2.1 + k * .3, .1, 0, .28, 3.1, .06, H[k % 7], { sides: 'flrtb' }); }

const TOY_SHOW = 7; // seconds of bubbles
export function play(K, Z) {
  let busy = false, bubbles = null; const wonOf = n => n.toLocaleString('ko-KR');
  const act = f => async (...a) => { if (busy) return; busy = true; try { await f(...a); } finally { busy = false; } }, poor = who => { if (Z.open()) Z.men.say(who, '돈이 조금 모자라네요'); };
  const buy = act(async (s, t) => {
    const who = Z.men.by(s.id); Z.men.busy(who, 'serve'); try { if (!await K.pay(t.won, () => Z.open())) return poor(who); (K.kept.toys ||= {})[t.name] = (K.kept.toys[t.name] || 0) + 1; K.save(); globalThis.__koopSfx?.cue?.('card_pay', .3); if (K.signal.aborted) return; Z.men.say(who, '포장은 봉지로 해 드릴게요'); K.say('{name} 하나를 샀어요', { name: K.L(t.name) }); if (t.id === 'bubble') blow(); } finally { Z.men.busy(who, null); }
  });
  const capsule = act(async () => {
    if (!await K.pay(CAPSULE.won, () => Z.open())) return void (Z.open() && K.say('동전이 모자라요. 한 번에 {n}원이에요', { n: wonOf(CAPSULE.won) })); const p = prize(Math.random()), k = K.kept, had = k.capsule ||= {}; had[p] = (had[p] || 0) + 1; const n = Object.keys(had).length, all = CAPSULE.prizes.length; K.save(); globalThis.__koopSfx?.cue?.('switch', .4); if (K.signal.aborted) return;
    K.say(had[p] > 1 ? '드르륵, {name}! 또 나왔네요 ({a}/{b}가지)' : '드르륵, {name}! 새로 나왔어요 ({a}/{b}가지)', { name: K.L(p), a: n, b: all }); if (n === all && !k.capsuleAll) { k.capsuleAll = 1; K.save(); K.say('여덟 가지를 다 모았어요!'); K.reward(30); }
  });
  async function choose(s) { const { sideCard } = await import('../god/visit.js'); if (K.signal.aborted) return; const esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); sideCard(`<h4>${esc(K.L('장난감 고르기'))}</h4><p>${esc(K.L('도매 거리라 낱개도 싸게 팔아요. 무엇을 살까요?'))}</p>`, TOYS.map(t => ({ t: K.L('{name} ({n}원)', { name: K.L(t.name), n: wonOf(t.won) }) })), i => buy(s, TOYS[i]), '다음에', '', K.signal); }
  // the bubble gun: one small mesh for a few seconds
  function blow() {
    const { THREE } = K, st = K.G().st; end(); const n = 46, m = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 7, 5), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .34, roughness: .08, metalness: .1, envMapIntensity: 2.2, depthWrite: false }), n); m.name = 'dongdaemun-bubbles'; m.frustumCulled = false; K.show(m);
    const a = st.yaw || 0, q = Array.from({ length: n }, (_, i) => ({ t: -i * .07, x: 0, y: 0, z: 0, vx: sin(a + (Math.random() - .5) * .8) * (1.2 + Math.random()), vz: cos(a + (Math.random() - .5) * .8) * (1.2 + Math.random()), vy: .5 + Math.random() * .5, r: .5 + Math.random() * .9 })); bubbles = { m, q, t: 0, o: new THREE.Object3D() };
    bubbles.go = dt => { const P = st.pos, B = bubbles; B.t += dt; B.q.forEach((b, i) => { const was = b.t; b.t += dt; if (was < 0 && b.t >= 0) { b.x = P.x + sin(a) * .5; b.y = P.y + 1.35; b.z = P.z + cos(a) * .5; } if (b.t > 0) { const k = Math.exp(-b.t * .8); b.x += b.vx * k * dt; b.z += b.vz * k * dt; b.y += (b.vy * k + .12) * dt; } B.o.position.set(b.x, b.y + sin(b.t * 3 + i) * .02, b.z); B.o.scale.setScalar(b.t <= 0 || b.t > 3.6 + (i % 5) * .3 ? 0 : b.r); B.o.updateMatrix(); m.setMatrixAt(i, B.o.matrix); }); m.instanceMatrix.needsUpdate = true; if (B.t > TOY_SHOW) end(); }; bubbles.go(0);
  }
  function end() { if (bubbles) { const { m } = bubbles; bubbles = null; K.drop(m); m.dispose(); } }
  return {
    near(x, z, out, on) { if (!on || busy) return; let b = null, bd = 1.8; for (const s of Z.spots) { const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } if (!b) return; out.push(b.kind === 'capsule' ? { kind: 'visit', s: 'dongdaemun-capsule', x: b.x, z: b.z, d: bd, r: 1.8, low: -1, icon: '🔮', label: K.L('캡슐 뽑기 ({n}원)', { n: wonOf(CAPSULE.won) }), run: capsule } : { kind: 'visit', s: 'dongdaemun-toys', x: b.x, z: b.z, d: bd, r: 1.8, low: -1, icon: '🧸', label: K.L('장난감 고르기'), run: () => choose(b) }); },
    step(dt) { bubbles?.go(dt); }, dispose: end,
  };
}
