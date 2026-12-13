// Transport-independent, one instance per player identity. All times are supplied
// by the caller in epoch milliseconds. No private dialogue enters the relay.
export const MAX_PEOPLE = 192, MAX_HOPS = 3, TTL = 86400000;
const brief = s => typeof s === 'string' ? s.slice(0, 64) : '';
const valid = id => typeof id === 'string' && id.length > 0 && id.length <= 128;

export function citizenMemory(snapshot, changed = () => {}) {
  const people = new Map();
  let latest = null;
  if (snapshot?.version === 1 && Array.isArray(snapshot.people)) {
    for (const p of snapshot.people.slice(-MAX_PEOPLE)) {
      if (!valid(p?.id) || !Array.isArray(p.news)) continue;
      const news = p.news.filter(r => valid(r?.text) && Number.isFinite(r.until) &&
        valid(r.origin) && Number.isFinite(r.at) &&
        (!r.path || (Array.isArray(r.path) && r.path.length === r.hops && r.path.every(valid))) &&
        Number.isInteger(r.hops) && r.hops >= 0 && r.hops <= MAX_HOPS).slice(-3);
      people.set(p.id, { id:p.id, visits:p.visits >>> 0, place:brief(p.place), previous:brief(p.previous), last:+p.last || 0, news });
      for (const r of news) if (!latest || r.until > latest.until) latest = r;
    }
  }
  function save(id, patch) {
    const p = { id, visits:0, last:0, place:'', previous:'', news:[], ...people.get(id), ...patch };
    people.delete(id);
    people.set(id,p);
    if (people.size > MAX_PEOPLE) people.delete(people.keys().next().value);
    changed();
  }
  function heard(id, now, text) {
    return people.get(id)?.news.findLast(r => r.until > now && (!text || r.text === text));
  }
  function apply({ type, id, at, place, text, to, name }) {
    if (!valid(id) || !Number.isFinite(at)) return null;
    const p = people.get(id);
    if (type === 'talk') {
      if (p?.last >= at) return null;
      const visit = !p?.last || at-p.last >= 60000;
      const previous = visit ? p?.place : p?.previous;
      save(id,{ previous:previous || '', visits:(p?.visits || 0) + Number(visit), last:at, place:brief(place) });
      return null;
    }
    let r;
    if (type === 'seed') {
      text = brief(text).trim();
      if (!text || heard(id,at,text)) return null;
      latest = r = { text, origin:id, hops:0, until:at+TTL, at };
    } else if (type === 'share') {
      if (!valid(to) || id === to) return null;
      const src = heard(id,at,text);
      if (!src || src.hops >= MAX_HOPS || src.at > at || src.origin === to ||
          src.path?.includes(to) || heard(to,at,src.text)) return null;
      r = { ...src, from:id, via:brief(name), at, hops:src.hops+1, path:[...(src.path || []),id] };
      id = to;
    } else return null;
    const previous = people.get(id)?.news.filter(x => x.until > at) || [];
    save(id,{ news:[...previous.slice(-2),r] });
    return r;
  }
  return {
    apply, heard, recall:id => people.get(id), active:now => latest?.until > now ? latest.text : null,
    snapshot:() => ({ version:1, people:[...people.values()] }),
  };
}

// Only invoked at an actual meeting. Prefer a new story, never repeat it on a loop.
export function exchangeNews(memory, a, b, at) {
  for (const [speaker,listener] of [[a,b],[b,a]]) {
    const r = memory.apply({type:'share',id:speaker.uuid,to:listener.uuid,name:speaker.displayName,at});
    if (r) return {speaker,listener,r};
  }
  return null;
}
