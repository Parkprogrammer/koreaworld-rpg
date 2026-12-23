// A Seoul street in December (public/people/wardrobe.js streetWear, public/avatar/look.js PUFF_P): nobody shows skin below the
// knee, padded jackets outnumber wool coats, office workers wear them too, and khaki padded jackets are as common as their
// palette says. The share of padded jackets is held against the one published ratio found (second hand trade of 2022: padded 44,
// winter coats 34, https://economist.co.kr/article/view/ecn202211170104); the rest are estimates. Plain node: node tests/people-winter-legs.mjs
import fs from 'node:fs';
import { citizenAvatar } from '../public/npc/citizen-avatar.js';
import { lookFrom, piece } from '../public/people/wardrobe.js';
import { createStore, createShelf } from '../public/people/pack.js';
import { bareSkin } from '../public/people/shape.js';
import { hemOf, needsShorts, shortsFrom, openBelow } from '../public/people/shorts.js';

let bad = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) bad++; };
const ARCHS = { 'kr-office-m': 18, 'kr-office-f': 17, 'kr-youth-m': 17, 'kr-youth-f': 18, 'kr-worker': 4, 'kr-senior-m': 8, 'kr-senior-f': 9, 'kr-child-boy': 4.5, 'kr-child-girl': 4.5 };          // how many of each on a street: an estimate, for this count only
const AGES = { office: [26, 58], youth: [14, 34], worker: [32, 60], senior: [65, 82], child: [7, 12] }, EACH = 500;
function street(when) {
  const all = [];
  for (const arch in ARCHS) for (let i = 0; i < EACH; i++) { const job = arch.split('-')[1], [a, b] = AGES[job], age = a + i % (b - a + 1), uuid = `legs-${arch}-${i}`; all.push({ arch, job, age, weight: ARCHS[arch], look: lookFrom(citizenAvatar({ uuid, age }, arch), { id: uuid, age, job, ...when }) }); }
  return all;
}
const pct = x => (x * 100).toFixed(1) + '%', sum = (list, f) => list.reduce((a, p) => a + (f(p) ? p.weight : 0), 0), share = (list, f) => sum(list, f) / sum(list, () => true);
const low = p => p.look.wear.filter(w => /jeans|chinos|cargo|joggers|slacks|skirt|shorts|leggings|dress|pants/.test(w.name)).map(w => w.name), skirt = p => low(p).some(n => /skirt|dress/.test(n)), over = p => p.look.wear.findLast(w => !/^work-vest/.test(w.name)).name;
const OPEN = /^(pumps|flats|loafers|mary-janes|slip-ons|slides)$/;

// ---- the body under the clothes: skin that no piece hides, below the knee, on the bodies as they are drawn
const packs = new URL('../public/people-packs/', import.meta.url).pathname, read = async f => { const b = fs.readFileSync(f.replace(/\?.*/, '')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const store = createStore(packs, read, { shelf: createShelf(packs, read) }), seen = new Map();
async function skinBelowKnee(sex, names) {          // square centimetres
  const key = sex + names.join('+'); if (seen.has(key)) return seen.get(key);
  const body = await store('body-' + sex), pieces = []; for (const n of names) pieces.push(await store(`${n}-${sex}`));
  let hem = 0; if (pieces.some(p => p.skirt && p.layer <= 2)) { hem = hemOf(body, pieces); if (needsShorts(pieces)) pieces.unshift(shortsFrom(await store('leggings-' + sex), body, hem)); }
  const t = body.a['skin.t'], from = body.a['skin.from'], P = body.a.position, bare = bareSkin(t, from, hem ? openBelow(pieces, body, hem) : pieces); let area = 0;
  for (let i = 0; i < bare.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => from[bare[i + k]] * 3); if (Math.max(P[a + 1], P[b + 1], P[c + 1]) >= .55) continue; const u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
  seen.set(key, area * 1e4); return area * 1e4;
}
const bareLegs = async list => { let n = 0, worst = ''; for (const p of list) { const cm = await skinBelowKnee(p.look.sex, [...low(p), p.look.shoes.name]); if (cm > 15) { n += p.weight; worst ||= `${p.arch}: ${low(p).join('+')} with ${p.look.shoes.name}, ${Math.round(cm)} cm2`; } } return [n / sum(list, () => true), worst]; };

// ---- near freezing (no live weather: 1 degree) and in hard frost
for (const [name, when] of [['near freezing', { season: 'w' }], ['at 8 below', { season: 'w', temp: -8 }], ['in snow', { season: 'w', temp: -2, wet: true }]]) {
  const cold = street(when), skirts = cold.filter(skirt), [bare, worst] = await bareLegs(cold);
  ok(skirts.length > 200 && skirts.every(p => low(p).includes('leggings')), `${name}: tights under every skirt (${skirts.length} of ${cold.length} people wear one, ${skirts.filter(p => /skirt-long/.test(low(p))).length} of them a long one)`);
  ok(cold.every(p => !OPEN.test(p.look.shoes.name)), `${name}: no pumps, flats, loafers or slip-ons, which leave an instep or an ankle open (the bodies have no socks)`);
  ok(cold.every(p => !low(p).includes('jeans-skinny') || /boots|derby/.test(p.look.shoes.name)), `${name}: narrow jeans end in boots`);
  ok(bare === 0, `${name}: nobody shows skin below the knee (${pct(bare)} of the street${worst ? ', for one ' + worst : ''})`);
  ok(cold.every(p => !low(p).some(n => /shorts/.test(n))), `${name}: no shorts`);
}

// ---- outerwear near freezing
const cold = street({ season: 'w' }), padded = p => /^puffer/.test(over(p)), wool = p => /^coat/.test(over(p)), all = share(cold, padded), coats = share(cold, wool);
ok(all / coats >= 44 / 34 && all > .45 && all < .68, `padded jackets ${pct(all)}, wool coats ${pct(coats)}: at least the 44 to 34 of the trade figures, and not everybody`);
const office = cold.filter(p => p.job === 'office'), desk = share(office, padded);
ok(desk > .35 && desk < .6, `office workers in padded jackets ${pct(desk)}, fewer than the young (${pct(share(cold.filter(p => p.job === 'youth'), padded))})`);
ok(share(office.filter(padded), p => over(p) === 'puffer-short') < .08, 'hardly any office worker in a short padded jacket');
ok(desk < share(cold.filter(p => p.job === 'youth'), padded), 'the young wear more of them than office workers');
const frost = street({ season: 'w', temp: -8 });
ok(share(frost, p => over(p) === 'puffer-long') > 1.8 * share(cold, p => over(p) === 'puffer-long'), `long padded coats in hard frost ${pct(share(frost, p => over(p) === 'puffer-long'))}, near freezing ${pct(share(cold, p => over(p) === 'puffer-long'))}`);
// khaki: 7 in 100 padded jackets are sold in it (avatar/look.js PUFF), and it is no loud colour that gets swapped for a neutral one
const khaki = piece('puffer', '#4d4f3c').tint.join(), down = cold.filter(p => padded(p) && p.job !== 'worker'), green = share(down, p => p.look.wear.findLast(w => /^puffer/.test(w.name)).tint.join() === khaki);
ok(green > .045 && green < .1, `khaki among padded jackets ${pct(green)} (the palette says 7%, less the 8% who keep their own colour)`);

// ---- what must not change
const mild = street({ season: 'm', temp: 16 }), summer = street({ season: 's', temp: 29 });
ok(mild.some(p => OPEN.test(p.look.shoes.name)) && summer.some(p => /^(pumps|flats|loafers)$/.test(p.look.shoes.name)) && summer.some(p => p.look.shoes.name === 'slides'), 'pumps, flats and loafers are back in spring, slides in summer');
ok(summer.every(p => !low(p).includes('leggings')) && mild.some(p => /skirt-long/.test(low(p)) && !low(p).includes('leggings')), 'no tights in summer, none under a long skirt at 16 degrees');
const again = street({ season: 'w' });
ok(JSON.stringify(again[2345].look) === JSON.stringify(cold[2345].look), 'the same person looks the same every time');

console.log(bad ? `\n${bad} check(s) failed` : '\nwinter legs and outerwear: all checks passed');
process.exit(bad ? 1 : 0);
