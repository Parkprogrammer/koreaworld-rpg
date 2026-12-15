// 횡단보도 그늘막: 폭염 대책 기간(5~9월, 추정)에만 펴고, 접힌 철엔 숨겨 '그늘막 아래 쉬기'도 안 뜸
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8');
const line = src.match(/^const SHADE_MONTHS = .*$/m)?.[0];
assert.ok(line, 'SHADE_MONTHS 정의');
const shadeOn = new Function(line.replace(/^const /, 'const ') + '\nreturn shadeOn;')();
for (let m = 1; m <= 12; m++) assert.equal(shadeOn(m), m >= 5 && m <= 9, `달 ${m}`);
// 매 프레임 보임 설정에서 그늘막 메시만 철을 봄
assert.match(src, /shI = meta\.files\.indexOf\('seoul-crosswalk-shade'\)/);
assert.match(src, /m\.visible = !low && m\.count > 0 && \(i != shI \|\| shOpen\)/);
assert.match(src, /shOpen = shadeOn\(gm\) && !shadeWindy\(W\)/);
const wl = src.match(/^const SHADE_WIND = .*$/m)?.[0];
const shadeWindy = new Function(wl + '\nreturn shadeWindy;')();
assert.ok(!shadeWindy({ mode: 'clear', liveOn: true, liveData: { windSpeedMs: 4 } }), '약한 바람은 폄');
assert.ok(shadeWindy({ mode: 'clear', liveOn: true, liveData: { windSpeedMs: 9 } }), '센 바람은 접음');
assert.ok(!shadeWindy({ mode: 'clear', liveOn: false, liveData: { windSpeedMs: 9 } }), '실황 아닐 땐 기본 풍속값을 안 봄');
assert.ok(shadeWindy({ mode: 'storm' }) && !shadeWindy(undefined), '고른 폭풍');
assert.match(src, /G\?\.month \?\? new Date\(Date\.now\(\) \+ 9 \* 36e5\)\.getUTCMonth\(\) \+ 1/);
// 상호작용은 보이는 메시만 고르므로 접힌 철엔 그늘막 쉬기가 없음
const { streetPropsNear } = await import('../public/interact/city-interact.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
assert.ok(J.slots.some(s => s[0] == 'seoul-crosswalk-shade'), '그늘막 슬롯');
const shade = J.slots.find(s => s[0] === 'seoul-crosswalk-shade');
const placement = { count: 1, instanceMatrix: { array: [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] } };
for (const visible of [false, true]) {
  const out = [];
  streetPropsNear([shade], () => ({ ...placement, visible }), 0, 0, out);
  assert.equal(out.length, Number(visible), 'only an open shade is usable');
}
console.log('shade-season ok');
