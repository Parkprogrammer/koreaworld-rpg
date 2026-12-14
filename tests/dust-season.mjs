// 미세먼지 계절관리제 소식(public/news/news.js, events.json dustSeason): 12~3월 평일에만, 운행 제한 시도마다 한 건
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { dayEvents } from '../public/news/news.js';

const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8'));
const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const at = s => Date.parse(s + '+09:00');
const ds = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'dseason');

const wd = ds('2026-12-14T09:00'); // 월요일
assert.deepEqual(wd.map(e => e.sd).sort(), [...J.dustSeason.sd].sort(), '시도마다 한 건');
assert.equal(wd[0].s, at('2026-12-14T06:00')); assert.equal(wd[0].t, at('2026-12-14T21:00'));
assert.ok(wd.find(e => e.sd === '부산').b.includes('부산'));
assert.equal(ds('2026-12-13T09:00').length, 0, '일요일');
assert.equal(ds('2026-12-25T09:00').length, 0, '성탄절');
assert.equal(ds('2027-03-31T09:00').length, J.dustSeason.sd.length, '3월 31일 수요일');
assert.equal(ds('2027-04-01T09:00').length, 0, '4월');
assert.equal(ds('2026-11-30T09:00').length, 0, '11월');
assert.ok(!J.dustSeason.sd.includes('강원') && !J.dustSeason.sd.includes('제주'));
const T = J.t.dseason; assert.ok(en[T[1]] && en[T[2]], 'en');
console.log('dust-season OK');
