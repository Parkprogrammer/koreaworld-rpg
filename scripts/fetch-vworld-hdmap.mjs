#!/usr/bin/env node
// V-World WFS 2.0 NGII Precision Road Map (정밀도로지도) GeoJSON 수집기 -> KO-OP ngii-hdmap JSON
// 사용법: node scripts/fetch-vworld-hdmap.mjs [--bbox=S,W,N,E] [--layers=links,surfaceLines,surfaceMarks,signals] [--tile=0.005] [--out=raw/ngii-hdmap/vworld-hdmap.json] [--domain=http://localhost:5199]
// 필요 환경변수: VWORLD_API_KEY (선택: VWORLD_DOMAIN)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VWORLD_HDMAP_LAYERS,
  resolveHdMapLayerKey,
  splitBbox,
  buildWfsUrl,
  convertWfsGeoJsonToHdMap,
} from './lib/vworld-hdmap.js';

function loadDotEnv(envPath = '.env') {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

function redactSecret(text, secret) {
  let out = String(text || '');
  if (secret) out = out.split(secret).join('[REDACTED]');
  return out.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

function parseServiceException(body) {
  const m = String(body || '').match(/<(?:\w+:)?ExceptionText[^>]*>([\s\S]*?)<\/(?:\w+:)?ExceptionText>/i)
    || String(body || '').match(/<ServiceException[^>]*>([\s\S]*?)<\/ServiceException>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch a single V-World WFS GeoJSON tile with retry and rate-limit backoff.
 */
export async function fetchWfsTile({
  typename,
  bbox,
  key,
  domain = 'http://localhost:5199',
  maxFeatures = 1000,
  retries = 3,
  timeoutMs = 20000,
  fetchImpl = fetch,
}) {
  const url = buildWfsUrl({ typename, bbox, key, domain, maxFeatures });

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // V-World checks the key against the HTTP Referer (the registered service URL); the domain
      // query parameter alone is rejected with INCORRECT_KEY when no Referer is sent (2026-12-13).
      const referer = /^https?:\/\//.test(domain) ? (domain.endsWith('/') ? domain : `${domain}/`) : `http://${domain}/`;
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Referer: referer } });
      if (res.status === 429 || res.status >= 500) {
        if (attempt === retries) throw new Error(`HTTP ${res.status}`);
        const retryAfter = Number(res.headers?.get?.('retry-after'));
        const backoff = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 1000 * (2 ** attempt);
        await sleep(backoff);
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const raw = await res.text();
      const trimmed = raw.trim();
      if (!trimmed) {
        return { type: 'FeatureCollection', features: [] };
      }

      if (trimmed.startsWith('<')) {
        const exc = parseServiceException(trimmed);
        throw new Error(`V-World WFS exception: ${exc || 'XML response instead of GeoJSON'}`);
      }

      const json = JSON.parse(trimmed);
      if (json?.response?.status === 'ERROR') {
        const msg = json.response.error?.text || 'UNKNOWN';
        throw new Error(`V-World WFS error: ${msg}`);
      }
      if (json?.type === 'FeatureCollection' && Array.isArray(json.features)) {
        return json;
      }
      if (Array.isArray(json?.features)) {
        return { type: 'FeatureCollection', features: json.features };
      }
      return { type: 'FeatureCollection', features: [] };
    } catch (err) {
      const safeMsg = redactSecret(err?.message || String(err), key);
      if (attempt === retries) {
        throw new Error(safeMsg);
      }
      await sleep(1000 * (2 ** attempt));
    }
  }
  return { type: 'FeatureCollection', features: [] };
}

/**
 * Parse CLI arguments for fetch-vworld-hdmap.
 */
export function parseCliArgs(argv = process.argv.slice(2), env = process.env) {
  const opt = (name, def) => {
    const f = argv.find(a => a.startsWith(`--${name}=`));
    return f ? f.slice(name.length + 3) : def;
  };

  const bboxStr = opt('bbox', '37.492,127.020,37.504,127.036');
  const bbox = bboxStr.split(',').map(Number);
  if (bbox.length !== 4 || bbox.some(v => !Number.isFinite(v)) || bbox[0] >= bbox[2] || bbox[1] >= bbox[3]) {
    throw new Error('Invalid --bbox format. Expected --bbox=S,W,N,E with S < N and W < E');
  }

  const layersStr = opt('layers', 'links,surfaceLines,surfaceMarks,signals');
  const rawLayers = layersStr.trim().toLowerCase() === 'all'
    ? Object.keys(VWORLD_HDMAP_LAYERS)
    : layersStr.split(',').map(s => s.trim()).filter(Boolean);

  const layers = [];
  for (const name of rawLayers) {
    const key = resolveHdMapLayerKey(name);
    if (!key) {
      throw new Error(`Unknown HD Map layer "${name}". Available: ${Object.keys(VWORLD_HDMAP_LAYERS).join(', ')}`);
    }
    if (!layers.includes(key)) layers.push(key);
  }
  if (!layers.length) {
    throw new Error('At least one layer must be specified via --layers');
  }

  const tileDeg = Number(opt('tile', '0.005'));
  if (!Number.isFinite(tileDeg) || tileDeg <= 0) {
    throw new Error(`Invalid --tile value: ${tileDeg}`);
  }

  const maxFeatures = Number(opt('max-features', '1000'));
  if (!Number.isInteger(maxFeatures) || maxFeatures < 1) {
    throw new Error(`Invalid --max-features value: ${maxFeatures}`);
  }

  const delayMs = Number(opt('delay', '150'));
  if (!Number.isFinite(delayMs) || delayMs < 0) {
    throw new Error(`Invalid --delay value: ${delayMs}`);
  }

  const out = opt('out', 'raw/ngii-hdmap/vworld-hdmap.json');
  const domain = opt('domain', env.VWORLD_DOMAIN || 'http://localhost:5199');
  return { bbox, layers, tileDeg, maxFeatures, delayMs, out, domain };
}

async function runCli() {
  loadDotEnv();

  const key = process.env.VWORLD_API_KEY;
  if (!key) {
    console.error('Missing VWORLD_API_KEY. Set VWORLD_API_KEY in your environment or .env (see docs/NGII-HDMAP-GUIDE.md).');
    process.exit(1);
  }

  let cfg;
  try {
    cfg = parseCliArgs(process.argv.slice(2), process.env);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const tiles = splitBbox(cfg.bbox, cfg.tileDeg);
  console.log(
    `[vworld-hdmap] Fetching ${cfg.layers.length} layers x ${tiles.length} tiles ` +
    `(bbox=${cfg.bbox.join(',')}, tile=${cfg.tileDeg} deg)`
  );

  const layerResults = {};
  let cappedTiles = 0;

  for (const layerKey of cfg.layers) {
    const typename = VWORLD_HDMAP_LAYERS[layerKey];
    const collections = [];
    let rawCount = 0;

    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const fc = await fetchWfsTile({
        typename,
        bbox: tile,
        key,
        domain: cfg.domain,
        maxFeatures: cfg.maxFeatures,
      });
      const count = fc.features.length;
      rawCount += count;
      if (count >= cfg.maxFeatures) {
        cappedTiles++;
        console.warn(
          `[vworld-hdmap] Warning: ${layerKey} (${typename}) tile ${i + 1}/${tiles.length} hit maxFeatures=${cfg.maxFeatures}; consider a smaller --tile`
        );
      }
      collections.push(fc);
      if (cfg.delayMs > 0 && i + 1 < tiles.length) {
        await sleep(cfg.delayMs);
      }
    }

    layerResults[layerKey] = collections;
    console.log(`[vworld-hdmap]   ${layerKey} (${typename}): ${rawCount} raw features across ${tiles.length} tiles`);
  }

  const hdmap = convertWfsGeoJsonToHdMap(layerResults, { bbox: cfg.bbox });
  fs.mkdirSync(path.dirname(cfg.out), { recursive: true });
  fs.writeFileSync(cfg.out, JSON.stringify(hdmap, null, 2));

  const st = hdmap.stats;
  console.log(
    `[vworld-hdmap] Saved -> ${cfg.out} ` +
    `(nodes=${st.nodes}, links=${st.links}, lineMarks=${st.lineMarks}, stopLines=${st.stopLines}, ` +
    `surfaceMarks=${st.surfaceMarks}, crosswalks=${st.crosswalks}, turnArrows=${st.turnArrows}, ` +
    `signals=${st.signals}, driveways=${st.driveways}, sidewalks=${st.sidewalks}, speedBumps=${st.speedBumps}, ` +
    `elev=${st.elevRange ? `${st.elevRange.min}..${st.elevRange.max}m` : 'n/a'})`
  );
  if (cappedTiles > 0) {
    console.warn(`[vworld-hdmap] ${cappedTiles} tile requests hit maxFeatures=${cfg.maxFeatures}. Re-run with a smaller --tile to avoid truncation.`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runCli().catch(err => {
    console.error(`[vworld-hdmap] Failed: ${redactSecret(err?.message || String(err), process.env.VWORLD_API_KEY)}`);
    process.exit(1);
  });
}
