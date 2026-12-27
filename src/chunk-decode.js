// Binary geometry and terrain decoders shared by the main thread and chunk worker.
export const CHUNK_SIZE = 500;
export const CHUNK_MAGIC = 0x554f4553; // 'SEOU'
export const CHUNK_MAGIC2 = 0x324f4553; // 'SEO2'
export const CHUNK_VERSION = 1;
export const QUANT = 10; // 0.1 m 양자화 (Int16 범위: ±3276.7 m)

export const BFLAG_FILL = 1;
export const BFLAG_GLASS = 2;
export const BK_HEST = 128; // kind byte bit 7: height is an estimate (fill-building-heights.py)
export const BFLAG_ROOF_SHIFT = 2;
export const BFLAG_ROOF_MASK = 0xFC; // bits 2..7 (6-bit palette index, 0 = legacy default)

// Worker collision output: proceduralFacade is independent of encoded building flags.
export const FACADE_PILOTI = 1;
export const FACADE_GABLE = 2;
export const FACADE_HIP = 4;
export const RFLAG_BRIDGE = 1;
export const RFLAG_ONEWAY = 2;
export const RFLAG_BUSLANE = 4;
export const RFLAG_CONT0 = 8;
export const RFLAG_CONT1 = 16;
// 명시(RFLAG_EXPLICIT) 아닌 도로에서만: CONT0 비트 = 가로변 버스전용차로(scripts/build-seoul-bus-lanes.mjs, OA-22396 005)
export const RFLAG_CURBBUS = 8;
export const RFLAG_LAYER_SHIFT = 5;
export const RFLAG_LAYER_MASK = 0x60;
export const RFLAG_EXPLICIT = 128;
// SKRR address data only. Explicit Seoul roads use these bits for their
// own deck layers. Grade is a named structure, depth remains an estimate.
export const REGIONAL_UNDERPASS = 64;
export const REGIONAL_VIADUCT = 32;
export const REGIONAL_MEDIAN = 16;
// The combination is reserved for a routed regional carriageway. Its
// connections are actual shared nodes, including at controlled ramp ends.
export const REGIONAL_ROUTED = 48;

// 워커(src/chunk-worker.js)와 HLOD 후처리(scripts/recolor-hlod.mjs)가 함께 쓰는 건물 해시,절차적 유리 판정, 정의는 여기 한 곳(5차 재리뷰 important 1: 후처리가 BFLAG_GLASS만 보고 이 판정을 빠뜨려 HLOD 2,040블록 외벽색 불일치)
export function rnd(a, b, s = 0) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (s * 83492791), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// 유리 외벽: 데이터 플래그 또는 용도,높이,두 번째 해시 r2 = rnd(round(cz,5), round(cx,2))(cx*cz = 풋프린트 꼭짓점 평균). 궁궐 문,fill 예외는 호출 쪽
export const procGlass = (flags, k, h, r2) => !!(flags & BFLAG_GLASS) || (k === 3 && h >= 20 && r2 < 0.75) || (k !== 1 && k !== 2 && h >= 40 && r2 < 0.6) || (k === 7 && h >= 20 && r2 < 0.3);

// 용도 k(0 기타 1 아파트 2 주택,빌라 3 상업,업무 4 학교 5 종교 6 공장,창고 7 공공) → 연대 팔레트 묶음(0 기타,학교,공공 1 아파트 2 주택,빌라 3 상업), 종교,공장은 -1(연대 팔레트 안 씀)
// T = WORKER_TABLES[18] (ERA_WALL, T[6]이 위 묶음 표). 연대,구조를 모르거나 해당 없는 용도면 null(용도별 WALL 팔레트 그대로)
// 조적조는 연대와 상관없이 벽돌 외벽 T[5](아파트 제외: 조적 아파트는 1970년대 저층 일부뿐이라 연대 팔레트)
// 준공연도 연대 외벽(src/building-era.js 코덱, scripts/bake-building-eras.mjs 굽기). 워커 번들 예산(tests/perf-budget.mjs) 때문에 짧게 쓴다
export const eraPalette = (T, c, k) => {
  const g = T && c ? T[6][k] : -1, e = c & 7;
  return g >= 0 ? (c >> 3 & 7) == 1 && g != 1 ? T[5] : e && e < 6 ? T[e - 1][g] : null : null;
};

// 1984년 이전(연대 1,2) 건물엔 절차적 커튼월 유리를 씌우지 않는다(국내 커튼월 사무 건물은 1980년대 중반 이후 일반화, 추정 규칙)
export const eraNoCurtain = c => (c & 7) - 1 >>> 0 < 2;

export function unpackRoofIndex(flags) {
  return (flags & BFLAG_ROOF_MASK) >>> BFLAG_ROOF_SHIFT;
}

export function chunkOrigin(tx, tz) {
  return [tx * CHUNK_SIZE + CHUNK_SIZE * 0.5, tz * CHUNK_SIZE + CHUNK_SIZE * 0.5];
}

/**
 * 청크 디코더 (Web Worker 내 초고속 파싱)
 */
const dvOf = (b, tag, fn) => { try { return fn(new DataView(b.buffer || b, b.byteOffset, b.byteLength)); } catch { throw new Error(tag); } };

export function decodeChunk(buf, roadsOnly) {
  return dvOf(buf, 'chunk', dv => {
    let o = 20;
    const u16 = i => dv.getUint16(i,true), i16 = i => dv.getInt16(i,true), u8 = () => dv.getUint8(o++);
    // 'SEO2'(빌드가 dist에서 바꿔 둠, scripts/pack-chunks-v2.mjs): 꼭짓점이 Int16 대신 앞 점과의 차이를 지그재그 가변 길이 정수로 담는다
    // 'SEO3': 그에 더해 항목 머리 6바이트를 바이트 자리별 면(plane)으로 모아 앞에 두고, 항목 첫 점은 앞 항목 첫 점과의 차이
    const m = dv.getUint32(0, true), v = m >>> 24, v2 = (v | 1) == 51, v3 = v == 51;
    if ((m ^ CHUNK_MAGIC) & (v2 ? 0xffffff : -1)) throw 0;
    const version = u16(4), tx = i16(6), tz = i16(8), bCount = u16(10), n = bCount + u16(12);
    if (v3) o += 6 * n;
    let k = 0, f, x0=0,z0=0;
    const h8 = () => v3 ? dv.getUint8(20 + f++ * n + k) : u8(), h16 = () => h8() | h8() << 8;
    const [ox, oz] = chunkOrigin(tx, tz), buildings=[], roads=[];
    const vd = () => { let z = 0, s = 1, c; do if ((z += ((c = u8()) & 127) * s, s *= 128) > 1e11) throw 0; while (c & 128); return z >> 1 ^ -(z & 1); };
    for (;k<n;k++) {
      f=0;
      const a=h8(), b=h8(), c=h8(), flags=h8(), end=h16()*2;
      // Eight neighbouring chunks contribute only roads. Skip fixed-width
      // buildings directly. SEO3 also carries its first point to the next
      // record, so consume the deltas without allocating the footprint.
      const skip=roadsOnly===true && k<bCount;
      if(skip && !v2) { o+=end*2; continue; }
      const pts=skip ? null : new Float32Array(end);
      let x=x0,z=z0;
      for(let j=0;j<end;j+=2) {
        if(v2) x+=vd(),z+=vd();
        else x=i16(o),z=i16(o+2),o+=4;
        if(v3 && !j) x0=x,z0=z;
        if(pts) pts[j]=ox+x/QUANT,pts[j+1]=oz+z/QUANT;
      }
      // kind byte bit 7 = BK_HEST (height estimated, no surveyed floors/height), bits 0..6 = kind
      if(k>=bCount) roads.push({c:a,flags:b,w:(c|flags<<8)*.1,pts});
      else if(pts) buildings.push({h:(a|b<<8)*.1,k:c&127,hEst:c>>7,flags,pts});
    }
    return {version,tx,tz,buildings,roads};
  });
}

export const TERRAIN_TILE_SIZE = 1000;
export const DEM_MAGIC = 0x4d454448;          // 'HDEM'
export const DEM_OVERVIEW_MAGIC = 0x4f454448; // 'HDEO'

// DEM 타일,개요 공용: 같은 검사,같은 오류 문구(k: 'tile'/'overview', m: ''/' overview'), 헤더 H바이트 뒤 높이(Int16/QUANT),피복(복사본), 워커 번들 절감, 값 동일
// 마지막 바이트가 '2'인 형식(빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): 높이가 왼쪽(행 첫 칸은 위) 값과의 차이이고 아래, 위 바이트를 따로 모았다
export function demBody(buf, H, magic, lenOf, r) {
  return dvOf(buf, 'DEM', dv => {
    const u16 = o => dv.getUint16(o, true), i16 = o => dv.getInt16(o, true), m = dv.getUint32(0, true), v2 = m >>> 24 == 50, len = lenOf(u16);
    if ((m ^ magic) & (v2 ? 0xffffff : -1) || u16(4) !== CHUNK_VERSION || dv.byteLength < H + len * 3) throw 0;
    const heights = new Float32Array(len), q = new Int16Array(len), B = new Uint8Array(dv.buffer, dv.byteOffset);
    r = r(u16);
    for (let i = 0; i < len; i++) q[i] = v2 ? (B[H + i] | B[H + len + i] << 8) + (i && q[i % r ? i - 1 : i - r]) : i16(H + i * 2), heights[i] = q[i] / QUANT;
    return [dv, heights, B.slice(H + len * 2, H + len * 3), u16, i16];
  });
}
// 물가 격자 대각선 맞춤: 10m 격자 사각형을 늘 같은 대각선으로 자르면, 비스듬히 흐르는 하천(신림천,도림천 등)의
// 둑이 삼각형 톱니로 보입니다. 물,뭍 꼭짓점이 섞인 칸만 높이 차가 작은 대각선(같은 쪽끼리 잇는 선)으로 잘라
// 둑을 하천 방향의 곧은 면으로 만듭니다. 지면 메시와 높이 샘플(sampleTri, 워커 sampleT)이 같은 규칙을 씁니다.
// o: 칸 왼쪽 위 꼭짓점 번호, nx: 행 길이. true면 (i,j)-(i+1,j+1) 대각선으로 자릅니다.
export function quadFlip(H, CV, o, nx) {
  if (!CV) return false;
  const w0 = CV[o] == 3, w1 = CV[o + 1] == 3, w2 = CV[o + nx] == 3, w3 = CV[o + nx + 1] == 3;
  if (w0 === w1 && w1 === w2 && w2 === w3) return false;
  const s = Math.abs(H[o] - H[o + nx + 1]) - Math.abs(H[o + 1] - H[o + nx]);
  return s < -.01 || (s <= .01 && w0 === w3 && w1 !== w2);
}
// 칸 안 (u, v) 높이: flip이면 (a, b, d)/(a, c, d), 아니면 기존 (a, b, c)/(d, c, b) 삼각형
export const quadH = (ha, hb, hc, hd, u, v, flip) => flip
  ? (u >= v ? ha + (hb - ha) * u + (hd - hb) * v : ha + (hc - ha) * v + (hd - hc) * u)
  : (u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v));
export function decodeTerrainTile(buf, fixWater, prepareSurface, transitions = !!prepareSurface) {
  const [, heights, cover, u16, i16] = demBody(buf, 16, DEM_MAGIC, u => u(12) ** 2, u => u(12));
  const tx = i16(6), tz = i16(8), cell = u16(10), n = u16(12), halo = u16(14);
  if (fixWater) for (let q = n, e = heights.length - n; q < e; q++) if (cover[q] == 3 && q % n && q % n < n - 1)
    for (const d of [1, n]) if (cover[q - d] != 3 && cover[q + d] != 3 && heights[q] > Math.max(heights[q - d], heights[q + d]) + .5) heights[q] = (heights[q - d] + heights[q + d]) * .5 - .7;
  const tile={ version: CHUNK_VERSION, tx, tz, cell, n, halo, x0: tx * TERRAIN_TILE_SIZE - halo * cell, z0: tz * TERRAIN_TILE_SIZE - halo * cell, heights, cover };
  // HTM1 was fitted to the prepared bank. Run the water filter once, on
  // the base DEM, before restoring the surveyed transition vertices.
  if(prepareSurface) prepareSurface(tile);
  tile.fine=decodeMeter(buf,16+n*n*3,transitions ? heights : undefined, cover);
  // Source-space edits (levees and lane fitting) only rewrite the base DEM.
  if(tile.fine && !transitions) tile.detailBytes=new Uint8Array(buf.buffer||buf,(buf.byteOffset||0)+16+n*n*3,buf.byteLength-16-n*n*3);
  return tile;
}

// decodeTerrainOverview lives in chunk-format.js (main thread and Node only; the worker gets the decoded overview in init)


// YDM1 stores signed centimetre deltas split into low and high byte planes.
export function decodeMeter(buf, offset, heights, cover) {
  if(buf.byteLength<offset+4) return;
  const v=new DataView(buf.buffer||buf,buf.byteOffset||0,buf.byteLength);
  const fine=new Map();
  // HBM1 follows optional YDM1. Eight 2-bit surface codes per extra word.
  // Keep the codes on the array so transfer to a worker retains the distinction.
  for(const tag of [0x59444d31,0x48424d31]){
    if(offset+4>v.byteLength || v.getUint32(offset)!==tag) continue;
    const count=v.getUint16(offset+4,true), words=tag===0x48424d31?326:0;
    offset+=6;
    if(offset+count*(5206+words*2)>v.byteLength) throw Error('Invalid terrain section');
    for(let i=0;i<count;i++){
      const key=v.getInt16(offset,true)*2048+v.getInt16(offset+2,true);
      if(fine.has(key)) throw Error('Duplicate terrain patch');
      const h=new Int16Array(2601+words);
      offset+=4;
      for(let j=0;j<2601;j++){
        const delta=v.getUint8(offset+j)|(v.getUint8(offset+j+2601)<<8);
        h[j]=delta+(j?h[j%51?j-1:j-51]:0);
      }
      offset+=5202;
      for(let j=0;j<words;j++,offset+=2) h[2601+j]=v.getInt16(offset,true);
      fine.set(key,h);
    }
  }
  if(!fine.size) return;
  // HTM1 contains sparse replacement heights for the adjoining 10 m mesh.
  // Index the full lattice including the two rows of shared halo vertices.
  if(offset+6<=v.byteLength && v.getUint32(offset)===0x48544d31){
    const count=v.getUint16(offset+4,true);
    offset+=6;
    if(offset+count*4!==v.byteLength) throw Error('Invalid terrain transition');
    let last=-1;
    for(let k=0;k<count;k++,offset+=4){
      const idx=v.getUint16(offset,true);
      if(idx<=last || idx>=(heights?.length??11025)) throw Error('Invalid transition vertex');
      if(heights) {
        heights[idx]=v.getInt16(offset+2,true)/100;
        // A dry surveyed bank takes precedence over the smoothed 10 m shoreline.
        if(cover?.[idx]===3 && heights[idx]>3.55) cover[idx]=2;
      }
      last=idx;
    }
  }
  if(offset!==v.byteLength) throw Error('Invalid terrain size');
  return fine;
}

export function fineHeight(t,x,z,yeouidoOnly=false) {
  if(!t.fine) return;
  const i=Math.floor(x/50),j=Math.floor(z/50),key=i*2048+j;
  let h=t.fine.get(key),u=x-i*50,v=z-j*50;
  if(!h && !u && (h=t.fine.get(key-2048))) u=50;
  if(!h && !v && (h=t.fine.get(key-1))) v=50;
  if(!h && !u && !v && (h=t.fine.get(key-2049))) u=v=50;
  if(!h || (yeouidoOnly && h.length!==2601)) return;
  const a=Math.min(49,Math.floor(u)),b=Math.min(49,Math.floor(v)),n=b*51+a;
  u-=a;v-=b;
  return (u+v<=1?h[n]*(1-u-v)+h[n+1]*u+h[n+51]*v:
    h[n+52]*(u+v-1)+h[n+1]*(1-v)+h[n+51]*(1-u))/100;
}
