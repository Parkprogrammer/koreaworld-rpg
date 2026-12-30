import assert from 'node:assert/strict';
import { piers } from '../public/journey/islands/piers.js';
import { returnView } from '../public/journey/islands/return-view.js';
import { alightingGuide, alightingGuides } from '../public/journey/islands/transfer-guide.js';

assert.equal(alightingGuide({ from: 'jeju', to: 'seong' }), null);
assert.deepEqual(alightingGuide({ from: 'jeju', to: 'seong', land: true }), { kind: 'bus', stop: 'seong' });
assert.deepEqual(alightingGuides([
  { from: 'jeju', to: 'seong' },
  { from: 'seong', to: 'udo', land: true },
  { from: 'udo', to: 'udo2', land: true },
]), [
  { kind: 'bus', stop: 'udo' },
  { kind: 'bus', stop: 'udo2' },
]);
assert.deepEqual(alightingGuides(null), []);
// Compare three routes to Wando at the same hour. Only the route
// from Udo reaches its first bus by ferry.
function notices(from) {
  const rows = [];
  const ctx = {
    t: key => key, position: () => piers[from].hall ?? piers[from],
    now: () => new Date(2026, 0, 1, 8),
  };
  const write = (value, row) => row?.push(value);
  returnView({ kind: 'home' }, ctx, {
    title() {}, button() {}, text: write, note: write,
    group() { const row = []; rows.push(row); return row; },
  }, {}, { name: id => id });
  const route = rows.find(row => row[0] === 'wando');
  assert.ok(route, from);
  return route.filter(line => line.includes('연계버스'));
}
const jeju = '연계버스 하차 안내: jeju';
assert.deepEqual(notices('seong'), [jeju]);
assert.deepEqual(notices('sani'), ['연계버스 하차 안내: unjin', jeju]);
assert.deepEqual(notices('udo'), [jeju, '하선 후 연계버스 정류장으로 이동하세요.']);

console.log('Island transfer alighting guides passed');
