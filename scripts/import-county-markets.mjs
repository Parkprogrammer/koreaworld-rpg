// Refresh from the SEMAS (소상공인시장진흥공단) 전국전통시장표준데이터 table.
// Save the HTML from https://www.data.go.kr/data/15012894/standard.do?colCondition=MRKT_ESTBL_CYCLE&searchKeyword1=%2B
// node scripts/import-county-markets.mjs <saved.html> [--write]
// Then node scripts/bake-market-days.mjs. Do not commit the original table (contact fields).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const provinces = {
  강원: '강원', 경기: '경기', 경상북: '경북', 경상남: '경남', 전라남: '전남',
  전남광주: '전남', 전라북: '전북', 전북: '전북', 충청북: '충북', 충청남: '충남',
  울산: '울산', 대구: '대구', 인천: '인천', 제주: '제주',
};
// Existing saves key visits, achievements and haggling by the original market name.
// Preserve the legacy records and avoid another entry for an already represented county.
const covered = new Set([
  '충북 단양군', '경남 거창군', '충북 보은군', '강원 정선군', '전북 순창군', '경기 양평군',
  '전남 구례군', '경남 남해군', '강원 양양군', '경북 청송군', '충남 부여군', '경남 하동군', '충북 진천군',
]);

export function* marketRecords(html) {
  for (const [, body] of html.matchAll(/<tr class="contentsTr">([\s\S]*?)<\/tr>/g)) {
    const row = Array.from(body.matchAll(/<td>([\s\S]*?)<\/td>/g), m => m[1].trim());
    const [raw, , road, lot, cycle, lat, lon, shops] = row;
    const [province, town, locality, sub] = (road || lot || '').split(/\s+/);
    const village = [locality, sub].find(v => v && /[읍면]$/.test(v)) || '';
    if (!town?.endsWith('군') && !province.startsWith('제주') && !village) continue;
    const prefix = Object.keys(provinces).find(p => province.startsWith(p));
    if (!prefix) throw Error('Unmapped province ' + province);
    const sd = provinces[prefix], district = sd + ' ' + town;

    const d = /^([1-5])일\+(\d+)일$/.exec(cycle);
    if (!d || +d[1] + 5 !== +d[2]) continue;
    if (!(+lat > 33 && +lat < 38.68 && +lon > 124.48 && +lon < 131.97)) continue;
    // Drop parenthetical aliases, never copy markup into journey cards.
    const name = raw.replace(/\(.*\)$/, '').trim();
    if (!/^[가-힣0-9 ]+$/.test(name)) throw Error('Review name: ' + name);
    const goods = row[8].split('+');
    const flags = (row[12] === 'Y' ? 1 : 0) | (row[11] === 'Y' ? 2 : 0)
      | (goods.includes('농산물') ? 4 : 0) | (goods.includes('수산물') ? 8 : 0) | (goods.includes('음식점업') ? 16 : 0);
    yield { date: row[15], district, village, flags, shops: Number(shops) || 0,
      market: [name, sd, +(+lat).toFixed(5), +(+lon).toFixed(5), [+d[1], +d[2] % 10]] };
  }
}

export function countyMarkets(html) {
  const picks = new Map();
  for (const candidate of marketRecords(html)) {
    const { district, market: [name, sd] } = candidate;
    if (covered.has(district) || (!district.endsWith('군') && sd !== '제주')) continue;
    // A single anchor per new county bounds the daily event list. Jeju has only two cities
    // across the island, so use individual local markets there.
    const key = sd === '제주' ? district + ' ' + name : district;
    const prev = picks.get(key);
    if (!prev || candidate.shops > prev.shops || (candidate.shops === prev.shops && name < prev.market[0])) {
      picks.set(key, candidate);
    }
  }
  return [...picks].sort(([a], [b]) => a < b ? -1 : 1).map(([, v]) => v);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../public/data/news/korea.json', import.meta.url);
  const src = readFileSync(file, 'utf8'), kr = JSON.parse(src);
  const list = countyMarkets(readFileSync(process.argv[2], 'utf8'));
  const dates = new Set(list.map(v => v.date));
  if (list.length < 60 || dates.size !== 1 || !/^\d{4}-\d\d-\d\d$/.test(list[0].date)) throw Error('Check source completeness and dates');
  const legacy = kr.o5.slice(0, 20);
  const rows = [...legacy, ...list.map(v => v.market)];
  if (new Set(rows.map(m => m[0])).size !== rows.length) throw Error('Duplicate market key');
  for (const v of list) console.log(v.district, ...v.market);
  const about = '오일장: 헤럴드K 2025-01-24 장날별 목록 20곳, 소상공인시장진흥공단 전국전통시장표준데이터 15012894 ' + list[0].date + ' 군 지역과 제주, 영업 시각 추정';
  const next = src.replace(/오일장: 헤럴드K [^)]*/, about)
    .replace(JSON.stringify(kr.o5), JSON.stringify(rows));
  if (JSON.parse(next).o5.length !== rows.length || !next.includes(about)) throw Error('Unexpected news schema');
  console.log(list.length, 'new markets, total', rows.length);
  if (process.argv.includes('--write')) writeFileSync(file, next);
}
