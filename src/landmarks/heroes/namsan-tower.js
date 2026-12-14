// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, namsan-tower (src/landmarks/index.js에서 무변경 이전)

export function buildNamsanTower(A) {
  // 정상부 치수와 색은 추정. 유리층 바깥에 층별 차양과 세로 창살을 둔다.
  const tau = 2 * Math.PI;
  const tier = (mat, y, h, r, top, color, x = 0, z = 0, cap = false) =>
    A.frustum(mat, x, y, z, r, r, top, top, h, 8, 0, color, 0, 0, cap, false);
  // 근접 모델을 만들 때만 접지부와 처마 아래 간접광 감소를 정점색으로 근사한다.
  // 다른 건물과 버킷을 공유해도 이 광장의 새 정점만 바꾼다.
  const { stone, heritage } = A.b;
  const stoneStart = stone.pos.length, postStart = heritage.pos.length;
  function shade({ pos, col }, start, light) {
    for (let i = start; i < pos.length; i += 3) {
      const f = light(pos[i], pos[i+1], pos[i+2]);
      col[i] *= f; col[i+1] *= f; col[i+2] *= f;
    }
  }
  tier('stone', -8, 10.6, 30, 27, 0x9b9991, 0, 0, true);
  tier('metal', 2.6, .4, 27.3, 27.3, 0x525b5e, 0, 0, true);
  tier('glass', 3, 11.5, 22, 22, 0x527083);
  for (const y of [6.65, 10.5, 14.15]) {
    tier('metal', y, .35, 22.1, 22.8, 0x445255, 0, 0, y < 14);
    tier('glow', y + .22, .08, 22.72, 22.85, 0xffdda0);
  }
  tier('stone', 14.5, .9, 22.8, 22.8, 0xd7d4c9, 0, 0, true);
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16, r = (i % 2 ? 22 : 22 * Math.cos(Math.PI / 8)) + .04;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    A.beam('metal', x, 3, z, x, 14.5, z, .105, 0xc2c5bd);
  }

  // 팔각정. 타워와 공유하는 기준면 아래로 산비탈을 따라 돌축대를 묻는다.
  const base = (mat, y, h, r, top, col, cap) => tier(mat, y, h, r, top, col, -24, 18, cap);
  base('stone', -9, 10.5, 10.4, 9.35, 0x898680, true);
  base('stone', 1.5, .45, 9.6, 9.6, 0xd9d4c8, true);
  base('stone', 1.95, .4, 9.1, 9.1, 0xafa99a, true);
  base('stone', 2.35, .38, 8.7, 8.7, 0xddd7c9, true);
  const corner = (i, r, y) => [-24 + r * Math.cos(i * tau / 16), y, 18 + r * Math.sin(i * tau / 16)];
  for (let i = 1; i < 16; i += 2) {
    const [x, , z] = corner(i, 6.8, 0);
    A.frustum('heritage', x, 2.73, z, .43, .43, .34, .34, 4.3, 6, 0, 0x9b3628, 0, 0, false, false);
  }
  shade(stone, stoneStart, (x, y, z) => {
    if (y < 0) return .43; // 두 축대의 묻힌 끝에서 윗단으로 갈수록 밝아진다.
    if (x === -24 && z === 18) return .56; // 팔각정 바닥 중앙
    return 1;
  });
  shade(heritage, postStart, (x, y) => y > 6 ? .48 : 1);
  A.frustum('heritage', -24, 6.75, 18, 7.3, 7.3, 7.7, 7.7, .35, 8, 0, 0x84291f, 0, 0, false, true);
  base('heritage', 7.1, .42, 7.7, 9.7, 0x276050);
  // 모서리 쪽으로 들린 처마와 가운데가 완만한 기와 곡면.
  const roof = [[9.7,7.52,0],[9.7,7.73,.28],[7.4,8.05,.26],[4,9.3,.15],[.36,11.86,0]];
  const tile = (i, j) => {
    const [r,y,lift] = roof[j];
    return corner(i, r * (i % 2 ? 1 : .924), y + (i % 2 ? lift : 0));
  };
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
    A.b.heritage.pushQuad(...tile(i+1,j), ...tile(i,j), ...tile(i,j+1), ...tile(i+1,j+1),
      ...A.rgb(j ? 0x38454c : 0xc39d63, i % 2 ? .87 : 1), 1, .5);
  }
  for (let i = 1; i < 16; i += 2) for (let j = 1; j < 4; j++)
    A.beam('heritage', ...tile(i,j), ...tile(i,j+1), .115, 0x56616a);
  base('heritage', 11.8, .95, .49, .13, 0x313b3e, true);

  // 전체 높이 236.7m. 각 층 높이, 반경, 송신 설비 배열과 조명 색은 외관 추정.
  const white = 0xeae9e5, steel = 0x98a6b2, red = 0xbc3236, ice = 0x58bcff;
  const ring = (mat, y, h, r, top, color, cap = false, n = 32) =>
    A.frustum(mat, 0, y, 0, r, r, top, top, h, n, 0, color, r * Math.sin(Math.PI / n), h, cap, cap);
  const band = (y, h, r, color = white, n) => ring('metal', y, h, r, r, color, true, n);
  const light = (y, h, r, color = ice, n) => ring('glow', y, h, r, r, color, false, n);
  const at = (a, y, r) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const bar = (p, q, size, color) => A.beam('metal', ...p, ...q, size, color);

  // 테라스(상단 15.4m)에 닿는 샤프트와 하부 보강 리브
  ring('stone', 15, 119, 6.8, 5.3, white);
  band(15.4, 2.4, 7.5, white, 24);
  ring('metal', 134, 6, 5.3, 15.5, 0xc6d0d9);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    bar(at(a, 134, 5.4), at(a, 140, 15.6), 0.3, steel);
    if (i % 2 === 0) {
      bar(at(a, 16, 6.8), at(a, 134, 5.3), 0.29, white);
      A.beam('glow', ...at(a, 18, 7.05), ...at(a, 134, 5.56), 0.16, ice);
    }
  }

  // NamsanTower (Cropped).jpeg 사진의 샤프트 중계 설비와 두 단으로 물러선 전망부.
  // 원형 작업대 사이의 지지대, 안테나 개수와 방향은 근사치.
  for (const y of [39, 51]) {
    band(y, 0.55, 10.6, steel, 24);
    ring('metal', y - 1.1, 1.1, 6.4, 10.3, 0x697685, false, 24);
  }
  band(45, 0.32, 7.34, steel, 16);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    bar(at(a, 39.5, 7.2), at(a, 51, 7.2), 0.12, steel);
    bar(at(a, 37, 6.4), at(a, 39, 10.3), 0.13, steel);
    bar(at(a, 49, 6.25), at(a, 51, 10.3), 0.13, steel);
  }
  for (const [a, y, size] of [[0, 43, 1], [Math.PI / 2, 47, 1.55], [Math.PI * 0.625, 43, 1.2]]) {
    const hub = at(a, y, 7.8);
    bar(at(a, y, 7.2), hub, 0.23, steel);
    const rim = t => {
      const [x, , z] = at(a, y, 8.2);
      const w = size * Math.sin(t);
      return [x - w * Math.sin(a), y + size * Math.cos(t), z + w * Math.cos(a)];
    };
    for (let i = 0; i < 12; i++) {
      const p = rim(i * Math.PI / 6), q = rim((i + 1) * Math.PI / 6);
      A.b.metal.pushTri(...hub, ...p, ...q, ...A.rgb(white));
      A.b.metal.pushTri(...hub, ...q, ...p, ...A.rgb(steel));
    }
  }

  // 전망층은 유리 한 면당 두 창. 캔틸레버 하단과 돌출 처마에 간접광.
  band(140, 2, 16);
  light(140.3, 0.44, 16.1);
  for (const [y, r, top, color] of [
    [142, 15.6, 16, 0x7897ab], [147, 16, 16.4, 0x7193ab],
    [152, 16.4, 16.4, 0x5985a0], [157, 13, 13.2, 0x5985a0],
    [164, 13.2, 13.8, 0x85a1b8]
  ]) {
    ring('glass', y, 4, r, top, color);
    band(y + 4, 1, top + 0.4);
    light(y + 4.05, 0.26, top + 0.46, y < 152 ? ice : 0xffce87);
    for (let i = 0; i < 32; i++) {
      const a = (i + 0.5) * Math.PI / 16;
      // 유리 안쪽의 두 면을 생략하고 외측 쐐기만 남긴 창틀.
      const p = at(a, y, r + 0.12), q = at(a, y + 4, top + 0.12);
      for (const side of [-1, 1]) {
        const b = a + side * 0.009;
        const u = at(b, y, r - 0.02), v = at(b, y + 4, top - 0.02);
        if (side < 0) A.b.metal.pushQuad(...p, ...u, ...v, ...q, ...A.rgb(white), 0.03, 0.67);
        else A.b.metal.pushQuad(...u, ...p, ...q, ...v, ...A.rgb(white), 0.03, 0.67);
      }
    }
  }
  ring('stone', 162, 2, 13.4, 13.2, white);
  ring('metal', 169, 2, 13.8, 9, steel);
  ring('metal', 171, 1, 9, 9, white, true, 16);

  // 가는 철탑 트러스는 삼각 단면으로 만들어 네 면 중 하나의 비용을 절약한다.
  const strut = (p, q, r, color) => {
    const x=q[0]-p[0], y=q[1]-p[1], z=q[2]-p[2], h=Math.hypot(x,z), len=Math.hypot(h,y);
    const ux=-z/h, uz=x/h;
    const edge = (v, i) => {
      const a=i*tau/3, c=r*Math.cos(a), t=r*Math.sin(a)/len;
      return [v[0]+c*ux+t*y*uz, v[1]-t*h, v[2]+c*uz-t*y*ux];
    };
    for (let i=0;i<3;i++) A.b.metal.pushQuad(...edge(p,i),...edge(p,i+1),...edge(q,i+1),...edge(q,i),
      ...A.rgb(color,.95), r, len/4);
  };
  // 사각 철탑과 가로보. 중간 작업대마다 송신 패널을 외곽에 부착.
  for (let i = 0; i < 12; i++) {
    const y = 172 + i * 4, r = 4.2 - i * 0.25;
    const color = i % 4 < 2 ? white : red;
    for (let j = 0; j < 4; j++) {
      const a = (j + 0.5) * Math.PI / 2, b = a + Math.PI / 2;
      const p = at(a, y, r), q = at(b, y, r);
      const u = at(a, y + 4, r - 0.25), v = at(b, y + 4, r - 0.25);
      strut(p, u, 0.24, color);
      strut(u, v, 0.14, color);
      strut(p, v, 0.12, color);
      strut(q, u, 0.12, color);
    }
    if (i % 4 === 1) {
      band(y, 0.7, r + 1.65, steel, 12);
      light(y + 0.2, 0.35, r + 1.72, ice, 12);
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4;
        A.box('metal', ...at(a, y + 0.7, r + 0.94), 0.48, 3.3, 1.05, -a, white);
      }
    }
  }
  ring('glow', 172, 48, 0.65, 0.3, ice, false, 8);
  for (let i = 0; i < 4; i++) {
    band(220 + 4 * i, 4, 1.3 - 0.29 * i, i % 2 ? red : white, 8);
  }
  ring('glow', 236, 0.7, 0.54, 0.32, 0xff3027, true, 8);
}
