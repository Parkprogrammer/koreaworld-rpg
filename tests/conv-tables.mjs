// Convenience store outdoor tables (public/props-ext/conv-tables.js): which shops count as convenience stores
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isConv, CANOPY } from '../public/props-ext/conv-tables.js';

for (const n of ['CU', 'GS25', 'GS25마포한림', '세븐일레븐', '이마트24 망원점', '미니스톱', '행복편의점']) assert.ok(isConv(n), n);
for (const n of ['세븐스타코인노래연습장', '엄마손마트', '망원동약국', 'CUBE 카페', '', null]) assert.ok(!isConv(n), String(n));
assert.equal(CANOPY.length, 4);
const src = fs.readFileSync(new URL('../public/props-ext/conv-tables.js', import.meta.url), 'utf8');
assert.ok(/estimate/.test(src) && /no chain print/.test(src), 'estimate and plain parasol noted');
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('cvt?.dispose()'));
console.log('conv-tables: PASS');
