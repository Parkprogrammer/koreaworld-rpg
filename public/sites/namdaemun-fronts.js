// A stretch of Namdaemun's covered street as it stands: every shop front between z 714 and 772 with its own name board, printed signs, posts and plates.
//   Names, places, widths, layouts and what each shop sells after Kakao road view of June 2026 (looked at only). The signs are drawn by
//   scripts/market-goods/fronts.mjs into markets/fronts/namdaemun.webp. The goods are our own 3D models. Estimates (추정): sizes within about 0.2 m, depths, prices.
import { AXIS } from '../markets/namdaemun-line.js';
import CELLS from '../markets/fronts/namdaemun.js';
export const EDGE = 3.3, LOW = 3.3, HIGH = 4.16; // the band over the shops: distance from the middle, underside and top
export const SPAN = [714.41, 772.5];
/** name boards on the band: [picture, side (1 east), north end] */
export const BOARDS = [['sh88', 1, 714.05], ['blue', 1, 721.1], ['dokebi', 1, 736.4], ['sols', 1, 742.1], ['noel1', 1, 745.8], ['noel2', 1, 749.2], ['buchang', 1, 754.15], ['dragon', 1, 755.75], ['apo', 1, 758.85], ['korea', 1, 760.75], ['bagman', 1, 764.5], ['gurp', 1, 768.1],
  ['eunsil', -1, 764.5], ['kaist', -1, 759.7], ['kan', -1, 754.55], ['annie', -1, 750.75], ['wang', -1, 747.15], ['hotteok', -1, 745.6], ['namdo', -1, 741.0], ['sinsegae', -1, 737.5], ['ginseng', -1, 734.05], ['lid', -1, 731.85], ['dong', -1, 730.35], ['crystal', -1, 724.9], ['glassbox', -1, 719.5], ['daehan1', -1, 715.6]];
/** the band itself: [side, from, to] */
export const BANDS = [[1, 714.41, 727.9], [1, 733.4, 772.3], [-1, 714.41, 772.0]];
/** round posts and what hangs on them, from below */
export const POSTS = [[1, 717.3], [1, 727.6], [1, 733.75], [1, 755.7], [1, 764.05, 'g_b', 'g_1', 'g_2', 'g_3', 'g_d'], [1, 770.3], [-1, 716.1], [-1, 723.3, 'p_crystal'], [-1, 733.65, 'p_dong', 'p_any', 'p_ginseng'], [-1, 740.45, 'p_sin', 'p_namdo'], [-1, 746.75, 'p_hotteok'], [-1, 754.05, 'p_annie'], [-1, 764.3, 'p_kaist', 'p_eunsil'], [-1, 771.2]];
/** shops: side, from, to, what the market's rules call it, look, then the look's own things.
 *  signs: [picture, z of its middle, height of its lower edge, metres behind the band] */
export const SHOPS = [
  { e: 1, z: [714.45, 717.1], kind: 'shoes', look: 'slope', rows: ['sneaks2', 'sneaks'], tray: 'sneaksT' },
  { e: 1, z: [717.5, 722.3], kind: 'hats', look: 'open', rows: ['hats', 'scarves'], side: 'scarves2', tray: 'hatsT', wall: 0x3a2b22, front: 0x4a1c18, lamps: 'spot', signs: [['scarf', 721.35, 2.52, .5]] },
  { e: 1, z: [722.3, 727.4], kind: 'hats', look: 'open', rows: ['hats', 'hats'], side: 'hats', tray: 'hatsT', wall: 0x3a2b22, front: 0x4a1c18, lamps: 'spot', signs: [['cap', 723.4, 2.52, .5]] },
  { e: 1, z: [734, 738.85], kind: 'shoes', look: 'slope', rows: ['sneaks', 'sneaks2'], tray: 'sneaksT', deep: 1, boxes: 1, corner: 1, signs: [['dokebi2', 736.9, 2.42, .9]] },
  { e: 1, z: [738.85, 742.3], kind: 'shoes', look: 'slope', rows: ['sneaks2', 'sneaks'], tray: 'sneaksT', blind: 1 },
  { e: 1, z: [742.4, 745.45], kind: 'shoes', look: 'glass', wares: 'sneaks2', in: .95, head: 0x1c5a3c, bench: 0x6db33a, tint: 0xf2f6ee, frame: 0x1a7a42, signs: [['sols2', 743.95, 2.62, .8], ['sols3', 743.95, 2.36, .78], ['sols4', 744.95, .55, .66]], tube: 743.35 },
  { e: 1, z: [745.5, 749], kind: 'bags', look: 'bags', rows: ['minis', 'packs'], cases: 1 },
  { e: 1, z: [749, 752.45], kind: 'bags', look: 'bags', rows: ['bags', 'minis'], cases: 1 },
  { e: 1, z: [752.55, 754.3], look: 'way', signs: [['daedo', 753.4, 2.5, .8]] },
  { e: 1, z: [754.3, 755.5], kind: 'gim', look: 'open', rows: ['sweets', 'gifts'], tray: 'boxT', wall: 0xdfe3e2, front: 0x5c5f63 },
  { e: 1, z: [755.95, 758.8], kind: 'rack', look: 'shirts', rows: ['tees2', 'tees'], warm: 1 },
  { e: 1, z: [758.8, 760.6], kind: 'heap', look: 'shirts', rows: ['tees', 'keys'], signs: [['goodsA', 759.7, 2.55, .6]] },
  { e: 1, z: [760.6, 763.85], kind: 'dolls', look: 'open', rows: ['souvenir', 'keys'], side: 'tees2', tray: 'sweetsT', wall: 0xe7e5df, front: 0xe9e7e2, hang: 'tees' },
  { e: 1, z: [764.3, 768], kind: 'bags', look: 'bags', rows: ['minis', 'packs'], cases: 2, signs: [['group', 765.9, 2.0, .1]] },
  { e: 1, z: [768, 771.6], kind: 'dolls', look: 'open', rows: ['keys', 'souvenir'], side: 'keys', tray: 'sweetsT', wall: 0xeef0ee, front: 0x232428, signs: [['phonecase', 768.7, .55, -.1]] },
  { e: -1, z: [764.6, 767.7], kind: 'snack', look: 'food', cloth: 0xb21f28, signs: [['eunsil2', 767, 1.95, 1.1], ['eunsil3', 765.2, 2.12, 1.1], ['cash', 766.6, 1.75, 1.05]] },
  { e: -1, z: [767.7, 771], kind: 'snack', look: 'food', cloth: 0xdedfdc, plain: 1 },
  { e: -1, z: [758.3, 764], kind: 'glasses', look: 'glass', wares: 'glasses', in: .95, bench: 0xe9ebea, tint: 0xf4f6f5, frame: 0x50555a, signs: [['kaist2', 761.7, 2.42, .85], ['kaist4', 763.8, .3, .75], ['kaist3', 759.1, .75, .8], ['kaist5', 763.2, .02, -.1], ['counterK', 759.2, .18, .02]], tray: 'glassesT', trayAt: 759.2 },
  { e: -1, z: [754.35, 758.2], kind: 'bags', look: 'bags', rows: ['minis', 'bags'], white: 1, cases: 1 },
  { e: -1, z: [750.65, 753.8], kind: 'snack', look: 'food', warm: 1, signs: [['annie2', 752.5, 1.75, 1.3], ['annie3', 752.3, .28, -.03], ['order', 751.1, 1.35, .35]] },
  { e: -1, z: [747.15, 750.6], kind: 'snack', look: 'food', fridge: 750.1, signs: [['wang2', 748.4, 2.02, .75], ['wang3', 748, 1.62, .7], ['naeng', 750.4, 1.0, .4]] },
  { e: -1, z: [745.75, 746.6], look: 'cart', signs: [['hotteok2', 746.15, 1.55, .3]] },
  { e: -1, z: [744.1, 745.7], look: 'dark', signs: [['galchi', 745.15, 2.15, 1.2]] },
  { e: -1, z: [741, 744], kind: 'glasses', look: 'glass', wares: 'glasses', in: .7, bench: 0xdfe9f2, tint: 0xf3f8fa, frame: 0xc2c8cc, tray: 'glassesT', trayAt: 741.9, signs: [['namdo2', 742.6, 2.42, .55], ['namdo3', 743.75, .1, .5], ['counterN', 741.9, .16, .02], ['mat', 743, 'floor', 0]] },
  { e: -1, z: [737.3, 740.95], kind: 'bags', look: 'bags', rows: ['minis', 'minis'], white: 1, signs: [['sinsegae2', 739, 2.45, .7]] },
  { e: -1, z: [733.95, 737.3], kind: 'ginseng', look: 'steps', rows: ['sweets', 'sweets'], signs: [['ginseng2', 735.5, 2.52, .75], ['ginseng3', 735.5, 2.24, .8], ['ginseng4', 737.05, 1.6, .7], ['sale', 736.6, 1.95, .78], ['counterG', 736.4, .06, -.05]] },
  { e: -1, z: [731.7, 733.35], kind: 'hats', look: 'shirts', rows: ['tees2', 'keys'], caps: 1, signs: [['dongkyo', 732.2, 2.5, .9]] },
  { e: -1, z: [729.7, 731.7], kind: 'gim', look: 'open', rows: ['sweets', 'gifts'], tray: 'boxT', wall: 0x3c3532, front: 0xd9d7d0 },
  { e: -1, z: [723.6, 729.6], kind: 'glasses', look: 'glass', wares: 'glasses', in: 1.08, head: 0x4a3426, bench: 0x8a6a48, tint: 0xe9eef0, frame: 0x6d4a34, signs: [['ledspecs', 729.9, 2.05, .1], ['crystal2', 728.1, 2.42, .95], ['crystal3', 725.9, 2.42, .95], ['crystal4', 729.35, .4, .8], ['crystal5', 727, .4, .85], ['crystal6', 723.3, 1.2, -.2], ['oilA', 728.3, 1.45, .82], ['oilB', 725.3, 1.45, .82], ['window', 726, 2.02, .84], ['doorword', 726.35, .85, .84]], socks: 724.7, mat: 0x1f5a3c },
  { e: -1, z: [719.5, 723], kind: 'glasses', look: 'glass', wares: 'glasses', in: .82, bench: 0xf0efea, tint: 0xf6efe2, frame: 0x2a2a2e, signs: [['glassbox2', 721.2, 2.42, .7]] },
  { e: -1, z: [715, 719.4], kind: 'ginseng', look: 'steps', rows: ['sweets', 'gifts'], signs: [['daehan', 717.6, 2.45, .7]] },
];
/** goods of the shared sheets that this stretch shows */
export const USED = [...new Set([...SHOPS.flatMap(q => [...(q.rows || []), q.side, q.tray, q.hang, q.wares]), 'pBags', 'socksT', 'bagsT', 'sweetsT', 'hatsT', 'heapT', 'slings', 'slings2', 'cases', 'cases2', 'sweets', 'drinks', 'keys', 'tees', 'tees2', 'packs', 'kitchen'].filter(Boolean))];
const { hypot, max, min, abs, round } = Math, L = hypot(AXIS.x1 - AXIS.x, AXIS.z1 - AXIS.z), dx = (AXIS.x1 - AXIS.x) / L, dz = (AXIS.z1 - AXIS.z) / L;
/** metres along the street of a place on the map's z */
export const along = z => (z - AXIS.z) / dz;
export const spot = (z, v) => [AXIS.x + dx * along(z) + dz * v, z - dx * v];
const CASE = [0xe6cf3c, 0x5d7186, 0xe3a3b4, 0x3a3c40, 0x4c5b46, 0x9fc1cc, 0x23262b, 0xb9bcc0], BAG = [0x2a2b2f, 0x4a4d55, 0xd9c8b2, 0x7e8f66, 0x3a4a6b, 0xe0a7b4, 0x8d6a4c, 0xb9a6cf, 0xe5cf54, 0x5b5f63];

/** s: the market's shape, f: a shape for the signs alone, P(t, h, v): a point of the street */
export function fronts({ THREE, s, f, C, goods, P, y0 }) {
  const bulb = new THREE.SphereGeometry(.058, 6, 4), can = new THREE.CylinderGeometry(.035, .05, .07, 6, 1, true), round8 = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), WHITE = 0xf1f1ec;
  /** a flat piece on the side e that looks to the middle of the street */
  const flat = (S, e, t0, t1, h0, h1, v, o) => { const [a, b] = e > 0 ? [t0, t1] : [t1, t0]; S.quad(P(a, h0, e * v), P(b, h0, e * v), P(b, h1, e * v), P(a, h1, e * v), { normal: [-e * dz, 0, e * dx], ...o }); };
  const under = (S, e, t0, t1, h, v0, v1, o) => S.quad(P(t0, h, e * v0), P(t1, h, e * v0), P(t1, h, e * v1), P(t0, h, e * v1), { normal: [0, -1, 0], ...o });
  const ends = (e, t0, t1, h0, h1, v0, v1, o) => { for (const t of [t0, t1]) s.quad(P(t, h0, e * v0), P(t, h0, e * v1), P(t, h1, e * v1), P(t, h1, e * v0), { normal: [(t === t0 ? -1 : 1) * dx, 0, (t === t0 ? -1 : 1) * dz], ...o }); };

  // ---- over the shops
  function board([id, e, z], no) {
    const q = CELLS[id], l = CELLS[id + '_'], t = along(z), h = LOW + .05 + (no * 7 % 5) * .012, v = EDGE - .055, o = { color: 0xb89058 };
    flat(f, e, t, t + q.w, h, h + q.h, v, { cell: q.uv }); under(s, e, t, t + q.w, h, v, EDGE, o); s.quad(P(t, h + q.h, e * v), P(t + q.w, h + q.h, e * v), P(t + q.w, h + q.h, e * EDGE), P(t, h + q.h, e * EDGE), { ...o, normal: [0, 1, 0] }); ends(e, t, t + q.w, h, h + q.h, v, EDGE, o);
    const a = e > 0 ? t + l.off[0] : t + q.w - l.off[0] - l.w; for (const [d, c] of [[.014, 0x77726a], [.027, 0x8d8880], [.04, 0x9a958c], [.05, 0xffffff]]) flat(f, e, a, a + l.w, h + l.off[1], h + l.off[1] + l.h, v - d, { cell: l.uv, color: c });
  }
  function band([e, z0, z1], wall) {
    const a = along(z0), b = along(z1), n = round((b - a) / 3); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, w = wall(e, (p + q) / 2);
      flat(s, e, p, q, LOW, HIGH, EDGE, { cell: C.frill }); s.quad(P(p, HIGH, e * EDGE), P(q, HIGH, e * EDGE), P(q, HIGH + .06, e * (EDGE + .16)), P(p, HIGH + .06, e * (EDGE + .16)), { color: 0xd3d6d6, normal: [0, 1, 0] });
      s.quad(P(p, LOW + .01, e * EDGE), P(q, LOW + .01, e * EDGE), P(q, LOW + .06, e * w), P(p, LOW + .06, e * w), { color: 0xe4e8e8, cell: C.cool, normal: [0, -1, 0] }); }
    ends(e, a, b, LOW, HIGH, EDGE, EDGE + .5, { cell: C.frill }); for (let t = a + .8; t < b; t += 2.35) { const r = .1, v = e * (EDGE + .34 + (t * 7 % 3) * .12); s.quad(P(t - r, LOW, v - r), P(t + r, LOW, v - r), P(t + r, LOW, v + r), P(t - r, LOW, v + r), { cell: C.bulb, normal: [0, -1, 0] }); }
  }
  // two faces of a plate that meet in front of the post
  function plates([e, z, ...ids]) {
    const t = along(z); ids.forEach((id, j) => { const guide = id[0] === 'g', q = CELLS[id], h = HIGH + .3 + j * (guide ? .52 : .5), w = guide ? .42 : .52, H = guide ? .5 : .47, A = EDGE + .08, B = EDGE - .42;
      for (const k of [-1, 1]) { const T = [P(t + k * w, h, e * A), P(t, h, e * B), P(t, h + H, e * B), P(t + k * w, h + H, e * A)]; f.quad(...(k * e < 0 ? T : [T[1], T[0], T[3], T[2]]), { cell: q.uv }); }
      if (!j) s.quad(P(t - w, h, e * A), P(t, h, e * B), P(t + w, h, e * A), P(t + w, h, e * A), { color: 0x8a2f12, normal: [0, -1, 0] }); });
  }
  function hung([id, z, h, back], e) {
    const q = CELLS[id], t = along(z); if (h === 'floor') { const a = t - e * q.w / 2, b = t + e * q.w / 2, y = .03, n = EDGE - .1, m = EDGE + .4; f.quad(P(a, y, e * n), P(b, y, e * n), P(b, y, e * m), P(a, y, e * m), { cell: q.uv, normal: [0, 1, 0] }); return; }
    const v = EDGE + back; if (id === 'sinsegae2') { const [a, b] = e > 0 ? [t - q.w / 2, t + q.w / 2] : [t + q.w / 2, t - q.w / 2], c = q.uv; f.quad(P(a, h, e * v), P(b, h + .04, e * v), P(b, h + q.h + .02, e * (v + .2)), P(a, h + q.h, e * (v + .2)), { cell: c }); return; }
    flat(f, e, t - q.w / 2, t + q.w / 2, h, h + q.h, v, { cell: q.uv }); if (!['window', 'doorword', 'ledspecs', 'galchi'].includes(id)) { ends(e, t - q.w / 2, t + q.w / 2, h, h + q.h, v, v + .05, { color: 0xaeb2b4 }); under(s, e, t - q.w / 2, t + q.w / 2, h, v, v + .05, { color: 0x8d9193 }); }
  }

  // ---- inside. F: frame in the middle of the shop, u to the right, v out, W: half width, B and E: back wall and band line in v
  const pane = (F, u0, u1, h0, h1, v, o) => s.quad(F.P(u0, h0, v), F.P(u1, h0, v), F.P(u1, h1, v), F.P(u0, h1, v), o), box = (F, u, h, v, w, t, d, o = {}) => s.box(F.X(u, v), F.y + h, F.Z(u, v), w, t, d, { ...o, yaw: F.yaw });
  const back = (F, u, h, v) => (a, b, up) => F.P(u + a, h + b, v + up), side = (F, e, u, h, v) => (a, b, up) => F.P(u - e * up, h + b, v + e * a);
  // pieces keep their size: a row that does not fill the last picture shows less of each
  const row = (F, W, name, h, v, H = .92, { part = [0, 0, 1, 1], ...o } = {}) => { const n = max(1, Math.ceil(W * 2 / 1.34)), w = W * 2 / n, k = min(1, w / 1.28); for (let i = 0; i < n; i++) goods.stand(s, C, name, back(F, -W + w * (i + .5), h, v), { w, h: H, nx: 5, ny: 3, flip: i & 1, part: [0, part[1], k, part[3]], ...o }); };
  const tray = (F, W, name, h, v, d, tilt, o = {}) => { const n = max(1, round(W * 2 / 1.25)), w = W * 2 / n; for (let i = 0; i < n; i++) goods.lay(s, C, name, (a, b, c) => F.P(-W + w * (i + .5) + a, h + b, v + c), { w, d, tilt, nx: 6, ny: 4, flip: i & 1, ...o }); };
  const shell = (F, W, B, E, color, wall = 0xe9e9e4) => { pane(F, -W, W, .02, 3.32, B, { color, cell: C.cool }); pane(F, -W, W, 2.9, 3.33, B + .04, { color: 0x3c4147 }); for (const e of [-1, 1]) { const u = e * (W - .02), a = F.P(u, .02, B), b = F.P(u, .02, E - .4), c = F.P(u, 3.3, E - .4), g = F.P(u, 3.3, B); s.quad(...(e > 0 ? [b, a, g, c] : [a, b, c, g]), { color: wall, cell: C.cool }); } };
  /** lamps on their cords under the ceiling, the thing that every shop here has */
  const lamps = (F, W, E, q) => { const n = max(2, round(W * 2 / (q.lamps ? 1 : .55))); for (let i = 0; i < n; i++) { const u = -W + W * 2 * (i + .5) / n + ((i * 37 % 7) - 3) * .02, h = 2.86 + (i * 5 % 4) * .035, v = E - .26 - (i % 3) * .06; if (q.lamps) { box(F, u, 3.08, v, .2, .1, .16, { color: 0x1f2023, skip: '' }); s.quad(F.P(u - .08, 3.07, v - .06), F.P(u + .08, 3.07, v - .06), F.P(u + .08, 3.07, v + .06), F.P(u - .08, 3.07, v + .06), { cell: C.bulb, normal: [0, -1, 0] }); } else { s.add(bulb, F.P(u, h, v), { cell: C.bulb }); s.add(can, F.P(u, h + .075, v), { color: WHITE }); pane(F, u - .005, u + .005, h + .1, 3.33, v, { color: 0xd8d8d4 }); } } };
  const suitcase = (F, u, v, h, color, turn = 0) => { const w = .36 + h * .12, y = .05; s.box(F.X(u, v), F.y + y, F.Z(u, v), w, h, .25, { yaw: F.yaw + turn, color }); for (const k of [-.09, .09]) s.box(F.X(u + k, v - .08), F.y + y + h, F.Z(u + k, v - .08), .018, .3, .018, { yaw: F.yaw, color: 0x9a9da0 }); s.box(F.X(u, v - .08), F.y + y + h + .3, F.Z(u, v - .08), .22, .025, .03, { yaw: F.yaw, color: 0x2a2b2e }); };
  /** hard suitcases that stand in a row: three to a picture, each with its body behind the front */
  const cases = (F, u0, n, v, no) => { for (let i = 0; i < n; i++) { const j = (i + no) % 6, name = j < 3 ? 'cases' : 'cases2', k = j % 3, u = u0 + i * .47, w = [.37, .41, .36, .41, .37, .4][j], h = [.5, .6, .46, .58, .5, .62][j], o = { color: [0xd2b72a, 0x33383f, 0xb98392, 0x4d6277, 0xc0c4c8, 0x22242a][j] }, z = v + (i % 2) * .06; goods.stand(s, C, name, back(F, u, .02, z), { w: .427, h: .96, nx: 4, ny: 4, part: [k / 3, 0, (k + 1) / 3, 1] }); s.box(F.X(u, z - .1), F.y + .07, F.Z(u, z - .1), w - .03, h - .02, .2, { ...o, yaw: F.yaw }); } };
  /** canvas bags on their straps from a rail */
  const slings = (F, W, h, v, no) => { const n = max(1, round(W * 2 / 1.2)), w = W * 2 / n; for (let i = 0; i < n; i++) goods.stand(s, C, (i + no) & 1 ? 'slings' : 'slings2', back(F, -W + w * (i + .5), h, v), { w, h: .92, nx: 6, ny: 3, flip: (no >> 1) & 1 }); pane(F, -W, W, h + .86, h + .875, v, { color: 0xb7babc }); };
  const bagRow = (F, W, h, v, no, w = .46) => { const n = max(1, round(W * 2 / w)); for (let i = 0; i < n; i++) { const u = -W + W * 2 * (i + .5) / n, k = (no + i * 3) % 3; goods.stand(s, C, 'pBags', back(F, u, h + ((i * 5 + no) % 4) * .05, v), { w: w * .98, h: .66, nx: 3, ny: 3, part: [k / 3, 0, (k + 1) / 3, 1], color: BAG[(no * 3 + i * 7) % BAG.length] }); } };

  const LOOK = {
    // a slope of shoes from the ground to the waist, shelves behind it
    slope(F, q, W, B, E) {
      const d = min(1.5, E - B - .25); shell(F, W, B, E, 0xe4e6e6); row(F, W - .05, q.rows[0], .95, B + .05); row(F, W - .05, q.rows[1], 1.75, B + .05, .75, { part: [0, .2, 1, 1] }); for (const e of [-1, 1]) if (!q.deep) goods.stand(s, C, q.rows[1], side(F, e, e * (W - .03), .8, (B + E) / 2 - .1), { w: E - B - .3, h: 1.5, nx: 3, ny: 4, part: [.2, 0, .8, 1] });
      tray(F, W - .06, q.tray, .26, E + .05, d, .5); tray(F, W - .06, q.tray, .26 + d * .5, E + .05 - d * .86, .5, .9, { part: [0, .5, 1, 1] }); pane(F, -W + .06, W - .06, .03, .27, E + .05, { color: 0xb9823a, cell: C.wood });
      for (const e of [-1, 1]) { const u = e * (W - .06), a = F.P(u, .03, E + .05), b = F.P(u, .03, E + .05 - d), c = F.P(u, .3 + d * .5, E + .05 - d * .88); s.quad(...(e > 0 ? [a, b, c, F.P(u, .26, E + .05)] : [b, a, F.P(u, .26, E + .05), c]), { color: 0x6b6d70 }); }
      if (q.boxes) for (let i = 0; i < 22; i++) box(F, -W + .28 + (i % 8) * .36, 1.25 + (i >> 3) * .13, E - 1.3 + (i % 3) * .05, .33, .125, .2, { color: [0xf4f4f2, 0x3fa36b, 0xe0742c, 0xf4f4f2, 0x3a7fc4, 0xc9c9c6, 0xb4d23a][i * 5 % 7], skip: 'b' });
      if (q.corner) [['sneaks2', .25], ['sneaks', 1.2], ['sneaks2', 2.15]].forEach(([name, h]) => goods.stand(s, C, name, side(F, 1, -W - .02, h, (B + E) / 2 - .1), { w: E - B - .3, h: .94, nx: 4, ny: 3 })); // shelves towards the lane beside it
      if (q.blind) pane(F, -W + .05, W - .2, 2.35, 3.0, E - .5, { cell: C.shutter });
    },
    // open to the street: rows on the walls, a tray in front with a way in beside it
    open(F, q, W, B, E) {
      shell(F, W, B, E, q.wall, q.wall === 0x3a2b22 ? 0x5a3b2c : 0xe9e9e4); row(F, W - .05, q.rows[0], .72, B + .05); row(F, W - .05, q.rows[1], 1.64, B + .05); if (q.rows[0] !== q.rows[1] || W > 1) row(F, W - .05, q.rows[0], 2.42, B + .06, .5, { part: [0, .4, 1, 1], ny: 2 });
      if (q.side) for (const e of [-1, 1]) for (const h of [.72, 1.64]) goods.stand(s, C, q.side, side(F, e, e * (W - .03), h, (B + E) / 2 - .1), { w: E - B - .25, h: .92, nx: 3, ny: 3 });
      const w = W > 1.4 ? W - .42 : W - .05, F2 = { ...F, P: (u, h, v) => F.P(u + (W > 1.4 ? .37 : 0), h, v) }, h = .62, d = min(1.1, E - B - .2), plain = q.front > 0x808080 ? undefined : C.wood; if (q.tray === 'hatsT') for (let j = 0; j < 4; j++) row(F2, w, 'hats', h + j * .13 - .02, E - .12 - j * .26, .4, { part: [0, j % 3 * .2, 1, j % 3 * .2 + .41], ny: 2 }); tray(F2, w, q.tray, h, E + .06, d, .34); s.quad(F2.P(-w, .04, E + .05), F2.P(w, .04, E + .05), F2.P(w, h, E + .05), F2.P(-w, h, E + .05), { color: q.front, cell: plain }); pane(F2, -w, w, h - .035, h + .035, E + .07, { color: q.front });
      for (const e of [-1, 1]) { const u = e * w, a = F2.P(u, .04, E + .05), b = F2.P(u, .04, E + .05 - d), c = F2.P(u, h + d * .33, E + .05 - d), g = F2.P(u, h, E + .05); s.quad(...(e > 0 ? [a, b, c, g] : [b, a, g, c]), { color: q.front, cell: plain }); }
      if (q.hang) for (const u of [-W + .7, W - .7]) goods.stand(s, C, q.hang, back(F, u, 1.75, E - .3), { w: 1.3, h: .98, nx: 5, ny: 3 });
    },
    // bags from the ceiling to the ground, suitcases in a row outside
    bags(F, q, W, B, E) {
      const D = q.white ? 0xeeeeea : 0x25272b; shell(F, W, B, E, D, D); row(F, W - .05, q.rows[0], .62, B + .05); row(F, W - .05, q.rows[1], 1.5, B + .05); for (const e of [-1, 1]) for (const h of [.6, 1.5]) goods.stand(s, C, q.rows[h > 1 ? 0 : 1], side(F, e, e * (W - .03), h, (B + E) / 2 - .1), { w: E - B - .2, h: .92, nx: 3, ny: 3 });
      const n = abs(round(F.x * 7)); if (q.white) slings(F, W - .1, 1.5, E - .42, n); else { slings(F, W - .1, 2.02, E - .16, n); slings(F, W - .3, 1.42, E - .5, n + 1); bagRow(F, W - .1, 2.3, E - .62, n, .5); }
      const w = W - .5, F2 = { ...F, P: (u, h, v) => F.P(u + .35, h, v) }; tray(F2, w, 'bagsT', .55, E - .22, .8, .36); pane(F2, -w, w, .05, .56, E - .23, { color: q.white ? 0xf1f1ee : 0x3a3b3f, cell: C.cloth });
      if (q.cases) cases(F, -W + .3, q.cases > 1 ? 4 : round(W * 2 / .5), E + .02, n); else row(F, W - .3, 'minis', .03, E - .12, .5, { part: [0, 0, 1, .52] });
    },
    // T-shirts on the wall in rows and a rail of them in front
    shirts(F, q, W, B, E) {
      shell(F, W, B, E, 0x34363b, 0x44474d); row(F, W - .05, q.rows[0], 1.52, B + .05, .92); row(F, W - .05, q.rows[1], .6, B + .05); if (!q.caps) row(F, W - .05, 'tees', 2.42, B + .05, .8, { part: [0, 0, 1, .87], ny: 2 });
      for (const e of [-1, 1]) for (const h of [.6, 1.52, 2.42]) goods.stand(s, C, h > 1 && h < 2 ? 'tees2' : 'tees', side(F, e, e * (W - .03), h, (B + E) / 2 + .1), { w: E - B - .3, h: h > 2 ? .8 : .92, nx: 4, ny: 3 });
      if (!q.caps) { row(F, W - .15, 'tees2', .55, E - .25, 1.0); row(F, W - .1, 'tees', 2.1, E - .1, .95, { part: [0, .5, 1, 1] }); for (const u of [-W + .1, W - .1]) pane(F, u - .015, u + .015, .02, 3.1, E - .26, { color: 0xb7babc }); }
      else { row(F, W - .05, 'tees2', 2.02, E - .16, 1.05); for (let i = 0; i < 4; i++) box(F, -W + .5 + (i % 2) * .62, .02 + (i >> 1) * .3, E - .55, .6, .3, .5, { color: 0xf2f2ee }); goods.lay(s, C, 'hatsT', (a, b, c) => F.P(a, .56 + b, E - .1 + c), { w: 1.4, d: .7, tilt: .25, nx: 6, ny: 4 }); goods.stand(s, C, 'keys', side(F, 1, W + .02, .5, E - .1), { w: .5, h: 1.5, nx: 2, ny: 3, part: [0, 0, .4, 1] }); }
    },
    // steps of packs and sweets on both sides of a door
    steps(F, q, W, B, E) {
      shell(F, W, B, E, 0xf3f1ec); row(F, W - .06, q.rows[0], .3, B + .05); row(F, W - .06, q.rows[1], 1.24, B + .05, .9);
      for (const e of [-1, 1]) { goods.stand(s, C, q.rows[e > 0 ? 0 : 1], side(F, e, e * (W - .03), 1.2, (B + E) / 2 - .1), { w: E - B - .5, h: .95, nx: 4, ny: 3 });
        const w = W - .42, u = e * (W - w / 2 - .06), at = (h, v) => (a, b, c) => F.P(u + a, h + b, v + c); // four steps, each with a face of upright packs and packs that lie before the next
        [[.42, E + .04], [.74, E - .28], [1.06, E - .6], [1.34, E - .88]].forEach(([h, v], i) => { goods.stand(s, C, 'sweets', back(F, u, h, v - .1), { w, h: .25, nx: 6, ny: 2, flip: (i + (e > 0)) & 1, part: [0, (i + (e > 0)) % 4 * .25 + .015, 1, (i + (e > 0)) % 4 * .25 + .245] }); if (i < 3) goods.lay(s, C, 'sweetsT', at(h, v + .06), { w, d: .3, tilt: .42, nx: 6, ny: 2, part: [0, i * .2, 1, i * .2 + .4] }); pane(F, u - w / 2, u + w / 2, i ? h - .09 : .03, h + .01, v + .065, { color: i ? 0xf4e23c : 0xf1f1ee }); });
        for (const k of [-1, 1]) { const x = u + k * w / 2, p = [[.03, E + .1], [.44, E + .1], [1.4, E - .9], [.03, E - .9]].map(([h, v]) => F.P(x, h, v)); s.quad(...(k > 0 ? p.slice().reverse() : p), { color: 0xe6e7e4, normal: [k * F.c, 0, -k * F.q] }); } }
    },
    // a glazed shop: frames, a white room full of goods, a bench along it
    glass(F, q, W, B, E) {
      const G = E - (q.in || .62); shell(F, W, B, E, q.tint, q.tint); row(F, W - .06, q.wares, .85, B + .05, .84); row(F, W - .06, q.wares, 1.68, B + .05, .7, { part: [0, .15, 1, 1] }); for (const e of [-1, 1]) goods.stand(s, C, q.wares, side(F, e, e * (W - .04), .85, (B + G) / 2), { w: G - B - .06, h: 1.4, nx: 3, ny: 4 });
      box(F, -W * .3, .03, B + .5, W * 1.1, .78, .42, { color: q.bench, top: C.glassesT }); pane(F, -W, W, 2.3, 3.3, G - .06, { color: q.head || 0x33383d }); s.quad(F.P(-W, .03, G), F.P(W, .03, G), F.P(W, .03, B), F.P(-W, .03, B), { color: 0xd9dcdb, normal: [0, 1, 0] });
      const n = max(2, round(W * 2 / 1.15)); for (let i = 0; i <= n; i++) { const u = -W + .05 + (W * 2 - .1) * i / n; box(F, u, .02, G, .055, 2.35, .06, { color: q.frame }); } for (const h of [.02, 2.3]) box(F, 0, h, G, W * 2 - .06, h < 1 ? .1 : .07, .06, { color: q.frame });
      if (q.mat) s.quad(F.P(-W, .03, E + .3), F.P(W, .03, E + .3), F.P(W, .03, G), F.P(-W, .03, G), { color: q.mat, normal: [0, 1, 0] });
      const e = F.e, U = z => e * (z - F.zc); if (q.trayAt) { const u = U(q.trayAt); goods.lay(s, C, q.tray, (a, b, c) => F.P(u + a, .68 + b, E - .02 + c), { w: 1.65, d: .62, tilt: .42, nx: 6, ny: 4 }); box(F, u, .1, E - .32, 1.6, .6, .56, { color: 0x2c2f33 }); }
      if (q.socks) { const u = U(q.socks); goods.lay(s, C, 'heapT', (a, b, c) => F.P(u + a, .55 + b, E + .05 + c), { w: 1.5, d: .7, tilt: .5, nx: 6, ny: 5, color: 0xc9c9cc }); goods.stand(s, C, 'socksT', back(F, u, .05, E + .06), { w: 1.5, h: .52, nx: 5, ny: 2, part: [0, 0, 1, .5] }); }
      if (q.tube) { const u = U(q.tube), p = CELLS.sols5; for (const [h, l, r, c] of [[0, .3, .33, 0x17181a], [.3, 1.35, .3, 0xf2df12]]) s.add(round8, new THREE.Matrix4().makeScale(r, l, r).setPosition(F.X(u, E + .05), F.y + h + l / 2, F.Z(u, E + .05)), { color: c }); s.add(bulb, [F.X(u, E + .05), F.y + 1.62, F.Z(u, E + .05), 0, 4.9], { color: 0xf1ead0 }); for (let i = 0; i < 4; i++) { const a = -.75 + i * .375, b = a + .375, r = .31, g = (a, h) => F.P(u + Math.sin(a) * r, h, E + .05 + Math.cos(a) * r), c = p.uv, m = k => c[0] + (c[2] - c[0]) * k; f.quad(g(a, .36), g(b, .36), g(b, 1.58), g(a, 1.58), { cell: [m(i / 4), c[1], m((i + 1) / 4), c[3]] }); } }
    },
    // a steel counter with trays of food under lamps
    food(F, q, W, B, E) {
      shell(F, W, B, E, 0x4a4844, 0x5c5a56); const w = W - .3; box(F, -.15, .02, E - .4, w * 2, .74, .85, { color: q.cloth || 0xa9adb0 }); const n = max(1, round(w * 2 / 1.7)); for (let i = 0; i < n; i++) { const a = -w - .15 + w * 2 * i / n, b = a + w * 2 / n; s.quad(F.P(a, .78, E + .03), F.P(b, .78, E + .03), F.P(b, .92, E - .8), F.P(a, .92, E - .8), { cell: C.snack, normal: [0, 1, 0] }); } pane(F, -w - .15, w - .15, .7, .8, E + .035, { color: 0xc9cdcf });
      for (let i = 0, m = max(2, round(w * 2 / .72)); i < m; i++) { const a = -w - .15 + w * 2 * i / m, c = C.snack, x = [0, .45, .72, 1], k = i % 3; pane(F, a + .04, a + w * 2 / m - .04, .12, .66, E + .032, { cell: [c[0] + (c[2] - c[0]) * x[k], c[1], c[0] + (c[2] - c[0]) * x[k + 1], c[3]], color: 0xf4ead8 }); } // pictures of the dishes on the front
      for (const h of [1.15]) { box(F, -.15, h, E - .3, w * 2, .015, .5, { color: 0xcfe0e4 }); for (const u of [-w - .13, w - .17]) box(F, u, .78, E - .08, .02, .38, .02, { color: 0xb7bcbf }); }
      row(F, W - .1, 'kitchen', .85, B + .05, .9); row(F, W - .1, 'drinks', 1.78, B + .05, .7, { part: [0, 0, 1, .75] }); goods.stand(s, C, 'drinks', back(F, W - .35, .3, B + .66), { w: .5, h: 1.35, nx: 2, ny: 3, part: [0, 0, .5, 1] }); box(F, W - .35, .02, B + .4, .55, 1.75, .5, { color: 0xe9ebea }); if (!q.plain) for (let i = 0; i < 3; i++) box(F, W - .3, .02 + i * .28, E - .3, .48, .27, .36, { color: [0x23305c, 0x1f6fa8, 0x1c4d3a][i] });
    },
    // the way into the hall behind: brass doors, a lit passage
    way(F, q, W, B, E) { shell(F, W, B, E, 0xf2f1ea, 0xb98f45); row(F, W - .5, 'packs', .4, B + .05, .92); row(F, W - .5, 'packs', 1.32, B + .05, .92); for (const e of [-1, 1]) { box(F, e * (W - .12), .02, E - .7, .1, 2.5, .1, { color: 0xc79a43 }); box(F, e * (W - .25), .02, E - .35, .05, 2.3, .7, { color: 0xb58a3a }); } box(F, 0, 2.42, E - .7, W * 2 - .1, .1, .1, { color: 0xc79a43 }); },
    // the mouth of the food alley, dark, with crates and pipes
    dark(F, q, W, B, E) { shell(F, W, B, E, 0x0d0e10, 0x2c2d2f); for (let i = 0; i < 4; i++) box(F, -W + .25, .02 + i * .34, B + .5, .45, .33, .5, { color: [0x1d4f9a, 0x2a2c30, 0x1d4f9a, 0x3a3c40][i] }); box(F, W - .1, .02, B + .7, .12, 2.9, .12, { color: 0x6d7174 }); },
    cart(F, q, W, B, E) { shell(F, W, B, E, 0x2a2826, 0x3a3835); box(F, 0, .02, E - .5, W * 2 - .1, .85, .7, { color: 0x9aa0a3, cell: C.carton }); box(F, 0, .87, E - .5, W * 2 - .2, .3, .5, { cell: C.carton }); box(F, .1, 1.17, E - .5, .4, .28, .4, { cell: C.carton }); box(F, 0, 1.8, E - .45, W * 2, .05, .8, { cell: C.carton }); },
  };
  return {
    CELLS,
    over(wall) { BANDS.forEach(q => band(q, wall)); BOARDS.forEach(board); POSTS.forEach(plates); },
    /** everything of one shop: goods and fittings into s, its printed signs into f */
    shop(F, q, W, d) { const B = -d / 2, E = d / 2; LOOK[q.look](F, q, W, B, E); if (!['dark', 'way', 'cart'].includes(q.look)) lamps(F, W, E, q); },
    signs() { for (const q of SHOPS) for (const x of q.signs || []) hung(x, q.e); },
    close() { bulb.dispose(); can.dispose(); round8.dispose(); },
  };
}
