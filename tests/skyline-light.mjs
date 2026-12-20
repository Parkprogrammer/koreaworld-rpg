import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { createCityLight } from '../public/app-ext/skyline-light.js';
import sharp from 'sharp';

const texture = name => sharp(fileURLToPath(new URL('../public/textures/'+name+'.webp',import.meta.url)));
const {data,info} = await texture('urban_light').raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height],[1024,512]);
const linear = x => (2**(10*x/255)-1)*.01;
const mean = bytes => bytes.reduce((s,x) => s+linear(x),0)/bytes.length;
assert.ok(mean(data.subarray(0,data.length/4))>1, 'retain HDR sky radiance');
assert.ok(mean(data.subarray(-data.length/4))<.3, 'dark pavement stays below the horizon');
for (const id of ['tint','relief']) {
  const {width,height}=await texture('cladding_'+id).metadata();
  assert.deepEqual([width,height],[3072,3072]);
}

const camera=new T.PerspectiveCamera(), scene=new T.Scene();
const env={ tod:'noon', cutaway:false, setDaylight(d) { this.dome=d; } };
const u={ uBlock:{value:null}, uBlockMix:{value:0}, uBlockEye:{value:new T.Vector3()}, uCladding:{value:0} };
const shadowMap={autoUpdate:true,needsUpdate:true};
const frames=[], textures=new Set(), targets=new Set();
let bound=null;
const renderer={
  shadowMap, getRenderTarget:()=>bound, setRenderTarget:t=>{bound=t;},
  render(s,view) {
    assert.equal(s,scene);
    assert.equal(shadowMap.autoUpdate,false);
    assert.equal(u.uBlockMix.value,0);
    assert.notEqual(bound.texture,u.uBlock.value,'no texture feedback');
    assert.ok(bound.scissorTest && bound.scissor.equals(bound.viewport));
    if(!targets.has(bound)) {
      const t=bound;
      targets.add(t);
      t.addEventListener('dispose',()=>targets.delete(t));
    }
    frames.push([bound.viewport.x,view.getWorldDirection(new T.Vector3()).toArray().map(x=>Math.round(x)||0)]);
  },
};
function loadPbr() {
  const map=new T.Texture();
  textures.add(map);
  map.addEventListener('dispose',()=>textures.delete(map));
  return Promise.resolve(map);
}
const start=()=>createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr});
const effect=start();
await new Promise(setImmediate);
assert.equal(u.uCladding.value,1);
env.dome.update('night',0,0);
assert.equal(env.dome.mesh.visible,false);
env.dome.update('noon',.5,.1);
assert.equal(env.dome.mesh.visible,true);
for(const t of [0,10,50,100])effect.update(t);
assert.equal(u.uBlock.value,null);
effect.update(150);
assert.deepEqual(frames,[[0,[1,0,0]],[256,[-1,0,0]],[512,[0,0,1]],[768,[0,0,-1]]]);
const first=u.uBlock.value;
effect.update(200);
assert.equal(u.uBlock.value,first);
assert.equal(u.uBlockMix.value,1);
camera.position.set(90,10,90);
effect.update(201);
assert.equal(u.uBlockMix.value,0);
for(const t of [251,301,351])effect.update(t);
assert.notEqual(u.uBlock.value,first);
assert.ok(u.uBlockEye.value.equals(camera.position));
// Never mix old and new faces when the projection resolution changes.
env.quality='cinematic';
for(const time of [352,380,408]) effect.update(time);
assert.equal(u.uBlock.value,null);
effect.update(436);
assert.equal(u.uBlock.value.image.width,2048);
assert.equal(u.uBlock.value.image.height,512);
env.quality='high';
for(const time of [440,490,540,590]) effect.update(time);
assert.equal(u.uBlock.value.image.width,1024);
env.tod='night';
effect.update(600);
assert.equal(u.uBlockMix.value,0);
env.cutaway=true;
const n=frames.length;
effect.update(690);
assert.equal(frames.length,n);
assert.deepEqual(shadowMap,{autoUpdate:true,needsUpdate:true});
assert.equal(bound,null);
effect.dispose();
assert.equal(targets.size,0);
assert.equal(env.dome,null);
assert.equal(textures.size,0);
assert.equal(u.uCladding.value,0);
start().dispose();
await new Promise(setImmediate);
assert.equal(textures.size,0,'late image loads are released');
console.log('[PASS] Linear HDR, atlas dimensions, view axes, atomic panorama, camera cuts, cutaway and disposal');

// Empty water, a pending tile's old facade, and a newly visible shop.
{
  env.cutaway=false;
  camera.position.set(0,0,0);
  const tile={facades:[[100,0,100,120,12,115]]};
  const effect=createCityLight(T,renderer,camera,{scene,env,cityLight:u,loadPbr,facadeTiles:new Map([[1,tile]])});
  const before=frames.length;
  assert.equal(effect.update(0),true);
  assert.equal(frames.length,before);
  tile.back={facades:[[-2,0,1,3,4,6]]};
  assert.ok(!effect.update(50));
  assert.equal(frames.length,before+1);
  tile.back=null;
  effect.update(100);
  assert.equal(frames.length,before+1);
  camera.position.set(50,0,50);
  for(const t of [150,200,250]) effect.update(t);
  assert.equal(u.uBlockMix.value,0);
  effect.update(300);
  assert.equal(u.uBlockMix.value,1);
  camera.position.y=150;
  effect.update(350);
  assert.equal(u.uBlockMix.value,0);
  assert.equal(frames.length,before+5);
  effect.dispose();
  await new Promise(setImmediate);
  assert.equal(textures.size,0);
}
