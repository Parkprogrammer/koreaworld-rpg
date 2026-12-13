// 버스 정류장 쉘터 위 눈 (src/props/bus-stops.js SHELTER_SNOW): 땅, 벽, 나무와 같은 눈 값(tree-wind SNOW_U = streamer _px.uSnow)으로
// 지붕, 의자처럼 위를 보는 면을 하얗게. 헤드리스 봉천동 정류장 눈 모드 화면에서 지붕이 하얘지는 것 확인(/tmp 스크립트)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { SNOW_U } = await import('../src/tree-wind.js');
const { setWeatherPbr } = await import('../src/streamer.js');
setWeatherPbr(0, .7); assert.equal(SNOW_U.value, .7, 'one shared snow value');
setWeatherPbr(0, 0); assert.equal(SNOW_U.value, 0);
const bs = readFileSync(new URL('../src/props/bus-stops.js', import.meta.url), 'utf8');
assert.match(bs, /import \{ SNOW_U \} from '\.\.\/tree-wind\.js';/);
assert.match(bs, /s\.uniforms\.uSnow = SNOW_U;/);
assert.match(bs, /replace\('void main', 'uniform float uSnow;\\nvoid main'\)\.replace\('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n' \+ SHELTER_SNOW\)/);
assert.match(bs, /SHELTER_SNOW = 'diffuseColor\.rgb=mix\(diffuseColor\.rgb,vec3\(\.86,\.88,\.9\),uSnow\*\.6\*\(1\.-isKind\(1\.\)\)\*smoothstep\(\.55,\.9,dot\(normal,/);
assert.match(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'), /uSnow: SNOW_U/);
console.log('shelter-snow OK');
