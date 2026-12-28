import { clock, results, tr } from './views.js';

export const PAGE = 8;
const distance = meters => meters < 1000 ? Math.round(meters) + ' m' : (meters / 1000).toFixed(1) + ' km';

// Copy just the location shown to the player. An active phone appointment
// may be moving and must never be retained or sent to a timetable worker.
export function destinations(points) {
  const saved = [];
  for (const point of points) {
    if (!point || point.live || point.present) continue;
    const { x, z } = point.walkTo ?? point;
    if (!Number.isFinite(x) || !Number.isFinite(z) || saved.some(p => p.x === x && p.z === z)) continue;
    const name = point.label || point.name;
    if (typeof name === 'string' && name.trim()) saved.push({ name, x, z });
  }
  return saved;
}

export function mapCard(ui, actions) {
  const goals = destinations(ui.destinations?.() ?? []);
  if (!goals.length) return '';
  return ui.card(tr('지도 목적지 주변 도착편', 'Arrivals near a map pin'),
    ui.m(tr('위에서 정한 시각부터 출발합니다.', 'Leave at or after the time above.')) +
    goals.map(goal => ui.row('📍', goal.name, tr('주변 역·터미널 찾기', 'Nearby stops'),
      '›', () => actions.around(goal))).join(''));
}

export function mapResults(list, state, ui, actions) {
  const { goal, matches, selected, byTime, count } = state.mapSearch;
  const { esc, card, btn, row, m } = ui;
  const heading = esc(goal.name);
  const note = m(tr('하차 후 이동 시간은 제외됩니다. 거리는 직선거리입니다.',
    'Straight-line distances. Allow extra time after arrival.'));
  if (state.mapSearch.onward) return state.mapSearch.onward.render(state, ui, actions);
  if (selected) {
    const stop = list[selected.to];
    return card(heading, m(esc(stop.label) + ' · ' + distance(selected.meters)) + '<br>' + note +
      (selected.meters ? btn(tr('목적지까지 지역버스', 'Local buses to the pin'), actions.onward) : '') +
      btn(tr('주변 도착편 목록', 'Back to nearby arrivals'), actions.back, 'k') +
      btn(tr('이곳을 도착지로 설정', 'Use this arrival stop'), actions.useStop, 'k')) +
      results(list, { ...state, to: selected.to, index: 0, results: [selected.journey], arriveBy: false },
        ui, { ...actions, back: actions.editGoal, select: () => {} });
  }
  const edit = btn(tr('조건 변경', 'Edit search'), actions.editGoal, 'k');
  if (!matches.length) {
    return card(heading, tr('30 km 안에 24시간 이내 도착할 수 있는 다른 역이나 터미널이 없습니다.',
      'No other station or terminal within 30 km is reachable in 24 hours.') + edit);
  }
  const sorted = byTime ? [...matches].sort((a, b) => a.journey.arrive - b.journey.arrive || a.meters - b.meters) : matches;
  const options = sorted.slice(0, count).map(match => {
    const { to, meters, journey } = match, s = list[to];
    const estimate = journey.legs.some(l => l.estimated || l.departureEstimated);
    const times = clock(journey.depart) + ' → ' + clock(journey.arrive);
    const changes = (estimate ? tr('추정', 'Est.') + ' · ' : '') + tr('환승 ', 'Changes ') + journey.transfers;
    return row(s.icon, s.label, '<span style="white-space:normal">' + times + '<br>' + changes + '</span>',
      distance(meters), () => actions.inspectStop(match));
  }).join('');
  return card(heading, m(esc(list[state.from].label) + ' · ' + clock(state.minute) + tr(' 이후', ' onwards')) +
    '<br>' + note + btn(byTime ? tr('거리순으로 보기', 'Sort by distance') : tr('도착순으로 보기', 'Sort by arrival'),
      actions.sortStops, 'k') + edit) +
    card(tr('30 km 이내 도착편', 'Arrivals within 30 km') + ' (' + matches.length + ')', options +
      (matches.length > count ? btn(tr('더 보기', 'More'), actions.moreStops, 'k') : ''));
}
