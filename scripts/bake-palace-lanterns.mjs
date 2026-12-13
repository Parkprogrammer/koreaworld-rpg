// 궁궐 히어로 밤 등 자리 굽기: public/data/landmarks-meta.json coll(전각 다각형) + world-static heroLandmarks 자리 → public/props/palace-lanterns-data.js
// [gpu-a shots-1214-h 수원 2] 화성행궁이 20시에 어두움: 전각 앞뒤로 낮은 등 기둥(public/props/heritage-sites.js lanternSteps가 그림, 밤 발광)
// 전각 = 높이 h ≥ 5 m이고 넓이 ≥ 60 m²인 다각형. 길이 ≥ 6 m인 변마다 가운데에서 바깥으로 OUT m(다각형 가운데 반대쪽),
//   다른 다각형 안이거나 다각형 변 0.8 m 안이면 뺌, 이미 둔 등 SEP m 안이면 뺌. 좌표 = 세계 x, z(0.1 m 반올림). 절차적 자리(실측 등 위치 아님)
// 사용: node scripts/bake-palace-lanterns.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), OUT_F = path.join(ROOT, 'public/props/palace-lanterns-data.js'), CHECK = process.argv.includes('--check');
export const IDS = ['palace-kr-hwaseong-haenggung'], OUT = 1.8, SEP = 4;
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')), LM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), 'utf8'));
const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const area = P => Math.abs(P.reduce((a, [x, z], i) => { const [x2, z2] = P[(i + 1) % P.length]; return a + x * z2 - x2 * z; }, 0)) / 2;
const sites = [];
for (const id of IDS) {
  const l = ws.heroLandmarks.find(q => q.id === id), m = LM.meta.find(q => q.id === id);
  if (!l || !m?.coll) throw new Error('[palace-lanterns] missing ' + id);
  const ex = (l.lon - O.lon) * O.kx, ez = -(l.lat - O.lat) * O.kz, c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), sc = m.scale || 1;
  const polys = m.coll.map(q => ({ h: q.h ?? l.h, P: q.pts.map(([x, z]) => [ex + (x * c + z * s) * sc, ez + (-x * s + z * c) * sc]) }));
  const pts = [];
  for (const { h, P } of polys) {
    if (h < 5 || area(P) < 60) continue;
    const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cz = P.reduce((a, q) => a + q[1], 0) / P.length;
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (L < 6) continue;
      let nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
      const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const x = mx + nx * OUT, z = mz + nz * OUT;
      if (polys.some(q => inP(x, z, q.P) || q.P.some((p, k) => segD(x, z, p, q.P[(k + 1) % q.P.length]) < 0.8))) continue;
      if (pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < SEP)) continue;
      pts.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
    }
  }
  sites.push([id, pts]);
}
const body = `// 자동 생성: node scripts/bake-palace-lanterns.mjs (손으로 고치지 않음). 궁궐 히어로 전각 둘레 밤 등 자리 [세계 x, z], 절차적(실측 아님)\nexport const PALACE_LANTERNS = ${JSON.stringify(sites)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT_F) ? fs.readFileSync(OUT_F, 'utf8') : ''; if (cur !== body) { console.error('[palace-lanterns] --check: public/props/palace-lanterns-data.js is stale'); process.exit(1); } console.log('[palace-lanterns] --check ok'); }
else { fs.writeFileSync(OUT_F, body); console.log('[palace-lanterns]', sites.map(([id, p]) => `${id}: ${p.length}`).join(', ')); }
