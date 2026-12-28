import { findLocal } from '../../app-ext/regional/access/local-search.js';
import { tr } from './views.js';

// Local route counts describe a whole day, not the remaining departures
// from this kerb. Check the day of arrival, including overnight journeys.
export async function onward(station, goal, weekday, arrival, context) {
  const point = p => ['📍', '', 'p', p.x, p.z];
  const day = (weekday + Math.floor(arrival / 1440)) % 7;
  const index = day < 5 ? 0 : day - 4;
  // Filter before the local guide selects its twelve shortest approaches.
  const { rides, partial } = await findLocal(point(station), point(goal), { ...context, serviceDay: index });
  return { rides, partial, day };
}

export function localResults(state, ui, actions) {
  const { rides, partial, day } = state.mapSearch.onward;
  const { card, row, m, btn, esc, nm } = ui;
  const days = tr('월 화 수 목 금 토 일', 'Mon Tue Wed Thu Fri Sat Sun').split(' ');
  const note = tr('도착 요일의 직행 노선과 직선거리입니다. 환승 가능 시각과 도보 경로는 확인되지 않았습니다.',
    'Direct lines on the arrival day and straight-line distances. Connection times and walking routes are unverified.');
  const link = (pin, label, meters) => row('🚏', nm(pin[0]), label, Math.round(meters) + ' m',
    () => actions.navigate({ name: pin[0], x: pin[3], z: pin[4] }));
  return card(esc(state.mapSearch.goal.name) + ' · ' + days[day], m(note) +
    (partial ? '<p>' + tr('일부 지역이나 노선만 표시했습니다.', 'Coverage is limited.') + '</p>' : '') +
    (!rides.length ? '<p>' + tr('조회한 범위에서 해당 요일의 직행버스를 찾지 못했습니다.',
      'No direct bus found for this day in the searched area.') + '</p>' : '') +
    btn(tr('경로로 돌아가기', 'Back to trip'), actions.back, 'k') +
    btn(tr('최종 목적지 길 안내', 'Navigate to final destination'), () => actions.navigate(state.mapSearch.goal), 'k')) +
    rides.map(r => card(esc(nm(r.no)) + (r.estimate ? tr(' 추정', ' est.') : ''),
      link(r.from, tr('승차까지', 'To boarding'), r.start) +
      link(r.to, tr('하차 후', 'After alighting'), r.end))).join('');
}
