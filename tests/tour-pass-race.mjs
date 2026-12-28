// A saved district is already in progress while its route module is still loading.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { districtRows } from '../public/journey/district-tour-data.js';

const events = [];
globalThis.mockPass = {
  active: true,
  open() { events.push('open'); },
  stop() { events.push('stop'); this.active = false; },
  step() { events.push('step'); },
};
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== './regional-pass/index.js') return next(specifier, context);
    events.push('load');
    return { shortCircuit: true, url: 'data:text/javascript,export function connect(){return globalThis.mockPass}' };
  },
});
const element = () => ({ style: {}, classList: { add() {}, remove() {}, contains: () => false },
  dataset: {}, appendChild() {}, setAttribute() {} });
globalThis.document = { head: element(), body: element(), createElement: element, getElementById: () => null };
globalThis.setInterval = () => ({ unref() {} });
const entry = { id: 'district:' + districtRows()[0][0], got: [0] };
const { createCityDiscovery, STORE_KEY } = await import('../public/journey/city-discovery.js');
function game(save) {
  globalThis.localStorage = { getItem: k => k === STORE_KEY ? JSON.stringify(save) : null, setItem() {} };
  const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
  return createCityDiscovery({ toXZ, G: { map: {} } });
}

const resumed = game({ tour: { active: entry }, passTrip: { id: 'prior' } });
assert.ok(resumed.tour.pending);
await resumed.tour.restore();
assert.equal(resumed.tour.active.id, entry.id);
assert.deepEqual(events, [], 'cold restore must not request the pass module');

const cd = game({});
const open = cd.tourCard(0, 0).btns[0][1];
const opening = open();
// A save import wins the race while connect() is still outstanding.
cd.tour.saved.active = structuredClone(entry);
await opening;
assert.deepEqual(events, ['load', 'stop'], 'a late pass cannot open over a pending tour');
assert.equal(cd.tour.active, null);
assert.ok(cd.tour.pending);
const restoring = cd.tour.restore();
cd.checkTour(0, 0);
await restoring;
assert.equal(cd.tour.active.id, entry.id);
cd.checkTour(0, 0);
assert.deepEqual(events, ['load', 'stop'], 'no pass step while pending or restored');

cd.stopTour();
await open();
globalThis.mockPass.active = true;
cd.checkTour(0, 0);
assert.equal(cd.startTour('invalid'), null);
assert.deepEqual(events.slice(2), ['open', 'step'], 'invalid start must preserve the pass');
assert.ok(cd.startTour(cd.tour.tours[0].id));
assert.deepEqual(events.slice(2), ['open', 'step', 'stop']);
hooks.deregister();
console.log('[PASS] pending district restore and regional pass exclusion');
