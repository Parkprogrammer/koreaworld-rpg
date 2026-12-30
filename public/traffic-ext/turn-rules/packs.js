// The turn restrictions of the street graph outside Seoul: the tiles under a new graph are asked for when it is built and its
// forbidden turns go into graph.tb, the set the cars, the dispatcher and the player's autopilot already ask in Seoul
// (carjack/street-traffic.js fills that part). Nothing waits for a tile: until it is in, the junctions are as before.
import { decodeTurns, TILE } from './codec.js';
import { resolveTurns, PAIR, REACH } from './resolve.js';

const KEEP = 4; // tiles in memory. A graph reaches 1.7 km and a tile is 16 km, so four meet at a corner at most

// Cars choose their next road up to 150 m ahead, some before the rules were in. Those choose again, except within SETTLED m of
// the junction, where a car is already in its lane and signalling.
const SETTLED = 30;
export function chooseAgain(agents, banned) {
  let n = 0;
  for (const a of agents) {
    const e = a.edge;
    if (!a.active || !e || a.cv) continue;
    if (a.nx && a.n2 && a.n2e === a.nx && banned(a.nx, a.n2)) { a.n2 = a.n2e = null; n++; }
    if (a.nf === e && a.nx && banned(e, a.nx) && e.L - a.motion[0] > SETTLED) { a.nf = a.nx = a.n2 = a.n2e = a.rc = null; a.turn = 0; n++; }
  }
  return n;
}

// get(file): ArrayBuffer or JSON of public/data/regional-turns, null when it cannot be had
export function createTurnRules(graph, get, agents = []) {
  const tiles = new Map();
  let index = null, turn = 0, own = [];
  const listed = () => index ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (!Array.isArray(j?.tiles)) throw Error('Missing turn index');
    return new Set(j.tiles);
  }).catch(error => { index = null; throw error; });
  // The rules of a tile. An unlisted tile has none. A failed request is forgotten, so the next graph asks again.
  function rulesOf(id) {
    const p = tiles.get(id) || listed().then(async set => set.has(id) ? decodeTurns(id, await get(id + '.bin')) : [])
      .catch(() => { if (tiles.get(id) === p) tiles.delete(id); return []; });
    tiles.delete(id); tiles.set(id, p); // last used
    while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
    return p;
  }
  // Forget the turns of the graph that goes. Its edge ids are used again.
  function leave() {
    turn++;
    for (const k of own) graph.tb?.delete(k);
    own = [];
  }
  return {
    // A new graph outside Seoul: its edges and nodes begin at these indices. Resolves to the number of forbidden turns.
    async enter(fromEdge, fromNode) {
      leave();
      const now = turn, { nodes } = graph, ids = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = fromNode; i < nodes.length; i++) { const [x, z] = nodes[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      // A surveyed turn may lie across the tile boundary from its graph node.
      x0 -= REACH; x1 += REACH; z0 -= REACH; z1 += REACH;
      const c = v => Math.floor(v / TILE);
      for (let i = c(x0); i <= c(x1); i++) for (let j = c(z0); j <= c(z1); j++) ids.push(i + '_' + j);
      const rules = [];
      let pending;
      function apply() {
        pending = null;
        if (now !== turn) return;
        // Two tiles can name the same junction. Recheck ways in and out together:
        // a later tile can invalidate a ban that was safe on its own.
        const { pairs } = resolveTurns(rules, graph, fromEdge, fromNode);
        graph.tb ||= new Set();
        // Only remove restrictions added here, even when another source
        // already banned the same turn before the first tile arrived.
        let keep = 0;
        for (const k of own) {
          if (pairs.has(k)) own[keep++] = k;
          else graph.tb.delete(k);
        }
        own.length = keep;
        const before = graph.tb.size;
        for (const k of pairs) if (!graph.tb.has(k)) {
          graph.tb.add(k);
          own.push(k);
        }
        if (graph.tb.size > before) chooseAgain(agents, (e, f) => graph.tb.has(e.id * PAIR + f.id));
      }
      await Promise.all(ids.map(id => rulesOf(id).then(pack => {
        if (now !== turn) return;
        const before = rules.length;
        for (const r of pack) {
          if (r.x >= x0 && r.x <= x1 && r.z >= z0 && r.z <= z1) rules.push(r);
        }
        // Resolve cached tiles in one pass without waiting on network requests.
        if (rules.length > before) return pending ||= Promise.resolve().then(apply);
      })));
      return now === turn ? own.length : 0;
    },
    leave,
    get size() { return own.length; },
  };
}
