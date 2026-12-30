// Yeongdeungpo Traditional Market (영등포전통시장): where its roofs, shop bays, gates and merchants stand. No THREE here, so tests can read it.
//   Seen by eye, nothing stored (2026-12-30): pictures of the city of Seoul from inside (mediahub.seoul.go.kr/archives/2007007, February 2023),
//   Kyunghyang weekly of March 2020 (weekly.khan.co.kr/article/202003131511441), Kakao road view of the gates (July 2026), Kakao satellite picture.
//   From them: white film roof on round white ribs, louvre walls with pictures, a grey steel fascia with dark boards and white letters, cube signs, round
//   white posts, warm bulbs, asphalt in the main street, red blocks at the east gate, fish and dried goods on the main street, work clothes at the east gate,
//   the sundae alley with steel counters and cauldrons, five kinds of gate.
//   Estimates (추정): every size, which bay sells what, hours, prices, where a merchant stands. Boards say what is sold, never a real shop's name.
const { hypot, atan2, min, max, abs, floor, sin } = Math;
/** half: middle to the posts, eave and rise of the roof. The lines follow props-ext/market-lanes.js; g: height of the grey fascia (lower and upper edge) */
export const ROOFS = {
  main: { half: 5, eave: 7.2, rise: 2.5, g: [2.95, 3.75], line: [[-6146.3, 5061], [-6153, 5100], [-6160, 5140], [-6165.6, 5170], [-6172.7, 5197.7], [-6176.6, 5214.5]] },
  x: { half: 4, eave: 7.2, rise: 2.0, g: [2.95, 3.75], line: [[-6242.6, 5156.9], [-6207.5, 5166.4], [-6172.7, 5175.6]] },
  xe: { half: 4, eave: 7.2, rise: 2.0, g: [2.95, 3.75], line: [[-6162.2, 5178.4], [-6134, 5186.1]] },
  d: { half: 2.8, eave: 5.6, rise: 1.35, g: [2.7, 3.3], line: [[-6219.6, 5111.8], [-6208.9, 5160.2]] },
};
export const PITCH = 4.6;
// Free width beside the middle line up to the houses, [metres along the line, width], read off the tiles of the game (tests/market-yeongdeungpo.mjs checks it).
//   L: left of the walking direction north to south or west to east seen on the map (+n), R: the other side. 0: a side street or an open yard, no shop.
const FREE = {
  main: { L: [[0, 0], [2.6, 6.3], [14, 9.5], [20.5, 0], [27.2, 7.2], [36, 0], [51.5, 9.2], [60.5, 0], [62, 9.4], [66.8, 0], [74, 10.2], [82.8, 0], [84.4, 10.5], [91, 0], [103.4, 10.5], [112, 0], [128, 9], [131, 9], [137, 8], [150, 0]], R: [[0, 5], [21.5, 0], [23.6, 4.5], [32.6, 0], [37.2, 4.2], [43, 0], [44.3, 4.1], [51, 0], [53.6, 4], [66, 0], [67.2, 3.7], [82, 0], [84, 3.7], [92, 4], [110.5, 0], [125, 6.6], [152.6, 0]] },
  x: { L: [[0, 0], [9.2, 3.9], [18, 0], [19, 4.1], [25, 5.3], [29.8, 0], [31, 4.3], [37, 0], [46, 4], [48.4, 3.9], [57.8, 4.9], [65, 0]], R: [[0, 0], [6.4, 3.9], [19, 4.6], [28.8, 0], [37.4, 5.1], [47.5, 0], [52.3, 4.8], [60.6, 0]] },
  xe: { L: [[0, 0], [4, 5.3], [12, 4.7], [22, 4.1], [29, 0]], R: [[0, 0], [5, 4.4], [24, 4.8], [27, 0]] },
  d: { L: [[0, 3.6], [2.8, 0], [6.4, 3.8], [17, 0], [22, 3.5], [33.8, 0], [35, 3.5], [46.8, 0]], R: [[0, 2.6], [8, 0], [12.1, 2.85], [49, 0]] },
};
export const hash = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

/** a line: at(s) gives [x, z, ux, uz] */
export function route(line) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return { length: at.at(-1), at(s) { let i = 1; while (i < line.length - 1 && at[i] < s) i++; const [ax, az] = line[i - 1], [bx, bz] = line[i], l = at[i] - at[i - 1], k = (s - at[i - 1]) / l; return [ax + (bx - ax) * k, az + (bz - az) * k, (bx - ax) / l, (bz - az) / l]; } };
}
export const LINES = Object.fromEntries(Object.entries(ROOFS).map(([k, r]) => [k, route(r.line)]));
/** the point `off` metres to the side (+1 L, -1 R) of the line at s */
export function beside(k, s, side, off) { const [x, z, ux, uz] = LINES[k].at(s); return [x - uz * side * off, z + ux * side * off]; }
export const free = (k, side, s) => { let w = 0; for (const [at, v] of FREE[k][side > 0 ? 'L' : 'R']) if (s >= at) w = v; return w; };

// what the shops of each stretch sell, in the order they come. Photo: fish on both sides of the main street, dried goods and kitchen ware by the crossing,
//   clothes at the east gate, sundae and rice cakes in the narrow alley. The rest is an estimate.
const TRADES = {
  main: ['fish', 'fish', 'dried', 'fish', 'greens', 'fish', 'fruit', 'greens', 'fish', 'dried', 'kitchen', 'fish', 'fruit', 'cloth', 'fish', 'dried', 'bedding', 'greens', 'fish', 'dried'],
  x: ['cloth', 'kitchen', 'dried', 'bedding', 'rice', 'cloth', 'dried', 'kitchen', 'greens', 'cloth'], xe: ['cloth', 'cloth', 'bedding', 'cloth', 'cloth'], d: ['sundae', 'sundae', 'rice', 'sundae', 'sundae', 'jokbal', 'sundae'],
};
/** words on the boards, [board, cube] */
export const WORDS = {
  fish: [['생선', '생선'], ['수산물 도소매', '수산'], ['활어 회', '활어'], ['조개 해물', '해물'], ['선어 도매', '선어']], dried: [['고추 마늘', '고추'], ['버섯 대추', '버섯'], ['농산물 도매', '농산물']],
  greens: [['채소', '채소'], ['농산물 직판', '농산물']], fruit: [['과일', '과일']], kitchen: [['주방용품', '주방'], ['주방 도매', '주방']], cloth: [['작업복', '작업복'], ['안전화 작업복', '안전화'], ['의류', '의류'], ['등산복 우비', '우비'], ['내의 양말', '양말']],
  bedding: [['이불 침구', '이불'], ['커튼 이불', '이불']], rice: [['떡집', '떡'], ['방앗간 떡', '떡']], sundae: [['순대국밥', '순대국'], ['순대 머리고기', '순대'], ['원조 순대국', '순대국'], ['찹쌀순대', '순대']], jokbal: [['족발 머리고기', '족발']],
};
/** what lies in the boxes: names on the picture sheets of all markets (kit/sheets.js) */
export const SHEETS = ['raw', 'seafood'];
export const GOODS = { fish: ['mackerel', 'croaker', 'hairtail', 'squid', 'mackerel', 'bream', 'shrimp', 'clam', 'salmon', 'bluecrab', 'oyster', 'octopus', 'conch', 'squirt', 'razor'], greens: ['scallion', 'spinach', 'lettuce', 'cabbage', 'radish', 'cucumber', 'greenchilli', 'carrot', 'onion', 'potato', 'garlic', 'mushroom', 'sweetpotato'], fruit: ['apple', 'tangerine', 'pear', 'persimmon', 'strawberry', 'tangerine', 'apple'], dried: ['redchilli', 'garlic', 'jujube', 'mushroom', 'redchilli', 'onion', 'sweetpotato', 'jujube'] };
export const MERCHANT = { fish: 'fish', dried: 'dried', greens: 'greens', fruit: 'fruit', kitchen: 'goods', cloth: 'cloth', bedding: 'cloth', rice: 'food', sundae: 'food', jokbal: 'food' };
/** the eating house of the sundae alley: a yard between two houses, open to the alley */
export const HOUSE = { k: 'd', side: 1, s0: 17.25, s1: 20.85, deep: 5.2 };

/** Every shop bay: { id, k, side, s0, s1, f0, f1 (front from the middle line), deep (metres behind the front), x, z, yaw (towards the street), w, trade, words, seed } */
export function bays() {
  const out = [];
  for (const k in ROOFS) for (const side of [1, -1]) {
    const len = LINES[k].length, half = ROOFS[k].half, steps = []; let s = 0, n = 0;
    // stretches with a house behind them, cut into bays of about PITCH metres
    while (s < len) { while (s < len && !free(k, side, s)) s += .2; const a = s; while (s < len && free(k, side, s)) s += .2; if (min(s, len) - a > 2.2) steps.push([a, min(s, len)]); }
    for (const [a, b] of steps) {
      const m = max(1, Math.round((b - a) / PITCH));
      for (let i = 0; i < m; i++, n++) {
        const s0 = a + (b - a) * i / m, s1 = a + (b - a) * (i + 1) / m, room = min(free(k, side, s0 + .05), free(k, side, s1 - .25), free(k, side, (s0 + s1) / 2)), f = min(half, room - .42), [ax, az] = beside(k, s0, side, f), [bx, bz] = beside(k, s1 - .001, side, f);
        const [, , ux, uz] = LINES[k].at((s0 + s1) / 2), list = TRADES[k], trade = list[(n * 3 + (side > 0 ? 0 : 4)) % list.length], seed = hash(n * 3 + side + s0), words = WORDS[trade];
        out.push({ id: k + (side > 0 ? 'L' : 'R') + n, k, side, s0, s1, f, deep: min(3.2, max(0, room - f - .3)), x: (ax + bx) / 2, z: (az + bz) / 2, yaw: atan2(uz * side, -ux * side), w: hypot(bx - ax, bz - az), trade, words: words[floor(hash(n * 5 + side * 2 + 9) * words.length)], seed });
      }
    }
  }
  return out;
}
/** the counter of a bay in its own metres (x to the right seen from the street, z towards the street): [x, z, half length, half depth] */
export function counter(b) { const deep = b.deep > 1, alley = b.k === 'd', d = alley ? .36 : .5; return deep ? alley ? [0, -.1, b.w / 2 - .5, d] : [0, .22, b.w / 2 - .42, .78] : [(b.seed < .5 ? 1 : -1) * .42, alley ? .5 : .82, b.w / 2 - .72, d]; }
export const local = (b, x, z) => { const c = Math.cos(b.yaw), n = sin(b.yaw); return [b.x + c * x + n * z, b.z - n * x + c * z]; };
/** one merchant to a bay: behind the counter, or beside it where the wall is close */
export function people() {
  return bays().map(b => { const [cx, , hl] = counter(b), deep = b.deep > 1, p = deep ? local(b, (b.seed - .5) * b.w * .4, -1.02) : local(b, cx > 0 ? cx - hl - .42 : cx + hl + .42, b.k === 'd' ? .42 : .6); return { id: b.id, x: p[0], z: p[1], yaw: b.yaw, trade: MERCHANT[b.trade] }; });
}
export const OPEN = { d: [9, 22.5], other: [7, 20.5] };
export const openAt = (k, h) => { const [a, b] = OPEN[k] || OPEN.other; return h >= a && h < b; };
/** gates: [kind, x, z, yaw (its face), width] */
export const GATES = (() => { const g = (kind, k, s, w, flip) => { const [x, z, ux, uz] = LINES[k].at(s); return { kind, x, z, yaw: atan2(ux * flip, uz * flip), w }; };
  return [g('south', 'main', LINES.main.length - .4, 11.4, 1), g('east', 'xe', LINES.xe.length - .3, 7.6, 1), { kind: 'white', n: 1, x: -6256.6, z: 5200.2, yaw: -.29, w: 6.6 }, { kind: 'white', n: 2, x: -6342.6, z: 5176.4, yaw: -.28, w: 7.2 }, { kind: 'white', n: 3, x: -6350.6, z: 5122.8, yaw: -2.06, w: 7.6 }, { kind: 'sundae', x: -6193.6, z: 5211.4, yaw: 0, w: 3.3 }]; })();
/** other writing: read by scripts/markets/yeongdeungpo-letters.py, too. b: heavy gothic, r: round */
export const TEXT = { name: '영등포', year: '1956', kind: ['전통', '시장'], latin: 'Yeongdeungpo Traditional Market', south: '남문', east: '동문', alley: '순대골목', poleL: '청춘만남', poleR: '북적북적', pole2: '야시장', pole3: '입구', way: '순대골목 가는 길', banner: '영등포전통시장 방문을 환영합니다', banner2: '온누리상품권 모바일 상품권 환영', pane: ['순대국', '머리고기', '술국', '왕순대', '포장'], price: ['5,000', '10,000', '3,000', '7,000', '2,000', '1근', '1팩', '3개'], smoke: '금연' };
