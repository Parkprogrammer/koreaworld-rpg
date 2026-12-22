import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {modelBytes,fetchModel,warm,offload,modelQueue} from '../public/palaces/delivery.js';

const raw=new TextEncoder().encode('glTF'+('a'.repeat(10000)));
for(const block of [raw,gzipSync(raw)]){
  const response=new Response(new ReadableStream({
    start(c){c.enqueue(block.subarray(0,1));c.enqueue(block.subarray(1));c.close()}
  }));
  assert.deepEqual(new Uint8Array(await modelBytes(response)),raw);
}
await assert.rejects(modelBytes(new Response(null,{status:503})),/503/);
await assert.rejects(modelBytes(new Response(gzipSync(raw).subarray(0,20))));
const abort=new AbortController();
abort.abort();
await assert.rejects(fetchModel(async()=>{},'data:application/octet-stream,glTF',abort.signal),{name:'AbortError'});

const old=globalThis.requestAnimationFrame,frames=[],uploads=[];
try{
  globalThis.requestAnimationFrame=f=>frames.push(f);
  const renderer={initTexture:t=>uploads.push(t)};
  const maps=Array.from({length:3},()=>({isTexture:true,image:{width:2048,height:2048}}));
  const obj={traverse:f=>f({isMesh:true,material:{map:maps[0],normalMap:maps[1],aoMap:maps[2],emissiveMap:maps[0]}})};
  const done=warm(renderer,obj);
  const skipped=warm(renderer,obj,abort.signal);
  assert.equal(frames.length,1);
  frames.shift()();
  assert.equal(uploads.length,1);
  while(frames.length)frames.shift()();
  await Promise.all([done,skipped]);
  assert.deepEqual(uploads,maps);
}finally{globalThis.requestAnimationFrame=old}
const decoder={decodeGltfBufferAsync(){}},parser={options:{meshoptDecoder:decoder}};
offload(parser);
assert.equal(parser.options.meshoptDecoder,decoder);
console.log('Palace transport, abort, upload budget and decoder fallback OK');

const run=modelQueue(1),order=[],controller=new AbortController();
const visit=(slot,key,signal=controller.signal)=>run(slot,signal,async()=>{
  order.push(key);
  await Promise.resolve();
  if(key==='fail')throw Error('network');
});
const turn={distance:80};
const jobs=[visit(turn,'turn'),visit({distance:20},'far'),visit({distance:10},'fail')];
const stopped=visit({distance:0},'aborted',abort.signal);
turn.distance=5;
await assert.rejects(stopped,{name:'AbortError'});
await assert.rejects(jobs[2],/network/);
await Promise.all(jobs.slice(0,2));
assert.deepEqual(order,['turn','fail','far']);
