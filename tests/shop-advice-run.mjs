// 부동산, 학원 상담을 실제 city-interact로 눌러 보기 (가짜 DOM, transit-transfer.mjs 틀)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createCityInteract } from '../public/interact/city-interact.js';

const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
  appendChild(el) { this.children.push(el); el.parentNode = this; }, append() {}, prepend() {},
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; }, addEventListener() {}, setAttribute() {},
});
const D = globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis, createElement: element, body: element(), head: element(), getElementById: () => null, addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { window: globalThis, location: { search: '' }, addEventListener() {}, dispatchEvent() {}, fetch: async url => new Response(fs.readFileSync(url)), requestAnimationFrame() {}, cancelAnimationFrame() {} });
globalThis.__game = { hour: 12, weekday: 3 };
globalThis.__game = { hour: 14, weekday: 3 };
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, yaw: 0 };
const toasts = [], wallet = { stats: () => ({ won: 1e5 }), addWon() {} };
let gu = '마포구';
const ci = await createCityInteract({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => null, toast: t => toasts.push(t), toLL: () => [37.5, 127], guAt: () => gu, quests: async () => wallet, traffic: () => ({ agents: [] }), streamer: { nearestRoad: () => null }, subway: () => ({ toggleModal() {} }) });
const all = (cls, el = D.body) => el.children.flatMap(e => e.className === cls ? [e] : all(cls, e));
const press = async c => { await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, ...c }); const rows = all('ci-row'); assert.ok(rows.length, 'rows ' + c.name); await rows[0].onclick(); return toasts.at(-1); };
assert.match(await press({ sk: 'realty', name: '신촌부동산', cat: 4, icon: '🏠' }), /약 64만 원/);
gu = '강남구'; assert.match(await press({ sk: 'realty', name: '역삼부동산', cat: 4, icon: '🏠' }), /약 93만 원/);
assert.equal(await press({ sk: 'acad', name: 'OO수학학원', cat: 3, icon: '✏️' }), J.t.acadCost);
assert.equal(await press({ sk: 'dojo', name: 'OO태권도', cat: 3, icon: '🥋' }), J.t.dojoCost);
// 문 닫은 날 안내: 대형마트 둘째 일요일(2026-12-13), 도서관 월요일(12-14), 동네 마트는 엶
{
  const realNow = Date.now, text = () => all('ci-sub').map(e => e.textContent).join(' | ');
  delete globalThis.__game.weekday;
  const at = async (t, c) => { Date.now = () => t; await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, cat: 1, icon: '🛒', ...c }); return text(); };
  const sun = Date.UTC(2026, 11, 13, 5), mon = Date.UTC(2026, 11, 14, 5);
  assert.match(await at(sun, { sk: 'mart', name: '이마트 신촌점' }), /의무휴업/);
  assert.doesNotMatch(await at(sun, { sk: 'mart', name: '행복마트' }), /의무휴업|휴무/);
  assert.match(await at(mon, { sk: 'lib', name: '마포구립도서관' }), /정기 휴무/);
  Date.now = realNow; globalThis.__game.weekday = 3;
}
console.log('shop-advice-run OK');
process.exit(0);
