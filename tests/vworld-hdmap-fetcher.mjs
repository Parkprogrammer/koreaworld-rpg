// Unit tests for V-World WFS 2.0 HD Map fetcher, URL builder, bbox tiler, and GeoJSON converter.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  VWORLD_HDMAP_LAYERS,
  VWORLD_HDMAP_PRESETS,
  resolvePresetRegions,
  tileKey,
  loadCheckpoint,
  saveCheckpoint,
  isTileCompleted,
  markTileCompleted,
  splitBbox,
  buildWfsUrl,
  convertWfsGeoJsonToHdMap,
  mergeHdMapOutputs,
} from '../scripts/lib/vworld-hdmap.js';
import { fetchWfsTile, parseCliArgs, runFetchJob } from '../scripts/fetch-vworld-hdmap.mjs';
import { wgs84ToLocal } from '../scripts/lib/ngii-hdmap.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

// 1. Layer registry completeness
{
  assert.equal(VWORLD_HDMAP_LAYERS.nodes, 'lt_p_a1node');
  assert.equal(VWORLD_HDMAP_LAYERS.links, 'lt_l_a2link');
  assert.equal(VWORLD_HDMAP_LAYERS.surfaceLines, 'lt_l_b2surfacelinemark');
  assert.equal(VWORLD_HDMAP_LAYERS.surfaceMarks, 'lt_c_b3surfacemark');
  assert.equal(VWORLD_HDMAP_LAYERS.signals, 'lt_p_c1trafficlight');
  assert.equal(VWORLD_HDMAP_LAYERS.driveways, 'lt_c_a3drivewaysection');
  assert.equal(VWORLD_HDMAP_LAYERS.sidewalks, 'lt_c_a4subsidiarysection');
  assert.equal(VWORLD_HDMAP_LAYERS.speedBumps, 'lt_c_c4speedbump');
}

// 2. WFS URL construction (EPSG:4326 ymin,xmin,ymax,xmax order)
{
  const urlStr = buildWfsUrl({
    typename: 'links',
    bbox: [37.492, 127.020, 37.497, 127.025],
    key: 'TEST-KEY-NOT-REAL',
    domain: 'http://localhost:5199',
    maxFeatures: 500,
  });
  const u = new URL(urlStr);
  assert.equal(u.origin + u.pathname, 'https://api.vworld.kr/req/wfs');
  assert.equal(u.searchParams.get('service'), 'WFS');
  assert.equal(u.searchParams.get('version'), '1.1.0');
  assert.equal(u.searchParams.get('request'), 'GetFeature');
  assert.equal(u.searchParams.get('typename'), 'lt_l_a2link');
  assert.equal(u.searchParams.get('srsname'), 'EPSG:4326');
  assert.equal(u.searchParams.get('output'), 'application/json');
  assert.equal(u.searchParams.get('maxfeatures'), '500');
  assert.equal(u.searchParams.get('domain'), 'http://localhost:5199');
  assert.equal(u.searchParams.get('key'), 'TEST-KEY-NOT-REAL');

  // Verify ymin,xmin,ymax,xmax (S,W,N,E) order for EPSG:4326
  const parts = u.searchParams.get('bbox').split(',').map(Number);
  assert.deepEqual(parts, [37.492, 127.02, 37.497, 127.025]);
  assert.ok(parts[0] < 40 && parts[1] > 120, 'EPSG:4326 WFS 1.1.0 bbox must be lat,lon (ymin,xmin,ymax,xmax)');

  // Raw typename also accepted
  const u2 = new URL(buildWfsUrl({
    typename: 'lt_c_c4speedbump',
    bbox: [37.492, 127.020, 37.497, 127.025],
    key: 'TEST-KEY-NOT-REAL',
  }));
  assert.equal(u2.searchParams.get('typename'), 'lt_c_c4speedbump');

  // Validation errors
  assert.throws(() => buildWfsUrl({ typename: 'links', bbox: [37.5, 127.0, 37.4, 127.1], key: 'K' }), /Invalid bbox/);
  assert.throws(() => buildWfsUrl({ typename: 'links', bbox: [37.4, 127.0, 37.5, 127.1], key: '' }), /Missing VWORLD_API_KEY/);
}

// 3. Bbox tiling
{
  const tiles = splitBbox([37.49, 127.02, 37.50, 127.03], 0.005);
  assert.equal(tiles.length, 4);
  assert.deepEqual(tiles[0], [37.49, 127.02, 37.495, 127.025]);
  assert.deepEqual(tiles[3], [37.495, 127.025, 37.5, 127.03]);

  // Non-divisible bbox covers exact outer bounds without slivers
  const tiles2 = splitBbox([37.492, 127.020, 37.504, 127.036], 0.005);
  assert.equal(tiles2.length, 3 * 4);
  for (const [s, w, n, e] of tiles2) {
    assert.ok(n > s && n - s <= 0.005 + 1e-9);
    assert.ok(e > w && e - w <= 0.005 + 1e-9);
  }
  assert.equal(Math.min(...tiles2.map(t => t[0])), 37.492);
  assert.equal(Math.min(...tiles2.map(t => t[1])), 127.02);
  assert.equal(Math.max(...tiles2.map(t => t[2])), 37.504);
  assert.equal(Math.max(...tiles2.map(t => t[3])), 127.036);

  // Small bbox returns 1 tile
  const single = splitBbox([37.495, 127.025, 37.497, 127.027], 0.005);
  assert.equal(single.length, 1);
  assert.deepEqual(single[0], [37.495, 127.025, 37.497, 127.027]);
}

// 4. GeoJSON FeatureCollection conversion across all 8 layers + deduplication
{
  const lat0 = 37.49795;
  const lon0 = 127.02762;
  const [expX, expY, expZ] = wgs84ToLocal(lat0, lon0, 22.5, SEOUL_ORIGIN);

  const fcNodesTile1 = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_p_a1node.1',
        geometry: { type: 'Point', coordinates: [lon0, lat0, 22.5] },
        properties: { id: 'N001', nodetype: 1, itsnodeid: 'ITS1' },
      },
    ],
  };
  const fcNodesTile2Dup = {
    type: 'FeatureCollection',
    features: [
      // Duplicate of N001 from adjacent tile overlap
      {
        type: 'Feature',
        id: 'lt_p_a1node.1',
        geometry: { type: 'Point', coordinates: [lon0, lat0, 22.5] },
        properties: { id: 'N001', nodetype: 1, itsnodeid: 'ITS1' },
      },
      {
        type: 'Feature',
        id: 'lt_p_a1node.2',
        geometry: { type: 'Point', coordinates: [lon0 + 0.0005, lat0 + 0.0005, 30.2] },
        properties: { id: 'N002', nodetype: 4 },
      },
    ],
  };

  const fcLinks = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_l_a2link.10',
        geometry: {
          type: 'MultiLineString',
          coordinates: [[[lon0, lat0, 22.5], [lon0 + 0.0005, lat0 + 0.0005, 30.2]]],
        },
        properties: {
          id: 'L001',
          fromnodeid: 'N001',
          tonodeid: 'N002',
          roadtype: 5,
          linktype: 4,
          laneno: 2,
          maxspeed: 60,
          length: 71.4,
        },
      },
      // Duplicate by GeoJSON feature.id (no properties.id)
      {
        type: 'Feature',
        id: 'lt_l_a2link.11',
        geometry: {
          type: 'LineString',
          coordinates: [[lon0, lat0, 18.0], [lon0 - 0.0004, lat0, 15.0]],
        },
        properties: { roadtype: 4, linktype: 5, laneno: 1, maxspeed: 50 },
      },
      {
        type: 'Feature',
        id: 'lt_l_a2link.11',
        geometry: {
          type: 'LineString',
          coordinates: [[lon0, lat0, 18.0], [lon0 - 0.0004, lat0, 15.0]],
        },
        properties: { roadtype: 4, linktype: 5, laneno: 1, maxspeed: 50 },
      },
    ],
  };

  const fcSurfaceLines = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_l_b2surfacelinemark.1',
        geometry: { type: 'LineString', coordinates: [[lon0 - 0.0001, lat0, 22.5], [lon0 + 0.0001, lat0, 22.5]] },
        properties: { id: 'SL01', type: '530', kind: '530', r_linkid: 'L001' },
      },
      {
        type: 'Feature',
        id: 'lt_l_b2surfacelinemark.2',
        geometry: { type: 'LineString', coordinates: [[lon0, lat0, 22.5], [lon0, lat0 + 0.0003, 23.0]] },
        properties: { id: 'LL01', type: '211', kind: '501', r_linkid: 'L001' },
      },
    ],
  };

  const fcSurfaceMarks = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_c_b3surfacemark.1',
        geometry: {
          type: 'Polygon',
          coordinates: [[[lon0, lat0, 22.5], [lon0 + 0.0001, lat0, 22.5], [lon0 + 0.0001, lat0 + 0.0001, 22.5], [lon0, lat0, 22.5]]],
        },
        properties: { id: 'CW01', type: '4', kind: '5321', linkid: 'L001' },
      },
      {
        type: 'Feature',
        id: 'lt_c_b3surfacemark.2',
        geometry: {
          type: 'MultiPolygon',
          coordinates: [[[[lon0, lat0 + 0.0002, 22.6], [lon0 + 0.00005, lat0 + 0.0002, 22.6], [lon0 + 0.00005, lat0 + 0.00025, 22.6], [lon0, lat0 + 0.0002, 22.6]]]],
        },
        properties: { id: 'TA01', type: '1', kind: '5371', linkid: 'L001' },
      },
    ],
  };

  const fcSignals = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_p_c1trafficlight.1',
        geometry: { type: 'Point', coordinates: [lon0 + 0.00005, lat0 - 0.00002, 28.4] },
        properties: { id: 'TL01', type: '1', subtype: '101', linkid: 'L001', postid: 'P01' },
      },
    ],
  };

  const fcDriveways = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_c_a3drivewaysection.1',
        geometry: {
          type: 'Polygon',
          coordinates: [[[lon0, lat0], [lon0 + 0.0002, lat0], [lon0 + 0.0002, lat0 + 0.0002], [lon0, lat0]]],
        },
        properties: { id: 'DW01', roadtype: 1, kind: '1' },
      },
    ],
  };

  const fcSidewalks = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_c_a4subsidiarysection.1',
        geometry: {
          type: 'Polygon',
          coordinates: [[[lon0 - 0.0002, lat0], [lon0, lat0], [lon0, lat0 + 0.0002], [lon0 - 0.0002, lat0]]],
        },
        properties: { id: 'SW01', type: '2', kind: '201' },
      },
    ],
  };

  const fcSpeedBumps = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'lt_c_c4speedbump.1',
        geometry: {
          type: 'Polygon',
          coordinates: [[[lon0, lat0 + 0.0001, 22.5], [lon0 + 0.00004, lat0 + 0.0001, 22.5], [lon0 + 0.00004, lat0 + 0.00012, 22.5], [lon0, lat0 + 0.0001, 22.5]]],
        },
        properties: { id: 'SB01', type: '1', linkid: 'L001' },
      },
    ],
  };

  const hdmap = convertWfsGeoJsonToHdMap(
    {
      nodes: [fcNodesTile1, fcNodesTile2Dup],
      links: fcLinks,
      surfaceLines: fcSurfaceLines,
      surfaceMarks: fcSurfaceMarks,
      signals: fcSignals,
      driveways: fcDriveways,
      sidewalks: fcSidewalks,
      lt_c_c4speedbump: fcSpeedBumps,
    },
    { bbox: [37.492, 127.020, 37.504, 127.036] }
  );

  assert.equal(hdmap.source, 'vworld-wfs-hdmap');
  assert.equal(hdmap.license, 'KOGL Type 1');
  assert.equal(hdmap.measured, true);
  assert.equal(hdmap.crs, 'EPSG:4326');
  assert.deepEqual(hdmap.bbox, [37.492, 127.020, 37.504, 127.036]);

  // Deduplication and counts
  assert.equal(hdmap.stats.nodes, 2);
  assert.equal(hdmap.stats.links, 2);
  assert.equal(hdmap.stats.lineMarks, 2);
  assert.equal(hdmap.stats.stopLines, 1);
  assert.equal(hdmap.stats.surfaceMarks, 2);
  assert.equal(hdmap.stats.crosswalks, 1);
  assert.equal(hdmap.stats.turnArrows, 1);
  assert.equal(hdmap.stats.signals, 1);
  assert.equal(hdmap.stats.driveways, 1);
  assert.equal(hdmap.stats.sidewalks, 1);
  assert.equal(hdmap.stats.speedBumps, 1);

  // Local coordinate accuracy vs wgs84ToLocal
  const n1 = hdmap.layers.nodes[0];
  assert.equal(n1.id, 'N001');
  assert.ok(Math.abs(n1.pos[0] - expX) < 0.01);
  assert.ok(Math.abs(n1.pos[1] - expY) < 0.01);
  assert.ok(Math.abs(n1.pos[2] - expZ) < 0.01);

  // Overpass / underpass classification
  assert.equal(hdmap.layers.links[0].isOverpass, true);
  assert.equal(hdmap.layers.links[0].isUnderpass, false);
  assert.deepEqual(hdmap.layers.links[0].elevRange, [22.5, 30.2]);
  assert.equal(hdmap.layers.links[1].id, 'lt_l_a2link.11');
  assert.equal(hdmap.layers.links[1].isUnderpass, true);

  assert.equal(hdmap.layers.stopLines[0].id, 'SL01');
  assert.equal(hdmap.layers.crosswalks[0].id, 'CW01');
  assert.equal(hdmap.layers.turnArrows[0].id, 'TA01');
  assert.equal(hdmap.layers.signals[0].pos[1], 28.4);
  assert.equal(hdmap.layers.driveways[0].id, 'DW01');
  assert.equal(hdmap.layers.sidewalks[0].id, 'SW01');
  assert.equal(hdmap.layers.speedBumps[0].id, 'SB01');
}

// Missing elevation must not flatten an elevated structure or change its range.
{
  const feature = (id, coords) => ({ type: 'Feature', id, geometry: { type: 'LineString', coordinates: coords } });
  const a = [126.96, 37.52], b = [126.97, 37.53];
  const two = feature('xy', [a, [...b, null]]);
  const onlyXY = convertWfsGeoJsonToHdMap({ links: [two] });
  assert.equal(onlyXY.stats.elevRange, null);
  assert.equal(onlyXY.layers.links[0].elevRange, null);
  assert.equal(onlyXY.elevationComplete, false);
  assert.equal(onlyXY.stats.missingZ, 2);
  const partial = convertWfsGeoJsonToHdMap({ links: [feature('mixed', [a, [...b, 8.2]])], surfaceMarks: [two] });
  assert.equal(partial.layers.links[0].pts[0][1], null);
  assert.equal(partial.layers.surfaceMarks[0].center[1], null);
  assert.deepEqual(partial.stats.elevRange, { min: 8.2, max: 8.2 });
  const sea = convertWfsGeoJsonToHdMap({ links: [feature('z', [[...a, 0], [...b, 8]])] });
  assert.equal(sea.elevationComplete, true);
  assert.deepEqual(sea.layers.links[0].elevRange, [0, 8]);
  assert.equal(convertWfsGeoJsonToHdMap().measured, false);
  const resumed = mergeHdMapOutputs(mergeHdMapOutputs(onlyXY, onlyXY), sea);
  assert.equal(resumed.stats.missingZ, 2);
  assert.equal(resumed.elevationComplete, false);
  assert.deepEqual(resumed.stats.elevRange, { min: 0, max: 8 });
  const tile = text => fetchWfsTile({
    typename: 'links', bbox: [37.51, 126.95, 37.52, 126.96], key: 'test', retries: 0,
    fetchImpl: async (_, options) => {
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Referer, 'http://localhost:5199/');
      return { ok: true, text: async () => text };
    },
  });
  await assert.rejects(tile(''), /Empty/);
  await assert.rejects(tile('{"status":"ERROR"}'), /feature collection/);
  assert.deepEqual((await tile('{"type":"FeatureCollection","features":[]}')).features, []);
}

// 5. CLI arg parsing + fetchWfsTile secret redaction on error
{
  const parsed = parseCliArgs([
    '--bbox=37.49,127.02,37.50,127.03',
    '--layers=links,signals',
    '--tile=0.004',
    '--out=raw/ngii-hdmap/custom.json',
    '--domain=http://example.local',
  ]);
  assert.deepEqual(parsed.bbox, [37.49, 127.02, 37.50, 127.03]);
  assert.deepEqual(parsed.layers, ['links', 'signals']);
  assert.equal(parsed.tileDeg, 0.004);
  assert.equal(parsed.out, 'raw/ngii-hdmap/custom.json');
  assert.equal(parsed.domain, 'http://example.local');

  const secret = 'SUPER-SECRET-API-KEY-12345';
  await assert.rejects(
    () => fetchWfsTile({
      typename: 'links',
      bbox: [37.49, 127.02, 37.495, 127.025],
      key: secret,
      retries: 0,
      fetchImpl: async url => {
        throw new Error(`network failure for ${url}`);
      },
    }),
    err => {
      assert.ok(!err.message.includes(secret), 'API key must never appear in error messages');
      assert.ok(err.message.includes('[REDACTED]'));
      return true;
    }
  );
}

// 6. Presets and resolvePresetRegions
{
  assert.deepEqual(VWORLD_HDMAP_PRESETS.gangnam.bbox, [37.492, 127.020, 37.506, 127.040]);
  assert.deepEqual(VWORLD_HDMAP_PRESETS['seoul-core'].bbox, [37.48, 126.88, 37.60, 127.12]);
  assert.deepEqual(VWORLD_HDMAP_PRESETS.seoul.bbox, [37.425, 126.764, 37.702, 127.184]);

  const expectedCities = [
    'seoul', 'busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong',
    'suwon', 'changwon', 'cheongju', 'jeonju', 'cheonan', 'gangneung', 'wonju', 'pohang', 'jeju',
  ];
  assert.equal(VWORLD_HDMAP_PRESETS['major-cities'].length, 17);
  assert.deepEqual(VWORLD_HDMAP_PRESETS['major-cities'].map(r => r.id), expectedCities);

  assert.ok(VWORLD_HDMAP_PRESETS.korea.length > 17, 'korea preset must include highway corridors beyond 17 cities');
  const koreaIds = new Set(VWORLD_HDMAP_PRESETS.korea.map(r => r.id));
  for (const cid of expectedCities) {
    assert.ok(koreaIds.has(cid), `korea preset must include ${cid}`);
  }
  for (const corridorPrefix of ['gyeongbu', 'yeongdong', 'seohaean', 'honam', 'jungbu', 'namhae']) {
    assert.ok(
      VWORLD_HDMAP_PRESETS.korea.some(r => r.id.includes(corridorPrefix)),
      `korea preset must include ${corridorPrefix} corridor`
    );
  }

  // Validate every preset region has valid Korean WGS84 bounds and bilingual names
  for (const r of [VWORLD_HDMAP_PRESETS.gangnam, VWORLD_HDMAP_PRESETS['seoul-core'], ...VWORLD_HDMAP_PRESETS.korea]) {
    assert.ok(r.id && r.nameKo && r.nameEn);
    const [s, w, n, e] = r.bbox;
    assert.ok(s >= 33.0 && n <= 38.7 && s < n, `Invalid latitude bounds for ${r.id}`);
    assert.ok(w >= 125.0 && e <= 130.5 && w < e, `Invalid longitude bounds for ${r.id}`);
  }

  assert.equal(resolvePresetRegions('gangnam').length, 1);
  assert.equal(resolvePresetRegions('major-cities').length, 17);
  assert.equal(resolvePresetRegions('korea').length, VWORLD_HDMAP_PRESETS.korea.length);
  assert.deepEqual(resolvePresetRegions('busan').map(r => r.id), ['busan']);
  assert.deepEqual(resolvePresetRegions('seoul,busan').map(r => r.id), ['seoul', 'busan']);
  assert.deepEqual(resolvePresetRegions('seoul,seoul,busan').map(r => r.id), ['seoul', 'busan']);
  assert.deepEqual(resolvePresetRegions(null, [37.49, 127.02, 37.50, 127.03])[0].id, 'custom');
  assert.throws(() => resolvePresetRegions('atlantis'), /Unknown preset or region/);
}

// 7. --dry-run CLI execution (spawns real CLI without VWORLD_API_KEY)
{
  const envWithoutKey = { ...process.env };
  delete envWithoutKey.VWORLD_API_KEY;
  const stdout = execFileSync(
    process.execPath,
    ['scripts/fetch-vworld-hdmap.mjs', '--preset=major-cities', '--dry-run'],
    { env: envWithoutKey, encoding: 'utf8' }
  );
  assert.ok(stdout.includes('Dry-run plan: 17 region(s)'), 'dry-run must report 17 major-cities regions');
  assert.ok(stdout.includes('seoul'), 'dry-run must list seoul');
  assert.ok(stdout.includes('busan'), 'dry-run must list busan');
  assert.ok(stdout.includes('jeju'), 'dry-run must list jeju');
  assert.ok(stdout.includes('WFS requests'), 'dry-run must report total WFS requests');
  assert.ok(stdout.includes('raw/ngii-hdmap/vworld/<regionId>.json'), 'dry-run must show default out-dir target');
}

// 8. Checkpoint helpers + runFetchJob --max-requests clean stop and --resume skipping + dedup merge
{
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vworld-hdmap-test-'));
  try {
    // Direct checkpoint helper round-trip
    const cpPath = path.join(tmpDir, 'unit-cp.json');
    assert.equal(tileKey('busan', 'links', 3), 'busan:links:3');
    const emptyCp = loadCheckpoint(cpPath);
    assert.equal(isTileCompleted(emptyCp, 'busan', 'links', 3), false);
    markTileCompleted(emptyCp, 'busan', 'links', 3, { count: 12 });
    assert.equal(isTileCompleted(emptyCp, 'busan', 'links', 3), true);
    saveCheckpoint(cpPath, emptyCp);
    const reloadedCp = loadCheckpoint(cpPath);
    assert.equal(isTileCompleted(reloadedCp, 'busan', 'links', 3), true);
    assert.equal(reloadedCp.completed['busan:links:3'].count, 12);

    // A service failure or empty response must not replace an earlier download.
    const previous = path.join(tmpDir, 'existing.json');
    fs.writeFileSync(previous, 'previous');
    const sample = parseCliArgs(['--bbox=37.516,126.956,37.52,126.96', '--layers=links', '--out=' + previous]);
    for (const status of [503, 200]) {
      await assert.rejects(runFetchJob(sample, {
        key: 'test', retries: 0, log() {}, warn() {},
        fetchImpl: async () => new Response('{"type":"FeatureCollection","features":[]}', { status }),
      }), status === 503 ? /HTTP 503/ : /No usable features/);
      assert.equal(fs.readFileSync(previous, 'utf8'), 'previous');
    }

    // End-to-end --max-requests stop + --resume with mock fetchImpl
    const outDir = path.join(tmpDir, 'out');
    // gangnam bbox [37.492, 127.020, 37.506, 127.040] with tile=0.01 -> 2x2 = 4 tiles x 2 layers = 8 requests
    const calledUrls = [];
    let callCounter = 0;
    const mockFetch = async url => {
      calledUrls.push(url);
      callCounter++;
      const u = new URL(url);
      const typename = u.searchParams.get('typename');
      const [s, w] = u.searchParams.get('bbox').split(',').map(Number);
      const isLinks = typename === VWORLD_HDMAP_LAYERS.links;
      const features = isLinks
        ? [
            {
              type: 'Feature',
              id: `lt_l_a2link.${callCounter}`,
              geometry: { type: 'LineString', coordinates: [[w + 0.001, s + 0.001, 20], [w + 0.002, s + 0.002, 22]] },
              properties: { id: `L_${callCounter}`, roadtype: 1, linktype: 1, laneno: 1, maxspeed: 50 },
            },
            // Shared overlapping link across tiles to test dedup on --resume merge
            {
              type: 'Feature',
              id: 'lt_l_a2link.shared',
              geometry: { type: 'LineString', coordinates: [[127.025, 37.495, 21], [127.026, 37.496, 21]] },
              properties: { id: 'L_SHARED', roadtype: 1, linktype: 1, laneno: 1, maxspeed: 60 },
            },
          ]
        : [
            {
              type: 'Feature',
              id: `lt_p_c1trafficlight.${callCounter}`,
              geometry: { type: 'Point', coordinates: [w + 0.001, s + 0.001, 26] },
              properties: { id: `TL_${callCounter}`, type: '1', subtype: '101' },
            },
          ];
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ type: 'FeatureCollection', features }),
      };
    };

    const logs = [];
    const cfgRun1 = parseCliArgs([
      '--preset=gangnam',
      '--layers=links,signals',
      '--tile=0.01',
      '--delay=0',
      `--out-dir=${outDir}`,
      '--max-requests=3',
    ]);
    assert.equal(cfgRun1.splitByRegion, true);
    assert.equal(cfgRun1.maxRequests, 3);

    const res1 = await runFetchJob(cfgRun1, {
      key: 'TEST-KEY-NOT-REAL',
      fetchImpl: mockFetch,
      retries: 0,
      log: msg => logs.push(msg),
      warn: msg => logs.push(msg),
    });
    assert.equal(res1.requestsMade, 3);
    assert.equal(res1.stoppedByMaxRequests, true);
    assert.equal(res1.completedRequests, 3);
    assert.equal(res1.remainingRequests, 5);
    assert.ok(fs.existsSync(path.join(outDir, 'checkpoint.json')));
    assert.ok(fs.existsSync(path.join(outDir, 'index.json')));
    assert.ok(fs.existsSync(path.join(outDir, 'gangnam.json')));
    assert.ok(logs.some(l => l.includes('--resume')), 'max-requests stop must print a --resume hint');

    const partialData = JSON.parse(fs.readFileSync(path.join(outDir, 'gangnam.json'), 'utf8'));
    // 3 link tiles fetched: 3 unique links + 1 deduplicated L_SHARED = 4 links
    assert.equal(partialData.stats.links, 4);
    assert.equal(partialData.stats.signals, 0);

    // Run 2: --resume should skip the 3 already-completed tiles and fetch only the remaining 5
    const cfgRun2 = parseCliArgs([
      '--preset=gangnam',
      '--layers=links,signals',
      '--tile=0.01',
      '--delay=0',
      `--out-dir=${outDir}`,
      '--resume',
    ]);
    const res2 = await runFetchJob(cfgRun2, {
      key: 'TEST-KEY-NOT-REAL',
      fetchImpl: mockFetch,
      retries: 0,
      log: () => {},
      warn: () => {},
    });
    assert.equal(res2.skippedTiles, 3);
    assert.equal(res2.requestsMade, 5);
    assert.equal(res2.stoppedByMaxRequests, false);
    assert.equal(res2.completedRequests, 8);
    assert.equal(res2.remainingRequests, 0);
    assert.equal(calledUrls.length, 8, 'total network calls across both runs must equal 8 (no re-fetches)');

    const finalData = JSON.parse(fs.readFileSync(path.join(outDir, 'gangnam.json'), 'utf8'));
    // 4 link tiles: 4 unique + 1 shared (deduped across resume!) = 5 links; 4 signal tiles = 4 signals
    assert.equal(finalData.stats.links, 5);
    assert.equal(finalData.stats.signals, 4);

    const indexData = JSON.parse(fs.readFileSync(path.join(outDir, 'index.json'), 'utf8'));
    assert.equal(indexData.completedRequests, 8);
    assert.equal(indexData.regions[0].id, 'gangnam');
    assert.equal(indexData.regions[0].complete, true);

    // Run 3: --resume again should make 0 requests
    const res3 = await runFetchJob(cfgRun2, {
      key: 'TEST-KEY-NOT-REAL',
      fetchImpl: mockFetch,
      retries: 0,
      log: () => {},
      warn: () => {},
    });
    assert.equal(res3.requestsMade, 0);
    assert.equal(res3.skippedTiles, 8);
    assert.equal(calledUrls.length, 8);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// 9. Zero banned punctuation (U+2014, U+2013, U+00B7) in all new/updated files
{
  const files = [
    'scripts/lib/vworld-hdmap.js',
    'scripts/fetch-vworld-hdmap.mjs',
    'docs/NGII-HDMAP-GUIDE.md',
    'tests/vworld-hdmap-fetcher.mjs',
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(rel, 'utf8');
    assert.equal(txt.match(/[\u00b7\u2013\u2014]/g), null, `Banned punctuation found in ${rel}`);
  }
}

console.log('[PASS] vworld-hdmap-fetcher: presets, regions, dry-run, checkpoint/resume, max-requests, WFS URL, tiling, 8-layer conversion, dedup, redaction & hygiene');
