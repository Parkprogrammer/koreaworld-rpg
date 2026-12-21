// The far crowd gate in the crowd tests (tests/helpers/crowd-budget.mjs) with synthetic timings: an isolated slow
// sample or window passes, a consistently doubled cost fails, and the near tier keeps its own budget.
import assert from 'node:assert/strict';
import { AMBIENT_MS, CITIZEN_MS, RETRIES, farCrowdSampler, median, settleFarCrowd } from './helpers/crowd-budget.mjs';

// windows: per-frame far crowd ms of each window of six 30-frame samples, as the scene would produce them in turn
const judge = async (near, windows) => {
  let spent = 0, w = 0, k = 0; const step = () => { spent += windows[Math.min(w, windows.length - 1)][k] * 30; if (++k === 6) { k = 0; w++; } };
  const ab = farCrowdSampler(() => spent);
  for (let i = 0; i < 6; i++) { step(); ab.mark(30); }
  await settleFarCrowd(ab, async () => step());
  return { pass: near < CITIZEN_MS && !(ab.ms() >= AMBIENT_MS), ms: ab.ms(), tries: ab.windows.length };
};
const avg = a => a.reduce((x, y) => x + y) / a.length;

assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5);
const base = [.62, .64, .66, .63, .65, .64];
let r = await judge(.5, [base]);
assert.ok(r.pass && r.tries === 1, 'typical far crowd passes in one window');
// one sample four times slower: the window mean is over budget, the median is not
const spike = [.62, .64, 2.6, .63, .65, .64];
assert.ok(avg(spike) >= AMBIENT_MS);
r = await judge(.5, [spike]); assert.ok(r.pass && r.tries === 1, 'an isolated slow sample is handled');
// a whole slow window (a busy stretch on the runner, as measured at Seomyeon) is measured again and passes
r = await judge(.5, [base.map(v => v + .25), base]); assert.ok(r.pass && r.tries === 2, 'an isolated slow window is handled');
// a doubled cost is slow in every window, retries included
r = await judge(.5, [base.map(v => v * 2)]); assert.ok(!r.pass && r.tries === RETRIES + 1, 'a consistently doubled far crowd cost is rejected');
// the counterexample from review: far tier .65 to 1.30 ms with the near tier at .5 ms
assert.ok((await judge(.5, [Array(6).fill(.65)])).pass && !(await judge(.5, [Array(6).fill(1.3)])).pass, '.65 to 1.30 ms is rejected');
// slow in four samples of six in every window: rejected
assert.ok(!(await judge(.5, [[.65, 1.3, 1.3, .65, 1.3, 1.3]])).pass, 'a doubling in most samples is rejected');
assert.ok(!(await judge(CITIZEN_MS, [base])).pass, 'near tier over its own budget fails');
console.log('[PASS] far crowd gate: isolated slow sample and window handled, doubled cost rejected');
