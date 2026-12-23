// An umbrella in the hand when it rains late. The table of baked walks (public/people/crowd.js) is full within a
// minute of play and gives no row back. A walk under an umbrella that is asked for only when the rain comes finds no
// room then, the plain walk steps in, and that one has no place for the hand: nobody held an umbrella. So the plain
// walk and the plain stand of every rig are baked with the umbrella at the start (walkers.js) and stand in.
// The table needs the people's packed shapes to be built, which the repository does not carry, so this reads the
// source for the steps the game takes. Seen in the game: of 54 walkers who wanted an umbrella after a dry minute, 54 held one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'), walkers = read('../public/people/walkers.js'), crowd = read('../public/people/crowd.js');

// ---- what the table does when it is full: no new row, and the nearest walk that is there, made without the thing in the hand
assert.match(crowd, /rows = 4096/, 'a fixed number of rows');
assert.match(crowd, /if \(next \+ n \+ 1 > rows\) return null;/, 'no room, no new walk');
assert.match(crowd, /grip: act && new Float32Array\(\(n \+ 1\) \* 3\)/, 'only a walk baked with an act knows where the hand is');
assert.match(crowd, /const nearest = \(rig, name, c\) => made\.get\(rig \+ name\) \|\| made\.get\(rig \+ \(c\.stride \? 'plain' : 'stand'\)\)/, 'the stand-in is a walk without an act');
assert.match(crowd, /const label = \(rig, name, knees, act\) => rig \+ name \+ \(knees < 9 \? knees : ''\) \+ \(act \? '\+' \+ act\.key : ''\);/, 'a walk with an act has a row of its own');
assert.match(crowd, /const key = label\(rig, name, 9, act\), e = made\.get\(key\); if \(e\) return e;/, 'and is found again once it is baked');
assert.match(crowd, /return \{ texture, bake, soon, work, whole, has, fold, bodies, rigs,/, 'the rigs can be counted');

// ---- at the start: the plain walk and the plain stand of every rig, with the umbrella, right after the umbrella is known
const acts = walkers.indexOf("const ACTS = { umbrella: acting('umbrella', 'umbrella')"), first = walkers.indexOf("for (let r = 0; r < walks.rigs.length; r++) for (const n of ['plain', 'stand']) walks.bake(r, n, 9, ACTS.umbrella);");
const choose = walkers.indexOf('function choose(');
assert.ok(acts > 0 && first > acts && choose > first, 'before anybody chooses a walk');
assert.equal(walkers.split('walks.bake(r, n, 9, ACTS.umbrella)').length, 2);

// ---- when a walk comes back without the hand: the plain one with the umbrella, which is there
assert.match(walkers, /let e = walks\.soon\(rig, name, act, false\);\n\s*if \(e && act && !e\.grip\) \{ name = ''; e = walks\.soon\(rig, gait > 0 \? 'plain' : 'stand', act\); \}/);
// the same two names as the ones baked at the start, so the answer is always found
assert.match(walkers, /const act = gait === -3 \? ACTS\.hail : held \? ACTS\.umbrella : null;/);
// and the umbrella is drawn only for a walk that knows the hand
assert.match(walkers, /!w\.e\.grip/);
console.log('rain-umbrella-walks ok');
