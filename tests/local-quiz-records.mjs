import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRound,recordQuestion} from '../public/journey/local-quiz/core.js';
import {provinces} from '../public/journey/local-quiz/load.js';

const read = path => JSON.parse(readFileSync(new URL('../'+path+'.json', import.meta.url)));
const key = row => JSON.stringify([row[0], ...row.slice(6)]);
const cities = new Set(), sites = new Set(), topics = new Set();

// Decode the audit records independently of the bilingual game text.
function measures([source, , a, b, c, d, year]) {
  switch (source) {
    case 'khs': return {year};
    case '15012894': return {year:a, days:b === '매일' ? null :
      b.split('+').map(day=>parseInt(day,10)%10).join(' or ')};
    case '15012890': return {area:a, year:c};
    case '15013109': return {books:a, seats:b};
    case '15013111': return {capacity:d};
    case '15021141': return {parking:c};
    case '15017323': return {adult:c};
    default: return {};
  }
}

const value = text => text.replaceAll(',','').replace(' 또는 ',' or ');
for (const {id} of provinces) for (const pack of ['packs','extra']) {
  const rows = read('public/journey/local-quiz/'+pack+'/'+id);
  const audit = read('data/journey/local-quiz/'+(pack==='packs'?'':'extra/audit/')+id);
  const facts = new Map(audit.map(r=>[JSON.stringify(r.slice(0,2)), measures(r)]));
  const places = rows.map(row=>({row,key:key(row),source:row[6],town:row[0],name:row[2],fact:row[4]}));
  for (const p of places) for (const seed of [0,0.99]) {
    const ko = recordQuestion(p,places,false,()=>seed);
    const en = recordQuestion({...p,fact:p.row[5]},places,true,()=>seed);
    assert.equal(!!ko,!!en,p.key);
    if (!ko) continue;
    sites.add(p.key);
    assert.equal(value(ko.correct),value(en.correct));
    assert.deepEqual(ko.wrong.map(value),en.wrong.map(value));
    assert.equal(ko.question.split('\n')[1].replace('___',ko.correct),p.fact);
    assert.equal(en.question.split('\n')[1].replace('___',en.correct),p.row[5]);
    const fields = facts.get(JSON.stringify(p.row.slice(6)));
    const topic = Object.keys(fields).find(k=>String(fields[k])===value(ko.correct));
    assert.ok(topic,p.key+' '+ko.correct);
    topics.add(topic);
    assert.equal(new Set([ko.correct,...ko.wrong].map(value)).size,3);
    for (const option of ko.wrong) {
      assert.ok([...facts.values()].some(m=>String(m[topic])===value(option)),p.key+' '+option);
    }
  }
  for (const cityId of [null,...new Set(rows.map(r=>r[0]))]) for (const en of [false,true]) {
    const limit = cityId ? 3 : 5;
    const cards = makeRound(rows,{cityId,en,limit,random:()=>0.37});
    assert.equal(cards.length,limit);
    assert.equal(new Set(cards.map(c=>c.key)).size,limit);
    const notes = cards.filter(c=>c.question.includes('___'));
    assert.ok(notes.length <= (cityId ? 1 : 2));
    assert.equal(new Set(notes.map(c=>c.source)).size,notes.length);
    for (const card of notes) {
      if (cityId) cities.add(cityId);
      assert.equal(card.question.split('\n')[1].replace('___',card.options[card.answer]),card.fact);
      const row = rows.find(r=>key(r)===card.key);
      assert.equal(card.fact,row[en?5:4]);
      if (en) assert.doesNotMatch(card.question+card.options.join(''),/[가-힣]/);
    }
  }
}
assert.equal(cities.size,153);
assert.ok(sites.size>650);
console.log({towns:cities.size,sites:sites.size,topics:[...topics]});

// Refuse to guess if a translator or a register changes only one value.
const sample = read('public/journey/local-quiz/packs/jj').filter(r=>r[1]==='market'||r[1]==='heritage');
const candidates = sample.map(row=>({row,source:row[6],fact:row[4],key:key(row),name:row[2],town:row[0]}));
const target = candidates.find(p=>p.row[1]==='heritage');
assert.ok(recordQuestion(target,candidates,false,()=>0));
assert.equal(recordQuestion(target,[target,target],false,()=>0),undefined);
const mismatch = {...target,row:target.row.slice()};
mismatch.row[5] = mismatch.row[5].replace(/\d{4}/,'1900');
assert.equal(recordQuestion(mismatch,candidates,false,()=>0),undefined);
assert.equal(recordQuestion(mismatch,candidates,true,()=>0),undefined);
