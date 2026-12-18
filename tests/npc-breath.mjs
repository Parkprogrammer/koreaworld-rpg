// 추운 날 시민 입김: 기온 8도 밑에서 보이고 -4도에서 가장 짙음(추정), 숨 내쉬는 몫만 얼굴 앞에
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { breathK, BREATH, BR_EX } from '../public/npc/npc-places.js';
assert.equal(breathK(15), 0); assert.equal(breathK(BREATH[0]), 0); assert.equal(breathK(undefined), 0); assert.equal(breathK(NaN), 0);
assert.equal(breathK(2), .5); assert.equal(breathK(-4), 1); assert.equal(breathK(-15), 1);
assert.ok(BR_EX > .3 && BR_EX < .6);
const s = readFileSync(new URL('../public/npc/npc-places.js', import.meta.url), 'utf8');
assert.match(s, /br\.name = 'npc-breath'/);
assert.match(s, /breathK\(globalThis\.__game\?\.weather\?\.liveData\?\.tempC\)/, '게임 시각 기온');
assert.match(s, /\[pr\.br, nb\](?:, \[pr\.\w+, \w+\])*\]\)/, '매 프레임 수, 보임 갱신'); // 뒤에 유모차, 장바구니 끌개 메시가 더 올 수 있음
assert.match(s, /pr\.sc, pr\.br(?:, pr\.\w+)*\]\) \{ scene\.remove/, '정리');
assert.match(s, /me\?\.mode === 'walk' && me\.pos/, '플레이어 아바타도 걸을 때 입김');
console.log('npc-breath ok');
