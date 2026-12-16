import assert from 'node:assert/strict';
import { afterStartPaint, startWhenReady, firstFrames } from '../src/startup.js';

for (const background of [false, true]) {
  let frame, started = 0;
  const timers = new Map();
  afterStartPaint(() => started++, f => { frame = f; }, (f, ms) => timers.set(ms, f));
  assert.equal(started, 0);
  if (background) timers.get(250)();
  frame();
  assert.equal(started, Number(background), 'paint does not block on city construction');
  timers.get(0)();
  timers.get(250)();
  assert.equal(started, 1);
}

let opens = 0;
const open = () => { opens++; };
await startWhenReady(open, async ready => {
  assert.equal(opens, 0);
  ready();
  assert.equal(opens, 1, 'descent can render before its animation resolves');
  ready();
});
assert.equal(opens, 1);
await startWhenReady(open, async () => {});
assert.equal(opens, 2, 'unavailable citizen can still enter');
await assert.rejects(startWhenReady(open, async () => { throw new Error('network'); }), /network/);
assert.equal(opens, 3);
let finish;
const late = startWhenReady(open, () => new Promise(done => { finish = done; }), null, 1);
await new Promise(resolve => setTimeout(resolve, 15));
assert.equal(opens, 4);
finish();
await late;
assert.equal(opens, 4, 'late response cannot start a second game loop');

// A first-time mobile player needs the same immediate request as a saved
// profile. An unfinished outfit must never hold the first playable frame.
{
  let requested = 0, entered = 0, dressed;
  const avatar = { ensureReady() { requested++; return new Promise(resolve => { dressed = resolve; }); } };
  const starting = startWhenReady(() => entered++, async () => {}, avatar);
  assert.equal(requested, 1);
  await starting;
  assert.equal(entered, 1);
  dressed();
  await Promise.resolve();
  assert.equal(entered, 1);
}

let created = 0, freed = 0, status = 1, lost = false;
const gl = {
  SYNC_GPU_COMMANDS_COMPLETE: 5, TIMEOUT_EXPIRED: 1,
  isContextLost: () => lost,
  fenceSync(type, flags) { assert.deepEqual([type, flags], [5, 0]); return ++created; },
  clientWaitSync(fence, flags, timeout) {
    assert.equal(lost, false);
    assert.deepEqual([fence, flags, timeout], [created, 0, 0]);
    return status;
  },
  deleteSync(fence) { assert.equal(fence, ++freed); },
};
const queue = firstFrames(gl);
assert.ok(queue.ready());
queue.submitted();
for (let n = 0; n < 30; n++) assert.equal(queue.ready(), false);
assert.equal(created, 1);
lost = true;
assert.ok(queue.ready());
queue.submitted();
assert.equal(created, 1);
lost = false;
status = 2;
for (let i = 0; i < 100; i++) {
  assert.ok(queue.ready());
  queue.submitted();
}
assert.equal(created, 12);
assert.equal(freed, created);
queue.rearm(3);
status = gl.TIMEOUT_EXPIRED;
queue.submitted();
for (let i = 0; i < 30; i++) {
  queue.rearm(6);
  queue.submitted();
  assert.equal(queue.ready(), false);
}
assert.equal(created, 13);
status = 2;
for (let i = 0; i < 20; i++) {
  assert.ok(queue.ready());
  queue.submitted();
}
assert.equal(created, 19);
assert.equal(freed, created);
queue.rearm(3);
queue.submitted();
queue.contextLost();
status = gl.TIMEOUT_EXPIRED;
assert.ok(queue.ready());
assert.equal(freed, 19);
console.log('[PASS] First city frame, citizen handoff, fallback, nonblocking GPU sync and context loss');
