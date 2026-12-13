import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { citizenMemory, MAX_PEOPLE } from '../public/npc/citizen-memory.js';
import { destinations, selectedStop, outingReplies, outingTurn } from '../public/npc/outing.js';

const load = name => JSON.parse(readFileSync('public/data/' + name + '.json','utf8'));
const { heroLandmarks:pins } = load('world-static');
// If a census resident borrows the island as a home anchor, the closest
// market is across the Han. Test the live world projection and late load.
const island = pins.find(p => p.id === 'nodeul-island');
const fallback = {anchors:{home:island,leisure:island}};
const markets = pins.filter(p => p.id === 'noryangjin-fish-market');
assert.equal(destinations(fallback,markets).first.label,'노량진 수산시장');
const { origin:O } = JSON.parse(readFileSync('public/chunks/manifest.json','utf8'));
const spine = load('han-river').spine.map(([lat,lon])=>[(lon-O.lon)*O.kx,(O.lat-lat)*O.kz]);
globalThis.__game = {hanRiver:{spine},manifest:{origin:O}};
assert.equal(destinations(fallback,markets).first,undefined);
const { citizens } = load('npc/seoul-citizens');
const { ui } = load('npc/templates');
const en = JSON.parse(readFileSync('public/i18n/en.json','utf8'));
const guides = citizens.filter(n => n.anchors.leisure.label === '홍대입구');
const route = destinations(guides[0],pins);
assert.equal(route.walk.label,'연남동 경의선숲길');
assert.equal(route.street.label,'홍대 걷고싶은거리');
const home = guides[0].anchors.home;
const local = {anchors:{home,leisure:{...home}}};
assert.equal(destinations(local,[]).first,undefined);
assert.equal(destinations(local,[{...home,name:'아파트'}]).first,undefined);
assert.equal(destinations({anchors:{leisure:{...home,label:'합정동 동네 공원'}}},pins).first,undefined);
const all = new Set();
let one = 0, both = 0;
for (const n of citizens) {
  const r = destinations(n,pins);
  const { first:a, walk, street } = r;
  assert.equal(a.label,n.anchors.leisure.label);
  all.add(a.key);
  if (walk || street) one++;
  if (walk && street) both++;
  if (/^서울숲/.test(a.label)) assert.doesNotMatch(street?.label || '',/압구정/);
  if (a.label === '여의도 IFC') assert.doesNotMatch(street?.label || '',/노량진/);
  for (const p of [walk,street].filter(Boolean)) {
    assert.ok(pins.some(k => k.lat === p.lat && k.lon === p.lon && k.name === p.label));
    const d = Math.hypot((a.lat-p.lat)*110950,(a.lon-p.lon)*111320*Math.cos(a.lat*Math.PI/180));
    assert.ok(d >= 100 && d <= 1600 && p.key !== a.key);
  }
}
const id = guides[0].uuid, origin = route.first.key, place = route.first.label;
const arrival = {type:'outing',id,at:100,action:'arrive',kind:'first',origin,place};
const m = citizenMemory({version:1,people:[]});
const question = ui.rd.sAsk;
const turn = (text, o) => outingTurn(text,false,route,o,question);
for (const text of [question,en[question]]) assert.ok(turn(text).line.includes(place));
assert.deepEqual(outingReplies(route),[]);
assert.equal(turn('산책할래요'),undefined);
assert.equal(m.apply({...arrival,action:'walk'}),null);
assert.equal(m.apply(arrival).first,true);
assert.equal(m.recall(id).visits,0);
const o = m.recall(id).outing;
const options = outingReplies(route,o);
assert.equal(options.length,2);
assert.equal(outingTurn(ui.gr,true,route,o,question).action,'notice');
assert.equal(m.apply({...arrival,action:'notice'}).next,'first');
assert.equal(outingTurn(ui.gr,true,route,m.recall(id).outing,question),undefined);
assert.equal(turn('산책할래요 말고',o),undefined);
for (const text of options) assert.equal(turn(text,o).action,turn(en[text],o).action);
for (const bad of [{at:99},{at:NaN},{origin:origin+1},{action:'__proto__'},{id:''}])
  assert.equal(m.apply({...arrival,action:'walk',...bad}),null);
assert.equal(m.apply({...arrival,action:'walk'}).next,'walk');
const saved = JSON.parse(JSON.stringify(m.snapshot()));
// Another neighbor's greeting can reach the same resident between trips.
// Saving or spending that wave must not erase the route, or vice versa.
const shared = structuredClone(saved);
shared.people[0].cheer = {place:'마포구',at:100,tie:'friend'};
const bothMemories = citizenMemory(shared);
const wave = {type:'waveBack',id,place:'마포구',at:60100};
assert.equal(bothMemories.apply(wave).tie,'friend');
assert.equal(selectedStop(route,bothMemories.recall(id).outing).kind,'walk');
bothMemories.apply({...arrival,at:60200,kind:'walk',place:route.walk.label});
const resumed = citizenMemory(bothMemories.snapshot());
assert.equal(resumed.recall(id).outing.visited,route.walk.label);
assert.equal(resumed.recall(id).cheer.waved,true);
assert.equal(resumed.apply({...wave,at:60300}),null);
const again = citizenMemory(saved);
assert.equal(selectedStop(route,again.recall(id).outing).label,route.walk.label);
assert.equal(again.apply({...arrival,kind:'walk',place:route.walk.label}).first,false);
assert.equal(again.apply({...arrival,id:guides[1].uuid}).first,false);
assert.equal(again.recall(id).outing.visited,route.walk.label);
assert.equal(again.recall(guides[1].uuid).outing.visited,place);
saved.people[0].outing.next = 'constructor';
assert.equal(citizenMemory(saved).recall(id).outing,undefined);
for (let i=1;i<=MAX_PEOPLE;i++)
  again.apply({...arrival,id:'guide-'+i,origin:i});
assert.equal(again.recall(id),undefined);
assert.equal(again.snapshot().arrivals.length,MAX_PEOPLE);
assert.equal(again.apply(arrival).first,false);
console.log('[PASS] outings', citizens.length,'guides,',all.size,'first stops,',one,'with another stop,',both,'with both choices');
