// 밤하늘의 별: 실제 별 위치(Yale Bright Star Catalog 5판, public/data/stars-bsc5.json)를 게임 시각과 플레이어 위치의 하늘로 돌리고,
// 그 자리 하늘 밝기에서 맨눈으로 보이는 별만 그린다. 서울 도심은 3등성 남짓, 먼 산골은 6등성까지(전국 어디서나 같은 식).
// 하늘 밝기(추정): 자연 하늘 21.6 mag/arcsec2 + 도시 빛(Walker 법칙 I = 0.01 P d^-2.5, 10 km 안은 10 km로) + 달빛 + 박명.
// 맨눈 한계 등급은 하늘 밝기에서 어림식(Schaefer 1990 꼴)으로. 도시 인구는 2024 주민등록 인구 어림(만 명 단위, 추정)
export const SKY_NAT = 21.6, SKY_CITY_MIN = 16.6, WALKER_DMIN = 10;
// [위도, 경도, 인구(만 명)]: 인구 20만 넘는 시와 광역시(추정, 반올림)
export const CITY_POP = [
  [37.5665, 126.978, 933], [35.1796, 129.0756, 327], [37.4563, 126.7052, 302], [35.8714, 128.6014, 237], [36.3504, 127.3845, 144],
  [35.1595, 126.8526, 141], [35.5384, 129.3114, 110], [37.2636, 127.0286, 119], [37.2411, 127.1776, 108], [37.6584, 126.832, 107],
  [35.228, 128.6811, 101], [37.1995, 126.8312, 95], [37.42, 127.1265, 91], [36.6424, 127.489, 85], [37.5034, 126.766, 78],
  [37.636, 127.2165, 72], [37.3219, 126.8309, 62], [36.8151, 127.1139, 66], [35.8242, 127.148, 64], [36.992, 127.1129, 60],
  [37.3943, 126.9568, 54], [35.2285, 128.8894, 53], [37.38, 126.803, 52], [36.019, 129.3435, 49], [33.4996, 126.5312, 48],
  [37.7599, 126.7802, 50], [37.6152, 126.7156, 49], [37.7381, 127.0338, 46], [36.48, 127.289, 39], [36.1195, 128.3446, 40],
  [37.3422, 127.9202, 36], [35.335, 129.0373, 35], [35.18, 128.1076, 34], [36.7898, 127.0017, 34], [37.8813, 127.7298, 28],
  [37.4786, 126.8646, 28], [34.7604, 127.6622, 27], [34.9506, 127.4872, 27], [35.9483, 126.9577, 27], [35.9676, 126.7366, 26],
  [35.8562, 129.2247, 25], [34.8806, 128.6211, 23], [34.8118, 126.3922, 21], [37.7519, 128.8761, 21], [36.991, 127.9259, 21],
];
const R = Math.PI / 180, l10 = Math.log10;
// 도시 빛(자연 하늘 대비 배율): Walker 법칙 합. 위경도 거리는 평면 어림(경도 x cos 위도)
export function cityGlow(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return 0;
  const cx = 111.32 * Math.cos(lat * R); let s = 0;
  for (const [a, o, p] of CITY_POP) { const d = Math.max(WALKER_DMIN, Math.hypot((lat - a) * 110.57, (lon - o) * cx)); s += .01 * p * 1e4 * d ** -2.5; }
  return Math.min(s, 10 ** ((SKY_NAT - SKY_CITY_MIN) / 2.5) - 1); // 가장 밝은 도심도 16.6 언저리(서울 측정 어림)
}
// 하늘 밝기(mag/arcsec2). moon: nightMoon 결과(up, alt, frac). sunAlt: 해 고도(도), -18도 위면 박명
export function skySqm(lat, lon, moon = null, sunAlt = -30) {
  const mI = moon?.up ? 15 * Math.max(0, moon.frac) ** 1.5 * Math.sqrt(Math.max(0, Math.sin(moon.alt * R))) : 0; // 보름달 높이 뜨면 시골 하늘 약 18.5, 맨눈 4등성 남짓
  const tI = Number.isFinite(sunAlt) && sunAlt > -18 ? 10 ** ((sunAlt + 18) / 3.4) - 1 : 0;
  return SKY_NAT - 2.5 * l10(1 + cityGlow(lat, lon) + mI + tI);
}
// 맨눈 한계 등급
export const nelm = sqm => 7.93 - 5 * l10(10 ** (4.316 - sqm / 5) + 1);
// 지방 항성시(도): at은 ms
export const lstDeg = (at, lon) => ((280.46061837 + 360.98564736629 * (at / 864e5 + 2440587.5 - 2451545) + lon) % 360 + 360) % 360;
// 별 색(표면 온도 K) 어림
const TK = [[3e3, 1, .7, .5], [4e3, 1, .82, .64], [5e3, 1, .9, .8], [6e3, 1, .96, .92], [7.5e3, .94, .95, 1], [1e4, .8, .86, 1], [2e4, .72, .8, 1]];
export function starColor(k) {
  if (k <= TK[0][0]) return TK[0].slice(1); for (let i = 1; i < TK.length; i++) if (k <= TK[i][0]) { const a = TK[i - 1], b = TK[i], f = (k - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * f); }
  return TK[TK.length - 1].slice(1);
}
// 적도 좌표(x: 춘분점, z: 북극) -> 게임 좌표(x 동, y 위, -z 북) 회전 행렬 원소(행 우선 3x3)
export function skyRot(at, lat, lon) {
  const t = lstDeg(at, lon) * R, c = Math.cos(t), s = Math.sin(t), cl = Math.cos(lat * R), sl = Math.sin(lat * R);
  // Xh = X c + Y s, Yh = -X s + Y c (시간각 회전), 동 = Yh, 북 = Z cl - Xh sl, 위 = Z sl + Xh cl
  return [-s, c, 0, c * cl, s * cl, sl, c * sl, s * sl, -cl];
}
export const STAR_R = 14000;
export function createStarSky(THREE, data) {
  const s = data?.s || [], n = s.length >> 2, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const ra = s[i * 4] * R, de = s[i * 4 + 1] * R; pos.set([Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)], i * 3);
    mag[i] = s[i * 4 + 2]; col.set(starColor(s[i * 4 + 3] * 100), i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aV', new THREE.BufferAttribute(mag, 1));
  const uN = { value: 0 }, uK = { value: 0 }, uPx = { value: 1 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { uN, uK, uPx }, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute float aV;uniform float uN,uK,uPx;varying vec3 vC;varying float vA;void main(){float d=uN-aV;vA=clamp((d+.2)/1.2,0.,1.)*uK;vC=color;gl_PointSize=(1.4+clamp(d,0.,5.)*.5)*uPx;gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vC*vA*smoothstep(1.,.25,r),1.);}',
  });
  const points = new THREE.Points(g, mat);
  points.name = 'star-sky'; points.renderOrder = 1000; points.frustumCulled = false; points.visible = false; points.matrixAutoUpdate = false;
  const rot = new THREE.Matrix4();
  let on = false, info = null;
  return {
    points,
    // o: { at(ms), lat, lon, moon(nightMoon), sunAlt, k(구름, 먼지 가림 0~1) } 또는 null(숨김)
    set(o) {
      on = !!(o && Number.isFinite(o.at) && Number.isFinite(o.lat) && Number.isFinite(o.lon)); points.visible = on; if (!on) { info = null; return; }
      const sq = skySqm(o.lat, o.lon, o.moon, o.sunAlt), m = skyRot(o.at, o.lat, o.lon);
      uN.value = nelm(sq); uK.value = Math.max(0, Math.min(1, o.k ?? 1));
      rot.set(m[0] * STAR_R, m[1] * STAR_R, m[2] * STAR_R, 0, m[3] * STAR_R, m[4] * STAR_R, m[5] * STAR_R, 0, m[6] * STAR_R, m[7] * STAR_R, m[8] * STAR_R, 0, 0, 0, 0, 1);
      info = { sqm: +sq.toFixed(2), nelm: +uN.value.toFixed(2), k: +uK.value.toFixed(2), seen: mag.reduce((c, v) => c + (v < uN.value - .2 ? 1 : 0), 0) };
    },
    setK(k) { uK.value = Math.max(0, Math.min(1, k)); if (info) info.k = +uK.value.toFixed(2); },
    get on() { return on; }, get info() { return info; },
    frame(camera, px = 1) {
      if (!on) return; uPx.value = px;
      points.matrix.copy(rot).setPosition(camera.position); points.matrixWorld.copy(points.matrix);
    },
    dispose() { g.dispose(); mat.dispose(); },
  };
}
