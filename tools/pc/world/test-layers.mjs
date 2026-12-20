// Compare every exported crowd pose and a real transition against both the
// static mesh path and the web game's original joints, phases and weights.
import { strict as assert } from 'node:assert';
import { mkdtempSync,rmSync,readFileSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { encodeMesh } from '../unreal.mjs';
import { citizens,citizenRigs } from './models.mjs';
import { withLayers,gaitBlock,frameWriter } from './layers.mjs';

// Feed the same keyboard channel, streamed terrain, roads, traffic and
// resident updates used by the local player through a negotiated session.
async function exerciseCity(folder) {
  const [{openPhysics},{origin},{control},{keys}]=await Promise.all([
    import('./physics.mjs'),import('./player.mjs'),import('./control.mjs'),import('./protocol.mjs')
  ]);
  const where=origin({place:'busan'});
  const play=await openPhysics({...where,utcMs:Date.parse('2026-12-16T18:00:00+09:00'),city:true,quality:'ultra'});
  const channel=control(play,folder,'sedan_c',95);
  let serial=0,actors=0,people=0,mixed=0,subframe=0;
  const frames=[];
  try {
    await channel.layers.prepare();
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(95,4);ack.writeUInt32LE(1,8);
    writeFileSync(join(folder,'Features.kxl'),ack);
    const init=await channel.tick(0);
    assert.ok(init);
    const packet=Buffer.alloc(24);
    packet.write('KWI2');packet.writeUInt32LE(95,4);
    for (let i=1;i<=120;i++) {
      packet.writeUInt32LE(i,8);
      packet.writeUInt32LE(i<30 ? 1<<keys.indexOf('KeyW') : 0,12);
      writeFileSync(join(folder,'Keys.kwi'),packet);
      const view=await channel.tick(100*i);
      const b=readFileSync(join(folder,'Latest.kwf'));
      const original=encodeFrame(view,95,i+1);
      if (!view.gait.length) {
        assert.deepEqual(b,original);
        continue;
      }
      assert.equal(b.toString('ascii',0,4),'KXL1');
      assert.equal(b.length,original.length+24+20*view.gait.length);
      assert.deepEqual(b.subarray(16,16+original.length),original);
      assert.equal(view.gait.length,view.actors.filter(a=>a[1]==='citizen').length);
      assert.equal(b.readUInt32LE(24),i+1);
      actors+=view.actors.length; people+=view.gait.length;
      for (const [,fraction,,,weight] of view.gait) {
        if (fraction>0) subframe++;
        if (weight>0) mixed++;
      }
      const bytes=Buffer.alloc(4);bytes.writeUInt32LE(b.length);
      frames.push(bytes,b);
      serial=i+1;
    }
    assert.ok(serial>2 && actors>people && people>0 && subframe>0);
    writeFileSync(join(folder,'Busan.bin'),Buffer.concat(frames));
    console.log('[PASS] Busan',JSON.stringify({snapshots:frames.length/2,actors,people,mixed,subframe}));
  } finally {
    await channel.release();
    play.close();
  }
}

const person={arch:'kr-office-f',x:1,y:24,z:0,yaw:0,spd:.6,hs:.92,p:.225,
  gaitMode:1,fadeMode:-2,fadePhase:.625,fadeWeight:.375,npc:{uuid:'private-body'}};
const peer={arch:'kr-worker',x:2,y:21,z:1,yaw:0,spd:.8,hs:1,gaitMode:2,p:15.875/16};
const game={
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},worldFrames:52,keys:new Set(),
  st:{mode:'walk',pos:{x:9,y:2,z:0},yaw:.9},
  camera:{position:{x:9,y:3,z:2},quaternion:{x:0,y:0,z:0,w:1},aspect:16/9,fov:61},
  traffic:{agents:[{active:true,kind:'bus',motion:[0,4,0,0,4,23,14,0,0,.1]}]},
  npc:{active:[person],crowd:[person,peer]},
  env:{sun:{h:12,alt:30,az:180}}
};
const frame=worldFrame(game);
assert.equal(frame.gait.length,2);
assert.equal(frame.actors.length,3);
assert.equal(frame.actors[1][2],'kr-office-f_3');
assert.equal(frame.actors[2][2],'kr-worker_47');
assert.ok(!JSON.stringify(frame).includes('private-body'));
const dir=mkdtempSync(join(tmpdir(),'koop-steps-'));
const save=(path,bytes)=>writeFileSync(join(dir,path),bytes);
try {
  let now=0;
  const link=frameWriter(dir,95,()=>now), base=encodeFrame(frame,95,7);
  const ack=Buffer.from('KXA1............');
  ack.writeUInt32LE(1,8);
  ack.writeUInt32LE(94,4);
  save('Features.kxl',ack.subarray(0,12));
  assert.deepEqual(link.write(frame,7),base);
  await link.prepare();
  assert.ok(readFileSync(join(dir,'Citizens.kgc')).length<2**20);
  assert.deepEqual(link.write(frame,7),base);
  ack.writeUInt32LE(95,4);
  save('Features.kxl',ack.subarray(0,12));
  now=249;
  assert.deepEqual(link.write(frame,7),base);
  now=250;
  save('Plain.kwf',base);
  const gait=gaitBlock(frame);
  assert.equal(gait.length,40);
  assert.deepEqual(gaitBlock({...frame,gait:[[1,.2,-3,.93,1e-55]]}),
    gaitBlock({...frame,gait:[[1,.2]]}));
  assert.throws(()=>gaitBlock({...frame,gait:[[1,.2,-3,.93,NaN]]}));
  assert.equal(withLayers(base,{}),base);
  assert.throws(()=>gaitBlock({...frame,gait:[[0,0]]}));
  assert.throws(()=>gaitBlock({...frame,gait:[[1,0],[1,0]]}));
  assert.throws(()=>gaitBlock({...frame,gait:[[1,0,9,.2,1]]}));
  assert.throws(()=>withLayers(base,{url:Buffer.from('a')}));
  assert.throws(()=>withLayers(base,{WALK:Buffer.alloc(524289)}));
  save('Layer.kxl',withLayers(base,{TST1:Buffer.from('optional'),GAI1:gait}));
  let count=0;
  await citizens((name,hash,info,node,prim)=>{
    save(name.substring(6),encodeMesh(node,prim)); count++;
  });
  assert.ok(count>=432);
  assert.deepEqual(link.write(frame,7),withLayers(base,{GAI1:gait}));
  assert.deepEqual(link.write({...frame,gait:[]},7),base);
  // Independent double precision sampler, using the same outgoing seated
  // rows 26 and 27, walking rows 3 and 4, shoulder and wrist coefficients.
  for await (const {body,bones,index,poses,prim} of citizenRigs()) {
    if (body.id!==person.arch) continue;
    const p=prim.getAttribute('POSITION').getArray(),n=prim.getAttribute('NORMAL').getArray();
    const skin=prim.getAttribute('TEXCOORD_0').getArray(),answer=Buffer.alloc(p.length*8);
    const pose=(joint,row,j)=>poses.readInt16LE((((index*48+row)*20+joint)*12+j)*2)/bones.quantScale;
    const mix=(a,b,k)=>a+(b-a)*k;
    for (let i=0,k=0;i<p.length;i+=3,k+=2) {
      const pair=Math.round(skin[k]),a=pair>>>8,b=pair&255,w=skin[k+1];
      const m=(row,j)=>mix(pose(b,row,j),pose(a,row,j),w);
      const at=j=>mix(mix(m(3,j),m(4,j),.6),mix(m(26,j),m(27,j),.5),person.fadeWeight);
      const transform=(v,translation)=>[0,4,8].map(j=>
        v[i]*at(j)+v[i+1]*at(j+1)+v[i+2]*at(j+2)+(translation?at(j+3):0));
      const x=transform(p,true),y=transform(n,false),l=Math.hypot(...y);
      x[1]+=.36*.375*.625*(a===13?1:a===12?.5:0);
      const values=[-x[2]*100,x[0]*100,x[1]*100,-y[2]/l,y[0]/l,y[1]/l];
      values.forEach((v,j)=>answer.writeFloatLE(v,i*8+j*4));
    }
    save('Transition.bin',answer);
  }
  const bin=join(dir,'check');
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/crowd.cpp',import.meta.url));
  const sanitize=process.argv.includes('--sanitize');
  const flags=sanitize?['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  const replay=process.argv.includes('--city');
  if (replay) await exerciseCity(dir);
  execFileSync(bin,replay?[dir,'--city']:[dir],{stdio:'inherit'});
} finally {rmSync(dir,{force:true,recursive:true});}
