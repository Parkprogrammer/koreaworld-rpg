// Yeongcheon Market (영천시장, 서대문구 영천동), numbers only: the line of the lane, what hangs over it, prices and hours. No THREE, so tests can read it.
//   Seen by eye in: Seoul Sarang of September 2023 (mediahub.seoul.go.kr/archives/2009077), the article of 2014 (archives/185240), Kakao road view of
//   June 2026 at both mouths and of July 2026 on the west side. No picture is kept. From those: both gates, the kinds of hanging signs with their
//   colours, the two floors, the cream wall and the blue sheet roofs. Which sign hangs where, sizes and the red stretch of floor: estimates (추정).
//   Signs carry plain trade words, never a shop's own name.
const { hypot, atan2, max, min, floor, sin } = Math;
/** middle of the lane, north to south */
export const LINE = [[-1540, -520.5], [-1520.2, -500.8], [-1500.4, -480.2], [-1480.2, -460.3], [-1458.3, -439.3], [-1440.6, -421.9], [-1420.8, -402.8], [-1401.7, -384.2], [-1381.1, -368], [-1362.6, -353.3]];
const LEG = LINE.slice(1).map((b, i) => { const a = LINE[i], l = hypot(b[0] - a[0], b[1] - a[1]); return { a, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; });
export const LONG = LEG.reduce((s, q) => s + q.l, 0);
/** the point s metres from the north end and `off` metres towards the west side (off < 0: east side). yaw: facing the lane from there */
export function at(s, off = 0) {
  let i = 0, d = s; while (i < LEG.length - 1 && d > LEG[i].l) d -= LEG[i++].l;
  const { a, u } = LEG[i], n = [-u[1], u[0]], k = off < 0 ? 1 : -1;
  return { x: a[0] + u[0] * d + n[0] * off, z: a[1] + u[1] * d + n[1] * off, yaw: atan2(n[0] * k, n[1] * k), u, n };
}
/** the nearest place on the line: { s, off } */
export function where(x, z) {
  let best = null, s = 0;
  for (const { a, l, u } of LEG) { const px = x - a[0], pz = z - a[1], t = max(0, min(l, px * u[0] + pz * u[1])), d = hypot(px - u[0] * t, pz - u[1] * t); if (!best || d < best.d) best = { d, s: s + t, off: -px * u[1] + pz * u[0] }; s += l; }
  return best;
}
export const chance = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

/** floor: grey and worn inside, red-brown paint towards the big road and at the north mouth */
export const FLOOR = { half: 2.95, apron: 8, red: [[0, 9], [177, LONG + 9]] };          // apron: how far it runs out to the pavement of the big road
/** outer walls and sheet roofs where the map has no building: [from, to, side, distance] */
export const WALLS = [[1.5, 46, 1, 5.75], [214, 238, 1, 5.75]];
export const SHEETS = [[57, 88.5, 1, 4.95, 7.9], [76, 103, -1, 4.95, 7.7]];
/** stretches that belong to the doughnut shop and the snack counter: [from, to, side] */
export const FRONT = 3.2;          // metres from the middle of the lane to their counters
export const SHOPS = { twist: [168.8, 176.4, 1], snack: [128, 134, -1] };

/** ground the market needs for itself: the lane, my two shops with the queue in front, the fruit at both mouths */
export function taken(x, z, h = 0) {
  const { d, s, off } = where(x, z); if (h > 4.9 || d > 8 || s <= 0 && d > 3 || s >= LONG && d > 5) return false;
  return Math.abs(off) < FLOOR.half || Object.values(SHOPS).some(([a, b, q]) => q * off > 0 && s > a - .4 && s < b + .4) || s < 2 || s > LONG - 1;
}

// faces of public/data/sign-fonts, in the order of sign-brands.json
export const FACE = { heavy: 1, round: 2, brush: 3, serif: 4, square: 5, pen: 6, black: 8, gothic: 9, light: 10, myeongjo: 11, fat: 12, writing: 13, retro: 15 };
const W = '#f1efe8', Y = '#f2cf1f', R = '#c3201f', B = '#1c3f94', K = '#1d1c1b', G = '#1f6b3a', LG = '#eef2cd', N = '#1d2f63';
// t: disc, box, tall (letters below each other). w, h in metres. words: [text, face, ink, height as a share of h, middle as a share of h from below]
export const SIGNS = [
  { t: 'disc', w: .86, bg: LG, rim: G, words: [['반찬', 'brush', G, .36, .56], ['매일 아침', 'gothic', G, .12, .27]] },
  { t: 'box', w: 1.2, h: .74, bg: W, rim: R, words: [['한우', 'black', R, .4, .5, .2], ['닭', 'black', K, .4, .5, .5], ['오리', 'black', R, .4, .5, .8]] },
  { t: 'disc', w: .92, bg: Y, rim: R, words: [['생선', 'heavy', N, .4, .5]] },
  { t: 'tall', w: .5, h: 1.75, bg: Y, words: [['건강원', 'black', B]] },
  { t: 'disc', w: .8, bg: R, rim: W, words: [['전집', 'fat', W, .42, .5]] },
  { t: 'box', w: 1.02, h: .86, bg: W, rim: W, words: [['물냉면', 'square', B, .3, .69], ['비빔냉면', 'gothic', R, .3, .3]] },
  { t: 'disc', w: .84, bg: '#2a2725', rim: '#6d655a', words: [['게장', 'writing', '#efe6cf', .44, .5]] },
  { t: 'box', w: .72, h: .7, bg: Y, words: [['떡집', 'round', R, .5, .5]] },
  { t: 'disc', w: .88, bg: W, rim: '#e07b16', words: [['참기름', 'myeongjo', '#7a2a14', .28, .56], ['방앗간', 'gothic', K, .15, .28]] },
  { t: 'tall', w: .46, h: 1.6, bg: W, words: [['족발', 'black', R]] },
  { t: 'disc', w: .82, bg: B, rim: W, words: [['수산', 'square', W, .4, .54], ['도매 소매', 'gothic', '#f3dc5a', .12, .24]] },
  { t: 'box', w: 1.1, h: .66, bg: '#17315f', words: [['건어물', 'gothic', W, .46, .5]] },
  { t: 'disc', w: .8, bg: W, rim: R, words: [['만두', 'retro', R, .4, .5]] },
  { t: 'box', w: .78, h: .78, bg: LG, words: [['야채', 'pen', G, .36, .68], ['과일', 'pen', R, .36, .3]] },
  { t: 'disc', w: .9, bg: Y, rim: G, words: [['두부', 'round', G, .38, .56], ['손두부', 'gothic', K, .13, .27]] },
  { t: 'tall', w: .52, h: 1.85, bg: N, words: [['정육점', 'black', W]] },
  { t: 'disc', w: .8, bg: '#e9e4d6', rim: '#8a5a2c', words: [['순대국', 'heavy', '#4a2413', .28, .52]] },
  { t: 'box', w: 1.16, h: .6, bg: R, words: [['떡볶이', 'fat', W, .54, .5]] },
  { t: 'disc', w: .76, bg: W, rim: B, words: [['그릇', 'gothic', B, .38, .5]] },
  { t: 'box', w: .92, h: .8, bg: W, rim: G, words: [['건강기능식품', 'gothic', G, .18, .73], ['홍삼 꿀', 'gothic', R, .3, .36]] },
  { t: 'disc', w: .84, bg: '#f4d9da', rim: '#b3365a', words: [['김치', 'brush', '#8e1f3d', .42, .5]] },
  { t: 'tall', w: .46, h: 1.5, bg: '#efe9d6', words: [['칼국수', 'heavy', '#5a2a16']] },
  { t: 'disc', w: .88, bg: '#1f6b3a', rim: Y, words: [['청과', 'gothic', W, .38, .55], ['당일 직송', 'gothic', Y, .12, .25]] },
  { t: 'box', w: .74, h: .74, bg: W, rim: K, words: [['신발', 'light', K, .44, .5]] },
  { t: 'disc', w: .82, bg: W, rim: '#c9a227', words: [['잡곡', 'gothic', '#5b3a12', .38, .5]] },
  { t: 'box', w: 1.04, h: .62, bg: Y, words: [['통닭', 'heavy', R, .5, .5, .3], ['튀김', 'gothic', K, .5, .5, .74]] },
  { t: 'disc', w: .8, bg: '#e8632a', rim: W, words: [['어묵', 'gothic', W, .4, .5]] },
  { t: 'tall', w: .5, h: 1.7, bg: '#b9271f', words: [['옛날과자', 'gothic', '#fff1c8']] },
  { t: 'disc', w: .84, bg: '#ece7da', rim: '#33302d', words: [['젓갈', 'gothic', '#33302d', .4, .5]] },
  { t: 'box', w: .8, h: .72, bg: '#36332f', words: [['국수', 'myeongjo', '#efe6d2', .48, .5]] },
  { t: 'disc', w: .8, bg: W, rim: '#7a4aa0', words: [['이불', 'light', '#5a2f86', .4, .5]] },
  { t: 'box', w: .86, h: .66, bg: '#dfe9f5', rim: B, words: [['호떡', 'round', '#8a3b12', .46, .5]] },
];
/** what hangs over the lane: { i (number in SIGNS), s, side, off, y (middle) } */
export function hanging() {
  const out = [];
  for (const side of [1, -1]) {
    let k = side > 0 ? 0 : 17;
    for (let s = 5.5 + (side < 0 ? 1.9 : 0); s < LONG - 7;) {
      const i = k % SIGNS.length, S = SIGNS[i], r = chance(k, side), h = S.h || S.w, n = out.length;
      out.push({ i, s, side, off: 2.86 - S.w / 2 - r * .62, y: (S.t === 'tall' ? 3.15 : 2.7 + h / 2 + chance(k, 7) * .5), h, w: S.w });
      // now and then two on one arm, one above the other, as in the photographs
      if (S.t === 'disc' && r > .5) { const j = (k * 7 + 5) % SIGNS.length, Q = SIGNS[j]; if (Q.t !== 'tall') out.push({ i: j, s: s + .16, side, off: 2.86 - Q.w / 2, y: out.at(-1).y + h / 2 + (Q.h || Q.w) / 2 + .1, h: Q.h || Q.w, w: Q.w }); }
      if (Object.values(SHOPS).some(([a, b, q]) => q === side && s > a - .6 && s < b + .4)) out.length = n;          // my two shops keep their own boards clear
      k += 1; s += 1.5 + chance(k, 3) * 1.4;
    }
  }
  return out;
}
/** where side lanes meet the market and where no shop stands behind: [from, to, side] */
export const OPEN = [[0, 47, 1], [88, 93, 1], [139, 147, 1], [180, 183, 1], [196, 204, 1], [213, 239, 1], [49, 54, -1], [103.5, 107, -1], [121.5, 125, -1]];
/** the open shops on both sides, for shopRow (kit/row.js). Their tables come to 1.85 m from the middle: the photographs show about 3.5 m left to walk. */
export const ROW = {
  id: 'yeongcheon', line: LINE, half: 3.05, depth: 1.35, out: 1.2, wide: [2.5, 3.9], from: 2.5, to: LONG - 2.5, eave: 4.9, awning: .3,
  gaps: Object.fromEntries([1, -1].map(q => [q, [...OPEN.filter(g => g[2] === q), ...Object.values(SHOPS).filter(g => g[2] === q).map(([a, b]) => [a - .15, b + .15])]])),
  trades: { veg: 3, fruit: 3, dried: 2, fish: 2 }, sheets: ['raw', 'shop', 'dried', 'seafood'],
  fascia: { y: 2.5, h: .62, col: '#3a3933', deep: .3, kind: 'flex', looks: [{ kind: 'flex', bg: ['#efece2', '#f1cf2a', '#e9efe0'], ink: ['#1c3f94', '#a81f1b', '#1f5a33', '#26241f'], face: [9, 1, 8], full: 1 }, { kind: 'flex', bg: ['#1d3f7c', '#9e1f1c', '#1f5f38', '#2d2a26'], ink: '#f6f1e2', face: [9, 5, 2], full: 1 }, { kind: 'flex', bg: ['#f3efe4', '#e8ead2'], ink: ['#7a1f16', '#24457f'], face: [3, 6, 13], full: 1 }] },
  upper: { cell: 'louvre', cols: ['#6d6c61', '#77705c', '#5f665f'] },
};
/** cloth across the lane: [s, ground, ink, words] */
export const CLOTHS = [[24, '#e9e6ee', '#5b4a92', '장보기는 우리 동네 시장에서'], [70, '#c9391f', '#fff7ea', '어서 오세요 영천시장입니다'], [112, '#ece9e0', '#23407a', '신선한 먹거리 넉넉한 인심'], [158, '#1f5a96', '#ffffff', '장바구니를 가져오세요'], [205, '#c9391f', '#fff7ea', '어서 오세요 영천시장입니다']];

// ---- hours and prices. Doughnuts: 2023 prices of the magazine, weekdays 7:00 to 15:30 (koreatodo.com). The market itself 8 to 21 h.
export const marketOpen = h => h >= 8 && h < 21;
/** day: 0 Sunday */
export const twistOpen = (h, day) => day !== 0 && h >= 7 && h < 15.5;
export const SELL = { twist: { name: '꽈배기', n: 3, won: 1000 }, rice: { name: '찹쌀도넛', n: 5, won: 1000 }, bean: { name: '팥도넛', n: 2, won: 1000 } };
export const SNACK = { won: 4000, bites: 6 };          // a plate of rice cakes, estimate
/** the baker turns a rope of dough exactly seven times (article of 2014) */
export const TURNS = 7;
export const grade = n => { const d = Math.abs(n - TURNS); return d < .3 ? 'best' : d < 1 ? 'good' : n < TURNS ? 'loose' : 'tight'; };
