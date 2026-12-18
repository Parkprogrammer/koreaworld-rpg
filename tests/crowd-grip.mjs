// The near rig test alone did not notice all the other umbrellas floating.
// Check the actual low-mesh palms against the existing umbrella instance.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { create as places } from '../public/npc/npc-places.js';
import { create as geometry } from '../public/npc/npc-geo.js';
import { blendPoses, writeFade } from '../public/npc/gait.js';
import { lookFor } from '../public/npc/citizen-avatar.js';
import { hashString, pickCitizenArchetype, realHs, setNpcTemplates, fitLook } from '../public/npc/core.js';

const read = f => JSON.parse(fs.readFileSync('public/'+f));
const tpl = read('data/npc/templates.json'), pack = read('models/citizens/manifest.json');
const citizens = read('data/npc/seoul-citizens.json').citizens;
setNpcTemplates(tpl);
const mesh = geometry(T), ba = pack.boneAnimation;
const raw = new Int16Array(Uint8Array.from(fs.readFileSync('public/'+ba.file)).buffer);
const grip = tpl.grip.map(v=>v/ba.quantScale);
const shader = {vertexShader:T.ShaderLib.standard.vertexShader};
for (const p of tpl.ui.gl.slice(0,4)) shader.vertexShader=shader.vertexShader.replace(...p);
blendPoses(shader,true); mesh.blink(shader); mesh.look(shader);
assert.match(shader.vertexShader,/if\(aFade\.w!=0\. && b>=upper && b<upper\+3\)/);
assert.equal(grip.length,536);
const scene = new T.Scene(), matrix = new T.Matrix4(), yAxis = new T.Vector3(0,1,0);
let wx='rain';
const props = await places({getJ:async p=>read(p), toX:x=>x, toZ:x=>x, ok:()=>true, scene, THREE:T, ar:{}, wx:()=>wx});
const hands = new Set();
let count=0, worst=0, touch=0, reach=0, folded=0, foldedReach=0;
for (const [i,{id:arch,heightM:h,file}] of pack.archetypes.entries()) {
  const glb = await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync('public/'+file)).buffer,'');
  const body = glb.scene.getObjectByProperty('isMesh',true).geometry, {position,uv} = body.attributes;
  const fade = new T.InstancedBufferAttribute(new Float32Array(4),4);
  const slot = {r:new Float32Array(3),pivot:new T.Vector3(...mesh.pivot(body)),fade};
  const slots = new Map([[arch,slot]]);
  let cast = citizens.filter(n=>pickCitizenArchetype(n)===arch);
  if (!cast.length) cast = citizens.slice(0,20).map((p,k)=>fitLook(arch,p,citizens,k,()=>true)[1]);
  const sizes = cast.map(npc=>{
    const seed=hashString(npc.uuid), hs=realHs(npc,seed,h), hM=h*hs;
    return {npc,hs,hM,...lookFor(npc,arch,seed,hM)};
  }).sort((a,b)=>a.hs*a.wf-b.hs*b.wf);
  // The largest relative reach can occur at a middle height where the
  // lateral span stops growing. Include the median as well as the extremes.
  for(const actor of new Set([sizes[0],sizes[sizes.length>>1],sizes.at(-1)])) for(const side of actor.carry || actor.bagHand ? [1] : [1,-1]) {
    const upper=side===1?7:11, n=2*i+(side<0?1:0);
    // Address the same seven texels as the shader, including row padding.
    const off=(Math.floor(n/8)*ba.texWidth+n%8*7)*4;
    const [s,e,w,d]=[0,4,8,12].map(k=>new T.Vector4().fromArray(grip,off+k));
    const bend = new T.Matrix4().set(...grip.slice(off+16,off+28),0,0,0,1);
    const fingers=[];
    for(let v=0;v<position.count;v++) if((Math.round(uv.getX(v))>>8)===upper+2){
      const p=new T.Vector3().fromBufferAttribute(position,v);
      if(p.distanceTo(w)<.25) fingers.push(p);
    }
    const palm=fingers.reduce((v,p)=>v.add(p),new T.Vector3()).divideScalar(fingers.length);
    assert.ok(palm.applyMatrix4(bend).length()<.002,arch+' grip relative to palm');
    assert.ok(new T.Vector3().copy(w).applyMatrix4(bend).add(d).length()<.002,arch+' wrist seam');
    const a={...actor,arch,x:-123.87,z:-566.03,y:38.11,_gy:38.11,_idx:0,yaw:-1.57,p:.35};
    wx='snow';
    for(let k=0;k<250;k++){
      a._cid='snow'+k;props.props([a],false,k,slots);
      if(a.soloCanopy&&Math.sign(fade.getW(0))===side)break;
    }
    assert.ok(a.soloCanopy&&Math.sign(fade.getW(0))===side,'snow hand');
    hands.add(side); wx='rain';
    let sec=0;
    // A step of local avoidance happens after the matrix submission.
    const m=new Float32Array(16);slot.m={instanceMatrix:{array:m}};
    m[12]=a.x; m[14]=a.z;
    const width=a.hs*a.wf, scale=new T.Vector3(width,a.hs,width);
    for(const q of [.1,.65,.95]) for(const [mode,start,num] of [[0,16,4],[1,0,16],[2,32,16],[-2,24,4]]){
      a.sit=mode===-2; a.gaitMode=mode;
      const t=a.sit?0:q<.5?-q*.14:(q-.5)*.44;
      const pivot=new T.Vector3(0,slot.pivot.z,slot.pivot.y),origin=new T.Vector3(a.x,a.y,a.z);
      const world = p=>p.sub(pivot).applyAxisAngle(new T.Vector3(1,0,0),t).add(pivot).multiply(scale).applyAxisAngle(yAxis,a.yaw).add(origin);
      for(let j=0;j<num;j++){
        a.p=j/num;a.yaw=j*.49-1.57;
        if(a.sit)a.st={seatHeight:(.37+.09*j)*a.hs};
        slot.r[1]=mode+(a.sit?0:.38*q);
        writeFade(a,fade,0,i);
        assert.equal(fade.getW(0),0,'no grip inherited by indoors or a dry walker');
        sec+=3; // allow the previous dry pose to finish before this stride
        props.props([a],true,sec,slots);
        assert.equal(Math.sign(fade.getW(0)),side,arch+' keep luggage in the other hand');
        const v=Math.abs(fade.getW(0)), hand=new T.Vector3(((v>>16)-96)/160,((v>>8)&255)/128,((v&255)-96)/160);
        if(!j){
          const x=a.x;
          a.x+=.08;
          props.props([a],true,sec,slots);
          const v=Math.abs(fade.getW(0)), p=new T.Vector3(((v>>16)-96)/160,((v>>8)&255)/128,((v&255)-96)/160);
          scene.children[0].getMatrixAt(0,matrix);
          assert.ok(world(p).distanceTo(new T.Vector3(0,-.77,0).applyMatrix4(matrix))<.009,'contact through local avoidance');
          a.x=x;props.props([a],true,sec,slots);
        }
        const b=((i*48+start+j)*20+upper)*12;
        const arm=new T.Matrix4().set(...Array.from(raw.subarray(b,b+12),x=>x/ba.quantScale),0,0,0,1);
        const shoulder=new T.Vector3().copy(s).applyMatrix4(arm);
        reach=Math.max(reach,hand.clone().sub(d).distanceTo(shoulder)/(s.w+e.w));
        scene.children[0].getMatrixAt(0,matrix);
        const hold=new T.Vector3(0,-.77,0).applyMatrix4(matrix);
        worst=Math.max(worst,world(hand.clone()).distanceTo(hold));
        let nearest=1;
        for(const p of fingers){
          const tip=Math.max(0,w.w-p.y), point=p.clone().applyMatrix4(bend).add(hand);
          point.x-=side*.76*tip;point.z-=1.12*tip;
          world(point);
          if(Math.abs(point.y-hold.y)<.055)nearest=Math.min(nearest,Math.hypot(point.x-hold.x,point.z-hold.z));
        }
        touch=Math.max(touch,nearest);count++;
        // The baked wrist uses a fixed offset. A reachable grip with
        // the canopy up can still pull this arm beyond its full length
        // as the same actor brings a folded umbrella down to the hip.
        if (a.sit) continue;
        const onset=sec-a.coverPhase;
        for (const elapsed of [1,1.38]) {
          writeFade(a,fade,0,i);
          props.props([a],false,onset+elapsed,slots);
          assert.equal(Math.sign(fade.getW(0)),side,arch+' changed hands on fold');
          const u=Math.abs(fade.getW(0));
          const palm=new T.Vector3(((u>>16)-96)/160,((u>>8)&255)/128,((u&255)-96)/160);
          foldedReach=Math.max(foldedReach,palm.clone().sub(d).distanceTo(shoulder)/(s.w+e.w));
          scene.children[0].getMatrixAt(0,matrix);
          const grip=new T.Vector3(0,-.77,0).applyMatrix4(matrix);
          assert.ok(world(palm).distanceTo(grip)<.009,'palm separated on fold');
          if (elapsed>1.3) assert.ok(matrix.elements[5]<-.5,'carry the folded tip downwards');
          folded++;
        }
      }
    }
  }
}
props.dispose();
console.log('crowd grips, max palm and nearest vertex (mm), reach',count,Math.ceil(worst*1000),Math.ceil(touch*1000),reach.toFixed(3));
assert.ok(count>=2000&&hands.size===2,'cover both hands across poses and builds');
assert.ok(worst<.009,'palm must stay on the handle');
assert.ok(touch<.02,'fingers must reach the shaft');
assert.ok(reach<1.04,'avoid stretching the arm');
console.log('folding, max reach',folded,foldedReach.toFixed(3));
assert.ok(folded>=5000&&foldedReach<1.04,'avoid stretching a folding arm');
