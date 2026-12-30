import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionWindow,createTransferPass,transferPassStatus,cabinSafetyBriefing,transferGuidance} from '../public/airports/transfer-safety.js';

const f={at:100,dest:{code:'PUS'}};
const onward={at:100+60*70,number:'KO207',gate:'B3',dest:{code:'CJU'}};
const pass=createTransferPass({flight:f,onward,now:110});
assert.equal(pass.from,'PUS');
assert.equal(pass.to,'CJU');
assert.equal(pass.minutes,70);
assert.equal(pass.gate,'B3');
assert.equal(transferPassStatus(pass,1000),'valid');
assert.equal(transferPassStatus(pass,pass.expiresAt),'expired');
assert.equal(createTransferPass({flight:f,onward:{...onward,at:100+60*30}}),null);
assert.deepEqual(connectionWindow({arrival:100,departure:3700}),{minutes:60,minimum:45,valid:true});
assert.equal(cabinSafetyBriefing('roll',false).length,3);
assert.match(transferGuidance(pass,false).steps[1],/KO207/);
console.log('airport-transfer-safety: ok');
