// The loading screen stays until the street stands (public/app-ext/near-ready.js), and a phone keeps the picture quality its
// player picked (public/mobile/mobile.js). No browser. node tests/near-ready.mjs
import assert from 'node:assert/strict';
import { CALM, nearReady } from '../public/app-ext/near-ready.js';

function city({ tiles = 0, shaders = 0, busy = 0 } = {}) {
  let frame = 0;
  const left = { tiles, shaders, busy }, game = { get worldFrames() { return ++frame; }, streamer: {
    stats: () => ({ inFlight: 0, queued: 0, commitQueueLen: left.tiles }), flushCommits() { left.tiles--; },
  } };
  const renderer = { get unfinished() { return left.shaders && left.shaders--; } };
  return { left, game, renderer, busy: () => !!left.busy && !!left.busy--, work: { pending: 0 } };
}
{
  const c = city({ tiles: 5, shaders: 12, busy: 8 }), said = []; let built;
  const wait = nearReady({ ...c, built: new Promise(ok => { built = ok; }), step: 1, max: 5000, say: p => said.push(p) });
  setTimeout(built, 60);
  const r = await wait;
  assert.ok(r.whole && r.ms >= 55, 'opened before the modules of the street were made');
  assert.deepEqual(c.left, { tiles: 0, shaders: 0, busy: 0 }, 'opened with something left to do');
  assert.ok(said.length && said.every((p, i) => p < 1 && p >= (said[i - 1] ?? 0)), 'progress goes backwards');
}
{ // A line that never ends must not lock the player out.
  const c = city(), r = await nearReady({ ...c, built: new Promise(() => {}), step: 1, max: 60 });
  assert.ok(!r.whole && r.left > 0 && r.ms < 1000);
}
{ // Without new pictures nothing says that the street is whole. A module that failed does not hold the screen.
  const r = await nearReady({ game: { worldFrames: 3 }, built: Promise.resolve(), step: 1, max: 60 });
  assert.equal(r.whole, false);
  const c = city(), ok = await nearReady({ ...c, built: Promise.reject(new Error('x')), step: 1, max: 2000 });
  assert.ok(ok.whole && CALM > 1);
}
console.log('[PASS] the loading screen waits for tiles, shaders and modules, tells its progress, and ends in any case');

class Element extends EventTarget {
  dataset = {}; style = { setProperty() {} }; classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  append() {} prepend() {} remove() {} setAttribute() {} getAttribute() { return null; } removeAttribute() {}
}
const page = new EventTarget(), store = new Map();
Object.assign(globalThis, {
  document: Object.assign(new EventTarget(), { body: new Element(), querySelectorAll: () => [], createElement: () => new Element(), getElementById: () => null }),
  location: { search: '?touch=1' }, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, window: globalThis,
  addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page),
  localStorage: { getItem: k => store.get(k) ?? null },
});
const { createMobileTouch } = await import('../public/mobile/mobile.js');
const pick = q => store.set('seoulworld.ui.v1', JSON.stringify({ q }));
const phone = q => {
  pick(q);
  const env = { quality: 'high', setQuality(v) { this.quality = v; } };
  const renderer = { ratio: 2, shadowMap: { enabled: true }, setPixelRatio(v) { this.ratio = v; }, getPixelRatio() { return this.ratio; } };
  const st = { mode: 'walk', pos: { x: 0, z: 0 }, camDist: 20, camYaw: 0, camPitch: 0 };
  return { env, renderer, ui: createMobileTouch({ st, keys: new Set(), vehicles: { isAircraft: false }, env, renderer }) };
};
const seen = ({ env, renderer, ui }) => [env.quality, ui.lowSpecActive, renderer.ratio];
for (const [q, want] of [['', ['low', true, 1]], ['low', ['low', true, 1]], ['med', ['med', true, 2]], ['high', ['high', false, 2]]]) {
  const p = phone(q); p.ui.update(1 / 60, 1 / 60);
  assert.deepEqual(seen(p), want, `a phone with "${q}" picked`);
  if (q === 'high') { for (let i = 0; i < 5; i++) p.ui.evaluateFpsSample(20); assert.deepEqual(seen(p), want, 'a slow minute throws the pick away'); }
  p.ui.dispose();
}
const p = phone(''); pick('high'); p.ui.followPick(); assert.equal(p.ui.lowSpecActive, false); assert.equal(p.env.quality, 'high');
pick('low'); p.ui.followPick(); assert.equal(p.ui.lowSpecActive, true); assert.equal(p.renderer.ratio, 1); p.ui.dispose();
console.log('[PASS] a phone keeps the quality its player picked, and its own small one without a pick');
