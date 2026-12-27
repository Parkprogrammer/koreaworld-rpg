import { PARKING, RESTROOM, PRODUCE, SEAFOOD, FOOD, STALLS, marketCalendar, projectMarkets, findMarkets } from './market-directory-core.js';

const PAGE = 6;
function element(tag, parent, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  parent.appendChild(el);
  return el;
}

function button(parent, text, click) {
  const el = element('button', parent, text);
  el.type = 'button';
  el.onclick = click;
  return el;
}

function select(parent, choices) {
  const el = element('select', parent);
  el.setAttribute('aria-label', choices[0][1]);
  for (const [value, label] of choices) element('option', el, label).value = value;
  return el;
}

function checkbox(parent, text) {
  const label = element('label', parent);
  const el = element('input', label);
  el.type = 'checkbox';
  element('span', label, text);
  return el;
}

function showList(dialog, payload, { toXZ, position, mark, travel }) {
  const lang = window.__i18n;
  const tr = s => lang?.tr(s) || s;
  const en = s => lang?.en?.(s) || s;
  const display = s => lang?.on ? en(s) : s;
  const rows = projectMarkets(payload, toXZ, position.x, position.z, en);
  const calendar = marketCalendar();
  const filters = element('form', dialog, null, 'md-filters');
  filters.onsubmit = e => e.preventDefault();
  const query = element('input', filters, null, 'md-search');
  query.type = 'search';
  query.placeholder = tr('시장명 또는 읍면');
  query.setAttribute('aria-label', query.placeholder);
  const provinces = [...new Set(rows.map(r => r.province))].sort();
  const province = select(filters, [['', tr('모든 지역')], ...provinces.map(p => [p, display(p)])]);
  const dates = calendar.dates.map(({ label }, i) => [i, i < 2 ? tr(i ? '내일' : '오늘') + ' ' + label : label]);
  const day = select(filters, [[-1, tr('모든 날짜')], ...dates]);
  const goods = select(filters, [[0, tr('전체 품목')], [PRODUCE, tr('농산물')], [SEAFOOD, tr('수산물')], [FOOD, tr('음식점')]]);
  const sort = select(filters, [[0, tr('가까운 순')], [1, tr('장날순')]]);
  const parking = checkbox(filters, tr('주차장'));
  const restroom = checkbox(filters, tr('공중화장실'));
  const stalls = checkbox(filters, tr('장날 노점'));
  button(filters, tr('검색 초기화'), () => { filters.reset(); refresh(); });
  const paging = element('div', dialog, null, 'md-bar');
  const prev = button(paging, tr('이전'), () => { page--; render(); });
  const count = element('output', paging);
  count.setAttribute('aria-live', 'polite');
  const next = button(paging, tr('다음'), () => { page++; render(); });
  const list = element('div', dialog);
  let page = 0, matches;
  function refresh() {
    const mask = Number(goods.value) | (parking.checked ? PARKING : 0) |
      (restroom.checked ? RESTROOM : 0) | (stalls.checked ? STALLS : 0);
    matches = findMarkets(rows, calendar, { mask, query: query.value, province: province.value,
      day: Number(day.value), soonest: sort.value === '1' });
    page = 0;
    render();
  }
  function render() {
    list.replaceChildren();
    const start = page * PAGE;
    prev.disabled = !page;
    next.disabled = start + PAGE >= matches.length;
    count.textContent = matches.length ? (start + 1) + ' - ' + Math.min(matches.length, start + PAGE) + ' / ' + matches.length : '0';
    if (!matches.length) element('p', list, tr('조건에 맞는 시장이 없습니다.'));
    for (const row of matches.slice(start, start + PAGE)) {
      const item = element('article', list);
      const name = lang?.on ? row.enName : row.name;
      element('strong', item, name);
      element('div', item, (lang?.on ? row.enPlace : row.place) + ' / ' + (row.distance / 1000).toFixed(1) + ' km');
      const date = calendar.dates[day.value < 0 ? calendar.next[row.digit] : Number(day.value)];
      const tags = [date.label + ' (' + row.digit + ', ' + (row.digit + 5) + ')',
        tr(row.flags & STALLS ? '장날 노점' : '위치만 안내')];
      if (row.flags & PARKING) tags.push(tr('주차장'));
      if (row.flags & RESTROOM) tags.push(tr('공중화장실'));
      element('small', item, tags.join(' / '));
      const actions = element('div', item, null, 'md-actions');
      for (const [label, go] of [[tr('지도에 표시'), mark], [tr('바로 이동'), travel]]) {
        if (!go) continue;
        button(actions, label, () => { dialog.close(); go(row.x, row.z, row.name); })
          .setAttribute('aria-label', label + ' ' + name);
      }
    }
  }
  filters.oninput = refresh;
  refresh();
  element('small', dialog, tr('한국 시간 기준, 장날과 시설은 변동될 수 있습니다.'));
  element('small', dialog, 'SEMAS / ' + tr('전국전통시장표준데이터') + ' / ' + payload.date);
}

export async function openMarketDirectory(options) {
  if (document.getElementById('market-directory')) return;
  const tr = s => window.__i18n?.tr(s) || s;
  const dialog = element('dialog', document.body);
  dialog.id = 'market-directory';
  dialog.setAttribute('aria-label', tr('지역 장날 찾기'));
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./market-directory.css', import.meta.url).href;
  const bar = element('div', dialog, null, 'md-bar md-header');
  element('strong', bar, tr('지역 장날 찾기'));
  button(bar, tr('닫기'), () => dialog.close());
  const status = element('p', dialog, tr('장날 자료 불러오는 중'));
  status.setAttribute('role', 'status');
  const controller = new AbortController();
  dialog.onclose = () => {
    controller.abort();
    dialog.remove();
  };
  dialog.onkeydown = event => event.stopPropagation();
  dialog.showModal();
  try {
    const response = await fetch(new URL('../data/market-directory.json', import.meta.url), { signal: controller.signal });
    if (!response.ok) throw Error('Market directory ' + response.status);
    const data = await response.json();
    if (!dialog.open || controller.signal.aborted) return;
    showList(dialog, data, options);
    status.remove();
  } catch {
    if (!controller.signal.aborted) status.textContent = tr('장날 자료를 불러오지 못했습니다.');
  }
}
