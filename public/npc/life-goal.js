// 일과 목표를 끝낼 수 있는 자리로 (13차 비평: 식사, 장보기, 수다 목표가 집이나 랜드마크라 도착해도 끝낼 수 없었다. 10시간 동안 0/3).
//   식사, 카페, 장보기: 그 일과 자리(집, 일터, 여가 자리) 400 m 안(없으면 1 km, 그래도 없으면 지금 자리 둘레)에서
//   그 종류의 실제 가게 가운데 지금 연 가장 가까운 곳. 가게 자료는 E 가게 안내와 같은 간판 자료
//   (signs.js signInfo, 아직 간판이 없는 청크는 streamer.shopsAt), 종류 나누기는 city-interact.json shop 정규식 (city-interact.js shopNear와 같은 규칙).
//   간판이 붙은 1, 2층 가게(E로 들어갈 수 있음)를 먼저 고르고, 간판 앞 1.5 m를 목표로 둔다. 장보기는 집을 목표로 두지 않는다.
//   거리만 보는 단순화이며 실제 단골, 가격 비교는 넣지 않았다 (추정).
import { isOpenAt } from '../lib/shop-hours.js';

const CS = 500, hyp = Math.hypot;
// 일과마다 가게 종류: 앞 묶음을 먼저, 없으면 뒤 묶음 (city-interact.js 구매 영수증이 npc-ui.js meetsPlan을 채우는 종류)
export const SHOP_KINDS = {
  lunch_local: [['food', 'noodle', 'meat', 'snack', 'chicken', 'burger'], ['conv', 'bakery']],
  cafe_break: [['cafe']],
  errand_shop: [['mart', 'grocer', 'butcher', 'side'], ['conv', 'bakery', 'flower', 'book']],
  social_chat: [['cafe']],
};
export function kindOf(re, notFood, name, cat) {
  let hit = re.find(([, r]) => !r || r.test(name));
  if (cat === 0 && notFood?.includes(hit?.[0])) hit = re.at(-1);
  return hit && (hit[1] || cat === 0 ? hit[0] : 'info');
}
// 후보 가운데 고르기 (순수 함수, node 시험): 종류 묶음 순서 > 간판(E로 들어감) > 거리
// 14차 비평: 이름은 마트, 카페여도 그 일을 할 수 없는 곳 ('신용전기.마트'가 장보기, 프린트 카페가 카페 쉬기)
export const NOT_FOR = {
  errand_shop: /전기|전자|철물|공구|조명|인테리어|컴퓨터|휴대폰|핸드폰|통신|가구|건재|자재|타일|약국|안경|세탁|부동산|문구|화장품|의류|애견|펫|자동차|부품|중고|도매|사무|인쇄/,
  cafe_break: /PC|피씨|게임|보드|만화|스터디|프린트|인쇄|키즈|애견|고양이|룸|노래|공방|갤러리|사주|타로/i,
};
NOT_FOR.social_chat = NOT_FOR.cafe_break;
NOT_FOR.lunch_local = /협회|조합|연합회|사무소|사무실|연구소|재단|법인|학원|교회|성당|센터$|협동/;
export function pickShop(list, act, ax, az, R, open = () => true) {
  const no = NOT_FOR[act];
  for (const kinds of SHOP_KINDS[act] || []) {
    let best = null, bs = Infinity;
    for (const s of list) {
      if (!kinds.includes(s.k) || no?.test(s.name)) continue;
      const d = hyp((s.x ?? s.sx) - ax, (s.z ?? s.sz) - az);
      if (d > R || !open(s)) continue;
      const sc = d + (s.sign ? 0 : 60);
      if (sc < bs) { bs = sc; best = s; }
    }
    if (best) return best;
  }
  return null;
}

export function createLifeGoals(g, ci) {
  const re = ci.shop.map(([k, r]) => [k, r && new RegExp(r, 'i')]), raw = new Map(), kc = new Map();
  const kind = (name, cat) => { const key = cat + name; let k = kc.get(key); if (k === undefined) { k = kindOf(re, ci.notFood, name, cat); if (kc.size > 5000) kc.clear(); kc.set(key, k); } return k; };
  // 반경 R 안의 가게 목록과, 아직 받는 중인 청크가 있는지
  // 14차 비평: 간판 없는 가게(청크 가게 목록에만 있음)를 목표로 두면 E로 들어갈 수 없고 옥상 엘리베이터가 E를 가져갔다 (14번 중 4번).
  //   간판이 이미 만들어진 청크의 간판 없는 가게는 목표로 두지 않는다 (아직 간판을 받는 청크의 가게는 잠시 목표로 두고, 간판이 실리면 다시 고른다. 40 m 앞까지 와도 간판이 없으면 뺀다)
  function near(x, z, R, px, pz) {
    const out = [], seen = [], built = new Set();
    let wait = false;
    for (const grp of g.streamer?.root?.children || []) for (const o of grp.children) for (const s of o.userData.signInfo || []) {
      built.add(Math.floor(s[0] / CS) + ',' + Math.floor(s[1] / CS));
      if (hyp(s[0] - x, s[1] - z) > R + 60) continue;
      seen.push(s);
      if (s[7] > 1 || hyp(s[0] - x, s[1] - z) > R) continue;
      const k = kind(s[3], s[4]);
      // 간판은 외벽에 붙어 있으므로 바깥쪽(법선)으로 1 m 나온 보도 쪽이 서는 자리 (E 안내 반경 5 m 안)
      const n = hyp(s[5], s[6]) || 1;
      out.push({ name: s[3], k, sx: s[0], sz: s[1], nx: s[5] / n, nz: s[6] / n, sign: 1 });
    }
    for (let tx = Math.floor((x - R) / CS); tx <= Math.floor((x + R) / CS); tx++) for (let tz = Math.floor((z - R) / CS); tz <= Math.floor((z + R) / CS); tz++) {
      const key = tx + ',' + tz;
      if (!raw.has(key)) {
        raw.set(key, null);
        Promise.resolve(g.streamer?.shopsAt?.(tx, tz)).then(a => raw.set(key, a || []), () => raw.set(key, []));
      }
      const rows = raw.get(key);
      if (!rows) { wait = true; continue; }
      if (built.has(key)) continue;
      for (const r of rows) {
        const name = r[4], cat = r[3];
        if (typeof name !== 'string' || hyp(r[0] - x, r[1] - z) > R) continue;
        // 같은 가게 간판이 이미 있으면 간판 쪽만. 둘레 간판이 이미 만들어졌는데 이 가게 간판이 없으면
        //   (저사양 기기는 청크마다 간판 400개까지) E로 들어갈 수 없으니 뺀다
        if (seen.some(s => hyp(s[0] - r[0], s[1] - r[1]) < (s[3] === name ? 300 : 45))) continue; // 같은 이름 간판이 둘레에 있으면 그 간판 쪽 (가게 목록과 간판 자리가 수십 m 어긋나기도 함)
        // 바로 앞(40 m)까지 와도 간판이 없으면 지하상가처럼 간판이 없는 가게라 E로 들어갈 수 없다
        if (hyp(r[0] - px, r[1] - pz) < 40) continue;
        out.push({ name, k: kind(name, cat), x: r[0], z: r[1] });
      }
    }
    while (raw.size > 96) raw.delete(raw.keys().next().value);
    return { out, wait };
  }
  // 14차 비평: 서는 자리는 간판 앞 보도. 간판 방향이 건물 안쪽을 가리키면(목표가 벽 안이라 순간이동이 몇 m 밀어냄) 반대쪽으로
  const inBldg = (x, z) => { const r = g.coll?.roofAt?.(x, z, Infinity), h = g.heightAt?.(x, z); return Number.isFinite(r) && Number.isFinite(h) && r > h + 2; };
  function stand(s) {
    if (!s.sign || s.x != null) return s;
    let d = 1.2;
    if (inBldg(s.sx + s.nx * 1.2, s.sz + s.nz * 1.2) && !inBldg(s.sx - s.nx * 1.2, s.sz - s.nz * 1.2)) d = -1.2;
    return Object.assign(s, { x: s.sx + s.nx * d, z: s.sz + s.nz * d });
  }
  const openAt = h => s => isOpenAt(s.k, h, ci, Date.now(), s.name + '@' + Math.round(s.sx ?? s.x) + ',' + Math.round(s.sz ?? s.z));
  return {
    // act의 가게 목표. 돌려줌: 가게 { name, k, x, z, sign } | null(둘레에 없음) | undefined(자료를 받는 중)
    shop(act, ax, az, h, px, pz) {
      if (!SHOP_KINDS[act]) return null;
      const op = openAt(h);
      let wait = false;
      for (const R of [400, 1000]) {
        const { out, wait: w } = near(ax, az, R, px, pz);
        const s = pickShop(out, act, ax, az, R, op);
        if (s) return stand(s);
        wait ||= w;
      }
      if (Number.isFinite(px)) {
        const { out, wait: w } = near(px, pz, 1000, px, pz);
        const s = pickShop(out, act, px, pz, 1000, op);
        if (s) return stand(s);
        wait ||= w;
      }
      return wait ? undefined : null;
    },
  };
}
