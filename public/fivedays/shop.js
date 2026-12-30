// Buying at a stall: what it offers today, what it costs after a bargain, and what is in the bag. Pure rules but for keep().
//   The bargain is that of public/journey/haggle-core.js (Shift+H beside a stall): the share it took off holds at every stall of that market for the rest of the day.
import { CROPS } from '../countryside/roadside/crops.js';
import { displayCrops } from './harvest.js';
import { shortCounty } from './regions.js';
import { GOODS, goodsOf } from './goods.js';

const COIN = 100;

/** Won to pay. cut: share taken off, 0 to 1 */
export const priceOf = (won, cut = 0) => Math.max(COIN, Math.round(won * (1 - cut) / COIN) * COIN);

/** Share off at a market on a day from what the journey noted down */
export const cutOf = (bargain, name, day) => (bargain?.market === name && bargain.day === day ? bargain.share : 0);

// County specialties from regions.js. Promote only what is in season.
const SPECIALTIES = {
  sauce: { 순창: '고추장', 예천: '참기름' },
  garlic: { 창녕: '양파', 무안: '양파', 의성: '마늘', 남해: '마늘', 단양: '마늘' },
  herbs: { 정선: '황기' },
  greens: { 해남: '배추', 진도: '대파', 고양: '열무' },
  cakes: { 의령: '망개떡' },
  baskets: { 담양: '대나무' },
};

// A local harvest can precede general availability (Jeju tangerines in October).
// Even then, use the same price and bag key as in the regular season.
const fruitRows = new Map(GOODS.fruit.map(row => [row[0].split(' ')[0], row]));

export function offers({ kind, seed }, market, month) {
  const all = goodsOf(kind, month);
  const from = seed % all.length;
  const list = all.slice(from).concat(all.slice(0, from));
  if (kind === 'fruit' && market.now) {
    const crops = displayCrops(market, month, market.now.day, seed);
    const first = [];
    for (const crop of crops) {
      const row = fruitRows.get(CROPS[crop].name);
      if (!row || first.some(g => g.name === row[0])) continue;
      const [name, icon, price, source] = row;
      const i = list.findIndex(g => g.name === name);
      first.push(i < 0 ? { name, icon, price, source } : list.splice(i, 1)[0]);
    }
    return first.concat(list);
  }
  const local = SPECIALTIES[kind]?.[shortCounty(market.county)];
  if (local) {
    const i = list.findIndex(g => g.name.startsWith(local));
    if (i > 0) list.unshift(list.splice(i, 1)[0]);
  }
  return list;
}

/** Puts a purchase into the kept record: { bag: { name: count }, towns: { market: count } }. Answers how many markets have been bought at */
export function keep(kept, name, market) {
  kept.bag ||= {};
  kept.towns ||= {};
  kept.bag[name] = (kept.bag[name] || 0) + 1;
  kept.towns[market] = (kept.towns[market] || 0) + 1;
  return Object.keys(kept.towns).length;
}
