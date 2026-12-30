import { townName } from './towns.js';
export { townName };

// These are catalogue categories, not mutually exclusive descriptions of
// the real world. A historic market can also be a tourist attraction.
const kinds = {
  museum: ['박물관과 미술관', 'Museums and galleries'],
  heritage: ['국가유산', 'National heritage'],
  market: ['전통시장과 상점가', 'Traditional markets and shopping streets'],
  park: ['도시공원', 'Urban parks'],
  forest: ['자연휴양림', 'Recreational forests'],
  library: ['도서관', 'Libraries'],
  attraction: ['관광지', 'Tourist attractions'],
  tree: ['보호수', 'Protected trees'],
};
const categoryHint = /박물관|미술관|시장|상점가|공원|휴양림|도서관|관광지|보호수|museum|gallery|market|park|forest|library|tourist|protected tree/i;
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu, '');

function shuffled(items, random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Index both languages before selecting a city. A name shared by two
// towns cannot identify a town, even if only one of them is in the round.
function catalogue(rows, en) {
  const places = [], towns = new Map(), owners = new Map(), categories = new Map();
  function record(map, name, value) {
    if (!map.has(name)) map.set(name, value);
    else if (map.get(name) !== value) map.set(name, null);
  }
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 8) continue;
    const [cityId, kind, ko, english, factKo, factEn, source, ref] = row;
    if (!Object.hasOwn(kinds, kind) || ref == null || !String(ref).trim()) continue;
    if (![cityId, ko, english, factKo, factEn, source].every(v => typeof v === 'string' && v.trim())) continue;
    const name = (en ? english : ko).trim(), town = townName(cityId, en);
    const aliases = [normalize(ko), normalize(english)];
    if (aliases.some(s => !s)) continue;
    for (const alias of aliases) {
      record(owners, alias, cityId);
      record(categories, cityId + '/' + alias, kind);
    }
    towns.set(cityId, town);
    const stem = en ? town.split(',')[0].replace(/ City$/, '') : cityId.split(' ').at(-1).replace(/[시군]$/, '');
    const mentionsTown = normalize(name).includes(normalize(stem));
    places.push({
      cityId, kind, town, name, aliases, mentionsTown, source, row,
      fact: en ? factEn : factKo, key: JSON.stringify([cityId, source, ref]),
    });
  }
  const distinct = places.filter(p => p.aliases.every(a => categories.get(p.cityId + '/' + a) === p.kind));
  const geographic = distinct.filter(p => !p.mentionsTown && p.aliases.every(a => owners.get(a) === p.cityId));
  return { distinct, geographic, towns: [...new Set(towns.values())] };
}

function choice(question, correct, alternatives, random) {
  const wrong = [...new Set(alternatives)].filter(s => s !== correct);
  if (wrong.length < 2) return null;
  const options = shuffled([correct, ...shuffled(wrong, random).slice(0, 2)], random);
  return { question, options, answer: options.indexOf(correct) };
}

export function makeRound(rows, { cityId, en = false, random = Math.random, limit = 5 } = {}) {
  if (!Array.isArray(rows) || !Number.isFinite(limit) || limit < 1) return [];
  const { distinct, geographic, towns } = catalogue(rows, en);
  const labels = Object.values(kinds).map(pair => pair[en ? 1 : 0]);
  const inScope = p => !cityId || p.cityId === cityId;
  const cards = [], used = new Set(), prompts = new Set(), names = new Set();
  const full = () => cards.length >= Math.floor(limit);
  function available(p) {
    return !used.has(p.key) && !p.aliases.some(a => names.has(a));
  }
  function add(p, card) {
    if (!card || prompts.has(card.question)) return false;
    prompts.add(card.question);
    used.add(p.key);
    for (const alias of p.aliases) names.add(alias);
    cards.push({ ...card, cityId: p.cityId, fact: p.fact, source: p.source, key: p.key });
    return true;
  }

  const pool = shuffled(distinct.filter(inScope), random);
  // One field note per town round, two different registers per province.
  // Share the same key, map pin and review history as the original card.
  if (limit >= 3) {
    const sources = new Set();
    for (const p of pool) {
      if (!available(p) || sources.has(p.source)) continue;
      const q = recordQuestion(p, distinct, en, random);
      if (!q || !add(p, choice(q.question, q.correct, q.wrong, random))) continue;
      sources.add(p.source);
      if (cityId || sources.size === 2) break;
    }
  }

  // In a city round the town is already on screen. Jeju has only two
  // municipalities. Neither case should ask for a town from three names.
  const canAskTown = !cityId && towns.length >= 3;
  for (const p of shuffled(geographic.filter(inScope), random)) {
    if (!available(p)) continue;
    const where = () => canAskTown && choice(en
      ? `Which city or county is home to ${p.name}?`
      : `‘${p.name}’의 소재지는 어느 시군일까요?`, p.town, towns, random);
    const which = () => {
      const prompt = en ? `Which place is in ${p.town}?` : `${p.town}에 있는 장소는 어디일까요?`;
      if (prompts.has(prompt)) return null;
      const other = geographic.filter(q => q.cityId !== p.cityId);
      const similar = other.filter(q => q.kind === p.kind);
      return choice(prompt, p.name, (similar.length >= 2 ? similar : other).map(q => q.name), random);
    };
    if (canAskTown && random() < 0.5) add(p, where());
    else if (!add(p, which())) add(p, where());
    if (full()) return cards;
  }

  // Prefer places whose names do not spell out their category. Retain
  // an easier question for small packs where no geographical clue works.
  for (const easy of [false, true]) {
    for (const p of pool) {
      if (!available(p) || categoryHint.test(p.name) !== easy) continue;
      const prompt = en
        ? `Which category lists ${p.name} in ${p.town}?`
        : `${p.town}에서 ‘${p.name}’의 분류는 무엇일까요?`;
      add(p, choice(prompt, kinds[p.kind][en ? 1 : 0], labels, random));
      if (full()) return cards;
    }
  }
  return cards;
}

// Use only paired excerpts in the selected province. A new wording, an
// untranslated figure or a short list falls back to the usual place card.
// The first capture is the entire answer. Leave its unit in the question.
const fields = {
  '15012894': [
    [/끝자리가 (\d 또는 \d)인/, /(?:ending in|end in) (\d or \d)\./],
    [/개설 연도는 (\d{4})년/, /opening year is (\d{4})\./],
  ],
  khs: [[/지정 연도는 (\d{4})년/, /designated as .+ in (\d{4})\.$/]],
  '15012890': [
    [/면적이 ([\d,]+(?:\.\d+)?)㎡/, /covers ([\d,]+(?:\.\d+)?) square meters/],
    [/공원 지정 고시 연도는 (\d{4})년/, /notice dates to (\d{4})\./],
  ],
  '15013109': [
    [/열람 좌석 ([\d,]+)석/, /([\d,]+) reading seats/],
    [/도서 ([\d,]+)권/, /([\d,]+) books/],
  ],
  '15013111': [[/수용 인원은 ([\d,]+)명/, /capacity of ([\d,]+)\./]],
  '15021141': [[/주차 공간이 ([\d,]+)면/, /([\d,]+) parking spaces/]],
  '15017323': [[/어른 관람료는 ([\d,]+)원/, /([\d,]+) won for adults/]],
};

function excerpt(row, pair, en) {
  const ko = pair[0].exec(row[4]), english = pair[1].exec(row[5]);
  if (!ko || !english || ko[1].replace(/ 또는 /, ' or ') !== english[1]) return;
  return en ? english : ko;
}

// Jeju has only two municipalities. Its opening and designation years
// can share a timeline even when neither register has three entries.
const years = new Map([
  ['15012894', fields['15012894'][1]],
  ['15012890', fields['15012890'][1]],
  ['khs', fields.khs[0]],
]);

// A market date and an opening year must never share alternatives.
// Keep only two other values, even for a province with dozens of libraries.
export function recordQuestion(place, places, en, random) {
  if (!Object.hasOwn(fields, place.source)) return;
  const pairs = fields[place.source];
  const first = Math.floor(random() * pairs.length);
  for (let offset = 0; offset < pairs.length; offset++) {
    const pair = pairs[(first + offset) % pairs.length];
    const hit = excerpt(place.row, pair, en);
    if (!hit) continue;
    const start = hit.index + hit[0].indexOf(hit[1]);
    const prompt = place.fact.slice(0, start) + '___' + place.fact.slice(start + hit[1].length);
    // Don't give the answer away in another sentence of the same fact.
    if (prompt.includes(hit[1])) continue;
    const wrong = [];
    const from = Math.floor(random() * places.length);
    for (let i = 0; i < places.length; i++) {
      const other = places[(from + i) % places.length];
      if (other.key === place.key) continue;
      const field = other.source === place.source ? pair :
        pair === years.get(place.source) && years.get(other.source);
      if (!field) continue;
      const value = excerpt(other.row, field, en)?.[1];
      if (!value || value === hit[1] || wrong.includes(value)) continue;
      wrong.push(value);
      if (wrong.length === 2) {
        return { question: place.town + ' / ' + place.name + '\n' + prompt, correct: hit[1], wrong };
      }
    }
  }
}
