#!/usr/bin/env node
// 강원 나머지 시군: 정류장 차례가 파일로 없는 곳. 국토교통부 노선 현황에 있는 번호, 기점, 종점, 거리, 정류장 수와 노선 이름 속 마을로 길을 추정한다
// 기점과 종점이 같고 마을 이름도 없으면, 거리와 정류장 수가 가장 맞는 곳을 돌아서는 자리로 고른다(실제와 다를 수 있다. est: stops)
// 먼저: node scripts/bus/get.mjs 15129754. 사용: node scripts/bus/cities/gangwon-towns.mjs [시군 ...] [-v]
import { key, nationalStops, officialRoutes, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';

const ALL = nationalStops().filter(s => s.lat > 36.9 && s.lat < 38.7 && s.lon > 127 && s.lon < 129.5 && !/미정차|(?:IC|TG)\(/.test(s.name)), RAW = readRaw('15129754'), V = process.argv.includes('-v');
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), dist = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 88);
const DAY = { city: ['06:20', '21:00', 10], rural: ['06:50', '18:50', 4] };
// at: 파일의 기점 이름 → 정류장 목록의 이름. sort: 파일의 구분 이름. in: 돌아서는 자리를 찾을 시군. runs: 하루 횟수 추정. skip: 다른 시군에서 넣거나 옛 번호
const TOWNS = {
  donghae: { city: '동해시', sort: ['727시내버스'], kind: 'city', runs: 6, at: { 사문재: '사문재', 노봉차고지: '노봉', 해오름스포츠센터: '', '대동.부영아파트단지': '대동부영아파트', 북평동주민센터: '북평동행정복지센터', '우리은행앞.발한삼거리': '발한삼거리' }, needKm: true },
  samcheok: { city: '삼척시', sort: ['730삼척시내버스', '731삼척좌석버스'], kind: 'rural', runs: 4, at: { 태백터미널: '태백터미널', '풍곡2리.연화': '풍곡2리', 강원대학교버스공동승차장: '강원대학교도계캠퍼스', 터미널앞: '삼척종합버스터미널' }, needKm: true },
  sokcho: { city: '속초시', sort: ['970속초시내버스', '속초마을'], kind: 'city', runs: 10, at: { 동해상사장사동종점: '장사동차고지', 관광수산시장버스종점: '관광수산시장', 바람꽃마을: '바람꽃마을교회앞', 동해상사대포종점: '대포차고지' }, needKm: true, skip: /막차|편도/ },
  goseong: { city: '고성군', sort: ['971고성시내버스', '고성마을'], kind: 'rural', runs: 4, at: { 동해상사대포종점: '대포차고지', 마차진리종점: '마차진리', 간성시외버스터미널: '간성버스터미널', 천진하나로마트: '천진리', 천진체육센터: '천진리', 오호리송지호해수욕장입구: '오호리', 송암농협: '송암리', 거진1리종점: '거진읍행정복지센터', 거진시내버스종점: '거진읍행정복지센터', '오봉리': '오봉리.왕곡마을입구' }, skip: /^(0-|1-|2-|10[2-9]$|11[0-24-9]$|12\d$|9)/, runsOf: { 1: 12, 101: 8, 113: 8 }, word: { 간촌: '간촌', 어천: '어천' }, needKm: true },
  yangyang: { city: '양양군', sort: ['972양양시내버스'], kind: 'rural', runs: 4, at: { 양양주공아파트: '', 강원여객속초영업소: '강원여객속초영업소' }, from: /양양|임천|향호|주문진|강원여객/, needKm: true },
  inje: { skip: /^8[02]$/, city: '인제군', sort: ['979인제시내버스'], kind: 'rural', runs: 3, at: { 원통터미널: '원통버스터미널', 현리터미널: '현리시외버스터미널', 서화터미널: '서화버스터미널', 상남여객쉼터: '상남', 신남여객쉼터: '신남터미널' }, needKm: true },
  yanggu: { city: '양구군', sort: ['725양구시내버스'], kind: 'rural', runs: 5, at: {}, needKm: true },
  hwacheon: { city: '화천군', sort: ['973화천시내버스'], kind: 'rural', runs: 4, at: { 공영버스터미널: '화천공영버스터미널' }, needKm: true },
  cheorwon: { city: '철원군', sort: ['철원시내버스평일'], kind: 'rural', runs: 7, at: { 신철원2리: '신철원2리(철원우체국)', 와수리차고지: '와수리 차고지', 롯데리아: '이평리(롯데리아)', 정한약국: '이평리(정한약국 앞)' }, needKm: true },
  hoengseong: { city: '횡성군', sort: ['714횡성'], kind: 'rural', runs: 3, at: { 삼일광장: '삼일광장', 둔내버스터미널: '둔내119안전센터', 둔내터미널: '둔내119안전센터', 안흥: '안흥2리', 강림: '강림4리' }, box: [37.32, 127.8, 37.72, 128.36], skip: /통합|동화|문막|읍내|^2횡성-/, from: /만세|둔내|안흥|강림|공근|청일|서원|대산/ },
  yeongwol: { city: '영월군', sort: ['724영월시내버스', '986영월마을'], kind: 'rural', runs: 3, at: { 영월차고지: '영월교통차고지', 주천초등학교앞: '주천초등학교앞', 서울약국: '주천터미널' }, needKm: true },
  jeongseon: { city: '정선군', sort: ['722정선버스', '735정선버스', '733정선버스'], kind: 'rural', runs: 3, at: { 정선공영버스터미널: '정선버스터미널', 고한사북공영버스터미널: '고한사북공용버스터미널', 임계공영버스정류장: '임계버스터미널', 여량공영버스정류장: '여량버스터미널', 민둥산역: '민둥산', 신동공영버스정류장: '예미역', 남면공영버스정류장: '민둥산' }, needKm: true },
  taebaek: { city: '태백시', official: true, kind: 'city', at: {}, far: 16 },
  hongcheon: { city: '홍천군', official: true, kind: 'rural', at: { 현리시외버스터미널: '현리시외버스터미널' }, sort: ['732홍천버스'], from: /서석|내면|창촌|굴지|두미/, runs: 2, far: 28, needKm: true, extra: { 서석터미널: '서석환승정류장', 내면터미널: '창촌환승정류장' } },
};
const names = new Map(); for (const s of ALL) { const k = key(s.name); if (!names.has(k)) names.set(k, []); names.get(k).push(s); }
const total = [];
for (const [slug, t] of Object.entries(TOWNS)) {
  if (only.length && !only.includes(slug)) continue;
  const own = ALL.filter(s => t.box ? s.lat > t.box[0] && s.lat < t.box[2] && s.lon > t.box[1] && s.lon < t.box[3] : s.city.includes(t.city) && !/미정차/.test(s.name));
  const mid = { lat: own.reduce((a, s) => a + s.lat, 0) / own.length, lon: own.reduce((a, s) => a + s.lon, 0) / own.length };
  const B = [Math.min(...own.map(s => s.lat)) - .06, Math.min(...own.map(s => s.lon)) - .08, Math.max(...own.map(s => s.lat)) + .06, Math.max(...own.map(s => s.lon)) + .08];
  if (slug === 'inje') { B[0] = 37.64; B[1] = 127.82; } if (slug === 'yangyang') B[2] = 38.25; if (slug === 'goseong') B[0] = 38.13;
  if (slug === 'samcheok') B[1] = 128.83;
  const near = ALL.filter(s => s.lat > B[0] && s.lat < B[2] && s.lon > B[1] && s.lon < B[3]), graph = roadGraph(B, 1000), paths = new Map();
  const alias = n => { for (const m of [t.at, t.extra || {}]) for (const [a, b] of Object.entries(m)) if (key(n) === key(a) || a.length > 3 && key(n).startsWith(key(a))) return b; return n; };
  const stopOf = (n, by = mid) => { const w = alias(n.replace(/^\(.*?\)/, '')); if (!w) return null; const c = near.filter(s => s.name === w), d = c.length ? c : near.filter(s => key(s.name) === key(w)), e = d.length ? d : near.filter(s => key(w).length > 2 && key(s.name).includes(key(w).replace(/종점$/, ''))); return e.sort((a, b) => dist(a, by) - dist(b, by))[0] || null; };
  /** 두 정류장 사이를 길로. { stops, km } 또는 null */
  const leg = (a, b) => { const k = a.id + '>' + b.id; if (!paths.has(k)) { const f = key(a.name) === key(b.name) && dist(a, b) < .3 ? null : fill(graph, [a, b], near); paths.set(k, f && !f.miss.length ? f : null); } return paths.get(k); };
  const join = V => { let S = [V[0]], km = 0, turn = 0; for (let i = 1; i < V.length; i++) { const f = leg(V[i - 1], V[i]); if (!f) return null; S = S.concat(f.stops.slice(1)); km += f.km; if (i === 1) turn = S.length - 1; } return { stops: S, km, turn }; };
  /** 마을 이름 → 정류장: 종점, 회관 순서로, 여럿이면 기점에서 먼 쪽(버스는 마을 안쪽까지 간다) */
  const village = (w, a) => { const c = near.filter(s => key(s.name).startsWith(key(w)) && dist(s, a) < 45), r = s => /종점/.test(s.name) ? 0 : /회관|경로당/.test(s.name) ? 1 : 2; return c.sort((x, y) => r(x) - r(y) || dist(y, a) - dist(x, a))[0]; };
  // 돌아서는 자리 후보: 이름마다 하나
  const ends = [...new Map(own.map(s => [key(s.name), s])).values()], covered = new Set(), routes = [], drop = [], used = new Set();
  const cover = S => S.reduce((n, s) => n + !covered.has(key(s.name)), 0);
  /** 거리(km)와 정류장 수에 맞고, 아직 버스가 없는 곳을 많이 지나는 돌아서는 자리 */
  const turnAt = (a, b, km, n, far, slack = .12) => {
    let best = null, bv = -Infinity;
    for (const x of ends) {
      const d = dist(a, x); if (d < 1 || (km ? d * 2 > km * 1.02 || a === b && d * 5 < km : d > far) || used.has(a.id + x.id)) continue;
      const f = leg(a, x); if (!f) continue; const L = a === b ? f.km * 2 : f.km + (leg(x, b)?.km ?? 1e3), S = f.stops;
      const fit = km ? Math.abs(L - km) / km : 0; if (fit > slack) continue;
      const v = cover(S) / S.length * 2 + (km ? -fit * 8 : cover(S) / Math.sqrt(f.km + 3)) - (n ? Math.abs(S.length * 2 - n) / n : 0) + (/종점|회관|경로당|\d?리$/.test(x.name) ? .3 : 0);
      if (v > bv) { bv = v; best = x; }
    }
    if (!best && km && slack < .3) return turnAt(a, b, km, n, far, .35);
    if (best) used.add(a.id + best.id); return best;
  };
  const push = (id, no, a, b, J, day, est) => {
    const S = J.stops.filter((s, i, A) => !i || s.id !== A[i - 1].id); if (S.length < 2 || S.some((s, i) => i && dist(s, S[i - 1]) > 18)) { drop.push(no + ' 정류장 사이가 멂'); return false; }
    for (const s of S) covered.add(key(s.name));
    routes.push({ id, no, kind: t.kind === 'city' && J.km / 2 > 25 ? 'rural' : t.kind, from: a.name, to: J.turn ? S[J.turn]?.name || b.name : b.name, ...(J.turn > 0 && J.turn < S.length - 1 && { turn: J.turn }), stops: S, ...day, est }); return true;
  };
  if (t.official) for (const r of officialRoutes().filter(r => r.city.includes(t.city)).sort((a, b) => (b.wd?.[2] || 0) - (a.wd?.[2] || 0))) {
    const a = stopOf(r.from), b = stopOf(r.to); if (!a || !b || !r.wd && !r.sat && !r.sun) { drop.push(r.no + ' ' + r.from + '~' + r.to); continue; }
    const off = ['06:00', '06:00', 0], day = { wd: r.wd || off, sat: r.sat || off, sun: r.sun || off };
    for (const k of ['wd', 'sat', 'sun']) if (day[k][0] > day[k][1]) day[k] = [day[k][1], day[k][0], day[k][2]];
    if (key(a.name) !== key(b.name)) { const J = join([a, b]); if (J && J.km < 75) { J.turn = 0; push(r.id, r.no, a, b, J, day, ['stops']); } else drop.push(r.no); continue; }
    const x = turnAt(a, a, 0, 0, (r.wd?.[2] || 0) > 15 ? 9 : t.far), J = x && join([a, x, a]);
    if (J) push(r.id, r.no, a, x, J, day, ['stops']); else drop.push(r.no);
  }
  const seen = new Set(), rows = RAW.filter(r => t.sort?.includes(r['교통수단 상세구분명']));
  // 이름에 마을이 적힌 노선과 기점, 종점이 다른 노선을 먼저 놓고 나머지를 채운다
  const info = rows.map(r => { const a = r['기점 정류장 명'].replace(/\(미정차\)/, ''), b = r['종점 정류장 명'].replace(/\(미정차\)/, ''), no = r['노선번호'].trim(), km = +r['노선길이'] / 1000 || 0, words = (/[가-힣]{2,}.*$/.exec(no.replace(/\(.*/, ''))?.[0] || '').replace(/순환|상남면?-|횡성-|둔내-|내면\.|서석\.|인제-|원통-|신남-|남면-|\d+회/g, '').split(/[-.~ ]/).map(w => w.replace(/\d+$/, '')).filter(w => /^[가-힣]\d?[가-힣]/.test(w)); return { id: r['노선아이디'], no, a, b, km, n: +r['경유정류장수'] || 0, words }; });
  const rank = r => r.words.length ? 0 : r.a !== r.b ? 1 : 2;
  for (const r of info.sort((x, y) => rank(x) - rank(y) || (x.id < y.id ? -1 : 1))) {
    if (seen.has(r.no) || t.skip?.test(r.no) || t.from && !t.from.test(r.a) || t.official && !r.words.length && r.a === r.b) continue;
    if (/종료/.test(r.no) || r.a === '기점' || t.needKm && !r.km) continue;
    const a = stopOf(r.a), b = r.a === r.b ? a : stopOf(r.b, a || mid); if (!a || !b) { drop.push(`${r.no} ${r.a}~${r.b}`); continue; }
    const loop = dist(a, b) < 1.2, W = r.words.map(w => village(w, a)).filter(Boolean); let J = null, how = '';
    if (W.length) { J = join(loop ? [a, ...W, a] : [a, ...W, b]); how = '이름'; if (J && r.km && Math.abs(J.km - r.km) / r.km > .35) J = null; if (J && !r.km && r.n && (J.stops.length > r.n * 1.6 || J.km > r.n * 1.3)) J = null; if (J && W.length > 1) J.turn = J.stops.indexOf(W.at(-1)); }
    if (!J && !loop) { J = join([a, b]); how = '기점과 종점'; if (J) J.turn = 0; if (J && r.km && Math.abs(J.km - r.km) / r.km > .15) { const x = r.km > J.km && turnAt(a, b, r.km, r.n), K = x && join([a, x, b]); if (K) { J = K; J.turn = 0; how = '거리'; } else if (Math.abs(J.km - r.km) / r.km > .35) J = null; } }
    if (!J && loop && r.km) { const x = turnAt(a, a, r.km, r.n); J = x && join([a, x, a]); how = '거리'; }
    if (!J) { drop.push(`${r.no} ${r.a}~${r.b} ${r.km}`); continue; }
    seen.add(r.no); // 이름 속 마을로 가지 못했으면 그 이름을 달지 않는다
    const no = (how === '거리' && r.words.length && /^\d/.test(r.no) ? /^[\d-]*\d/.exec(r.no)[0] : r.no.replace(/^([\d-]*\d)(?=[가-힣]{2})/, '$1 ')).trim(), base = DAY[t.kind], runs = t.runsOf?.[r.no] || t.runs;
    const line = J.stops.map(s => s.id).join(); if (seen.has(line)) continue; seen.add(line);
    push(r.id, no, a, b, J, { wd: [base[0], base[1], runs] }, ['stops', 'runs', 'hours']);
    if (routes.at(-1)?.id !== r.id) continue;
    const p = routes.at(-1); p.how = how; p.km = [+J.km.toFixed(1), r.km, J.stops.length, r.n];
  }
  if (V) for (const r of routes) console.log(' ', r.no, r.from, '>', r.to, r.stops.length, r.how || '', (r.km || []).join('/'), r.wd.join(' '));
  const how = {}; for (const r of routes) { how[r.how || (r.from === r.to ? '' : '시각표')] = (how[r.how || '시각표'] || 0) + 1; delete r.how; delete r.km; }
  const src = [{ name: '국토교통부_대중교통 노선현황', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15129754/fileData.do', date: '2026-07-03', for: '노선 번호, 기점, 종점, 거리, 정류장 수' }];
  writeCity('gangwon', slug, { city: '강원 ' + t.city, sources: [...(t.sort ? src : []), ...(t.official ? [{ name: '한국교통안전공단_버스노선정보, 버스노선 및 시간표정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15150451/fileData.do', date: '2026-07', for: '노선 번호, 기점, 종점, 첫차, 막차, 하루 횟수' }] : []), { name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15067528/fileData.do', for: '정류장 위치(차례는 길을 따라 추정)' }], routes });
  const hit = own.filter(s => covered.has(key(s.name))).length; console.log('  근거', JSON.stringify(how), '뺀 것', drop.length, drop.slice(0, 12).join(', '), `정류장 ${hit}/${own.length}을 지남`);
}
