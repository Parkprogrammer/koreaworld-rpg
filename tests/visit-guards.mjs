// The guard at Gwanghwamun (public/visit/guards-core.js): hours, the order of the change, nobody walks through a pier or a comrade, the drum
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../public/visit/guards-core.js';

assert.equal(R.program(2, 10.1).on, false, 'closed on Tuesday'); assert.equal(R.program(3, 10.1).show, 'change'); assert.equal(R.program(3, 14.2).show, 'change'); assert.equal(R.program(3, 11.1).show, 'watch');
assert.equal(R.program(3, 13.6).show, 'drill'); assert.equal(R.program(3, 12).show, null); assert.ok(R.program(3, 12).on && !R.program(3, 18).on); assert.equal(R.program(3, 10.1, true).show, null, 'not in the rain'); assert.ok(R.program(3, 10.1, true).on);
assert.ok(Math.abs(R.program(3, 10 + 1 / 60).t - 60) < 1e-6);
assert.deepEqual(R.next(3, 10.5), { day: 0, h: 11, kind: 'watch' }); assert.deepEqual(R.next(1, 15), { day: 2, h: 10, kind: 'change' }, 'Monday afternoon: Wednesday');

for (const end of [1200, 310]) {
  const C = R.change(end), all = [C.first, C.chief, ...C.old, ...C.fresh, ...C.flags], last = all.map(() => null); let close = 9;
  for (let t = 0; t < end; t += .1) {
    const P = all.map(w => ({ ...R.along(w, t) }));
    P.forEach((p, i) => {
      assert.ok(Number.isFinite(p.x + p.z + p.yaw)); if (last[i]) assert.ok(Math.hypot(p.x - last[i].x, p.z - last[i].z) < R.V * .1 + .02, `jump of ${i} at ${t}`); last[i] = p;
      if (Math.abs(p.z) < 6.3) assert.ok(Math.abs(p.x) < 2.3, `in the wall ${i} ${t} ${p.x} ${p.z}`); assert.ok(Math.abs(p.x) < 13.6 && p.z < 45, 'on the terrace');
      if (p.z > -40) assert.ok(Math.hypot(p.x - R.DRUM[0], p.z - R.DRUM[1]) > 1.6, 'clear of the drum');
      for (let j = 0; j < i; j++) if (p.z > -50) { const d = Math.hypot(p.x - P[j].x, p.z - P[j].z); if (d < close) close = d; assert.ok(d > .5, `${i} runs into ${j} at ${t.toFixed(1)}: ${d.toFixed(2)}`); }
    });
  }
  const at = (w, t) => { const p = R.along(w, t); return [p.x, p.z]; };
  assert.ok(R.along(C.chief, R.AT.second).z > 20, 'the relief is there at the second signal'); C.fresh.forEach((w, i) => assert.deepEqual(at(w, R.AT.third - 1), R.POSTS[i], 'at the posts by the third')); C.old.forEach(w => assert.ok(at(w, R.AT.home)[1] < -40, 'marched off')); assert.deepEqual(at(C.chief, R.AT.home), R.CHIEF);
  C.old.forEach((w, i) => assert.ok(!R.along(w, R.AT.third - 1).go, 'fallen in ' + i));
  console.log('closest', close.toFixed(2));
}
for (const n of R.PHRASES) { const w = R.SIGNALS[n]; assert.equal(R.judge(n, w.map(t => t + .3)).grade, 2); assert.equal(R.judge(n, w.slice(1)).grade, 0); }
assert.equal(R.judge('first', [0, 1.5, 2.6, 4.5, 4.9, 6.3]).grade, 1); assert.equal(R.judge('first', [0, .4, .8, 1.2, 1.6, 2]).grade, 0);
assert.equal(R.salute(.3), 2); assert.equal(R.salute(1), 1); assert.equal(R.salute(3), 0); assert.equal(R.rating({ line: 1, salutes: [2, 2, 2, 2], moved: 0 }), 3); assert.equal(R.rating({ line: .2, salutes: [0, 1, 0, 0], moved: 2 }), 1);
assert.ok(R.BEAT_LEN > 50 && R.BEAT_LEN < 90); for (let d = 0; d < R.BEAT_LEN; d += .5) { const p = R.beatAt(d); assert.ok(Math.abs(p.x) < 13 && p.z > 14 && p.z < 45); assert.ok(Math.hypot(p.x - R.DRUM[0], p.z - R.DRUM[1]) > 1.6); }
const src = ['guards.js', 'guards-core.js'].map(f => 'public/visit/' + f).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join(''); assert.ok(!/[\u2014\u2013\u00B7]/.test(src));
console.log('visit guards ok');
