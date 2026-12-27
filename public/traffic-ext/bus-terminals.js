// 전국 버스터미널 목록을 필요한 시도만 받아 고속버스 행선지에 붙인다 (번들 밖 모듈, bus-boarding.js가 고속버스 정류장에 섰을 때 처음 부른다).
// 목록(index.json 약 2 KB)과 행선지가 있는 시도의 파일(시도마다 10 KB 아래)만 받고, 정류장을 떠나 release()가 불리면 모두 놓는다. 그리는 것은 없다.
// Lazy loader of the terminal list: only the provinces that hold the current coach destinations, dropped again on release().
import { decode, provincesFor, tagPlaces } from './bus-terminals-core.js';

const BASE = '../data/bus-terminals/';
const read = (f, signal) => fetch(new URL(BASE + f, import.meta.url), { signal }).then(r => r.ok ? r.json() : null);
const INDEX = 'index';

/** get(filename, signal) resolves to a provincial page, the index, or null. */
export function createTerminalPlaces(get = read) {
  const pages = new Map(), pending = new Map(), attempts = new Map();
  let index, last, all;

  function cancel(slug) {
    const request = pending.get(slug);
    if (request) {
      pending.delete(slug);
      clearTimeout(request.timer);
      request.abort();
    }
    attempts.delete(slug);
  }

  // Retry only on another request for these destinations, never on a timer.
  // A visit that ends while a file is decoding cannot overwrite a later one.
  async function request(slug) {
    const count = attempts.get(slug) || 0;
    if (pending.has(slug) || count >= 2) return;
    attempts.set(slug, count + 1);
    const task = new AbortController();
    pending.set(slug, task);
    task.timer = setTimeout(() => {
      if (pending.get(slug) === task) pending.delete(slug);
      task.abort();
    }, 6000);
    task.timer.unref?.();
    try {
      const data = await get(slug + '.json', task.signal);
      if (!data || pending.get(slug) !== task) return;
      if (slug === INDEX) {
        if (!Array.isArray(data.p)) return;
        index = data;
        if (last) prefetch(last);
      } else {
        const ko = index.p.find(p => p[0] === slug)?.[1] || '';
        pages.set(slug, decode(data, ko));
        all = null;
      }
    } catch {
      // Keep the original, untagged destination selectable while offline.
    } finally {
      clearTimeout(task.timer);
      if (pending.get(slug) === task) pending.delete(slug);
    }
  }

  function release() {
    last = all = null;
    for (const slug of pending.keys()) cancel(slug);
    pages.clear();
    attempts.clear();
  }

  function prefetch(places) {
    if (!places.length) return release();
    last = places;
    if (!index) return request(INDEX);
    const needed = provincesFor(index, places);
    for (const slug of pages.keys()) if (!needed.includes(slug)) {
      pages.delete(slug);
      all = null;
    }
    for (const slug of attempts.keys()) if (slug !== INDEX && !needed.includes(slug)) cancel(slug);
    for (const slug of needed) if (!pages.get(slug)) request(slug);
  }
  return {
    prefetch, release,
    tag(places) {
      prefetch(places);
      if (!pages.size) return places;
      // Preserve index order for ties across overlapping visits and
      // out-of-order downloads. Flatten just once when opening the picker.
      all ||= index.p.flatMap(([slug]) => pages.get(slug) || []);
      return all.length ? tagPlaces(places, all) : places;
    },
    get loaded() { return [...pages.keys()]; },
  };
}
