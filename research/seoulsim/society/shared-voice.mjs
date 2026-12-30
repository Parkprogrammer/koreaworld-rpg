// No names, peer IDs, scores, job samples or meeting places leave the service.
import { relationship } from './shared-ties.mjs';
import { remembersCircle, sharingBreak } from './shared-circle.mjs';
import { activeWorkChoice, comparingJobs, preference } from './shared-work.mjs';

export function socialFacts(m, t, hot) {
  if (!m.bonds?.length) return;
  const facts = {};
  for (const bond of m.bonds) {
    const status = relationship(m, bond.peer, t);
    if (status?.friend) facts.companion = true;
    if (status?.avoiding) facts.apart = true;
  }
  const job = activeWorkChoice(m, t);
  if (job) {
    facts.career = { field: job.field, stage: job.stage, reason: job.reason, estimated: true };
    if (comparingJobs(m, t)) facts.career.focus = 'compare';
    const choice = preference(m, t);
    if (choice) facts.career.preference = choice;
  }
  if (remembersCircle(m, t)) facts.circle = sharingBreak(m, t, hot) ? 'together' : 'known';
  return facts;
}

// Derive these at read time. Caching by hour would make a five-minute
// conversation appear to continue after someone leaves.
export function presentMoment(facts) {
  if (facts?.circle === 'together') return '셋이 이렇게 쉬는 것도 좋네.';
  if (facts?.career?.focus === 'compare') {
    const c = facts.career;
    const reason = { pay: '월급', fit: '적성', commute: '출퇴근 시간' }[c.reason];
    return `${c.field}직 쪽은 ${reason} 면에서 어떨까?`;
  }
}
