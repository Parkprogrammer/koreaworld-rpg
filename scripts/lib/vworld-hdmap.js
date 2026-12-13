// Pure-JS V-World WFS 2.0 helper and GeoJSON converter for NGII Precision Road Map (정밀도로지도).
// Builds EPSG:4326 WFS GetFeature requests, tiles large bounding boxes to avoid the 1,000-feature cap,
// and normalizes V-World GeoJSON FeatureCollections into the KO-OP ngii-hdmap local 3D schema.
import { SEOUL_ORIGIN } from '../../src/districts.js';
import { wgs84ToLocal } from './ngii-hdmap.js';

export const VWORLD_WFS_ENDPOINT = 'https://api.vworld.kr/req/wfs';

export const VWORLD_HDMAP_LAYERS = Object.freeze({
  nodes: 'lt_p_a1node',
  links: 'lt_l_a2link',
  surfaceLines: 'lt_l_b2surfacelinemark',
  surfaceMarks: 'lt_c_b3surfacemark',
  signals: 'lt_p_c1trafficlight',
  driveways: 'lt_c_a3drivewaysection',
  sidewalks: 'lt_c_a4subsidiarysection',
  speedBumps: 'lt_c_c4speedbump',
});

const ALIAS_TO_KEY = {
  nodes: 'nodes',
  lt_p_a1node: 'nodes',
  a1_node: 'nodes',
  links: 'links',
  lt_l_a2link: 'links',
  a2_link: 'links',
  surfacelines: 'surfaceLines',
  linemarks: 'surfaceLines',
  lt_l_b2surfacelinemark: 'surfaceLines',
  b2_surfacelinemark: 'surfaceLines',
  surfacemarks: 'surfaceMarks',
  lt_c_b3surfacemark: 'surfaceMarks',
  b3_surfacemark: 'surfaceMarks',
  signals: 'signals',
  lt_p_c1trafficlight: 'signals',
  c1_trafficlight: 'signals',
  driveways: 'driveways',
  lt_c_a3drivewaysection: 'driveways',
  a3_drivewaysection: 'driveways',
  sidewalks: 'sidewalks',
  lt_c_a4subsidiarysection: 'sidewalks',
  a4_subsidiarysection: 'sidewalks',
  speedbumps: 'speedBumps',
  lt_c_c4speedbump: 'speedBumps',
  c4_speedbump: 'speedBumps',
};

function round3(v) {
  return Math.round(v * 1000) / 1000;
}

function round7(v) {
  return Number(v.toFixed(7));
}

function validateBbox(bbox) {
  if (!Array.isArray(bbox) || bbox.length !== 4 || bbox.some(v => !Number.isFinite(v))) {
    throw new Error('Invalid bbox: expected [S, W, N, E] finite numbers');
  }
  const [s, w, n, e] = bbox;
  if (s >= n || w >= e) {
    throw new Error(`Invalid bbox bounds: expected S < N and W < E, got [${s}, ${w}, ${n}, ${e}]`);
  }
  return [s, w, n, e];
}

/**
 * Resolve a short layer name, V-World typename, or NGII layer name to a canonical short key.
 */
export function resolveHdMapLayerKey(name) {
  const norm = String(name || '').trim().toLowerCase();
  return ALIAS_TO_KEY[norm] || null;
}

/**
 * Split a WGS84 bounding box [S, W, N, E] into sub-tiles of at most tileDeg degrees per side
 * so each WFS GetFeature request stays below the 1,000-feature cap.
 */
export function splitBbox(bbox, tileDeg = 0.005) {
  const [s, w, n, e] = validateBbox(bbox);
  if (!Number.isFinite(tileDeg) || tileDeg <= 0) {
    throw new Error(`Invalid tileDeg: ${tileDeg}`);
  }
  const rows = Math.max(1, Math.ceil((n - s) / tileDeg - 1e-9));
  const cols = Math.max(1, Math.ceil((e - w) / tileDeg - 1e-9));
  const tiles = [];
  for (let r = 0; r < rows; r++) {
    const ts = round7(s + r * tileDeg);
    const tn = r === rows - 1 ? round7(n) : round7(Math.min(n, s + (r + 1) * tileDeg));
    for (let c = 0; c < cols; c++) {
      const tw = round7(w + c * tileDeg);
      const te = c === cols - 1 ? round7(e) : round7(Math.min(e, w + (c + 1) * tileDeg));
      tiles.push([ts, tw, tn, te]);
    }
  }
  return tiles;
}

/**
 * Build a V-World WFS GetFeature URL for EPSG:4326 GeoJSON output.
 * V-World WFS 1.1.0 requires bbox in ymin,xmin,ymax,xmax (S,W,N,E) order for EPSG:4326.
 */
export function buildWfsUrl({
  typename,
  bbox,
  key,
  domain = 'http://localhost:5199',
  maxFeatures = 1000,
  srsName = 'EPSG:4326',
} = {}) {
  const [s, w, n, e] = validateBbox(bbox);
  const resolvedKey = resolveHdMapLayerKey(typename);
  const layerTypeName = resolvedKey ? VWORLD_HDMAP_LAYERS[resolvedKey] : String(typename || '').trim();
  if (!layerTypeName) {
    throw new Error('Missing WFS typename');
  }
  if (!key || typeof key !== 'string' || !key.trim()) {
    throw new Error('Missing VWORLD_API_KEY');
  }
  const limit = Number(maxFeatures);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error(`Invalid maxFeatures: ${maxFeatures}`);
  }

  const url = new URL(VWORLD_WFS_ENDPOINT);
  url.searchParams.set('service', 'WFS');
  url.searchParams.set('version', '1.1.0');
  url.searchParams.set('request', 'GetFeature');
  url.searchParams.set('key', key.trim());
  if (domain) url.searchParams.set('domain', String(domain));
  url.searchParams.set('typename', layerTypeName);
  url.searchParams.set('srsname', srsName);
  url.searchParams.set('bbox', `${s.toFixed(6)},${w.toFixed(6)},${n.toFixed(6)},${e.toFixed(6)}`);
  url.searchParams.set('maxfeatures', String(limit));
  url.searchParams.set('output', 'application/json');
  return url.toString();
}

function pickAttr(props, ...names) {
  if (!props || typeof props !== 'object') return undefined;
  for (const name of names) {
    if (props[name] !== undefined && props[name] !== null) return props[name];
    const lo = name.toLowerCase();
    for (const k of Object.keys(props)) {
      if (k.toLowerCase() === lo && props[k] !== undefined && props[k] !== null) {
        return props[k];
      }
    }
  }
  return undefined;
}

function extractFeatures(entry) {
  if (!entry) return [];
  if (Array.isArray(entry)) {
    const out = [];
    for (const item of entry) {
      if (item && item.type === 'FeatureCollection' && Array.isArray(item.features)) {
        out.push(...item.features);
      } else if (item && item.type === 'Feature') {
        out.push(item);
      }
    }
    return out;
  }
  if (entry.type === 'FeatureCollection' && Array.isArray(entry.features)) {
    return entry.features;
  }
  if (entry.type === 'Feature') return [entry];
  return [];
}

function extractPointCoord(geom) {
  if (!geom || !geom.coordinates) return null;
  if (geom.type === 'Point') return geom.coordinates;
  if (geom.type === 'MultiPoint' && geom.coordinates.length) return geom.coordinates[0];
  return null;
}

function extractLineParts(geom) {
  if (!geom || !geom.coordinates) return [];
  if (geom.type === 'LineString') return [geom.coordinates];
  if (geom.type === 'MultiLineString') return geom.coordinates;
  return [];
}

function extractPolygonRings(geom) {
  if (!geom || !geom.coordinates) return [];
  if (geom.type === 'Polygon') return geom.coordinates;
  if (geom.type === 'MultiPolygon') {
    const rings = [];
    for (const poly of geom.coordinates) {
      if (Array.isArray(poly)) rings.push(...poly);
    }
    return rings;
  }
  if (geom.type === 'LineString') return [geom.coordinates];
  if (geom.type === 'MultiLineString') return geom.coordinates;
  if (geom.type === 'Point') return [[geom.coordinates]];
  return [];
}

function projectCoord(coord, origin) {
  const lon = Number(coord[0]);
  const lat = Number(coord[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    throw new Error('Expected WGS84 longitude, latitude');
  }
  // WFS can return XY even for a layer with 3D source geometry.
  const elev = Number.isFinite(coord[2]) ? coord[2] : null;
  const [x, y, z] = wgs84ToLocal(lat, lon, elev, origin);
  return { lon, lat, elev, local: [round3(x), elev === null ? null : round3(y), round3(z)] };
}

function featureDedupKey(feature, explicitId, fallbackGeomKey) {
  if (explicitId) return `id:${explicitId}`;
  if (feature && feature.id !== undefined && feature.id !== null && String(feature.id).trim() !== '') {
    return `fid:${String(feature.id).trim()}`;
  }
  return `geom:${fallbackGeomKey}`;
}

/**
 * Convert V-World WFS GeoJSON FeatureCollections into the KO-OP ngii-hdmap local 3D schema.
 * Accepts layerResults keyed by short name (e.g. 'links') or WFS typename (e.g. 'lt_l_a2link').
 * Each layer entry may be a FeatureCollection, an array of FeatureCollections, or an array of Features.
 */
export function convertWfsGeoJsonToHdMap(layerResults = {}, meta = {}) {
  const origin = meta.origin || SEOUL_ORIGIN;
  const layers = {
    nodes: [],
    links: [],
    lineMarks: [],
    stopLines: [],
    surfaceMarks: [],
    crosswalks: [],
    turnArrows: [],
    signals: [],
    driveways: [],
    sidewalks: [],
    speedBumps: [],
  };

  const grouped = {
    nodes: [],
    links: [],
    surfaceLines: [],
    surfaceMarks: [],
    signals: [],
    driveways: [],
    sidewalks: [],
    speedBumps: [],
  };

  for (const [rawKey, entry] of Object.entries(layerResults || {})) {
    const key = resolveHdMapLayerKey(rawKey);
    if (!key) continue;
    grouped[key].push(...extractFeatures(entry));
  }

  let minZ = Infinity;
  let maxZ = -Infinity;
  let missingZ = 0;
  const trackZ = elev => {
    if (elev === null) missingZ++;
    if (Number.isFinite(elev)) {
      if (elev < minZ) minZ = elev;
      if (elev > maxZ) maxZ = elev;
    }
  };

  // A1_NODE
  {
    const seen = new Set();
    for (const f of grouped.nodes) {
      const coord = extractPointCoord(f?.geometry);
      if (!coord || coord.length < 2) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID', 'NodeID', 'node_id') ?? f.id ?? '').trim();
      const proj = projectCoord(coord, origin);
      const dedup = featureDedupKey(f, id, `${proj.local[0]},${proj.local[1]},${proj.local[2]}`);
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      trackZ(proj.elev);
      layers.nodes.push({
        id,
        nodeType: Number(pickAttr(p, 'NodeType', 'node_type') ?? 0) || 0,
        itsNodeId: String(pickAttr(p, 'ITSNodeID', 'its_node_id') ?? ''),
        lat: round7(proj.lat),
        lon: round7(proj.lon),
        pos: proj.local,
      });
    }
  }

  // A2_LINK
  {
    const seen = new Set();
    for (const f of grouped.links) {
      const parts = extractLineParts(f?.geometry);
      if (!parts.length) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID', 'LinkID', 'link_id') ?? f.id ?? '').trim();
      const pts = [];
      let linkMinZ = Infinity;
      let linkMaxZ = -Infinity;
      for (const part of parts) {
        for (const coord of part) {
          if (!Array.isArray(coord) || coord.length < 2) continue;
          const proj = projectCoord(coord, origin);
          pts.push(proj.local);
        }
      }
      if (!pts.length) continue;
      const dedup = featureDedupKey(f, id, `${pts[0].join(',')}|${pts[pts.length - 1].join(',')}`);
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      for (const [, y] of pts) {
        trackZ(y);
        if (y === null) continue;
        if (y < linkMinZ) linkMinZ = y;
        if (y > linkMaxZ) linkMaxZ = y;
      }
      const roadType = Number(pickAttr(p, 'RoadType', 'road_type') ?? 1) || 1;
      const linkType = Number(pickAttr(p, 'LinkType', 'link_type') ?? 1) || 1;
      const maxSpeed = Number(pickAttr(p, 'MaxSpeed', 'max_speed') ?? 0) || 0;
      const laneNo = Number(pickAttr(p, 'LaneNo', 'lane_no') ?? 1) || 1;
      layers.links.push({
        id,
        fromNodeId: String(pickAttr(p, 'FromNodeID', 'from_node_id') ?? ''),
        toNodeId: String(pickAttr(p, 'ToNodeID', 'to_node_id') ?? ''),
        roadType,
        linkType,
        laneNo,
        maxSpeed,
        length: Number(pickAttr(p, 'Length', 'length') ?? 0) || 0,
        isOverpass: roadType === 5 || roadType === 3 || linkType === 4,
        isUnderpass: roadType === 4 || roadType === 2 || linkType === 5,
        elevRange: Number.isFinite(linkMinZ) ? [round3(linkMinZ), round3(linkMaxZ)] : null,
        pts,
      });
    }
  }

  // B2_SURFACELINEMARK
  {
    const seen = new Set();
    for (const f of grouped.surfaceLines) {
      const parts = extractLineParts(f?.geometry);
      if (!parts.length) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID') ?? f.id ?? '').trim();
      const pts = [];
      for (const part of parts) {
        for (const coord of part) {
          if (!Array.isArray(coord) || coord.length < 2) continue;
          const proj = projectCoord(coord, origin);
          pts.push(proj.local);
        }
      }
      if (!pts.length) continue;
      const dedup = featureDedupKey(f, id, `${pts[0].join(',')}|${pts[pts.length - 1].join(',')}`);
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      for (const pt of pts) trackZ(pt[1]);
      const kind = String(pickAttr(p, 'Kind', 'KIND') ?? '').trim();
      const type = String(pickAttr(p, 'Type', 'TYPE') ?? '').trim();
      const isStopLine = kind === '530' || type === '530';
      const item = {
        id,
        type,
        kind,
        isStopLine,
        rLinkId: String(pickAttr(p, 'R_LinkID', 'r_link_id') ?? ''),
        lLinkId: String(pickAttr(p, 'L_LinkID', 'l_link_id') ?? ''),
        pts,
      };
      layers.lineMarks.push(item);
      if (isStopLine) layers.stopLines.push(item);
    }
  }

  // B3_SURFACEMARK
  {
    const seen = new Set();
    for (const f of grouped.surfaceMarks) {
      const rawRings = extractPolygonRings(f?.geometry);
      if (!rawRings.length) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID') ?? f.id ?? '').trim();
      const rings = [];
      let sumX = 0, sumY = 0, sumZ = 0, cnt = 0;
      for (const rawRing of rawRings) {
        const ring = [];
        for (const coord of rawRing) {
          if (!Array.isArray(coord) || coord.length < 2) continue;
          const proj = projectCoord(coord, origin);
          ring.push(proj.local);
          sumX += proj.local[0];
          sumY += proj.local[1] ?? NaN;
          sumZ += proj.local[2];
          cnt++;
        }
        if (ring.length) rings.push(ring);
      }
      if (!cnt) continue;
      const center = [round3(sumX / cnt), Number.isFinite(sumY) ? round3(sumY / cnt) : null, round3(sumZ / cnt)];
      const dedup = featureDedupKey(f, id, center.join(','));
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      for (const ring of rings) for (const pt of ring) trackZ(pt[1]);
      const kind = String(pickAttr(p, 'Kind', 'KIND') ?? '').trim();
      const type = String(pickAttr(p, 'Type', 'TYPE') ?? '').trim();
      const isCrosswalk = kind === '5321' || kind === '532' || kind === '5322' || type === '4';
      const isTurnArrow = /^537\d?$/.test(kind) || type === '1';
      const item = {
        id,
        type,
        kind,
        isCrosswalk,
        isTurnArrow,
        linkId: String(pickAttr(p, 'LinkID', 'link_id') ?? ''),
        center,
        rings,
      };
      layers.surfaceMarks.push(item);
      if (isCrosswalk) layers.crosswalks.push(item);
      if (isTurnArrow) layers.turnArrows.push(item);
    }
  }

  // C1_TRAFFICLIGHT
  {
    const seen = new Set();
    for (const f of grouped.signals) {
      const coord = extractPointCoord(f?.geometry);
      if (!coord || coord.length < 2) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID') ?? f.id ?? '').trim();
      const proj = projectCoord(coord, origin);
      const dedup = featureDedupKey(f, id, proj.local.join(','));
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      trackZ(proj.elev);
      layers.signals.push({
        id,
        type: String(pickAttr(p, 'Type', 'TYPE') ?? '').trim(),
        subType: String(pickAttr(p, 'SubType', 'sub_type') ?? '').trim(),
        linkId: String(pickAttr(p, 'LinkID', 'link_id') ?? ''),
        postId: String(pickAttr(p, 'PostID', 'post_id') ?? ''),
        lat: round7(proj.lat),
        lon: round7(proj.lon),
        pos: proj.local,
      });
    }
  }

  // Polygon helper for driveways, sidewalks, speedBumps
  const convertPolygonLayer = (features, buildItem) => {
    const seen = new Set();
    const out = [];
    for (const f of features) {
      const rawRings = extractPolygonRings(f?.geometry);
      if (!rawRings.length) continue;
      const p = f.properties || {};
      const id = String(pickAttr(p, 'ID') ?? f.id ?? '').trim();
      const rings = [];
      let sumX = 0, sumY = 0, sumZ = 0, cnt = 0;
      for (const rawRing of rawRings) {
        const ring = [];
        for (const coord of rawRing) {
          if (!Array.isArray(coord) || coord.length < 2) continue;
          const proj = projectCoord(coord, origin);
          ring.push(proj.local);
          sumX += proj.local[0];
          sumY += proj.local[1] ?? NaN;
          sumZ += proj.local[2];
          cnt++;
        }
        if (ring.length) rings.push(ring);
      }
      if (!cnt) continue;
      const center = [round3(sumX / cnt), Number.isFinite(sumY) ? round3(sumY / cnt) : null, round3(sumZ / cnt)];
      const dedup = featureDedupKey(f, id, center.join(','));
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      for (const ring of rings) for (const pt of ring) trackZ(pt[1]);
      out.push(buildItem(id, p, center, rings));
    }
    return out;
  };

  // A3_DRIVEWAYSECTION
  layers.driveways = convertPolygonLayer(grouped.driveways, (id, p, center, rings) => ({
    id,
    roadType: Number(pickAttr(p, 'RoadType', 'road_type') ?? 1) || 1,
    kind: String(pickAttr(p, 'Kind', 'KIND') ?? '').trim(),
    center,
    rings,
  }));

  // A4_SUBSIDIARYSECTION
  layers.sidewalks = convertPolygonLayer(grouped.sidewalks, (id, p, center, rings) => ({
    id,
    type: String(pickAttr(p, 'Type', 'TYPE') ?? '').trim(),
    kind: String(pickAttr(p, 'Kind', 'KIND') ?? '').trim(),
    center,
    rings,
  }));

  // C4_SPEEDBUMP
  layers.speedBumps = convertPolygonLayer(grouped.speedBumps, (id, p, center, rings) => ({
    id,
    type: String(pickAttr(p, 'Type', 'TYPE') ?? '').trim(),
    linkId: String(pickAttr(p, 'LinkID', 'link_id') ?? ''),
    center,
    rings,
  }));

  return {
    source: 'vworld-wfs-hdmap',
    publisher: '국토지리정보원 (NGII) / V-World WFS',
    license: 'KOGL Type 1',
    measured: Number.isFinite(minZ) || missingZ > 0,
    elevationComplete: Number.isFinite(minZ) && missingZ === 0,
    crs: 'EPSG:4326',
    origin: { lat: origin.lat, lon: origin.lon, kx: origin.kx, kz: origin.kz },
    bbox: meta.bbox || null,
    imported: meta.imported || new Date().toISOString(),
    stats: {
      missingZ,
      nodes: layers.nodes.length,
      links: layers.links.length,
      lineMarks: layers.lineMarks.length,
      stopLines: layers.stopLines.length,
      surfaceMarks: layers.surfaceMarks.length,
      crosswalks: layers.crosswalks.length,
      turnArrows: layers.turnArrows.length,
      signals: layers.signals.length,
      driveways: layers.driveways.length,
      sidewalks: layers.sidewalks.length,
      speedBumps: layers.speedBumps.length,
      elevRange: Number.isFinite(minZ) ? { min: round3(minZ), max: round3(maxZ) } : null,
    },
    layers,
  };
}
