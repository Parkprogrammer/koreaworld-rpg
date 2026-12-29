import { button, element, tr } from '../directory-controls.js';
import { spaces } from './catalog.js';

const labels = [
  ['생활문화센터', '마주침공간', '방음 연습실', '주민자율공간', '특성화공간'],
  ['문예회관', '대공연장 좌석 수', '중공연장 좌석 수', '소공연장 좌석 수', '전시장 수', '교육장 수'],
  ['지방문화원', '회의실', '강당', '전시실', '도서실'],
  ['문화의집', '문화 관람실', '문화 창작실', '취미교실', '자료실'],
  ['문학관', '전시실 수', '행사, 교육, 체험 공간 수'],
];

export async function showSpaces(root, key, place, signal) {
  const rows = await spaces(key, signal);
  if (signal.aborted) return;
  const chunk = document.createDocumentFragment();
  element('strong', chunk, place(key));
  element('small', chunk, tr('문화체육관광부 2026 전국 문화기반시설 총람, 2026년 1월 1일 기준'));
  element('small', chunk, tr('기록된 공간만 표시합니다. 행사 개최 장소와 현재 운영 여부는 확인되지 않았습니다.'));
  const cards = element('div', chunk);
  let start = 0;
  const size = 4;
  function draw() {
    cards.replaceChildren();
    const end = Math.min(start + size, rows.length);
    for (let i = start; i < end; i++) {
      const row = rows[i], sheet = row[2], fields = labels[sheet - 5];
      const card = element('article', cards);
      element('strong', card, place(row[1]));
      element('small', card, tr(fields[0]));
      let description = '';
      for (let j = 4; j < row.length; j++) {
        if (!row[j]) continue;
        if (description) description += ' / ';
        description += tr(fields[j - 3]);
        if (sheet === 6 || sheet === 9) description += ' ' + row[j];
      }
      element('div', card, description);
    }
    if (rows.length > size) {
      const bar = element('div', cards, null, 'md-bar');
      button(bar, tr('이전'), () => { start -= size; draw(); }).disabled = start === 0;
      element('output', bar, (start + 1) + ' - ' + end + ' / ' + rows.length);
      button(bar, tr('다음'), () => { start += size; draw(); }).disabled = end === rows.length;
    }
  }
  draw();
  root.replaceChildren(chunk);
}
