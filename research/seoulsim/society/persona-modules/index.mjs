// Composable modular entrypoint for KO-OP's Nemotron-Korea persona engine.
// Supports selective module composition via composePersona(seedOrSpec, { modules })
// and re-exports all PGM, Korean prose/prompt/interview, and compact v2 codec APIs.
//
// Pure Node.js 22 ESM, zero external dependencies, zero imports from scripts/.

import {
  samplePgmDemographics,
  computePsycheForPersona,
  computeBoundedRationality,
  buildPreSimBehavioralHistory,
  loadReferenceTables,
} from './pgm-korea.mjs';
import {
  composeKoreanNarratives,
  synthesizeInterview,
  buildPersonaPrompt,
  PROMPT_STYLES,
} from './narrative-ko.mjs';
import {
  FORBIDDEN_OBJECT_KEYS,
  safeCloneUntrusted,
} from './codec-compact.mjs';

export const PERSONA_MODULE_NAMES = Object.freeze([
  'pgm',
  'psyche',
  'bounded',
  'history',
  'narrative',
  'interview',
  'prompt',
]);

const VALID_MODULE_SET = new Set(PERSONA_MODULE_NAMES);
const DEFAULT_MODULES = Object.freeze(['pgm', 'psyche', 'bounded', 'history', 'narrative']);

function parseModulesOption(rawModules) {
  if (rawModules === undefined) return DEFAULT_MODULES.slice();
  if (!Array.isArray(rawModules) || rawModules.length === 0) {
    throw new TypeError('opts.modules must be a non-empty array of valid module names');
  }
  const selected = [];
  const seen = new Set();
  for (let i = 0; i < rawModules.length; i++) {
    if (!Object.hasOwn(rawModules, i)) {
      throw new TypeError(`sparse opts.modules array at index ${i}`);
    }
    const name = rawModules[i];
    if (typeof name !== 'string' || FORBIDDEN_OBJECT_KEYS.has(name) || !VALID_MODULE_SET.has(name)) {
      throw new TypeError(`unknown persona module: ${String(name)}`);
    }
    if (!seen.has(name)) {
      seen.add(name);
      selected.push(name);
    }
  }
  return selected;
}

function parseSeedOrSpec(rawInput) {
  if (typeof rawInput === 'number') {
    if (!Number.isFinite(rawInput)) {
      throw new TypeError('numeric seed must be finite');
    }
    const seed = Math.trunc(rawInput);
    return { slot: { id: `kr-p-${String(Math.abs(seed) % 1000).padStart(3, '0')}`, seed }, seed };
  }
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed || FORBIDDEN_OBJECT_KEYS.has(trimmed)) {
      throw new TypeError('invalid persona id/seed string');
    }
    return { slot: { id: trimmed, seed: 2026 }, seed: 2026 };
  }
  if (rawInput && typeof rawInput === 'object') {
    const cloned = safeCloneUntrusted(rawInput, { maxDepth: 6, maxNodes: 512 });
    if (Array.isArray(cloned)) {
      throw new TypeError('seedOrSpec cannot be an array');
    }
    if (cloned.id !== undefined) {
      if (typeof cloned.id !== 'string' || !cloned.id.trim() || FORBIDDEN_OBJECT_KEYS.has(cloned.id.trim())) {
        throw new TypeError('invalid spec.id');
      }
    }
    const seed = Number.isInteger(cloned.seed) ? cloned.seed : 2026;
    return { slot: cloned, seed };
  }
  throw new TypeError('seedOrSpec must be a finite number, non-empty string, or plain spec object');
}

export function composePersona(seedOrSpec, rawOpts = {}) {
  if (rawOpts !== undefined && rawOpts !== null && typeof rawOpts !== 'object') {
    throw new TypeError('opts must be an object');
  }
  let optsObj = {};
  let tables = null;
  let koreaTargets = null;
  let psycheParams = null;
  let kosis = null;
  let usedNames = null;

  if (rawOpts && typeof rawOpts === 'object') {
    // Safely probe optional pre-loaded reference tables & usedNames without deep-cloning large tables
    let rawKeys;
    try {
      const proto = Object.getPrototypeOf(rawOpts);
      if (Array.isArray(rawOpts) || (proto !== Object.prototype && proto !== null)) {
        throw new TypeError('opts must be a plain object');
      }
      rawKeys = Object.keys(rawOpts);
    } catch (err) {
      throw err instanceof TypeError ? err : new TypeError('hostile opts object rejected');
    }

    for (let i = 0; i < rawKeys.length; i++) {
      const k = rawKeys[i];
      if (FORBIDDEN_OBJECT_KEYS.has(k)) {
        throw new TypeError(`forbidden key in opts: ${k}`);
      }
      let v;
      try {
        if (!Object.hasOwn(rawOpts, k)) continue;
        v = rawOpts[k];
      } catch {
        throw new TypeError(`hostile getter in opts.${k}`);
      }
      if (k === 'tables') tables = v;
      else if (k === 'koreaTargets') koreaTargets = v;
      else if (k === 'psycheParams') psycheParams = v;
      else if (k === 'kosis') kosis = v;
      else if (k === 'usedNames') {
        if (v !== undefined && v !== null && !(v instanceof Set)) {
          throw new TypeError('opts.usedNames must be a Set');
        }
        usedNames = v || null;
      } else {
        optsObj[k] = safeCloneUntrusted(v, { maxDepth: 4, maxNodes: 128 });
      }
    }
  }

  const modules = parseModulesOption(optsObj.modules);
  const modSet = new Set(modules);
  const promptStyle = optsObj.promptStyle === undefined ? 'compact' : optsObj.promptStyle;
  if (typeof promptStyle !== 'string' || !PROMPT_STYLES.includes(promptStyle)) {
    throw new TypeError(`invalid promptStyle: must be one of ${PROMPT_STYLES.join(', ')}`);
  }

  const { slot, seed: specSeed } = parseSeedOrSpec(seedOrSpec);
  const seed = Number.isInteger(optsObj.seed) ? optsObj.seed : specSeed;
  const ref = (tables && koreaTargets && psycheParams)
    ? { tables, koreaTargets, psycheParams, kosis }
    : loadReferenceTables();

  const pgm = samplePgmDemographics(slot, {
    seed,
    tables: ref.tables,
    koreaTargets: ref.koreaTargets,
    psycheParams: ref.psycheParams,
    kosis: ref.kosis,
    usedNames,
  });
  const key = `${seed}:${pgm.id}`;

  // Resolve internal calculation dependencies without polluting output with unrequested sections
  const needPsyche = modSet.has('psyche') || modSet.has('bounded') || modSet.has('history')
    || modSet.has('narrative') || modSet.has('interview') || modSet.has('prompt');
  const needBounded = modSet.has('bounded') || modSet.has('history')
    || modSet.has('narrative') || modSet.has('interview') || modSet.has('prompt');
  const needHistory = modSet.has('history') || (modSet.has('prompt') && promptStyle === 'simile');
  const needNarrative = modSet.has('narrative') || modSet.has('prompt');

  const psyche = needPsyche ? computePsycheForPersona(pgm, key, ref.psycheParams) : null;
  const boundedRationality = needBounded
    ? computeBoundedRationality(
        psyche.b5,
        psyche,
        pgm.age,
        pgm.incomeTier,
        pgm.dsrRatio,
        psyche.nunchi,
        pgm.speechRegister,
        key,
      )
    : null;
  const behavioralHistory = needHistory
    ? buildPreSimBehavioralHistory(pgm, boundedRationality, psyche, pgm.digitalAdoption, key)
    : null;

  const fullContext = {
    ...pgm,
    ...(psyche ? { psyche } : {}),
    ...(boundedRationality ? { boundedRationality } : {}),
    ...(behavioralHistory ? { behavioralHistory } : {}),
  };

  const narratives = needNarrative ? composeKoreanNarratives(fullContext) : null;
  if (narratives) fullContext.narratives = narratives;

  const result = modSet.has('pgm')
    ? { ...pgm }
    : { id: pgm.id, name: pgm.name };

  if (modSet.has('psyche')) result.psyche = psyche;
  if (modSet.has('bounded')) result.boundedRationality = boundedRationality;
  if (modSet.has('history')) result.behavioralHistory = behavioralHistory;
  if (modSet.has('narrative')) result.narratives = narratives;
  if (modSet.has('interview')) result.interview = synthesizeInterview(fullContext);
  if (modSet.has('prompt')) result.systemPrompt = buildPersonaPrompt(fullContext, { style: promptStyle });

  result.synthetic = true;
  result.estimated = true;
  result.piiFree = true;
  return result;
}

export * from './pgm-korea.mjs';
export * from './narrative-ko.mjs';
export * from './codec-compact.mjs';
