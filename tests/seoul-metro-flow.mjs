// 서울 지하철 출입구 흐름: app-ext/subway.js scene.userData.mxSeoul(주 출구, 나머지 출구의 계단 입구)을 npc.js가 지방이 아닐 때
// regional-crowd.js createMetroFlow({ k: SEOUL_METRO_K })로 돌린다(서울 1~8호선 출구당 승객이 지방 어림의 약 3배)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const M = await import('../public/npc/regional-crowd.js');
assert.ok(M.SEOUL_METRO_K >= 2 && M.SEOUL_METRO_K <= 4);
// 같은 출구, 같은 시각에 k배 빠르게 사람이 올라옴(빌려 올 시민은 넉넉히)
const run = (k, h = 8, late, n = 600) => {
  const F = M.createMetroFlow(k ? { k, late } : {}); F.env = { h, wkEnd: false, graph: () => null, ok: () => 1, lit: () => true };
  const crowd = Array.from({ length: 400 }, (_, i) => ({ x: 500 + i, z: 500, y: 0, yaw: 0, pts: [500 + i, 500, 501 + i, 500], vi: 0, d: 1 }));
  const mx = [{ x: 0, z: 0, yaw: 0, mx: 0, mz: -2.6, y: 0 }];
  for (let i = 0; i < n; i++) {
    const up = F.stats.up;
    F.frame(0.5, i * 0.5, mx, crowd, { unseen: () => true, px: 0, pz: 0, h, wkEnd: false });
    if (F.stats.up !== up) {
      const a = crowd.find(c => c._rd === 4 && !c.ab);
      assert.ok(a && Math.hypot(a.pts[2*a.vi] - a.x, a.pts[2*a.vi+1] - a.z) > 4,
        'the first step leads out of the stair mouth');
    }
  }
  return F.stats.up;
};
const a = run(0), b = run(M.SEOUL_METRO_K);
assert.ok(a > 5 && b > a * (M.SEOUL_METRO_K - 0.6), a + ' ' + b);
// 서울 평일 0시 54분에도 막차(0시 30분)에서 내린 사람이 올라옴, 지방 어림은 닫힘
assert.equal(run(0, 0.9, undefined, 4000), 0); assert.ok(run(M.SEOUL_METRO_K, 0.9, M.SEOUL_METRO_LATE, 4000) > 0);
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), sub = fs.readFileSync(new URL('../public/app-ext/subway.js', import.meta.url), 'utf8');
assert.match(npc, /metS = m\.createMetroFlow\(\{ k: m\.SEOUL_METRO_K, late: m\.SEOUL_METRO_LATE \}\)/); assert.match(npc, /mxSN = \(scene\.userData\.mxSeoul\?\.\(\) \|\| \[\]\)\.filter/); assert.match(npc, /metS\.frame\(dt, simT, !lastRc \? mxSN : \[\]/);
assert.match(sub, /scene\.userData\.mxSeoul = \(\) => \{/);
console.log('seoul-metro-flow ok', a, b);
