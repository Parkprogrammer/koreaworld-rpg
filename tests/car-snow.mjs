// 차 위 눈 (src/traffic/index.js uVSnow): 눈이 오거나 실황으로 쌓여 있으면 차 지붕, 보닛처럼 위를 보는 면을 하얗게. 브라우저에서 셰이더가
// 컴파일되고 값이 들어가는 것은 /tmp 확인 스크립트로 봄(헤드리스 서울 광화문, 눈 모드 uVSnow 0.75). 여기서는 연결만 확인
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(src, /const vSnowOf = \(W = globalThis\.__game\?\.weather\) => Mmin\(1, Mmax\(\+W\?\.snow \|\| 0, \+W\?\.snowCover \|\| 0\)\) \* \.75/);
assert.match(src, /s\.uniforms\.uNight = uNight; s\.uniforms\.uVSnow = uVSnow;/);
assert.match(src, /replace\('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n' \+ VSNOW_F\)\.replace\('void main', 'uniform float uVSnow;\\nvoid main'\)/);
assert.match(src, /uNight\.value = todN\(\); uVSnow\.value = vSnowOf\(\);/);
// 셰이더 조각: 법선과 뷰 공간 위쪽의 내적으로 위를 보는 면만
const f = src.match(/const VSNOW_F = '([^']+)'/)[1];
assert.match(f, /uVSnow\*smoothstep\(\.55,\.9,dot\(normal,normalize\(\(viewMatrix\*vec4\(0\.,1\.,0\.,0\.\)\)\.xyz\)\)\)/);
// 같은 식을 JS로: 맑음 0, 눈 오는 중 최대 .75, 그친 뒤 쌓인 눈도
const vSnowOf = W => Math.min(1, Math.max(+W?.snow || 0, +W?.snowCover || 0)) * .75;
assert.equal(vSnowOf({ snow: 0, snowCover: 0 }), 0); assert.equal(vSnowOf({ snow: 1 }), .75); assert.ok(Math.abs(vSnowOf({ snow: 0, snowCover: .4 }) - .3) < 1e-12); assert.equal(vSnowOf(null), 0);
console.log('car-snow OK');
