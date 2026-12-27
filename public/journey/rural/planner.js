import { cargoName, readyDay } from './packing.js';
import { marketHours, daily, invoice } from './daily.js';
import { apcs } from './jeju.js';
import { distance, source, regions, route } from './places.js';
import { available, channels } from './ledger.js';
import { crew } from './crew.js';
import { goods } from './products.js';

// A quote has to use a day on which the buyer accepts the cargo. The same
// rule works for a prospective order and an existing consignment. This does
// not reserve stock or promise an arrival time by road or ferry.
export function quote(lot, env, state) {
  const buyer = route(lot.region, lot.channel).at(-1);
  if (!buyer || env.day < lot.day) return null;
  const first = Math.max(env.day, readyDay(lot));
  const hours = marketHours(buyer, first, first === env.day ? env.hour : 0);
  const settlement = hours.next ?? first;
  const bill = invoice(lot, settlement, state);
  return {
    buyer, settlement, open: first === env.day && hours.open, start: hours.start, end: hours.end,
    eligible: settlement <= bill.due, ...bill,
  };
}

// Compare holding a specific lot over the next days. Do not replace stored
// goods with a new harvest or award another harvest bonus after a rollover.
export function holdOptions(lot, env, state) {
  const first = quote(lot, env, state);
  if (!first?.eligible) return [];
  const options = [first];
  for (let day = first.settlement + 1; day <= first.due; day++) {
    if (first.buyer.digits && !marketHours(first.buyer, day, first.start).open) continue;
    options.push({ ...invoice(lot, day, state), settlement: day });
  }
  return options;
}

export function nearestCentre(position) {
  let id = 21, best = Infinity;
  for (const [key, [lat, lon]] of Object.entries(apcs)) {
    const d = distance(position, { lat, lon });
    if (d < best) { id = Number(key); best = d; }
  }
  return id;
}

// A new pickup is different from holding a lot. Evaluate each day at the
// same KST minute as the current screen, including weekday and shift changes.
export function pickupForecast(region, crop, state, env) {
  const rows = [];
  for (let offset = 0; offset < 5; offset++) {
    const day = env.day + offset;
    const then = { ...env, day, month: new Date(day * 86400000).getUTCMonth() + 1 };
    const batch = daily(region, crop, day);
    const { max } = available(state, region, crop, then);
    const duty = crew(region, goods[crop], then);
    rows.push({ day, max: day < state.day ? 0 : max, harvest: duty.harvest, ...batch });
  }
  return rows;
}

export function compare(state, env, { region, centre, sort, openOnly, channel, pack = 'plain' } = {}) {
  if (state.lot || state.day > env.day) return [];
  const results = [];
  for (const [id, place] of Object.entries(regions)) {
    if (region && region !== id) continue;
    const site = id === 'jeju' ? centre ?? nearestCentre(env.position) : 0;
    const approach = distance(env.position, source(id, site));
    for (const crop of place.crops) {
      const { max } = available(state, id, crop, env, pack);
      if (!max) continue;
      const { harvest } = crew(id, goods[crop], env);
      const product = daily(id, crop, env.day);
      for (const kind of channels) {
        if (channel && channel !== kind) continue;
        const lot = { region: id, crop, channel: kind, day: env.day, centre: site, quantity: max, harvest };
        if (pack !== 'plain') lot.pack = pack;
        const bill = quote(lot, env, state);
        if (!bill?.eligible || (openOnly && !bill.open)) continue;
        const km = (approach + bill.metres) / 1000;
        results.push({
          lot, bill, approach, name: cargoName(lot, product.fresh),
          efficiency: Number.isFinite(km) && km > 0 ? bill.points / km : 0,
        });
      }
    }
  }
  // Native stable sort preserves catalogue order on ties, including unknown
  // positions. Neither coordinates nor prices are persisted by the planner.
  return results.sort((a, b) => {
    if (sort === 'near' && a.approach !== b.approach) return a.approach - b.approach;
    if (sort === 'rate' && a.efficiency !== b.efficiency) return b.efficiency - a.efficiency;
    return b.bill.points - a.bill.points || a.bill.settlement - b.bill.settlement ||
      a.bill.metres - b.bill.metres;
  });
}
