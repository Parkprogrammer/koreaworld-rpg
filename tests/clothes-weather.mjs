// 시민 옷 철은 실황 체감온도로 (public/avatar/look.js seasonByTemp, 실황 없으면 달)
import assert from 'node:assert/strict';
import { citizenLook, seasonByTemp, seasonOf, TEMP_SEA } from '../public/avatar/look.js';

assert.equal(seasonByTemp(-3), 'w'); assert.equal(seasonByTemp(TEMP_SEA.w), 'm'); assert.equal(seasonByTemp(15), 'm'); assert.equal(seasonByTemp(28), 's');
const c = { uuid: 'u-1', age: 34, sex: 'f' };
const tops = sea => { const s = new Set(); for (let i = 0; i < 300; i++) s.add(citizenLook({ ...c, uuid: 'u' + i }, sea).top); return s; };
// 달을 주면 달 (예전 시험과 같은 값)
assert.deepEqual(citizenLook(c, { month: 1 }), citizenLook(c, { month: 12 }));
// 실황 체감 15도면 12월이라도 겨울옷이 아닌 봄가을 옷
const g0 = globalThis.__game;
globalThis.__game = { weather: { liveOn: true, feelsC: 15 } };
const warmDec = citizenLook(c, {}), mild = citizenLook(c, { month: 4 });
assert.equal(warmDec.top, mild.top, 'mild live day dresses like spring');
globalThis.__game = { weather: { liveOn: false, feelsC: 15 } };
const off = citizenLook(c, {}), monthNow = citizenLook(c, { month: new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1 });
assert.equal(off.top, monthNow.top, 'no live weather: month');
assert.equal(citizenLook(c, { tempC: 30 }).top, citizenLook(c, { month: 7 }).top);
globalThis.__game = g0;
assert.ok(tops({ month: 1 }).size > 2 && seasonOf(1) === 'w');
console.log('clothes-weather OK');
