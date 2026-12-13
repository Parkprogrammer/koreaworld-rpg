// 지방 식당 값(city-interact.js MEAL_BY, mealWon): 지방 모드면 그 시도 외식 물가 비(kr-life-economy.js mealIdx / 서울, 추정)를 곱한다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REGIONS, scaleMealPrice } from '../public/lib/kr-life-economy.js';
const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const mb = src.match(/const MEAL_BY = ([^\n]+);\n/); assert.ok(mb);
const MEAL_BY = new Function('REGIONS', 'return ' + mb[1])(REGIONS);
const mw = src.match(/mealWon = (n => [^;]+);/); assert.ok(mw);
const won = (sd, n) => new Function('mk', 'return ' + mw[1])(MEAL_BY[sd] ?? 1)(n);
assert.equal(MEAL_BY['서울'], 1); assert.equal(MEAL_BY['서울 강남권'], undefined);
// 1. 휴대폰 생활비(scaleMealPrice)와 같은 값: 서울 9,000원 메뉴가 시도마다
for (const r of Object.values(REGIONS)) if (r.id !== 'national' && r.id !== 'gangnam') assert.equal(won(r.label, 9000), scaleMealPrice(9000, r), r.label);
// 2. 부산, 광주, 전북은 서울보다 싸거나 같다 (제주는 관광지라 더 비쌈)
for (const sd of ['부산', '광주', '전북']) assert.ok(won(sd, 9000) <= 9000, sd);
// 3. 서울 모드(시도 없음)는 그대로, 메뉴판 안내도 서울 문구
assert.equal(won(null, 9000), 9000);
assert.match(src, /\[mk === 1 \? T\.boardSub : T\.boardSubKr,/); assert.ok(J.t.boardSubKr.includes('추정'));
assert.match(src, /board = J\.board\?\.\[k\] && J\.board\[k\]\.map\(\(\[n, pr, \.\.\.r\]\) => \[n, mealWon\(pr\), \.\.\.r\]\)/);
assert.match(src, /const meal = meal0 && \[meal0\[0\], mealWon\(/);
console.log('meal-region-prices OK', won('부산', 9000), won('전남', 9000));
