// Mangwon and World Cup markets (public/markets/mangwon*.js): the shops keep off the side streets and off each other, the way through stays wide enough,
// every shop can be furnished from the sheets, everything on sale has a price, and nothing hangs in the way of heads.
import assert from 'node:assert/strict';
import { MOUTHS, SHOPS, frame, isOpen, shops } from '../public/markets/mangwon-plan.js';
import { buildRoof, mesher } from '../public/markets/mangwon-roof.js';
import { SHEETS, boardsOf, dress, place, stand } from '../public/markets/mangwon-shops.js';
import { BAG, MENU, dishOf } from '../public/markets/mangwon-eat.js';
import { maker } from '../public/markets/kit/build.js';
import { loadTable } from '../public/markets/kit/sheets.js';
const all = shops(), en = JSON.parse((await import('node:fs')).readFileSync('public/i18n/en.json', 'utf8'));
await Promise.all(SHEETS.map(loadTable));
assert.equal(all.length, Object.values(SHOPS).flat().length); assert.equal(new Set(all.map(q => q.id)).size, all.length); assert.ok(all.length > 150);
for (const id in MOUTHS) {
  const F = frame(id);
  for (const side of [1, -1]) {
    const row = all.filter(q => q.lane === id && q.side === side).sort((a, b) => a.s - b.s);
    row.forEach((q, i) => {
      const a = q.s - q.w / 2, b = q.s + q.w / 2; assert.ok(a > -1 && b < F.length + 1, q.id + ' beyond the end of the street');
      for (const [m, n] of MOUTHS[id][side === 1 ? 0 : 1]) assert.ok(b < m + .35 || a > n - .35, `${q.id} stands in a side street`);
      if (i) assert.ok(a > row[i - 1].s + row[i - 1].w / 2 - .12, `${q.id} overlaps its neighbour`);
      assert.ok(q.back - 1.5 > 1.5, `${q.id} leaves less than three metres to walk`);
    });
  }
}
let near = 0;
for (const q of all) {
  assert.ok(MENU[dishOf(q)] || BAG[q.trade], q.trade + ' sells nothing'); assert.ok(!/\d/.test(q.name), 'no numbers on a sign');
  const P = place(q, () => 0), who = stand(q, P), F = frame(q.lane);
  for (const far of [false, true]) for (const open of [true, false]) { const m = maker({ x: 0, y: 0, z: 0 }, SHEETS); dress(m, q, P, { far, open }); assert.ok(m.triangles > 0 && m.triangles < (far ? 1000 : 3600), `${q.id} ${q.trade}: ${m.triangles} triangles`); if (!far && open) near += m.triangles; }
  const c = F.at(q.s, 0), d = Math.hypot(who.x - c.x, who.z - c.z), e = Math.hypot(who.cx - c.x, who.cz - c.z); assert.ok(d < q.back && d > e, `${q.id}: the merchant stands behind the counter, the customer before it`);
}
assert.ok([10, 12, 15, 18].every(h => all.filter(q => isOpen(q, h, 3)).length > all.length * .8), 'open by day'); assert.ok(all.every(q => !isOpen(q, 3, 3)), 'shut at night');
assert.ok(all.filter(q => isOpen(q, 14, 1)).length < all.filter(q => isOpen(q, 14, 3)).length, 'some rest on Mondays');
assert.ok(boardsOf(all.map(q => ({ q, P: null }))).every(b => b.y > 2.6 && /^#[0-9a-f]{6}$/.test(b.bg) && b.text), 'boards hang over heads');
for (const id in MOUTHS) {
  const M = mesher([0, 0, 0]), R = buildRoof(M, id, () => 0), F = frame(id); assert.ok(M.triangles < 30000, `${id}: ${M.triangles}`);
  assert.ok(R.signs.length > 8 && R.signs.every(s => s.y > 2.7), 'signs of the market hang over heads');
  for (const [x, z] of R.posts) { let d = 1e9; for (let s = 0; s <= F.length; s += .5) { const c = F.at(s); d = Math.min(d, Math.hypot(c.x - x, c.z - z)); } assert.ok(d > 1.6, `${id}: a post ${d.toFixed(2)} m from the middle`); }
  for (const s of R.signs) if (/[가-힣]/.test(s.text)) assert.ok(en[s.text] || en[s.text.replace(/\s+/g, ' ')] || ['망원', '시장', '망원동', '월드컵', '월드컵시장'].includes(s.text), s.text + ' has no English');
}
for (const [n, , , , t] of Object.values(MENU)) assert.ok(en[n] && en[t], n + ' / ' + t); for (const [n, w] of Object.values(BAG)) assert.ok(en[n] && w >= 1000, n);
console.log(`ok Mangwon and World Cup markets: ${all.length} shops, ${Math.round(near / all.length)} triangles each from near`);
