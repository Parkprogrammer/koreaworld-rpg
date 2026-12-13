// Unit tests for V-World WFS 2.0 HD Map fetcher, URL builder, bbox tiler, and GeoJSON converter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  VWORLD_HDMAP_LAYERS,
  splitBbox,
  buildWfsUrl,
  convertWfsGeoJsonToHdMap,
} from '../scripts/lib/vworld-hdmap.js';
import { fetchWfsTile, parseCliArgs } from '../scripts/fetch-vworld-hdmap.mjs';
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
  const tile = text => fetchWfsTile({
    typename: 'links', bbox: [37.51, 126.95, 37.52, 126.96], key: 'test', retries: 0,
    fetchImpl: async (_, options) => {
      assert.equal(options.redirect, 'error');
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

// 6. Zero banned punctuation (U+2014, U+2013, U+00B7) in all new/updated files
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

console.log('[PASS] vworld-hdmap-fetcher: WFS URL EPSG:4326 order, bbox tiling, 8-layer GeoJSON conversion, dedup, redaction & hygiene');
