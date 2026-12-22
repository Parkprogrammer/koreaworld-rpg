// Deterministic twin-forking counterfactual A/B policy lab for MacroEngine.
//
// Forks two independent MacroEngine twins from liveEngine.exportCheckpoint() sharing
// read-only static datasets, never mutating liveEngine. Both twins run in lockstep with
// identical (seed, startWeek, startGameDay) and stateless hash-based Common Random Numbers
// (CRN) from public/economy/econ-core.js, yielding clean causal Average Treatment Effects
// (ATE = treatment - control) across macro indicators, Seoul 25 gu, Korea 17 sido,
// 7 Seoul demographic groups, Capital vs Non-Capital, 228-sigungu Urban vs Rural,
// opinion roles, 16 industry sectors, and weekly trajectories.
//
// Pure Node 22 ESM, zero external dependencies.
// All outputs are model estimates (estimated: true), not real-world predictions or official statistics.
import crypto from 'node:crypto';
import * as govModel from '../../public/gov/gov-model.js';

export const MAX_EXPERIMENT_WEEKS = 104;
export const DEFAULT_EXPERIMENT_WEEKS = 12;
export const MAX_ARM_SHOCKS = 16;

const SUPPORTED_SHOCK_KINDS = new Set([
  'weather',
  'festival',
  'heatwave',
  'transit_strike',
  'inflation_shock',
  'fiscal_stimulus',
]);

const OPINION_TOPICS = Object.freeze(['tax', 'local', 'jobs', 'wfh']);
const OPINION_ROLES = Object.freeze(['worker', 'self_employed', 'retiree', 'other']);
const CAPITAL_SIDOS = new Set(['서울', '인천', '경기']);

// Scrub en dash (U+2013), em dash (U+2014), and middle dot (U+00B7) using char codes.
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');

export const EXPERIMENT_DISCLAIMER =
  'Counterfactual model estimate computed by forking deterministic simulation twins with matched random streams. Results compare modeled policy scenarios and are not real-world predictions or official statistics.';

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function scrubText(v, maxLen = 120) {
  return String(v ?? '')
    .replace(AI_P, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function r1(v) {
  return cleanZero(Math.round(v * 10) / 10);
}

function r2(v) {
  return cleanZero(Math.round(v * 100) / 100);
}

function r3(v) {
  return cleanZero(Math.round(v * 1000) / 1000);
}

function r4(v) {
  return cleanZero(Math.round(v * 10000) / 10000);
}

function badRequest(detail) {
  return {
    ok: false,
    error: 'bad_request',
    detail: scrubText(detail, 240),
    estimated: true,
    disclaimer: EXPERIMENT_DISCLAIMER,
  };
}

function validatePolicyPatch(raw, armLabel) {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (!isPlainObject(raw)) {
    return { ok: false, detail: `${armLabel}.policy must be a plain object` };
  }
  const clean = {};
  for (const sub of ['seoul', 'nation', 'economy']) {
    if (Object.hasOwn(raw, sub) && raw[sub] !== undefined) {
      if (!isPlainObject(raw[sub])) {
        return { ok: false, detail: `${armLabel}.policy.${sub} must be a plain object` };
      }
      clean[sub] = JSON.parse(JSON.stringify(raw[sub]));
    }
  }
  // Explicitly strip autoStep / steps so Control and Treatment stay strictly week-locked.
  return { ok: true, value: clean };
}

function validateShocksList(raw, armLabel) {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, detail: `${armLabel}.shocks must be an array` };
  }
  if (raw.length > MAX_ARM_SHOCKS) {
    return { ok: false, detail: `${armLabel}.shocks cannot exceed ${MAX_ARM_SHOCKS} entries` };
  }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, detail: `${armLabel}.shocks[${i}] must be a plain object` };
    }
    const kind = typeof item.kind === 'string' ? item.kind.trim() : '';
    if (!SUPPORTED_SHOCK_KINDS.has(kind)) {
      return { ok: false, detail: `${armLabel}.shocks[${i}].kind is invalid: ${kind || '(empty)'}` };
    }
    const shock = { kind };
    if (Object.hasOwn(item, 'region') && item.region !== undefined) {
      shock.region = scrubText(item.region, 32) || 'all';
    }
    if (Object.hasOwn(item, 'severity') && item.severity !== undefined) {
      if (typeof item.severity !== 'number' || !Number.isFinite(item.severity)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].severity must be a finite number` };
      }
      shock.severity = item.severity;
    }
    if (Object.hasOwn(item, 'durationDays') && item.durationDays !== undefined) {
      if (typeof item.durationDays !== 'number' || !Number.isFinite(item.durationDays)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].durationDays must be a finite number` };
      }
      shock.durationDays = item.durationDays;
    }
    if (Object.hasOwn(item, 'startDay') && item.startDay !== undefined) {
      if (typeof item.startDay !== 'number' || !Number.isFinite(item.startDay)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].startDay must be a finite number` };
      }
      shock.startDay = item.startDay;
    }
    if (Object.hasOwn(item, 'label') && item.label !== undefined) {
      shock.label = scrubText(item.label, 80);
    }
    if (Object.hasOwn(item, 'id') && item.id !== undefined) {
      shock.id = scrubText(item.id, 64);
    }
    out.push(shock);
  }
  return { ok: true, value: out };
}

function validateArm(raw, armLabel) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: { policy: {}, shocks: [] } };
  }
  if (!isPlainObject(raw)) {
    return { ok: false, detail: `${armLabel} must be a plain object` };
  }
  const polRes = validatePolicyPatch(raw.policy, armLabel);
  if (!polRes.ok) return polRes;
  const shkRes = validateShocksList(raw.shocks, armLabel);
  if (!shkRes.ok) return shkRes;
  return {
    ok: true,
    value: {
      policy: polRes.value,
      shocks: shkRes.value,
    },
  };
}

export function validateExperimentSpec(spec) {
  if (!isPlainObject(spec)) {
    return badRequest('experiment spec must be a plain JSON object');
  }

  let weeks = DEFAULT_EXPERIMENT_WEEKS;
  if (Object.hasOwn(spec, 'weeks') && spec.weeks !== undefined) {
    if (typeof spec.weeks !== 'number' || !Number.isInteger(spec.weeks) || spec.weeks < 1 || spec.weeks > MAX_EXPERIMENT_WEEKS) {
      return badRequest(`weeks must be an integer between 1 and ${MAX_EXPERIMENT_WEEKS}`);
    }
    weeks = spec.weeks;
  }

  let calibrationMode = 'off';
  if (Object.hasOwn(spec, 'calibrationMode') && spec.calibrationMode !== undefined) {
    if (spec.calibrationMode !== 'off' && spec.calibrationMode !== 'inherit') {
      return badRequest('calibrationMode must be "off" or "inherit"');
    }
    calibrationMode = spec.calibrationMode;
  }

  let seed = null;
  if (Object.hasOwn(spec, 'seed') && spec.seed !== undefined && spec.seed !== null) {
    if (typeof spec.seed !== 'number' || !Number.isInteger(spec.seed)) {
      return badRequest('seed must be a finite integer');
    }
    seed = spec.seed;
  }

  let includeTrajectory = true;
  if (Object.hasOwn(spec, 'includeTrajectory') && spec.includeTrajectory !== undefined) {
    if (typeof spec.includeTrajectory !== 'boolean') {
      return badRequest('includeTrajectory must be a boolean');
    }
    includeTrajectory = spec.includeTrajectory;
  }

  let includeSectors = true;
  if (Object.hasOwn(spec, 'includeSectors') && spec.includeSectors !== undefined) {
    if (typeof spec.includeSectors !== 'boolean') {
      return badRequest('includeSectors must be a boolean');
    }
    includeSectors = spec.includeSectors;
  }

  const name = Object.hasOwn(spec, 'name') && spec.name !== undefined
    ? (scrubText(spec.name, 120) || 'Counterfactual Policy Experiment')
    : 'Counterfactual Policy Experiment';

  const controlRes = validateArm(spec.control, 'control');
  if (!controlRes.ok) return badRequest(controlRes.detail);

  let treatmentInput = spec.treatment;
  if (treatmentInput === undefined && (Object.hasOwn(spec, 'policy') || Object.hasOwn(spec, 'shocks'))) {
    treatmentInput = {
      policy: spec.policy,
      shocks: spec.shocks,
    };
  }
  const treatmentRes = validateArm(treatmentInput, 'treatment');
  if (!treatmentRes.ok) return badRequest(treatmentRes.detail);

  return {
    ok: true,
    spec: {
      name,
      weeks,
      calibrationMode,
      seed,
      includeTrajectory,
      includeSectors,
      control: controlRes.value,
      treatment: treatmentRes.value,
    },
  };
}

function summarizeCity(citySnap) {
  return {
    cpiYoY: citySnap.economy.cpiYoY,
    unemployment: citySnap.economy.unemployment,
    employment: citySnap.economy.employment,
    meanWageMonth: citySnap.economy.meanWageMonth,
    rentIdx: citySnap.economy.rentIdx,
    commRentIdx: citySnap.economy.commRentIdx,
    vacancy: citySnap.economy.vacancy,
    shops: citySnap.economy.shops,
    rate: citySnap.economy.rate,
    sat: citySnap.governance.sat,
    approval: citySnap.governance.approval,
    commuteMin: citySnap.governance.commuteMin,
  };
}

function summarizeNation(natSnap) {
  return {
    cpiYoY: natSnap.economy.cpiYoY,
    unemployment: natSnap.economy.unemployment,
    employment: natSnap.economy.employment,
    meanWageMonth: natSnap.economy.meanWageMonth,
    rentIdx: natSnap.economy.rentIdx,
    commRentIdx: natSnap.economy.commRentIdx,
    rate: natSnap.economy.rate,
    sat: natSnap.governance.sat,
    approval: natSnap.governance.approval,
  };
}

function summarizeOpinion(engine) {
  const mean = {};
  const support = {};
  for (const t of OPINION_TOPICS) {
    mean[t] = r4(Number(engine.opinion?.mean?.[t] ?? 0));
    support[t] = r4(Number(engine.opinion?.support?.[t] ?? 0));
  }
  return { mean, support };
}

function computeOpinionByRole(ctrlEngine, treatEngine) {
  const people = ctrlEngine.opinionCohort?.people || [];
  const out = {};
  for (const role of OPINION_ROLES) {
    const idxs = [];
    for (let i = 0; i < people.length; i++) {
      if (people[i].role === role) idxs.push(i);
    }
    const meanDelta = {};
    for (const t of OPINION_TOPICS) {
      if (!idxs.length) {
        meanDelta[t] = 0;
        continue;
      }
      let sum = 0;
      const cx = ctrlEngine.opinionCohort.x[t];
      const tx = treatEngine.opinionCohort.x[t];
      for (const idx of idxs) sum += tx[idx] - cx[idx];
      meanDelta[t] = r4(sum / idxs.length);
    }
    out[role] = { count: idxs.length, meanDelta };
  }
  return out;
}

function computeUrbanRural(ctrlEngine, treatEngine) {
  const units = ctrlEngine.koreaGov?.units || [];
  const ctrlUnits = ctrlEngine.nationGovEval?.units || [];
  const treatUnits = treatEngine.nationGovEval?.units || [];

  const acc = {
    urban: { count: 0, pop: 0, satDiffPop: 0, appDiffPop: 0 },
    rural: { count: 0, pop: 0, satDiffPop: 0, appDiffPop: 0 },
  };

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const cu = ctrlUnits[i];
    const tu = treatUnits[i];
    if (!u || !cu || !tu) continue;
    const pop = Math.max(0, Number(u.pop) || 0);
    const area = Math.max(0.01, Number(u.area) || 0.01);
    const density = pop / area;
    const bucket = density >= 500 ? acc.urban : acc.rural;
    bucket.count += 1;
    bucket.pop += pop;
    bucket.satDiffPop += pop * (tu.sat - cu.sat);
    bucket.appDiffPop += pop * (tu.approval - cu.approval);
  }

  const finalize = b => ({
    count: b.count,
    pop: Math.round(b.pop),
    satDelta: b.pop > 0 ? r3(b.satDiffPop / b.pop) : 0,
    approvalDelta: b.pop > 0 ? r4(b.appDiffPop / b.pop) : 0,
  });

  const urban = finalize(acc.urban);
  const rural = finalize(acc.rural);
  return {
    urban,
    rural,
    gapRuralMinusUrban: {
      satDelta: r3(rural.satDelta - urban.satDelta),
      approvalDelta: r4(rural.approvalDelta - urban.approvalDelta),
    },
  };
}

function computeSectors(ctrlEngine, treatEngine) {
  const seoulB = ctrlEngine.seoulEcon;
  const natB = ctrlEngine.natEcon;
  const sectors = natB.sectors || seoulB.sectors || [];
  const seoulG = seoulB.gus.length;
  const seoulS = seoulB.sectors.length;
  const natG = natB.gus.length;
  const natS = natB.sectors.length;

  const sumSectorEmp = (st, G, S, s) => {
    let total = 0;
    for (let g = 0; g < G; g++) total += st.E[g * S + s];
    return total;
  };

  const pctDiff = (treatVal, ctrlVal) => {
    if (!Number.isFinite(ctrlVal) || Math.abs(ctrlVal) < 1e-9) return 0;
    return r3(((treatVal - ctrlVal) / ctrlVal) * 100);
  };

  const out = [];
  for (let s = 0; s < sectors.length; s++) {
    const id = sectors[s];
    const si = seoulB.sectors.indexOf(id);
    const ni = natB.sectors.indexOf(id);

    const seoulCtrlEmp = si >= 0 ? sumSectorEmp(ctrlEngine.seoulEconState, seoulG, seoulS, si) : 0;
    const seoulTreatEmp = si >= 0 ? sumSectorEmp(treatEngine.seoulEconState, seoulG, seoulS, si) : 0;
    const natCtrlEmp = ni >= 0 ? sumSectorEmp(ctrlEngine.natEconState, natG, natS, ni) : 0;
    const natTreatEmp = ni >= 0 ? sumSectorEmp(treatEngine.natEconState, natG, natS, ni) : 0;

    const seoulCtrlWage = si >= 0 ? seoulB.w0[si] * ctrlEngine.seoulEconState.w[si] : 0;
    const seoulTreatWage = si >= 0 ? seoulB.w0[si] * treatEngine.seoulEconState.w[si] : 0;
    const natCtrlWage = ni >= 0 ? natB.w0[ni] * ctrlEngine.natEconState.w[ni] : 0;
    const natTreatWage = ni >= 0 ? natB.w0[ni] * treatEngine.natEconState.w[ni] : 0;

    out.push({
      id,
      seoulJobsDeltaPct: pctDiff(seoulTreatEmp, seoulCtrlEmp),
      nationJobsDeltaPct: pctDiff(natTreatEmp, natCtrlEmp),
      seoulWageDeltaPct: pctDiff(seoulTreatWage, seoulCtrlWage),
      nationWageDeltaPct: pctDiff(natTreatWage, natCtrlWage),
    });
  }
  return out;
}

function forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, calibrationMode, seedOverride) {
  const EngineCtor = liveEngine.constructor;
  const twin = new EngineCtor({
    seed: liveEngine.seed,
    data: sharedData,
    anchors: JSON.parse(JSON.stringify(anchorsCopy)),
    anchorsPath: liveEngine.anchorsPath,
  });
  const ok = twin.importCheckpoint(ckpt);
  if (!ok) {
    throw new Error('failed to restore twin from live checkpoint');
  }
  if (calibrationMode === 'off') {
    twin.calibration.enabled = false;
  }
  if (seedOverride !== null) {
    twin.seed = seedOverride;
  }
  return twin;
}

function applyArmSpec(twin, armSpec, armLabel) {
  const hasPolicy =
    Object.hasOwn(armSpec.policy, 'seoul') ||
    Object.hasOwn(armSpec.policy, 'nation') ||
    Object.hasOwn(armSpec.policy, 'economy');
  if (hasPolicy) {
    const res = twin.applyPolicy(armSpec.policy);
    if (!res?.ok) {
      return { ok: false, detail: `${armLabel}.policy rejected: ${res?.error || 'unknown error'}` };
    }
  }
  const shocksApplied = [];
  for (const shk of armSpec.shocks) {
    const res = twin.applyShock(shk);
    if (!res?.ok) {
      return { ok: false, detail: `${armLabel}.shock rejected: ${res?.error || 'unknown error'}` };
    }
    if (res.shock) shocksApplied.push(res.shock);
  }
  return { ok: true, shocksApplied };
}

export function runCounterfactualExperiment(liveEngine, rawSpec = {}) {
  if (!liveEngine || typeof liveEngine.exportCheckpoint !== 'function') {
    return badRequest('liveEngine with exportCheckpoint() is required');
  }
  const validated = validateExperimentSpec(rawSpec);
  if (!validated.ok) return validated;

  const spec = validated.spec;
  const t0 = performance.now();

  // Read-only snapshot of live state; liveEngine is never mutated.
  const ckpt = liveEngine.exportCheckpoint();
  const sharedData = {
    seoulEcon: liveEngine.seoulEcon,
    natEcon: liveEngine.natEcon,
    seoulGov: liveEngine.seoulGov,
    koreaGov: liveEngine.koreaGov,
  };
  const anchorsCopy = JSON.parse(JSON.stringify(liveEngine.anchors));

  const control = forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, spec.calibrationMode, spec.seed);
  const treatment = forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, spec.calibrationMode, spec.seed);

  const startWeek = control.week;
  const startGameDay = control.gameDay;
  const effectiveSeed = control.seed;

  const ctrlApplied = applyArmSpec(control, spec.control, 'control');
  if (!ctrlApplied.ok) return badRequest(ctrlApplied.detail);
  const treatApplied = applyArmSpec(treatment, spec.treatment, 'treatment');
  if (!treatApplied.ok) return badRequest(treatApplied.detail);

  const trajectory = [];
  for (let offsetWeek = 1; offsetWeek <= spec.weeks; offsetWeek++) {
    control.stepWeek(1);
    treatment.stepWeek(1);

    if (spec.includeTrajectory) {
      const cCity = control.getCitySnapshot();
      const tCity = treatment.getCitySnapshot();
      const cNat = control.getNationSnapshot();
      const tNat = treatment.getNationSnapshot();
      trajectory.push({
        offsetWeek,
        week: control.week,
        gameDay: control.gameDay,
        seoulCpiYoYDelta: r2(tCity.economy.cpiYoY - cCity.economy.cpiYoY),
        nationCpiYoYDelta: r2(tNat.economy.cpiYoY - cNat.economy.cpiYoY),
        seoulUnempDelta: r2(tCity.economy.unemployment - cCity.economy.unemployment),
        nationUnempDelta: r2(tNat.economy.unemployment - cNat.economy.unemployment),
        seoulSatDelta: r2(tCity.governance.sat - cCity.governance.sat),
        nationSatDelta: r2(tNat.governance.sat - cNat.governance.sat),
        seoulApprovalDelta: r4(tCity.governance.approval - cCity.governance.approval),
        nationApprovalDelta: r4(tNat.governance.approval - cNat.governance.approval),
      });
    }
  }

  const ctrlCitySnap = control.getCitySnapshot();
  const treatCitySnap = treatment.getCitySnapshot();
  const ctrlNatSnap = control.getNationSnapshot();
  const treatNatSnap = treatment.getNationSnapshot();

  const ctrlCity = summarizeCity(ctrlCitySnap);
  const treatCity = summarizeCity(treatCitySnap);
  const ctrlNat = summarizeNation(ctrlNatSnap);
  const treatNat = summarizeNation(treatNatSnap);
  const ctrlOp = summarizeOpinion(control);
  const treatOp = summarizeOpinion(treatment);

  const seoulEmpPct = ctrlCity.employment > 0
    ? r3(((treatCity.employment - ctrlCity.employment) / ctrlCity.employment) * 100)
    : 0;
  const natEmpPct = ctrlNat.employment > 0
    ? r3(((treatNat.employment - ctrlNat.employment) / ctrlNat.employment) * 100)
    : 0;

  const ate = {
    seoul: {
      cpiYoY: r2(treatCity.cpiYoY - ctrlCity.cpiYoY),
      unemployment: r2(treatCity.unemployment - ctrlCity.unemployment),
      employment: cleanZero(Math.round(treatCity.employment - ctrlCity.employment)),
      employmentPct: seoulEmpPct,
      meanWageMonth: cleanZero(Math.round(treatCity.meanWageMonth - ctrlCity.meanWageMonth)),
      rentIdx: r4(treatCity.rentIdx - ctrlCity.rentIdx),
      commRentIdx: r4(treatCity.commRentIdx - ctrlCity.commRentIdx),
      vacancy: r2(treatCity.vacancy - ctrlCity.vacancy),
      shops: cleanZero(Math.round(treatCity.shops - ctrlCity.shops)),
      rate: r2(treatCity.rate - ctrlCity.rate),
      sat: r2(treatCity.sat - ctrlCity.sat),
      approval: r4(treatCity.approval - ctrlCity.approval),
      commuteMin: r2(treatCity.commuteMin - ctrlCity.commuteMin),
    },
    nation: {
      cpiYoY: r2(treatNat.cpiYoY - ctrlNat.cpiYoY),
      unemployment: r2(treatNat.unemployment - ctrlNat.unemployment),
      employment: cleanZero(Math.round(treatNat.employment - ctrlNat.employment)),
      employmentPct: natEmpPct,
      meanWageMonth: cleanZero(Math.round(treatNat.meanWageMonth - ctrlNat.meanWageMonth)),
      rentIdx: r4(treatNat.rentIdx - ctrlNat.rentIdx),
      commRentIdx: r4(treatNat.commRentIdx - ctrlNat.commRentIdx),
      rate: r2(treatNat.rate - ctrlNat.rate),
      sat: r2(treatNat.sat - ctrlNat.sat),
      approval: r4(treatNat.approval - ctrlNat.approval),
    },
    opinion: {
      mean: Object.fromEntries(OPINION_TOPICS.map(t => [t, r4(treatOp.mean[t] - ctrlOp.mean[t])])),
      support: Object.fromEntries(OPINION_TOPICS.map(t => [t, r4(treatOp.support[t] - ctrlOp.support[t])])),
    },
  };

  // Seoul 25-gu ATE
  const seoulGuAte = ctrlCitySnap.districts.map((cg, i) => {
    const tg = treatCitySnap.districts[i];
    return {
      code: cg.code,
      name: cg.name,
      controlSat: cg.sat,
      treatmentSat: tg.sat,
      satDelta: r2(tg.sat - cg.sat),
      approvalDelta: r4(tg.approval - cg.approval),
      oneRoomMonthDelta: cleanZero(Math.round(tg.oneRoomMonth - cg.oneRoomMonth)),
      shopRentMonthDelta: cleanZero(Math.round(tg.shopRentMonth - cg.shopRentMonth)),
      shopsDelta: cleanZero(Math.round(tg.shops - cg.shops)),
      maxLoadDelta: r3(tg.maxLoad - cg.maxLoad),
    };
  });

  const guByGain = seoulGuAte.slice().sort((a, b) => b.satDelta - a.satDelta || a.code.localeCompare(b.code));
  const guByLoss = seoulGuAte.slice().sort((a, b) => a.satDelta - b.satDelta || a.code.localeCompare(b.code));
  const guSatSum = seoulGuAte.reduce((a, g) => a + g.satDelta, 0);
  const guMaxSat = guByGain[0]?.satDelta ?? 0;
  const guMinSat = guByLoss[0]?.satDelta ?? 0;

  const seoulGuSummary = {
    count: seoulGuAte.length,
    meanSatDelta: seoulGuAte.length ? r3(guSatSum / seoulGuAte.length) : 0,
    minSatDelta: guMinSat,
    maxSatDelta: guMaxSat,
    spreadSatDelta: r3(guMaxSat - guMinSat),
    topGainers: guByGain.slice(0, 3).map(g => ({ code: g.code, name: g.name, satDelta: g.satDelta })),
    topLosers: guByLoss.slice(0, 3).map(g => ({ code: g.code, name: g.name, satDelta: g.satDelta })),
  };

  // Korea 17-sido ATE
  const sidoAte = ctrlNatSnap.sido.map((cs, i) => {
    const ts = treatNatSnap.sido[i];
    return {
      short: cs.short,
      name: cs.name,
      nameEn: cs.nameEn,
      pop: cs.pop,
      controlSat: cs.sat,
      treatmentSat: ts.sat,
      satDelta: r2(ts.sat - cs.sat),
      approvalDelta: r4(ts.approval - cs.approval),
      jobsChangePctDelta: r3(ts.jobsChangePct - cs.jobsChangePct),
      employmentDelta: cleanZero(Math.round(ts.employment - cs.employment)),
    };
  });

  const sidoByGain = sidoAte.slice().sort((a, b) => b.satDelta - a.satDelta || a.short.localeCompare(b.short));
  const sidoByLoss = sidoAte.slice().sort((a, b) => a.satDelta - b.satDelta || a.short.localeCompare(b.short));
  const totalPop = sidoAte.reduce((a, s) => a + Math.max(0, s.pop), 0);
  const popWeightedSatDelta = totalPop > 0
    ? r3(sidoAte.reduce((a, s) => a + Math.max(0, s.pop) * s.satDelta, 0) / totalPop)
    : 0;
  const sidoMaxSat = sidoByGain[0]?.satDelta ?? 0;
  const sidoMinSat = sidoByLoss[0]?.satDelta ?? 0;

  const sidoSummary = {
    count: sidoAte.length,
    popWeightedSatDelta,
    minSatDelta: sidoMinSat,
    maxSatDelta: sidoMaxSat,
    spreadSatDelta: r3(sidoMaxSat - sidoMinSat),
    topGainers: sidoByGain.slice(0, 3).map(s => ({ short: s.short, name: s.name, satDelta: s.satDelta })),
    topLosers: sidoByLoss.slice(0, 3).map(s => ({ short: s.short, name: s.name, satDelta: s.satDelta })),
  };

  // Subgroups: 7 Seoul demographics
  const ctrlGroups = control.seoulGovEval?.city?.groups || [];
  const treatGroups = treatment.seoulGovEval?.city?.groups || [];
  const seoulDemographics = govModel.GROUPS.map(([id, labelKo], idx) => {
    const cSat = Number.isFinite(ctrlGroups[idx]) ? ctrlGroups[idx] : ctrlCity.sat;
    const tSat = Number.isFinite(treatGroups[idx]) ? treatGroups[idx] : treatCity.sat;
    return {
      id,
      labelKo,
      controlSat: r1(cSat),
      treatmentSat: r1(tSat),
      satDelta: r2(tSat - cSat),
    };
  });
  const demoByGain = seoulDemographics.slice().sort((a, b) => b.satDelta - a.satDelta || a.id.localeCompare(b.id));
  const demoByLoss = seoulDemographics.slice().sort((a, b) => a.satDelta - b.satDelta || a.id.localeCompare(b.id));
  const maxDemo = demoByGain[0]?.satDelta ?? 0;
  const minDemo = demoByLoss[0]?.satDelta ?? 0;
  const seoulDemographicsSpread = {
    maxDelta: maxDemo,
    minDelta: minDemo,
    range: r2(maxDemo - minDemo),
    topWinner: demoByGain[0]?.id || null,
    topLoser: demoByLoss[0]?.id || null,
  };

  // Subgroups: Capital vs Non-Capital
  const aggRegionTier = pred => {
    const matched = sidoAte.filter(pred);
    const pop = matched.reduce((a, s) => a + Math.max(0, s.pop), 0);
    const satDelta = pop > 0 ? r3(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.satDelta, 0) / pop) : 0;
    const approvalDelta = pop > 0 ? r4(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.approvalDelta, 0) / pop) : 0;
    const employmentDelta = cleanZero(matched.reduce((a, s) => a + s.employmentDelta, 0));
    const jobsChangePctDelta = pop > 0 ? r3(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.jobsChangePctDelta, 0) / pop) : 0;
    return {
      sidos: matched.map(s => s.short),
      pop: Math.round(pop),
      satDelta,
      approvalDelta,
      employmentDelta,
      jobsChangePctDelta,
    };
  };
  const capital = aggRegionTier(s => CAPITAL_SIDOS.has(s.short));
  const nonCapital = aggRegionTier(s => !CAPITAL_SIDOS.has(s.short));
  const regionTier = {
    capital,
    nonCapital,
    gapNonCapitalMinusCapital: {
      satDelta: r3(nonCapital.satDelta - capital.satDelta),
      approvalDelta: r4(nonCapital.approvalDelta - capital.approvalDelta),
      jobsChangePctDelta: r3(nonCapital.jobsChangePctDelta - capital.jobsChangePctDelta),
    },
  };

  // Subgroups: Urban vs Rural (228 sigungu)
  const urbanRural = computeUrbanRural(control, treatment);

  // Subgroups: Opinion by role
  const opinionByRole = computeOpinionByRole(control, treatment);

  // Subgroups: 16 economy sectors
  const subgroups = {
    seoulDemographics,
    seoulDemographicsSpread,
    regionTier,
    urbanRural,
    opinionByRole,
  };
  if (spec.includeSectors) {
    subgroups.sectors = computeSectors(control, treatment);
  }

  const hashInput = JSON.stringify({
    seed: effectiveSeed,
    startWeek,
    startGameDay,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    control: spec.control,
    treatment: spec.treatment,
  });
  const shortHash = crypto.createHash('sha256').update(hashInput).digest('hex').slice(0, 12);
  const experimentId = `exp-w${startWeek}-${spec.weeks}w-${shortHash}`;

  const durationMs = r2(performance.now() - t0);

  const result = {
    ok: true,
    experimentId,
    name: spec.name,
    seed: effectiveSeed,
    startWeek,
    startGameDay,
    endWeek: control.week,
    endGameDay: control.gameDay,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    matchedRng: true,
    liveMutated: false,
    durationMs,
    control: {
      policy: {
        seoul: ctrlCitySnap.policy,
        nation: ctrlNatSnap.policy,
        economy: { ...control.econPolicy },
      },
      shocksApplied: ctrlApplied.shocksApplied,
      finalCity: ctrlCity,
      finalNation: ctrlNat,
      finalOpinion: ctrlOp,
    },
    treatment: {
      policy: {
        seoul: treatCitySnap.policy,
        nation: treatNatSnap.policy,
        economy: { ...treatment.econPolicy },
      },
      shocksApplied: treatApplied.shocksApplied,
      finalCity: treatCity,
      finalNation: treatNat,
      finalOpinion: treatOp,
    },
    ate,
    seoulGuAte,
    seoulGuSummary,
    sidoAte,
    sidoSummary,
    subgroups,
    estimated: true,
    disclaimer: EXPERIMENT_DISCLAIMER,
  };

  if (spec.includeTrajectory) {
    result.trajectory = trajectory;
  }

  return result;
}
