// One letter for the current body. No roster, clock listener or pending work between visits.
import { addDays } from '../lib/game-day.js';

export const needs = { hun:'포만감', ene:'에너지', fun:'재미', soc:'교감', hyg:'청결' };
export const skills = { cook:'요리', fit:'체력', charm:'매력', know:'지식', sing:'노래' };

function preferred(n, need) {
  if (need === 'soc') {
    if (n.family_type && !/혼자|1인/.test(n.family_type)) return 'family';
    if (n.rel?.some(r => r[1] === 'f')) return 'friend';
  }
  if (need === 'fun') {
    const hobbies = String(n.hobbies_and_interests || '');
    if (/독서|도서|책 읽기/.test(hobbies)) return 'library';
    if (/노래|음악/.test(hobbies)) return 'duet';
  }
}

function valid(entry) {
  return entry?.wish && Object.hasOwn(needs, entry.need) && entry.answers?.length === 2 &&
    entry.answers.every(a => a.power && a.reply && a.tomorrow && a.mood &&
      Object.hasOwn(skills, a.skill) && a.extra !== entry.need && Object.hasOwn(needs, a.extra));
}

function receiptDay(state) {
  const date = Array.isArray(state.miracle) && state.miracle[0];
  return typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) ? date : '';
}

// Only the latest answer is saved, by stable story ID, never by its array position in the catalog.
// Online play can move the calendar back. Do not overwrite an offline answer from a later day.
export function letter(data, n, state, day) {
  const [when, last, pick] = Array.isArray(state.miracle) ? state.miracle : [];
  const reply = valid(data[last]) && (pick === 0 || pick === 1) && data[last].answers[pick];
  if (reply && when === day) return { day, reply };
  if (receiptDay(state) >= day) return { later:when };
  const yesterday = reply && when === addDays(day, -1) ? reply.tomorrow : '';

  // Lowest need first. Rotate ties and story variants deterministically across people and days.
  let seed = Date.parse(day) / 864e5;
  for (const c of n.uuid) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const keys = Object.keys(needs);
  const low = Math.min(...keys.map(k => state.n[k]));
  const tied = keys.filter(k => state.n[k] === low);
  const need = tied[seed % tied.length], first = preferred(n, need);
  const pool = Object.keys(data).filter(id => data[id].need === need && (!yesterday || id !== last) &&
    (id === first || id !== 'family' && id !== 'friend'));
  const id = pool.includes(first) ? first : pool[seed % pool.length];
  const entry = data[id];
  if (!valid(entry)) throw Error('Invalid prayer data');
  return { day, id, entry, yesterday };
}

// The receipt, diary and effects are one body save. Never impersonate a shop, contact or job action.
export function grant(life, offer, choice, day) {
  const state = life.state, entry = offer.entry, answer = entry?.answers[choice];
  if (!answer || (choice !== 0 && choice !== 1) || offer.day !== day || receiptDay(state) >= day) return;
  const before = { ...state.n };
  state.miracle = [day, offer.id, choice];
  const saved = life.apply([answer.power, { [entry.need]:100, [answer.extra]:20 }, answer.mood, answer.skill, 8], answer.reply);
  const changes = [entry.need, answer.extra].map(k => [k, Math.round(before[k]), Math.round(state.n[k])]);
  return { reply:answer, changes, saved };
}
