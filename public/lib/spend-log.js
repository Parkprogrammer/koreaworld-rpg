// 최근 결제 내역(카드 앱의 이용 내역처럼): 지갑에서 돈이 나간 곳과 금액을 실제 시각과 함께 최근 SPEND.max건 남긴다.
// 가게(city-interact pay: 가게 이름), 휴대폰 앱 결제(택시, 지하철, 배달 등), 고속도로 통행료, 단속 과태료가 적는다.
// 휴대폰 지갑 앱(phone.js pay)이 보여 준다. 저장: localStorage SPEND.key, [[실제 시각 ms, 아이콘, 이름, 원]]
export const SPEND = { key: 'seoulworld-rpg.spend.v1', max: 20 };
const ls = () => { try { return globalThis.localStorage; } catch { return null; } };
export function recentSpend(n = SPEND.max, L = ls()) {
  try { const a = JSON.parse(L?.getItem(SPEND.key) || '[]'); return Array.isArray(a) ? a.filter(r => Array.isArray(r) && r[3] > 0).slice(0, n) : []; } catch { return []; }
}
export function logSpend(icon, name, won, t = Date.now(), L = ls()) {
  if (!(won > 0) || !L) return false;
  const a = recentSpend(SPEND.max, L); a.unshift([t, String(icon || '💳').slice(0, 4), String(name || '').slice(0, 40), Math.round(won)]);
  try { L.setItem(SPEND.key, JSON.stringify(a.slice(0, SPEND.max))); return true; } catch { return false; }
}
