// Comprehensive unit and invariant tests for Round 14 Wave 1 modular persona engine:
// research/seoulsim/society/persona-modules/{pgm-korea,narrative-ko,codec-compact,index}.mjs
// Pure Node.js 22 ESM, zero external dependencies, zero temp-file leaks.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PERSONA_MODULE_NAMES,
  REFERENCE_YEAR,
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  SEOUL_25_GU,
  HOUSING_TYPES,
  HOUSING_TENURES,
  MARITAL_STATUSES,
  EDUCATION_LEVELS,
  COHORT_GIVEN_NAMES,
  BLOCKED_POLITICIAN_NAMES,
  isBlockedPublicFigureName,
  isBlockedPoliticianName,
  sampleGenerationalKoreanName,
  resolveSafeKoreanName,
  loadReferenceTables,
  planKosisStratifiedSlots,
  checkPgmRealismInvariants,
  josa,
  composeKoreanNarratives,
  synthesizeInterview,
  buildPersonaPrompt,
  SCHEMA_V1,
  SCHEMA_V2,
  COMPACT_MAX_BYTES,
  encodeCompactCorpus,
  serializeCompactCorpus,
  computeCorpusSha256,
  decodeCompactPersona,
  decodeCompactCorpus,
  composePersona,
} from '../research/seoulsim/society/persona-modules/index.mjs';
import { detectPii } from '../scripts/import-kr-personas.mjs';

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const RAW_ENUM_RE = /\b(single_youth|single_senior|dual_income|single_earner_family|multi_gen|student_jobseeker|mid_low|mid_high|seoul_gu|city_si|county_gun|metro_gu|special_city|wolse|jeonse|owner)\b/;

function assertNoNegZeroOrNonFinite(val, pathStr = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${pathStr}: non-finite number ${val}`);
    assert.ok(!Object.is(val, -0), `${pathStr}: negative zero detected`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      assert.ok(Object.hasOwn(val, i), `${pathStr}[${i}]: sparse array hole`);
      assertNoNegZeroOrNonFinite(val[i], `${pathStr}[${i}]`);
    }
    return;
  }
  if (val && typeof val === 'object') {
    for (const k of Object.keys(val)) {
      assertNoNegZeroOrNonFinite(val[k], `${pathStr}.${k}`);
    }
  }
}

const t0 = Date.now();
const ref = loadReferenceTables();

// =========================================================================
// Section 1: PGM Joint Korean Life-Cycle Realism (pgm-korea.mjs)
// =========================================================================
const plan = planKosisStratifiedSlots({ seed: 2026, count: 360, ...ref });
assert.equal(plan.slots.length, 360, 'plan should produce 360 stratified slots');

const usedNames = new Set();
const personas = plan.slots.map(slot => composePersona(slot, {
  modules: ['pgm', 'psyche', 'bounded', 'history', 'narrative'],
  seed: 2026,
  usedNames,
  ...ref,
}));
assert.equal(personas.length, 360);

// Exact KOSIS strata counts & TVDs
const sidoCounts = Object.create(null);
const seoulGuCounts = Object.create(null);
const ageBandCounts = Object.create(null);
for (const b of AGE_BANDS_6) ageBandCounts[b] = 0;
for (const p of personas) {
  sidoCounts[p.sido] = (sidoCounts[p.sido] || 0) + 1;
  if (p.gu) seoulGuCounts[p.gu] = (seoulGuCounts[p.gu] || 0) + 1;
  ageBandCounts[p.ageBand] += 1;
}
assert.equal(Object.keys(sidoCounts).length, 17, 'all 17 sidos covered');
assert.equal(Object.keys(seoulGuCounts).length, 25, 'all 25 Seoul gus covered');
assert.equal(sidoCounts['서울'], 67, 'exact Seoul count 67 preserved');
assert.equal(ageBandCounts['60-69'], 63, 'exact 60-69 count 63 preserved');
assert.equal(ageBandCounts['70+'], 54, 'exact 70+ count 54 preserved');

let ageBandTvd = 0;
for (const b of AGE_BANDS_6) {
  ageBandTvd += Math.abs(ageBandCounts[b] / 360 - KOSIS_AGE_BAND_WEIGHTS_6[b]);
}
ageBandTvd *= 0.5;
let sidoTvd = 0;
for (let i = 0; i < ref.tables.provinces.length; i++) {
  const s = ref.tables.provinces[i];
  sidoTvd += Math.abs((sidoCounts[s] || 0) / 360 - ref.kosis.sidoShares[i]);
}
sidoTvd *= 0.5;
assert.ok(ageBandTvd < 0.01, `KOSIS ageBand TVD ${ageBandTvd} must be < 0.01`);
assert.ok(sidoTvd < 0.01, `KOSIS sido TVD ${sidoTvd} must be < 0.01`);

// Zero PGM realism invariant violations across all 360 personas
for (const p of personas) {
  const violations = checkPgmRealismInvariants(p);
  assert.deepEqual(violations, [], `PGM violations for ${p.id}: ${violations.join('; ')}`);
}

// Explicit checks on impossible hobbies, DSR bounds, life-cycle, housing, career
const youngOrLowGolf = personas.filter(p => (
  p.hobbies.includes('골프')
  && (p.age < 28 || p.incomeTier === 'low' || p.householdType === 'student_jobseeker' || (!p.employed && p.age < 50))
));
assert.equal(youngOrLowGolf.length, 0, 'zero impossible golf hobbies');

const badYouthDsr = personas.filter(p => (
  (p.householdType === 'student_jobseeker' || p.age <= 22 || (!p.employed && p.incomeTier === 'low'))
  && p.dsrRatio > 0.12
));
assert.equal(badYouthDsr.length, 0, 'zero high-DSR youth/student/low-unemployed records');

const midCareerHousing = personas.filter(p => (
  p.employed && p.age >= 30 && p.age <= 59 && (p.housingTenure === 'owner' || p.housingTenure === 'jeonse')
));
const youngStudent = personas.filter(p => p.age <= 24 && p.householdType === 'student_jobseeker');
const meanMidDsr = midCareerHousing.reduce((a, p) => a + p.dsrRatio, 0) / midCareerHousing.length;
const meanYouthDsr = youngStudent.reduce((a, p) => a + p.dsrRatio, 0) / Math.max(1, youngStudent.length);
assert.ok(meanMidDsr > meanYouthDsr + 0.20, `mid-career owner/jeonse DSR (${meanMidDsr.toFixed(3)}) must exceed young student DSR (${meanYouthDsr.toFixed(3)})`);

const ageUnder25 = personas.filter(p => p.age <= 24);
const singleUnder25Share = ageUnder25.filter(p => p.maritalStatus === '미혼').length / ageUnder25.length;
assert.ok(singleUnder25Share > 0.85, `age <= 24 single share ${singleUnder25Share} must exceed 85%`);
assert.equal(personas.filter(p => p.age < 40 && p.maritalStatus === '사별').length, 0, '0 widowed under 40');
assert.equal(personas.filter(p => p.age <= 21 && p.educationLevel === '대학원').length, 0, '0 grad degree <= 21');

const senior70 = personas.filter(p => p.age >= 70);
const thirties = personas.filter(p => p.age >= 30 && p.age <= 39);
const seniorLowEdu = senior70.filter(p => p.educationLevel === '중졸이하' || p.educationLevel === '고졸').length / senior70.length;
const thirtiesLowEdu = thirties.filter(p => p.educationLevel === '중졸이하' || p.educationLevel === '고졸').length / thirties.length;
assert.ok(seniorLowEdu > thirtiesLowEdu + 0.30, '70+ cohort must have higher 중졸이하/고졸 share than 30-39');

const studioOrOffi = personas.filter(p => p.housingType === '원룸고시원' || p.housingType === '오피스텔');
const studioYoungOrSolo = studioOrOffi.filter(p => p.fz === 1 || p.age < 40).length / Math.max(1, studioOrOffi.length);
assert.ok(studioYoungOrSolo >= 0.70, `원룸고시원/오피스텔 should skew toward 1-person/young renters (got ${studioYoungOrSolo.toFixed(2)})`);

// Calibrated psychological & bounded-rationality distribution gates
const lifeSatMean = personas.reduce((a, p) => a + p.psyche.lifeSat, 0) / personas.length;
const lonelyRate = personas.filter(p => p.psyche.lonely).length / personas.length;
const stressRate = personas.filter(p => p.psyche.stress).length / personas.length;
const lambdas = personas.map(p => p.boundedRationality.lossAversionLambda);
const lambdaMean = lambdas.reduce((a, b) => a + b, 0) / lambdas.length;
const lambdaSd = Math.sqrt(lambdas.reduce((a, b) => a + (b - lambdaMean) ** 2, 0) / lambdas.length);
assert.ok(lifeSatMean >= 5.6 && lifeSatMean <= 7.2, `lifeSatMean ${lifeSatMean} out of [5.6, 7.2]`);
assert.ok(lonelyRate >= 0.12 && lonelyRate <= 0.32, `lonelyRate ${lonelyRate} out of [0.12, 0.32]`);
assert.ok(stressRate >= 0.16 && stressRate <= 0.38, `stressRate ${stressRate} out of [0.16, 0.38]`);
assert.ok(lambdaSd >= 0.30, `lambdaSd ${lambdaSd} must be >= 0.30`);

// =========================================================================
// Section 2: Generational Korean Naming & Public-Figure Exclusion
// =========================================================================
const modernOnly2000s = new Set([...COHORT_GIVEN_NAMES['2000s']['남성'], ...COHORT_GIVEN_NAMES['2000s']['여성']]);
const elderOnly1940s = new Set([...COHORT_GIVEN_NAMES['1940s']['남성'], ...COHORT_GIVEN_NAMES['1940s']['여성']]);
// Verify disjointness of 1940s and 2000s given-name pools
for (const g of modernOnly2000s) {
  assert.ok(!elderOnly1940s.has(g), `given name ${g} must not appear in both 1940s and 2000s pools`);
}
for (const decadeYear of [1944, 1953]) {
  for (const sex of ['남성', '여성']) {
    for (let k = 0; k < 40; k++) {
      const nm = sampleGenerationalKoreanName(decadeYear, sex, `elder:${decadeYear}:${sex}:${k}`);
      const given = nm.slice(1);
      assert.ok(!modernOnly2000s.has(given), `elder (${decadeYear}) got 2000s name ${nm}`);
      assert.ok(!isBlockedPublicFigureName(nm), `elder name collided with blocklist: ${nm}`);
    }
  }
}
for (const sex of ['남성', '여성']) {
  for (let k = 0; k < 40; k++) {
    const nm = sampleGenerationalKoreanName(2004, sex, `youth:2004:${sex}:${k}`);
    const given = nm.slice(1);
    assert.ok(!elderOnly1940s.has(given), `2000s youth got 1940s elder name ${nm}`);
    assert.ok(!isBlockedPublicFigureName(nm), `youth name collided with blocklist: ${nm}`);
  }
}

// 1,080 personas across 3 seeds -> 0 blocked public-figure hits
assert.ok(BLOCKED_POLITICIAN_NAMES.size >= 210, 'unified blocklist must contain >= 210 names');
for (const seed of [2026, 2027, 2028]) {
  const sp = planKosisStratifiedSlots({ seed, count: 360, ...ref });
  for (const slot of sp.slots) {
    const p = composePersona(slot, { modules: ['pgm'], seed, ...ref });
    assert.equal(isBlockedPoliticianName(p.name), false, `seed ${seed} emitted blocked name ${p.name}`);
  }
}

// Forced-collision regression on known blocked names
for (const blocked of ['안철수', '한동훈', '강만수', '윤석열', '이재명', '김대중']) {
  assert.equal(isBlockedPoliticianName(blocked), true, `${blocked} must be blocked`);
  assert.equal(isBlockedPublicFigureName(blocked), true, `${blocked} must be blocked`);
  const rerolled = resolveSafeKoreanName(blocked, 1975, '남성', `force:${blocked}`);
  assert.notEqual(rerolled, blocked, `resolveSafeKoreanName must reroll ${blocked}`);
  assert.equal(isBlockedPoliticianName(rerolled), false, `rerolled name ${rerolled} must not be blocked`);
  const rerolled2 = sampleGenerationalKoreanName(1975, '남성', `force2:${blocked}`, { initialCandidate: blocked });
  assert.notEqual(rerolled2, blocked, `sampleGenerationalKoreanName must reject initialCandidate ${blocked}`);
  assert.equal(isBlockedPoliticianName(rerolled2), false);
  const badP = { ...personas[0], name: blocked };
  assert.ok(checkPgmRealismInvariants(badP).length > 0, `checkPgmRealismInvariants must flag ${blocked}`);
}

// =========================================================================
// Section 3: Selective Korean Prose Naturalness, Uniqueness & Materializers
// =========================================================================
assert.equal(josa('서울', '으로/로'), '서울로', 'ㄹ batchim takes 로');
assert.equal(josa('부산', '으로/로'), '부산으로', 'ㄴ batchim takes 으로');
assert.equal(josa('제주', '으로/로'), '제주로', 'no batchim takes 로');
assert.equal(josa('김채원', '은/는'), '김채원은');
assert.equal(josa('이아윤', '이/가'), '이아윤이');
assert.equal(josa('박지우', '이/가'), '박지우가');
assert.equal(josa('독서', '을/를'), '독서를');
assert.equal(josa('등산', '을/를'), '등산을');
assert.equal(josa('요가', '와/과'), '요가와');
assert.equal(josa('헬스', '와/과'), '헬스와');
assert.equal(josa('축구', '와/과'), '축구와');
assert.equal(josa('캠핑', '와/과'), '캠핑과');

const personaTexts = new Set();
const profTexts = new Set();
const dailyTexts = new Set();
let totalProseChars = 0;

for (const p of personas) {
  assert.deepEqual(Object.keys(p.narratives).sort(), ['dailyCivic', 'persona', 'professional']);
  const { persona: tp, professional: tpr, dailyCivic: td } = p.narratives;

  personaTexts.add(tp);
  profTexts.add(tpr);
  dailyTexts.add(td);
  const combinedLen = tp.length + tpr.length + td.length;
  totalProseChars += combinedLen;
  assert.ok(combinedLen <= 305, `${p.id}: combined prose ${combinedLen} exceeds 305 chars`);

  // Sentence count & length bounds
  const pSentences = tp.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(pSentences.length >= 2, `${p.id}: persona prose must have >= 2 sentences`);
  assert.ok(tp.length >= 45 && tp.length <= 130, `${p.id}: persona length ${tp.length} out of bounds`);
  const prSentences = tpr.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(prSentences.length >= 1 && prSentences.length <= 2, `${p.id}: professional must have 1-2 sentences`);
  assert.ok(tpr.length >= 25 && tpr.length <= 100, `${p.id}: professional length ${tpr.length} out of bounds`);
  const dSentences = td.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(dSentences.length >= 1 && dSentences.length <= 2, `${p.id}: dailyCivic must have 1-2 sentences`);
  assert.ok(td.length >= 25 && td.length <= 100, `${p.id}: dailyCivic length ${td.length} out of bounds`);

  // Zero raw English enums, zero robotic comma-lists, local grounding, zero banned punct
  for (const s of [tp, tpr, td]) {
    assert.equal(RAW_ENUM_RE.test(s), false, `${p.id}: raw English enum leaked in prose: ${s}`);
    assert.equal(BANNED_PUNCT_RE.test(s), false, `${p.id}: banned punct in prose`);
    assert.equal(LONE_SURROGATE_RE.test(s), false, `${p.id}: lone surrogate in prose`);
    assert.equal(detectPii(s), null, `${p.id}: unexpected PII hit in prose`);
    for (const sent of s.split(/[.!?]\s*/).filter(Boolean)) {
      assert.ok(sent.split(',').length <= 5, `${p.id}: robotic comma list in sentence: ${sent}`);
    }
  }
  const placeAnchor = p.gu || p.sido;
  assert.ok(tp.includes(placeAnchor), `${p.id}: persona prose must mention local anchor ${placeAnchor}`);
}

assert.equal(personaTexts.size, 360, '100% unique persona prose across 360 citizens');
assert.ok(profTexts.size >= 340, `professional prose uniqueness ${profTexts.size}/360 must be >= 340`);
assert.ok(dailyTexts.size >= 340, `dailyCivic prose uniqueness ${dailyTexts.size}/360 must be >= 340`);
const avgProseChars = totalProseChars / personas.length;
assert.ok(avgProseChars <= 285, `combined avg prose chars ${avgProseChars.toFixed(1)} must be <= 285`);

// On-demand prompt & interview materializers
const sampleP = personas[0];
const pCompact1 = buildPersonaPrompt(sampleP, { style: 'compact' });
const pCompact2 = buildPersonaPrompt(sampleP, { style: 'compact' });
const pNemotron = buildPersonaPrompt(sampleP, { style: 'nemotron' });
const pSimile = buildPersonaPrompt(sampleP, { style: 'simile' });
assert.equal(pCompact1, pCompact2, 'compact prompt must be deterministic');
assert.notEqual(pCompact1, pNemotron, 'compact and nemotron prompts must differ');
assert.notEqual(pCompact1, pSimile, 'compact and simile prompts must differ');
assert.notEqual(pNemotron, pSimile, 'nemotron and simile prompts must differ');
assert.ok(pNemotron.includes('[페르소나]') && pNemotron.includes('[직업 배경]') && pNemotron.includes('[성격 지표]'));
assert.ok(pSimile.includes('[심리학자 소견]') && pSimile.includes('[경제학자 소견]') && pSimile.includes('[사회학자 소견]'));
for (const pr of [pCompact1, pNemotron, pSimile]) {
  assert.equal(BANNED_PUNCT_RE.test(pr), false);
  assert.equal(LONE_SURROGATE_RE.test(pr), false);
  assert.equal(detectPii(pr), null);
}
assert.throws(() => buildPersonaPrompt(sampleP, { style: 'invalid_style' }), TypeError);

const iv1 = synthesizeInterview(sampleP);
const iv2 = synthesizeInterview(sampleP);
assert.deepEqual(iv1, iv2, 'synthesizeInterview must be deterministic');
assert.equal(iv1.questions.length, 10, 'interview must have 10 questions');
assert.deepEqual(
  iv1.questions.map(q => q.q),
  ['life', 'housing', 'household', 'commute', 'work', 'social', 'values', 'trust', 'outlook', 'wish'],
);
for (const q of iv1.questions) {
  assert.ok(typeof q.text === 'string' && q.text.length > 0);
  assert.ok(typeof q.a === 'string' && q.a.length > 5);
  assert.equal(BANNED_PUNCT_RE.test(q.a), false);
  assert.equal(detectPii(q.a), null);
}
assert.deepEqual(Object.keys(iv1.reflections).sort(), ['economist', 'psychologist', 'sociologist']);
for (const v of Object.values(iv1.reflections)) {
  assert.ok(typeof v === 'string' && v.length > 10);
  assert.equal(BANNED_PUNCT_RE.test(v), false);
  assert.equal(detectPii(v), null);
}

// =========================================================================
// Section 4: Compact v2 Codec Lossless Round-Trip, Size Reduction & v1 Compat
// =========================================================================
const hydratedCorpus = {
  schema: SCHEMA_V2,
  version: 2,
  generatedBy: 'tests/persona-modules.mjs',
  seed: 2026,
  count: personas.length,
  synthetic: true,
  estimated: true,
  piiFree: true,
  license: 'CC-BY-4.0',
  provenance: {
    tables: 'public/data/npc/ko-personas-tables.json (CC-BY-4.0)',
    demography: 'research/seoulsim/data/korea-targets.json (KOSIS DT_1B04005N Dec 2024, measured: true)',
    psyche: 'public/data/npc/psyche.json (Statistics Korea 2024 and KDCA 2024 calibrated model)',
    tenure: 'public/lib/tenure.js (2025 Population and Housing Census Table 44)',
  },
  stratificationSummary: {
    sidoCounts,
    seoulGuCounts,
    ageBandCounts,
    kosisAgeBandTvd: Math.round(ageBandTvd * 1e5) / 1e5,
    kosisSidoTvd: Math.round(sidoTvd * 1e5) / 1e5,
  },
  disclaimer: 'Synthetic Korean citizen persona corpus (estimated: true, piiFree: true).',
  personas,
};

const encoded1 = encodeCompactCorpus(hydratedCorpus);
const encoded2 = encodeCompactCorpus(hydratedCorpus);
assert.equal(encoded1.schema, SCHEMA_V2);
assert.equal(encoded1.version, 2);
assert.equal(encoded1.synthetic, true);
assert.equal(encoded1.estimated, true);
assert.equal(encoded1.piiFree, true);
assert.ok(encoded1.dict && typeof encoded1.dict === 'object');
assert.equal(encoded1.personas.length, 360);

for (const row of encoded1.personas) {
  assert.equal(Object.hasOwn(row, 'synthetic'), false, 'hoisted synthetic must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'estimated'), false, 'hoisted estimated must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'piiFree'), false, 'hoisted piiFree must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'interview'), false, 'interview must not be stored on disk');
  assert.equal(row.bh.length, 6);
  for (const tuple of row.bh) assert.equal(tuple.length, 5, 'default-context bh tuple must be length 5');
  assert.equal(row.pr.length, 3, 'prose tuple must have 3 elements');
}

const rawV2a = serializeCompactCorpus(encoded1);
const rawV2b = serializeCompactCorpus(encoded2);
assert.equal(rawV2a, rawV2b, 'compact v2 serialization must be byte-identical');
assert.equal(computeCorpusSha256(rawV2a), computeCorpusSha256(rawV2b));
assert.equal(BANNED_PUNCT_RE.test(rawV2a), false, 'serialized compact v2 must have 0 banned punctuation');

const compactBytes = Buffer.byteLength(rawV2a, 'utf8');
const v1BaselineBytes = 1208196;
const reductionVsV1 = 1 - compactBytes / v1BaselineBytes;
const expandedV2WithInterviews = JSON.stringify({
  ...hydratedCorpus,
  personas: personas.map(p => ({ ...p, interview: synthesizeInterview(p) })),
});
const expandedBytes = Buffer.byteLength(expandedV2WithInterviews, 'utf8');
const reductionVsExpanded = 1 - compactBytes / expandedBytes;

assert.ok(compactBytes <= COMPACT_MAX_BYTES, `compact v2 bytes ${compactBytes} exceeds ${COMPACT_MAX_BYTES}`);
assert.ok(reductionVsV1 > 0.62, `reduction vs v1 (${(reductionVsV1 * 100).toFixed(2)}%) must exceed 62%`);
assert.ok(reductionVsExpanded > 0.60, `reduction vs expanded v2 (${(reductionVsExpanded * 100).toFixed(2)}%) must exceed 60%`);

const parsedV2 = JSON.parse(rawV2a);
assertNoNegZeroOrNonFinite(parsedV2, 'compactV2');
const decodedCorpus = decodeCompactCorpus(parsedV2);
assert.equal(decodedCorpus.schema, SCHEMA_V2);
assert.equal(decodedCorpus.formatVersion, 2);
assert.equal(decodedCorpus.personas.length, 360);
assertNoNegZeroOrNonFinite(decodedCorpus, 'decodedV2');

for (let i = 0; i < personas.length; i++) {
  assert.deepEqual(decodedCorpus.personas[i], personas[i], `lossless round-trip mismatch at persona[${i}] (${personas[i].id})`);
  const singleDecoded = decodeCompactPersona(parsedV2.personas[i], parsedV2.dict, parsedV2);
  assert.deepEqual(singleDecoded, personas[i], `decodeCompactPersona mismatch at persona[${i}]`);
}

// Custom 6-tuple behavioralHistory context round-trip
const customCtxPersona = structuredClone(personas[0]);
customCtxPersona.behavioralHistory[0].context = 'custom_imported_policy_event';
const customEnc = encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [customCtxPersona] });
assert.equal(customEnc.personas[0].bh[0].length, 6, 'non-default context should encode as 6-tuple');
const customDec = decodeCompactCorpus(JSON.parse(serializeCompactCorpus(customEnc)));
assert.deepEqual(customDec.personas[0], customCtxPersona, '6-tuple non-default context must round-trip losslessly');

// v1 backward compatibility (read real v1 disk file if present, plus synthetic v1 object)
const v1Sample = {
  schema: SCHEMA_V1,
  version: 1,
  seed: 2026,
  count: 1,
  synthetic: true,
  estimated: true,
  piiFree: true,
  personas: [{
    ...personas[0],
    interview: synthesizeInterview(personas[0]),
  }],
};
const decodedV1 = decodeCompactCorpus(v1Sample);
assert.equal(decodedV1.schema, SCHEMA_V1);
assert.equal(decodedV1.formatVersion, 1);
assert.deepEqual(decodedV1.personas[0], v1Sample.personas[0], 'v1 corpus must decode losslessly');

if (fs.existsSync('research/seoulsim/data/kr-deep-personas.json')) {
  const diskRaw = JSON.parse(fs.readFileSync('research/seoulsim/data/kr-deep-personas.json', 'utf8'));
  const diskDec = decodeCompactCorpus(diskRaw);
  assert.equal(diskDec.personas.length, diskRaw.personas.length);
  assert.ok(diskDec.personas[0].id && typeof diskDec.personas[0].age === 'number');
}

// =========================================================================
// Section 5: Selective Modular Composition (persona-modules/index.mjs)
// =========================================================================
assert.deepEqual(
  PERSONA_MODULE_NAMES,
  ['pgm', 'psyche', 'bounded', 'history', 'narrative', 'interview', 'prompt'],
);

const onlyPgm = composePersona({ id: 'mod-1', sido: '서울', gu: '마포구', age: 31, sex: '여성' }, { modules: ['pgm'] });
assert.equal(onlyPgm.id, 'mod-1');
assert.equal(onlyPgm.sido, '서울');
assert.equal(onlyPgm.gu, '마포구');
assert.equal(onlyPgm.age, 31);
assert.equal(onlyPgm.birthYear, REFERENCE_YEAR - 31);
assert.equal(Object.hasOwn(onlyPgm, 'psyche'), false);
assert.equal(Object.hasOwn(onlyPgm, 'boundedRationality'), false);
assert.equal(Object.hasOwn(onlyPgm, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(onlyPgm, 'narratives'), false);
assert.equal(Object.hasOwn(onlyPgm, 'interview'), false);
assert.equal(Object.hasOwn(onlyPgm, 'systemPrompt'), false);

const pgmPsyBr = composePersona('mod-2', { modules: ['pgm', 'psyche', 'bounded'] });
assert.ok(pgmPsyBr.psyche && pgmPsyBr.boundedRationality);
assert.equal(Object.hasOwn(pgmPsyBr, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'narratives'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'interview'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'systemPrompt'), false);

const pgmNarrPrompt = composePersona(2026, { modules: ['pgm', 'narrative', 'prompt'], promptStyle: 'nemotron' });
assert.ok(pgmNarrPrompt.narratives && typeof pgmNarrPrompt.systemPrompt === 'string');
assert.ok(pgmNarrPrompt.systemPrompt.includes('[페르소나]'));
assert.equal(Object.hasOwn(pgmNarrPrompt, 'psyche'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'boundedRationality'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'interview'), false);

const full7 = composePersona('mod-full', { modules: [...PERSONA_MODULE_NAMES], promptStyle: 'simile' });
assert.ok(full7.psyche && full7.boundedRationality);
assert.equal(full7.behavioralHistory.length, 6);
assert.deepEqual(Object.keys(full7.narratives).sort(), ['dailyCivic', 'persona', 'professional']);
assert.equal(full7.interview.questions.length, 10);
assert.ok(full7.systemPrompt.includes('[심리학자 소견]'));

// Reject invalid modules / non-array / sparse / unknown module names
assert.throws(() => composePersona('bad-1', { modules: ['pgm', 'unknown_mod'] }), TypeError);
assert.throws(() => composePersona('bad-2', { modules: [] }), TypeError);
assert.throws(() => composePersona('bad-3', { modules: 'pgm' }), TypeError);
const sparseMods = [];
sparseMods[1] = 'pgm';
assert.throws(() => composePersona('bad-4', { modules: sparseMods }), TypeError);
assert.throws(() => composePersona('bad-5', { modules: ['pgm', 'prompt'], promptStyle: 'xml' }), TypeError);

// =========================================================================
// Section 6: Hostile Input, Prototype-Pollution, Proxy & Hygiene Guards
// =========================================================================
const protoPayload = JSON.parse('{"__proto__":{"polluted":true}}');
assert.throws(() => composePersona(protoPayload, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona({ constructor: {} }, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona({ id: '__proto__' }, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona('__proto__', { modules: ['pgm'] }), TypeError);
assert.throws(() => encodeCompactCorpus(protoPayload), TypeError);
assert.throws(() => decodeCompactCorpus(protoPayload), TypeError);
assert.equal(({}).polluted, undefined, 'Object.prototype must never be polluted');

// Hostile Proxies throwing on get, ownKeys, getPrototypeOf
const hostileGetProxy = new Proxy({ id: 'x', modules: ['pgm'], personas: [], schema: SCHEMA_V2 }, {
  get() { throw new Error('boom-get'); },
});
const hostileKeysProxy = new Proxy({}, {
  ownKeys() { throw new Error('boom-keys'); },
});
const hostileProtoProxy = new Proxy({}, {
  getPrototypeOf() { throw new Error('boom-proto'); },
});
for (const hp of [hostileGetProxy, hostileKeysProxy, hostileProtoProxy]) {
  assert.throws(() => composePersona(hp, { modules: ['pgm'] }), TypeError);
  assert.throws(() => composePersona('ok-id', hp), TypeError);
  assert.throws(() => encodeCompactCorpus(hp), TypeError);
  assert.throws(() => decodeCompactCorpus(hp), TypeError);
}
assert.throws(() => buildPersonaPrompt(hostileGetProxy), TypeError);
assert.throws(() => synthesizeInterview(hostileGetProxy), TypeError);

// Sparse arrays must be rejected without reading Array.prototype
const sparsePersonas = [];
sparsePersonas[1] = personas[0];
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, personas: sparsePersonas }), TypeError);

// Non-finite numbers and -0 handling
const negZeroPersona = structuredClone(personas[0]);
negZeroPersona.dsrRatio = -0;
negZeroPersona.psyche.b5.O = -0;
const nzEnc = encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [negZeroPersona] });
assertNoNegZeroOrNonFinite(nzEnc, 'nzEnc');
const nzRaw = serializeCompactCorpus(nzEnc);
assert.equal(/(?<!\d)-0(?![.\d])/.test(nzRaw), false, 'serialized JSON must not contain bare -0 token');
assertNoNegZeroOrNonFinite(decodeCompactCorpus(JSON.parse(nzRaw)));

const nanPersona = structuredClone(personas[0]);
nanPersona.dsrRatio = Number.NaN;
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [nanPersona] }), TypeError);
const infPersona = structuredClone(personas[0]);
infPersona.incManKrw = Number.POSITIVE_INFINITY;
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [infPersona] }), TypeError);

// Out-of-range dict indices rejected cleanly
const badIdxCorpus = structuredClone(parsedV2);
badIdxCorpus.personas[0].d[3] = 9999;
assert.throws(() => decodeCompactCorpus(badIdxCorpus), RangeError);

const negIdxCorpus = structuredClone(parsedV2);
negIdxCorpus.personas[0].d[3] = -1; // sido is non-nullable
assert.throws(() => decodeCompactCorpus(negIdxCorpus), RangeError);

const strIdxCorpus = structuredClone(parsedV2);
strIdxCorpus.personas[0].d[3] = 'toString';
assert.throws(() => decodeCompactCorpus(strIdxCorpus), RangeError);

const floatIdxCorpus = structuredClone(parsedV2);
floatIdxCorpus.personas[0].d[3] = 1.5;
assert.throws(() => decodeCompactCorpus(floatIdxCorpus), RangeError);

// Lone UTF-16 surrogates, control chars, and banned punctuation scrubbed safely
const dirtyTextPersona = structuredClone(personas[0]);
const bannedPunctSample = String.fromCharCode(0x2014, 0x2013, 0x00b7);
dirtyTextPersona.name = `김${bannedPunctSample}민\uD800\x01수`;
dirtyTextPersona.careerGoal = `목표${bannedPunctSample}\uD800달성\x07`;
const dirtyNarr = composeKoreanNarratives(dirtyTextPersona);
const dirtyPrompt = buildPersonaPrompt(dirtyTextPersona, { style: 'compact' });
const dirtyIv = synthesizeInterview(dirtyTextPersona);
for (const s of [dirtyNarr.persona, dirtyNarr.professional, dirtyNarr.dailyCivic, dirtyPrompt, ...dirtyIv.questions.map(q => q.a)]) {
  assert.equal(BANNED_PUNCT_RE.test(s), false, 'banned punct must be scrubbed');
  assert.equal(LONE_SURROGATE_RE.test(s), false, 'lone surrogate must be scrubbed');
  assert.equal(/[\x00-\x1f\x7f-\x9f\ufeff]/.test(s), false, 'control chars must be scrubbed');
}

const elapsedMs = Date.now() - t0;
console.log(
  `persona-modules ok: 360 personas, ${compactBytes} B (${(reductionVsV1 * 100).toFixed(2)}% < v1), `
  + `avgProse=${avgProseChars.toFixed(1)}c, unique=${personaTexts.size}/${profTexts.size}/${dailyTexts.size}, `
  + `ls=${lifeSatMean.toFixed(2)}, lonely=${(lonelyRate * 100).toFixed(1)}%, stress=${(stressRate * 100).toFixed(1)}%, `
  + `lambdaSd=${lambdaSd.toFixed(3)}, tvd=${ageBandTvd.toFixed(4)}/${sidoTvd.toFixed(4)} (${elapsedMs} ms)`,
);
