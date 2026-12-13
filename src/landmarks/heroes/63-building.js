import { localFrame } from '../index.js';

// 63빌딩. 강 건너 정면과 여의도 쪽 측면의 공개 사진(63 Building 2019,
// Commons: 63 Building.jpg)을 참고했다. 정면 폭, 측면의 벌어짐과 창 간격은 추정.
// 지붕 249.6 m와 안테나 끝 274 m를 구분한다. 지상 60층, 지하 3층.
export function build63Building(A) {
  const ry = -.38, { box, V, P } = localFrame(A, ry);
  const gold = 0xffaf47, bronze = 0x71452b, joint = 0x302b30, rim = 0xd89951;
  const metal = (...args) => box('metal', ...args);
  const depth = t => 11 + 5 * (1 - t) ** 3;
  box('stone', 0, -6, 0, 54, 6.35, 33, 0xb7ab98);
  box('glass', 0, .35, 0, 51.6, 7.65, 30.8, 0xb6804c, 1.45, 3.825);
  for (const s of [-1, 1]) {
    for (let i = -8; i <= 8; i++) metal(i * 3, .35, s * 15.53, .19, 7.65, .26, bronze);
    metal(0, 4.1, s * 15.55, 51.6, .24, .32, rim);
  }
  metal(0, 7.65, 0, 52.2, .35, 32.2, bronze);

  // 양쪽 장변은 36칸을 유지한다. 8층마다 유리 아틀라스의 경계를 맞춰
  // 줄눈과 밤의 창문이 층 사이에서 잘리지 않게 한다.
  const k = Math.SQRT2, floors = 8, h = floors * 4, segments = 56 / floors;
  for (let i = 0; i < segments; i++) {
    const y = 8 + i * h, a = depth(i / segments), b = depth((i + 1) / segments);
    A.frustum('glass', 0, y, 0, 26 * k, a * k, 26 * k, b * k, h, 4, ry, gold, 52 / 36, 4, false);
    for (const s of [-1, 1]) {
      const point = (x, t) => V(x * s, y + t * h, s * (a + (b - a) * t + .045));
      for (let j = 0; j <= 36; j++) {
        const x = j * 52 / 36 - 26, w = j % 9 ? .028 : .075;
        A.b.metal.pushQuad(...point(x - w, 0), ...point(x + w, 0), ...point(x + w, 1), ...point(x - w, 1), ...A.rgb(bronze));
      }
    }
  }
  // 측면 코어의 짙은 세로 홈과 두 쌍의 설비층 띠.
  for (const s of [-1, 1]) {
    metal(s * 26, 8, 0, .3, 240, 4.2, joint);
    metal(s * 26.2, 8, 0, .6, 240, 2.8, bronze);
    for (const z of [-1, 1]) metal(s * 26.55, 8, z, .14, 240, .14, rim);
    for (const i of [17, 18, 35, 36]) metal(s * 26, i * 4, 0, .26, 2, 2 * depth((i - 2) / 56) - .2, joint);
  }
  // 상부 단면, 전망층의 긴 창띠와 지붕 난간. 임의의 옥상 발광 띠는 두지 않는다.
  box('glass', 0, 232, 0, 52, 17.2, 22, 0xffbe61, 52 / 36, 4.3);
  metal(0, 236, 0, 52.12, 2.25, 22.18, 0x304053);
  for (const s of [-1, 1]) {
    metal(0, 241, s * 11.1, 41, 2, .22, joint);
    for (let i = -7; i <= 7; i++) metal(i * 2.65, 241, s * 11.23, .09, 2, .08, bronze);
    for (let i = -2; i <= 2; i++) metal(i * 8, 249.6, s * 6, 4, 1.1, 2, 0x808087);
  }
  metal(0, 249.2, 0, 52.2, .4, 22.2, rim);
  const [x, z] = P(21, 0);
  for (let i = 0; i < 8; i++) {
    const r = 1.3 - i * .15, y = 249.6 + 3 * i;
    A.frustum('metal', x, y, z, r, r, r - .15, r - .15, 3, 6, ry, i % 2 ? 0xe9e6df : 0xa33b2b);
    if (i < 6 && i % 2) metal(21, y, 0, 3 * r, .35, 3 * r, joint);
  }
  box('glow', 21, 273.6, 0, .4, .4, .4, 0xff442d);
}
