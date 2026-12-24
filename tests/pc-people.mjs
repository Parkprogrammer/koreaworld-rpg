// The realistic people of the browser as the PC version gets them (tools/pc/world/person.mjs). A change of the packs, of a
// garment or of the recorded motion that the conversion cannot follow shows up here, without a compiler or Unreal.
import assert from 'node:assert/strict';
import { fitPerson, checkPerson, DETAIL } from '../tools/pc/world/person.mjs';
import { encodePerson } from '../tools/pc/world/wear.mjs';
import { surfaces } from '../tools/pc/world/palette.mjs';
import { lookFrom } from '../public/people/wardrobe.js';
import { collection } from '../public/avatar/collection.js';
import { dresser } from '../tools/pc/world/dresser.mjs';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const who = (i, more) => { const { label, ...p } = collection[i]; return lookFrom(p, { id: 'pc-test-' + i, ...more }); };
const people = [[1, { age: 27, season: 'm' }, 'full'], [0, { age: 72, season: 'w' }, 'full'], [2, { age: 9, season: 's' }, 'mini']];
const ROWS = 48, POINT = 24, HEAD = 48;

for (const [i, more, level] of people) {
  const look = who(i, more), person = await fitPerson(look, level), { out, finish, expression } = encodePerson(person, 7, 3, level); person.dispose();
  const [body, bi, head, hi] = [12, 16, 20, 24].map(o => out.readUInt32LE(o)), size = HEAD + body * POINT, poses = out.length - ROWS * size, at = (row, v) => { const o = poses + row * size + HEAD + v * POINT; return [0, 4, 8].map(k => out.readFloatLE(o + k)); };
  assert(body <= 48000 && head <= 950000 && out.length < 96 * 1024 ** 2); assert.equal(expression?.length > 0, level !== 'mini');
  const hair = finish.subarray(32 + body * 4).reduce((n, x, k) => n + (k % 4 === 3 && x === surfaces.hair), 0); assert(hair > 5000 && hair < DETAIL[level].hair * 1.1, `hair ${hair}`);
  for (const kind of ['skin', 'lips', 'eyes', 'hair', 'brows', 'fabric', ...(level === 'full' ? ['waterline'] : [])]) assert(finish.subarray(32).some((x, k) => k % 4 === 3 && x === surfaces[kind]), kind);
  // stands on the ground, in centimetres, looking along -x, the eyes in front of the joint of the head
  const low = Math.min(...Array.from({ length: body }, (_, v) => at(16, v)[2])), top = out.readFloatLE(poses + 16 * size + 44); assert(Math.abs(low) < 4, `sole ${low}`); assert(top > (more.age < 13 ? 85 : 130) && top < 175, `head ${top}`);
  const first = 32 + 4 * (body + bi + head + hi), eyes = []; for (let v = 0; v < head; v++) if (finish[32 + (body + v) * 4 + 3] === surfaces.eyes) eyes.push(out.readFloatLE(first + v * POINT)); assert(eyes.every(x => x < -4 && x > -16));
  // the same foot leads at the first step as in the generated crowd (left, y > 0, is ahead at row 0, in a walk and in a run)
  const feet = row => { const s = [[0, 0], [0, 0]]; for (let v = 0; v < body; v++) { const p = at(16, v); if (p[2] > 8) continue; const f = s[p[1] > 0 ? 0 : 1]; f[0] += at(row, v)[0]; f[1]++; } return s[0][0] / s[0][1] - s[1][0] / s[1][1]; };
  assert(feet(0) < -20, `walk ${feet(0)}`); assert(feet(8) > 20); assert(feet(32) > 20, `run ${feet(32)}`); assert(feet(40) < -20); assert(Math.abs(feet(16) - feet(24)) < 2, 'nobody walks while standing');
}
// a look from the page names packs, never files, and an unknown garment is refused instead of half dressed
const look = who(1, { season: 'm' }); assert.equal(checkPerson(look), look);
for (const bad of [null, {}, { ...look, sex: 'x' }, { ...look, wear: [{ name: '../secret' }] }, { ...look, hair: { style: 'a/b' } }, { ...look, more: Array(700).fill(1) }, { ...look, iris: [NaN] }]) assert.throws(() => checkPerson(bad), /Unsupported/);
await assert.rejects(fitPerson({ ...look, wear: [{ name: 'no-such-shirt' }] }));
// the way back: with ?people=0, an edited face or a person that cannot be built, the earlier character is published instead
const dir = mkdtempSync(join(tmpdir(), 'koop-people-')), d = dresser(dir, 5, 'full'), { label, ...base } = collection[1], warn = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
try {
  const body = async (...a) => { d.set(base, ...a); await d.idle(); return readFileSync(join(dir, 'Outfit.kwo')).readUInt32LE(12); };
  const now = await body({}), off = await body({}, null, null), edited = await body({ jaw: .5 }), broken = await body({}, null, { ...look, wear: [{ name: 'no-such-shirt' }] });
  assert(now > 15000, `realistic ${now}`); assert.deepEqual([off, edited, broken], [off, off, off]); assert(off < 15000); assert.equal(said.filter(x => /earlier character/.test(x)).length, 1);
} finally { console.warn = warn; await d.close(); rmSync(dir, { recursive: true, force: true }); }
console.log('[PASS] Realistic people for the PC version: sizes, surfaces, stance, steps in time with the crowd');
