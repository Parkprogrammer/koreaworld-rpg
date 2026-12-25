// Keeps the loading screen up until the street around the player stands. Before, it lifted after the first picture and the
// player watched shops, lamps and cars appear for 15 to 25 s. Behind the screen frames may be long, so the same work ends sooner.
//   game     __game            renderer  leaves things out while their shaders are made (`unfinished`, WebGPU renderer only)
//   work     src/frame-work.js built     settles once the modules of the street have been made, one after the other
//   busy()   true while a street module still fills in what is near
//   say(p)   progress, 0 to 1, never backwards
// Ends when nothing has been left to do for a few pictures in a row, or after `max` ms: a slow line must not lock the player out,
// and what is far away goes on arriving in play as always.
const wait = ms => new Promise(ok => setTimeout(ok, ms));
export const MAX = 20000, STEP = 16, CALM = 4;

export async function nearReady({ game, renderer, work, built, busy = () => false, say = () => {}, max = MAX, step = STEP, now = () => performance.now() }) {
  const t0 = now(), modules = 30; // what the modules count for while they are not there yet
  let made = false, calm = 0, most = modules, told = 0, frame = game.worldFrames;
  Promise.resolve(built).catch(() => {}).then(() => { made = true; });
  for (;;) {
    await wait(step);
    const s = game.streamer?.stats?.() || {}, spent = now() - t0;
    if (s.commitQueueLen) game.streamer.flushCommits?.(12);
    const left = (made ? 0 : modules) + (s.inFlight | 0) + (s.queued | 0) + (s.commitQueueLen | 0) + (work?.pending | 0) + (renderer?.unfinished | 0) + (busy() ? 1 : 0);
    if (spent > max) return { whole: false, left, ms: spent };
    // Only a new picture can tell that nothing is missing in it.
    if (left) calm = 0; else if (game.worldFrames !== frame) calm++;
    frame = game.worldFrames;
    if (calm >= CALM) return { whole: true, left: 0, ms: spent };
    most = Math.max(most, left);
    const p = Math.min(.99, Math.max(told, 1 - left / most, spent / max * .9));
    if (p > told) say(told = p);
  }
}
