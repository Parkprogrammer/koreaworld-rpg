// Where everything in Garak Market (가락시장) stands: goods along the posts of the sheds, stands under the awnings, pallets in the dock of the big hall,
//   lots on the auction floor, counters in Garak Mall, the merchants, what is solid, the lamps. Pure numbers from the plan, the same for every player.
//   Follows road view and press photos (kinds of goods, stacks, carts, parasols); which bay sells what and every exact spot are estimates (추정).
import { ROWS, BAYS, HALL, MALL } from '../structs/garak-plan.js';
import { L } from './garak-goods.js';
const { PI, floor, max } = Math, rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const TAN = 0xf0e2cc, WOOD = 0xb98f5c, LIME = 0x9fc23c, RED = 0xb8423a, BLUE = 0x2f62a8, STEEL = 0xb9bec0, FORK = 0xe0701c, CART = 0xe3b81e, WHITE = 0xffffff, LAMP = 0xfff6e2;
export const FLOOR = HALL.floor, EVE = 5.2;
/** Prices by the piece or bag as a buyer of one bag pays them (추정, rounded from the retail level of 2026) */
export const SALE = {
  greens: [['상추 한 봉지', 3000], ['대파 한 단', 3500], ['시금치 한 단', 4000], ['양배추 한 통', 4500], ['무 한 개', 2500]],
  fruit: [['귤 한 봉지', 7000], ['사과 다섯 개', 12000], ['토마토 한 상자', 16000], ['딸기 한 팩', 12000]],
  meat: [['삼겹살 600그램', 18000], ['돼지 앞다리 600그램', 9000], ['한우 국거리 300그램', 15000]],
  fish: [['고등어 두 마리', 9000], ['바지락 1킬로', 7000], ['생굴 500그램', 11000], ['모둠회 한 접시', 35000]],
  dried: [['볶음용 멸치 한 봉지', 10000], ['돌김 한 톳', 13000], ['황태채 한 봉지', 11000]],
};
const box = (H, k, ...a) => H.box(...a, k);

function pallet(H, x, z, w, d, col = WOOD) { box(H, { side: L.pallet, top: L.slats, m: 1.1, mh: .16 }, col, x, 0, z, w, .15, d); }
/** a load of w by d metres round x, z on its pallet, h metres high */
function load(H, x, z, w, d, kind, h, q) {
  pallet(H, x, z, w, d, [WOOD, WOOD, LIME, RED, BLUE][floor(q * 5)]); const y = .15, W = w - .06, D = d - .06;
  const cart = (side, m, mh, col = WHITE) => { box(H, { side, top: L.lid, m, mh }, col, x, y, z, W, h, D); if (q > .45) box(H, { side, top: L.lid, m, mh }, col, x + (q - .7) * .2, y + h, z + (q > .7 ? -1 : 1) * D * .2, W * .8, mh, D * .5); };
  const sack = (side, m, col = WHITE) => { box(H, { side, m, taper: .94 }, col, x, y, z, W, h * .8, D); box(H, { side, m, taper: .72 }, col, x, y + h * .8, z, W * .9, .32, D * .9); };
  const open = (side, m, col) => { box(H, { side: L.crate, top: side, m: .56, mh: .32 }, col, x, y, z, W, floor(h / .32) * .32, D); box(H, { side, m, taper: .7 }, WHITE, x, y + floor(h / .32) * .32 - .02, z, W * .93, .1, D * .95); };
  ({ lettuce: () => cart(L.lettuce, .44, .27), carton: () => cart(L.carton, .52, .33, TAN), apples: () => cart(L.apples, .46, .3), cabbage: () => sack(L.cabnet, .95), cabbages: () => sack(L.cabbage, .95), onion: () => sack(L.redonion, .5), garlic: () => sack(L.garlic, .6), potato: () => open(L.potato, .7, 0x4a6fae), radish: () => sack(L.radish, .8), greens: () => open(L.greens, .7, 0x3f8f52), cucumber: () => open(L.cucumber, .6, 0x4f9a48), tomato: () => open(L.tomato, .7, 0xb8483a), melon: () => { box(H, { side: L.carton, m: 1.1, mh: .8 }, TAN, x, y, z, W, .72, D); box(H, { side: L.melon, m: 1, taper: .75 }, WHITE, x, y + .66, z, W * .95, .2, D * .95); }, foam: () => cart(L.foam, .6, .3), tangerine: () => open(L.tangerine, .6, 0xe08a2a) })[kind]();
}
const KIND = { F: ['lettuce', 'lettuce', 'greens', 'carton', 'cabbage', 'lettuce', 'radish', 'onion', 'cucumber'], A: ['cabbage', 'radish', 'cabbages', 'onion', 'carton', 'potato', 'garlic'], B: ['carton', 'apples', 'tangerine', 'melon', 'carton', 'apples', 'tomato'], C: ['lettuce', 'lettuce', 'carton', 'cucumber', 'greens', 'onion', 'tomato', 'potato', 'lettuce'], H: ['lettuce', 'carton', 'lettuce', 'cabbage', 'onion', 'melon', 'apples', 'radish', 'tomato'] };
const pick = (k, q) => KIND[k][floor(q * KIND[k].length)];

export function forklift(H) {   // its front is +z; the driver sits at 0, .62, -.1
  H.box(FORK, 0, .22, -.25, 1.05, .55, 1.35, { side: L.panel, m: 1.4 }).box(0x2c2f31, 0, .3, -.98, 1.02, .75, .3).box(0x202325, 0, .77, -.28, .5, .1, .5).box(0x202325, 0, .85, -.56, .5, .42, .08).box(0x26292b, 0, .7, .3, .2, .35, .06);
  for (const a of [-1, 1]) { H.box(0x24282a, a * .46, .75, .32, .06, 1.35, .06).box(0x24282a, a * .46, .95, -.85, .06, 1.15, .06).box(0x3a3f42, a * .3, .08, .52, .09, 2.1, .12).box(0x3a3f42, a * .28, .12, 1.12, .1, .05, 1.1).box(WHITE, a * .5, 0, .2, .16, .56, .56, { side: L.wheel }).box(WHITE, a * .5, 0, -.72, .14, .44, .44, { side: L.wheel }); }
  H.box(0x24282a, 0, 2.08, -.27, 1, .05, 1.25, { side: L.slats, m: .5 }).box(0xffb02e, 0, 2.13, -.7, .14, .14, .14, { glow: 1 }).box(0x3a3f42, 0, .5, .58, .8, .5, .06);
}
export function cart(H, x, z, turn, s) {   // the yellow electric flat cart
  H.at(x, z, turn).box(CART, 0, .4, 0, 1.05, .12, 2.1, { side: L.panel, m: 2 }).box(CART, 0, .3, 1.12, .7, .55, .22).box(0x2a2d2f, 0, .8, 1.16, .05, .42, .05).box(0x2a2d2f, 0, 1.2, 1.12, .5, .05, .05).box(STEEL, 0, .52, -1, 1, .5, .04);
  for (const a of [-1, 1]) for (const b of [-.7, .75]) H.box(WHITE, a * .45, 0, b, .1, .4, .4, { side: L.wheel }); if (s > .5) H.box(TAN, 0, .52, -.2, .95, .3 + (s > .75 ? .33 : 0), 1.3, { side: s > .75 ? L.lettuce : L.carton, top: L.lid, m: .5, mh: .33 });
}
/** a stand of w metres: two steps of baskets and boxes facing +z */
function stand(H, w, line, q) {
  const G = { greens: [L.greens, L.cucumber, L.radish, L.cabbage, L.onions, L.greens, L.potato], fruit: [L.tangerine, L.redapple, L.tomato, L.melon, L.tangerine, L.redapple] }[line];
  H.box(0x3d7f57, 0, 0, -.28, w, .62, .75, { side: L.crate, m: .56, mh: .31 }).box(0x3d6fa0, 0, 0, .42, w, .36, .62, { side: L.crate, m: .56, mh: .36 });
  const n = floor(w / .56); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const g = G[floor(rnd(q * 91 + i, r * 7 + 1) * G.length)], a = -w / 2 + (i + .5) * w / n, y = r ? .62 : .36, z = r ? -.28 : .42; H.box([0xb8372c, 0x2f8a5b, 0xd8d3c4, 0x2f5fa3][(i + r + floor(q * 9)) % 4], a, y, z, .5, .1, .54).box(WHITE, a, y + .08, z, .46, .15, .5, { side: g, m: .5, taper: .62 }); if ((i + r) % 2) H.box(0xf3ead2, a, y + .16, z + .29, .24, .14, .02, { turn: 0 }); }
}

/** all of it at once */
export const lay = H => { const g = laying(H); let r; do r = g.next(); while (!r.done); return r.value; };
/** fills H (garak-goods.js heap) in small steps and gives back { people, solids, lights, shops } */
export function* laying(H) {
  const people = [], solids = [], lights = [], shops = [], who = (id, s, t, turn, trade, o) => people.push({ id, s, t, turn, trade, ...o }), solid = (s0, s1, t0, t1, top) => solids.push([s0, s1, t0, t1, top]);
  const lamp = (s, t, y, r = 1.7, k = .8, w = 1.5) => { H.at(s, t, 0, y).box(0xd8dcdd, 0, .1, 0, w, .1, .34).box(LAMP, 0, 0, 0, w - .1, .1, .24, { glow: 1 }); if (r) lights.push([s, t, k, r]); };
  // ---- the three rows of sheds: goods stand along the posts, the aisle between them stays free
  for (const [n, b] of BAYS.entries()) {
    if (n % 3 === 0) yield;
    const { row } = b, D = row.t1 - row.t0, m = (b.s0 + b.s1) / 2;
    for (const e of b.last ? [b.s0, b.s1] : [b.s0]) {
      const l = e > b.s0 ? n + 500 : n, only = b.first && e === b.s0 ? 1 : b.last && e === b.s1 ? -1 : 0; let t = row.t0 + 1.2;
      while (t < row.t1 - 3) {                                             // blocks of one to four pallets with a way through between them
        const q = rnd(l, t), k = 2 + floor(q * 5), full = rnd(l + 3, t) < .95, T = Math.min(row.t1 - .8, t + k * 1.22);
        if (full) { let top = 0; for (const a of only ? [only] : [-1, 1]) { const kind = pick(row.id, rnd(l * 1.7 + a, floor(t / 9))); for (let j = 0; j * 1.22 + t < T - .9; j++) { const h = .7 + rnd(l + a, t + j) * 1.25; if (rnd(l * 3 + a, t + j * 5) < .1) continue; H.at(e + a * .75, t + .61 + j * 1.22); load(H, 0, 0, 1.12, 1.12, kind, h, rnd(l + j, a)); top = max(top, h + .3); } }
          if (top) solid(e - (only === 1 ? .2 : 1.35), e + (only === -1 ? .2 : 1.35), t, T, top); }
        t = T + (rnd(l, t + 9) < .5 ? 1.6 : 2.6);
      }
      for (const p of [row.t0 + .25, row.t1 - .25]) solid(e - .17, e + .17, p - .17, p + .17, EVE);
    }
    // number of the bay on both gables
    for (const [t, turn] of [[row.t0 - .16, PI], [row.t1 + .16, 0]]) { const d = String(b.i); H.at(m, t, turn, row.eave - .3).box(0xf4f5f2, 0, 0, 0, 1, 1, .05); [...d].forEach((c, i) => H.box(WHITE, (i - (d.length - 1) / 2) * .4, .12, .05, .5, .76, .02, { side: L.digits, cell: +c })); }
    const deep = row.id === 'C' ? [.12, .37, .63, .88] : [.2, .8]; deep.forEach((k, i) => lamp(m, row.t0 + D * k, row.eave - .55, i % 2 === 0 || row.id !== 'C' ? 2 : 0, .55));
    { const t = row.t0 + D * (.25 + rnd(n) * .5), a = rnd(n, 2) < .5 ? -1 : 1, s = a < 0 ? b.s0 + 1.9 : b.s1 - 1.9; who('hall-' + n, s, t, a * PI / 2 * -1, row.id === 'B' ? 'fruit' : 'greens', { hours: row.id === 'C' ? [0, 24] : [20, 15], col: n % 3 ? 0x2e6b46 : 0x25406e, work: ['shelve', 'shelve', null, 'till'] }); }
    if (n % 5 === 2) cart(H, m + 1.8, row.t0 + D * .5, rnd(n) * .5 - .2, rnd(n, 4));
    if (n % 7 === 3) { H.at(m - 1, row.t0 + 6, PI / 2).box(0x6d7478, 0, 0, 0, 1.2, .74, .6).box(0xe8e6df, 0, .74, 0, 1.3, .04, .7).box(0x2c2f31, .2, .78, 0, .5, .3, .06).box(0x2c3e66, 0, 0, -.7, .42, .45, .42); }
    if (row.id !== 'C') continue;
    // the retail stands under the green awnings on the south side of row C, some under a parasol instead
    const line = rnd(n, 8) < .68 ? 'greens' : 'fruit', w = b.s1 - b.s0 - 3.4, t = row.t1 + 2.7; H.at(m, t); stand(H, w, line, rnd(n, 9)); solid(m - w / 2, m + w / 2, t - .7, t + .75, .9);
    who('stand-' + n, m + (rnd(n, 5) - .5) * 2, t - 1.25, 0, line, { hours: [21, 19] }); if (rnd(n, 21) < .55) who('buyer-' + n, m + (rnd(n, 22) - .5) * (w - 2), t + 1.45, PI, 'goods', { hours: [6, 19], duty: 'guest', col: undefined, work: [null, null, 'till'] }); shops.push({ id: 'stand-' + n, s: m, t: t + 1.6, line, w: w / 2 });
    if (b.i % 6 === 2 || rnd(n, 12) < .2) { H.at(m, t + 1.2).box(0xdfe2e3, 0, 0, 0, .05, 2.5, .05).box(WHITE, 0, 2.25, 0, 3, .62, 3, { side: L.rainbow, m: 3, taper: .02 }); }
    H.at(m, row.t1 + 4.3, 0, 2.72).box(LAMP, 0, 0, 0, 1.3, .09, .14, { glow: 1 }); lights.push([m, row.t1 + 4, .7, 1.7]);
    if (rnd(n, 14) < .5) cart(H, m + 3, row.t0 - 6.6, PI / 2 + rnd(n, 3) * .3, rnd(n, 6));
  }
  // ---- the dock of the big hall: pallets between the columns, a lane for the forklifts behind them
  const { s0, s1, t0, t1, bay, dock } = HALL, f = HALL.floor;
  for (const [side, T] of [[0, t0 + 2.6], [1, t1 - 2.6]]) for (let i = 0; i < 35; i++) {
    const a = s0 + .7 + i * bay * .997, q = rnd(i, side + 20); if (i === 0 || i === 34) continue; if ([8, 27, ...side ? [15, 18] : []].includes(i)) { lamp(a + 6, side ? t1 - 8 : t0 + 8, HALL.soffit - .5, 2.2, .6, 1.8); continue; }          // the ways in
    if (rnd(i, side) < .16) { if (i % 2) cart(H, a + 6, T, PI / 2, q); continue; }
    const from = a + 1.2, k = 5 + floor(q * 4); let top = 0; for (let j = 0; j < k; j++) for (const r of [0, 1]) { if (rnd(i * 9 + j, side * 3 + r) < .12) continue; const h = .8 + rnd(i + j * 3, r + side) * 1.2; H.at(from + .6 + j * 1.24, T + (r - .5) * 1.24); load(H, 0, 0, 1.12, 1.12, pick('H', rnd(i, side * 5 + (r ? 2 : 1))), h, rnd(j, i)); top = max(top, h + .3); }
    if (top) solid(from, from + k * 1.24, T - 1.22, T + 1.22, top); if (i % 2) who(`dock-${side}-${i}`, from + 2, T + (side ? -1.9 : 1.9), side ? 0 : PI, 'greens', { hours: [18, 11], col: [0x2e6b46, 0x25406e, 0x7a3b52][i % 3], work: ['shelve', 'shelve', null, 'till'] });
    lamp(a + 6, side ? t1 - 8 : t0 + 8, HALL.soffit - .5, i % 2 ? 2.2 : 0, .6, 1.8);
  }
  for (const s of [s0 + .7, s1 - .7]) for (let i = 1; i < 16; i++) { const t = t0 + .7 + i * (t1 - t0 - 1.4) / 16; if (i % 3 === 0) { H.at(s + (s < 0 ? 4 : -4), t); load(H, 0, 0, 1.12, 2.3, pick('H', rnd(i, 44)), 1.3, rnd(i, 45)); solid(s + (s < 0 ? 3.4 : -4.6), s + (s < 0 ? 4.6 : -3.4), t - 1.2, t + 1.2, 1.7); } if (i % 4 === 1) lamp(s + (s < 0 ? 6 : -6), t, HALL.soffit - .5, 2.2, .6, 1.8); }
  // floodlights over the edge of the roof and along the shop roofs across the lane
  for (let i = 0; i < 18; i++) { const s = s0 + 12 + i * 24.2; for (const [t, turn, y] of [[t0 - .25, PI, HALL.top - .9], [t1 + .25, 0, HALL.top - .9], [186.6, PI, 4.5]]) { if (y < 5 && s > 206) continue; H.at(s, t, turn, y).box(0x3a3f42, 0, 0, 0, .7, .42, .16).box(0xf4faff, 0, .04, .1, .6, .34, .04, { glow: 1 }); lights.push([s, t + (turn ? -5 : 5), .9, 2.8]); } }
  // plates with the number of the dock on its columns
  for (let i = 0; i <= 35; i++) for (const [T, turn, d] of [[t0 + .7, PI, 1], [t1 - .7, 0, 1]]) { const n = String(i + 1), s = s0 + .7 + i * (s1 - s0 - 1.4) / 35; H.at(s, T + (turn ? -.37 : .37), turn, 3.1).box(0x1f6b42, 0, 0, 0, .66, .5, .03); [...n].forEach((c, k) => H.box(WHITE, (k - (n.length - 1) / 2) * .26, .02, .03, .34, .46, .02, { side: L.digits, cell: +c })); }
  yield;
  // ---- the auction floor: lots in lines between yellow marks, the auction cart in front of them
  const lots = []; for (let i = 0; i < 9; i++) for (const [a, b] of [[f.t0 + 3, f.t0 + 24], [f.t0 + 29, f.t0 + 50]]) {
    const s = f.s0 + 6 + i * 7.8; for (const e of [-1.35, 1.35]) H.at(s + e, (a + b) / 2).box(0xe8bd2a, 0, .004, 0, .1, .012, b - a, {}); if (i === 4 && a < f.t0 + 20) continue;
    let t = a + .6, k = pick('F', rnd(i, a)); while (t < b - 1) { const n = 1 + floor(rnd(i, t) * 5); for (let j = 0; j < n && t < b - 1; j++, t += 1.22) for (const e of [-.6, .6]) { H.at(s + e, t); load(H, 0, 0, 1.12, 1.12, k, .5 + rnd(i + j, e + t) * .9, rnd(j + i, e)); } if (rnd(i, t + 1) < .4) k = pick('F', rnd(t, i)); t += .9; }
    solid(s - 1.2, s + 1.2, a, b - .5, 1.5); lots.push([s, a, b]);
  }
  for (let i = 0; i < 5; i++) for (const t of [f.t0 + 9, f.t0 + 27, f.t0 + 46]) lamp(f.s0 + 8 + i * 14.6, t, 6.2, 2.4, .9, 2);
  const A = { s: f.s0 + 6 + 4 * 7.8, t: f.t0 + 13 }; H.at(A.s, A.t).box(CART, 0, .25, 0, 1.3, .3, 2.4, { side: L.panel, m: 2.4 }).box(0xe9ebe8, 0, .55, -.2, 1.2, .1, 1.7).box(0xe9ebe8, 0, .65, .5, 1.1, .9, .3, { side: L.panel, m: 1.1 }).box(0x23282b, 0, 2.02, .55, 1.9, 1.24, .1).box(WHITE, 0, 2.08, .62, 1.78, 1.12, .02, { side: L.board, m: 4, glow: 3 }).box(0x3a3f42, -.8, .6, .5, .06, 1.6, .06).box(0x3a3f42, .8, .6, .5, .06, 1.6, .06);
  for (const a of [-1, 1]) for (const b of [-.8, .8]) H.box(WHITE, a * .6, 0, b, .14, .5, .5, { side: L.wheel }); solid(A.s - .8, A.s + .8, A.t - 1.3, A.t + 1.3, 2.4);
  who('auctioneer', A.s + 1.25, A.t + .7, .35, 'greens', { hours: [0, 24], auction: 1, sex: '남자', age: 47, col: 0x25406e, work: ['call', null, 'till'] });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .24, r = 4.6 + (i % 2) * 1.1; who('bidder-' + i, A.s + Math.sin(a) * r, A.t + 1 + Math.cos(a) * r, PI + a, 'greens', { hours: [0, 24], auction: 1, sex: i % 4 ? '남자' : '여자', age: 36 + i * 4 % 31, col: [0x3f6b3a, 0xa8432a, 0x2f2f33][i % 3], work: ['till', null, null] }); }
  yield;
  // ---- Garak Mall, ground floor: three lanes from the three doors, meat, fish, dried goods and vegetables
  H.at((f.s0 + f.s1) / 2, (f.t0 + f.t1) / 2, 0, 7).box(0xe4e8e2, 0, 0, 0, f.s1 - f.s0 - .1, .05, f.t1 - f.t0 - .1, { glow: 5 });
  for (const t of [t0 + dock / 2, t1 - dock / 2]) for (let i = 0; i < 6; i++) H.at(s0 + (i + .5) * (s1 - s0) / 6, t, 0, 5.1).box(0xe4e8e2, 0, 0, 0, (s1 - s0) / 6, .05, dock - .8, { glow: 5 });
  const M = MALL; H.room(4).at((M.s0 + M.s1) / 2, (M.t0 + M.t1) / 2).box(0xb9bcb8, 0, -.05, 0, M.s1 - M.s0, .07, M.t1 - M.t0, { side: L.lid, m: 1.2 }).box(0xf1f1ec, 0, M.ceil - .08, 0, M.s1 - M.s0 - .1, .05, M.t1 - M.t0 - .1);
  M.doors.forEach(([a, b], z) => {
    const c = (a + b) / 2, trade = ['meat', 'fish', 'dried'][z]; for (const side of [-1, 1]) {
      H.at(255.5, c + side * 7).box([0xf2efec, 0xefd98a, 0xe9e4d6][z], 0, 0, 0, 33, M.ceil, .16);
      for (let i = 0; i < 7; i++) {
        const s = 241.4 + i * 4.7, q = rnd(i, z * 7 + side), id = `mall-${trade}-${side < 0 ? 'n' : 's'}${i}`; H.at(s, c + side * 4, side < 0 ? 0 : PI);
        if (z === 0) H.box(0xf4f4f2, 0, 0, 0, 4.2, .82, .9, { side: L.panel, m: 1.4, mh: .82 }).box(0xffd9da, 0, .82, -.05, 4.1, .16, .78, { side: L.plain, top: L.meat, m: .9, glow: 2 }).box(0xcfd6d8, 0, .98, -.42, 4.1, .14, .04).box(0xffb7bd, 0, 1.12, -.36, 4.1, .04, .12, { glow: 1 }).box(0xc9ced0, 0, 1.16, -.33, 4.2, .03, .2).box(0xb3202c, 1.2, .98, -2.2, .5, .9, .35, { side: L.meat, m: .5 });
        else if (z === 1) { H.box(0x4a86b8, 0, 0, -.1, 4.2, .5, 1.1, { side: L.crate, m: .6, mh: .5 }); for (let k = 0; k < 6; k++) for (const r of [0, 1]) H.box(WHITE, -1.75 + k * .7, .5 + r * .2, .2 - r * .55, .66, .15, .52, { side: L.foam, m: .66, mh: .15 }).box(WHITE, -1.75 + k * .7, .63 + r * .2, .2 - r * .55, .6, .06, .46, { side: rnd(k + i, r + side) < .74 ? L.fish : L.shells, m: .6, taper: .9 }); H.box(0x7fb6c9, 1.3, 0, -2.3, 1.4, 1.3, .7, { side: L.plain }).box(0xbfe3ee, 1.3, .55, -2.3, 1.42, .6, .72, { glow: 2 }); }
        else { H.box(0xd9cfb8, 0, 0, 0, 4.2, .7, .95, { side: L.carton, m: .6, mh: .35 }); for (let k = 0; k < 6; k++) for (const r of [0, 1]) { const g = i > 3 ? [L.greens, L.garlic, L.potato, L.onions, L.cucumber][floor(rnd(k + i, r) * 5)] : L.dried; H.box(r ? 0xc8b48a : 0xb7a37c, -1.75 + k * .7, .7 + r * .14, .22 - r * .46, .64, .12, .42).box([WHITE, 0xf0d9b8, 0xd8dcd8, 0x55624f][floor(rnd(k, i + r) * (i > 3 ? 1 : 4))], -1.75 + k * .7, .8 + r * .14, .22 - r * .46, .58, .2, .38, { side: g, m: .5, taper: .5 }); } }
        // the board over the counter with the word for the goods and the number of the shop
        H.box([0x8c1c2c, 0x175a8c, 0x6b4b1e][z], 0, 2.75, -.35, 4.3, .72, .08).box(WHITE, -.55, 2.8, -.3, 2.4, .6, .02, { side: L.signs, cell: z === 2 && i > 3 ? 3 : z }).box(0xd8232f, 1.5, 2.8, -.3, 1, .6, .02); [String(i + 1 + (side > 0 ? 7 : 0))].forEach(n => [...n].forEach((d, k) => H.box(WHITE, 1.5 + (k - (n.length - 1) / 2) * .3, 2.84, -.28, .38, .52, .02, { side: L.digits, cell: +d })));
        const t = c + side * 5.35; who(id, s + (q - .5) * 1.6, t, side < 0 ? 0 : PI, z === 2 && i > 3 ? 'greens' : trade, { hours: [8, 21] }); if (rnd(i, z * 11 + side + 60) < .4) who('buyer-' + id, s + (rnd(i, z + 70) - .5) * 2.4, c + side * 2.7, side < 0 ? PI : 0, 'goods', { hours: [9, 20], duty: 'guest', work: [null, null, 'till'] }); shops.push({ id, s, t: c + side * 2.6, line: z === 2 && i > 3 ? 'greens' : trade, w: 2, mall: 1 });
      }
      solid(238.9, 272, side < 0 ? c - 7.1 : c + 3.4, side < 0 ? c - 3.4 : c + 7.1, M.ceil);
    }
    for (let i = 0; i < 5; i++) lamp(236.5 + i * 8, c, M.ceil - .3, i % 2 ? 0 : 1.6, 1, 2.6);
  });
  H.room(0);
  return { people, solids, lights, shops, auction: A, lots };
}
/** the way of the forklift through the south dock and of the one in the north dock: [s, t] points, driven up and down */
export const DRIVES = [[[-60, 89.3], [150, 89.3]], [[-190, 89.3], [-75, 89.3]], [[-150, -89.3], [120, -89.3]]];
