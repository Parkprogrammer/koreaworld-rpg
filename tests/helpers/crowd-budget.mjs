// Frame budget for the near citizens (public/npc/npc.js update, the far crowd taken out) in the crowd tests.
// Wall-clock on shared machines: the same commit and the same street measured 0.5 to 1.6 ms from one run to the
// next on a 4-core container, with every citizen in the same place (fixed clock and random, December 2026), and
// 0.6 to 1.12 ms on the Full regression runner. A 1 ms gate failed on machine speed, not on code, so the gate is
// 2 ms: it still catches a doubled cost.
export const CITIZEN_MS = 2;
// The far crowd (public/npc/ambient-crowd.js) has its own budget for the same reason: Seomyeon on a Saturday at
// 14:00 measured .70 to .96 ms on the runner and in the container from run to run. It was .7 ms, now 1.4 ms.
export const AMBIENT_MS = 1.4;
