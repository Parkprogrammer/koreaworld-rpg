// The toy and stationery street (문구완구거리, 종로52길): a green lane with orange edges, low awnings on both sides, boards over them, toys in front of every shop.
//   As in the road view of July 2026: the lane, its arrows, the banner over the entrance, awning colours, covers over closed stands, hand trucks, cartons, balls in nets.
//   Estimates: which shop sells what, the words on the boards (kinds of goods, never a real name), what stands in front of which shop.
import { builder, cell, P, shade, wide, word } from './dongdaemun-art.js';
import { CAPSULE, TOYS, LANE, GREEN, along, bays, off, prize, rand } from './dongdaemun-rules.js';
const { max, min, sin, cos, atan2, hypot, floor, round } = Math;
const TEE = [0x2f3a4a, 0xb23a34, 0x3f6f4a, 0xd8d4c8, 0x44505c, 0x6a4a7a], CARTON = ['#b08a5c', '#a57f52', '#bd9a6c', '#c9a678'];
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
  const { THREE } = K, B = builder(THREE), ground = (x, z) => K.ground(x, z), shops = bays(), solids = [], folk = [], spots = [], line = along(LANE);
  // ---- the lane. The world is left-handed on the ground (x east, z south), so the side to the right of the walk is +c
  B.at(0, 0, 0).part('both'); const rows = []; for (let s = 11.5; s <= line.length - 1; s += 1) { const q = line.at(s); rows.push([q.x, q.z, q.tx, q.tz]); }
  for (let i = 1; i + 1 < rows.length; i++) { const a = rows[max(0, i - 2)], b = rows[min(rows.length - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]); rows[i][2] = (b[0] - a[0]) / l; rows[i][3] = (b[1] - a[1]) / l; }
  const cols = [-GREEN, -GREEN + .16, -1, -.75, -.5, -.25, 0, .25, .5, .75, 1, GREEN - .16, GREEN].map(c => -c); // from right to left, so that the pieces face up
  drape(B, ground, rows, cols, .022, j => j === 0 || j === cols.length - 2 ? '#d9683c' : '#79bfa2', (i, j, k) => cell(P.lane, (GREEN - cols[j]) / 2 / GREEN, i % 3 / 3, (GREEN - cols[k]) / 2 / GREEN, (i % 3 + 1) / 3));
  // arrows of the one way lane, and the yellow and white hump
  const ink = (s, pts, hex) => { const q = line.at(s), w = ([a, b]) => { const x = q.x + q.tx * b - q.tz * a, z = q.z + q.tz * b + q.tx * a; return [x, ground(x, z) + .034, z]; }; B.quad(...pts.map(w), hex); };
  for (const s of [16, 62, 108, 152, 196]) { ink(s, [[.09, -1.2], [-.09, -1.2], [-.09, .4], [.09, .4]].map(([a, b]) => [a, b]).reverse(), '#f1f0ea'); ink(s, [[.42, .4], [0, 1.3], [0, 1.3], [-.42, .4]], '#f1f0ea'); }
  for (let k = 0; k < 9; k++) { const a = -1.4 + k * .312; ink(131, [[a, -.7], [a, .7], [a + .3, .7], [a + .3, -.7]], k & 1 ? '#f1f0ea' : '#e8b92c'); }

  shops.forEach((q, i) => {
    const r = rand(900 + i), y = Math.max(ground(q.x + sin(q.yaw) * .5, q.z + cos(q.yaw) * .5), ground(q.x + sin(q.yaw) * q.stand, q.z + cos(q.yaw) * q.stand)), w = q.w, D = q.stand + .35, R = q.roof, t = q.trade; q.y = y; B.at(q.x, y, q.z, q.yaw);
    const pick = a => a[floor(r() * a.length)], lie = (x, yy, z, wd, d, p, n = max(1, round(wd / 1.1))) => { for (let k = 0; k < n; k++) { const u = r() * .3; B.flat(x - wd / 2 + (k + .5) * wd / n, yy, z, wd / n, d, '#ffffff', cell(p, u, 0, u + .7, min(1, d / 1.1))); } };
    // ---- awning: two slopes with a hanging hem, striped when it has a second colour
    B.part('both'); const top = 3.02 + (i % 3) * .07, lip = top - .22 * R - .12, n = q.awn2 ? max(4, round(w / .42)) : 1, aw = w - .06;
    for (let k = 0; k < n; k++) { const a = -aw / 2 + aw * k / n, b = a + aw / n, hex = k & 1 ? q.awn2 : q.awn, m = .5, ym = top + (lip - top) * m - .04; B.quad([a, ym, .12 + (R - .12) * m], [b, ym, .12 + (R - .12) * m], [b, top, .12], [a, top, .12], hex).quad([a, lip, R], [b, lip, R], [b, ym, .12 + (R - .12) * m], [a, ym, .12 + (R - .12) * m], hex).quad([a, lip - .24, R + .01], [b, lip - .24, R + .01], [b, lip, R], [a, lip, R], shade(hex, .9)); }
    for (const s of [-1, 1]) { B.quad([s * aw / 2, lip, R], [s * aw / 2, lip - .02, R], [s * aw / 2, top - .3, .12], [s * aw / 2, top, .12], shade(q.awn, .82)); if (s > 0 || i % 2) B.rod([s * (aw / 2 - .1), 0, D + .06], [s * (aw / 2 - .1), top - .2 * D - .1, D + .06], .018, .018, 4, '#9a9c9d'); }
    if (!q.awn2 && r() < .6) B.word(q.word, 0, lip - .215, R + .02, .19, w * .7, q.awn === '#f2c22e' || q.awn === '#efe9dc' ? '#7a2a1f' : '#ffffff', false);
    // ---- the board over it, one storey walls get a parapet as in the street
    const by = max(3.2, top + .12), bh = i % 4 === 1 ? 1.35 : 1.02, [bg, fg] = q.board; B.box(0, by, .14, w - .05, bh, .24, bg, { sides: q.h < by + bh ? 'flrtb' : 'flrt' });
    const tw = w * .74, off0 = i % 3 === 0 ? 0 : (i % 2 ? .28 : -.28); if (bh > 1.2) B.box(0, by + .02, .275, w - .2, .3, .03, fg, { sides: 'ft' }); B.word(q.word, off0, by + (bh > 1.2 ? .46 : .2), .29, bh > 1.2 ? .74 : .66, tw, fg);
    if (off0) { const x = off0 > 0 ? -w / 2 + .42 : w / 2 - .42, yy = by + bh * .5; mascot(B, x, yy, .3, .3, i, fg); }
    // ---- in front of the glass: shelves to the ceiling, stands, things that hang. Trades differ in their pictures
    const back = { toy: P.shelf, pen: P.bins, ball: P.balls, party: P.hang, bag: P.hang, doll: P.pile, book: P.bins }[t], heap = { toy: P.pile, pen: P.bins, ball: P.balls, party: P.pile, bag: P.pile, doll: P.pile, book: P.shelf }[t];
    if (!q.shut) {
      B.part('open'); const m = max(1, round(w / 2)); B.face(0, 0, .055, w - .1, 2.5, '#2b2722');
      for (let k = 0; k < m; k++) { const bw = (w - .16) / m, x = -w / 2 + .08 + bw * (k + .5); B.face(x, .5, .07, bw, 1.85, '#e4ded2', cell(back, 0, 0, 1, 1)); }
      const gap = i % 2 ? 1 : -1, gw = .78, sw = w - gw - .16, sx = -gap * gw / 2, bz = .34 + (q.stand < .8 ? 0 : .16), sd = D - bz, h = t === 'pen' || t === 'book' ? .82 : .7;
      // the stand: a table that tips to the lane, cartons and crates before and under it
      B.quad([sx - sw / 2, h - .13, D], [sx + sw / 2, h - .13, D], [sx + sw / 2, h + .06, bz], [sx - sw / 2, h + .06, bz], '#4a4038'); const parts = max(1, round(sw / 1.15));
      for (let k = 0; k < parts; k++) {
        const a = sx - sw / 2 + sw * k / parts, b = a + sw / parts, u = r() * .25; B.quad([a, h - .06, D], [b, h - .06, D], [b, h + .17, bz], [a, h + .17, bz], '#ffffff', cell(k % 2 ? P.pile : heap, u, 0, u + .75, min(1, sd)));
        B.quad([a, h - .16, D + .015], [b, h - .16, D + .015], [b, h - .02, D + .015], [a, h - .02, D + .015], pick(['#e9e6dc', '#2f6fb0', '#c9c4b6', '#e8b92c']));
        // open boxes set up on the stand, higher towards the shop
        for (let e = 0; e < (sd > .75 ? 3 : 2); e++) { const bw = .26 + r() * .2, bd = .24 + r() * .1, u = (e + .5) / (sd > .75 ? 3 : 2), z = bz + .16 + (sd - .34) * u, x = a + .2 + r() * max(.05, b - a - .4), y0 = h + .15 - .23 * (z - bz) / sd, tall = .1 + r() * .16 * (1 - u * .5), v = r() * .5; B.box(x, y0, z, bw, tall, bd, pick(['#efece2', '#c9a678', '#2f6fb0', '#e8b92c', '#f3f1ea']), { top: cell(r() < .7 ? P.pile : P.shelf, v, v, v + .45, v + .4), front: r() < .45 ? cell(P.shelf, v, .2, v + .4, .4) : null }); }
        if (r() < .75) { const bh2 = .3 + r() * .16, bw = min(.62, sw / parts - .08); B.box((a + b) / 2, 0, D - .16, bw, bh2, .38, pick(CARTON), { topHex: r() < .6 ? undefined : '#6b5236', top: r() < .6 ? cell(P.pile, .1, .1, .6, .5) : null }); }
      }
      B.quad([sx - sw / 2, 0, D - .4], [sx + sw / 2, 0, D - .4], [sx + sw / 2, h - .1, D - .4], [sx - sw / 2, h - .1, D - .4], '#2a2622'); for (const s of [-1, 1]) B.quad([sx + s * sw / 2, 0, D - .4], [sx + s * sw / 2, 0, bz], [sx + s * sw / 2, h + .06, bz], [sx + s * sw / 2, h - .08, D - .4], '#5a5248');
      // hanging rows under the awning, a rack that turns, nets of balls
      const hang = (x, hw, hh, yy, z, p) => { B.face(x, yy, z, hw, hh, '#ffffff', cell(p, 0, 0, min(1, hw), 1)); B.rod([x - hw / 2, yy + hh, z], [x + hw / 2, yy + hh, z], .012, .012, 3, '#a9abad'); };
      if (t !== 'ball' && r() < .72) hang(sx, min(sw * .8, 1.7), .74, 1.62, bz + sd * .45, P.hang); if (t === 'toy' && r() < .4) hang(-sx, w * .5, .5, 1.98, min(R - .2, D + .1), P.hang);
      if (t === 'ball') for (let k = 0; k < 3; k++) ball(B, sx - sw * .3 + k * sw * .3, 1.75 + (k % 2) * .16, bz + sd * .5, .27, P.balls);
      if (t === 'doll' || t === 'bag') for (let k = 0; k < 4; k++) { const x = sx - sw * .36 + k * sw * .24; t === 'doll' ? plush(B, x, 1.62 + (k % 2) * .12, bz + sd * .6, pick(['#e8a0b4', '#f0d27a', '#8fc3dc', '#efe9dc', '#b48a62'])) : B.box(x, 1.5, bz + sd * .5, .3, .4, .16, pick(['#2f4f7f', '#b23a34', '#3f3f45', '#d9a441', '#6a8a5a']), { sides: 'flru' }); }
      if (i % 3 === 0) rack(B, sx + (gap > 0 ? -1 : 1) * (sw / 2 - .25), D + .28, off(LANE, ...at(B, sx, D + .28)) > GREEN + .55);
      if (i % 5 === 2) { const x = gap * (w / 2 - .32); B.box(x, 0, D - .05, .46, .62, .42, '#d8344a').box(x, .62, D - .05, .44, .52, .4, '#f3f1ea', { front: cell(P.balls, .05, .1, .85, .95), sides: 'flrt' }).box(x, .2, D + .17, .14, .14, .03, '#2a2a2a', { sides: 'ft' }); if (!spots.some(s => s.kind === 'capsule' && hypot(s.x - q.x, s.z - q.z) < 26)) { const p = B.to(x, 0, D + .75); spots.push({ kind: 'capsule', id: q.id, x: p[0], z: p[2] }); } }
      // the light over the goods
      for (let k = -1; k < 2; k += 2) { const x = k * w * .22, z = bz + sd * .4; B.rod([x, 2.36, z], [x, 2.44, z], .055, .03, 6, '#fff3d6', null, null, true); B.rod([x, 2.44, z], [x, 2.75, z], .006, .006, 3, '#2a2a2a'); }
      const m0 = B.to(gap * (w / 2 - gw / 2 - .04), 0, max(.42, D - .62)); if (i % 2 === 0 || w > 3.6) folk.push({ id: q.id, x: m0[0], y, z: m0[2], yaw: q.yaw, trade: 'goods', col: TEE[floor(r() * TEE.length)], work: i % 3 ? ['shelve', null, 'shelve', 'sit', 'call'] : ['shelve', 'till', null, 'call'] });
      const p = B.to(sx, 0, D + .7); if (i % 4 === 1) { spots.push({ kind: 'toys', id: q.id, x: p[0], z: p[2], trade: t }); } if (i % 3 === 1 && q.d > 2.5) { const g = B.to(sx + .3, 0, D + .5); folk.push({ id: 'guest-' + q.id, guest: true, x: g[0], y: ground(g[0], g[2]), z: g[2], yaw: q.yaw + Math.PI, trade: 'goods', age: i % 2 ? 34 + i % 9 : 11 + i % 5, work: [null, 'shelve', null] }); }
    }
    // ---- shut: a cover from the awning to the ground over the stand, or a shutter
    B.part(q.shut ? 'both' : 'shut'); const cover = pick(['#2f5fa8', '#6b4a34', '#2f5fa8', '#7f858a', '#3f6f5a']);
    if (i % 3) for (let k = 0, m = max(1, round(w / 1.6)); k < m; k++) { const a = -w / 2 + .1 + (w - .2) * k / m, b = a + (w - .2) / m; B.quad([a, 0, D], [b, 0, D], [b, 1.05, D - .08], [a, 1.05, D - .08], cover, cell(P.tarp)).quad([a, 1.05, D - .08], [b, 1.05, D - .08], [b, 2.4, .2], [a, 2.4, .2], shade(cover, .94), cell(P.tarp)); }
    else for (let k = 0, m = max(1, round(w / 2)); k < m; k++) B.face(-w / 2 + .05 + (w - .1) * (k + .5) / m, 0, .06, (w - .1) / m - .04, 2.5, i % 2 ? '#8f9a9c' : '#5f86a8', cell(P.shutter));
    B.part('both'); if (i % 4 === 3) for (let k = 0, n2 = 2 + i % 3; k < n2; k++) B.box(w / 2 - .46 + (k % 2) * .03, k * .33, D + .32, .48, .32, .4, CARTON[(i + k) % 4]);
    if (i % 9 === 4 && q.d > 3.2) truck(B, -w / 2 + .4, D + .22);
    const e = [[-w / 2 + .08, 0], [w / 2 - .08, 0], [w / 2 - .08, D], [-w / 2 + .08, D]].map(([a, b]) => { const p = B.to(a, 0, b); return [p[0], p[2]]; }); solids.push({ pts: e, top: y + 1.1 });
  });
  banner(B, ground, line); stripes(B, ground);
  return { B, solids, folk, spots, shops, at: { x: 3156, z: -566 }, name: 'dongdaemun-toy-street' };
}
const at = (B, x, z) => { const p = B.to(x, 0, z); return [p[0], p[2]]; };
/** a plain cartoon face as on the boards of the street: a disc with ears and eyes, invented */
function mascot(B, x, y, z, r, i, fg) {
  const hex = ['#f6d24a', '#f29ab2', '#8fd0e6', '#f3f1ea', '#a8d58a'][i % 5], n = 10, disc = (cx, cy, rr, h, d) => { for (let k = 0; k < n; k += 2) { const p = j => [cx + cos(j / n * 6.2832) * rr, cy + sin(j / n * 6.2832) * rr, z + d]; B.quad([cx, cy, z + d], p(k), p(k + 1), p(k + 2), h); } };
  disc(x - r * .72, y + r * .78, r * .36, hex, .004); disc(x + r * .72, y + r * .78, r * .36, hex, .004); disc(x, y, r, hex, .012); for (const s of [-1, 1]) B.face(x + s * r * .36, y + r * .02, z + .02, r * .16, r * .3, '#26221f'); B.face(x, y - r * .42, z + .02, r * .5, r * .12, i % 2 ? '#c0392b' : '#26221f');
}
function ball(B, x, y, z, r, p) { const n = 8, R = [[-1, 0], [-.6, .8], [0, 1], [.6, .8], [1, 0]]; for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const q = (a, b) => [x + cos(a / n * 6.2832) * R[b][1] * r, y + R[b][0] * r, z + sin(a / n * 6.2832) * R[b][1] * r]; B.quad(q(k + 1, j), q(k, j), q(k, j + 1), q(k + 1, j + 1), '#ffffff', cell(p, k / n, j / 4, (k + 1) / n, (j + 1) / 4)); } }
function plush(B, x, y, z, hex) { ball0(B, x, y + .1, z, .12, hex); ball0(B, x, y + .28, z, .1, hex); for (const s of [-1, 1]) { B.box(x + s * .075, y + .34, z, .05, .07, .03, shade(hex, .85), { sides: 'flrt' }); B.box(x + s * .035, y + .28, z + .095, .02, .025, .01, '#22201d', { sides: 'f' }); } }
function ball0(B, x, y, z, r, hex) { const n = 6, R = [[-1, 0], [-.3, .95], [.45, .9], [1, 0]]; for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) { const q = (a, b) => [x + cos(a / n * 6.2832) * R[b][1] * r, y + R[b][0] * r, z + sin(a / n * 6.2832) * R[b][1] * r]; B.quad(q(k + 1, j), q(k, j), q(k, j + 1), q(k + 1, j + 1), hex); } }
/** a wire rack that turns, full of small bags */
function rack(B, x, z, ok) { if (!ok) return; B.rod([x, 0, z], [x, 1.75, z], .015, .015, 4, '#b9bcbe'); B.box(x, 0, z, .44, .04, .44, '#8a8d8f'); const s = .17; for (const y of [.28, .96]) { B.face(x, y, z + s, .36, .66, '#ffffff', cell(P.hang, 0, 0, .34, .66)); B.side(x + s, y, z, .36, .66, 1, '#ffffff', cell(P.hang, .33, 0, .66, .66)); B.side(x - s, y, z, .36, .66, -1, '#ffffff', cell(P.hang, .66, .3, 1, .96)); } }
/** a folding hand truck leaning on the stand */
export function truck(B, x, z, hex = '#2f6fb0') { for (const s of [-.17, .17]) { B.rod([x + s, .1, z + .1], [x + s * .85, 1.15, z - .16], .016, .016, 4, hex); B.rod([x + s * 1.5 - .02, .1, z + .02], [x + s * 1.5 + .02, .1, z + .02], .1, .1, 8, '#1f2022', '#2a2b2d'); } B.rod([x - .15, 1.15, z - .16], [x + .15, 1.15, z - .16], .016, .016, 4, hex); for (const y of [.45, .8]) B.rod([x - .16, y, z + .1 - (y - .1) * .25], [x + .16, y, z + .1 - (y - .1) * .25], .01, .01, 3, hex); B.box(x, .03, z + .2, .38, .02, .24, '#9aa0a4', { sides: 'flrt' }); }
/** the banner over the entrance: two lines, the word 도매 in pink */
function banner(B, ground, line) {
  const q = line.at(8.5), yaw = atan2(-q.tx, -q.tz), y = ground(q.x, q.z); B.at(q.x, y, q.z, yaw).part('both');
  for (const s of [0, 1]) { const t = s ? -1 : 1, z = t * .02, f = (x, yy, w, h, hex, uv) => { const a = x - w / 2 * t, b = x + w / 2 * t; B.quad([a, yy, z * (uv ? 1.6 : 1)], [b, yy, z * (uv ? 1.6 : 1)], [b, yy + h, z * (uv ? 1.6 : 1)], [a, yy + h, z * (uv ? 1.6 : 1)], hex, uv); }; f(0, 4.35, 5.8, 1.15, '#d8e04a'); f(0, 5.5, 5.8, .34, '#1f8f9a'); W3(B, f, [['문구 완구', '#1f4f8f'], ['도매', '#e0356a'], ['종합시장', '#1f4f8f']], 4.46, .8, t); W3(B, f, [['동대문 문구 완구 시장 상인회', '#ffffff']], 5.54, .26, t); }
  for (const s of [-1, 1]) B.rod([s * 2.9, 5.84, 0], [s * 4.4, 6.5, 0], .008, .008, 3, '#3a3a3a').rod([s * 2.9, 4.35, 0], [s * 4.4, 4.1, 0], .008, .008, 3, '#3a3a3a');
}
function W3(B, f, parts, y, h, t) { const gap = h * .22, L = parts.map(p => wide(p[0]) * h), all = L.reduce((a, b) => a + b, 0) + gap * (parts.length - 1); if (all > 5.5) return W3(B, f, parts, y + h * (1 - 5.4 / all) / 2, h * 5.4 / all, t); let x = -all / 2; parts.forEach(([s, hex], i) => { f((x + L[i] / 2) * t, y, L[i], h, hex, word(s)); x += L[i] + gap; }); }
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
