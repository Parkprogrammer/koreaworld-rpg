#!/usr/bin/env node
// Unit and integration tests for Round 10 Wave 3:
//   - Son et al. (2025) 5-layer Korean contact tracking and bounded calibration
//   - Live 17-sido / 228-sigungu demography and KEIS extinction-risk loop
//   - GET /demography HTTP route, checkpoint parity, and experiment-runner demography ATE + placebo
//   - Multi-week calibration benchmark (scripts/bench-background-sim.mjs)
//   - Strict zero-banned-punctuation hygiene

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CONTACT_LAYERS,
  SON_2025_CONTACT_TARGETS,
  classifyContactLayer,
  estimateDailyContacts,
  runSocialRound,
  aggregateSentiment,
} from '../research/seoulsim/society/social-loop.mjs';
import {
  defaultCalibrationState,
  applyCalibrationNudge,
} from '../research/seoulsim/society/simile-grounding.mjs';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import {
  EXTINCTION_THRESHOLDS,
  classifyExtinctionRisk,
  loadDemographyData,
  initDemographyState,
  stepDemographyWeek,
  summarizeDemography,
  serializeDemographyState,
  restoreDemographyState,
} from '../research/seoulsim/demography-live.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';
import { runBenchmark } from '../scripts/bench-background-sim.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function assertAllFinite(val, p = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `non-finite number at ${p}: ${val}`);
    assert.ok(!Object.is(val, -0), `negative zero at ${p}`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) assertAllFinite(val[i], `${p}[${i}]`);
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) assertAllFinite(v, `${p}.${k}`);
  }
}

async function test(name, fn) {
  await fn();
  console.log(`  ok - ${name}`);
}

console.log('Running Wave 3 demography, 5-layer contacts, and benchmark tests...');

await test('5-layer contact classification, daily estimator, and WFH/transit_strike responsiveness', () => {
  assert.deepEqual([...CONTACT_LAYERS], ['household', 'work', 'school', 'community', 'transit']);
  assert.equal(SON_2025_CONTACT_TARGETS.measuredTotalPerDay, 4.81);
  assert.equal(SON_2025_CONTACT_TARGETS.measured, true);
  assert.equal(SON_2025_CONTACT_TARGETS.layerTargetsMeasured, false);

  const a = { id: 'a1', p: { age: 34, job: '회사원', activity: 'work', fz: 3, workH: 45, commH: 1.2 }, ties: {} };
  const b = { id: 'b1', p: { age: 36, job: '회사원', activity: 'work', fz: 2, workH: 44, commH: 1.0 }, ties: {} };
  assert.equal(classifyContactLayer(a, b, 42, 10), 'work');
  assert.equal(classifyContactLayer(
    { id: 's1', p: { age: 19, job: '학생', activity: 'school' } },
    { id: 's2', p: { age: 20, job: '학생', activity: 'school' } },
    42,
    10,
  ), 'school');
  assert.equal(classifyContactLayer(
    { id: 't1', p: { age: 31, activity: 'transit' } },
    { id: 't2', p: { age: 40, activity: 'out' } },
    42,
    10,
  ), 'transit');
  assert.equal(classifyContactLayer(
    { id: 'h1', p: { age: 40, activity: 'home' } },
    { id: 'h2', p: { age: 38, activity: 'home' } },
    42,
    10,
  ), 'household');

  // Cohort estimation & policy/shock responsiveness
  const ms = new MindService();
  for (let i = 0; i < 80; i++) ms.mind(`p_${i}`);
  const round = runSocialRound(ms.hot, { t: 10, maxPairs: 40, seed: 2026 });
  assert.equal(round.estimated, true);
  assert.ok(round.pairs > 0);
  const layerSum = CONTACT_LAYERS.reduce((acc, l) => acc + round.layerCounts[l], 0);
  assert.equal(layerSum, round.pairs);
  assert.ok(round.contacts.totalPerDay > 3.5 && round.contacts.totalPerDay < 6.2, `expected totalPerDay near 4.81, got ${round.contacts.totalPerDay}`);
  assert.ok(round.contacts.tvdVsTargetShares < 0.20, `expected low TVD, got ${round.contacts.tvdVsTargetShares}`);
  assert.equal(round.contacts.measuredTotalRef.measured, true);
  assert.equal(round.contacts.layerTargetsRef.measured, false);
  assert.equal(round.sentiment.contacts.totalPerDay, round.contacts.totalPerDay);

  const baseContacts = estimateDailyContacts(ms.hot, { worldBrief: { activePolicies: { seoul: { wfh: 0.1 } } } });
  const highWfhContacts = estimateDailyContacts(ms.hot, { worldBrief: { activePolicies: { seoul: { wfh: 0.6 } } } });
  assert.ok(highWfhContacts.byLayer.work < baseContacts.byLayer.work, 'higher WFH must lower work contacts');
  assert.ok(highWfhContacts.byLayer.transit < baseContacts.byLayer.transit, 'higher WFH must lower transit contacts');

  const strikeContacts = estimateDailyContacts(ms.hot, {
    worldBrief: { activePolicies: { seoul: { wfh: 0.1 } }, shocks: [{ kind: 'transit_strike', severity: 0.8 }] },
  });
  assert.ok(strikeContacts.byLayer.transit < baseContacts.byLayer.transit, 'transit_strike must lower transit contacts');
  assert.ok(strikeContacts.byLayer.community < baseContacts.byLayer.community, 'transit_strike must lower community contacts');

  const emptySent = aggregateSentiment(new Map());
  assert.equal(emptySent.sampleCount, 0);
  assert.equal(emptySent.contacts.totalPerDay, 0);
});

await test('MindService contact calibration converges toward 4.81/day and rejects hostile {toString:1} payloads safely', () => {
  const def = defaultCalibrationState();
  assert.equal(def.contactScale, 1.0);
  for (const l of CONTACT_LAYERS) assert.equal(def.contactLayerScales[l], 1);

  // Hostile object safety (zero TypeError throws!)
  const hostile = { toString: 1, valueOf: 1 };
  const safeRes = applyCalibrationNudge(def, {
    gainK: hostile,
    contactScaleDelta: hostile,
    contactScale: hostile,
    contactLayerScales: { household: hostile, work: 999, __proto__: { polluted: true } },
    targets: { dailyContactsMean: hostile, contactsByLayer: { school: hostile } },
    observed: { dailyContactsMean: hostile, contactsByLayer: { school: hostile } },
  });
  assert.equal(safeRes.calibration.contactScale, 1.0);
  assert.ok(safeRes.calibration.contactLayerScales.work <= 1.5);
  assert.equal(({}).polluted, undefined);

  // Convergence from drifted contactScale = 1.40 toward 4.81/day
  const ms = new MindService();
  for (let i = 0; i < 60; i++) ms.mind(`cal_${i}`);
  ms.calibration.contactScale = 1.40;
  ms.calibration.contactLayerScales = { household: 1.3, work: 0.75, school: 1.3, community: 0.8, transit: 1.4 };
  ms.socialTick(12, { maxPairs: 30, seed: 7 });
  const before = ms.sentiment().contacts;
  const errBefore = Math.abs(before.totalPerDay - 4.81);
  assert.ok(errBefore > 1.0, `expected initial drifted error > 1.0, got ${errBefore}`);

  for (let k = 0; k < 8; k++) {
    ms.applyCalibration({
      gainK: 0.45,
      targets: {
        dailyContactsMean: 4.81,
        contactsByLayer: SON_2025_CONTACT_TARGETS.layerTargets,
      },
    });
  }
  const after = ms.sentiment().contacts;
  const errAfter = Math.abs(after.totalPerDay - 4.81);
  assert.ok(errAfter < 0.25, `expected calibrated error < 0.25, got ${errAfter} (total=${after.totalPerDay})`);
  assert.ok(after.tvdVsTargetShares < before.tvdVsTargetShares, 'calibrated TVD should decrease');

  const st = ms.stats();
  assert.ok(st.encountersByLayer && typeof st.encountersByLayer === 'object');
  const totalTracked = CONTACT_LAYERS.reduce((acc, l) => acc + st.encountersByLayer[l], 0);
  assert.equal(totalTracked, st.encounters);
});

await test('live 17-sido / 228-sigungu demography baseline, checkpoint round-trip, and balanced-policy improvement', () => {
  assert.equal(classifyExtinctionRisk(0.15), 4);
  assert.equal(classifyExtinctionRisk(0.20), 3);
  assert.equal(classifyExtinctionRisk(0.49), 3);
  assert.equal(classifyExtinctionRisk(0.50), 2);
  assert.equal(classifyExtinctionRisk(1.00), 1);
  assert.equal(classifyExtinctionRisk(1.50), 0);
  assert.equal(EXTINCTION_THRESHOLDS.highRisk, 0.2);

  const data = loadDemographyData(REPO_ROOT);
  const st0 = initDemographyState(data);
  const sum0 = summarizeDemography(st0);
  assertAllFinite(sum0, 'demography_w0');
  assert.equal(sum0.estimated, true);
  assert.equal(sum0.measuredBaseline.nationalTfr2024.measured, true);
  assert.equal(sum0.measuredBaseline.seoulTfr2024.measured, true);
  assert.equal(sum0.measuredBaseline.sigunguExtinctionNov2026.measured, true);
  assert.equal(sum0.nationalTfr, 0.75);
  assert.equal(sum0.seoulTfr, 0.58);
  assert.equal(sum0.age65SharePct, 20.03);
  assert.equal(sum0.sigunguAge65SharePct, 22.37);
  assert.equal(sum0.extinctionRisk.units, 228);
  assert.equal(sum0.extinctionRisk.riskUnits, 152);
  assert.equal(sum0.extinctionRisk.highRiskUnits, 70);
  assert.equal(sum0.bySido.length, 17);
  assert.equal(sum0.extinctionRisk.mostAtRisk.length, 10);

  // Baseline vs Balanced Regional Policy over 24 weeks
  const baseSt = initDemographyState(data);
  const polSt = initDemographyState(data);
  const baseCtx = { nationPolicy: { balance: 0.30, local: 0, share: { soc: 0.04, health: 0.04, welfare: 0.34, industry: 0.12 } } };
  const polCtx = { nationPolicy: { balance: 0.85, local: 0.06, share: { soc: 0.08, health: 0.08, welfare: 0.34, industry: 0.14 } } };
  for (let w = 0; w < 24; w++) {
    stepDemographyWeek(baseSt, baseCtx);
    stepDemographyWeek(polSt, polCtx);
  }
  const baseSum = summarizeDemography(baseSt);
  const polSum = summarizeDemography(polSt);
  assertAllFinite(baseSum, 'demography_base24');
  assertAllFinite(polSum, 'demography_pol24');

  assert.ok(polSum.youthRetentionIndex > baseSum.youthRetentionIndex, 'balanced policy must raise youthRetentionIndex');
  assert.ok(polSum.extinctionRisk.nonCapitalMeanRiskIndex > baseSum.extinctionRisk.nonCapitalMeanRiskIndex, 'balanced policy must raise non-capital mean riskIndex');
  assert.ok(polSum.extinctionRisk.riskUnits <= baseSum.extinctionRisk.riskUnits, 'balanced policy must reduce or slow at-risk sigungu');
  assert.ok(polSum.extinctionRisk.highRiskUnits < baseSum.extinctionRisk.highRiskUnits, 'balanced policy must reduce high-risk sigungu');

  // Checkpoint serialize/restore exact parity
  const serialized = serializeDemographyState(polSt);
  const restored = restoreDemographyState(serialized, data);
  stepDemographyWeek(polSt, polCtx);
  stepDemographyWeek(restored, polCtx);
  assert.deepEqual(summarizeDemography(restored), summarizeDemography(polSt));
});

await test('MacroEngine GET /demography HTTP route and experiment-runner demography ATE + exact +0 placebo', async () => {
  const engine = new MacroEngine({ seed: 2026 });
  engine.stepWeek(4);
  const st = engine.getState();
  assertAllFinite(st, 'macro_state');
  assert.equal(st.demography.extinctionRisk.units, 228);
  assert.equal(st.demography.estimated, true);
  assert.ok(Number.isFinite(st.directives.worldBrief.demography.nationalTfr));

  // Exact +0 placebo
  const placebo = engine.runExperiment({
    name: 'Demography Placebo',
    weeks: 8,
    calibrationMode: 'off',
    control: {},
    treatment: {},
  });
  assert.equal(placebo.ok, true);
  assert.ok(placebo.ate.demography, 'experiment-runner must expose ate.demography');
  for (const [k, v] of Object.entries(placebo.ate.demography)) {
    assert.ok(Object.is(v, 0), `placebo ate.demography.${k} must be exact +0, got ${v}`);
  }

  // Balanced policy counterfactual ATE
  const balExp = engine.runExperiment({
    name: 'Balanced Policy Demography ATE',
    weeks: 24,
    calibrationMode: 'off',
    control: {},
    treatment: {
      policy: {
        nation: { balance: 0.85, local: 0.06, share: { soc: 0.08, health: 0.08, welfare: 0.34, industry: 0.14 } },
      },
    },
  });
  assert.equal(balExp.ok, true);
  assert.ok(balExp.ate.demography.youthRetentionIndex > 0.15);
  assert.ok(balExp.ate.demography.nonCapitalMeanRiskIndex > 0.005);
  assert.ok(balExp.ate.demography.extinctionRiskUnits <= 0);
  assert.ok(balExp.ate.demography.highRiskUnits < 0);

  // HTTP GET /demography route
  const srv = await serveMacro(engine, { host: '127.0.0.1', port: 0 });
  try {
    const port = srv.server.address().port;
    const resp = await fetch(`http://127.0.0.1:${port}/demography`);
    assert.equal(resp.status, 200);
    const body = await resp.json();
    assert.equal(body.estimated, true);
    assert.equal(body.extinctionRisk.units, 228);
    assert.equal(body.bySido.length, 17);
    assert.equal(body.measuredBaseline.sigunguExtinctionNov2026.measured, true);
  } finally {
    await srv.close();
  }
});

await test('runBenchmark({ weeks: 12, minds: 40, seed: 2026 }) proves drift reduction and balanced-policy demography improvement', () => {
  const res = runBenchmark({ weeks: 12, minds: 40, seed: 2026 });
  assertAllFinite(res, 'benchmark_result');
  assert.equal(res.ok, true);
  assert.equal(res.estimated, true);
  assert.equal(res.measuredReferences.dailyContactsMean.measured, true);
  assert.equal(res.measuredReferences.contactLayerBaseline.measured, false);
  assert.ok(res.macroComparison.calibrated.meanCpiMae < res.macroComparison.uncalibrated.meanCpiMae, 'calibrated CPI MAE must be lower');
  assert.ok(res.macroComparison.calibrated.meanUnempMae < res.macroComparison.uncalibrated.meanUnempMae, 'calibrated unemployment MAE must be lower');
  assert.ok(res.mindAndContactsComparison.calibrated.contactsAbsErr < res.mindAndContactsComparison.uncalibrated.contactsAbsErr, 'calibrated daily contacts error must be lower');
  assert.ok(res.mindAndContactsComparison.calibrated.sdRatioVsRef > res.mindAndContactsComparison.uncalibrated.sdRatioVsRef, 'calibrated sdRatioVsRef must be higher');
  assert.ok(res.demographyCounterfactual.ate.youthRetentionIndex > 0, 'balanced policy must raise youthRetentionIndex');
  assert.ok(res.demographyCounterfactual.ate.nonCapitalMeanRiskIndex > 0, 'balanced policy must raise non-capital mean risk index');
});

await test('zero banned punctuation (U+2013, U+2014, U+00B7) across all Wave 3 files', () => {
  const files = [
    'research/seoulsim/demography-live.mjs',
    'research/seoulsim/society/social-loop.mjs',
    'research/seoulsim/society/simile-grounding.mjs',
    'research/seoulsim/society/mind-service.mjs',
    'research/seoulsim/data/kr-calibration-anchors.json',
    'scripts/bench-background-sim.mjs',
    'docs/research/BACKGROUND-SIM-BENCHMARK.md',
    'tests/demography-contacts-wave3.mjs',
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(txt), `banned punctuation detected in ${rel}`);
  }
});

console.log('demography-contacts-wave3 tests passed: 6/6');
