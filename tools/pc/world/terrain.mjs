// Local, offline source for native map builds. Use inside a dedicated Node
// process, since the game's regional provider fetches URL-based resources.
import { readFileSync } from './build-inputs.mjs';
import { crossingMarks } from './markings.mjs';
import { roadAsset,roadInputs } from './streets.mjs';
import { inflateRawSync } from 'node:zlib';
import { decodeChunk, TERRAIN_TILE_SIZE, CHUNK_SIZE } from '../../../src/chunk-format.js';
import { SEOUL_DISTRICT_BOUNDARIES_URL,setSeoulDistrictBoundaries } from '../../../src/districts.js';
import { boundary } from '../../../public/app-ext/crossing.js';
import { possible } from '../../../src/region-travel.js';
import { createKoreaStreamer } from '../../../src/korea-stream.js';
import { buildTerrainTileMesh, chunkTerrainOffsets } from '../../../src/streamer.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import '../../../scripts/lib/han-river.mjs';

const root = new URL('../../../public/', import.meta.url);
const data = name => readFileSync(new URL(name, root));
const bytes = name => {
  const b = data(name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const atlas = JSON.parse(data('data/korea-atlas.json'));
export const manifest = JSON.parse(data('chunks/manifest.json'));
const local = new Set(manifest.terrain.tiles);
let isNorthern;
function north(x,z) {
  if (!possible(x,z)) return false;
  if (!isNorthern) {
    const b = inflateRawSync(data('data/frontier.bin'));
    isNorthern = boundary(b.buffer.slice(b.byteOffset,b.byteOffset + b.byteLength));
  }
  return isNorthern(x,z);
}
function northernTile(tx,tz) {
  // The game indexes these destination cells at 250 m. This is a map
  // export only. In-game crossing still uses the original confirmation.
  for (let i = 125; i < 1000; i += 250) for (let j = 125; j < 1000; j += 250)
    if (north(tx*1000+i,tz*1000+j)) return true;
  return false;
}
export function validTile(tx,tz) {
  if (![tx,tz].every(Number.isSafeInteger)) return false;
  const { x0,x1,z0,z1 } = atlas.bounds, s = TERRAIN_TILE_SIZE;
  return (tx*s < x1 && tz*s < z1 && (tx+1)*s > x0 && (tz+1)*s > z0) || northernTile(tx,tz);
}
export const targets = [
  ...WORLD_STATIC.districts.map(({ name, lat, lon }) => ['서울', name, lat, lon]),
  ...atlas.regions.map(row => row.slice(0, 4)),
].map(([province, name, lat, lon]) => ({ province, name, lat, lon }));

export function locate(lat, lon) {
  const b = atlas.bounds, o = manifest.origin;
  const x = (lon-o.lon)*o.kx, z = (o.lat-lat)*o.kz;
  if (![lat,lon].every(Number.isFinite) || (!north(x,z) &&
      (lat < b.latMin || lat > b.latMax || lon < b.lonMin || lon > b.lonMax)))
    throw Error('coordinates outside the Korea atlas');
  const tile = [Math.floor(x/TERRAIN_TILE_SIZE), Math.floor(z/TERRAIN_TILE_SIZE)];
  return { lat, lon, x, z, tile, chunk: [Math.floor(x/CHUNK_SIZE), Math.floor(z/CHUNK_SIZE)] };
}

async function localAsset(url) {
  if (url instanceof URL) return roadAsset(url);
  const relative = String(url);
  if (!/^(korea|data|north)\/[a-zA-Z0-9_.-]+$/.test(relative) || relative.endsWith('/..') || relative.endsWith('/.'))
    return new Response(null, { status: 404 });
  try {
    return new Response(data(relative));
  } catch (e) {
    if (e.code === 'ENOENT') return new Response(null, { status: 404 });
    throw e;
  }
}

export async function openMap() {
  const previous = globalThis.fetch;
  globalThis.fetch = localAsset;
  const restore = () => { globalThis.fetch = previous; };
  try {
    const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: path => path });
    await kr.readyP;
    const cache = new Map();
    async function prepare(tx,tz) {
      if (!kr.north && northernTile(tx,tz)) {
        await kr.enableNorth();
        cache.clear();
      }
    }
    function ground(tx, tz) {
      const key = tx + ',' + tz;
      if (!cache.has(key)) {
        if (cache.size >= 32) cache.delete(cache.keys().next().value);
        cache.set(key, local.has(key)
          ? bytes(manifest.terrain.template.replace('{tx}', tx).replace('{tz}', tz))
          : kr.buildTerrain(tx, tz));
      }
      return cache.get(key);
    }
    async function mesh(tx, tz) {
      await prepare(tx,tz);
      const seoul = local.has(tx + ',' + tz);
      const tile = await buildTerrainTileMesh(await ground(tx, tz), true, seoul);
      if (!seoul && !tile.lake) tile.lake = kr.getLakeData(tx,tz);
      return tile;
    }
    const originals=new Map();
    let districtsLoaded=false;
    function seoulCell(entry) {
      // The web boot loader supplies exact administrative polygons to
      // patchChunk. Its emergency rectangle cuts neighbouring cities off
      // at empty corners. Track the file only if a Seoul chunk needs it.
      if (!districtsLoaded) {
        setSeoulDistrictBoundaries(JSON.parse(data(SEOUL_DISTRICT_BOUNDARIES_URL)));
        districtsLoaded=true;
      }
      if (!originals.has(entry.file)) {
        if (originals.size>=40) originals.delete(originals.keys().next().value);
        originals.set(entry.file,bytes('chunks/'+entry.file));
      }
      return originals.get(entry.file);
    }
    async function neighbour(x,z) {
      const entry=manifest.chunks[x+','+z];
      if (entry) return seoulCell(entry);
      if (kr.hasLandChunk(x,z)) return (await kr.buildChunk(x,z)).raw;
    }
    async function cell(x, z, lod='near') {
      const key = x + ',' + z, entry = manifest.chunks[key];
      const tx = Math.floor(x/2), tz = Math.floor(z/2);
      await prepare(tx,tz);
      const { raw, reach } = entry ? { raw: await kr.patchChunk(x,z,seoulCell(entry)),reach:entry.reach }
        : await kr.buildChunk(x, z);
      const [demBuf, ...extraDemBufs] = await Promise.all(chunkTerrainOffsets(x, z, reach)
        .map(([i,j]) => ground(tx+i, tz+j)));
      const stripes=!entry && lod==='near' ? await kr.crossings(x,z) : null;
      return { key, buffer: raw, demBuf, extraDemBufs, roofParts: manifest.roofParts?.[key],
        ...await roadInputs(x,z,lod,!entry,neighbour),
        xw:lod==='near' ? crossingMarks(x,z,stripes) : undefined,
        walls: kr.north?.walls(x,z), crossing: kr.north?.crossing?.(x,z) };
    }
    let districts;
    async function buildings(tx,tz,close) {
      if (!kr.north?.sites?.length) return [];
      const {openLandmarks}=await import('./north.mjs');
      districts??=openLandmarks(kr.north.sites);
      return districts.buildings(tx,tz,close);
    }
    return { mesh, ground, cell, prepare, restore, buildings,
      clearTrees: chunk => kr.north?.clearTrees?.(chunk) };
  } catch (e) {
    restore();
    throw e;
  }
}

export async function inspectPlace(map, place) {
  const point = locate(place.lat, place.lon);
  const terrain = await map.mesh(...point.tile);
  const details = decodeChunk((await map.cell(...point.chunk)).buffer);
  if (!terrain?.idx?.length || !terrain.pos.every(Number.isFinite)) throw Error('invalid terrain');
  return { ...place, ...point, faces: terrain.idx.length/3, roads: details.roads.length,
    buildings: details.buildings.length };
}
