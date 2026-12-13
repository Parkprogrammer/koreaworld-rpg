// night window occupancy (main thread, tests): split from night-windows.js so the worker bundle does not carry it. Re-exported there.
export const WINDOW_LIGHT_RATES = {
  noon: [0, 0, 0, 0.20], sunset: [0.48, 0.15, 0.72, 0.90],
  night: [0.20, 0.20, 0.22, 0.86], morning: [0.14, 0.06, 0.54, 0.62],
};

// 한국 시간(KST 0~24시)별 추정 점등률 곡선 [주거 기본, 주거 편차, 업무/상가 위층, 1층 상가] (실측 아님, 추정)
// 업무: 평일 저녁 ~21시까지 밝고 23시 무렵 대부분 소등(일부 야근 층 잔류), 주말은 크게 감광
// 주거: 19~22:30 피크 후 23~02시 점진 취침, 새벽 최소 점등, 06~08:30 기상
const CURVE = [
  [0, 0.22, 0.16, 0.11, 0.50], [1, 0.10, 0.10, 0.08, 0.30], [2, 0.05, 0.06, 0.06, 0.22],
  [5, 0.04, 0.05, 0.06, 0.18], [6.5, 0.15, 0.08, 0.24, 0.34], [7.5, 0.18, 0.08, 0.48, 0.58],
  [9, 0.04, 0.03, 0.18, 0.30], [10, 0, 0, 0, 0.20], [16.5, 0, 0, 0, 0.20],
  [18, 0.36, 0.14, 0.74, 0.88], [19.5, 0.54, 0.16, 0.76, 0.94], [21, 0.56, 0.16, 0.60, 0.92],
  [22.5, 0.50, 0.16, 0.28, 0.86], [23, 0.42, 0.16, 0.16, 0.78], [24, 0.22, 0.16, 0.11, 0.50],
];
// 쉬는 날(토, 일, 공휴일) 프리셋 점등률: 업무 층은 대부분 소등(windowRatesForHour weekend와 같은 식)
export const restRates = r => [r[0], r[1], +Math.min(r[2], 0.05 + r[2] * 0.22).toFixed(3), r[3]];
export function windowRatesForHour(hour, weekend = false) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  let a = CURVE[0], b = CURVE[CURVE.length - 1];
  for (let i = 1; i < CURVE.length; i++) if (h <= CURVE[i][0]) { a = CURVE[i - 1]; b = CURVE[i]; break; }
  const t = b[0] > a[0] ? (h - a[0]) / (b[0] - a[0]) : 0;
  let rb = a[1] + (b[1] - a[1]) * t, rs = a[2] + (b[2] - a[2]) * t;
  let of = a[3] + (b[3] - a[3]) * t, rt = a[4] + (b[4] - a[4]) * t;
  if (weekend) {
    of = Math.min(of, 0.05 + of * 0.22); // 주말 오피스 대부분 소등(당직,관리 층만 일부 잔류)
    if (h >= 5.5 && h <= 8.5) rb *= 0.6; // 주말 이른 아침 주거 점등 완만
  }
  return [+rb.toFixed(3), +rs.toFixed(3), +of.toFixed(3), +rt.toFixed(3)];
}

function sample(seed, bay, floor) {
  let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(floor, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) & 65535) / 65536;
}

export function windowLightProbability(kind, tod, seed, weekend = false) {
  const [base, spread, office, retail] = typeof tod === 'number' ? windowRatesForHour(tod, weekend) : (WINDOW_LIGHT_RATES[tod] ?? WINDOW_LIGHT_RATES.noon);
  if (kind === 'office') return office;
  if (kind === 'retail') return retail;
  return base + spread * sample(seed, 0, -17);
}

/** Use the building footprint vertex-average for the seed and the accumulated perimeter UV bay. */
export function isWindowLit(kind, tod, seed, bay, floor, weekend = false) {
  return sample(seed, bay, floor) < windowLightProbability(kind, tod, seed, weekend);
}
