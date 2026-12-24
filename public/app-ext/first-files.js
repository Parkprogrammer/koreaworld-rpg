// The files of the first minute, asked for in the order the player notices them: the own body and the first people, then the cars,
// then the detailed people. It begins on the start screen, where the line is free. The modules ask for the same addresses later and
// find them in the browser's cache, so nothing here is ever needed for the game to work.
// when(step, max) lets something else wait for its turn: 'body' and 'cars' mean those files are in, 'calm' that all of them and the
// city around the player are. max is the longest wait in ms, counted from the call: on a line that never gets quiet everything still comes.
const B = document.baseURI, at = f => new URL(f, B).href, low = { priority: 'low' };
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const js = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

const read = async (f, as) => {
  const r = await fetch(at(f), low);
  if (!r.ok) throw Error(f + ' ' + r.status);
  return as === 'json' ? r.json() : void await r.arrayBuffer(); // read to the end, or the cache keeps nothing
};
// A module with everything it imports, as files only. Running it here could be too early: many need what the bundle hands over first.
const seen = new Set();
async function code(url) {
  if (seen.has(url)) return;
  seen.add(url);
  const text = await (await fetch(import.meta.resolve(url), low)).text();
  await Promise.allSettled([...text.matchAll(/(?:from|import)\s*["'`](\.[^"'`]+)["'`]/g)].map(m => code(new URL(m[1], url).href)));
}
const all = list => Promise.allSettled(list.map(f => /\.js$/.test(f) ? code(at(f)) : read(f)));

const TOWN = ['office-m', 'office-f', 'youth-m', 'youth-f', 'senior-m', 'senior-f', 'worker', 'child-boy', 'child-girl'].map(n => `models/citizens/kr-${n}.glb`);

// The stand-in body: the look of the last visit or the first of the collection. The clothes of a citizen are only known on arrival.
async function clothes() {
  const [m, { collection }, d] = await Promise.all([read('avatar-assets/manifest.json', 'json'), import(at('avatar/collection.js')), read('data/avatar-meta.json', 'json')]);
  const bs = globalThis.__bootSpawn, month = new Date(Date.now() + 324e5).getUTCMonth() + 1;
  const look = bs?.u ? { body: bs.who?.s ? 'f' : 'm' } : js(d.keys[0]) || collection[month >= 5 && month <= 9 ? 2 : 0];
  const parts = m.parts.filter(p => d.parts.includes(p.slot) && look[p.slot] === p.id).map(p => p.file);
  await all([m.bodies[look.body]?.anims, ...parts].filter(Boolean).map(f => 'avatar-assets/' + f));
}
async function people() {
  const [{ wanted }, { createShelf }] = await Promise.all([import(at('people/switch.js')), import(at('people/pack.js'))]);
  if (!wanted()) return;
  const shelf = await createShelf('people-packs/').ready, f = (n, type, small) => 'people-packs/' + shelf.path(n, type, small);
  await all([...['hairline', 'marks', 'strand', 'close', 'eye', 'weave-pores'].map(n => f(n, 'webp', true)), f('faces', 'kpl')]);
  await all([f('body-f', 'kpl'), f('body-m', 'kpl')]);
}

const busy = () => { const s = globalThis.__game?.streamer?.stats?.(); return !s || s.inFlight || s.queued; };
const done = {}, step = {};
let quiet;
for (const k of ['body', 'cars', 'people']) step[k] = new Promise(ok => { done[k] = ok; });
async function calm() {
  await step.people;
  for (let i = 0; i < 150 && busy(); i++) await wait(400); // one look at the city for all who wait, for a minute at most
}
export const when = (k, max) => Promise.race([k === 'calm' ? quiet ||= calm() : step[k], wait(max)]);

const built = !!document.querySelector('script[type=importmap]'); // the start pack of the cars is made by the build
let begun;
export const start = () => begun ||= (async () => {
  globalThis.__koopWhen = when;
  // Someone who saves data may never press start.
  if (navigator.connection?.saveData) await new Promise(ok => document.getElementById('start')?.addEventListener('click', ok, { once: true }));
  const jobs = {
    body: () => Promise.allSettled([clothes(), all(['avatar/avatar.js', 'avatar/avatar-style.css', 'avatar-assets/lite.bin', 'people/player.js', 'npc/npc.js',
      'data/npc/seoul-citizens.json', 'data/npc/templates.json', 'data/npc/routines.json', 'models/citizens/walk-bones.bin', ...TOWN])]),
    cars: () => all([built ? 'models/traffic-core.fmb' : 'models/traffic-pack.fmb', 'data/traffic-meta.json', 'data/road-links.json', 'data/side-roads.json']),
    people: () => Promise.allSettled([people(), read('avatar-assets/motion.bin')]),
  };
  for (const k in jobs) { try { await jobs[k](); } catch (e) { console.warn('[first files]', e); } done[k](); }
})();
