import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { nature } from './nature.mjs';
import { culture } from './culture.mjs';
import { community } from './community.mjs';
import { schools } from './schools.mjs';
import { transit } from './transit.mjs';
import { nameLeaves, spatialLeaves } from './partition.mjs';

const check = process.argv.includes('--check');
const root = new URL('../../public/', import.meta.url);
const pages = new URL('korea/regional-pages/', root);
const manifest = new URL('app-ext/regional-index.json', root);
if (!check) mkdirSync(pages, { recursive: true });
const stale = new Set(readdirSync(pages).filter(name => /^[a-f0-9]{20}\.json$/.test(name)));
const encode = data => JSON.stringify(data) + '\n';
const hashes = new Set();
let largest = 0;

function save(url, text) {
  if (check) {
    if (readFileSync(url, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + url.pathname);
  } else writeFileSync(url, text);
}

function page(rows) {
  const text = encode(rows);
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
  if (!hashes.has(hash)) {
    save(new URL(hash + '.json', pages), text);
    hashes.add(hash);
    stale.delete(hash + '.json');
    largest = Math.max(largest, Buffer.byteLength(text));
  }
  return hash;
}

const groups = new Map();
const sources = {};
const seen = new Set();
for (const provider of [nature, culture, schools, community, transit]) {
  for await (const { name, x, z, kind, source } of provider()) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !/^[a-z]+$/.test(kind) ||
        !name || name.length > 100 || /[<>\p{Cc}\p{Cf}]/u.test(name)) throw Error('Invalid ' + kind + ': ' + name);
    if (sources[kind] && sources[kind] !== source) throw Error('Ambiguous source');
    sources[kind] = source;
    const row = [name, Math.round(x), Math.round(z), kind];
    const key = JSON.stringify(row);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind).push(row);
  }
}

function index(partition) {
  const files = [];
  const keys = partition((i, rows) => { files[i] = page(rows); });
  return keys.map((key, i) => [...key, files[i]]);
}

const nearby = {};
for (const [kind, rows] of groups) {
  nearby[kind] = index(emit => spatialLeaves(rows, emit));
  console.log(kind, rows.length, sources[kind]);
}
const all = [...groups.values()].flat();
const ko = index(emit => nameLeaves(all, false, emit));
const en = index(emit => nameLeaves(all, true, emit));
const catalog = encode({ version: 1, nearby, ko, en, sources });
save(manifest, catalog);
if (check && stale.size) throw Error('Unreferenced regional pages');
for (const file of stale) unlinkSync(new URL(file, pages));
console.log({ rows: all.length, pages: hashes.size, largest, catalogBytes: Buffer.byteLength(catalog) });
