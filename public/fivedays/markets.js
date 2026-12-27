// The markets of public/data/country/fivedays.json: which stand near a place, who has come today and what the stalls look like now.
import { dayOf, isGreat, isMarketDay } from './calendar.js';
import { unpackPitches } from './format.js';
import { stateOf, tradersOf } from './plan.js';

/** Metres from the middle of a market to its last stall, at most */
export const WIDE = 230;
const QUARTER = 4;

function decode([name, place, days, x, z, stalls, known, streets], no) {
  const [sido, county, town] = place.split('|');
  const closed = [];
  for (let i = 0; i < streets.length; i += 4) closed.push(streets.slice(i, i + 4));
  return { no, name, sido, county, town, days, x, z, stalls, known: !!known, closed, pitches: null, lorries: null, today: '', traders: [], stamp: '', states: [] };
}

/** index: the parsed file, ground(): resolves to the parsed list of pitches, asked for once when the first market comes near */
export function createMarkets(index, ground) {
  const list = index.markets.map(decode);
  let asked = false;
  let failed = 0;

  function settle() {
    if (asked || failed > 2) return;
    asked = true;
    ground().then(({ pitches }) => {
      list.forEach((m, i) => { [m.pitches, m.lorries] = pitches[i].map(p => unpackPitches(m.x, m.z, p)); });
    }, () => { asked = false; failed++; });
  }

  return {
    list,
    near(x, z, r) {
      const out = list.filter(m => Math.hypot(m.x - x, m.z - z) < r + WIDE);
      if (out.length) settle();
      return out;
    },
    /** The next market that is held on this date within r metres, or null */
    onDate(x, z, date, r) {
      let best = null;
      let least = r;
      for (const m of list) {
        const d = Math.hypot(m.x - x, m.z - z);
        if (d < least && isMarketDay(m.days, date)) { least = d; best = m; }
      }
      return best;
    },
  };
}

/**
 * Brings market.traders and market.states up to the moment: every trader of today with { phase, goods } or null. The same objects as long as nothing changes, so that
 * market.version tells whether there is something new
 */
export function wake(market, ms, weather) {
  if (!market.pitches) return market;
  const now = dayOf(ms);
  const wet = weather === 'rain' || weather === 'snow' || weather === 'storm' ? weather : '';
  const today = `${now.number}${wet}`;
  const stamp = `${today},${Math.floor(now.hour * QUARTER)}`;
  if (market.stamp === stamp) return market;
  if (market.today !== today) {
    market.today = today;
    market.traders = tradersOf(market, market.pitches.length, now, wet);
    market.great = market.traders.length > 0 && isGreat(now);
  }
  market.stamp = stamp;
  market.now = now;
  market.states = market.traders.map(t => stateOf(t, now.hour));
  market.version = (market.version || 0) + 1;
  return market;
}
