// Local, offline source for native map builds. Use inside a dedicated Node
// process, since the game's regional provider fetches URL-based resources.
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readFileSync } from './build-inputs.mjs';
import { inflateRawSync } from 'node:zlib';
import { decodeChunk, TERRAIN_TILE_SIZE, CHUNK_SIZE } from '../../../src/chunk-format.js';
import { boundary } from '../../../public/app-ext/crossing.js';
import { hdChunk, paintChunk } from '../../../public/traffic-ext/hd-roads.js';
import { possible } from '../../../src/region-travel.js';
import { createKoreaStreamer } from '../../../src/korea-stream.js';
import { setHanRiverData } from '../../../src/hanriver.js';
import { buildTerrainTileMesh, chunkTerrainOffsets, decodeSurfaceTile, sampleTri, settleBankTrees } from '../../../src/streamer.js';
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

const localRoot = pathToFileURL(realpathSync(root)).href+'/';
export async function localAsset(url) {
  const name=String(url);
  const relative = name.startsWith(localRoot) ? name.slice(localRoot.length).split('?')[0] : name;
  // Permit original game data only. Never follow a link out of the verified
  // public directory or pass through a URL to a live account / external host.
  if (!/^(?:korea|data|north|models)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:json|bin|glb|fmb)$/.test(relative))
    return new Response(null, { status: 404 });
  try {
    const path = realpathSync(new URL(relative,root));
    if (!pathToFileURL(path).href.startsWith(localRoot)) return new Response(null,{status:404});
    return new Response(readFileSync(path));
  } catch (e) {
    if (e.code === 'ENOENT') return new Response(null, { status: 404 });
    throw e;
  }
}

// Same packed crossing centres and direction convention as the game.
let crossingData;
function crossings(key) {
  if (!crossingData) {
    const view=new DataView(bytes('data/seoul-crossings.bin')), count=view.getUint32(6,true);
    if (view.byteLength!==10+14*count) throw Error('Bad crossing table');
    crossingData=new Map();
    for(let offset=10;offset<view.byteLength;offset+=14) {
      const x=view.getInt32(offset,true)/10, z=view.getInt32(offset+4,true)/10;
      const dx=view.getInt16(offset+8,true)/10000, dz=view.getInt16(offset+10,true)/10000;
      const cell=Math.floor(x/CHUNK_SIZE)+','+Math.floor(z/CHUNK_SIZE);
      if (!crossingData.has(cell)) crossingData.set(cell,[]);
      crossingData.get(cell).push(x-1.8*dx,z-1.8*dz,dx,dz,view.getUint8(offset+12)/10,view.getUint8(offset+13));
    }
  }
  return crossingData.has(key) ? Float32Array.from(crossingData.get(key)) : undefined;
}

export async function openMap() {
  setHanRiverData(JSON.parse(data('data/han-river.json')));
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
    async function cell(x, z, lod='near') {
      const key = x + ',' + z, entry = manifest.chunks[key];
      const tx = Math.floor(x/2), tz = Math.floor(z/2);
      await prepare(tx,tz);
      const { raw, reach } = entry ? { raw: await kr.patchChunk(x,z,bytes('chunks/' + entry.file)) }
        : await kr.buildChunk(x, z);
      const [demBuf, ...extraDemBufs] = await Promise.all(chunkTerrainOffsets(x, z, reach)
        .map(([i,j]) => ground(tx+i, tz+j)));
      const near=lod==='near', meta=entry || {tx:x,tz:z,kr:1};
      const hd=near ? await hdChunk(meta) : entry ? null : {paint:await paintChunk(meta)};
      const nbBufs=[];
      if (near) for(let a=x-1;a<=x+1;a++) for(let b=z-1;b<=z+1;b++) {
        if (a===x && b===z) continue;
        const other=manifest.chunks[a+','+b];
        if (other) nbBufs.push(bytes('chunks/'+other.file));
        else if (kr.hasLandChunk(a,b)) nbBufs.push((await kr.buildChunk(a,b)).raw);
      }
      const seoul=near && crossings(key);
      const regional=near && !entry ? await kr.crossings(x,z) : null;
      const xw=regional?.length ? Float32Array.from([...(seoul||[]),...regional]) : seoul||undefined;
      return { key, buffer: raw, demBuf, extraDemBufs, roofParts: manifest.roofParts?.[key],
        hd, nbBufs, xw,
        walls: kr.north?.walls(x,z), crossing: kr.north?.crossing?.(x,z) };
    }
    // The worker starts from the raw DEM. Replay the source bank pass on
    // its corrected tile before publishing either street or district trees.
    let bank;
    function hasTile(x,z) {
      const tx=Math.floor(x/TERRAIN_TILE_SIZE),tz=Math.floor(z/TERRAIN_TILE_SIZE);
      if (!local.has(tx+','+tz)) return false;
      if (!bank || bank.tx!==tx || bank.tz!==tz) bank=decodeSurfaceTile(ground(tx,tz));
      return true;
    }
    function height(x,z) {
      return sampleTri(bank.heights,bank.n,bank.n,bank.x0,bank.z0,bank.cell,x,z,bank.cover);
    }
    function cover(x,z) {
      const i=Math.round((x-bank.x0)/bank.cell),j=Math.round((z-bank.z0)/bank.cell);
      return bank.cover[j*bank.n+i];
    }
    function clearTrees(chunk) {
      kr.north?.clearTrees?.(chunk);
      settleBankTrees(chunk,hasTile,height,cover);
    }
    return { mesh, ground, cell, prepare, restore, korea:kr, clearTrees };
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
