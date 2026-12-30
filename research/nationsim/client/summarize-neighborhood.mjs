// Count actual mutual exchanges once, including a still-fresh visitor who
// was observed on the preceding sample. Never print IDs, profiles or places.
import { createInterface } from 'node:readline';
import { MindService } from '../../seoulsim/society/mind-service.mjs';
import { preference } from '../../seoulsim/society/shared-work.mjs';
import { relationship } from '../../seoulsim/society/shared-ties.mjs';

const server = new MindService({ personaCorpusPath: null, hot: 64, cold: 10000 });
const pairs = new Map(), friends = new Set(), distance = new Set(), groups = new Set();
const inquiries = new Set(), seekers = new Set(), comparisons = new Set();
const stayed = new Set(), pursuing = new Set();
let visits = 0, exchanges = 0, contacts = 0, gatherings = 0, reunions = 0;
for await (const line of createInterface({ input: process.stdin })) {
  const [seconds, rows] = JSON.parse(line), t = seconds / 3600;
  const profiles = Object.fromEntries(rows.map(p => ['nsim:' + p.nsim + ':0', p]));
  await server.tick(t, Object.keys(profiles), profiles);
  const round = server.socialTick(t, { seed: 42, maxPairs: 64 });
  visits += rows.length;
  contacts += round.pairs;
  gatherings += round.gatherings || 0;
  reunions += round.reunions || 0;
  for (const m of server.hot.values()) {
    if (m.circle?.at === t) groups.add([m.id, m.circle.one, m.circle.two].sort().join('/'));
    if (m.workChoice?.at === t) (m.workChoice.stage === 'ask' ? inquiries : seekers).add(m.id);
    if (m.workChoice?.check === t) {
      seekers.add(m.id);
      comparisons.add(m.id);
    }
    if (m.workChoice?.check != null) {
      const choice = preference(m, t);
      if (choice) (choice === 'stay' ? stayed : pursuing).add(m.id);
    }
    const other = m.encounter;
    if (other?.at !== t || m.id >= other.peer) continue;
    const peer = server.hot.get(other.peer);
    const a = relationship(m, peer.id, t), b = relationship(peer, m.id, t);
    if (a?.last !== t || b?.last !== t) continue;
    exchanges++;
    const key = m.id + '/' + peer.id;
    if (!pairs.has(key)) pairs.set(key, new Set());
    pairs.get(key).add(Math.floor(t / 24));
    if (a.friend && b.friend) friends.add(key);
    if (a.avoiding || b.avoiding) distance.add(key);
  }
}
console.log(JSON.stringify({
  seed: Number(process.argv[3]), arm: process.argv[2], visits, contacts, exchanges, distinctPairs: pairs.size,
  repeated: [...pairs.values()].filter(days => days.size > 1).length,
  ...(['wholesale', 'staggered'].includes(process.argv[2]) && {
    beforePairs: [...pairs.values()].filter(days => Math.min(...days) < 28).length,
    across: [...pairs.values()].filter(days => Math.min(...days) < 28 && Math.max(...days) >= 28).length,
  }),
  everMutualFriends: friends.size, everAvoided: distance.size, asked: inquiries.size, sought: seekers.size,
  compared: comparisons.size, stayed: stayed.size, pursuing: pursuing.size,
  circles: groups.size, gatherings, reunions,
}));
