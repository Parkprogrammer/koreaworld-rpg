// 도로 그래프 만들기와 도로명판 칸 그리기 (번들 밖, src/traffic/index.js 의 loadTrafficPack 이 교통 팩과 함께 받는다; 번들 줄이기 2026-12-19).
// 예전에 src/traffic/index.js 에 있던 코드를 그대로 옮겼다. 쓰는 번들 함수(셀 키, 다각형, 간선 만들기 등)는 make(D)로 넘겨받는다.
// node 시험은 src/traffic/index.js 가 이 파일을 바로 불러 같은 make 를 부른다.
const { min: Mmin, max: Mmax, abs: Mabs, floor: Mfloor, round: Mround, ceil: Mceil, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, PI } = Math;
const BRIDGE_LAT_TOL = 1.5;
export default function make(D) {
  const { getTrafficMeta, cellKey, pointInPoly, segProj, Mhypot, localArcs, SIGNAL_FLAG, corridorOffset, eachNear, fArr, mkEdge, placeIntersectionHeads, inHanBridgeWaterCorridor, bridgeSurfaceAt, sampleEdgeAt, THREE, colorPart, mergeGeometries, parkedGeometry, _col } = D;
function classifyHanEdge(pts) {
  // [BLDG-B] every Han bridge corridor lies within about 30 km of the origin: regional edges far from Seoul skip the 10 m sampling
  if (Mabs(pts[0]) > 45e3 || Mabs(pts[1]) > 45e3) return 0;
  let cr = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, m = Mmax(1, Mceil(Mhypot(dx, dz) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + dx * k / m, z = az + dz * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      cr = 1;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL, Infinity, true) === null) return 2;
    }
  }
  return cr;
}

const RS_FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function drawRoadSignCell(ctx, i, ko, en, nums) {
  const ox = (i & 3) * 512, oy = (i >> 2) * 128;
  ctx.fillStyle = '#004C97';
  ctx.fillRect(ox, oy, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(ox + 8, oy + 8, 496, 112, 8); else ctx.rect(ox + 8, oy + 8, 496, 112);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // nums === false: 교차로명판(화살표,번호 없음, 이름만 크게)
  if (nums !== false) for (const s of [-1, 1]) {
    const tip = ox + (s < 0 ? 22 : 490), mid = tip - s * 22, end = tip - s * 44;
    ctx.beginPath();
    ctx.moveTo(tip, oy + 64); ctx.lineTo(mid, oy + 46); ctx.lineTo(mid, oy + 56);
    ctx.lineTo(end, oy + 56); ctx.lineTo(end, oy + 72); ctx.lineTo(mid, oy + 72); ctx.lineTo(mid, oy + 82);
    ctx.closePath(); ctx.fill();
  }
  let tx0 = ox + (nums === false ? 26 : 70), tx1 = ox + (nums === false ? 486 : 442);
  if (nums) {
    ctx.font = `700 30px ${RS_FONT}`;
    ctx.fillText(String(nums[0]), ox + 92, oy + 64, 52);
    ctx.fillText(String(nums[1]), ox + 420, oy + 64, 52);
    tx0 = ox + 124; tx1 = ox + 388;
  }
  const cx = (tx0 + tx1) / 2, w = tx1 - tx0;
  ctx.font = `800 ${ko.length > 7 ? 40 : 50}px ${RS_FONT}`;
  ctx.fillText(ko, cx, en ? oy + 50 : oy + 66, w);
  if (!en) return;
  ctx.fillStyle = '#eef5ff';
  ctx.font = '700 25px "Noto Sans","Inter",Arial,sans-serif';
  ctx.fillText(en, cx, oy + 96, w);
}

function buildRoadGraph(mapRoads, places, zones, mapOW, mapW, opt) {
  const roads = [], rOW = [], rI = [], cellTouch = new Map(), nodes = [], nodeGrid = new Map(), edges = [];
  const pushMap = (m, k, ...v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(...v); };
  const kF = (x, z, s) => cellKey(Mfloor(x / s), Mfloor(z / s)), k4 = (x, z) => cellKey(Mround(x / 4), Mround(z / 4));
  // 청크에 남은 원호를 복원한다. 다른 지역이나 버전의 그래프에는 적용하지 않는다.
  const arcs = new Map(), extra = [], links = [], ringOf = new Map();
  for (const [radius, approaches, ...rows] of getTrafficMeta().roundabouts || localArcs || []) {
    if (!rows.every(([i, , , x, z]) => i < 0 || (mapRoads?.[i] && Mhypot(mapRoads[i][2] - x, mapRoads[i][3] - z) < 1.3))) continue;
    links.push(...approaches);
    for (const [i, ...road] of rows) {
      ringOf.set(road, radius);
      if (i < 0) extra.push(road);
      else arcs.set(i, road);
    }
  }
  (mapRoads || []).forEach((r, i) => { if (r[0] <= 4 && r.length >= 6) {
    if (arcs.has(i)) { roads.push(arcs.get(i)); rOW.push('1'); rI.push(i); return; }
    // 일방 선의 지도 폭이 등급 기본값(18,22m)이라 실제 청크 차도보다 넓은 곳은 청크 폭(manifest.mapW)을 쓴다(고가 램프 등).
    roads.push(mapW?.[i] ? [r[0], mapW[i], ...r.slice(2)] : r); rOW.push(mapOW?.[i]); rI.push(i);
    const seen = new Set();
    for (let i = 2; i + 1 < r.length; i += 2) {
      if(r.level && i>2 && i+2<r.length)continue;
      const k = k4(r[i], r[i + 1]);
      if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); }
    }
  } });
  for (const road of extra) { roads.push(road); rOW.push('1'); rI.push(-1); }
  for (const road of links) if (!road.exit) { roads.push(road); rOW.push('1'); rI.push(-2); }
  const nodeAt = (x, z, cls, ring = 0, routed = false) => {
    routed ||= mapRoads?.ports?.locked(x,z);
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bi = -1, bd = 49;
    eachNear(nodeGrid, gx, gz, id => { const n = nodes[id], d = (n[0] - x) ** 2 + (n[1] - z) ** 2; if (d < bd && (routed || n.routed ? d < .04 : !(ring || n.ring) || d < 2.25)) { bd = d; bi = id; } });
    if (bi >= 0) { nodes[bi][2] = Mmin(nodes[bi][2], cls); if(routed)nodes[bi].routed=true; return bi; }
    const id = nodes.length;
    nodes.push([x, z, cls, [], -1, id]);
    if(routed)nodes[id].routed=true;
    if (ring) nodes[id].ring = ring;
    pushMap(nodeGrid, cellKey(gx, gz), id);
    return id;
  };
  let maskedHanEdges = 0;
  // 분리 차로(중앙분리대 양쪽에 따로 그린 일방 도로): 같은 등급의 나란한 선이 4m~폭 안에 있으면 그 선은 일방이다.
  // 우측 통행이라 짝 선이 왼쪽에 오는 방향만 달리고, 차로는 두 선 사이 중앙선(sep/2)부터 바깥 가장자리까지 나눈다.
  const segG = new Map();
  roads.forEach((r, ri) => { if (r[0] <= 3 && r[1] >= 7) for (let i = 2; i + 3 < r.length; i += 2) pushMap(segG, kF((r[i] + r[i + 2]) / 2, (r[i + 1] + r[i + 3]) / 2, 40), ri, i); });
  // 청크 도로의 OSM 일방 표시(manifest.mapOW: '1' 선 방향, '2' 반대, '0' 양방향)가 있으면 그것을 따르고, 짝 선 거리는
  // 차로 나눔에만 쓴다(폭의 1.8배까지). 짝이 없는 일방로(ow 1)는 선 중심 폭 w 안에서만 왼쪽 차로를 두어 붙어 그린 반대 차도로 넘어가지 않는다. 표시가 없는 선만 위 추정을 쓴다.
  const oneWay = roads.map((r, ri) => {
    // 이촌 지하차도 서행 두 차로는 나란한 지상 진출로와 층이 다르다.
    if (r[1]===8.25 && r[2]===-781 && r[3]===5268) return [1,0];
    const f = rOW[ri], k = f === '1' ? 1 : f === '2' ? -1 : 0;
    if (f === '0' || r[0] > 3 || (r[1] < 7 && !k)) return k ? [k, 0] : null;
    let n = 0, hit = 0, left = 0, sep = 0;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const mx = (r[i] + r[i + 2]) / 2, mz = (r[i + 1] + r[i + 3]) / 2, l = Mhypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]) || 1, dx = (r[i + 2] - r[i]) / l, dz = (r[i + 3] - r[i + 1]) / l;
      let bd = Infinity, side = 0;
      n++;
      for (let gx = Mfloor(mx / 40) - 1; gx <= Mfloor(mx / 40) + 1; gx++) for (let gz = Mfloor(mz / 40) - 1; gz <= Mfloor(mz / 40) + 1; gz++) {
        const a = segG.get(cellKey(gx, gz));
        if (a) for (let q = 0; q < a.length; q += 2) {
          const o = roads[a[q]], j = a[q + 1];
          if (a[q] === ri || o[0] !== r[0] || o.level!==r.level) continue;
          if (Mabs((o[j + 2] - o[j]) * dx + (o[j + 3] - o[j + 1]) * dz) < 0.94 * Mhypot(o[j + 2] - o[j], o[j + 3] - o[j + 1])) continue;
          const p = segProj(mx, mz, o[j], o[j + 1], o[j + 2], o[j + 3]), d = Msqrt(p[3]);
          if (p[0] > 0 && p[0] < 1 && d > 4 && d < Mmax(r[1], o[1]) * (k ? 1.8 : 1) && d < bd) { bd = d; side = (p[1] - mx) * -dz + (p[2] - mz) * dx; }
        }
      }
      if (bd < Infinity) { hit++; sep += bd; if (side < 0) left++; }
    }
    return k ? [k, hit >= n * 0.6 ? sep / hit : 0] : hit >= n * 0.6 ? [left * 2 >= hit ? 1 : -1, sep / hit] : null;
  });
  const pushPair = (u, v, cls, w, arr, ow, ri, ring) => {
    if (u === v || arr.length < 4) return;
    // 30m 안에서 되돌아가는(130도 넘게 꺾이는) 꼭짓점이 있는 구간은 지도 선 오류(교차로 고리 등)라 차가 서로 겹쳐 달리므로 뺀다.
    for (let i = 2; i + 3 < arr.length; i += 2) {
      const ax = arr[i] - arr[i - 2], az = arr[i + 1] - arr[i - 1], bx = arr[i + 2] - arr[i], bz = arr[i + 3] - arr[i + 1], la = Mhypot(ax, az), lb = Mhypot(bx, bz);
      if (ax * bx + az * bz < -0.64 * la * lb && Mmin(la, lb) < 30) return;
    }
    const pts = fArr(arr.length), h = classifyHanEdge(pts.set(arr) || pts);
    if (h === 2) { maskedHanEdges += 2; return; }
    // The two one-lane U-turns on Nodeul Island inherit the 18 m
    // carriageway width in mapRoads. Match their start coordinates, not IDs.
    if (h && arr.length>=10 && (arr[0]===-1670 && arr[1]===5366 || arr[0]===-1708 && arr[1]===5491)) w = 3.8;
    // The one-lane elevated exit at Ichon crosses the two westbound lanes.
    if (ri===1341 && arr[0]===-1077 && arr[1]===5100) w=5.6;
    if (ri===1338 && arr[0]===-665 && arr[1]===5336) w=12.5;
    // Wonhyo A2 has two lanes per direction. The 11 m generic road
    // width would paint a third lane into the opposite carriageway.
    if (ow && w===11 && (arr[0]===-3374 && arr[1]===4725 || arr[0]===-2390 && arr[1]===4070 ||
        arr[0]===-2383 && arr[1]===4075 || arr[0]===-2307 && arr[1]===4017 ||
        arr[0]===-3761 && arr[1]===5008 || arr[0]===-3373 && arr[1]===4714)) w=6.5;
    const n = arr.length, rev = fArr(n);
    for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = arr[i]; rev[n - 1 - i] = arr[i + 1]; }
    for (const [a, b, P, s] of [[u, v, pts, 1], [v, u, rev, -1]]) {
      if (ow && ow[0] !== s) continue;
      const e = mkEdge(edges.length, a, b, cls, w, P, null, ring);
      if (!e) return;
      // A long motorway can bend hundreds of metres away from the
      // chord midpoint. Keep its spatial index on the driven route.
      if (!cls && n>4) {
        const mid=[];
        sampleEdgeAt(e,[e.L*.5],mid);
        e.mx=mid[0]; e.mz=mid[1];
      }
      // 노량진 고가 진출입로. 7.5m 상판 밑의 지상 연석을 표본에 섞지 않는다.
      if (cls === 0 && w === 7.5 && (
          P[0] === -3590 && P[1] === 5608 && P[n-2] === -3348 && P[n-1] === 5636 ||
          P[0] === -3228 && P[1] === 5616 && P[n-2] === -2943 && P[n-1] === 5455)) {
        e.cr = e.cl = w * .5;
      }
      // Where viaducts or ramps overlap ground roads, a top-down collider
      // cannot identify which lane is usable. Prefer a surveyed side fit.
      const sides = opt?.laneBounds?.[ri];
      if (ow && sides) { [e.cl,e.cr] = sides; e.fitted = 1; }
      e.bridge = h === 1; e.ri = ri; if (ow) ow[1] ? e.sep = ow[1] : e.ow = 1;
      edges.push(e); nodes[e.u][3].push(e.id);
    }
  };
  // 회전부는 7 m보다 짧은 호가 있어 일반 노드 병합 전에 등록한다.
  for (const [p, radius] of ringOf) nodeAt(p[2], p[3], p[0], radius);
  const addLink = (P, i, ow = true) => {
    const c = P[0], ring = ringOf.get(P);
    pushPair(nodeAt(P[2], P[3], c, ring), nodeAt(P.at(-2), P.at(-1), c, ring),
      c, P[1], P.slice(2), ow ? [1, 0] : null, i, ring);
  };
  roads.forEach((P, ri) => {
    const i = rI[ri];
    if (ringOf.has(P) || i === -2) return addLink(P, i);
    let run = [P[2], P[3]], u = nodeAt(P[2], P[3], P[0],0,P.routed);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      if (i + 2 >= P.length || !P.level && (cellTouch.get(k4(x, z)) || 0) >= 2) {
        const v = nodeAt(x, z, P[0],0,P.routed);
        // At Seoul Arts Center the 5.4 m connector (12014) folds into the
        // next northbound node. Include the last bend on both incoming paths.
        if (x === 3088 && z === 9469 && (rI[ri] === 12017 || rI[ri] === 12020) &&
            nodes[v][0] === 3086 && nodes[v][1] === 9464) run.push(3086,9464);
        pushPair(u, v, P[0], P[1], run, oneWay[ri], rI[ri]);
        u = v; run = [x, z];
      }
    }
  });
  // 광진교 북단. 강변북로와 입체 교차하는 c_23_4의 본선 두 조각과
  // c_22_4의 지상 연결로를 원래 방향대로 붙인다. 기존 간선 번호는 유지한다.
  if (mapRoads?.[14106]?.[2] === 11729 && mapRoads[14106][3] === 2329 &&
      mapRoads[2941]?.[2] === 11439 && mapRoads[2941][3] === 2219) {
    const main = nodeAt(11729,2329,2), ramp = nodeAt(11542,2258,2);
    const merge = nodeAt(11515,2249,2), bank = nodeAt(11439,2219,2);
    pushPair(main,ramp,2,14,[11729,2329,11685,2311,11568,2267,11542,2258],null,-3);
    pushPair(ramp,merge,2,16.1,[11542,2258,11515,2249],null,-3);
    pushPair(merge,bank,2,16.1,[11515,2249,11439,2219],null,-3);
  }
  const restored = [];
  // c_-2_10에서 c_-3_9까지 이촌동 진출입로. 이촌지하차도와 교차하는
  // 지상로는 청크의 차로 방향대로 이촌로에 이어 급회전을 피한다.
  if (mapRoads?.[1341]?.[2]===-1077 && mapRoads[1342]?.at(-2)===-957) {
    const link=(w,p,ow)=>{
      const road = [3,w,...p];
      restored.push(road);
      addLink(road, -4, ow);
    };
    link(7.9,[-957,5166,-976,5156,-1062,5108,-1077,5100]);
    link(12.6,[-1077,5100,-1088,5088,-1104,5064,-1124,5030,-1138,5007],false);
    link(7.9,[-1138,5007,-1141,5001,-1146,4979,-1145,4962]);
    link(7.9,[-1213,4951,-1187,4972,-1172,4981,-1151,4998,-1138,5007]);
    link(15.8,[-1349,4912,-1213,4951],false);
  }
  // Append cross-tile exits after existing roads to keep their IDs stable.
  for (const {exit} of links) if (exit) { roads.push(exit); addLink(exit, -2); }
  // 청크로 복원한 일방통행 차도. 기존 교차로, 터널과 보정 간선의 순서를 보존한다.
  for (const [i, road] of opt?.oneWayLinks?.entries() || []) {
    roads.push(road); restored.push(road); addLink(road, -5 - i);
  }
  mapRoads?.ports?.connectRamps(mapRoads,nodes,edges,mkEdge);
  // 넓은 일방로와 다른 길이 만나는 갈림길은 지도에서 한 점으로 합쳐진다.
  // 차도 안쪽이 겹치는 쪽은 두 중심선의 수직 거리까지만 왼쪽 차로로 쓴다.
  for (const e of edges) if ((e.ow || e.sep) && !e.ring && e.w >= 8) for (const id of nodes[e.v][3]) {
    const c = edges[id];
    if (c.ring || c.v === e.u || c.w < 8) continue;
    // Keep the approach's lateral speed cap through the first curved,
    // divided exit. Its own curb samples still set the lane positions.
    if (e.fitted && c.sep && c.pts.length > 4 && !c.fitted) c.afterFit = 1;
    const d = e.dx1 * c.dx0 + e.dz1 * c.dz0, sn = e.dx1 * c.dz0 - e.dz1 * c.dx0;
    // 분리도로 안쪽 차로가 양방향 진출로를 침범하는 급각 합류부는
    // 진입 쪽만 좁힌다. 진출로는 이미 중앙선 오른쪽으로 주행한다.
    // 신호 하나를 공유하는 짧은 분기 안에 정차 차량이 나타나면 직진 차로를 막는다.
    if (c.ow && c.L < c.w * 1.5 && sn > .8 && nodes[e.v][3].length > 1) c.forkFrom = e.id;
    if (e.sep) {
      // 서울대입구 동쪽처럼 시작 각도가 작은 우회전 전용 분기다.
      // 본선과 거의 나란해도 출구가 오른쪽으로 휘면 진입 전부터 끝 차로를 쓴다.
      if (e.w >= 14 && c.ow && c.w < e.w && c.L < 90 && d > .91 && sn > .1 && sn <= .4 &&
          e.dx1 * c.dz1 - e.dz1 * c.dx1 > .45 && nodes[e.v][3].length === 2) {
        const ids = nodes[e.v][3], main = edges[ids[0] === id ? ids[1] : ids[0]];
        if (main.sep && e.dx1 * main.dx0 + e.dz1 * main.dz0 > .99) {
          e.slipRight = id;
          // 바로 옆의 진출로까지 하나의 넓은 차도로 측정되는 짧은 본선이다.
          // 분리 폭이 반폭에도 못 미치면 두 도로가 겹치는 쪽에서 진출로 반폭의
          // 절반(추정)을 비워 대기 중인 버스의 뒤쪽이 진출 차로를 가리지 않게 한다.
          if (main.sep < main.w * .5 && main.L < c.L) main.slipLimit = main.w * .5 - c.w * .25;
        }
      }
      // 두 축이 30도 이내로 나란히 붙는 구간에 한정한다(추정).
      // 일반 교차로까지 좁히면 광화문처럼 대기 줄이 교차로를 막는다.
      if (!c.ow && !c.sep && !c.ys && d < -0.866 && sn < -0.18) e.forkEnd = Mmin(e.forkEnd ?? 1, -sn);
      continue;
    }
    if (c.ow && d < -0.75 && sn < -0.18) {
      e.forkEnd = Mmin(e.forkEnd ?? 1, -sn);
      c.forkStart = Mmin(c.forkStart ?? 1, -sn);
    }
    // 강남역 동쪽처럼 일방 진입로와 분리 진출로가 한 점에서 갈라지면
    // 두 안쪽 차로가 같은 공간을 쓴다. 두 도로 축의 각 이등분선까지만
    // 각 차도를 허용한다. 거리 s에서 폭은 s tan(각도/2)이다.
    if (c.sep && !e.ys && !c.ys && d < -0.866 && sn < -0.18) {
      const slope = -sn / (1 - d);
      e.forkEnd = Mmin(e.forkEnd ?? 1, slope);
      c.forkStart = Mmin(c.forkStart ?? 1, slope);
    }
    // 맞은편 진입로가 출구 오른쪽에 붙으면 연석 탐색에 그 차도까지 잡힌다.
    // 분리도로의 바깥 차로는 지도에 있는 반폭을 넘지 않게 한다.
    if (c.sep && d < -0.75 && sn > 0.18) c.forkOuter = true;
    // Where a divided exit opens on the right, end the approach at
    // the angle bisector. The exit keeps its mapped width. If both
    // sides narrow, laneRight keeps the outside open for long turns.
    if (!e.ys && !c.ys && (c.ow || c.sep) && d < -.866 && sn > .18) {
      const slope = sn / (1 - d);
      e.taperEnd = Mmin(e.taperEnd ?? 1, slope);
    }
  }
  const inCampus = (x, z) => (zones || []).some(({ poly: P }) => {
    if (!P || P.length < 6 || !pointInPoly(x, z, P)) return false;
    for (let i = 0; i < P.length; i += 2) if (segProj(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])[3] <= 900) return false;
    return true;
  });
  const candNodes = [], candGrid = new Map();
  // [BLDG-B] opt.arms (regional graphs only): count a junction's arms over incoming edges too. OSM dual carriageways come one way
  // (Tangjeong by Cheonan-Asan station, 2026-12-13), so their junction nodes have 2 outgoing edges and never took a light.
  // An incoming edge is an arm pointing back along it; arms within 25 degrees are one arm. Seoul does not set opt.arms.
  // Only nodes with a one-way arm in (no edge back to where it came from) and a two-way side road use this; the others keep the
  // out-edge rule, so junctions of one-way carriageways only (Busan New Port's container roads, tests/regional-port-freight.mjs)
  // get the lights they had before.
  const inL = opt?.arms ? nodes.map(() => []) : null;
  if (inL) for (const e of edges) inL[e.v].push(e);
  const armsCross = n => {
    const A = [];
    for (const id of n[3]) A.push([edges[id].dx0, edges[id].dz0]);
    for (const e of inL[n[5]]) A.push([-e.dx1, -e.dz1]);
    const U = [];
    for (const a of A) if (!U.some(u => u[0] * a[0] + u[1] * a[1] > 0.9)) U.push(a);
    return U.length >= 3 && U.some((u, i) => U.some((v, j) => j > i && Mabs(u[0] * v[0] + u[1] * v[1]) < 0.72));
  };
  for (const n of nodes) {
    if (n.ring || n[2] > 2 || inCampus(n[0], n[1])) continue;
    if (inL && n[3].length && inL[n[5]].some(e => !n[3].some(id => edges[id].v === e.u)) && n[3].some(id => inL[n[5]].some(e => e.u === edges[id].v))) { if (armsCross(n)) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); } continue; }
    if (n[3].length < 3) continue;
    let md = 1, e0 = edges[n[3][0]];
    for (let i = 1; i < n[3].length; i++) md = Mmin(md, Mabs(e0.dx0 * edges[n[3][i]].dx0 + e0.dz0 * edges[n[3][i]].dz0));
    if (md < 0.72) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); }
  }
  const lights = [], used = new Uint8Array(nodes.length), poleB = new Map();
  for (let ri = 0; ri < roads.length; ri++) for (let P = roads[ri], i = 2; i + 3 < P.length; i += 2) {
    for (let gx = Mfloor((Mmin(P[i], P[i + 2]) - 24) / 100), gx1 = Mfloor((Mmax(P[i], P[i + 2]) + 24) / 100); gx <= gx1; gx++)
      for (let gz = Mfloor((Mmin(P[i + 1], P[i + 3]) - 24) / 100), gz1 = Mfloor((Mmax(P[i + 1], P[i + 3]) + 24) / 100); gz <= gz1; gz++)
        pushMap(poleB, cellKey(gx, gz), ri, i);
  }
  const clearRoad = (px, pz) => {
    const a = poleB.get(kF(px, pz, 100));
    if (!a) return true;
    for (let q = 0; q < a.length; q += 2) { const P = roads[a[q]], i = a[q + 1]; if (segProj(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3])[3] < (P[1] * 0.5 + 1.25) ** 2) return false; }
    return true;
  };
  for (const nd of candNodes) {
    if (used[nd[5]]) continue;
    let sx = nd[0], sz = nd[1], cnt = 1, maxW = 8; used[nd[5]] = 1;
    const cl = [nd];
    eachNear(candGrid, Mfloor(nd[0] / 40), Mfloor(nd[1] / 40), o => {
      if (!used[o[5]] && (o[0] - nd[0]) ** 2 + (o[1] - nd[1]) ** 2 < 1444) { used[o[5]] = 1; cl.push(o); sx += o[0]; sz += o[1]; cnt++; }
    });
    const cx = sx / cnt, cz = sz / cnt, e0 = edges[nd[3][0]], lid = lights.length;
    let opposite;
    if (inL && nd[3].length >= 4) for (const id of nd[3]) {
      const e = edges[id];
      if (e.c <= 2 && e.w >= e0.w * .8 && e.dx0*e0.dx0 + e.dz0*e0.dz0 < (opposite ? opposite.dx0*e0.dx0 + opposite.dz0*e0.dz0 : -.8)) opposite=e;
    }
    const ang0 = opposite ? Matan2(e0.dx0-opposite.dx0,e0.dz0-opposite.dz0) : Matan2(e0.dx0,e0.dz0);
    for (const c of cl) { c[4] = lid; for (const eid of c[3]) maxW = Mmax(maxW, edges[eid].w); }
    const flags = SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT;
    const spanM = Mmax(11, maxW * 0.65 + 4);
    const heads = placeIntersectionHeads(cx, cz, ang0, spanM, true, clearRoad);
    lights.push([cx, cz, Msin(ang0), Mcos(ang0), corridorOffset(cx, cz, flags), heads, flags, spanM, -1]);
  }
  const BUCKET = 250, edgeBuckets = new Map(), busStops = [];
  for (const e of edges) {
    const lid = nodes[e.v][4];
    if (lid >= 0) { const L = lights[lid]; e.el = lid; e.ea = Mabs(e.dx1 * L[2] + e.dz1 * L[3]) >= (inL ? Math.SQRT1_2 : 0.65) ? 0 : 1; }
    pushMap(edgeBuckets, kF(e.mx, e.mz, BUCKET), e.id);
  }
  for (const st of places || []) if (st.kind === 'station' || st.kind === 'gu') {
    let best = null, bs = 0, bd = 9025;
    eachNear(edgeBuckets, Mfloor(st.x / BUCKET), Mfloor(st.z / BUCKET), eid => {
      const e = edges[eid], P = e.pts;
      if (!e.b || e.L < 35) return;
      for (let i = 0; i + 3 < P.length; i += 2) { const p = segProj(st.x, st.z, P[i], P[i + 1], P[i + 2], P[i + 3]); if (p[3] < bd) { bd = p[3]; best = e; bs = e.cumLen[i >> 1] + p[0] * Msqrt(p[4]); } }
    });
    if (best && best.stopS < 0) {
      best.stopS = Mmin(best.L - 18, Mmax(18, bs));
      best.sn = `${st.name}${st.kind === 'station' ? '역' : ''} 정류소`;
      busStops.push({ name: best.sn, edgeId: best.id, x: st.x, z: st.z });
    }
  }
  // 빌드 전용 격자는 반환되는 clearRoad 클로저가 같은 스코프를 붙잡아 남으므로 비운다(약 4MB)
  [cellTouch, nodeGrid, segG, candGrid].map(m => m.clear());
  // 곧게 이어지는 두 간선은 맞닿는 점에서 같은 방향(두 방향의 평균)을 쓴다: 바깥 차로가 꺾인 이음매에서 앞뒤로 건너뛰지 않게 (중앙선에서 6 m 떨어진 차로가 6도 꺾임에서 0.7 m)
  const inE = new Map();
  for (const e of edges) if (e) { let a = inE.get(e.v); if (!a) inE.set(e.v, a = []); a.push(e); }
  for (const o of edges) if (o) {
    let b = null, bd = .96;
    for (const i of inE.get(o.u) || []) { const d = i.dx1 * o.dx0 + i.dz1 * o.dz0; if (d > bd && i.u !== o.v) { bd = d; b = i; } }
    if (b && !b.j1) { const x = b.dx1 + o.dx0, z = b.dz1 + o.dz0, l = Mhypot(x, z); o.j0 = b.j1 = [x / l, z / l]; }
  }
  return { nodes, edges, lights, busStops, edgeBuckets, maskedHanEdges, clearRoad, restored };
}
function boxParts(specs, base) {
  const parts = base ? [base] : [];
  for (const [w, h, d, x, y, z, hex, sym] of specs) {
    _col.setHex(hex);
    for (const s of sym ? [-1, 1] : [1]) parts.push(colorPart(new THREE.BoxGeometry(w, h, d), x * s, y, z, [_col.r, _col.g, _col.b]));
  }
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  return geo;
}


function buildSeoulBusGeometry() {
  const geo = parkedGeometry('shuttle').clone(), p = geo.attributes.position, col = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const r = col.getX(i), b = col.getZ(i);
    if ((b > 0.22 && b > r * 3) || (p.getY(i) < 1.7 && r > 0.7 && (Mabs(p.getX(i)) > 1.2 || Mabs(p.getZ(i)) > 5.4))) col.setXYZ(i, 1, 1, 1);
  }
  const bus = boxParts([
    [1.7, 0.17, 0.04, 0, 2.66, 5.42, 0x04f808],
    [0.46, 0.18, 0.05, 0.86, 0.82, 5.51, 0xd0e0f0, 1],
    [0.26, 0.58, 0.05, 1.06, 1.0, -5.51, 0xd02028, 1],
  ], geo);
  // 셔틀이 실제 시내버스 치수(전장 11.0 m, 거울까지 11.46 m)라 상세 모델(seoul-bus.glb, 11.37 m)과 길이가 이미 맞는다.
  // 예전 10 m 셔틀은 앞뒤 오버행을 .55배 늘려 맞췄다.
  return bus;
}
  return { buildRoadGraph, classifyHanEdge, drawRoadSignCell, wheelAxes, stripSignBlade, pickRoadSignIdx, boxParts, buildSeoulBusGeometry };
  function stripSignBlade(geo) {
    const P = geo?.attributes?.position, I = geo?.index;
    if (!P || !I) return 0;
    const inBox = i => Mabs(P.getX(i) - 1.62) <= 0.99 && Mabs(P.getY(i) - 5.26) <= 0.29 && Mabs(P.getZ(i)) <= 0.06;
    const keep = [];
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(inBox(a) && inBox(b) && inBox(c))) keep.push(a, b, c); }
    const n = (I.count - keep.length) / 3;
    if (n) geo.setIndex(keep);
    return n;
  }
  function pickRoadSignIdx(x, z, yaw, signs) {
    if (!signs?.length) return 0;
    const hasYaw = Number.isFinite(yaw), ax = hasYaw ? Mcos(yaw) : 0, az = hasYaw ? -Msin(yaw) : 0;
    let best = 0, bestS = Infinity;
    for (let i = 0; i < signs.length; i++) {
      const r = signs[i];
      for (let j = 2; j + 3 < r.length; j += 2) {
        const p = segProj(x, z, r[j], r[j + 1], r[j + 2], r[j + 3]), d = Msqrt(p[3]);
        let sc = d;
        if (hasYaw && d < 120 && p[4] > 1) sc -= Mabs((r[j + 2] - r[j]) * ax + (r[j + 3] - r[j + 1]) * az) / Msqrt(p[4]) * 45 * (1 - d / 120);
        if (sc < bestS) { bestS = sc; best = i; }
      }
    }
    return best;
  }
}

// 차 메시의 바퀴 축 찾기(접지면 타이어 색, 축 위치 최대 5개, 반지름, 휠 정점 표시). 예전 src/traffic/index.js wheelMat 앞부분 그대로
function wheelAxes(g) {
  const P = g.attributes.position, C = g.attributes.color, dk = i => !C || Mmax(C.getX(i), C.getY(i), C.getZ(i)) < 0.15, W = [];
  // 저폴리 타이어는 아래와 위 정점 사이가 비어 있다. 접지면의 색만 골라 펜더를 지름에 넣지 않는다.
  const tire = new Set(), colorKey = i => C && (Mround(C.getX(i) * 4096) * 1024 + Mround(C.getY(i) * 4096)) * 1024 + Mround(C.getZ(i) * 4096);
  for (let i = 0; i < P.count; i++) if (P.getY(i) < .05 && dk(i)) {
    W.push([P.getZ(i), Mabs(P.getX(i))]); if (P.getY(i) < .01) tire.add(colorKey(i));
  }
  W.sort((p, q) => p[0] - q[0]);
  const A = [], R = [], uB = [0, 0, 9];
  let xO = 0, frontX = 0;
  for (let i = 0, j; i < W.length; i = j) {
    for (j = i + 1; j < W.length && W[j][0] - W[j - 1][0] < 0.3; j++);
    const z = (W[i][0] + W[j - 1][0]) / 2; let xi = 9, xo = 0, top = 0;
    for (let k = i; k < j; k++) xi = Mmin(xi, W[k][1]), xo = Mmax(xo, W[k][1]);
    for (let k = 0; k < P.count; k++) {
      if (Mabs(P.getZ(k) - z) > .1 || P.getY(k) > 1.2) continue;
      const x = Mabs(P.getX(k));
      if (x >= xi - .002 && x <= xo + .002 && tire.has(colorKey(k))) top = Mmax(top, P.getY(k));
    }
    if (A.length < 5 && top > .3) A.push(z), R.push(top / 2), uB[2] = Mmin(uB[2], xi), xO = Mmax(xO, xo), frontX = (xi + xo) / 2;
  }
  R.sort((p, q) => p - q); uB[0] = uB[1] = R.length ? R[R.length >> 1] : 0;
  // 바퀴 정점 표시: 정점 위치로 이은 덩어리(타이어, 휠, 허브 같은 부품) 중 상자 중심이 축 중심에서 반지름의 20% 안이고
  // 상자가 바퀴 지름 안인 것만 고른다(캘리퍼, 펜더, 옆 표시등은 중심이 어긋나 빠짐). 표시는 색 파랑 값을 -(b+0.001)로 바꿔 두고
  // 셰이더가 abs로 되돌린다(메모리 그대로).
  if (C && A.length) {
    // 바퀴 둘레 상자 안 정점만 본다(불러올 때 차종당 수 ms). 상자 밖 정점과 이어진 덩어리는 차체라 뺀다.
    const N = P.count, par = new Int32Array(N).fill(-1), key = new Map(), I = g.index, n = I ? I.count : N, Rr = uB[1], bad = [];
    const f = v => { while (par[v] !== v) v = par[v] = par[par[v]]; return v; }, u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
    for (let v = 0; v < N; v++) {
      const x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
      if (x < uB[2] - 0.1 || x > xO + 0.1 || y > Rr * 2.3 || !A.some(a => Mabs(z - a) < Rr * 1.15)) continue;
      par[v] = v;
      const k = ((Mround(P.getX(v) * 500) + 2048) * 4096 + Mround(y * 500) + 2048) * 8192 + Mround(z * 500) + 4096, q = key.get(k);
      q === undefined ? key.set(k, v) : u(v, q);
    }
    for (let t = 0; t < n; t += 3) {
      const v0 = I ? I.getX(t) : t, v1 = I ? I.getX(t + 1) : t + 1, v2 = I ? I.getX(t + 2) : t + 2, c = (par[v0] >= 0) + (par[v1] >= 0) + (par[v2] >= 0);
      if (c === 3) u(v0, v1), u(v0, v2); else if (c) bad.push(v0, v1, v2);
    }
    const bb = new Map(), no = new Set();
    for (const v of bad) if (par[v] >= 0) no.add(f(v));
    // 바큇살과 볼트는 중심에서 벗어난 별도 조각이다. 휠 바깥 면 안에 완전히 든 조각만 같이 돌린다.
    for (let v = 0; v < N; v++) if (par[v] >= 0) {
      const r = f(v), x = Mabs(P.getX(v)), y = P.getY(v), z = P.getZ(v);
      let b = bb.get(r); if (!b) bb.set(r, b = [9, -9, 99, -99]);
      b[0] = Mmin(b[0], y); b[1] = Mmax(b[1], y); b[2] = Mmin(b[2], z); b[3] = Mmax(b[3], z);
      if (Mabs(x - xO) > .04) b[4] = 1;
    }
    const ok = new Set();
    for (const [r, b] of bb) if (!no.has(r)) {
      const center = Mabs((b[0] + b[1]) / 2 - uB[0]) < Rr * .2;
      const face = !b[4] && Mmax(uB[0] - b[0], b[1] - uB[0]) < Rr * .72;
      if (A.some(z => center && Mabs((b[2] + b[3]) / 2 - z) < Rr * .2 || face && Mmax(z - b[2], b[3] - z) < Rr * .72)) ok.add(r);
    }
    for (let v = 0; v < N; v++) if (par[v] >= 0 && ok.has(f(v))) C.setZ(v, -C.getZ(v) - 0.001);
    C.needsUpdate = true;
  }
  const wb = A.length > 1 ? Mmax(...A) - Mmin(...A) : 0;
  // 앞바퀴 조향축은 타이어 안쪽 모서리가 아니라 접지면의 가운데에 있다.
  uB[2] = frontX < .1 ? 0 : frontX;
  while (A.length < 5) A.push(99);
  // [BLDG-A] lamp cut uZ (traffic-meta veh[1] Z): vehicles under 4.6 m (small car, hatchback, scooters) use half length - 0.3 m, as the
  // fixed 2 m cut left their head and tail lamps dark at night; 0 = the old 2 m (scripts/patches/small-lamps.mjs)
  let zM = 0; for (let i = 0; i < P.count; i++) zM = Mmax(zM, Mabs(P.getZ(i)));
  return { A, uB, wb, zM };
}
