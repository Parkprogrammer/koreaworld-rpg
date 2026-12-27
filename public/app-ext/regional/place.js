export const labels = {
  attraction: '관광지', library: '도서관', village: '농어촌 체험마을', forest: '휴양림', touristinfo: '관광안내소', traditional: '전통시장',
  mountain: '산', island: '섬', waterfall: '폭포', lighthouse: '등대',
  temple: '사찰', museum: '박물관', heritage: '유적', park: '공원',
  bus: '버스 정류장', school: '학교', market: '지역 장터', bookstore: '서점',
  pharmacy: '약국', clinic: '의원'
};

// Optional fifth field indexes an area label. The same place must keep
// its category, provenance and area in discovery, previews and recents.
export function toRow([name, x, z, kind, id], sources, areas) {
  const modeled = ['semas', 'busStops'].includes(sources[kind]);
  const detail = [labels[kind]];
  if (Number.isSafeInteger(id) && id >= 0 && areas != null && Object.hasOwn(areas, id)) {
    const area = areas[id];
    if (typeof area === 'string' && area.length <= 60 && !/[<>\p{Cc}\p{Cf}]/u.test(area) && area.trim()) {
      detail.push(area.trim());
    }
  }
  if (modeled) detail.push('추정 위치');
  return [name, detail.join(', '), 'p', x, z];
}
