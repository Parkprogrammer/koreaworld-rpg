import { copyStop, appendStop } from './plan.js';

const LIMIT = 8;
const RADIUS = 30000;

export function visitLinks(encoded, origin, count, visit) {
  if (typeof encoded !== 'string' || encoded.length > 2200) throw Error('Invalid links');
  const bytes = atob(encoded);
  let id = -1;
  for (let i = 0; i < bytes.length; i++) {
    let gap = bytes.charCodeAt(i);
    if (gap >= 128) {
      const low = bytes.charCodeAt(++i);
      if (gap === 128 || !(low < 128)) throw Error('Invalid stop gap');
      gap = (gap - 128) * 128 + low;
    }
    id += gap;
    if (!gap || id === origin || id >= count) throw Error('Invalid destination');
    visit(id);
  }
}

const compare = (a, b) => a.total - b.total || a.start - b.start || a.from - b.from || a.to - b.to;

// Rank access to the stops, never an inferred travel time. Retain only the
// best eight. Do not expand all nationwide pairs or the reverse graph.
function checkGraph(data, graph) {
  const { places, pages } = data;
  if (graph.v !== 1 || !Array.isArray(graph.links) || graph.links.length !== places.length ||
      JSON.stringify(graph.pages) !== JSON.stringify(pages)) throw Error('Stale coach links');
}

export function pairs(data, graph, origin, destination) {
  checkGraph(data, graph);
  const { places } = data;
  return rankPairs(places, origin, destination, (from, visit) => {
    if (places[from][3]) visitLinks(graph.links[from], from, places.length, visit);
  });
}

// A terminal ID includes the side of the road. Do not join by label, or
// infer a reverse trip. Decode each shared interchange at most once and
// keep only onward calls in range of the destination.
export function transfers(data, graph, origin, destination) {
  checkGraph(data, graph);
  const { places } = data;
  const a = copyStop(origin), b = copyStop(destination);
  const result = [], onward = new Map();
  const chord = (p, q) => Math.hypot(p[1] - q[1], p[2] - q[2]);
  function nearby(via) {
    if (onward.has(via)) return onward.get(via);
    const targets = [];
    visitLinks(graph.links[via], via, places.length, to => {
      const p = places[to], end = Math.hypot(p[1] - b[3], p[2] - b[4]);
      if (end <= RADIUS) targets.push({ to, end, second: chord(places[via], p) });
    });
    onward.set(via, targets);
    return targets;
  }
  const rank = (x, y) => x.total - y.total || x.span - y.span || compare(x, y) || x.via - y.via;
  places.forEach((p, from) => {
    if (!p[3]) return;
    const start = Math.hypot(p[1] - a[3], p[2] - a[4]);
    if (start > RADIUS) return;
    const direct = new Set();
    visitLinks(graph.links[from], from, places.length, id => direct.add(id));
    for (const via of direct) {
      if (!places[via][3]) continue;
      const first = chord(p, places[via]);
      for (const { to, end, second } of nearby(via)) {
        if (to === from || direct.has(to)) continue;
        const total = start + end;
        if (result.length === LIMIT && total > result[LIMIT - 1].total) continue;
        const route = { from, via, to, start, end, total, span: first + second };
        const i = result.findIndex(other => rank(route, other) < 0);
        if (i < 0) result.push(route);
        else result.splice(i, 0, route);
        if (result.length > LIMIT) result.pop();
      }
    }
  });
  return result;
}

export function rankPairs(places, origin, destination, destinations) {
  const a = copyStop(origin), b = copyStop(destination);
  const result = [];
  places.forEach(([, x, z], from) => {
    const start = Math.hypot(x - a[3], z - a[4]);
    if (start > RADIUS) return;
    destinations(from, to => {
      const [, tx, tz] = places[to];
      const end = Math.hypot(tx - b[3], tz - b[4]);
      if (end > RADIUS) return;
      const total = start + end;
      if (result.length === LIMIT && total > result[LIMIT - 1].total) return;
      const candidate = { from, to, start, end, total };
      const i = result.findIndex(other => compare(candidate, other) < 0);
      if (i < 0) result.push(candidate);
      else result.splice(i, 0, candidate);
      if (result.length > LIMIT) result.pop();
    });
  });
  return result;
}

// Insert only missing kerbs. Keep the original labels and island landing
// information where the player already selected a terminal as an endpoint.
export function insertRide(stops, leg, kerbs) {
  const result = stops.slice(0, leg + 1);
  const same = (a, b) => a[3] === b[3] && a[4] === b[4];
  if (!same(stops[leg], kerbs[0])) result.push(kerbs[0]);
  if (!same(stops[leg + 1], kerbs[1])) result.push(kerbs[1]);
  return result.concat(stops.slice(leg + 1)).reduce(appendStop, []);
}
