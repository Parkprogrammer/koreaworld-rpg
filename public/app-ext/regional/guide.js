import { loadIndex, lookup } from './lookup.js';

export const labels = {
  mountain: '산', island: '섬', waterfall: '폭포', lighthouse: '등대',
  temple: '사찰', museum: '박물관', heritage: '유적', park: '공원',
  bus: '버스 정류장', school: '학교', market: '지역 장터', bookstore: '서점',
  pharmacy: '약국', clinic: '의원'
};

const button = (key, label, active) =>
  '<button data-region="' + key + '" aria-pressed="' + active + '">' + label + '</button>';

function controls(kind, query) {
  let html = '<nav class=kr><button data-region=close>뒤로</button>';
  if (query) html += button('names', '이름 앞부분으로 찾기', !kind);
  html += '<b>게임 위치 주변</b>';
  for (const [key, label] of Object.entries(labels)) html += button(key, label, key === kind);
  return html + '</nav>';
}

function toRow([name, x, z, kind], sources) {
  const modeled = ['semas', 'busStops'].includes(sources[kind]);
  const detail = labels[kind] + (modeled ? ', 추정 위치' : '');
  return [name, detail, 'p', x, z];
}

export async function regionalGuide(action, options) {
  const { query, signal } = options;
  const kind = Object.hasOwn(labels, action) ? action : null;
  const head = action === 'menu' || (!kind && !query) ? controls(kind, query) :
    '<nav class=kr><button data-region=close>뒤로</button><button data-region=menu>종류 선택</button><b>' +
    (kind ? labels[kind] : '이름 앞부분으로 찾기') + '</b></nav>';
  if (action === 'menu' || (!kind && !query)) return {
    head: head + '<p>종류를 고르면 현재 게임 위치에서 가까운 순으로 보여 줍니다. 전국에서 찾으려면 검색창에 이름 앞부분을 입력하세요.</p>',
    rows: []
  };
  const index = await loadIndex(signal);
  const result = await lookup(index, { ...options, kind });
  const rows = result.rows.map(row => toRow(row, index.sources));
  let note = '';
  if (!rows.length) note = '<p>일치하는 장소가 없습니다. 한글이나 로마자로 이름 앞부분을 입력하세요.</p>';
  if (result.partial) note += '<p>일부 지역의 결과입니다.</p>';
  if (rows.length) note += '<p>지도상의 대표 위치입니다. 간판과 정류장 위치는 추정값입니다.</p>';
  return { head: head + note, rows };
}
