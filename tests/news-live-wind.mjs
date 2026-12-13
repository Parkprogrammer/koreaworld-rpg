// 실황 날씨 소식(public/news/news.js weatherEvent): 기온 글은 서울이 아니라 지금 있는 시도 이름, 실황 풍속 14 m/s 이상이면 강풍 글
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8');
const ev = JSON.parse(fs.readFileSync(new URL('../public/data/news/events.json', import.meta.url), 'utf8'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
const find = k => { let r = null; JSON.stringify(ev, (key, v) => { if (key === k && Array.isArray(v)) r = v; return v; }); return r; };
// 1. 실황 기온 글: 부산에 있으면 부산 (전에는 어디서나 '지금 서울 기온')
for (const k of ['wxHeat', 'wxCold', 'wxWind']) { const t = find(k); assert.ok(t, k); assert.match(t[1], /지금 \{s\}/, k); assert.ok(en[t[1]], `${k} en`); assert.ok(en[t[2]], `${k} body en`); }
assert.doesNotMatch(JSON.stringify(ev), /지금 서울 기온/);
assert.match(src, /s: R0\[0\], w: live \? round\(L\.windSpeedMs\) : ''/);
// 2. 강풍: 실황일 때만, 기상청 강풍주의보 기준 14 m/s (놀이 바람 모드만으로는 없음)
assert.match(src, /WIND_WARN = 14/); assert.match(src, /else if \(live && L\.windSpeedMs >= WIND_WARN\) k = 'wxWind';/);
assert.match(find('wxWind')[2], /14 m/);
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
assert.equal(fmt(find('wxWind')[1], { s: '제주', w: 17 }), '강풍 주의, 지금 제주 바람 초속 17 m');
// 3. 무더위는 체감온도(실황 apparent_temperature)로: 기상청 폭염특보 기준이 체감온도 33도
assert.match(src, /\(live \? \(L\.feelsLive \?\? c\) >= 33 :/);
const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
assert.match(wx, /current=[^&]*apparent_temperature/); assert.match(wx, /liveData\.feelsLive = typeof cur\.apparent_temperature === 'number'/);
console.log('news-live-wind OK');
