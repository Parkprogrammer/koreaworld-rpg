import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import {sheets} from '../public/ui/atlas-sheets.js';
import {fields} from '../scripts/atlas-poi/normalize.mjs';
import {coverage, projectDistricts} from '../scripts/atlas-audit/coverage.mjs';
import {readDirectory} from '../scripts/atlas-audit/directory.mjs';

const json = file => JSON.parse(readFileSync(file));
const folder = 'public/data/atlas-poi';
const files = readdirSync(folder).filter(file => file.endsWith('.json')).sort();
assert.deepEqual(files, [...sheets].map(key => key + '.json').sort(), 'Missing or unreachable atlas shard');
for (const file of files) {
  const rows = json(folder + '/' + file);
  assert.ok(rows.length <= 128, 'Excess labels in ' + file);
}
const {issues, nearby, baseline, additions, shards} =
  readDirectory('public/data/regional-names.json', folder, 12 * 1024);
assert.deepEqual(issues, []);
assert.deepEqual(nearby, []);
assert.deepEqual(new Set(additions.map(row => row[1])), new Set([...Object.keys(fields), 'heritage']));
for (const [name, , x, z] of additions) {
  assert.ok(Number.isInteger(x) && Number.isInteger(z), name);
  assert.doesNotMatch(name, /[\u0000-\u001f\ufffd]/);
}

// Reference point proximity only. A district boundary can cross this radius.
const points = projectDistricts(json('data/gov/korea-sigungu-2025.json'), json('public/chunks/manifest.json'));
const {destinations} = coverage(points, baseline, additions, 10000);
for (const group of [destinations.nonSeoul, destinations.counties]) {
  assert.ok(group.locations > 0);
  assert.equal(group.after, group.locations, JSON.stringify(destinations.remaining.slice(0, 5)));
}

// As in i18n-names-en.mjs, run the actual client translator with a local dictionary.
const window = {__i18nStrict: false};
const context = vm.createContext({
  window, URL,
  document: {documentElement: {lang: 'en', nodeType: 0}, baseURI: 'http://localhost/'},
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
  fetch: async () => ({ok: true, json: async () => json('public/i18n/en.json')})
});
vm.runInContext(readFileSync('public/i18n/i18n.js', 'utf8'), context);
await window.__i18n.enable();
const bad = [];
for (const [name] of additions) {
  const en = window.__i18n.place(name);
  const outside = en.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
  if (!en.trim() || /[가-힣]/.test(outside) || (/[가-힣]/.test(en) && !/[a-z]{2}/i.test(outside)))
    bad.push([name, en]);
}
assert.equal(bad.length, 0, JSON.stringify(bad.map(([name]) => name)));
console.log('[PASS] Regional POIs', additions.length, 'English labels,', shards.files,
  'shards, largest', shards.largest.bytes, 'bytes, county reference points covered', destinations.counties.after);
