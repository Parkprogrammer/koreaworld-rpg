// Unit and HTTP tests for PIANO-inspired 4-module Cognitive Controller, Dynamic Re-planning,
// Per-Topic Adaptive Variance-Floor Recovery, Compact Cold Persistence, and Wave 3 Ablations.
// Pure Node 22 ESM, zero external deps.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CIVIC_ROLES,
  CIVIC_NORMS,
  COGNITIVE_GOALS,
  createCognitiveState,
  serializeCognitiveState,
  arbitrateGoals,
  evaluateRoleAndNorms,
  diffuseCivicNorms,
  buildDailyPlan,
  evaluateDynamicReplan,
  selectCognitiveFocus,
  stepCitizenCognitionSync,
  stepCitizenCognition,
  inspectCitizenCognition,
  aggregateCognition,
} from '../research/seoulsim/society/cognitive-controller.mjs';
import { MindService, PooledBrain, serve } from '../research/seoulsim/society/mind-service.mjs';
import {
  defaultCalibrationState,
  applyCalibrationNudge,
  restoreTopicDispersion,
  runCitizenPanel,
} from '../research/seoulsim/society/simile-grounding.mjs';
import { CONTACT_LAYERS, TOPIC_IDS, initMindOpinions } from '../research/seoulsim/society/social-loop.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const t0 = performance.now();
const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function mkTmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function actHours(plan) {
  const totals = {};
  for (const item of plan) {
    totals[item.act] = (totals[item.act] || 0) + (item.e - item.s);
  }
  return totals;
}

function assertNoNegZero(obj, label) {
  const stack = [[obj, label]];
  while (stack.length) {
    const [cur, loc] = stack.pop();
    if (typeof cur === 'number') {
      assert.ok(!Object.is(cur, -0), `found -0 at ${loc}`);
      assert.ok(Number.isFinite(cur), `found non-finite number at ${loc}`);
    } else if (Array.isArray(cur)) {
      for (let i = 0; i < cur.length; i++) stack.push([cur[i], `${loc}[${i}]`]);
    } else if (cur && typeof cur === 'object') {
      for (const [k, v] of Object.entries(cur)) stack.push([v, `${loc}.${k}`]);
    }
  }
}

// 1. Determinism and Goal Arbitration responsiveness (Module 1)
{
  const ms1 = new MindService({ hot: 32 });
  const ms2 = new MindService({ hot: 32 });
  const m1 = ms1.mind('det:1', { age: 34, job: '회사원', inc: 280, commH: 1.4, workH: 52, fz: 1 });
  const m2 = ms2.mind('det:1', { age: 34, job: '회사원', inc: 280, commH: 1.4, workH: 52, fz: 1 });
  const r1 = stepCitizenCognitionSync(m1, { gameDay: 3, cpiYoY: 4.5, unemployment: 5.0 }, 78);
  const r2 = stepCitizenCognitionSync(m2, { gameDay: 3, cpiYoY: 4.5, unemployment: 5.0 }, 78);
  assert.deepEqual(r1, r2, 'PIANO sync step must be strictly deterministic');
  assert.equal(r1.estimated, true);
  assert.equal(r1.activeGoal, 'income_security', 'low income + high CPI/unemployment must elevate income_security');
  assertNoNegZero(r1, 'stepCitizenCognitionSync');

  // Lonely single household -> social_belonging
  const lonelyMind = ms1.mind('goal:lonely', { age: 40, job: '회사원', inc: 520, fz: 1, workH: 38, commH: 0.4 });
  lonelyMind.psyche = { ...lonelyMind.psyche, lonely: true, stress: false, sit: 'lonely', jeong: 78, b5: { O: 0.5, C: 0.4, E: 0.85, A: 0.6, N: 0.4 } };
  const gLonely = arbitrateGoals(lonelyMind, { gameDay: 4, cpiYoY: 2.1, unemployment: 3.1, seoulSat: 65 });
  assert.equal(gLonely.activeGoal, 'social_belonging', `expected social_belonging, got ${gLonely.activeGoal}`);

  // High stress + heatwave -> rest_recovery or civic_engagement, and rest_recovery score jumps on heatwave
  const tiredMind = ms1.mind('goal:tired', { age: 45, job: '회사원', inc: 600, fz: 2, workH: 56, commH: 1.8 });
  tiredMind.psyche = { ...tiredMind.psyche, stress: true, src: 'work', lonely: false, na: 7, b5: { O: 0.4, C: 0.4, E: 0.4, A: 0.4, N: 0.7 } };
  const gClear = arbitrateGoals(tiredMind, { gameDay: 5, weather: 'clear' });
  const gHeat = arbitrateGoals(tiredMind, { gameDay: 5, weather: 'heat', heatwave: true });
  assert.ok(gHeat.goalScores.rest_recovery > gClear.goalScores.rest_recovery, 'heatwave must raise rest_recovery urgency');
  assert.equal(gHeat.activeGoal, 'rest_recovery');
}

// 2. Social Awareness, All 6 Emergent Civic Roles, and Bounded 5-Layer Norm Diffusion (Module 2)
{
  const ms = new MindService({ hot: 64 });
  const roleSeeds = [
    {
      id: 'role:neighbor',
      profile: { age: 44, job: '회사원', inc: 480, commH: 0.3, fz: 2 },
      patch: m => {
        m.ties = { a: 1, b: 1, c: 1, d: 1, e: 1 };
        m.psyche = { ...m.psyche, jeong: 92, b5: { O: 0.4, C: 0.5, E: 0.75, A: 0.92, N: 0.2 } };
        m.cognitive.norms = { mutual_aid: 0.90, senior_check_in: 0.40, heat_safety: 0.40, transit_etiquette: 0.30, shop_solidarity: 0.35 };
      },
      wb: { weather: 'rain' },
      expected: 'neighbor_helper',
    },
    {
      id: 'role:merchant',
      profile: { age: 48, job: '자영업', inc: 340, commH: 0.2, fz: 2 },
      patch: m => {
        m.opinions.local = 0.8;
        m.cognitive.norms = { mutual_aid: 0.35, senior_check_in: 0.30, heat_safety: 0.35, transit_etiquette: 0.30, shop_solidarity: 0.88 };
      },
      wb: { weather: 'clear' },
      expected: 'merchant_advocate',
    },
    {
      id: 'role:commuter',
      profile: { age: 39, job: '회사원', inc: 520, commH: 1.8, fz: 2 },
      patch: m => {
        m.opinions.wfh = 0.75;
        m.cognitive.norms = { mutual_aid: 0.30, senior_check_in: 0.30, heat_safety: 0.30, transit_etiquette: 0.88, shop_solidarity: 0.30 };
      },
      wb: { transitStrike: true },
      expected: 'commuter_voice',
    },
    {
      id: 'role:youth',
      profile: { age: 22, job: '학생', inc: 180, commH: 0.4, fz: 1 },
      patch: m => {
        m.opinions.jobs = 0.85;
        m.psyche = { ...m.psyche, b5: { O: 0.90, C: 0.5, E: 0.7, A: 0.5, N: 0.3 } };
        m.cognitive.norms = { mutual_aid: 0.35, senior_check_in: 0.25, heat_safety: 0.30, transit_etiquette: 0.35, shop_solidarity: 0.30 };
      },
      wb: { weather: 'clear' },
      expected: 'youth_planner',
    },
    {
      id: 'role:senior',
      profile: { age: 69, job: '은퇴', inc: 250, commH: 0.1, fz: 3 },
      patch: m => {
        m.cognitive.norms = { mutual_aid: 0.35, senior_check_in: 0.90, heat_safety: 0.85, transit_etiquette: 0.25, shop_solidarity: 0.30 };
      },
      wb: { weather: 'heat', heatwave: true },
      expected: 'senior_care_ally',
    },
    {
      id: 'role:quiet',
      profile: { age: 46, job: '회사원', inc: 560, commH: 0.2, fz: 1 },
      patch: m => {
        m.ties = {};
        m.psyche = { ...m.psyche, jeong: 25, b5: { O: 0.25, C: 0.6, E: 0.08, A: 0.25, N: 0.4 } };
        m.cognitive.norms = { mutual_aid: 0.22, senior_check_in: 0.20, heat_safety: 0.22, transit_etiquette: 0.22, shop_solidarity: 0.20 };
      },
      wb: { weather: 'clear' },
      expected: 'quiet_observer',
    },
  ];

  const observedRoles = new Set();
  for (const spec of roleSeeds) {
    const m = ms.mind(spec.id, spec.profile);
    spec.patch(m);
    const res = evaluateRoleAndNorms(m, spec.wb, { ignoreHysteresis: true });
    assert.equal(res.role, spec.expected, `expected ${spec.expected} for ${spec.id}, got ${res.role}`);
    observedRoles.add(res.role);
  }
  assert.equal(observedRoles.size, CIVIC_ROLES.length, 'all 6 civic roles must emerge across diverse citizen profiles');

  // Bounded civic norm diffusion across all 5 layers
  const ma = ms.mind('diff:a', { age: 40, job: '회사원', commH: 1.2 });
  const mb = ms.mind('diff:b', { age: 62, job: '간호사', commH: 0.5 });
  ma.cognitive.norms = { mutual_aid: 0.20, senior_check_in: 0.20, heat_safety: 0.20, transit_etiquette: 0.20, shop_solidarity: 0.20 };
  mb.cognitive.norms = { mutual_aid: 0.88, senior_check_in: 0.88, heat_safety: 0.88, transit_etiquette: 0.88, shop_solidarity: 0.88 };
  for (const layer of CONTACT_LAYERS) {
    const dRes = diffuseCivicNorms(ma, mb, layer, 12, 7, { worldBrief: { heatwave: true, transitStrike: true } });
    assert.equal(dRes.updated, true, `diffusion on layer ${layer} should update norms`);
    for (const k of CIVIC_NORMS) {
      assert.ok(ma.cognitive.norms[k] >= 0.05 && ma.cognitive.norms[k] <= 0.95);
      assert.ok(mb.cognitive.norms[k] >= 0.05 && mb.cognitive.norms[k] <= 0.95);
    }
  }
  assert.ok(ma.cognitive.norms.mutual_aid > 0.20, 'low-norm citizen should move upward via encounters');
  assert.ok(ma.cognitive.normSpreadCount > 0, 'normSpreadCount must increment on norm diffusion');
}

// 3. Dynamic Re-planning, Fixed Time-Block Invariance, Trigger Deduplication, and Reflection Trigger (Module 3)
{
  const ms = new MindService({ hot: 32, reflectThreshold: 4, l2Threshold: 2 });
  const worker = ms.mind('plan:worker', { age: 35, job: '회사원', commH: 1.2, workH: 45 });
  const basePlan = buildDailyPlan(worker, { gameDay: 1, weekend: false });
  const baseActTotals = actHours(basePlan);
  const sumHours = Object.values(baseActTotals).reduce((a, b) => a + b, 0);
  assert.equal(sumHours, 24, 'daily plan must span exact 24 hours');

  // Heatwave shock on weekday
  ms.applyWorldBrief({ gameDay: 1, weekend: false, weather: 'heat', heatwave: true, topNewsKo: '폭염 경보 발령' });
  const afterHeat = worker.cognitive.replanCount;
  assert.equal(afterHeat, 1, 'heatwave brief should trigger exactly 1 replan');
  assert.deepEqual(actHours(worker.cognitive.dailyPlan), baseActTotals, 'fixed demographic act hours MUST NOT mutate on heatwave replan');

  // Repeating identical brief on the same day must NOT double-count replanCount
  ms.applyWorldBrief({ gameDay: 1, weekend: false, weather: 'heat', heatwave: true, topNewsKo: '폭염 경보 발령' });
  assert.equal(worker.cognitive.replanCount, 1, 'duplicate brief on same day must not double-count replanCount');

  // Transit strike on same day triggers transit intention update without changing transit hours
  ms.applyWorldBrief({ gameDay: 1, weekend: false, weather: 'clear', transitStrike: true, topNewsKo: '대중교통 파업 차질' });
  assert.equal(worker.cognitive.replanCount, 2, 'transit_strike should trigger a second distinct replan');
  assert.deepEqual(actHours(worker.cognitive.dailyPlan), baseActTotals, 'fixed demographic act hours MUST NOT mutate on transit_strike replan');
  assert.ok(
    worker.cognitive.dailyPlan.some(x => x.act === 'transit' && x.replanned),
    'transit_strike should update a transit slot intention',
  );

  // Weather rain on next day triggers weather_rain replan
  ms.applyWorldBrief({ gameDay: 2, weekend: false, weather: 'rain', topNewsKo: '집중호우 주의보' });
  assert.equal(worker.cognitive.replanCount, 3, 'rain shock on day 2 should trigger weather_rain replan');
  assert.deepEqual(actHours(worker.cognitive.dailyPlan), baseActTotals, 'fixed demographic act hours MUST NOT mutate on rain replan');

  // High-importance L1/L2 reflection triggers reflection replan
  const beforeReflCount = worker.cognitive.replanCount;
  worker.reflectionTree.nodes.push({
    id: 'l2:test_social_1',
    level: 2,
    t: 52,
    theme: 'social',
    text: '이웃과의 교류가 삶의 안정에 중요하다',
    importance: 8,
    evidenceIds: [],
    evidenceNodeIds: [],
  });
  const stepAfterRefl = stepCitizenCognitionSync(worker, { gameDay: 2, weekend: false, weather: 'clear' }, 52);
  assert.equal(stepAfterRefl.replanCount, beforeReflCount + 1, 'high-importance L2 reflection should trigger replan');
  assert.deepEqual(actHours(worker.cognitive.dailyPlan), baseActTotals, 'fixed demographic act hours MUST NOT mutate on reflection replan');

  // Calling again with same reflection node does not double-count
  const stepDupRefl = stepCitizenCognitionSync(worker, { gameDay: 2, weekend: false, weather: 'clear' }, 53);
  assert.equal(stepDupRefl.replanCount, beforeReflCount + 1, 'same reflection node must not double-count replanCount');
}

// 4. Optional PooledBrain + mock LLMBrain hook (scrubs banned punct + falls back on bad JSON)
{
  let llmCalls = 0;
  const mockLlm = {
    name: 'mock-llm',
    failures: 0,
    async ask(kind, _key, _messages, fallback, check) {
      llmCalls++;
      if (kind === 'cognition_plan') {
        const cand = { what: '무더위쉼터\u2014이웃 안부\u00b7확인' };
        return check(cand) ? cand : fallback();
      }
      if (kind === 'cognition_focus') {
        // Return invalid shape on first call to verify fallback path, valid on second
        if (llmCalls === 2) {
          const bad = { wrong: 123 };
          return check(bad) ? bad : fallback();
        }
        const cand = { actionIntent: '실내\u2013쉼터 이동', thought: '더위 피해\u2014안부 챙기자' };
        return check(cand) ? cand : fallback();
      }
      return fallback();
    },
  };
  const pooled = new PooledBrain(mockLlm, { concurrency: 4 });
  const ms = new MindService({ hot: 16, brain: pooled });
  const m = ms.mind('llm:1', { age: 66, job: '은퇴' });

  const step1 = await stepCitizenCognition(m, { gameDay: 4, weather: 'heat', heatwave: true }, 100, {}, pooled);
  assert.ok(llmCalls >= 2, 'non-rule PooledBrain should be invoked for plan and focus');
  assert.ok(!BANNED_PUNCT_RE.test(step1.lastPlanSummary), 'LLM plan summary must scrub banned punctuation');
  assert.ok(!BANNED_PUNCT_RE.test(step1.thought), 'LLM thought must scrub banned punctuation');
  assert.ok(step1.lastPlanSummary.includes('무더위쉼터,이웃 안부,확인'), 'LLM plan rewrite should be scrubbed and applied');

  // Second call on new hour exercises valid cognition_focus LLM override + punctuation scrub
  const focus2 = await selectCognitiveFocus(m, { gameDay: 4, weather: 'heat', heatwave: true }, 105, [], '이웃 중시', pooled);
  assert.ok(!BANNED_PUNCT_RE.test(focus2.actionIntent));
  assert.ok(!BANNED_PUNCT_RE.test(focus2.thought));
  assert.equal(focus2.actionIntent, '실내,쉼터 이동');
}

// 5. Compact minds-cold.jsonl persistence, legacy checkpoint backward compat, and hostile key sanitization
{
  const dir = mkTmpDir('cog-cold-');
  const ckpt = path.join(dir, 'minds-cold.jsonl');
  try {
    const ms1 = new MindService({ hot: 16, stateFile: ckpt });
    const m = ms1.mind('persist:1', { age: 58, job: '자영업', inc: 310 });
    ms1.applyWorldBrief({ gameDay: 7, weather: 'heat', heatwave: true, topNewsKo: '폭염 특보' });
    await ms1.tick(170, ['persist:1']);
    const savedBefore = serializeCognitiveState(m.cognitive);
    assert.ok(savedBefore.replanCount >= 1);
    const saveRes = ms1.save(ckpt);
    assert.equal(saveRes.ok, true);

    const rawLine = fs.readFileSync(ckpt, 'utf8').trim();
    assert.ok(!BANNED_PUNCT_RE.test(rawLine), 'serialized cold JSONL must have zero banned punctuation');
    const [, rec] = JSON.parse(rawLine);
    assert.ok(rec.cog && typeof rec.cog === 'object', 'minds-cold.jsonl record must include compact cog');
    assert.equal(rec.cog.dailyPlan, undefined, 'full 24-hour dailyPlan array must NOT be serialized into cold storage');
    assert.ok(JSON.stringify(rec.cog).length < 400, `cog payload should be compact (<400 B), got ${JSON.stringify(rec.cog).length}`);

    // Append legacy line without cog + hostile line with prototype-polluting keys & NaN norms
    const legacyLine = JSON.stringify(['legacy:1', { mood: 0.25, mem: [[1, '옛날 기억', 'obs', [], 4]] }]);
    const hostileLine =
      '["hostile:1",{"mood":0.1,"cog":{"role":"__proto__","activeGoal":"bad_goal","replanCount":-9,"lastPlanSummary":"계획\\u2014테스트","norms":{"__proto__":99,"mutual_aid":"NaN","heat_safety":999}}}]';
    fs.appendFileSync(ckpt, legacyLine + '\n' + hostileLine + '\n', 'utf8');

    const ms2 = new MindService({ hot: 16 });
    const loadRes = ms2.load(ckpt);
    assert.equal(loadRes.loaded, 3);

    const restored = ms2.mind('persist:1', { age: 58, job: '자영업', inc: 310 });
    assert.equal(restored.cognitive.role, savedBefore.role);
    assert.equal(restored.cognitive.activeGoal, savedBefore.activeGoal);
    assert.equal(restored.cognitive.replanCount, savedBefore.replanCount);
    assert.equal(restored.cognitive.lastPlanSummary, savedBefore.lastPlanSummary);
    assert.deepEqual(restored.cognitive.norms, savedBefore.norms);

    const legacy = ms2.mind('legacy:1');
    assert.ok(CIVIC_ROLES.includes(legacy.cognitive.role), 'legacy cold mind without cog must hydrate cleanly');
    assert.ok(COGNITIVE_GOALS.includes(legacy.cognitive.activeGoal));

    const hostile = ms2.mind('hostile:1');
    assert.ok(CIVIC_ROLES.includes(hostile.cognitive.role), 'invalid role must be sanitized');
    assert.ok(COGNITIVE_GOALS.includes(hostile.cognitive.activeGoal), 'invalid goal must be sanitized');
    assert.equal(hostile.cognitive.replanCount, 0, 'negative replanCount must clamp to 0');
    assert.ok(!BANNED_PUNCT_RE.test(hostile.cognitive.lastPlanSummary), 'banned punct in saved summary must be scrubbed');
    assert.ok(hostile.cognitive.norms.heat_safety <= 0.95 && hostile.cognitive.norms.heat_safety >= 0.05);
    assert.equal(({}).polluted, undefined, 'prototype must not be polluted');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// 6. Per-Topic Adaptive Variance-Floor Recovery (single collapsed topic, boundary mean clamp, total collapse, test-retest)
{
  const defCal = defaultCalibrationState();
  assert.equal(defCal.opinionTopicFloor, 0.18);
  const nudged = applyCalibrationNudge(defCal, { opinionTopicFloor: 0.22 });
  assert.equal(nudged.calibration.opinionTopicFloor, 0.22);

  const ms = new MindService({ hot: 120 });
  for (let i = 0; i < 60; i++) ms.mind(`vf:${i}`);
  const minds = [...ms.hot.values()];

  // Collapse single topic `jobs` to SD ~ 0.13 around mean 0.12
  for (let i = 0; i < minds.length; i++) {
    minds[i].opinions.jobs = Number((0.12 + 0.13 * (i % 2 === 0 ? 1 : -1)).toFixed(4));
  }
  // Collapse `tax` near upper boundary mean = 0.85, SD ~ 0.06 (maxFeasibleSd = sqrt(1 - 0.85^2) = 0.5268)
  for (let i = 0; i < minds.length; i++) {
    minds[i].opinions.tax = Number((0.85 + 0.06 * (i % 2 === 0 ? 1 : -1)).toFixed(4));
  }
  // Total collapse on `local` (SD = 0, mean = -0.2)
  for (const m of minds) m.opinions.local = -0.2;

  const panelBefore = runCitizenPanel(ms.hot, { maxSample: 60, seed: 2026 });
  assert.equal(panelBefore.diversity.modeCollapseRisk, 'high', 'collapsed topics must start at high modeCollapseRisk');

  const calRes = ms.applyCalibration({ varianceFloor: 0.32, opinionTopicFloor: 0.18 });
  assert.equal(calRes.antiCollapseApplied.triggered, true);
  assert.ok(calRes.antiCollapseApplied.floorTopicsCount >= 3);
  assertNoNegZero(calRes.antiCollapseApplied, 'antiCollapseApplied');

  const jobsInfo = calRes.antiCollapseApplied.topics.find(x => x.topic === 'jobs');
  const taxInfo = calRes.antiCollapseApplied.topics.find(x => x.topic === 'tax');
  const localInfo = calRes.antiCollapseApplied.topics.find(x => x.topic === 'local');

  assert.ok(jobsInfo && jobsInfo.floorTriggered === true);
  assert.ok(jobsInfo.scale <= 1.15, `Tier 1 scale must stay <= 1.15, got ${jobsInfo.scale}`);
  assert.ok(jobsInfo.sdAfter >= 0.18, `jobs SD must recover >= 0.18, got ${jobsInfo.sdAfter}`);
  assert.ok(Math.abs(jobsInfo.meanAfter - jobsInfo.meanBefore) < 0.01, `jobs mean drift too large: ${jobsInfo.meanBefore} -> ${jobsInfo.meanAfter}`);

  assert.ok(taxInfo && taxInfo.floorTriggered === true);
  assert.ok(taxInfo.clampedCount > 0, 'extreme mean=0.85 should exercise [-1, 1] clamp + water-filling');
  assert.ok(taxInfo.sdAfter > 0.14, `boundary tax SD should recover substantially on cycle 1, got ${taxInfo.sdAfter}`);
  assert.ok(Math.abs(taxInfo.meanAfter - 0.85) < 0.01, `boundary tax mean preserved via water-filling: ${taxInfo.meanAfter}`);
  for (const m of minds) {
    for (const k of TOPIC_IDS) {
      assert.ok(m.opinions[k] >= -1 && m.opinions[k] <= 1, `opinion ${k} out of [-1, 1]`);
    }
  }

  assert.ok(localInfo && localInfo.sdBefore === 0 && localInfo.sdAfter >= 0.179, `total collapse local SD recovered: ${localInfo.sdAfter}`);
  assert.ok(Math.abs(localInfo.meanAfter - (-0.2)) < 0.01, `local mean preserved: ${localInfo.meanAfter}`);

  // Second cycle finishes lifting even the extreme boundary-clamped topic (mean=0.85) above 0.18
  const calRes2 = ms.applyCalibration({ varianceFloor: 0.32, opinionTopicFloor: 0.18 });
  const taxInfo2 = calRes2.antiCollapseApplied.topics.find(x => x.topic === 'tax');
  assert.ok(taxInfo2 && taxInfo2.sdAfter >= 0.18, `boundary tax SD must reach >= 0.18 by cycle 2, got ${taxInfo2?.sdAfter}`);
  assert.ok(Math.abs(taxInfo2.meanAfter - 0.85) < 0.01, `boundary tax mean still preserved on cycle 2: ${taxInfo2.meanAfter}`);

  const panelAfter = runCitizenPanel(ms.hot, { maxSample: 60, seed: 2026 });
  assert.ok(panelAfter.diversity.minOpinionSd >= 0.18, `minOpinionSd must be >= 0.18, got ${panelAfter.diversity.minOpinionSd}`);
  assert.ok(
    panelAfter.diversity.modeCollapseRisk === 'low' || panelAfter.diversity.modeCollapseRisk === 'medium',
    `modeCollapseRisk should drop to low/medium, got ${panelAfter.diversity.modeCollapseRisk}`,
  );
  assert.ok(
    panelAfter.diversity.testRetestConsistency >= 0.55,
    `testRetestConsistency preserved: ${panelAfter.diversity.testRetestConsistency}`,
  );
}

// 7. Wave 3 Ablation Flags (no_dialogue_or_norms, no_variance_floor, no_contact_calib, no_reflection_tree)
{
  // no_dialogue_or_norms: exact 0 opinionUpdates, 0 newsSpreads, 0 normUpdates while preserving contacts
  const msNoDlg = new MindService({ hot: 32, ablation: ['no_dialogue_or_norms'] });
  for (let i = 0; i < 12; i++) msNoDlg.mind(`ab:${i}`);
  msNoDlg.applyWorldBrief({ gameDay: 1, topNewsKo: '물가 상승 뉴스' });
  const beforeOps = JSON.stringify([...msNoDlg.hot.values()].map(m => m.opinions));
  const beforeNorms = JSON.stringify([...msNoDlg.hot.values()].map(m => m.cognitive.norms));
  const sRes = msNoDlg.socialTick(10, { maxPairs: 6, seed: 11 });
  assert.ok(sRes.pairs > 0, 'encounters and layer tracking stay active under no_dialogue_or_norms');
  assert.equal(sRes.opinionUpdates, 0, 'no_dialogue_or_norms must yield 0 opinionUpdates');
  assert.equal(sRes.newsSpreads, 0, 'no_dialogue_or_norms must yield 0 newsSpreads');
  assert.equal(sRes.normUpdates, 0, 'no_dialogue_or_norms must yield 0 normUpdates');
  assert.equal(JSON.stringify([...msNoDlg.hot.values()].map(m => m.opinions)), beforeOps);
  assert.equal(JSON.stringify([...msNoDlg.hot.values()].map(m => m.cognitive.norms)), beforeNorms);

  // no_variance_floor: restoreTopicDispersion disabled, collapsed SD unchanged
  const msNoVf = new MindService({ hot: 32, ablation: { varianceFloor: false } });
  for (let i = 0; i < 12; i++) {
    const m = msNoVf.mind(`nvf:${i}`);
    m.opinions.jobs = 0.1;
  }
  const calNoVf = msNoVf.applyCalibration({ varianceFloor: 0.45 });
  assert.equal(calNoVf.antiCollapseApplied.disabled, true);
  assert.equal(calNoVf.antiCollapseApplied.triggered, false);
  for (const m of msNoVf.hot.values()) assert.equal(m.opinions.jobs, 0.1);

  // no_contact_calib: contactScale & contactLayerScales remain unchanged
  const msNoCc = new MindService({ hot: 32, ablation: ['no_contact_calib'] });
  for (let i = 0; i < 12; i++) msNoCc.mind(`ncc:${i}`);
  msNoCc.calibration.contactScale = 1.35;
  const calNoCc = msNoCc.applyCalibration({ targets: { dailyContactsMean: 4.81 } });
  assert.equal(calNoCc.calibration.contactScale, 1.35);
  assert.equal(calNoCc.applied.contactScale, 0);

  // no_reflection_tree: no L1/L2 reflections synthesized
  const msNoRt = new MindService({ hot: 16, reflectThreshold: 3, ablation: ['no_reflection_tree'] });
  for (let i = 0; i < 6; i++) msNoRt.observe('nrt:0', i + 1, '이웃과 대화했다', 'social', ['nrt:1'], 6);
  const rRes = await msNoRt.reflectMind('nrt:0', { t: 10, force: true, forceL2: true });
  assert.equal(rRes.ablated, true);
  assert.equal(rRes.reflectedL1, 0);
  assert.equal(rRes.reflectedL2, 0);
  assert.equal(rRes.tree.levels.l1Count, 0);
  assert.equal(rRes.tree.levels.l2Count, 0);
}

// 8. Live HTTP GET /cognition, GET /cognition?id=, 400 validation, and GET /sentiment compact cognition
{
  const ms = new MindService({ hot: 32 });
  const srv = await serve(ms, 0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = async p => {
    const r = await fetch(base + p);
    return { status: r.status, body: await r.json() };
  };
  try {
    await ms.tick(10, ['h0', 'h1', 'h2', 'h3', 'h4', 'h5']);
    ms.applyWorldBrief({ gameDay: 2, weather: 'heat', heatwave: true, topNewsKo: '폭염 경보' });
    ms.socialTick(24, { maxPairs: 3, seed: 42 });

    const agg = await get('/cognition');
    assert.equal(agg.status, 200);
    assert.equal(agg.body.ok, true);
    assert.equal(agg.body.estimated, true);
    assert.equal(agg.body.sampleCount, 6);
    assert.ok(agg.body.replanCountTotal >= 6, 'all 6 citizens should replan on heatwave brief');
    assert.ok(agg.body.civicNorms && typeof agg.body.civicNorms.mutualAid === 'number');
    assert.ok(typeof agg.body.civicNorms.seniorCare === 'number');
    assert.ok(typeof agg.body.civicNorms.civicEngagement === 'number');
    assertNoNegZero(agg.body, 'GET /cognition');

    const one = await get('/cognition?id=h0');
    assert.equal(one.status, 200);
    assert.equal(one.body.ok, true);
    assert.equal(one.body.id, 'h0');
    assert.ok(CIVIC_ROLES.includes(one.body.role));
    assert.ok(COGNITIVE_GOALS.includes(one.body.activeGoal));
    assert.ok(Array.isArray(one.body.plan) && one.body.plan.length > 0);
    assertNoNegZero(one.body, 'GET /cognition?id=h0');

    const badEmpty = await get('/cognition?id=');
    assert.equal(badEmpty.status, 400);
    const badPunct = await get('/cognition?id=' + encodeURIComponent('bad\u2014id'));
    assert.equal(badPunct.status, 400);

    const sent = await get('/sentiment');
    assert.equal(sent.status, 200);
    assert.ok(sent.body.cognition && sent.body.cognition.sampleCount === 6);
    assert.ok(sent.body.cognition.norms && typeof sent.body.cognition.norms.mutual_aid === 'number');
    assert.ok(sent.body.cognition.civicNorms && typeof sent.body.cognition.civicNorms.seniorCare === 'number');
    assert.ok(sent.body.cognition.roleShares && typeof sent.body.cognition.roleShares.neighbor_helper === 'number');
    assert.equal(sent.body.cognition.estimated, true);
    assert.equal(sent.body.calibration.opinionTopicFloor, 0.18);
  } finally {
    await new Promise(r => srv.close(r));
  }
}

// 9. Zero banned punctuation across all Wave 1 JS files
{
  const files = [
    'research/seoulsim/society/cognitive-controller.mjs',
    'research/seoulsim/society/mind-service.mjs',
    'research/seoulsim/society/simile-grounding.mjs',
    'research/seoulsim/society/social-loop.mjs',
    'tests/cognitive-controller.mjs',
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(path.join(REPO, rel), 'utf8');
    assert.ok(!BANNED_PUNCT_RE.test(txt), `banned punctuation found in ${rel}`);
  }
}

// 10. Direct restoreTopicDispersion unit sanity with empty / 1 mind
{
  const emptyRes = restoreTopicDispersion(new Map());
  assert.equal(emptyRes.triggered, false);
  const oneRes = restoreTopicDispersion([{ id: 'x', p: { age: 30 }, psyche: { traits: {} }, opinions: initMindOpinions('x', 30, {}) }]);
  assert.equal(oneRes.triggered, false);
  const inspMissing = inspectCitizenCognition(null);
  assert.equal(inspMissing.ok, false);
  const aggEmpty = aggregateCognition(new Map());
  assert.equal(aggEmpty.sampleCount, 0);
  assert.equal(aggEmpty.replanRate, 0);
}

console.log(`cognitive-controller ok (${Math.round(performance.now() - t0)} ms)`);
