// Exercise the real journey UI with township coordinates and the shipped projection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const element = () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: element, head: { appendChild() {} }, body: { appendChild() {} } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');

function start(x = 74206, z = 198508, expected = '거창 용암정 일원') {
  const prev = { x: 10, z: 10, label: 'previous' };
  const G = { map: { dest: prev } };
  const cd = createCityDiscovery({ G, toXZ });
  cd.tick(x, z);
  const { spot } = cd.mark();
  const pin = G.map.dest, city = cd.current;
  assert.equal(pin.label, expected);
  const at = t => cd.tick(x + t * (pin.x - x), z + t * (pin.z - z));
  return { G, cd, at, city, spot, pin, prev };
}

test('the pin survives a gap, backtracking and a second exit, then advances on rediscovery of the city', () => {
  const { G, cd, at, city, spot, pin } = start();
  for (const t of [.5, 0, .55]) {
    at(t);
    assert.equal(cd.current, t ? null : city);
    assert.equal(G.map.dest, pin);
    assert.ok(cd.hint().name.startsWith(pin.label));
    assert.ok(!cd.core.saved.spots[spot.id]);
  }
  const ev = at(1);
  assert.equal(ev.arrive, city);
  assert.equal(ev.first, false);
  assert.ok(ev.found.includes(spot));
  assert.equal(G.map.dest.label, cd.core.nextSpot(pin.x, pin.z).spot.name);
  assert.equal(at(1).found.length, 0);
});

test('the last discovery restores the original destination across a long gap', () => {
  const { cd, at, G, prev, pin } = start(105471, -55829, '설악산 대청봉');
  at(.1);
  assert.equal(cd.current, null);
  assert.equal(G.map.dest, pin);
  assert.ok(at(1).complete);
  assert.equal(G.map.dest, prev);
});

test('clearing the pin or replacing it with an identical pin is respected even at the target', () => {
  for (const clear of [true, false]) {
    const { at, G, pin } = start();
    const replacement = clear ? null : { ...pin };
    G.map.dest = replacement;
    at(.5);
    at(1);
    assert.equal(G.map.dest, replacement);
  }
});

test('an unrelated city, a distant exit, a teleport in a gap or returning to Seoul releases the pin', () => {
  for (const leave of [
    ({ cd }) => { const s = cd.core.cities.find(c => c.id === '부산').spots[0]; cd.tick(s.x, s.z); },
    ({ cd }) => cd.tick(-200000, 200000),
    ({ G, at }) => { G.st = { tpFrom: [74206, 198508, performance.now(), 'search'] }; at(.55); },
    ({ cd }) => cd.checkTrip(0, 0), // no regional tick in Seoul
  ]) {
    const run = start();
    run.at(.5);
    assert.equal(run.cd.current, null);
    leave(run);
    assert.equal(run.G.map.dest, run.prev);
    run.at(1);
    assert.equal(run.G.map.dest, run.prev);
  }
});
