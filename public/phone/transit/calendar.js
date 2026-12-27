import { gameDay } from '../../lib/game-day.js';
import { tableWeekday } from '../../lib/kr-holidays.js';
import { dayOf, departures } from '../../traffic-ext/bus-net.js';

export function calendar(date = gameDay(), override = globalThis.__game?.weekday) {
  const noon = Date.parse(date + 'T12:00:00+09:00');
  if (!Number.isFinite(noon)) throw Error('Invalid service day');
  const pinned = Number.isInteger(override) && override >= 0 && override < 7;
  return {
    date, today: pinned ? override : tableWeekday(noon),
    yesterday: pinned ? (override + 6) % 7 : tableWeekday(noon - 86400000)
  };
}

function minute(value) {
  if (typeof value !== 'string' || !/^[0-9]{1,2}:[0-5][0-9]$/.test(value)) throw Error('Invalid departure');
  const [hours, minutes] = value.split(':').map(Number);
  if (hours >= 48) throw Error('Invalid departure hour');
  return 60 * hours + minutes;
}

export function scheduledDay(service, weekday) {
  const values = dayOf(service, weekday);
  if (!Array.isArray(values)) throw Error('Missing run list');
  const tag = service.est || [];
  const inferred = tag.includes('hours') || tag.includes('runs');
  // Three explicit times are strings. A numeric final value encodes a count.
  if (values.length === 3 && typeof values[2] === 'number') {
    const [start, end, count] = values;
    if (!Number.isInteger(count) || count < 0 || count > 2880) throw Error('Invalid run count');
    const a = minute(start), b = minute(end);
    if (b < a) throw Error('Unmarked midnight crossing');
    return { departures: departures([a, b, count]).map(Math.round), estimated: inferred || count > 2 };
  }
  return { departures: values.map(minute), estimated: inferred };
}

// Yesterday may be a holiday even if today is a normal weekday.
export function withCalendar(pack, dates = calendar()) {
  const routes = pack.routes.map(route => {
    const { service, ...line } = route;
    const current = scheduledDay(service, dates.today);
    const previous = scheduledDay(service, dates.yesterday);
    return {
      ...line, departures: current.departures, departuresEstimated: current.estimated,
      previousDepartures: previous.departures, previousEstimated: previous.estimated
    };
  });
  return { ...pack, routes, serviceDate: dates.date, municipal: true };
}
