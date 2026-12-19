// How well the game's own Seoul population (createPopulation, no research calibration) fits the observed living population.
// Usage: node research/seoulsim/game-population-fit.mjs [agents=60000]. See docs/research/frontiers/findings/2026-12-20-game-population-gap.md
const E = await import('./engine.mjs');
const CS = await import('../../scripts/lib/citizen-sim.mjs');
const inp = E.loadInputs(), W = E.world(inp), G = W.G, lp = inp.living;
const N = +process.argv[2] || 60000, P = CS.createPopulation(W.cap, { count: N, seed: 2026 });
const SEG = 5, seg = new Float32Array(5 * 14), pres = { wd: [], we: [] };
const locAt = (n, h) => { for (let k = 0; k < n; k++) { const o = k * SEG; if (h < seg[o + 1]) { const act = seg[o + 2], a = seg[o + 3], b = seg[o + 4]; if (act === CS.ACT.TRANSIT && a !== b) return (h - seg[o]) / Math.max(1e-6, seg[o + 1] - seg[o]) < .5 ? a : b; return a; } } return seg[(n - 1) * SEG + 4]; };
for (const [dt, days] of [['wd', [0, 1, 2, 3, 4]], ['we', [5, 6]]]) { const a = Array.from({ length: G }, () => new Float64Array(24)); for (const d of days) for (let i = 0; i < P.N; i++) { const n = CS.daySchedule(P, i, d, dt === 'we', seg); for (let h = 0; h < 24; h++) { const g = W.gu[locAt(n, h + .5)]; if (g >= 0) a[g][h] += 1 / days.length; } } pres[dt] = a; }
// scale: match total observed weekday 03:00 (residents)
let s3 = 0, o3 = 0; for (let g = 0; g < G; g++) { s3 += pres.wd[g][3]; o3 += lp.tot[lp.gus[g]].wd[3]; } const k = o3 / s3;
const fit = (sel) => { let se = 0, n = 0, o = 0; for (const dt of ['wd', 'we']) for (let g = 0; g < G; g++) for (let h = 0; h < 24; h++) { if (!sel(dt, h)) continue; const ob = lp.tot[lp.gus[g]][dt][h]; se += (pres[dt][g][h] * k - ob) ** 2; n++; o += ob; } return (Math.sqrt(se / n) / (o / n)).toFixed(4); };
console.log('game population', P.N, 'scale', k.toFixed(1), 'NRMSE all', fit(() => true), 'wd', fit(d => d === 'wd'), 'we', fit(d => d === 'we'), 'night 0-5', fit((d, h) => h < 6), 'wd 10-16', fit((d, h) => d === 'wd' && h >= 10 && h <= 16));
const worst = []; for (let g = 0; g < G; g++) worst.push([W.guName[g], ((pres.wd[g][3] * k / lp.tot[lp.gus[g]].wd[3] - 1) * 100).toFixed(0), ((pres.wd[g][14] * k / lp.tot[lp.gus[g]].wd[14] - 1) * 100).toFixed(0)]);
console.log('gu: 03h bias %, 14h bias %  ', worst.map(w => w.join(' ')).join(' | '));
