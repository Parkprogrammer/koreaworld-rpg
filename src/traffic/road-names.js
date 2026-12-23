// 실제 도로명판 데이터(public/data/road-names.bin, RNM2) 런타임
// - 출처: 행정안전부 도로명주소 전자지도(TL_SPRD_MANAGE) 또는 OpenStreetMap(ODbL), scripts/build-road-names*.mjs 로 생성
// - 신호등 팔(arm)에 붙는 교차로 도로명판은 "팔과 나란히 이어지는(=앞에서 가로지르는) 실제 도로"의 이름을 보여줍니다.
// - 도로구간 선형이 기점->종점 순서이면(전자지도) 기초번호(기점에서 10m마다 1)를 계산해 "92 ← 세종대로 → 96" 형식으로 그립니다.
const CELL = 64;

export function parseRoadNames(ab) {
  const dv = new DataView(ab), u8 = new Uint8Array(ab);
  const magic = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
  if (magic !== 'RNM2') return null;
  const jl = dv.getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl)));
  let o = 8 + jl; o += (4 - (o % 4)) % 4;
  const nWays = dv.getUint32(o, true); o += 4;
  // 선분 평면 배열: [ax, az, bx, bz, nameIdx, cumStart(m, -1=번호 없음)]
  const segs = [], cells = [];
  for (let w = 0; w < nWays; w++) {
    const id = dv.getUint16(o, true), n = dv.getUint16(o + 2, true), base = dv.getUint16(o + 4, true);
    o += 8;
    let px = dv.getInt16(o, true), pz = dv.getInt16(o + 2, true), cum = base === 0xffff ? -1 : base * 10;
    for (let i = 1; i < n; i++) {
      const x = dv.getInt16(o + i * 4, true), z = dv.getInt16(o + i * 4 + 2, true), L = Math.hypot(x - px, z - pz);
      if (L > 0.5) {
        const si = segs.length;
        segs.push(px, pz, x, z, id, cum);
        const gx0 = Math.floor(Math.min(px, x) / CELL), gx1 = Math.floor(Math.max(px, x) / CELL), gz0 = Math.floor(Math.min(pz, z) / CELL), gz1 = Math.floor(Math.max(pz, z) / CELL);
        for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) cells.push(gx, gz, si / 6);
        if (cum >= 0) cum += L;
      }
      px = x; pz = z;
    }
    o += n * 4;
  }
  // 전자지도엔 지하철 승강장,출입구 통로(예: 신촌역2호선외선승강장)도 도로로 들어 있어 이름이 로,길로 끝나는 실제 도로만 도로명판에 씁니다
  const skip = meta.names.map(n => !/[로길]$/.test(n[0]));
  return { names: meta.names, numbers: !!meta.numbers, src: meta.src, segs: new Float32Array(segs), grid: cellRows(cells), skip };
}

// The segments of each cell, one after another in one flat array. A Map with an array per cell took ten times as much memory.
function cellRows(cells) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < cells.length; i += 3) {
    x0 = Math.min(x0, cells[i]); x1 = Math.max(x1, cells[i]);
    z0 = Math.min(z0, cells[i + 1]); z1 = Math.max(z1, cells[i + 1]);
  }
  const nz = z1 - z0 + 1, n = cells.length ? (x1 - x0 + 1) * nz : 0;
  const first = new Uint32Array(n + 1), rows = new Uint32Array(cells.length / 3);
  const at = i => (cells[i] - x0) * nz + cells[i + 1] - z0;
  for (let i = 0; i < cells.length; i += 3) first[at(i) + 1]++;
  for (let c = 0; c < n; c++) first[c + 1] += first[c];
  const fill = first.slice(0, n);
  for (let i = 0; i < cells.length; i += 3) rows[fill[at(i)]++] = cells[i + 2];
  return { get(key) {
    const gx = Math.round(key / 65536), gz = key - gx * 65536;
    if (!(gx >= x0 && gx <= x1 && gz >= z0 && gz <= z1)) return;
    const c = (gx - x0) * nz + gz - z0;
    if (first[c + 1] > first[c]) return rows.subarray(first[c], first[c + 1]);
  } };
}

// 신호등 머리(x,z)에서 팔 방향(yaw)과 나란한 가장 가까운 도로 -> { ko, en, num, inc }
// inc: 팔 방향(+x, 보는 사람의 오른쪽)으로 갈수록 번호가 커지면 true
export function pickRoadName(R, x, z, yaw, maxD = 45) {
  if (!R) return null;
  const ax = Math.cos(yaw), az = -Math.sin(yaw), gx = Math.floor(x / CELL), gz = Math.floor(z / CELL), S = R.segs;
  let best = -1, bestS = Infinity, bestT = 0, seen = null;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const a = R.grid.get((gx + dx) * 65536 + gz + dz);
    if (!a) continue;
    for (const s of a) {
      if (seen?.has(s)) continue;
      (seen ||= new Set()).add(s);
      if (R.skip?.[S[s * 6 + 4]]) continue;
      const o = s * 6, x0 = S[o], z0 = S[o + 1], vx = S[o + 2] - x0, vz = S[o + 3] - z0, L2 = vx * vx + vz * vz, L = Math.sqrt(L2);
      const t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / L2)), d = Math.hypot(x - x0 - vx * t, z - z0 - vz * t);
      if (d > maxD) continue;
      const align = Math.abs(vx * ax + vz * az) / L; // 1 = 팔과 나란함(가로지르는 도로)
      if (align < .55) continue;
      const sc = d - align * 18 - (R.names[S[o + 4]][2] <= 2 ? 3 : 0);
      if (sc < bestS) { bestS = sc; best = s; bestT = t; }
    }
  }
  if (best < 0) return null;
  const o = best * 6, nm = R.names[S[o + 4]], cum = S[o + 5];
  const vx = S[o + 2] - S[o], vz = S[o + 3] - S[o + 1];
  let num = 0;
  if (cum >= 0) num = Math.max(1, Math.round((cum + Math.hypot(vx, vz) * bestT) / 10));
  return { ko: nm[0], en: nm[1], num, inc: vx * ax + vz * az > 0 };
}

// [BLDG-B] forward-direction plate (앞쪽 방향용 도로명판, a plate type of the Korean road name sign rules: the road continuing ahead).
// Regional fallback when no named road crosses the arm: the nearest named road within maxD m running across the arm (along the approach,
// align <= 0.45), so a junction whose side road has no name in the data (OSM: unnamed minor roads and paths by Gangneung station,
// gpu-a shots-1214-p) names the road the signal stands on rather than showing no plate. { ko, en, num: 0, inc, ahead: 1 } or null
export function pickRoadAhead(R, x, z, yaw, maxD = 30) {
  if (!R) return null;
  const ax = Math.cos(yaw), az = -Math.sin(yaw), gx = Math.floor(x / CELL), gz = Math.floor(z / CELL), S = R.segs;
  let best = -1, bestD = maxD;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const s of R.grid.get((gx + dx) * 65536 + gz + dz) || []) {
    if (R.skip?.[S[s * 6 + 4]]) continue;
    const o = s * 6, x0 = S[o], z0 = S[o + 1], vx = S[o + 2] - x0, vz = S[o + 3] - z0, L2 = vx * vx + vz * vz, L = Math.sqrt(L2);
    if (!(L > 0) || Math.abs(vx * ax + vz * az) / L > 0.45) continue;
    const t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / L2)), d = Math.hypot(x - x0 - vx * t, z - z0 - vz * t);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (best < 0) return null;
  const o = best * 6, nm = R.names[S[o + 4]];
  return { ko: nm[0], en: nm[1], num: 0, inc: true, ahead: 1 };
}

// 표시용 번호 쌍: 기초번호는 왼쪽 홀수,오른쪽 짝수라 교차점의 짝수 번호를 기준으로 양쪽 방향 번호를 냅니다.
export function signNumbers(r) {
  if (!r?.num) return null;
  const n = Math.max(2, r.num + (r.num & 1)), lo = Math.max(1, n - 2), hi = n + 2;
  return r.inc ? [lo, hi] : [hi, lo];
}
