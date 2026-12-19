// Validate the outdoor actions independently of WebGL and OS touch synthesis.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { nearbyActions } from '../public/ui/nearby.js';

const calls = [], station = { labelName: 'Central' }, pos = new Vector3();
const game = {
  st: { pos, car: { pos: new Vector3(6, 0, 0) } }, fleet: { currentSpec: {} },
  interact: {}, npc: {}, cj: { nearest() { return this.nearCar; } }, toggleCar: () => calls.push('own'),
  subway: { nearestStation: station, nearestDist: 42, toggleModal: on => calls.push(on) },
};
const prompts = {};
const doc = { querySelector: key => prompts[key], getElementById: key => prompts[key] };
const read = () => nearbyActions(game, doc);
function prompt(id, label) {
  return prompts[id] = {
    childNodes: [{ nodeName: 'KBD', textContent: 'E' }, { textContent: label }],
    textContent: label, style: { display: 'block' }, click: () => calls.push(id),
  };
}

assert.deepEqual(read(), []);
const metro = prompt('seoul-metro-prompt', 'Central');
metro.querySelector = () => ({ textContent: station.labelName });
assert.equal(read()[0].text, 'Central');
read()[0].run();
assert.deepEqual(calls, [true]);
game.subway.nearestDist = 8;
game.interact.current = { kind: 'subway', s: station, x: 0, z: 0, d: 8 };
const city = prompt('.ci-prompt', '🚇 Enter Central');
assert.deepEqual(read().map(a => a.text), ['Enter Central', '노선도']);
game.interact.current.x++;
assert.equal(read()[0].target, station);
read()[0].run();
assert.equal(calls.at(-1), '.ci-prompt');
game.subway.nearestDist = 46;
city.style.display = 'none';
assert.deepEqual(read(), []);

game.st.car.pos.x = 3;
game.npc.nearest = { x: 1, z: 0 };
const npc = prompt('npc-prompt', 'Mina');
npc.childNodes.push({ classList: { contains: key => key === 'np-sub' }, textContent: 'Artist' });
assert.deepEqual(read().map(a => a.text), ['Mina', '차 타기']);
read()[1].run();
assert.equal(calls.at(-1), 'own');
const car = prompt('cj-prompt', 'F  Enter car');
game.cj.nearCar = { motion: [0, 0, 0, 0, 2, 0, 0] };
const original = read()[1];
assert.equal(original.text, 'Enter car');
game.cj.nearCar = { motion: [0, 0, 0, 0, .5, 0, 0] };
original.run();
assert.equal(calls.at(-1), 'own', 'ignore delayed click on old vehicle');
read()[0].run();
assert.equal(calls.at(-1), 'cj-prompt');
car.style.display = 'none';
game.cj.busy = true;
assert.deepEqual(read().map(a => a.id), ['npc']);
console.log('[PASS] Nearby actions, station options, priority and delayed activation');
