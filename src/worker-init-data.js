import { SEOUL_ORIGIN } from './districts.js';
import { decodeEraTable } from './building-era.js';
import { CHUNK_SIZE, chunkKey } from './chunk-format.js';
import { treeSeason } from './season.js';

// 'RST2'(빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): 항목 머리 4바이트를 바이트 자리끼리, 점은 앞 점과의 차이(zigzag LEB128). 'RSTR' 배치로 되돌린다
const rst1 = ab => {
  const dv = new DataView(ab), s = new Uint8Array(ab);
  if (ab.byteLength < 12 || dv.getUint32(0, true) !== 0x32545352) return ab;
  const n = dv.getUint32(4, true), tl = dv.getUint32(8 + 4 * n, true); let np = 0;
  for (let i = 0; i < n; i++) np += s[8 + 2 * n + i] | s[8 + 3 * n + i] << 8;
  const out = new DataView(new ArrayBuffer(8 + 4 * n + 10 * np + tl)), u = new Uint8Array(out.buffer);
  out.setUint32(0, 0x52545352, true); out.setUint32(4, n, true);
  let o = 8, q = 12 + 4 * n + tl, px = 0, pz = 0, py = 0;
  const rd = () => { let v = 0, m = 1, b; do { b = s[q++]; v += (b & 127) * m; m *= 128; } while (b & 128); return v % 2 ? -(v + 1) / 2 : v / 2; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) u[o + k] = s[8 + k * n + i];
    const m = u[o + 2] | u[o + 3] << 8; o += 4;
    let x = px, z = pz, y = py;
    for (let k = 0; k < m; k++, o += 10) { x += rd(); z += rd(); y += rd(); out.setInt32(o, x, true); out.setInt32(o + 4, z, true); out.setInt16(o + 8, y, true); if (!k) { px = x; pz = z; py = y; } }
  }
  u.set(s.subarray(12 + 4 * n, 12 + 4 * n + tl), o);
  return out.buffer;
};

export function loadWorkerData(assetUrl) {
  const fetchWorkerJson = path => fetch(assetUrl(path)).then(r => r.ok ? r.json() : null).catch(() => null);
  return Promise.all([
    fetchWorkerJson('data/building-colors.json'),
    fetchWorkerJson('data/landmark-tree-clear.json'),
    fetchWorkerJson('data/worker-tables.json'),
    fetchWorkerJson('data/community.json'),
    fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && rst1(b)).catch(() => null),
    // 준공연도 연대,구조 사이드카(src/building-era.js, scripts/bake-building-eras.mjs). 없으면 null → 용도별 팔레트
    typeof __HAS_BUILDING_ERA__ !== 'undefined' && __HAS_BUILDING_ERA__
      ? fetch(assetUrl('data/bldg-era.bin')).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)
      : null,
  ]).then(([bc, tc, tables, cm, structs, bldgEra]) => {
    // 겨울 옥상 화분: 워커가 그리는 화분(PROFILE[15][1])도 src/rooftop-props.js POT_W와 같은 낮은 갈색 화분으로(추정)
    if (Array.isArray(tables) && treeSeason().k === 'bare') tables[17][15][1] = [.45, .3, .45, [.1332, .0657, .029]];
    const hex = s => (typeof s === 'string' && s.length === 7 ? [1, 3, 5].map(o => Math.pow(parseInt(s.slice(o, o + 2), 16) / 255, 2.2)) : null);
    const sm = { panel: 1, stone: 2, brick: 3, glass: 4 }, dm = { crown: 1, band: 2, fins: 4, sign: 8 };
    const signFaces = new Map();
    const toRow = (b, community) => {
      const x = (b.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, z = (SEOUL_ORIGIN.lat - b.lat) * SEOUL_ORIGIN.kz;
      if (community?.some(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 < 64)) return null;
      const wc = hex(b.wall) || [.7, .7, .68], rc = hex(b.roof) || [-1, 0, 0], ac = hex(b.accent) || wc.map(v => v * .42);
      let m = 0; for (const t of (b.detail || [])) m |= dm[t] || 0; const rad = b.r || 18;
      // Keep the 14-number worker row. Low four bits are the existing flags,
      // then 8 each for floors and bay decimetres, then a 12-bit frontage ID.
      if (Number.isInteger(b.floors) && b.floors > 0 && b.floors < 256) m |= b.floors << 4;
      if (b.bayWidth >= .5 && b.bayWidth <= 25) m |= Math.round(b.bayWidth * 10) << 12;
      if (community && b.frontage) m |= b.frontage << 20;
      // Existing tenant, floor, outward bearing, share of wall, height (m),
      // panel, lettering and optional position along the edge. Keep these on the client, out of worker messages.
      if (community && b.signFaces) {
        const key = chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
        if (!signFaces.has(key)) signFaces.set(key, []);
        for (const [name, floor, bearing, share, height, bg, fg, along] of b.signFaces) {
          const a = bearing * Math.PI / 180;
          signFaces.get(key).push([x, z, name, floor, Math.sin(a), -Math.cos(a), share, height, b.floors, [bg, fg], along]);
        }
      }
      return [x, z, rad * rad, ...wc, ...rc, ...ac, sm[b.style] || 1, m];
    };
    const cmRows = (Array.isArray(cm?.buildings) ? cm.buildings : []).map(b => toRow(b));
    const baseRows = (Array.isArray(bc?.buildings) ? bc.buildings : []).map(b => toRow(b, cmRows)).filter(Boolean);
    const bldgColors = [...cmRows, ...baseRows];
    const treeClear = (Array.isArray(tc?.circles) ? tc.circles : []).map(([la, lo, r]) => [(lo - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, (SEOUL_ORIGIN.lat - la) * SEOUL_ORIGIN.kz, r * r]);
    const commSigns = new Map();
    for (const s of (Array.isArray(cm?.signs) ? cm.signs : [])) {
      const wx = Math.round((s[2] - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx * 10) * .1, wz = Math.round((SEOUL_ORIGIN.lat - s[1]) * SEOUL_ORIGIN.kz * 10) * .1;
      const ck = `${Math.floor(wx / 500)}_${Math.floor(wz / 500)}`;
      let arr = commSigns.get(ck); if (!arr) commSigns.set(ck, arr = []);
      arr.push([wx, wz, 0, s[3] ?? 0, s[4]]);
    }
    return { bldgColors, signFaces, treeClear, tables: Array.isArray(tables) ? tables : null, community: cm && typeof cm === 'object' ? cm : null, commSigns, structs, bldgEra: bldgEra && decodeEraTable(bldgEra) };
  });
}
