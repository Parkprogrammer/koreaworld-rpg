import { clock, decodeTile, localRows, tileKey } from './population-clock.js';

async function read(key) {
  const r = await fetch(new URL('../population-v1/' + key + '.bin', import.meta.url));
  if (!r.ok) throw Error('Census tile ' + r.status);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// Coalesce requests while travelling. Only the most recent neighbourhood is posted.
export function populationStream(send, load = read) {
  let sim, meta, pending, busy = false;
  const cache = new Map();
  async function tile(key) {
    let t = cache.get(key);
    if (!t) t = decodeTile(await load(key));
    cache.delete(key);
    cache.set(key,t);
    if (cache.size > 8) cache.delete(cache.keys().next().value);
    return t;
  }
  return async request => {
    pending = request;
    if (busy) return;
    busy = true;
    try {
      if (!sim) {
        const [idx, bytes] = await Promise.all([load('index'),load('clock')]);
        meta = JSON.parse(new TextDecoder().decode(idx));
        meta.tiles = new Set(meta.tiles);
        sim = clock(new Uint8Array(bytes));
      }
      while (pending) {
        const m = pending;
        pending = null;
        const stats = sim.advance(m), rows = {};
        const groups = new Map();
        for (const [x,z] of m.tiles) {
          const k = tileKey(x,z);
          if (!meta.tiles.has(k)) continue;
          if (!groups.has(k)) groups.set(k,new Set());
          groups.get(k).add(x+','+z);
        }
        for (const [k,chunks] of groups) {
          const t = await tile(k);
          if (pending) break;
          localRows(t,meta,sim,chunks,rows);
        }
        if (!pending) send({t:'census',key:m.key,stats,rows});
      }
    } catch (e) {
      send({t:'census',error:String(e)});
    } finally {
      busy = false;
    }
  };
}
