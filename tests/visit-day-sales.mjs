import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGuide } from '../public/skywalks/guide.js';
import { createRental, PRICE } from '../public/beaches/rental.js';
import { read } from '../public/beaches/places.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const list = read(JSON.parse(fs.readFileSync(new URL('../public/data/country/beaches.json', import.meta.url))));
const beach = list.find(b => b.id === 'songjiho');
const before = [globalThis.__game, globalThis.__god, Date.now];
let date = Date.parse('2027-08-14T12:00:00+09:00');
const pos = { x: 0, y: 0, z: 0 };
const game = {
  st: { mode: 'walk', pos }, weather: { mode: 'clear' }, clockH: () => 12,
  manifest: { origin: { lat: 37, lon: 128, kx: 88000, kz: 111000 } },
};
try {
  globalThis.__game = game;
  Date.now = () => date;
  for (const id of ['beach', 'bridge']) {
    let won = 100000, charges = 0, saves = 0, messages = [], active = true;
    const price = id === 'beach' ? PRICE : 2000;
    globalThis.__god = { s: {}, sv() { saves++; } };
    game.toast = message => messages.push(message);
    let gate;
    game.ensureQuests = async () => {
      await gate;
      return { stats: () => ({ won }), addWon(n) { charges++; won += n; } };
    };
    const K = makeKit({ place: { id } });
    const rental = createRental({ K, b: beach, piece: () => active ? [0, 0] : null, hide() {} });
    const guide = createGuide(K, { len: 100, fee: price, form: true },
      { x: 0, z: 0, yaw: 0 }, [[0, 0, 3]]);
    const ask = () => {
      const out = [];
      if (id === 'beach') rental.near(0, 0, out);
      else guide.offers(0, 0, out);
      return out.find(o => o.label.includes('원')).run;
    };
    const buy = ask();
    const again = ask();
    await Promise.all([buy(), again(), buy()]);
    assert.equal(charges, 1, id);
    assert.equal(won, 100000 - price);
    assert.equal(saves, 1);
    await buy();
    assert.equal(charges, 1);
    date += 864e5;
    guide.step(1);
    messages = [];
    const cancel = async change => {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const payment = ask()();
      change();
      blocked.resolve();
      await payment;
      assert.deepEqual([charges, saves, messages.length], [1, 1, 0], id);
    };
    await cancel(() => { pos.x = 50; });
    pos.x = 0;
    await cancel(() => interruptVisitors(game.st));
    await cancel(() => { game.st.mode = 'drive'; });
    game.st.mode = 'walk';
    await cancel(() => { active = false; game.weather.mode = 'storm'; });
    active = true;
    game.weather.mode = 'clear';
    guide.step(1);
    await cancel(() => { date += 864e5; });
    guide.step(1);
    won = 0;
    await ask()();
    assert.equal(messages.length, 1);
    won = 100000;
    await ask()();
    assert.deepEqual([won, charges, saves], [100000 - price, 2, 2]);
    date += 864e5;
    guide.step(1);
    messages = [];
    {
      const blocked = Promise.withResolvers();
      gate = blocked.promise;
      const pending = ask()();
      rental.dispose();
      K.clear();
      blocked.resolve();
      await pending;
      assert.deepEqual([charges, saves, messages.length], [2, 2, 0]);
    }
  }
} finally {
  [globalThis.__game, globalThis.__god, Date.now] = before;
}
console.log('Daily board rental and bridge ticket charge once at the current counter');
