// Pure-JS V-World WFS 2.0 helper and GeoJSON converter for NGII Precision Road Map (정밀도로지도).
// Builds EPSG:4326 WFS GetFeature requests, tiles large bounding boxes to avoid the 1,000-feature cap,
// and normalizes V-World GeoJSON FeatureCollections into the KO-OP ngii-hdmap local 3D schema.
import fs from 'node:fs';
import path from 'node:path';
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

const MAJOR_CITY_REGIONS = Object.freeze([
  Object.freeze({ id: 'seoul', nameKo: '서울 전역', nameEn: 'Full Seoul', bbox: Object.freeze([37.425, 126.764, 37.702, 127.184]) }),
  Object.freeze({ id: 'busan', nameKo: '부산광역시', nameEn: 'Busan', bbox: Object.freeze([35.045, 128.880, 35.330, 129.240]) }),
  Object.freeze({ id: 'daegu', nameKo: '대구광역시', nameEn: 'Daegu', bbox: Object.freeze([35.780, 128.450, 35.970, 128.740]) }),
  Object.freeze({ id: 'incheon', nameKo: '인천광역시', nameEn: 'Incheon', bbox: Object.freeze([37.360, 126.440, 37.600, 126.770]) }),
  Object.freeze({ id: 'gwangju', nameKo: '광주광역시', nameEn: 'Gwangju', bbox: Object.freeze([35.080, 126.780, 35.240, 126.990]) }),
  Object.freeze({ id: 'daejeon', nameKo: '대전광역시', nameEn: 'Daejeon', bbox: Object.freeze([36.260, 127.280, 36.460, 127.490]) }),
  Object.freeze({ id: 'ulsan', nameKo: '울산광역시', nameEn: 'Ulsan', bbox: Object.freeze([35.460, 129.220, 35.620, 129.450]) }),
  Object.freeze({ id: 'sejong', nameKo: '세종특별자치시', nameEn: 'Sejong', bbox: Object.freeze([36.450, 127.220, 36.620, 127.360]) }),
  Object.freeze({ id: 'suwon', nameKo: '수원시', nameEn: 'Suwon', bbox: Object.freeze([37.220, 126.940, 37.330, 127.090]) }),
  Object.freeze({ id: 'changwon', nameKo: '창원시', nameEn: 'Changwon', bbox: Object.freeze([35.140, 128.530, 35.300, 128.760]) }),
  Object.freeze({ id: 'cheongju', nameKo: '청주시', nameEn: 'Cheongju', bbox: Object.freeze([36.570, 127.380, 36.720, 127.550]) }),
  Object.freeze({ id: 'jeonju', nameKo: '전주시', nameEn: 'Jeonju', bbox: Object.freeze([35.770, 127.060, 35.890, 127.200]) }),
  Object.freeze({ id: 'cheonan', nameKo: '천안시', nameEn: 'Cheonan', bbox: Object.freeze([36.750, 127.070, 36.880, 127.220]) }),
  Object.freeze({ id: 'gangneung', nameKo: '강릉시', nameEn: 'Gangneung', bbox: Object.freeze([37.710, 128.850, 37.820, 128.960]) }),
  Object.freeze({ id: 'wonju', nameKo: '원주시', nameEn: 'Wonju', bbox: Object.freeze([37.290, 127.880, 37.410, 128.010]) }),
  Object.freeze({ id: 'pohang', nameKo: '포항시', nameEn: 'Pohang', bbox: Object.freeze([35.960, 129.300, 36.100, 129.430]) }),
  Object.freeze({ id: 'jeju', nameKo: '제주시 주요도로', nameEn: 'Jeju City', bbox: Object.freeze([33.440, 126.440, 33.540, 126.600]) }),
]);

const HIGHWAY_CORRIDOR_REGIONS = Object.freeze([
  Object.freeze({ id: 'corridor-gyeongbu-north', nameKo: '경부축 북부 (수원, 평택, 천안)', nameEn: 'Gyeongbu North Corridor', bbox: Object.freeze([36.880, 127.040, 37.220, 127.180]) }),
  Object.freeze({ id: 'corridor-gyeongbu-mid', nameKo: '경부축 중부 (대전, 김천, 구미)', nameEn: 'Gyeongbu Mid Corridor', bbox: Object.freeze([36.080, 127.490, 36.280, 128.450]) }),
  Object.freeze({ id: 'corridor-gyeongbu-south', nameKo: '경부축 남부 (대구, 경주, 울산, 부산)', nameEn: 'Gyeongbu South Corridor', bbox: Object.freeze([35.330, 128.740, 35.860, 129.260]) }),
  Object.freeze({ id: 'corridor-yeongdong-west', nameKo: '영동축 서부 (용인, 이천, 원주)', nameEn: 'Yeongdong West Corridor', bbox: Object.freeze([37.220, 127.090, 37.360, 127.880]) }),
  Object.freeze({ id: 'corridor-yeongdong-east', nameKo: '영동축 동부 (원주, 평창, 강릉)', nameEn: 'Yeongdong East Corridor', bbox: Object.freeze([37.480, 128.010, 37.760, 128.850]) }),
  Object.freeze({ id: 'corridor-seohaean-north', nameKo: '서해안축 북부 (화성, 당진, 서산, 보령)', nameEn: 'Seohaean North Corridor', bbox: Object.freeze([36.320, 126.520, 37.220, 126.860]) }),
  Object.freeze({ id: 'corridor-seohaean-south', nameKo: '서해안축 남부 (군산, 고창, 목포)', nameEn: 'Seohaean South Corridor', bbox: Object.freeze([34.800, 126.380, 36.020, 126.760]) }),
  Object.freeze({ id: 'corridor-honam', nameKo: '호남축 (논산, 전주, 광주)', nameEn: 'Honam Corridor', bbox: Object.freeze([35.240, 126.840, 36.260, 127.220]) }),
  Object.freeze({ id: 'corridor-jungbu', nameKo: '중부축 (하남, 이천, 음성, 청주)', nameEn: 'Jungbu Corridor', bbox: Object.freeze([36.720, 127.200, 37.480, 127.560]) }),
  Object.freeze({ id: 'corridor-namhae', nameKo: '남해축 (광양, 진주, 창원)', nameEn: 'Namhae Corridor', bbox: Object.freeze([34.920, 127.450, 35.240, 128.530]) }),
]);

export const VWORLD_HDMAP_PRESETS = Object.freeze({
  gangnam: Object.freeze({
    id: 'gangnam',
    nameKo: '강남/테헤란로',
    nameEn: 'Gangnam / Teheran-ro',
    bbox: Object.freeze([37.492, 127.020, 37.506, 127.040]),
  }),
  'seoul-core': Object.freeze({
    id: 'seoul-core',
    nameKo: '서울 도심권',
    nameEn: 'Central Seoul',
    bbox: Object.freeze([37.48, 126.88, 37.60, 127.12]),
  }),
  seoul: MAJOR_CITY_REGIONS[0],
  'major-cities': MAJOR_CITY_REGIONS,
  korea: Object.freeze([...MAJOR_CITY_REGIONS, ...HIGHWAY_CORRIDOR_REGIONS]),
});

const REGION_BY_ID = new Map();
for (const entry of [
  VWORLD_HDMAP_PRESETS.gangnam,
  VWORLD_HDMAP_PRESETS['seoul-core'],
  ...MAJOR_CITY_REGIONS,
  ...HIGHWAY_CORRIDOR_REGIONS,
]) {
  REGION_BY_ID.set(entry.id, entry);
}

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
    ...(meta.region ? { region: meta.region } : {}),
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

function cloneRegion(entry) {
  return {
    id: entry.id,
    nameKo: entry.nameKo,
    nameEn: entry.nameEn,
    bbox: [...entry.bbox],
  };
}

/**
 * Resolve a preset name, comma-separated region IDs, or a custom WGS84 bbox
 * into an array of `{ id, nameKo, nameEn, bbox }` region definitions.
 */
export function resolvePresetRegions(presetOrRegion, customBbox = null) {
  const hasName = presetOrRegion !== undefined && presetOrRegion !== null && String(presetOrRegion).trim() !== '';
  if (!hasName) {
    if (customBbox !== null && customBbox !== undefined) {
      const bbox = validateBbox(customBbox);
      return [{ id: 'custom', nameKo: '사용자 지정 영역', nameEn: 'Custom BBox', bbox }];
    }
    return [cloneRegion(VWORLD_HDMAP_PRESETS.gangnam)];
  }

  const tokens = String(presetOrRegion)
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

  if (!tokens.length) {
    throw new Error('Empty preset or region specification');
  }

  const out = [];
  const seen = new Set();
  const addEntry = entry => {
    if (seen.has(entry.id)) return;
    seen.add(entry.id);
    out.push(cloneRegion(entry));
  };

  for (const token of tokens) {
    if (Object.prototype.hasOwnProperty.call(VWORLD_HDMAP_PRESETS, token)) {
      const preset = VWORLD_HDMAP_PRESETS[token];
      if (Array.isArray(preset)) {
        for (const item of preset) addEntry(item);
      } else {
        addEntry(preset);
      }
      continue;
    }
    if (REGION_BY_ID.has(token)) {
      addEntry(REGION_BY_ID.get(token));
      continue;
    }
    const presetNames = Object.keys(VWORLD_HDMAP_PRESETS).join(', ');
    const regionIds = Array.from(REGION_BY_ID.keys()).join(', ');
    throw new Error(
      `Unknown preset or region "${token}". Available presets: ${presetNames}. Available regions: ${regionIds}`
    );
  }

  return out;
}

/**
 * Canonical checkpoint key for a single (region, layer, tile) request.
 */
export function tileKey(regionId, layerKey, tileIdx) {
  return `${String(regionId)}:${String(layerKey)}:${Number(tileIdx)}`;
}

/**
 * Load a resumable fetch checkpoint from disk, or return an empty checkpoint if missing.
 */
export function loadCheckpoint(checkpointPath) {
  if (!checkpointPath || !fs.existsSync(checkpointPath)) {
    return { version: 1, updatedAt: null, completed: {}, meta: {} };
  }
  const raw = fs.readFileSync(checkpointPath, 'utf8').trim();
  if (!raw) {
    return { version: 1, updatedAt: null, completed: {}, meta: {} };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Failed to parse checkpoint file ${checkpointPath}: ${err.message}`);
  }
  return {
    version: Number(parsed?.version) || 1,
    updatedAt: parsed?.updatedAt || null,
    completed: parsed?.completed && typeof parsed.completed === 'object' ? { ...parsed.completed } : {},
    meta: parsed?.meta && typeof parsed.meta === 'object' ? { ...parsed.meta } : {},
  };
}

/**
 * Atomically save a fetch checkpoint to disk.
 */
export function saveCheckpoint(checkpointPath, checkpoint) {
  const dir = path.dirname(checkpointPath);
  fs.mkdirSync(dir, { recursive: true });
  const payload = {
    version: Number(checkpoint?.version) || 1,
    updatedAt: new Date().toISOString(),
    completed: checkpoint?.completed && typeof checkpoint.completed === 'object' ? checkpoint.completed : {},
    meta: checkpoint?.meta && typeof checkpoint.meta === 'object' ? checkpoint.meta : {},
  };
  const tmpPath = `${checkpointPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2));
  fs.renameSync(tmpPath, checkpointPath);
  return payload;
}

/**
 * Return true if the given (regionId, layerKey, tileIdx) has already been completed.
 */
export function isTileCompleted(checkpoint, regionId, layerKey, tileIdx) {
  if (!checkpoint || !checkpoint.completed) return false;
  return Boolean(checkpoint.completed[tileKey(regionId, layerKey, tileIdx)]);
}

/**
 * Mark a (regionId, layerKey, tileIdx) tile as completed in the checkpoint.
 */
export function markTileCompleted(checkpoint, regionId, layerKey, tileIdx, info = {}) {
  if (!checkpoint.completed || typeof checkpoint.completed !== 'object') {
    checkpoint.completed = {};
  }
  checkpoint.completed[tileKey(regionId, layerKey, tileIdx)] = {
    count: Number.isFinite(Number(info.count)) ? Number(info.count) : 0,
    fetchedAt: info.fetchedAt || new Date().toISOString(),
  };
  return checkpoint;
}

function convertedItemDedupKey(item, kind) {
  if (item && item.id !== undefined && item.id !== null && String(item.id).trim() !== '') {
    return `id:${String(item.id).trim()}`;
  }
  if (kind === 'point' && Array.isArray(item?.pos)) {
    return `pos:${item.pos.join(',')}`;
  }
  if (kind === 'line' && Array.isArray(item?.pts) && item.pts.length) {
    return `pts:${item.pts[0].join(',')}|${item.pts[item.pts.length - 1].join(',')}`;
  }
  if (kind === 'polygon' && Array.isArray(item?.center)) {
    return `ctr:${item.center.join(',')}`;
  }
  return `raw:${JSON.stringify(item)}`;
}

function mergeLayerItems(existingArr = [], incomingArr = [], kind = 'point') {
  const seen = new Set();
  const out = [];
  for (const arr of [existingArr, incomingArr]) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const k = convertedItemDedupKey(item, kind);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(item);
    }
  }
  return out;
}

/**
 * Merge two converted KO-OP ngii-hdmap JSON payloads with per-layer deduplication
 * and recomputed stats (used by --resume to append newly fetched tiles cleanly).
 */
export function mergeHdMapOutputs(existing, incoming) {
  if (!existing || !existing.layers) return incoming;
  if (!incoming || !incoming.layers) return existing;

  const eLayers = existing.layers;
  const iLayers = incoming.layers;

  const nodes = mergeLayerItems(eLayers.nodes, iLayers.nodes, 'point');
  const links = mergeLayerItems(eLayers.links, iLayers.links, 'line');
  const lineMarks = mergeLayerItems(eLayers.lineMarks, iLayers.lineMarks, 'line');
  const stopLines = lineMarks.filter(item => item.isStopLine);
  const surfaceMarks = mergeLayerItems(eLayers.surfaceMarks, iLayers.surfaceMarks, 'polygon');
  const crosswalks = surfaceMarks.filter(item => item.isCrosswalk);
  const turnArrows = surfaceMarks.filter(item => item.isTurnArrow);
  const signals = mergeLayerItems(eLayers.signals, iLayers.signals, 'point');
  const driveways = mergeLayerItems(eLayers.driveways, iLayers.driveways, 'polygon');
  const sidewalks = mergeLayerItems(eLayers.sidewalks, iLayers.sidewalks, 'polygon');
  const speedBumps = mergeLayerItems(eLayers.speedBumps, iLayers.speedBumps, 'polygon');

  // Count coordinates after deduplication, excluding derived subsets such as stop lines.
  let minZ = Infinity, maxZ = -Infinity, missingZ = 0;
  function visit(pt) {
    if (!Number.isFinite(pt[1])) { missingZ++; return; }
    minZ = Math.min(minZ, pt[1]);
    maxZ = Math.max(maxZ, pt[1]);
  }
  for (const list of [nodes, signals]) for (const item of list) visit(item.pos);
  for (const list of [links, lineMarks]) for (const item of list) item.pts.forEach(visit);
  for (const list of [surfaceMarks, driveways, sidewalks, speedBumps]) {
    for (const item of list) for (const ring of item.rings) ring.forEach(visit);
  }

  return {
    source: incoming.source || existing.source || 'vworld-wfs-hdmap',
    publisher: incoming.publisher || existing.publisher || '국토지리정보원 (NGII) / V-World WFS',
    license: incoming.license || existing.license || 'KOGL Type 1',
    measured: Number.isFinite(minZ) || missingZ > 0,
    elevationComplete: Number.isFinite(minZ) && missingZ === 0,
    crs: incoming.crs || existing.crs || 'EPSG:4326',
    origin: incoming.origin || existing.origin,
    ...(incoming.region || existing.region ? { region: incoming.region || existing.region } : {}),
    bbox: incoming.bbox || existing.bbox || null,
    imported: new Date().toISOString(),
    stats: {
      missingZ,
      nodes: nodes.length,
      links: links.length,
      lineMarks: lineMarks.length,
      stopLines: stopLines.length,
      surfaceMarks: surfaceMarks.length,
      crosswalks: crosswalks.length,
      turnArrows: turnArrows.length,
      signals: signals.length,
      driveways: driveways.length,
      sidewalks: sidewalks.length,
      speedBumps: speedBumps.length,
      elevRange: Number.isFinite(minZ) ? { min: round3(minZ), max: round3(maxZ) } : null,
    },
    layers: {
      nodes,
      links,
      lineMarks,
      stopLines,
      surfaceMarks,
      crosswalks,
      turnArrows,
      signals,
      driveways,
      sidewalks,
      speedBumps,
    },
  };
}
