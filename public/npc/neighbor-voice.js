// Speakers describe only their own experience. Keep typed questions, names,
// places and the identities of their friends out of the look-up.
const fields = { 사무: 'office work', 판매: 'sales', 서비스: 'service work', 단순노무: 'general labor' };
const factors = { pay: ['월급', 'the pay'], commute: ['출퇴근 시간', 'the commute'], fit: ['적성', 'the fit'] };

export function interest(text) {
  if (/(?:우리(?:는|도|가)?|너랑 나|나랑 너)\s*(?:아직\s*|이제\s*)?(?:친구|사이)|\bare we (?:still )?friends\b/i.test(text)) return;
  if (/이직|일자리|직장|직업|구직|취업|무슨 일|어떤 일|\b(?:jobs?|work|career)\b/i.test(text)) return 'career';
  if (/갈등|불편한 사람|싸웠|다퉜|서먹|어색한 사람|화해|\b(?:fight|argu\w*|disagreed|conflict)\b/i.test(text)) return 'strain';
  if (/친구|이웃|동네 모임|같이 쉬|친한|\b(?:friend\w*|neighbou?r\w*|together)\b/i.test(text)) return 'company';
}

export function describe(facts, topic, en) {
  if (!facts || !topic) return;
  const job = facts.career;
  if (topic === 'career' && job && typeof job.field === 'string' && typeof job.reason === 'string' &&
      Object.hasOwn(fields, job.field) && Object.hasOwn(factors, job.reason)) {
    const [ko, eng] = factors[job.reason], field = fields[job.field];
    if (job.stage === 'ask') return en
      ? `A friend works in ${field}. I'd like to ask about ${eng} next time.`
      : `친구가 ${job.field}직으로 일해요. 다음에 보면 ${ko} 얘기를 좀 더 들어보려고요.`;
    if (job.stage !== 'seek') return;
    if (job.focus === 'compare') return en
      ? `I'm using my break to compare ${eng} in ${field} with my current job.`
      : `마침 쉬는 김에 ${job.field}직으로 옮기면 ${ko} 면에서 어떨지 비교하고 있어요.`;
    if (job.preference === 'stay') return en
      ? `I looked into ${field}. There isn't enough of a difference in ${eng} for me to switch.`
      : `친구 얘길 듣고 ${job.field}직과 비교해 봤는데, ${ko} 면에서 굳이 옮길 이유가 없더라고요. 지금 일을 계속하려고요.`;
    if (job.preference === 'pursue') return en
      ? `I compared ${eng} after talking to a friend. I've decided to look for openings in ${field}.`
      : `친구 얘길 듣고 제게 중요한 ${ko}부터 비교해 봤어요. 이제 ${job.field}직 공고부터 찾아보려고요.`;
    return en
      ? `I'm looking into ${field} after talking to a friend. I'm weighing ${eng}.`
      : `친구 얘길 듣고 ${job.field}직도 알아보고 있어요. 지금은 ${ko} 때문에 고민 중이에요.`;
  }
  if (topic === 'strain' && facts.apart === true) return en
    ? "We kept disagreeing. I'd like a little space for now."
    : '몇 번 얘기해도 생각이 자꾸 엇갈려서요. 당분간은 좀 따로 지내려고요.';
  if (topic !== 'company') return;
  if (facts.circle === 'together') return en
    ? "We're taking a break together, all three of us."
    : '지금 셋이서 잠깐 쉬고 있어요. 다들 시간이 맞았거든요.';
  if (facts.circle === 'known') return en
    ? 'There are two people I take a break with when our schedules line up.'
    : '시간이 맞으면 같이 쉬는 이웃이 둘 있어요.';
  if (facts.companion === true) return en
    ? 'I made a friend just by stopping to talk whenever we crossed paths.'
    : '마주칠 때마다 얘기를 조금씩 나누다 보니 친구가 됐어요.';
}
