import assert from 'node:assert/strict';
import {createPass} from '../public/journey/regional-pass/progress.js';
import {districtRows} from '../public/journey/regional-pass/access/packs.js';

const old = {label:'previous marker'};
const map = {dest:old};
const saved = {};
let writes = 0;
const ctx = {
  map:()=>map, english:()=>false, saved, save:()=>writes++,
  toXZ:(lat,lon)=>[(lon-127)*88237,(37.5-lat)*110950]
};
const pass = createPass(ctx);
const route = {id:'test',name:'Example',en:'Example',stops:[
  ['A','A',36,127],['B','B',36.01,127],['C','C',36.02,127]
]};
assert.ok(pass.start('relay',route));
const initial = structuredClone(saved);
assert.ok(pass.detour(36,127.01,'Library'));
assert.equal(map.dest.label,'Library');
assert.equal(pass.step(map.dest.x,map.dest.z),false);
assert.equal(writes,1);
assert.deepEqual(saved,initial);
assert.ok(pass.detour(36,127.02,'Parking'));
pass.point(true);
assert.equal(map.dest.label,'A');
assert.ok(pass.step(map.dest.x,map.dest.z));
assert.equal(map.dest.label,'B');
assert.ok(pass.detour(36,127.04,'Information'));
pass.stop();
assert.equal(map.dest,old);
assert.ok(!saved.passMail);
assert.equal(pass.detour(NaN,127,'invalid'),false);
assert.equal(map.dest,old);
assert.ok(pass.start('relay',route));
assert.ok(pass.detour(36,127.01,'Library'));
const manual = map.dest = {label:'Manual destination'};
pass.stop();
assert.equal(map.dest,manual,'never clear a user destination');
assert.ok(pass.detour(36,127.02,'Parking'));
assert.equal(map.dest.label,'Parking');
assert.equal(pass.active,null);
assert.equal(createPass({...ctx,map:()=>null}).detour(36,127,'x'),false);

const province = {id:'gw',districts:[{id:'alpha'}]};
const row = ['alpha','library','Main Library',37,127];
const data = {version:1,rows:[
  row,['other','library','Out of district',37,127],
  ['alpha','toilet','Missing coordinate',null,127],
  ['alpha','unknown','Not supported',37,127],null
]};
const options = {load: async url=>{
  assert.ok(url.pathname.endsWith('/access/packs/gw.json'));
  return data;
}};
assert.deepEqual(await districtRows(province,'alpha',options),[row]);
await assert.rejects(districtRows(province,'beta',options),/Unknown district/);
await assert.rejects(districtRows({...province,id:'constructor'},'alpha',options),/Unknown/);
await assert.rejects(districtRows(province,'alpha',{load:async()=>({version:2})}),/Unrecognized/);
const controller = new AbortController();
const pending = districtRows(province,'alpha',{...options,signal:controller.signal});
controller.abort();
await assert.rejects(pending,{name:'AbortError'});
assert.deepEqual(await districtRows(province,'alpha',options),[row]);
console.log('Detour markers, user overrides, district isolation and cancelled loads passed');
