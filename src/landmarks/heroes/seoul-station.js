import { buildLink } from './station-link.js';


function buildExteriorClock(A) {
  // Plaza-facing dial, sized and mounted approximately within the existing facade.
  const x = 38.52, y = 9.15;
  const clock = A.b.dark;
  const ivory = A.rgb(0xeee9d7), ink = A.rgb(0x27292a);
  const polar = (depth, angle, radius) =>
    [depth, y + Math.cos(angle) * radius, Math.sin(angle) * radius];
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const innerA = polar(x, a, 0.8), innerB = polar(x, b, 0.8);
    const edgeA = polar(x, a, 0.90), edgeB = polar(x, b, 0.90);
    clock.pushTri(x, y, 0, ...innerA, ...innerB, ...ivory);
    clock.pushQuad(...innerA, ...edgeA, ...edgeB, ...innerB, ...ink);
    clock.pushQuad(...edgeA, ...polar(38.39, a, 0.90), ...polar(38.39, b, 0.90), ...edgeB, ...ink);
  }
  const mark = (angle, start, end, halfWidth, offset = 0.006) => {
    const point = (radius, width) => [
      x + offset,
      y + Math.cos(angle) * radius - Math.sin(angle) * width,
      Math.sin(angle) * radius + Math.cos(angle) * width,
    ];
    clock.pushQuad(...point(start, -halfWidth), ...point(end, -halfWidth),
      ...point(end, halfWidth), ...point(start, halfWidth), ...ink);
  };
  for (let i = 0; i < 12; i++) mark(i * Math.PI / 6, 0.64, 0.73, 0.018);
  mark(-2.13 * Math.PI / 6, -0.12, 0.46, 0.035);
  mark(-8 * Math.PI / 30, -0.12, 0.62, 0.022, 0.009);
}

// 광장에서 바라본 구역사의 큰 반원창, 시계 받침, 세 출입문.
// Wikimedia Commons Old-Seoul-station-20181122-072336.jpg 참고, 치수는 추정.
function buildPortico(A) {
  const trim = 0xe3dcd0, bronze = 0x635849;
  A.box('stone', 35.6, 1.2, 0, 4.4, 6.95, 18.4, 0, trim);
  // 석재 아치보다 뒤로 들어간 유리. 벽과 같은 깊이에 놓지 않는다.
  const rim = (x, r, i) => {
    const a = (i - 8) * Math.PI / 16;
    return [x, 8.15 + r * Math.cos(a), r * Math.sin(a)];
  };
  for (let i = 0; i < 16; i++) {
    const a = rim(38, 6, i), b = rim(38, 6, i+1);
    const c = rim(38, 7.9, i), d = rim(38, 7.9, i+1);
    const p = rim(37.3, 6, i), q = rim(37.3, 6, i+1);
    A.b.stone.pushQuad(...a,...c,...d,...b,...A.rgb(trim, i%2 ? .94 : 1));
    A.b.stone.pushQuad(...a,...b,...q,...p,...A.rgb(0xb3a99a));
    A.b.dark.pushQuad(...c,...rim(30,7.9,i),...rim(30,7.9,i+1),...d,...A.rgb(0x42464b));
    A.b.glass.pushTri(37.3,8.15,0,...p,...q,...A.rgb(0x567177));
    A.beam('metal',...c,...d,.24,0xf0eae0);
  }
  for (const z of [-2, 2]) A.box('stone',37.65,8,z,.84,6.1,.28,0,trim);
  for (const z of [-5,-4,-3,-1,0,1,3,4,5])
    A.box('metal',37.45,8,z,.16,.15 + Math.sqrt(36-z*z),.09,0,bronze);
  A.box('metal',37.57,10.8,0,.15,.1,10.8,0,bronze);
  A.box('stone',38.06,7.85,0,.76,2.55,2.6,0,trim);
  for (const s of [-1,1]) A.beam('stone',38.23,10.25,s*1.55,38.23,11.25,0,.38,trim);
  buildExteriorClock(A);
  // 10m 게임 지형에서 문 앞 높이가 기준점보다 약 1.8m 높다.
  // 돌 문턱을 기존 충돌 영역 안에서 광장까지 연장한다.
  // 광장 경사에 맞춰 양쪽에서 필요한 단만 지면 위로 드러난다.
  A.box('stone',38.2,1.1,0,2.5,1.05,17,0,0xcac0b2);
  for (let i = 0; i < 2; i++)
    A.box('stone',39.65+i*.42,1.1,0,.44,.86-i*.19,17,0,0xcac0b2);
  for (const z of [-5.2,0,5.2]) {
    A.box('dark',37.83,2.1,z,.24,4.75,3.2,0,0x42342b);
    for (const s of [-1,1]) {
      A.box('glass',37.98,3.05,z+s*.77,.12,2.52,1.28,0,0x637578);
      A.box('metal',38,2.13,z+s*1.6,.24,4.65,.16,0,bronze);
      A.box('metal',38.06,3.2,z+s*.22,.14,.58,.08,0,0xc5985f);
    }
    A.box('metal',38,5.8,z,.26,.15,3.3,0,bronze);
  }
  for (const z of [-8,-2.7,2.7,8])
    A.box('stone',38,1.4,z,1.05,5.4,.92,0,0xf0eae0);
  A.box('metal',39.8,6.8,0,4.2,.24,14.6,0,0x4b504f,0,0,true);
  for (const z of [-6.8,-2.7,2.7,6.8]) A.beam('metal',37.9,8,z,41.74,7,z,.12,bronze);
}

export function buildSeoulStation(A) {
  // 문화역서울284 (구 서울역, 1925 르네상스 적벽돌+화강석, 동향 정면 +X)
  A.box('stone', 24, -6, 0, 34, 7.2, 62, 0, 0xcac3b8);
  A.box('heritage', 24, 1.2, 0, 22, 12.8, 56, 0, 0x8f3a30); // 적벽돌 본관
  // 수평 화강석 띠장(stringcourse) + 상부 처마 코니스 + 코너 쿈(quoins)
  A.box('stone', 24, 1.2, 0, 22.8, 2.2, 56.8, 0, 0xd8d1c4);
  A.box('stone', 24, 7.8, 0, 22.6, 0.75, 56.6, 0, 0xe4ddd0);
  A.box('stone', 24, 13.6, 0, 23.4, 1.1, 57.4, 0, 0xe8e1d4);
  for (const sz of [-27.8, 27.8]) {
    A.box('stone', 34.8, 1.2, sz, 1.4, 13.0, 1.6, 0, 0xe4ddd0);
  }
  // 좌,우 날개 동측 리듬 아치 창호 베이 (유리창 + 화강석 창틀)
  for (const wz of [-21, -15.5, -10.5, 10.5, 15.5, 21]) {
    A.box('glass', 35.1, 3.8, wz, 0.6, 3.4, 2.8, 0, 0x5c7388, 2.8, 3.4);
    A.box('glass', 35.1, 9.0, wz, 0.6, 3.2, 2.6, 0, 0x5c7388, 2.8, 3.2);
    A.box('stone', 35.2, 12.2, wz, 0.8, 0.55, 3.2, 0, 0xe8e1d4);
  }
  buildPortico(A);

  // 중앙 비잔틴 청동 녹청 리브 돔 + 12창 아치 석조 드럼 + 큐폴라 랜턴 + 양측 코너 큐폴라
  A.frustum('stone', 24, 14.4, 0, 8.8, 8.8, 8.6, 8.6, 5.8, 12, 0, 0xe0d8cc);
  A.frustum('stone', 24, 19.8, 0, 9.2, 9.2, 9.0, 9.0, 0.75, 12, 0, 0xebe4d8);
  A.frustum('glass', 24, 15.5, 0, 8.85, 8.85, 8.85, 8.85, 3.2, 12, 0, 0x5c768e, 2.2, 3.0, false, false);
  A.dome('heritage', 24, 20.5, 0, 8.8, 9.5, 8.8, 16, 7, 0x3b8070, { ribs: 16, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  for (const side of [-1, 1]) {
    A.frustum('stone', 26, 14.4, side * 22, 3.8, 3.8, 3.6, 3.6, 2.4, 8, 0, 0xe0d8cc);
    A.dome('heritage', 26, 16.8, side * 22, 3.6, 4.4, 3.6, 12, 5, 0x3b8070, { ribs: 8, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  }

  buildConcourse(A);
  buildLink(A);
}

// 선상역사의 외관과 치수는 추정이다. 원점은 구역사 그대로, 신역사는 서쪽 진입로와
// 동쪽 1번 출구 사이에 둔다. 남북 선로 x=-616, -609가 지나는 곳은 하부를 비운다.
function buildConcourse(A) {
  const silver = 0xd6e1e7, blue = 0x88b8d4, stone = 0xcac4b9, lamp = 0xffda9a;
  const box = (m, x, y, z, w, h, d, color, bw = 0, fh = 0) => A.box(m, x, y, z, w, h, d, 0, color, bw, fh, true);
  // 양측 진입동, 철도 위 횡보와 하부 조명.
  for (const [x, w] of [[-112, 12], [-10, 10]]) {
    box('glass', x, -6, 123, w, 15, 174, blue, 2.2, 4);
    for (let i = 39; i < 210; i += 10) box('stone', x, -6, i, w + .36, 15, 1, stone);
  }
  box('metal', -61, 9, 123, 115, 1.6, 174, 0x8a939a);
  for (let z = 40; z <= 209; z += 12) {
    box('metal', -60, 8.4, z, 94, .6, .75, silver);
    box('glow', -60, 8.26, z, 90, .14, .32, lamp);
  }
  // 북측 연결동과 남측 양 날개. 중앙의 낮은 연결 통로 너머로 철도 지붕이 보인다.
  for (const [x, z, w, d, top] of [[-61, 58, 112, 44, 25], [-92, 185, 50, 50, 26], [-31, 185, 52, 50, 31]]) {
    box('glass', x, 10.6, z, w, top - 10.6, d, blue, 2.6, 4);
    for (let y = 11; y < top - 1; y += 4) box('stone', x, y, z, w + 1, .62, d + .52, stone);
    box('metal', x, top, z, w + 1.6, .72, d + .8, silver);
    box('glow', x, top - .1, z, w + 1.2, .21, d + .6, lamp);
    for (const side of [-1, 1]) {
      for (let i = -d / 2 + 1; i < d / 2; i += 5) box('metal', x + side * (w / 2 + .51), 10.6, z + i, .58, top - 10.6, .28, silver);
      box('stone', x, top + .72, z + side * (d / 2 - .5), w, .86, .42, stone);
      box('glass', x, top + .72, z + side * 10, w - 9, .55, 5, blue, 2, 1);
    }
  }
  box('glass', -61, 10.6, 182, 12, 8, 44, blue, 2.4, 4);
  box('metal', -61, 18.6, 182, 12, .4, 44, silver);

  // 아치형 대합실의 전면과 후면에 격자창을 채우고 곡면을 따라 강철 리브를 건다.
  const roof = z => 22.5 + 13 * Math.cos(z * Math.PI / 80);
  box('glass', -61, 10.6, 120, 114, 11.9, 80, 0x6296bd, 2.5, 4);
  A.curvedShell('accent', -61, 23.9, 120, 120, 80, 1.4, 6, 16, 0, (_u, v) => 13 * Math.cos(v * Math.PI), 0xe2e8f0);
  for (let i = -40; i < 40; i += 5) {
    const a = roof(i), b = roof(i + 5), z = i + 120;
    for (const side of [-1, 1]) {
      const x = -61 + side * 57;
      const p = side > 0 ? z + 5 : z, q = side > 0 ? z : z + 5;
      A.b.glass.pushQuad(x, 22.5, p, x, 22.5, q,
        x, roof(q - 120), q, x, roof(p - 120), p, ...A.rgb(blue), .5, .78);
      box('metal', x, 10, z, .54, a - 10, .28, silver);
      A.beam('metal', x, a, z, x, b, z + 5, .42, silver);
    }
    A.beam('glow', -1, a + .45, z, -1, b + .45, z + 5, .29, lamp);
    for (let x = -117; x < 0; x += 14) A.beam('metal', x, a + 1.4, z, x, b + 1.4, z + 5, .22, silver);
  }
  // 동광장 출입구. 옆의 도로와 1번 출구를 피해 차양만 앞으로 내민다.
  box('metal', -1.3, 7, 120, 8, .64, 54, silver);
  box('glow', 2.7, 6.9, 120, .16, .29, 53, lamp);
  for (const bay of [100, 110, 120, 130, 140]) {
    box('glass', -5.1, -4, bay, .78, 10.9, 8, 0xbce4eb, 2, 4);
    for (const offset of [-4, 0, 4]) box('metal', -4.75, -4, bay + offset, .4, 10.9, .22, silver);
    A.beam('metal', -4.8, 5.1, bay + 4, 2, 7, bay + 4, .17, silver);
  }
}
