// 수업 시간에는 아이가 거리에 드묾(public/npc/core.js inClass, setSchoolDay, KIDS_AT_SCHOOL; npc.js가 생활 요일과 방학으로 알려 줌)
// Run: node tests/kids-in-class.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const C = await import('../public/npc/core.js');
const T = JSON.parse(fs.readFileSync(new URL('../public/data/npc/templates.json', import.meta.url), 'utf8'));
C.setNpcTemplates?.(T);
const kids = C.getNpcTemplates().ar.filter((k, i) => +'001123344'[i] === 3), d = '마포구';
const kw = h => { const w = C.getDistrictCrowdWeights(d, h, 'clear', ''); return kids.reduce((t, k) => t + w[k], 0); };
C.setSchoolDay(() => false); const off11 = kw(11), off16 = kw(16);
C.setSchoolDay(() => true); const on11 = kw(11), on16 = kw(16), on8 = kw(8);
assert.ok(off11 > 0, 'kids out at 11 on a day off');
assert.ok(on11 <= off11 * 0.4 && on11 < off11, `in class at 11: ${on11} vs ${off11}`);
assert.equal(on16, off16, 'after school same as a day off'); assert.equal(on8, kw(8), 'morning walk to school');
assert.equal(C.inClass(9.5), true); assert.equal(C.inClass(13.6), false); assert.equal(C.inClass(8.9), false);
const r = C.expandMultiGenRoster([], { todHour: 11, weather: 'clear', limit: 20 }); assert.ok(Array.isArray(r));
C.setSchoolDay(() => false); assert.equal(C.inClass(10), false);
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(src, /setSchoolDay\(\(\) => \{ const w = weekday\(\); return w >= 1 && w <= 5 && !breakNow\(\); \}\)/);
console.log(`[PASS] kids in class: street kids weight at 11:00 ${on11} on a school day vs ${off11} on a day off; 16:00 ${on16}`);
