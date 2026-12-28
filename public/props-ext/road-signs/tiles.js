// The road sign tiles around the player (public/data/road-signs/, and guide-boards/ with its own decoder). A tile is asked for when the player comes within reach of it and the four last
// used are kept: 16 km tiles and a reach of little over 1 km meet at one corner at most. No DOM, no three.
import { decodeTile, TILE } from './codec.js';

const KEEP = 4, RETRY = 15e3;

const signs = (id, t) => { const { shields, boards } = decodeTile(id, t); return [shields, boards]; };

// get(file): the parsed JSON of a file of the folder, or a rejection. now(): milliseconds. decode(id, json): the lists of rows
// that visit gets.
export function createSignTiles(get, now = Date.now, decode = signs) {
  const tiles = new Map();
  let index = null, version = 0, dead = false;
  const list = () => index ||= Promise.resolve().then(() => get('index.json')).then(j => {
    if (j?.size !== TILE || !Array.isArray(j.tiles)) throw Error('Bad road sign index');
    return new Set(j.tiles);
  }).catch(e => { index = null; throw e; });
  const load = id => {
    const e = { data: null, failed: null };
    tiles.set(id, e);
    // a tile the index does not list has no signs: that is an answer, not a failure
    list().then(async has => { if (has.has(id) && !dead) e.data = decode(id, await get(id + '.json')); }).then(() => { if (e.data && tiles.get(id) === e) version++; }, () => { e.failed = now(); });
  };
  return {
    // counts up when a tile comes in, so the drawing knows to build again, and differs once a failed tile may be asked for again
    get version() {
      for (const e of tiles.values()) if (e.failed !== null && now() - e.failed >= RETRY) return version + 'r';
      return version;
    },
    get size() { return tiles.size; },
    // visit(...lists of rows: shields, boards) for every loaded tile within r of (x, z); asks for the ones not there yet
    near(x, z, r, visit) {
      if (dead) return;
      for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++) {
        const id = i + '_' + j, old = tiles.get(id);
        if (!old || (old.failed !== null && now() - old.failed >= RETRY)) { tiles.delete(id); load(id); continue; }
        tiles.delete(id); tiles.set(id, old); // last used
        if (old.data) visit(...old.data);
      }
      while (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
    },
    dispose() { dead = true; tiles.clear(); },
  };
}
