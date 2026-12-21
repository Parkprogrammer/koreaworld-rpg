import { bedHour, sleepPeriod } from '../../public/npc/daily-life.js';

// Wake times can be absent and bedtime can fall outside a home slot.
// Split a home slot at every boundary used by sleepPeriod, including after midnight.
export function sleepHours(c, plan) {
  const n = c.plan === plan ? c : { ...c, plan }, bed = bedHour(n);
  let total = 0;
  for (const row of plan) {
    if (row[2] !== 'home_rest') continue;
    const cuts = [row[0], ...[bed - 24, 7, 15, bed].filter(h => row[0] < h && h < row[1]), row[1]];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      if (sleepPeriod(n, row, (a + b) / 2)) total += b - a;
    }
  }
  return total;
}
