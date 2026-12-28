import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regions } from '../public/journey/rural/places.js';
import { piers } from '../public/journey/islands/piers.js';
import { decode } from '../public/journey/trails/line.js';
import { buildIndex, offset, planStore } from '../public/journey/regional/plan.js';
import { shorter } from '../public/journey/regional/shorter.js';

const read = name => JSON.parse(readFileSync('public/data/trails/' + name + '.json'));
const { rows } = read('catalog');
const index = buildIndex(regions, piers, rows);
const signal = new AbortController().signal;
const rural = key => index.get('rural:' + key);
const route = ['wando','yanggu','haenam','hongcheon'].map(rural);
const ids = stops => stops.map(s => s.id);
const result = await shorter(route, rows, signal);
assert.deepEqual(result.stops, [route[0], route[2], route[1], route[3]]);
assert.ok(result.before - result.after > 700000);
assert.equal(await shorter(result.stops, rows, signal), null);
let raw = JSON.stringify(ids(route));
const storage = {getItem:() => raw, setItem:(_, value) => {raw = value;}};
const plan = planStore('one', storage);
plan.read();
assert.equal(plan.edit('reorder', ids(route).reverse()), 'invalid');
assert.equal(plan.edit('reorder', ids([route[0],route[2],route[2],route[3]])), 'invalid');
assert.equal(plan.edit('reorder', ids(result.stops)), 'saved');
raw = JSON.stringify(ids(route));
assert.equal(plan.edit('reorder', ids(result.stops)), 'conflict');
assert.deepEqual(plan.read(), ids(route));

// Independent brute-force check of all 720 interior orders for each group.
function cheapest(from, remaining, to) {
  if (!remaining.length) return offset(from,to).distance;
  return Math.min(...remaining.map((p, i) => offset(from,p).distance +
    cheapest(p, remaining.filter((_, j) => j !== i), to)));
}
const markets = Object.keys(regions).map(rural);
for (let i = 0; i < markets.length; i += 7) {
  const sample = [...markets, ...markets].slice(i, i+8);
  const best = cheapest(sample[0], sample.slice(1,-1), sample[7]);
  const actual = await shorter(sample, rows, signal);
  const ordered = actual?.stops || sample;
  const total = ordered.slice(1).reduce((d, p, j) => d + offset(ordered[j], p).distance, 0);
  assert.ok(Math.abs(total - best) < (actual ? .001 : 100));
}
const cargo = [rural('wando'), index.get('islands:wando'), index.get('islands:cheong')];
const trip = [rural('yanggu'), ...cargo, rural('hongcheon'), rural('haenam')];
const moved = await shorter(trip, rows, signal);
assert.deepEqual(moved.stops, [trip[0], trip[4], ...cargo, trip.at(-1)]);

// Each surveyed trail has a different exit. Compare the two legal
// orders independently, measuring from there rather than the trailhead.
const packs = new Map();
function survey(row) {
  if (!packs.has(row.pack)) packs.set(row.pack, read('pack-' + row.pack));
  return decode(row, packs.get(row.pack).paths[row.key]);
}
let changed = 0;
for (const row of rows) {
  const stage = index.get('trails:' + row.key);
  const exit = survey(row).points.at(-1);
  const [a,b,,d] = route;
  const before = offset(a,b).distance + offset(b,stage).distance + offset(exit,d).distance;
  const after = offset(a,stage).distance + offset(exit,b).distance + offset(b,d).distance;
  const option = await shorter([a,b,stage,d], rows, signal, survey);
  assert.equal(!!option, before - after >= 100);
  if (option) {
    changed++;
    assert.ok(Math.abs(option.after - after) < .001);
    assert.ok(Math.abs(option.before - before) < .001);
  }
}
const first = rows.find(r => r.parts > 1 && r.part === 1);
const pair = [1,2].map(part => index.get('trails:' + first.key.slice(0,-1) + part));
assert.equal(await shorter([route[0], ...pair, route[3]], rows, signal, survey), null);
const abort = new AbortController();
await assert.rejects(shorter([route[0],pair[0],route[2],route[3]], rows, abort.signal, row => {
  abort.abort();
  return survey(row);
}), {name:'AbortError'});
console.log('Itinerary order', {markets:markets.length, stages:rows.length, changed});
