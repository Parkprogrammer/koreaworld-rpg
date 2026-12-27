import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { openMarketDirectory } from '../public/journey/market-directory.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const data = JSON.parse(read('data/market-directory.json'));
const dict = JSON.parse(read('i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' },
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(read('i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const [name, district, locality] of data.rows) {
  for (const word of [name, ...district.split(' '), locality]) {
    if (word) assert.doesNotMatch(win.__i18n.en(word), /[가-힣]/, word);
  }
}
for (const [, key] of read('journey/market-directory.js').matchAll(/'([가-힣][^']+)'/g)) assert.ok(dict[key], key);

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.textContent = ''; }
  appendChild(child) { this.children.push(child); child.parent = this; }
  setAttribute(key, value) { this[key] = value; }
  replaceChildren() { this.children = []; }
  showModal() { this.open = true; }
  close() { this.open = false; this.onclose(); }
  remove() { this.parent.children = this.parent.children.filter(c => c !== this); }
  get value() { return this._value ?? (this.tag === 'select' ? this.children[0].value : ''); }
  set value(v) { this._value = String(v); }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
}
const body = new Element('body');
globalThis.document = { body, createElement: tag => new Element(tag), getElementById: id => body.all().find(e => e.id === id) };
globalThis.window = win;
const calls = [];
const options = {
  position: { x: 126.83038, z: 33.32272 }, toXZ: (lat, lon) => [lon, lat],
  mark: (...args) => calls.push(['mark', ...args]), travel: (...args) => calls.push(['travel', ...args]),
};
let signal;
globalThis.fetch = async (url, init) => {
  signal = init.signal;
  assert.ok(url.pathname.endsWith('/data/market-directory.json'));
  return { ok: true, json: async () => data };
};
const tag = name => body.all().filter(el => el.tag === name);
const button = label => tag('button').find(b => b.textContent === label);
for (const [action, label] of [['mark', '지도에 표시'], ['travel', '바로 이동']]) {
  await openMarketDirectory(options);
  await openMarketDirectory(options);
  assert.equal(tag('dialog').length, 1);
  assert.equal(tag('article').length, 6);
  assert.ok(body.all().every(e => !/[가-힣]/.test(e.textContent)));
  button(dict['다음']).onclick();
  assert.equal(tag('output')[0].textContent, '7 - 12 / ' + data.rows.length);
  tag('input')[0].value = '표선면';
  tag('form')[0].oninput();
  assert.equal(tag('article').length, 1);
  button(dict[label]).onclick();
  assert.deepEqual(calls.pop(), [action, 126.83038, 33.32272, '표선오일시장']);
  assert.equal(body.children.length, 0);
  assert.ok(signal.aborted);
}
globalThis.fetch = async () => ({ ok: false, status: 404 });
await openMarketDirectory(options);
assert.equal(tag('p')[0].textContent, dict['장날 자료를 불러오지 못했습니다.']);
button(dict['닫기']).onclick();
let resolve;
globalThis.fetch = () => new Promise(r => { resolve = r; });
const pending = openMarketDirectory(options);
button(dict['닫기']).onclick();
resolve({ ok: true, json: async () => data });
await pending;
assert.equal(body.children.length, 0);
console.log('[PASS] market directory UI, translation, navigation, failed load and teardown');
