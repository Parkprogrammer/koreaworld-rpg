// Hanbok rental: prices, how long a set stays on, whose body it is on, the saved avatar, and visitors round the palaces.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as R from '../public/visit/hanbok-core.js';
import { lookFrom } from '../public/people/wardrobe.js';

const H = 36e5, now = Date.UTC(2026, 11, 24, 3), kept = {};
// every set can be worn: the pieces exist for that body, and its look is that outfit and nothing else
for (const s of R.SETS) {
  for (const p of [...s.wear, s.shoes]) assert.ok(existsSync(new URL(`../public/people-packs/${p.split(' ')[0]}-${s.sex}.kpl`, import.meta.url)), `${p} for ${s.sex}`);
  for (const top of ['king', 'spacesuit', 'casual2']) { const mine = { body: s.sex, version: 2, ...(s.sex === 'm' && { head: `m-${top}-head`, top: `m-${top}-top` }), acc: { back: ['backpack', '#222222'], hat: ['cap', '#222222'], glasses: ['round', '#222222'] }, colors: { hair: '#222222' } }, before = JSON.stringify(mine), look = lookFrom(R.under(mine), { gear: { outfit: R.outfitOf(s) } });
    assert.equal(JSON.stringify(mine), before, 'the saved avatar is not touched'); assert.deepEqual(look.wear.map(w => w.name), s.wear.map(w => w.split(' ')[0])); assert.equal(look.shoes.name, 'gomusin'); assert.ok(!look.costume);
    assert.deepEqual(look.props.map(p => p.name).filter(n => !/^beard/.test(n)), ['glasses-round'], 'glasses stay, bag, cap and armour do not'); assert.equal(look.hair.colour, 0x222222); }
}
assert.ok(R.fits('f').length >= 4 && R.fits('m').length >= 2 && R.fits('f').some(s => s.warm) && R.fits('m').some(s => s.warm));
// prices and hours
assert.deepEqual(R.HOURS.map(h => R.price(h)), [15000, 20000, 35000]); assert.equal(R.price(2, R.setOf('warm-m')), 20000); assert.equal(R.lasts(2, 12), 2); assert.equal(R.lasts(0, 10), 10); assert.equal(R.lasts(0, 19), 4); assert.ok(R.isOpen(9) && !R.isOpen(20) && !R.isOpen(3));
// rented, worn by one body only, over by itself
R.rent(kept, { set: 'rose', hours: 2, h: 12, sex: 'f', body: 'me', now }); assert.equal(kept.on, now + 2 * H); assert.equal(R.worn(kept, 'me', now + H).id, 'rose'); assert.equal(R.worn(kept, 'someone', now), null); assert.equal(R.worn(kept, 'me', now + 2 * H), null);
assert.equal(R.settle(kept, 'me', now + H), false); assert.equal(R.settle(kept, 'someone', now + H), true); assert.equal(kept.on, 0); assert.equal(R.worn(kept, 'me', now), null); assert.equal(R.settle(kept, 'me', now), false); assert.equal(R.settle(undefined, 'me', now), false);
R.rent(kept, { set: 'indigo', hours: 4, h: 12, sex: 'm', body: 'me', now }); assert.equal(kept.n, 2); assert.ok(R.giveBack(kept) && !R.giveBack(kept));
// visitors: many in the palace, some in Bukchon, none elsewhere or at night, the same person always the same
const share = (x, z, sex, age, h) => { let n = 0; for (let i = 0; i < 4000; i++) if (R.passer('citizen-' + i, sex, age, x, z, h)) n++; return n / 4000; };
assert.ok(Math.abs(share(-100, -1400, 'f', 24, 13) - .62) < .04); assert.ok(share(-100, -1400, 'm', 24, 13) < .36); assert.ok(share(-100, -1400, 'f', 70, 13) < .1); assert.ok(share(400, -1600, 'f', 24, 13) < .3); assert.equal(share(3000, 2000, 'f', 24, 13), 0); assert.equal(share(-100, -1400, 'f', 24, 23), 0);
assert.deepEqual(R.passer('citizen-3', 'f', 20, -100, -1400, 13), R.passer('citizen-3', 'f', 20, -90, -1300, 11));
// the body and the street really read these rules,
const text = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'); assert.match(text('people/player.js'), /hanbok-core\.js/); assert.match(text('people/street.js'), /passer\(/); assert.ok(!/[\u2013\u2014\u00b7]/.test(text('visit/hanbok.js') + text('visit/hanbok-core.js')));
// the shops: four, each within 80 m of a real rental shop of the shop data, so that nobody finds one where there are none
const { SHOPS } = await import('../public/visit/hanbok.js'); assert.equal(SHOPS.length, 4); const real = [];
for (let a = -2; a < 3; a++) for (let b = -4; b < 0; b++) { const f = new URL(`../public/chunks/s_${a}_${b}.json`, import.meta.url); if (existsSync(f)) for (const s of JSON.parse(readFileSync(f, 'utf8'))) if (/한복/.test(s[4])) real.push(s); }
for (const s of SHOPS) assert.ok(real.some(q => Math.hypot(q[0] - s.x, q[1] - s.z) < 80), `a rental shop near ${s.x}, ${s.z}`);
// A rotated shop. Walk to the rack, a payment card and the return slot.
{
  const THREE = await import('three'), { makeKit } = await import('../public/visit/kit.js'), { create } = await import('../public/visit/hanbok.js');
  const scene = new THREE.Scene(), shop = SHOPS[1], pos = new THREE.Vector3(shop.x, 0, shop.z);
  const old = [globalThis.__game, globalThis.__god, globalThis.document];
  const ctx = new Proxy({}, { get:(o,k) => o[k] ?? (() => {}) });
  const K = makeKit({ THREE, scene, place:{ id:'hanbok' } });
  try {
    globalThis.document = { createElement:() => ({ getContext:() => ctx }) };
    globalThis.__god = { s:{}, sv() {} };
    globalThis.__game = { st:{ pos, yaw:0, mode:'walk' }, heightAt:() => 0, surfaceAt:() => 0, avatar:{ profile:{ body:'f' } } };
    K.person = async () => null; K.pay = async () => true;
    const m = create(K); assert.equal(m.destination(), null); m.step(.6);
    for (let i = 0; i < 12 && !m.shops[1].mesh; i++) await new Promise(r => setTimeout(r, 8));
    const follow = (hour, pattern) => {
      K.hour = () => hour; m.step(.6);
      const goal = m.destination(), out = []; assert.match(goal.label, pattern);
      pos.set(goal.x, 0, goal.z); m.near(pos.x, pos.z, out);
      assert.ok(out.some(q => q.label === goal.label && q.d <= q.r));
      return out[0];
    };
    follow(8, /9시/);
    await follow(12, /꺼내기/).run(); assert.ok(m.held);
    await follow(12, /2시간 빌리기/).run(); assert.ok(m.wearing);
    follow(12, /한복 돌려주기/); follow(21, /반납함/);
    m.dispose(); assert.equal(m.destination(), null);
  } finally {
    K.clear(); [globalThis.__game, globalThis.__god, globalThis.document] = old;
  }
}
console.log(`visit-hanbok ok: ${R.SETS.length} sets, ${R.HOURS.map(h => R.price(h)).join(' / ')} won`);
