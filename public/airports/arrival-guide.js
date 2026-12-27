import { arrivalTrail } from './arrival-trails.js';

// Share the existing search preview and destination picker. A place is
// suggested only: walking off a flight must never replace an active route.
export function showArrivalGuide(code, toast) {
  const [first] = arrivalTrail(code);
  if (!first) return;
  const i18n = globalThis.__i18n;
  const hint = '{0} 등 명소 3곳 · 검색창에 “{1} 여행” 입력';
  const text = i18n?.tr?.(hint) ?? hint;
  toast(text.replace('{0}', i18n?.on ? first.en : first.name).replace('{1}', code));
}

// Keep ordinary IATA searches for airport facilities. Only materialize
// these rows for an explicit trip query, never during map initialization.
export function arrivalRows(query, category) {
  if (category !== 'a' && category !== 'l') return;
  const match = /^([a-z]{3})\s*(?:여행|trip)$/i.exec(query.trim());
  if (!match) return;
  const code = match[1].toUpperCase();
  const stops = arrivalTrail(code);
  if (!stops.length) return;
  return stops.map(({name, x, z}, index) => [name, code + ' · ' + (index + 1) + '/3', 'l', x, z]);
}
