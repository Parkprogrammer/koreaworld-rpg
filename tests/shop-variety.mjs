// Neighbouring shops with no known trade must not show the same room, and awnings use canvas colours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sample } from '../public/props-ext/facade-relief.js';
import { canvasAt } from '../public/props/shop-alley-dress.js';

const shader = readFileSync(new URL('../data/shaders/streamer-shaders/shop.1.1.glsl', import.meta.url), 'utf8');
const patch = readFileSync(new URL('../scripts/patches/shop-rooms.mjs', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../data/shaders/streamer-shaders/shop.0.1.glsl', import.meta.url), 'utf8');
const pick = shader.match(/float hR=fract\(t45Sample\(shCl\.x,(-?\d+),(\d+)\)\+float\(shCl\.y\)\*([.\d]+)\);/);
assert.ok(pick, 'room choice changed');
for (const line of [pick[0], 'for(int i=1;i<3;i++)if(id==nA||id==nB)id=shRoomAt(own,shCl.x,shCl.y,i);']) assert.ok(shader.includes(line) && patch.includes(line), 'the patch script and its shader differ: ' + line);
assert.ok(lib.includes(`fract(t45Sample(seed,${pick[1]},${pick[2]})+float(bay)*${pick[3]})`), 'signs and empty bays must agree on the room next door');
const steps = [...lib.match(/hR<\.17.*?;/)[0].matchAll(/hR<([.\d]+)\?(\d+)\./g)].map(m => [+m[1], +m[2]]);
assert.ok(steps.length >= 10);
const room = (seed, bay) => { const h = (sample(seed, +pick[1], +pick[2]) + bay * +pick[3]) % 1; return (steps.find(([to]) => h < to) || [1, 14])[1]; };

// Signs take one of three pictures of their trade, never the one next door (same rule as shRoomAt and its use).
const trade = {};
for (const [, test, list] of lib.slice(lib.indexOf('vec3 t=')).matchAll(/((?:kind==\d+(?:\|\|)?)+)\?vec3\(([\d.,]+)\)/g)) for (const [, k] of test.matchAll(/==(\d+)/g)) trade[k] = list.split(',').map(Number);
assert.deepEqual(Object.keys(trade), ['1', '2', '8', '9', '11', '15']);
const at = (kind, seed, bay, turn) => kind ? (trade[kind] || Array(3).fill(kind - 1))[(bay + seed + turn) % 3] : room(seed, bay);
const shown = (kinds, seed, bay) => {
  const near = [at(kinds[bay - 1] || 0, seed, bay - 1, 0), at(kinds[bay + 1] || 0, seed, bay + 1, 0)];
  let id = at(kinds[bay], seed, bay, 0);
  if (kinds[bay]) for (let i = 1; i < 3; i++) if (near.includes(id)) id = at(kinds[bay], seed, bay, i);
  return id;
};
{
  const mix = [[.42, 9], [.67, 15], [.72, 8], [.75, 11], [.79, 1], [.81, 10], [.83, 2], [1, 0]]; // about the shares of real signs in the centre of Seoul
  let same = 0, pairs = 0;
  for (let seed = 0; seed < 400; seed++) {
    const kinds = Array.from({ length: 12 }, (_, i) => mix.find(([to]) => sample(seed, i, 5) < to)[1]);
    for (let bay = 1; bay < 10; bay++) { pairs++; if (shown(kinds, seed, bay) === shown(kinds, seed, bay + 1)) same++; }
    for (const kind of [8, 9, 11, 15]) assert.notEqual(shown(Array(12).fill(kind), seed, 4), shown(Array(12).fill(kind), seed, 5), 'a row of one trade');
  }
  console.log(`rooms behind signs: ${(100 * same / pairs).toFixed(1)}% of neighbours alike`);
  assert.ok(same / pairs < .03, 'the same picture next door: ' + same / pairs);
}

const share = new Map();
let n = 0;
for (let seed = 0; seed < 300; seed++) for (let bay = 0; bay < 30; bay++) {
  const a = room(seed, bay);
  assert.notEqual(a, room(seed, bay + 1), 'same room next door');
  assert.notEqual(a, room(seed, bay + 2), 'same room two doors away');
  share.set(a, (share.get(a) || 0) + 1); n++;
}
let from = 0;
for (const [to, id] of steps) { assert.ok(Math.abs(share.get(id) / n - (to - from)) < .02, 'the street mix moved: ' + id); from = to; }

const colours = new Set();
for (let i = 0; i < 400; i++) { const c = canvasAt(i * 4.5, i * 1.7); assert.equal(c, canvasAt(i * 4.5, i * 1.7)); assert.ok(c.every(v => v > 0 && v < .7)); colours.add(c); }
assert.equal(colours.size, 8);
console.log(`shop variety: ${share.size} kinds of rooms, none repeated within two doors, ${colours.size} awning colours`);
